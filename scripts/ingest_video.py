#!/usr/bin/env python3
"""
ingest_video.py - 统一视频采集与预处理入口。
功能:
  1. 支持本地视频路径或在线视频 URL（调用 yt-dlp 下载最佳 mp4）
  2. 使用 ffprobe 提取分辨率、帧率、时长、音频采样率、横竖屏方向等元数据 (meta.json)
  3. 使用 ffmpeg 抽取 16kHz 单声道 WAV 音轨 (audio_16k.wav)，供 ASR 与 Qwen3-ForcedAligner 使用
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path


def is_url(source: str) -> bool:
    return bool(re.match(r"^https?://", source.strip(), re.IGNORECASE))


def run_checked(cmd: list[str]) -> str:
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(
            f"Command failed ({proc.returncode}): {' '.join(cmd)}\nSTDERR:\n{proc.stderr}"
        )
    return proc.stdout


def download_video(url: str, media_dir: Path, cookies_from_browser: str | None = None) -> Path:
    output_tpl = str(media_dir / "source.%(ext)s")
    cmd = [
        "yt-dlp",
        "-f",
        "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b",
        "--merge-output-format",
        "mp4",
        "-o",
        output_tpl,
    ]
    if cookies_from_browser:
        cmd.extend(["--cookies-from-browser", cookies_from_browser])
    cmd.append(url)
    run_checked(cmd)
    candidates = sorted(media_dir.glob("source.*"))
    mp4s = [p for p in candidates if p.suffix.lower() == ".mp4"]
    if mp4s:
        return mp4s[0]
    if candidates:
        return candidates[0]
    raise FileNotFoundError(f"yt-dlp finished but no source file found in {media_dir}")


def probe_video(video_path: Path) -> dict:
    out = run_checked(
        [
            "ffprobe",
            "-v",
            "quiet",
            "-print_format",
            "json",
            "-show_format",
            "-show_streams",
            str(video_path),
        ]
    )
    raw = json.loads(out)
    v_stream = next((s for s in raw.get("streams", []) if s.get("codec_type") == "video"), None)
    a_stream = next((s for s in raw.get("streams", []) if s.get("codec_type") == "audio"), None)
    if not v_stream:
        raise ValueError(f"No video stream found in {video_path}")

    width = int(v_stream.get("width", 0))
    height = int(v_stream.get("height", 0))
    # Handle rotation metadata if present
    rotation = 0
    for sd in v_stream.get("side_data_list", []):
        if "rotation" in sd:
            rotation = int(sd["rotation"])
    if abs(rotation) in (90, 270):
        width, height = height, width

    fps_str = v_stream.get("avg_frame_rate") or v_stream.get("r_frame_rate") or "30/1"
    if "/" in fps_str:
        num, den = fps_str.split("/", 1)
        fps = round(float(num) / float(den), 3) if float(den) != 0 else 30.0
    else:
        fps = round(float(fps_str), 3)

    duration = float(raw.get("format", {}).get("duration") or v_stream.get("duration") or 0.0)
    orientation = "portrait" if height > width else ("square" if height == width else "landscape")

    return {
        "source_file": str(video_path.resolve()),
        "width": width,
        "height": height,
        "fps": fps,
        "duration_sec": round(duration, 3),
        "orientation": orientation,
        "video_codec": v_stream.get("codec_name"),
        "audio_codec": a_stream.get("codec_name") if a_stream else None,
        "audio_sample_rate": int(a_stream["sample_rate"]) if a_stream and "sample_rate" in a_stream else None,
        "has_audio": a_stream is not None,
    }


def extract_audio_16k(video_path: Path, audio_out: Path) -> Path:
    run_checked(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(video_path),
            "-vn",
            "-ac",
            "1",
            "-ar",
            "16000",
            "-c:a",
            "pcm_s16le",
            str(audio_out),
        ]
    )
    return audio_out


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest local video or URL and extract 16kHz audio + metadata.")
    parser.add_argument("--source", required=True, help="Local video file path or http(s) URL")
    parser.add_argument("--out-dir", required=True, help="Output directory (e.g., workspace/refs/ref-01)")
    parser.add_argument("--copy-local", action="store_true", help="Copy local video into out-dir/media/")
    parser.add_argument("--cookies-from-browser", default=None, help="Optional yt-dlp cookies browser (e.g. chrome, edge)")
    args = parser.parse_args()

    out_dir = Path(args.out_dir).resolve()
    media_dir = out_dir / "media"
    media_dir.mkdir(parents=True, exist_ok=True)

    if is_url(args.source):
        print(f"[ingest] Downloading via yt-dlp: {args.source}", file=sys.stderr)
        video_path = download_video(args.source, media_dir, args.cookies_from_browser)
    else:
        src = Path(args.source).resolve()
        if not src.exists():
            raise FileNotFoundError(f"Source video does not exist: {src}")
        if args.copy_local:
            video_path = media_dir / f"source{src.suffix.lower()}"
            shutil.copy2(src, video_path)
        else:
            video_path = src

    print(f"[ingest] Probing video: {video_path}", file=sys.stderr)
    meta = probe_video(video_path)
    meta["origin"] = args.source

    if meta["has_audio"]:
        audio_path = media_dir / "audio_16k.wav"
        print(f"[ingest] Extracting 16kHz mono WAV -> {audio_path}", file=sys.stderr)
        extract_audio_16k(video_path, audio_path)
        meta["audio_16k_path"] = str(audio_path.resolve())
    else:
        meta["audio_16k_path"] = None

    meta_path = out_dir / "meta.json"
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(meta, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
