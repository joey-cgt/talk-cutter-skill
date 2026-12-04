#!/usr/bin/env python3
"""
prepare_broll.py - 按需轻量预处理分镜中最终选中的 B-roll 素材。
功能:
  1. 读取 props.json 中 plan.brollClips，仅处理最终选中的几段 B-roll（绝不浪费时间转码整个素材库）
  2. 视频素材: FFmpeg 按 trimStartSec 精确截取所需时长(+0.6s安全余量)，强制静音(-an)，
     转为 CFR 30fps H.264 yuv420p + faststart（最大边缩至 <= 1920 避免 4K 拖慢 Remotion）
  3. 图片素材: 转为高质量 RGB JPEG（最大边 <= 1920）
  4. 输出到 remotion-studio/public/media/broll/<project>/<clip_id>.(mp4|jpg)，
     并自动回写更新 props.json 中每个 clip 的 src 与 trimStartSec=0
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent


def run_ffmpeg(cmd: list[str]) -> None:
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg failed:\n{' '.join(cmd)}\n{proc.stderr}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Trim & transcode only selected B-roll clips from props.json.")
    parser.add_argument("--props", required=True, help="Path to project props.json")
    parser.add_argument("--project-slug", required=True, help="Subfolder name under remotion-studio/public/media/broll/")
    parser.add_argument("--fps", type=int, default=30, help="Target CFR fps (default 30)")
    args = parser.parse_args()

    props_path = Path(args.props).resolve()
    data = json.loads(props_path.read_text(encoding="utf-8"))
    plan = data["plan"] if "plan" in data else data
    clips = plan.get("brollClips", [])

    if not clips:
        print(json.dumps({"prepared": 0, "message": "No brollClips in props.json"}, ensure_ascii=False))
        return

    out_dir = ROOT / "remotion-studio" / "public" / "media" / "broll" / args.project_slug
    out_dir.mkdir(parents=True, exist_ok=True)

    prepared_records: list[dict] = []

    for clip in clips:
        cid = clip["id"]
        source_path_str = clip.get("sourceAbsPath") or clip.get("src", "")
        src_path = Path(source_path_str)
        if not src_path.is_absolute():
            candidate = ROOT / "remotion-studio" / "public" / source_path_str
            if candidate.exists():
                prepared_records.append({"id": cid, "status": "already_public", "src": source_path_str})
                continue
        if not src_path.exists():
            raise FileNotFoundError(f"B-roll source missing for {cid}: {src_path}")

        media_type = clip.get("mediaType", "video")
        if media_type == "image":
            out_file = out_dir / f"{cid}.jpg"
            with Image.open(src_path) as im:
                im = ImageOps.exif_transpose(im).convert("RGB")
                im.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
                im.save(out_file, quality=92)
            rel_public = f"media/broll/{args.project_slug}/{cid}.jpg"
            clip["src"] = rel_public
            clip["trimStartSec"] = 0
            prepared_records.append({"id": cid, "mediaType": "image", "src": rel_public})
        else:
            trim_start = max(0.0, float(clip.get("trimStartSec", 0.0)))
            clip_dur = max(0.5, float(clip["endSec"]) - float(clip["startSec"])) + 0.6
            out_file = out_dir / f"{cid}.mp4"
            # Cap max dimension to 1920 (preserving aspect ratio, even dimensions)
            vf = "scale='if(gte(iw,ih),min(1920,iw),-2)':'if(gt(ih,iw),min(1920,ih),-2)'"
            cmd = [
                "ffmpeg",
                "-y",
                "-ss",
                f"{trim_start:.3f}",
                "-i",
                str(src_path),
                "-t",
                f"{clip_dur:.3f}",
                "-an",
                "-vf",
                vf,
                "-c:v",
                "libx264",
                "-preset",
                "fast",
                "-crf",
                "18",
                "-pix_fmt",
                "yuv420p",
                "-r",
                str(args.fps),
                "-movflags",
                "+faststart",
                str(out_file),
            ]
            print(f"[prepare_broll] Trimming & transcoding {cid}: {src_path.name} ({trim_start:.2f}s +{clip_dur:.2f}s)", file=sys.stderr)
            run_ffmpeg(cmd)
            rel_public = f"media/broll/{args.project_slug}/{cid}.mp4"
            clip["src"] = rel_public
            clip["trimStartSec"] = 0
            prepared_records.append({"id": cid, "mediaType": "video", "src": rel_public, "trimmedSec": round(clip_dur, 2)})

    props_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"prepared": len(prepared_records), "clips": prepared_records}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
