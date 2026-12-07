#!/usr/bin/env python3
"""
cutout_portrait.py - 高精度人像抠图 + 综艺/影院级丝滑纯白外描边生成器（基于 RMBG-1.4）。
输入视频帧（或图片），输出：
  1. freeze_bg.jpg               原画高清定格背景帧（1920x1080）
  2. freeze_portrait_outlined.png 同分辨率透明底人物抠图（含圆润抗锯齿纯白描边，底边自然贴合无多余白线）
  3. preview_check.jpg           深蓝底预览核验图（供人工目视检查发丝与描边质量）
"""
from __future__ import annotations

import argparse
import os
from pathlib import Path

import cv2
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image
from scipy.ndimage import distance_transform_edt

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CACHE_DIR = ROOT / "workspace/.cache/modelscope"


def load_rmbg_model(cache_dir: Path) -> torch.nn.Module:
    os.environ["MODELSCOPE_CACHE"] = str(cache_dir)
    from modelscope.hub.snapshot_download import snapshot_download
    from transformers import AutoModelForImageSegmentation

    model_dir = snapshot_download(
        "AI-ModelScope/RMBG-1.4",
        allow_patterns=["model.safetensors", "*.py", "*.json"],
    )
    model = AutoModelForImageSegmentation.from_pretrained(model_dir, trust_remote_code=True)
    model.eval()
    return model


def infer_alpha(model: torch.nn.Module, rgb: np.ndarray, input_size: tuple[int, int] = (1024, 1024)) -> np.ndarray:
    orig_h, orig_w = rgb.shape[:2]
    im_tensor = torch.tensor(rgb, dtype=torch.float32).permute(2, 0, 1).unsqueeze(0)
    im_tensor = F.interpolate(im_tensor, size=input_size, mode="bilinear", align_corners=False)
    im_tensor = (im_tensor / 255.0 - 0.5) / 1.0

    with torch.no_grad():
        result = model(im_tensor)
        pred = result[0][0]
        pred = F.interpolate(pred, size=(orig_h, orig_w), mode="bilinear", align_corners=False)
        ma = torch.max(pred)
        mi = torch.min(pred)
        alpha = ((pred - mi) / (ma - mi + 1e-8)).squeeze().cpu().numpy()

    return np.clip(alpha, 0.0, 1.0).astype(np.float32)


def keep_primary_subject(
    alpha: np.ndarray,
    threshold: float = 0.45,
    roi_x_min: float = 0.0,
    roi_x_max: float = 1.0,
) -> np.ndarray:
    """保留指定水平 ROI 区间内的最大连通人物主体，剔除背景角落或其他同框人物。"""
    h, w = alpha.shape
    roi_mask = np.zeros((h, w), dtype=np.float32)
    x0 = max(0, min(w, int(round(w * roi_x_min))))
    x1 = max(x0 + 1, min(w, int(round(w * roi_x_max))))
    roi_mask[:, x0:x1] = 1.0
    scoped = alpha * roi_mask

    binary = (scoped >= threshold).astype(np.uint8)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(binary, connectivity=8)
    if num_labels <= 1:
        return scoped
    areas = stats[1:, cv2.CC_STAT_AREA]
    main_label = int(np.argmax(areas)) + 1
    keep = (labels == main_label).astype(np.uint8)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (29, 29))
    keep_dilated = cv2.dilate(keep, kernel, iterations=1)
    return scoped * keep_dilated.astype(np.float32)


def build_white_outlined_rgba(
    rgb: np.ndarray,
    alpha: np.ndarray,
    outline_px: float = 11.0,
    feather_px: float = 2.0,
    outline_color: tuple[int, int, int] = (255, 255, 255),
) -> np.ndarray:
    """
    利用欧几里得距离变换生成绝对圆润抗锯齿纯白描边；
    底边自动向下延伸 pad 再裁切，确保人物贴合画框底边不出现多余白线。
    """
    h, w = alpha.shape
    pad = int(np.ceil(outline_px + feather_px + 8))

    # 轻度提纯主体轮廓阈值，避免极淡半透明蓝雾被扩成厚白块
    solid_mask = alpha >= 0.50
    padded = np.zeros((h + pad, w), dtype=bool)
    padded[:h, :] = solid_mask
    # 底边如果人物触底，则向下延伸避免底部生成白线
    if np.any(solid_mask[-2:, :]):
        padded[h:, :] = solid_mask[-1:, :]

    dist = distance_transform_edt(~padded)[:h, :]
    # 丝滑抗锯齿描边蒙版：dist <= outline_px 为 1，过渡带 feather_px 平滑降为 0
    outline_alpha = np.clip((outline_px + feather_px - dist) / max(0.5, feather_px), 0.0, 1.0).astype(np.float32)

    # 人物前景 Alpha 略微收紧低噪声区，同时保留柔和边缘
    fg_alpha = np.clip((alpha - 0.12) / 0.80, 0.0, 1.0).astype(np.float32)

    # Porter-Duff: 前景人物叠加在纯白描边层之上（描边内缩自然衔接无黑缝）
    bg_r, bg_g, bg_b = outline_color
    stroke_rgb = np.zeros_like(rgb, dtype=np.float32)
    stroke_rgb[:, :, 0] = bg_r
    stroke_rgb[:, :, 1] = bg_g
    stroke_rgb[:, :, 2] = bg_b

    out_a = fg_alpha + outline_alpha * (1.0 - fg_alpha)
    out_rgb = (
        rgb.astype(np.float32) * fg_alpha[:, :, None]
        + stroke_rgb * (outline_alpha * (1.0 - fg_alpha))[:, :, None]
    ) / np.maximum(out_a[:, :, None], 1e-6)

    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[:, :, :3] = np.clip(out_rgb, 0, 255).astype(np.uint8)
    rgba[:, :, 3] = np.clip(out_a * 255.0, 0, 255).astype(np.uint8)
    return rgba


