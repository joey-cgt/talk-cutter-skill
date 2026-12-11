#!/usr/bin/env python3
"""
verify_render.py - 成片/草片视觉 QA 抽帧工具。
读取 timeline-plan.json 中所有特效/花字/卡片/转场事件的触发时刻（中点 + 入场点），
自动从渲染后的 MP4 抽取关键验收帧并拼成 QA Contact Sheet，用于核验:
  - 文字是否遮挡人物面部
  - 字幕/花字是否越出平台安全区或异常换行
  - 动效和转场是否卡准口播节拍
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import cv2
from extract_frames import format_ts, make_contact_sheets


def collect_qa_timestamps(plan: dict) -> list[tuple[float, str]]:
    if "plan" in plan and isinstance(plan["plan"], dict):
        plan = plan["plan"]
    points: list[tuple[float, str]] = [(0.8, "opening")]
    fps = float(plan.get("video", {}).get("fps", 30))

    def to_sec(val: float | int, is_frame: bool = False) -> float:
        return round(float(val) / fps, 3) if is_frame else round(float(val), 3)

    for idx, item in enumerate(plan.get("creamStages", []), start=1):
        s = to_sec(item["startSec"])
        e = to_sec(item["endSec"])
        # Sample near 70% of stage so staggered items have popped in
        points.append((round(s + (e - s) * 0.72, 3), f"stage_{idx}_{item.get('kind', '')[:10]}"))

    for idx, item in enumerate(plan.get("editorialStages", []), start=1):
        if item.get("kind") == "bookmark":
            continue
        s = to_sec(item["startSec"])
        e = to_sec(item["endSec"])
        points.append((round(s + (e - s) * 0.68, 3), f"ed_{idx}_{item.get('kind', '')[:10]}"))

    for idx, item in enumerate(plan.get("dialogueStages", []), start=1):
        kind = item.get("kind", "")
        if kind == "topic_corner_header":
            continue
        s = to_sec(item["startSec"])
        e = to_sec(item["endSec"])
        if kind == "dialogue_compare_stage":
            # 既抽普通回答出现点，也抽高情商替换+红线划除完成点
            better_at = item.get("betterAtSec")
            ord_at = item.get("ordinaryAtSec")
            if ord_at is not None and better_at is not None:
                points.append((round(min(e - 0.1, float(ord_at) + (float(better_at) - float(ord_at)) * 0.55), 3), f"dlg_{idx}_ord"))
            points.append((round(s + (e - s) * 0.84, 3), f"dlg_{idx}_better"))
        else:
            points.append((round(s + (e - s) * 0.72, 3), f"dlg_{idx}_{kind[:10]}"))

    for idx, item in enumerate(plan.get("landscapeStages", []), start=1):
        kind = item.get("kind", "")
        if kind == "header_banner":
            continue
        s = to_sec(item["startSec"])
        e = to_sec(item["endSec"])
        points.append((round(s + (e - s) * 0.72, 3), f"land_{idx}_{kind[:10]}"))

    live_cfg = plan.get("liveCinemaConfig") or plan.get("galaConfig") or {}
    freeze_intro = plan.get("freezeIntro") or live_cfg.get("freezeIntro")
    if isinstance(freeze_intro, dict) and freeze_intro.get("durationSec"):
        fs = to_sec(freeze_intro.get("freezeAtSec", 0))
        fd = float(freeze_intro.get("durationSec", 0))
        points.append((round(fs + fd * 0.62, 3), "portrait_freeze_intro"))
    for idx, st in enumerate(live_cfg.get("steps", []), start=1):
        s = to_sec(st["startSec"])
        e = to_sec(st["endSec"])
        points.append((round(s + (e - s) * 0.45, 3), f"live_step_{idx}"))

    live_stages = plan.get("liveCinemaStages") or plan.get("galaStages") or []
    for idx, item in enumerate(live_stages, start=1):
        s = to_sec(item["startSec"])
        e = to_sec(item["endSec"])
        points.append((round(s + (e - s) * 0.55, 3), f"live_fx_{idx}_{item.get('kind', '')[:10]}"))

    for idx, item in enumerate(plan.get("matchaStages", []), start=1):
        s = to_sec(item["startSec"])
        e = to_sec(item["endSec"])
        points.append((round(s + (e - s) * 0.72, 3), f"matcha_{idx}_{item.get('kind', '')[:10]}"))

    for idx, item in enumerate(plan.get("brollClips", []), start=1):
        s = to_sec(item["startSec"])
        e = to_sec(item["endSec"])
        points.append((round((s + e) / 2, 3), f"broll_{idx}_{item.get('presentation', '')[:8]}"))

    for idx, item in enumerate(plan.get("callouts", []), start=1):
        s = to_sec(item["startSec"])
        e = to_sec(item["endSec"])
        points.append((round((s + e) / 2, 3), f"callout_{idx}"))

    for idx, item in enumerate(plan.get("visualCards", []), start=1):
        s = to_sec(item["startSec"])
        e = to_sec(item["endSec"])
        points.append((round((s + e) / 2, 3), f"card_{idx}"))

    for idx, item in enumerate(plan.get("transitions", []), start=1):
        points.append((to_sec(item["atSec"]), f"trans_{idx}"))

    for idx, item in enumerate(plan.get("cameraMotions", []), start=1):
        s = to_sec(item["startSec"])
        e = to_sec(item["endSec"])
        points.append((round((s + e) / 2, 3), f"cam_{idx}"))

    # Sort and deduplicate within 0.25s
    points.sort(key=lambda x: x[0])
    dedup: list[tuple[float, str]] = []
    for ts, tag in points:
        if not dedup or abs(ts - dedup[-1][0]) >= 0.25:
            dedup.append((ts, tag))
    return dedup


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract QA frames at key packaging moments from rendered video.")
    parser.add_argument("--video", required=True, help="Rendered video MP4 path")
    parser.add_argument("--plan", required=True, help="timeline-plan.json path")
    parser.add_argument("--out-dir", required=True, help="Directory to save QA frames & sheet")
    args = parser.parse_args()

    video_path = Path(args.video).resolve()
    plan = json.loads(Path(args.plan).read_text(encoding="utf-8"))
    out_dir = Path(args.out_dir).resolve()
    frames_dir = out_dir / "qa_frames"
    frames_dir.mkdir(parents=True, exist_ok=True)

    points = collect_qa_timestamps(plan)
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {video_path}")

    frames_meta: list[dict] = []
    for idx, (ts, reason) in enumerate(points, start=1):
        cap.set(cv2.CAP_PROP_POS_MSEC, ts * 1000.0)
        ok, frame = cap.read()
        if not ok or frame is None:
            continue
        fpath = frames_dir / f"qa_{idx:03d}_{ts:07.2f}s_{reason}.jpg"
        cv2.imwrite(str(fpath), frame, [int(cv2.IMWRITE_JPEG_QUALITY), 92])
        frames_meta.append(
            {
                "index": idx,
                "timestamp_sec": ts,
                "timecode": format_ts(ts),
                "reason": reason,
                "path": str(fpath.resolve()),
            }
        )
    cap.release()

    sheets = make_contact_sheets(frames_meta, out_dir / "qa_sheets", cols=3, rows=3, tile_width=420)
    print(json.dumps({"qa_frame_count": len(frames_meta), "qa_sheets": sheets}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
