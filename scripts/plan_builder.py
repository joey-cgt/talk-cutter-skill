#!/usr/bin/env python3
"""
plan_builder.py - 将 meta.json + alignment.json + 指定模板的 style-spec.json
合并为初始的 Remotion 渲染 props 文件 (props.json)，确保分辨率/帧率/时长与字词级字幕时间轴零误差。
AI 导演随后只需往 callouts / cameraMotions / visualCards / transitions 与字幕 highlightWords 中填入语义包装指令。
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser(description="Build initial Remotion props.json from alignment + template style-spec.")
    parser.add_argument("--meta", required=True, help="Path to meta.json from ingest_video.py")
    parser.add_argument("--alignment", required=True, help="Path to alignment.json from align_audio.py")
    parser.add_argument("--template", required=True, help="Path to templates/<id>/style-spec.json")
    parser.add_argument("--video-src", required=True, help="Relative video path under remotion-studio/public/ (e.g. media/input.mp4)")
    parser.add_argument("--out", required=True, help="Output props.json path")
    args = parser.parse_args()

    meta = json.loads(Path(args.meta).read_text(encoding="utf-8"))
    alignment = json.loads(Path(args.alignment).read_text(encoding="utf-8"))
    tpl = json.loads(Path(args.template).read_text(encoding="utf-8"))

    tokens = tpl["designTokens"]
    sub_preset = tpl["featureLibrary"]["textAnimations"]["subtitlePreset"]

    subtitles = []
    for seg in alignment.get("segments", []):
        subtitles.append(
            {
                "id": seg["id"],
                "startSec": seg["start"],
                "endSec": seg["end"],
                "text": seg["text"],
                "highlightWords": [],
                "words": seg.get("words", []),
            }
        )

    plan = {
        "planVersion": "1.0.0",
        "templateId": tpl["templateId"],
        "video": {
            "src": args.video_src,
            "width": int(meta.get("width") or tokens["canvas"]["width"]),
            "height": int(meta.get("height") or tokens["canvas"]["height"]),
            "fps": int(round(float(meta.get("fps") or tokens["canvas"]["fps"]))),
            "durationSec": float(meta.get("duration_sec") or 0.0),
        },
        "style": {
            "safeZone": tokens["canvas"]["safeZone"],
            "palette": tokens["palette"],
            "typography": tokens["typography"],
            "subtitlePreset": sub_preset,
        },
        "subtitles": subtitles,
        "callouts": [],
        "cameraMotions": [],
        "visualCards": [],
        "transitions": [],
        "sfxCues": [],
    }

    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps({"plan": plan}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"props_out": str(out_path), "subtitle_segments": len(subtitles)}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