def main() -> None:
    parser = argparse.ArgumentParser(description="Cut out portrait from a video frame and add smooth white outline.")
    parser.add_argument("--video", help="Source video path (used with --frame)")
    parser.add_argument("--frame", type=int, default=0, help="Frame index to extract")
    parser.add_argument("--image", help="Or directly specify an image path")
    parser.add_argument("--out-dir", required=True, help="Output directory for bg JPG & outlined PNG")
    parser.add_argument("--outline-px", type=float, default=11.0, help="White outline thickness in source pixels")
    parser.add_argument("--roi-x-min", type=float, default=0.0, help="Horizontal ROI min ratio [0..1] for multi-person frames")
    parser.add_argument("--roi-x-max", type=float, default=1.0, help="Horizontal ROI max ratio [0..1] for multi-person frames")
    parser.add_argument("--cache-dir", default=str(DEFAULT_CACHE_DIR), help="ModelScope cache directory")
    args = parser.parse_args()

    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.image:
        bgr = cv2.imread(str(Path(args.image).resolve()))
        if bgr is None:
            raise RuntimeError(f"Cannot read image: {args.image}")
    elif args.video:
        cap = cv2.VideoCapture(str(Path(args.video).resolve()))
        cap.set(cv2.CAP_PROP_POS_FRAMES, args.frame)
        ok, bgr = cap.read()
        cap.release()
        if not ok or bgr is None:
            raise RuntimeError(f"Cannot read frame {args.frame} from {args.video}")
    else:
        raise ValueError("Specify either --image or --video + --frame")

    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    bg_path = out_dir / "freeze_bg.jpg"
    cv2.imwrite(str(bg_path), bgr, [int(cv2.IMWRITE_JPEG_QUALITY), 95])

    model = load_rmbg_model(Path(args.cache_dir))
    alpha = infer_alpha(model, rgb)
    alpha = keep_primary_subject(alpha, roi_x_min=args.roi_x_min, roi_x_max=args.roi_x_max)
    rgba = build_white_outlined_rgba(rgb, alpha, outline_px=args.outline_px)

    out_png = out_dir / "freeze_portrait_outlined.png"
    Image.fromarray(rgba, mode="RGBA").save(out_png)

    # 计算人物质心 X 比例，便于后续精确位移到左侧
    ys, xs = np.where(alpha >= 0.5)
    cx_pct = round(float(np.mean(xs)) / rgb.shape[1] * 100.0, 2) if len(xs) else 50.0
    left_pct = round(float(np.min(xs)) / rgb.shape[1] * 100.0, 2) if len(xs) else 30.0
    right_pct = round(float(np.max(xs)) / rgb.shape[1] * 100.0, 2) if len(xs) else 70.0

    # 生成深蓝柔焦背景叠加预览图供目视质检
    blurred = cv2.GaussianBlur(rgb, (0, 0), sigmaX=18)
    dimmed = (blurred.astype(np.float32) * 0.42 + np.array([8, 22, 52], dtype=np.float32) * 0.58).astype(np.uint8)
    a_f = rgba[:, :, 3:4].astype(np.float32) / 255.0
    comp = (rgba[:, :, :3].astype(np.float32) * a_f + dimmed.astype(np.float32) * (1.0 - a_f)).astype(np.uint8)
    preview_path = out_dir / "preview_check.jpg"
    Image.fromarray(comp).save(preview_path, quality=92)

    print(
        f"OK bg={bg_path} png={out_png} preview={preview_path} "
        f"subject_cx={cx_pct}% bbox_x=[{left_pct}%..{right_pct}%]"
    )


if __name__ == "__main__":
    main()
