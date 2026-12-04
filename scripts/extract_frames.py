#!/usr/bin/env python3
"""
extract_frames.py - 智能分层抽帧 & 时间戳网格图（Contact Sheet）生成工具。
设计目标:
  1. 使用 PySceneDetect 检测镜头切分与大幅画面突变（转场/B-roll/卡片弹入）
  2. 在均匀基线抽帧（默认每 1.5s 一帧）的基础上，在每个画面突变点前后加密抽帧（-0.25s, +0.1s, +0.4s）
     确保既能看清完整节奏，又不漏掉瞬态文字动效、花字入场和转场细节
  3. 自动为所有帧拼装带精确时间码（MM:SS.xx）与帧编号的高清 Contact Sheet，
     方便多模态视觉模型先宏观浏览全片，再对关键单帧做高清特写查看
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import cv2
from PIL import Image, ImageDraw, ImageFont
from scenedetect import ContentDetector, detect


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "C:/Windows/Fonts/consolab.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/msyhbd.ttc",
        "C:/Windows/Fonts/segoeui.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                continue
    return ImageFont.load_default()


def format_ts(sec: float) -> str:
    m = int(sec // 60)
    s = sec - m * 60
    return f"{m:02d}:{s:05.2f}"


def detect_scenes(video_path: Path, threshold: float) -> list[dict]:
    scene_list = detect(str(video_path), ContentDetector(threshold=threshold))
    scenes = []
    for idx, (start_tc, end_tc) in enumerate(scene_list):
        scenes.append(
            {
                "scene_index": idx,
                "start_sec": round(start_tc.seconds, 3),
                "end_sec": round(end_tc.seconds, 3),
                "duration_sec": round(end_tc.seconds - start_tc.seconds, 3),
            }
        )
    return scenes


def build_sample_timestamps(
    duration_sec: float,
    scenes: list[dict],
    interval_sec: float,
    min_gap_sec: float,
    max_frames: int,
) -> list[tuple[float, str]]:
    """Return sorted list of (timestamp_sec, reason)."""
    raw_points: list[tuple[float, str]] = []

    # Always sample start & near end
    raw_points.append((min(0.2, duration_sec * 0.5), "start"))
    if duration_sec > 0.6:
        raw_points.append((max(0.0, duration_sec - 0.3), "end"))

    # Uniform baseline
    t = interval_sec
    while t < duration_sec - 0.2:
        raw_points.append((round(t, 3), "baseline"))
        t += interval_sec

    # Scene transitions: dense sampling around cuts
    for sc in scenes:
        cut_t = sc["start_sec"]
        if cut_t <= 0.05:
            continue
        for offset, tag in [(-0.2, "pre_cut"), (0.08, "cut_in"), (0.45, "post_cut")]:
            cand = cut_t + offset
            if 0.0 <= cand <= duration_sec - 0.05:
                raw_points.append((round(cand, 3), tag))

    # Deduplicate points closer than min_gap_sec, prioritizing cut points over baseline
    priority = {"cut_in": 4, "post_cut": 3, "pre_cut": 3, "start": 2, "end": 2, "baseline": 1}
    raw_points.sort(key=lambda x: x[0])

    merged: list[tuple[float, str]] = []
    for ts, reason in raw_points:
        if not merged:
            merged.append((ts, reason))
            continue
        prev_ts, prev_reason = merged[-1]
        if abs(ts - prev_ts) < min_gap_sec:
            if priority.get(reason, 0) > priority.get(prev_reason, 0):
                merged[-1] = (ts, reason)
        else:
            merged.append((ts, reason))

    # Cap total frames if video is very long
    if len(merged) > max_frames:
        step = len(merged) / max_frames
        merged = [merged[int(i * step)] for i in range(max_frames)]

    return merged


def make_contact_sheets(
    frames_meta: list[dict],
    sheets_dir: Path,
    cols: int = 4,
    rows: int = 4,
    tile_width: int = 360,
) -> list[str]:
    sheets_dir.mkdir(parents=True, exist_ok=True)
    per_sheet = cols * rows
    total_sheets = math.ceil(len(frames_meta) / per_sheet)
    font = load_font(20)
    sheet_paths: list[str] = []

    for s_idx in range(total_sheets):
        chunk = frames_meta[s_idx * per_sheet : (s_idx + 1) * per_sheet]
        if not chunk:
            continue
        sample_img = Image.open(chunk[0]["path"])
        aspect = sample_img.height / max(sample_img.width, 1)
        tile_height = int(tile_width * aspect)
        header_h = 34
        pad = 8

        sheet_w = cols * (tile_width + pad) + pad
        sheet_h = rows * (tile_height + header_h + pad) + pad
        canvas = Image.new("RGB", (sheet_w, sheet_h), color=(18, 18, 22))
        draw = ImageDraw.Draw(canvas)

        for idx, item in enumerate(chunk):
            r = idx // cols
            c = idx % cols
            x = pad + c * (tile_width + pad)
            y = pad + r * (tile_height + header_h + pad)

            img = Image.open(item["path"]).convert("RGB").resize((tile_width, tile_height), Image.Resampling.LANCZOS)
            canvas.paste(img, (x, y + header_h))

            label = f"#{item['index']:03d}  {format_ts(item['timestamp_sec'])}  [{item['reason']}]"
            draw.rectangle([x, y, x + tile_width, y + header_h], fill=(32, 34, 42))
            draw.text((x + 8, y + 6), label, fill=(245, 245, 250), font=font)

        out_path = sheets_dir / f"sheet_{s_idx + 1:02d}.jpg"
        canvas.save(out_path, quality=88)
        sheet_paths.append(str(out_path.resolve()))

    return sheet_paths


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract scene-aware keyframes and timestamped contact sheets.")
    parser.add_argument("--video", required=True, help="Path to source video file")
    parser.add_argument("--out-dir", required=True, help="Output directory (e.g. workspace/refs/ref-01)")
    parser.add_argument("--interval", type=float, default=1.5, help="Baseline frame sampling interval in seconds")
    parser.add_argument("--scene-threshold", type=float, default=24.0, help="PySceneDetect ContentDetector threshold")
    parser.add_argument("--min-gap", type=float, default=0.3, help="Minimum gap between sampled frames in seconds")
    parser.add_argument("--max-frames", type=int, default=80, help="Maximum total frames to extract")
    parser.add_argument("--max-frame-width", type=int, default=960, help="Max width for saved individual frames")
    parser.add_argument("--cols", type=int, default=4, help="Contact sheet columns")
    parser.add_argument("--rows", type=int, default=4, help="Contact sheet rows")
    args = parser.parse_args()

    video_path = Path(args.video).resolve()
    out_dir = Path(args.out_dir).resolve()
    frames_dir = out_dir / "frames"
    sheets_dir = out_dir / "contact_sheets"
    frames_dir.mkdir(parents=True, exist_ok=True)

    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {video_path}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    duration_sec = frame_count / fps if fps > 0 else 0.0

    scenes = detect_scenes(video_path, args.scene_threshold)
    samples = build_sample_timestamps(
        duration_sec=duration_sec,
        scenes=scenes,
        interval_sec=args.interval,
        min_gap_sec=args.min_gap,
        max_frames=args.max_frames,
    )

    frames_meta: list[dict] = []
    for idx, (ts, reason) in enumerate(samples, start=1):
        cap.set(cv2.CAP_PROP_POS_MSEC, ts * 1000.0)
        ok, frame = cap.read()
        if not ok or frame is None:
            continue
        h, w = frame.shape[:2]
        if w > args.max_frame_width:
            scale = args.max_frame_width / w
            frame = cv2.resize(frame, (args.max_frame_width, int(h * scale)), interpolation=cv2.INTER_AREA)

        fname = f"frame_{idx:03d}_{ts:07.2f}s_{reason}.jpg"
        fpath = frames_dir / fname
        cv2.imwrite(str(fpath), frame, [int(cv2.IMWRITE_JPEG_QUALITY), 90])
        frames_meta.append(
            {
                "index": idx,
                "timestamp_sec": round(ts, 3),
                "timecode": format_ts(ts),
                "reason": reason,
                "path": str(fpath.resolve()),
            }
        )
    cap.release()

    sheet_paths = make_contact_sheets(frames_meta, sheets_dir, cols=args.cols, rows=args.rows)

    manifest = {
        "video": str(video_path),
        "duration_sec": round(duration_sec, 3),
        "fps": round(fps, 3),
        "scene_count": len(scenes),
        "scenes": scenes,
        "frame_count": len(frames_meta),
        "frames": frames_meta,
        "contact_sheets": sheet_paths,
    }
    manifest_path = out_dir / "frames_manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        json.dumps(
            {
                "manifest": str(manifest_path),
                "scene_count": len(scenes),
                "frame_count": len(frames_meta),
                "contact_sheets": sheet_paths,
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
