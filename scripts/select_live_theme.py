#!/usr/bin/env python3
"""
select_live_theme.py - 横屏/非口播/现场实拍通用影院模板（live-cinema-breakdown）自适应色板与构图诊断器。
采样输入视频的关键帧，基于亮度、暗场占比、CIELAB 色温与主色相分布，
从 5 套高定影院级装裱配色中自动选出视觉最和谐的一套，并输出原始宽高比 sourceAspectRatio 与字幕配色 tokens：
  1. sapphire_gold    （深宝石蓝 × 香槟烫金）：蓝调舞台、科技峰会、蓝底大屏盛典
  2. obsidian_gold    （曜石黑金 × 暖光琥珀）：暗场发布会、高端晚宴、黑幕演讲、演出路演
  3. champagne_ivory  （暖咖绒金 × 象牙暖白）：暖光酒店论坛、书店沙龙、圆桌访谈、暖木室内
  4. emerald_slate    （青松黛绿 × 柔雾银金）：户外草坪/园林活动、自然光外拍、文旅/茶空间实拍
  5. titanium_ice     （冷钛银灰 × 极光冰蓝）：高明度现代展馆、白墙发布会、冷调科技展厅
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import cv2
import numpy as np

LIVE_THEMES: dict[str, dict] = {
    "sapphire_gold": {
        "id": "sapphire_gold",
        "name": "深宝石蓝 × 香槟烫金",
        "bestFor": "蓝调舞台、科技峰会、蓝色 LED 大屏盛典与高端主持实拍",
        "subtitlePalette": {
            "primary": "#FFFFFF",
            "accent": "#F4DC9C",
            "emphasis": "#E8C372",
            "textMain": "#FFFFFF",
            "textMuted": "#CBD5E1",
            "stroke": "#071327",
            "surfaceDark": "rgba(7, 19, 39, 0.72)",
            "surfaceLight": "#F6E5B8",
        },
    },
    "obsidian_gold": {
        "id": "obsidian_gold",
        "name": "曜石黑金 × 暖光琥珀",
        "bestFor": "暗场发布会、高端晚宴、黑色幕布演讲、演出舞台与汽车/奢品路演",
        "subtitlePalette": {
            "primary": "#FAF7F2",
            "accent": "#F3D494",
            "emphasis": "#E2B35C",
            "textMain": "#FAF7F2",
            "textMuted": "#D6CFC4",
            "stroke": "#0D0B09",
            "surfaceDark": "rgba(16, 13, 11, 0.78)",
            "surfaceLight": "#F7E2B4",
        },
    },
    "champagne_ivory": {
        "id": "champagne_ivory",
        "name": "暖咖绒金 × 象牙暖白",
        "bestFor": "酒店暖光论坛、书店沙龙、圆桌访谈、人文纪录与暖木色室内实拍",
        "subtitlePalette": {
            "primary": "#FFFBF5",
            "accent": "#F6DDB6",
            "emphasis": "#DFB47C",
            "textMain": "#FFFBF5",
            "textMuted": "#E2D4C5",
            "stroke": "#1C130E",
            "surfaceDark": "rgba(32, 23, 17, 0.76)",
            "surfaceLight": "#FAE9CE",
        },
    },
    "emerald_slate": {
        "id": "emerald_slate",
        "name": "青松黛绿 × 柔雾银金",
        "bestFor": "户外园林/草坪活动、自然光外拍、文旅纪录与康养/茶空间实拍",
        "subtitlePalette": {
            "primary": "#F7FBF9",
            "accent": "#E1EBC7",
            "emphasis": "#BDD096",
            "textMain": "#F7FBF9",
            "textMuted": "#C7DBD5",
            "stroke": "#081714",
            "surfaceDark": "rgba(8, 26, 23, 0.76)",
            "surfaceLight": "#ECF4D9",
        },
    },
    "titanium_ice": {
        "id": "titanium_ice",
        "name": "冷钛银灰 × 极光冰蓝",
        "bestFor": "高明度现代展馆、白墙发布会、冷白光科技展厅与极简办公实拍",
        "subtitlePalette": {
            "primary": "#FFFFFF",
            "accent": "#C7E4FD",
            "emphasis": "#8DC4F0",
            "textMain": "#FFFFFF",
            "textMuted": "#CBD8E6",
            "stroke": "#0C1420",
            "surfaceDark": "rgba(13, 22, 36, 0.76)",
            "surfaceLight": "#E3F2FF",
        },
    },
}


def analyze_live_video(video_path: Path, sample_count: int = 12) -> dict:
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
    dark_ratios = []
    bright_ratios = []
    warm_ratios = []
    green_ratios = []
    blue_ratios = []
    sat_means = []

    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(idx))
        ok, bgr = cap.read()
        if not ok or bgr is None:
            continue
        small = cv2.resize(bgr, (240, 135), interpolation=cv2.INTER_AREA)
        rgb = cv2.cvtColor(small, cv2.COLOR_BGR2RGB)
        lab = cv2.cvtColor(small, cv2.COLOR_BGR2LAB).astype(np.float32)
        hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)

        L = lab[:, :, 0]
        dark_ratios.append(float(np.mean(L < 72)))
        bright_ratios.append(float(np.mean(L > 180)))
        labs.append(lab.mean(axis=(0, 1)))
        rgbs.append(rgb.mean(axis=(0, 1)))

        H = hsv[:, :, 0]
        S = hsv[:, :, 1]
        V = hsv[:, :, 2]
        sat_means.append(float(np.mean(S) / 255.0))

        # 统计有效彩色像素（排除死黑与纯白灰）
        sat_mask = (S >= 28) & (V >= 32)
        if np.count_nonzero(sat_mask) > 60:
            Hs = H[sat_mask]
            warm_ratios.append(float(np.mean((Hs <= 26) | (Hs >= 160))))
            green_ratios.append(float(np.mean((Hs > 26) & (Hs <= 92))))
            blue_ratios.append(float(np.mean((Hs > 92) & (Hs < 160))))
        else:
            warm_ratios.append(0.33)
            green_ratios.append(0.33)
            blue_ratios.append(0.34)

    cap.release()
    if not labs:
        raise RuntimeError(f"Failed to sample frames from {video_path}")

    mean_lab = np.mean(labs, axis=0)
    mean_rgb = np.mean(rgbs, axis=0)
    L_norm = float(mean_lab[0] / 255.0)
    a_val = float(mean_lab[1] - 128.0)  # >0 red/warm, <0 green
    b_val = float(mean_lab[2] - 128.0)  # >0 yellow/amber, <0 blue
    dark_r = float(np.mean(dark_ratios))
    bright_r = float(np.mean(bright_ratios))
    warm_r = float(np.mean(warm_ratios))
    green_r = float(np.mean(green_ratios))
    blue_r = float(np.mean(blue_ratios))
    sat_m = float(np.mean(sat_means))

    scores: dict[str, float] = {}

    # 1. sapphire_gold: 蓝色 LED 舞台/峰会背景（b 明显偏负或 blue_r 高，且非低饱和冷灰白墙）
    sapphire_score = (
        float(np.clip((-b_val) / 18.0, -0.35, 0.90)) * 0.55
        + blue_r * 0.80
        + (0.20 if (sat_m >= 0.24 and L_norm < 0.65) else -0.08)
        - green_r * 0.35
    )
    scores["sapphire_gold"] = round(sapphire_score, 4)

    # 2. obsidian_gold: 暗场/黑幕舞台/晚宴发布会（暗部占比高、整体偏暗，且蓝色非主导）
    obsidian_score = (
        dark_r * 0.95
        + float(np.clip((0.46 - L_norm) / 0.30, -0.35, 0.70)) * 0.50
        + (0.22 if (warm_r >= 0.32 and dark_r >= 0.40) else 0.0)
        - blue_r * 0.55
        - green_r * 0.45
    )
    scores["obsidian_gold"] = round(obsidian_score, 4)

    # 3. champagne_ivory: 暖光室内论坛/书店沙龙/暖木访谈（中高亮度 + 偏暖黄红）
    champagne_score = (
        float(np.clip((b_val - 2.0) / 14.0, -0.35, 0.75)) * 0.55
        + float(np.clip((a_val + 1.0) / 10.0, -0.25, 0.45)) * 0.25
        + warm_r * 0.72
        + (0.20 if (0.38 <= L_norm <= 0.78 and dark_r < 0.52) else -0.06)
        - green_r * 0.50
        - blue_r * 0.35
    )
    scores["champagne_ivory"] = round(champagne_score, 4)

    # 4. emerald_slate: 户外草坪/园林/绿植自然光实拍（青绿占比高或红绿轴偏绿）
    emerald_score = (
        green_r * 1.15
        + float(np.clip((2.0 - a_val) / 8.0, -0.25, 0.65)) * 0.40
        + (0.14 if L_norm >= 0.38 else 0.0)
        - blue_r * 0.30
    )
    scores["emerald_slate"] = round(emerald_score, 4)

    # 5. titanium_ice: 高明度冷白/灰银现代展馆/科技展厅/白墙发布会（亮部多、低饱和中性或微冷）
    titanium_score = (
        bright_r * 0.72
        + float(np.clip((L_norm - 0.52) / 0.28, -0.30, 0.65)) * 0.48
        + float(np.clip((0.32 - sat_m) / 0.25, -0.20, 0.55)) * 0.50
        + (0.20 if (b_val <= 4.0 and green_r < 0.38) else -0.10)
        - warm_r * 0.22
    )
    scores["titanium_ice"] = round(titanium_score, 4)

    best_id = max(scores, key=scores.get)
    best_theme = LIVE_THEMES[best_id]
    avg_hex = "#{:02X}{:02X}{:02X}".format(
        int(np.clip(mean_rgb[0], 0, 255)),
        int(np.clip(mean_rgb[1], 0, 255)),
        int(np.clip(mean_rgb[2], 0, 255)),
    )

    aspect_label = (
        "超宽电影屏（>=2:1）"
        if source_aspect_ratio >= 2.0
        else "标准横屏（16:9）"
        if source_aspect_ratio >= 1.62
        else "中宽横屏（3:2 / 4:3）"
        if source_aspect_ratio >= 1.24
        else "近方形（5:4 / 1:1）"
        if source_aspect_ratio >= 0.88
        else "竖屏（建议使用竖屏口播模板）"
    )

    reason = (
        f"原片 {src_w}×{src_h}（宽高比 {source_aspect_ratio}，{aspect_label}），平均色 {avg_hex}"
        f"（亮度 {L_norm:.2f}、暗部占比 {dark_r:.0%}、亮部占比 {bright_r:.0%}、饱和度 {sat_m:.2f}，"
        f"暖色 {warm_r:.0%} / 青绿 {green_r:.0%} / 冷蓝 {blue_r:.0%}），"
        f"自动匹配「{best_theme['name']}」，最契合：{best_theme['bestFor']}。"
    )

    return {
        "video": str(video_path.resolve()),
        "sourceWidth": src_w,
        "sourceHeight": src_h,
        "sourceAspectRatio": source_aspect_ratio,
        "aspectCategory": aspect_label,
        "recommendedThemeId": best_id,
        "scores": scores,
        "videoColorProfile": {
            "averageHex": avg_hex,
            "luminance": round(L_norm, 3),
            "darkRatio": round(dark_r, 3),
            "brightRatio": round(bright_r, 3),
            "saturationMean": round(sat_m, 3),
            "labA": round(a_val, 2),
            "labB": round(b_val, 2),
            "warmRatio": round(warm_r, 3),
            "greenRatio": round(green_r, 3),
            "blueRatio": round(blue_r, 3),
        },
        "reason": reason,
        "theme": best_theme,
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Analyze live-action/non-talking-head video lighting & hue to pick the best LiveCinema theme."
    )
    parser.add_argument("--video", required=True, help="Source video path")
    parser.add_argument("--samples", type=int, default=12, help="Number of frames to sample")
    parser.add_argument("--override", choices=list(LIVE_THEMES.keys()), help="Manual theme override")
    args = parser.parse_args()

    result = analyze_live_video(Path(args.video), sample_count=args.samples)
    if args.override:
        result["recommendedThemeId"] = args.override
        result["theme"] = LIVE_THEMES[args.override]
        result["reason"] = f"已按手动指定切换为「{LIVE_THEMES[args.override]['name']}」。"
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
