#!/usr/bin/env python3
"""
select_adaptive_palette.py - 莫兰迪高级灰·横屏竖装模板（landscape-morandi-studio）自适应配色分析器。
采样输入视频的关键帧，基于 CIELAB 色彩空间与色温/明度/主色占比分析，
从用户指定的 3 套莫兰迪高级灰渐变配色中自动选出视觉最和谐的一套：
  1. slate_blush    （莫兰迪灰蓝 × 暖杏粉 · 02）：#728B9A -> #FCE5D7
  2. mist_blue_mint （雾霾淡蓝 × 薄荷冰绿 · 05）：#9FB6D9 -> #D9F0E3
  3. sage_cream     （青灰松绿 × 奶油米黄 · 03）：#729A93 -> #FBFEE5
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import cv2
import numpy as np

MORANDI_PALETTES: dict[str, dict] = {
    "slate_blush": {
        "id": "slate_blush",
        "name": "莫兰迪灰蓝 × 暖杏粉",
        "code": "02",
        "topHex": "#728B9A",
        "midHex": "#B9B8B8",
        "bottomHex": "#FCE5D7",
        "canvasGradient": "linear-gradient(170deg, #728B9A 0%, #B8B7B9 46%, #FCE5D7 100%)",
        "headerBadgeBg": "#FCE5D7",
        "headerBadgeText": "#283944",
        "headerTitleColor": "#FFFFFF",
        "headerSubColor": "rgba(255, 250, 246, 0.90)",
        "accentPillBg": "#E6A98F",
        "accentPillText": "#232F38",
        "accentStrong": "#5B7686",
        "subtitleColor": "#23323C",
        "subtitleHighlight": "#6B4E42",
        "cardBg": "rgba(255, 251, 248, 0.68)",
        "cardBorder": "rgba(92, 114, 128, 0.42)",
        "englishCaptionColor": "#7B6156",
        "bestFor": "暖光室内、木质书架、米白/驼色/暖肤色穿搭与温馨演播室",
    },
    "mist_blue_mint": {
        "id": "mist_blue_mint",
        "name": "雾霾淡蓝 × 薄荷冰绿",
        "code": "05",
        "topHex": "#9FB6D9",
        "midHex": "#BDD4DF",
        "bottomHex": "#D9F0E3",
        "canvasGradient": "linear-gradient(170deg, #9FB6D9 0%, #BDD4DF 48%, #D9F0E3 100%)",
        "headerBadgeBg": "#F1FBF6",
        "headerBadgeText": "#263B54",
        "headerTitleColor": "#FFFFFF",
        "headerSubColor": "rgba(248, 252, 255, 0.92)",
        "accentPillBg": "#7FA9C9",
        "accentPillText": "#FFFFFF",
        "accentStrong": "#5278A3",
        "subtitleColor": "#1F3245",
        "subtitleHighlight": "#38648C",
        "cardBg": "rgba(252, 255, 254, 0.72)",
        "cardBorder": "rgba(92, 124, 158, 0.40)",
        "englishCaptionColor": "#53728F",
        "bestFor": "冷白/浅蓝/薄荷绿/浅灰穿搭、高明度日光明亮办公或极简空间",
    },
    "sage_cream": {
        "id": "sage_cream",
        "name": "青灰松绿 × 奶油米黄",
        "code": "03",
        "topHex": "#729A93",
        "midHex": "#B7CCB9",
        "bottomHex": "#FBFEE5",
        "canvasGradient": "linear-gradient(170deg, #729A93 0%, #B8CEBD 46%, #FBFEE5 100%)",
        "headerBadgeBg": "#FBFEE5",
        "headerBadgeText": "#233C38",
        "headerTitleColor": "#FFFFFF",
        "headerSubColor": "rgba(252, 255, 246, 0.92)",
        "accentPillBg": "#668F88",
        "accentPillText": "#FFFFFF",
        "accentStrong": "#4B756E",
        "subtitleColor": "#203632",
        "subtitleHighlight": "#3E6B63",
        "cardBg": "rgba(254, 255, 248, 0.72)",
        "cardBorder": "rgba(84, 124, 117, 0.42)",
        "englishCaptionColor": "#54746B",
        "bestFor": "自然绿植/青灰背景、奶油米白墙面、深色/大地色正装或柔和自然光画面",
    },
}


def hex_to_lab(hex_color: str) -> np.ndarray:
    h = hex_color.lstrip("#")
    rgb = np.uint8([[[int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)]]])
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)[0, 0]
    return lab


def analyze_video_color(video_path: Path, sample_count: int = 12) -> dict:
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {video_path}")
    src_w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)) or 1920
    src_h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)) or 1080
    source_aspect_ratio = round(src_w / max(1, src_h), 4)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 1
    indices = np.linspace(
        max(0, int(total_frames * 0.05)),
        max(0, int(total_frames * 0.92)),
        num=max(3, sample_count),
        dtype=int,
    )

    labs = []
    rgbs = []
    warm_ratios = []
    cool_blue_ratios = []
    green_sage_ratios = []

    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(idx))
        ok, bgr = cap.read()
        if not ok or bgr is None:
            continue
        small = cv2.resize(bgr, (240, 135), interpolation=cv2.INTER_AREA)
        rgb = cv2.cvtColor(small, cv2.COLOR_BGR2RGB)
        lab = cv2.cvtColor(small, cv2.COLOR_BGR2LAB).astype(np.float32)
        hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)

        # 排除过曝纯白与死黑区域，聚焦真实环境与服饰色彩
        L = lab[:, :, 0]
        mask = (L > 28) & (L < 242)
        if np.count_nonzero(mask) < 200:
            mask = np.ones_like(L, dtype=bool)

        labs.append(lab[mask].mean(axis=0))
        rgbs.append(rgb[mask].mean(axis=0))

        H = hsv[:, :, 0][mask]  # OpenCV Hue: 0..179
        S = hsv[:, :, 1][mask]
        sat_mask = S >= 22
        if np.count_nonzero(sat_mask) > 50:
            Hs = H[sat_mask]
            warm_ratios.append(float(np.mean((Hs <= 24) | (Hs >= 162))))
            green_sage_ratios.append(float(np.mean((Hs > 24) & (Hs <= 95))))
            cool_blue_ratios.append(float(np.mean((Hs > 95) & (Hs < 162))))
        else:
            warm_ratios.append(0.33)
            green_sage_ratios.append(0.33)
            cool_blue_ratios.append(0.34)

    cap.release()
    if not labs:
        raise RuntimeError(f"Failed to sample frames from {video_path}")

    mean_lab = np.mean(labs, axis=0)
    mean_rgb = np.mean(rgbs, axis=0)
    # OpenCV LAB: a,b centered at 128
    L_norm = float(mean_lab[0] / 255.0)
    a_val = float(mean_lab[1] - 128.0)  # >0 red/blush, <0 green/mint
    b_val = float(mean_lab[2] - 128.0)  # >0 warm yellow, <0 cool blue
    warm_r = float(np.mean(warm_ratios))
    green_r = float(np.mean(green_sage_ratios))
    cool_r = float(np.mean(cool_blue_ratios))

    # 计算三套配色的综合和谐度得分（色温协同 + 色相匹配 + CIELAB 色彩距离）
    scores: dict[str, float] = {}
    for pid, pal in MORANDI_PALETTES.items():
        top_lab = hex_to_lab(pal["topHex"])
        bot_lab = hex_to_lab(pal["bottomHex"])
        pal_mid_lab = (top_lab + bot_lab) * 0.5
        # 归一化色差亲和分（0..1，越接近画面的灰度/色温越和谐）
        lab_dist = float(np.linalg.norm((mean_lab - pal_mid_lab) * np.array([0.45, 1.0, 1.0])))
        affinity = max(0.0, 1.0 - lab_dist / 90.0)

        if pid == "slate_blush":
            # 偏好暖杏/红棕/木质室内画面（a 明显偏红暖且暖色占主导，非高绿植场景）
            temp_bonus = np.clip((b_val - 2.0) / 16.0, -0.35, 0.45) + np.clip((a_val - 2.0) / 10.0, -0.30, 0.45)
            hue_bonus = warm_r * 0.48 - green_r * 0.45
        elif pid == "mist_blue_mint":
            # 偏好冷调蓝/青灰/冰薄荷/高明亮清爽现代画面
            temp_bonus = np.clip((-b_val + 4.0) / 14.0, -0.35, 0.55) + np.clip((-a_val + 2.0) / 12.0, -0.20, 0.35)
            hue_bonus = (cool_r * 0.58) + (green_r * 0.18) + (0.16 if (L_norm >= 0.58 and b_val < 6.0) else 0.0)
        else:  # sage_cream
            # 偏好自然绿植/橄榄/青灰/奶油黄中性平衡画面（green_r 高或 a 偏低偏绿）
            green_axis = np.clip((2.5 - a_val) / 8.0, -0.25, 0.60)
            warm_cream_balance = 0.28 if (-2.0 <= b_val <= 18.0 and a_val <= 3.5) else 0.0
            hue_bonus = green_r * 0.95 + (0.14 if L_norm < 0.54 else 0.04)
            temp_bonus = green_axis + warm_cream_balance

        scores[pid] = round(float(affinity * 0.45 + temp_bonus * 0.35 + hue_bonus * 0.40), 4)

    best_id = max(scores, key=scores.get)
    best_pal = MORANDI_PALETTES[best_id]
    avg_hex = "#{:02X}{:02X}{:02X}".format(
        int(np.clip(mean_rgb[0], 0, 255)),
        int(np.clip(mean_rgb[1], 0, 255)),
        int(np.clip(mean_rgb[2], 0, 255)),
    )

    tone_desc = (
        "偏暖（米黄/木质/暖肤）"
        if b_val > 6
        else "偏冷清透（蓝灰/浅青/白）"
        if b_val < 1 or a_val < -2
        else "中性柔和"
    )
    reason = (
        f"原片画面平均色 {avg_hex}（亮度 {L_norm:.2f}、红绿轴 a={a_val:+.1f}、黄蓝轴 b={b_val:+.1f}，"
        f"暖色占比 {warm_r:.0%} / 青绿占比 {green_r:.0%} / 冷蓝占比 {cool_r:.0%}，整体气质{tone_desc}），"
        f"自动匹配「{best_pal['name']}（{best_pal['topHex']} → {best_pal['bottomHex']}）」，"
        f"最契合：{best_pal['bestFor']}。"
    )

    return {
        "video": str(video_path.resolve()),
        "sourceWidth": src_w,
        "sourceHeight": src_h,
        "sourceAspectRatio": source_aspect_ratio,
        "recommendedPaletteId": best_id,
        "scores": scores,
        "videoColorProfile": {
            "averageHex": avg_hex,
            "luminance": round(L_norm, 3),
            "labA": round(a_val, 2),
            "labB": round(b_val, 2),
            "warmRatio": round(warm_r, 3),
            "greenSageRatio": round(green_r, 3),
            "coolBlueRatio": round(cool_r, 3),
        },
        "reason": reason,
        "palette": best_pal,
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Analyze video color temperature & hue to pick the most harmonious Morandi gradient palette."
    )
    parser.add_argument("--video", required=True, help="Source video path")
    parser.add_argument("--samples", type=int, default=12, help="Number of frames to sample")
    parser.add_argument("--override", choices=list(MORANDI_PALETTES.keys()), help="Manual palette override")
    args = parser.parse_args()

    result = analyze_video_color(Path(args.video), sample_count=args.samples)
    if args.override:
        result["recommendedPaletteId"] = args.override
        result["palette"] = MORANDI_PALETTES[args.override]
        result["reason"] = f"已按手动指定切换为「{MORANDI_PALETTES[args.override]['name']}」。"
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
