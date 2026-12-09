#!/usr/bin/env python3
"""
trim_bookends.py - 智能检测并精准裁剪口播/实拍视频开头与结尾的录制空段。

核心特性：
1. 双信号精准判定：
   - 优先读取 --srt 或 --alignment (alignment.json) 获取真实首尾说话时间；
   - 若无文稿/对齐，自动基于 16kHz WAV 音频做自适应噪声门限 VAD 检测；
   - 同时检测头尾空段内是否存在显著环境音频（如现场掌声、欢呼、开场 BGM），触发氛围保护预警防误切。
2. 安全阈值与自然气口：
   - 默认仅当可剪开头空段 >= 0.80s 或可剪结尾空段 >= 1.00s 时才触发裁剪；
   - 默认保留开头 0.25s 进场呼吸、结尾 0.45s 收声微笑余韵；
   - 支持 --dry-run 仅输出 JSON 报告与前后帧对比图（trim_check.jpg），供视觉复检后再裁剪。
3. 帧级精确裁剪 + 一步转码 + SRT 同步平移：
   - 裁剪时一步编码为 Remotion 友好 H.264 8-bit yuv420p CFR 30fps (-g 30 1秒关键帧 + faststart)；
   - 若指定 --srt 与 --out-srt，自动将所有字幕时间戳减去实际 trimStartSec，确保音画 100% 严丝合缝。
"""
from __future__ import annotations

import argparse
import json
import math
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path
from typing import Any

import cv2
import numpy as np


def run_checked(cmd: list[str]) -> str:
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        raise RuntimeError(
            f"Command failed ({proc.returncode}): {' '.join(cmd)}\nSTDERR:\n{proc.stderr}"
        )
    return proc.stdout


def probe_video(video_path: Path) -> dict[str, Any]:
    out = run_checked(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-show_entries",
            "stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,duration",
            "-of",
            "json",
            str(video_path),
        ]
    )
    info = json.loads(out)
    vstream = next((s for s in info.get("streams", []) if s.get("codec_type") == "video"), None)
    if not vstream:
        raise RuntimeError(f"No video stream found in {video_path}")
    dur = float(vstream.get("duration") or info.get("format", {}).get("duration") or 0.0)
    return {
        "duration_sec": round(dur, 4),
        "width": int(vstream.get("width", 0)),
        "height": int(vstream.get("height", 0)),
        "codec_name": vstream.get("codec_name", ""),
        "r_frame_rate": vstream.get("r_frame_rate", ""),
        "avg_frame_rate": vstream.get("avg_frame_rate", ""),
    }


def parse_srt_ts(ts: str) -> float:
    h, m, s_ms = ts.strip().split(":")
    s, ms = s_ms.replace(".", ",").split(",")
    return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000.0


def format_srt_ts(sec: float) -> str:
    sec = max(0.0, sec)
    total_ms = int(round(sec * 1000))
    ms = total_ms % 1000
    total_s = total_ms // 1000
    s = total_s % 60
    total_m = total_s // 60
    m = total_m % 60
    h = total_m // 60
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def load_srt_blocks(srt_path: Path) -> list[dict[str, Any]]:
    raw = srt_path.read_text(encoding="utf-8-sig").strip()
    if not raw:
        return []
    blocks = re.split(r"\r?\n\r?\n+", raw)
    items: list[dict[str, Any]] = []
    for blk in blocks:
        lines = [ln.rstrip("\r") for ln in blk.splitlines() if ln.strip()]
        if len(lines) < 3:
            continue
        m = re.match(
            r"(\d\d:\d\d:\d\d[,.]\d\d\d)\s*-->\s*(\d\d:\d\d:\d\d[,.]\d\d\d)",
            lines[1].strip(),
        )
        if not m:
            continue
        items.append(
            {
                "start": parse_srt_ts(m.group(1)),
                "end": parse_srt_ts(m.group(2)),
                "text_lines": lines[2:],
            }
        )
    return items


def write_shifted_srt(
    items: list[dict[str, Any]],
    out_srt: Path,
    trim_start_sec: float,
    new_duration_sec: float,
) -> int:
    out_blocks: list[str] = []
    idx = 1
    for item in items:
        s = item["start"] - trim_start_sec
        e = item["end"] - trim_start_sec
        if e <= 0.02 or s >= new_duration_sec - 0.02:
            continue
        s = max(0.0, min(s, new_duration_sec))
        e = max(s + 0.05, min(e, new_duration_sec))
        block = f"{idx}\n{format_srt_ts(s)} --> {format_srt_ts(e)}\n" + "\n".join(item["text_lines"])
        out_blocks.append(block)
        idx += 1
    out_srt.parent.mkdir(parents=True, exist_ok=True)
    out_srt.write_text("\n\n".join(out_blocks) + ("\n" if out_blocks else ""), encoding="utf-8")
    return len(out_blocks)


def load_alignment_bounds(alignment_path: Path) -> tuple[float, float] | None:
    data = json.loads(alignment_path.read_text(encoding="utf-8"))
    words = data.get("words") or data.get("timestamps") or []
    starts: list[float] = []
    ends: list[float] = []
    for w in words:
        s = w.get("startSec", w.get("start", w.get("start_time")))
        e = w.get("endSec", w.get("end", w.get("end_time")))
        if s is not None and e is not None:
            starts.append(float(s))
            ends.append(float(e))
    if not starts:
        segments = data.get("segments") or data.get("subtitles") or []
        for seg in segments:
            s = seg.get("startSec", seg.get("start"))
            e = seg.get("endSec", seg.get("end"))
            if s is not None and e is not None:
                starts.append(float(s))
                ends.append(float(e))
    if not starts:
        return None
    return min(starts), max(ends)


def extract_mono_audio(video_path: Path, wav_path: Path, sr: int = 16000) -> tuple[np.ndarray, int]:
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
            str(sr),
            "-c:a",
            "pcm_s16le",
            str(wav_path),
        ]
    )
    with wave.open(str(wav_path), "rb") as wf:
        rate = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    return samples, rate


def compute_rms_envelope(samples: np.ndarray, sr: int, hop_sec: float = 0.05) -> tuple[np.ndarray, np.ndarray]:
    hop = max(1, int(sr * hop_sec))
    n_frames = max(1, len(samples) // hop)
    trimmed = samples[: n_frames * hop].reshape(n_frames, hop)
    rms = np.sqrt(np.mean(trimmed * trimmed, axis=1) + 1e-12)
    db = 20.0 * np.log10(np.maximum(rms, 1e-6))
    times = np.arange(n_frames, dtype=np.float32) * hop_sec
    return times, db


def detect_vad_bounds(times: np.ndarray, db: np.ndarray, duration_sec: float) -> tuple[float, float, float]:
    """自适应噪声门限语音起止检测，返回 (speech_start, speech_end, noise_floor_db)。"""
    noise_floor = float(np.percentile(db, 15))
    speech_peak = float(np.percentile(db, 92))
    # 门槛位于底噪上方 10dB 与高能量下方 18dB 之间，防止空调底噪误判或轻声漏检
    threshold = max(noise_floor + 10.0, min(speech_peak - 18.0, -30.0))
    active = db >= threshold
    # 连续 >= 3 帧 (150ms) 才算有效发声，过滤单次按键/咔哒杂音
    sustained = np.zeros_like(active, dtype=bool)
    run = 0
    for i, flag in enumerate(active):
        run = run + 1 if flag else 0
        if run >= 3:
            sustained[i - 2 : i + 1] = True
    idx = np.where(sustained)[0]
    if len(idx) == 0:
        return 0.0, duration_sec, noise_floor
    return float(times[idx[0]]), float(min(duration_sec, times[idx[-1]] + 0.05)), noise_floor


def check_ambient_activity(
    times: np.ndarray,
    db: np.ndarray,
    start_sec: float,
    end_sec: float,
    ambient_db_threshold: float = -22.0,
    min_active_sec: float = 0.40,
) -> dict[str, Any]:
    """检测拟裁掉的空段内是否存在显著现场声（掌声/欢呼/BGM），用于防误切提醒。"""
    if end_sec <= start_sec + 0.05:
        return {"has_ambient": False, "active_sec": 0.0, "peak_db": -90.0}
    mask = (times >= start_sec) & (times < end_sec)
    seg_db = db[mask]
    if len(seg_db) == 0:
        return {"has_ambient": False, "active_sec": 0.0, "peak_db": -90.0}
    hop_sec = float(times[1] - times[0]) if len(times) > 1 else 0.05
    active_sec = float(np.sum(seg_db >= ambient_db_threshold) * hop_sec)
    peak_db = float(np.max(seg_db))
    return {
        "has_ambient": bool(active_sec >= min_active_sec and peak_db >= ambient_db_threshold),
        "active_sec": round(active_sec, 3),
        "peak_db": round(peak_db, 1),
    }


def read_frame_at(video_path: Path, sec: float, duration_sec: float) -> np.ndarray | None:
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        return None
    target_ms = max(0.0, min(sec, max(0.0, duration_sec - 0.04))) * 1000.0
    cap.set(cv2.CAP_PROP_POS_MSEC, target_ms)
    ok, frame = cap.read()
    cap.release()
    return frame if ok else None


def save_trim_preview(
    video_path: Path,
    duration_sec: float,
    trim_start_sec: float,
    trim_end_sec: float,
    out_jpg: Path,
) -> None:
    """生成 2x2 裁切前后帧对比图，便于目视确认未误切有效动作且已去除录制空段。"""
    specs = [
        ("ORIG HEAD", min(0.10, duration_sec * 0.05)),
        ("NEW HEAD (CUT)", trim_start_sec),
        ("NEW TAIL (CUT)", max(trim_start_sec, trim_end_sec - 0.05)),
        ("ORIG TAIL", max(0.0, duration_sec - 0.10)),
    ]
    tiles: list[np.ndarray] = []
    target_w = 640
    target_h = 360
    for label, ts in specs:
        frm = read_frame_at(video_path, ts, duration_sec)
        if frm is None:
            tile = np.zeros((target_h, target_w, 3), dtype=np.uint8)
        else:
            h, w = frm.shape[:2]
            if h > w:
                target_w, target_h = 360, 640
            tile = cv2.resize(frm, (target_w, target_h))
        cv2.rectangle(tile, (8, 8), (min(target_w - 8, 340), 46), (0, 0, 0), -1)
        color = (0, 255, 160) if "NEW" in label else (0, 215, 255)
        cv2.putText(
            tile,
            f"{label} @ {ts:.2f}s",
            (16, 36),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.72,
            color,
            2,
        )
        tiles.append(tile)
    grid = np.vstack([np.hstack(tiles[:2]), np.hstack(tiles[2:])])
    out_jpg.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out_jpg), grid, [cv2.IMWRITE_JPEG_QUALITY, 90])


def main() -> None:
    parser = argparse.ArgumentParser(description="智能检测并裁剪口播/实拍视频头尾录制空段")
    parser.add_argument("--video", required=True, help="输入原视频路径")
    parser.add_argument("--srt", help="可选：原视频对应的 .srt 字幕路径（提供最精准语音边界）")
    parser.add_argument("--alignment", help="可选：align_audio.py 生成的 alignment.json 路径")
    parser.add_argument("--out-video", help="输出裁剪并转码为 H.264 CFR 的视频路径（--dry-run 时可省略）")
    parser.add_argument("--out-srt", help="可选：同步平移时间戳后的输出 .srt 路径")
    parser.add_argument("--preview-jpg", help="可选：输出 2x2 裁切前后帧对比图路径")
    parser.add_argument("--report-json", help="可选：输出检测与裁剪结果 JSON 报告路径")
    parser.add_argument("--head-pad", type=float, default=0.25, help="开头保留气口秒数（默认 0.25s）")
    parser.add_argument("--tail-pad", type=float, default=0.45, help="结尾保留余韵秒数（默认 0.45s）")
    parser.add_argument("--min-head-trim", type=float, default=0.80, help="触发开头裁剪的最小空段秒数（默认 0.80s）")
    parser.add_argument("--min-tail-trim", type=float, default=1.00, help="触发结尾裁剪的最小空段秒数（默认 1.00s）")
    parser.add_argument("--fps", type=int, default=30, help="输出目标 CFR 帧率（默认 30）")
    parser.add_argument("--crf", type=int, default=18, help="libx264 CRF 质量（默认 18）")
    parser.add_argument("--force-trim-start", type=float, default=None, help="手动指定开头裁切点秒数")
    parser.add_argument("--force-trim-end", type=float, default=None, help="手动指定结尾裁切点秒数")
    parser.add_argument(
        "--protect-ambient",
        action="store_true",
        default=True,
        help="若拟裁空段存在显著现场掌声/氛围声，默认暂停自动裁切该侧并提示复检",
    )
    parser.add_argument(
        "--no-protect-ambient",
        dest="protect_ambient",
        action="store_false",
        help="关闭氛围保护，强制按首尾语音边界裁剪",
    )
    parser.add_argument("--dry-run", action="store_true", help="仅检测并输出报告/对比图，不执行转码裁剪")
    args = parser.parse_args()

    video_path = Path(args.video).resolve()
    if not video_path.exists():
        raise FileNotFoundError(f"Video not found: {video_path}")

    meta = probe_video(video_path)
    duration_sec = meta["duration_sec"]

    srt_items: list[dict[str, Any]] = []
    speech_source = "vad"
    first_speech_sec = 0.0
    last_speech_sec = duration_sec

    if args.srt:
        srt_path = Path(args.srt).resolve()
        srt_items = load_srt_blocks(srt_path)
        if srt_items:
            first_speech_sec = srt_items[0]["start"]
            last_speech_sec = srt_items[-1]["end"]
            speech_source = "srt"
    elif args.alignment:
        bounds = load_alignment_bounds(Path(args.alignment).resolve())
        if bounds:
            first_speech_sec, last_speech_sec = bounds
            speech_source = "alignment"

    with tempfile.TemporaryDirectory(prefix="trim_bookends_") as tmpdir:
        wav_path = Path(tmpdir) / "audio_16k.wav"
        samples, sr = extract_mono_audio(video_path, wav_path, sr=16000)
        times, db = compute_rms_envelope(samples, sr, hop_sec=0.05)
        vad_start, vad_end, noise_floor_db = detect_vad_bounds(times, db, duration_sec)
        if speech_source == "vad":
            first_speech_sec = vad_start
            last_speech_sec = vad_end

        cand_start = max(0.0, round(first_speech_sec - args.head_pad, 3))
        cand_end = min(duration_sec, round(last_speech_sec + args.tail_pad, 3))

        # 氛围声保护检测（避免误切开场掌声、入场音乐、结尾欢呼）
        head_ambient = check_ambient_activity(times, db, 0.0, cand_start)
        tail_ambient = check_ambient_activity(times, db, cand_end, duration_sec)

    # 计算最终起止裁切点
    head_trimmed = False
    tail_trimmed = False
    head_skipped_reason = ""
    tail_skipped_reason = ""

    if args.force_trim_start is not None:
        trim_start_sec = max(0.0, min(args.force_trim_start, duration_sec - 0.5))
        head_trimmed = trim_start_sec > 0.01
    else:
        if cand_start >= args.min_head_trim:
            if args.protect_ambient and head_ambient["has_ambient"]:
                trim_start_sec = 0.0
                head_skipped_reason = (
                    f"开头空段 {cand_start:.2f}s 含显著环境声/掌声（峰值 {head_ambient['peak_db']}dB，"
                    f"持续 {head_ambient['active_sec']}s），已自动保留待复检"
                )
            else:
                trim_start_sec = cand_start
                head_trimmed = True
        else:
            trim_start_sec = 0.0
            head_skipped_reason = f"开头空段 {cand_start:.2f}s < 阈值 {args.min_head_trim:.2f}s，无需裁剪"

    if args.force_trim_end is not None:
        trim_end_sec = max(trim_start_sec + 0.5, min(args.force_trim_end, duration_sec))
        tail_trimmed = (duration_sec - trim_end_sec) > 0.01
    else:
        tail_cut_len = duration_sec - cand_end
        if tail_cut_len >= args.min_tail_trim:
            if args.protect_ambient and tail_ambient["has_ambient"]:
                trim_end_sec = duration_sec
                tail_skipped_reason = (
                    f"结尾空段 {tail_cut_len:.2f}s 含显著环境声/掌声（峰值 {tail_ambient['peak_db']}dB，"
                    f"持续 {tail_ambient['active_sec']}s），已自动保留待复检"
                )
            else:
                trim_end_sec = cand_end
                tail_trimmed = True
        else:
            trim_end_sec = duration_sec
            tail_skipped_reason = f"结尾空段 {tail_cut_len:.2f}s < 阈值 {args.min_tail_trim:.2f}s，无需裁剪"

    # 对齐至整帧边界，保证 CFR 精度
    trim_start_sec = round(math.floor(trim_start_sec * args.fps) / args.fps, 3)
    trim_end_sec = round(math.ceil(trim_end_sec * args.fps) / args.fps, 3)
    trim_end_sec = min(duration_sec, max(trim_start_sec + 0.5, trim_end_sec))
    new_duration_sec = round(trim_end_sec - trim_start_sec, 3)

    if args.preview_jpg:
        save_trim_preview(
            video_path,
            duration_sec,
            trim_start_sec,
            trim_end_sec,
            Path(args.preview_jpg).resolve(),
        )

    srt_written = 0
    executed_encode = False
    if not args.dry_run:
        if not args.out_video:
            raise ValueError("--out-video is required unless --dry-run is set")
        out_video = Path(args.out_video).resolve()
        out_video.parent.mkdir(parents=True, exist_ok=True)
        cmd = [
            "ffmpeg",
            "-y",
            "-i",
            str(video_path),
            "-ss",
            f"{trim_start_sec:.3f}",
            "-t",
            f"{new_duration_sec:.3f}",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            str(args.crf),
            "-preset",
            "fast",
            "-fps_mode",
            "cfr",
            "-r",
            str(args.fps),
            "-g",
            str(args.fps),
            "-keyint_min",
            str(args.fps),
            "-sc_threshold",
            "0",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-ar",
            "44100",
            "-movflags",
            "+faststart",
            str(out_video),
        ]
        run_checked(cmd)
        executed_encode = True
        out_meta = probe_video(out_video)
        new_duration_sec = out_meta["duration_sec"]

        if args.out_srt and srt_items:
            srt_written = write_shifted_srt(
                srt_items,
                Path(args.out_srt).resolve(),
                trim_start_sec,
                new_duration_sec,
            )

    report = {
        "video": str(video_path),
        "speechSource": speech_source,
        "origDurationSec": round(duration_sec, 3),
        "firstSpeechSec": round(first_speech_sec, 3),
        "lastSpeechSec": round(last_speech_sec, 3),
        "vadFallbackBoundsSec": [round(vad_start, 3), round(vad_end, 3)],
        "noiseFloorDb": round(noise_floor_db, 1),
        "headAmbient": head_ambient,
        "tailAmbient": tail_ambient,
        "trimStartSec": trim_start_sec,
        "trimEndSec": trim_end_sec,
        "trimmedHeadSec": round(trim_start_sec, 3),
        "trimmedTailSec": round(max(0.0, duration_sec - trim_end_sec), 3),
        "newDurationSec": round(new_duration_sec, 3),
        "headTrimmed": head_trimmed,
        "tailTrimmed": tail_trimmed,
        "headNote": head_skipped_reason or f"已裁剪开头录制空段 {trim_start_sec:.2f}s（保留 {args.head_pad:.2f}s 气口）",
        "tailNote": tail_skipped_reason
        or f"已裁剪结尾录制空段 {max(0.0, duration_sec - trim_end_sec):.2f}s（保留 {args.tail_pad:.2f}s 余韵）",
        "dryRun": bool(args.dry_run),
        "executedEncode": executed_encode,
        "outVideo": str(Path(args.out_video).resolve()) if args.out_video and not args.dry_run else None,
        "outSrt": str(Path(args.out_srt).resolve()) if args.out_srt and srt_written else None,
        "shiftedSrtCount": srt_written,
        "previewJpg": str(Path(args.preview_jpg).resolve()) if args.preview_jpg else None,
    }

    if args.report_json:
        rp = Path(args.report_json).resolve()
        rp.parent.mkdir(parents=True, exist_ok=True)
        rp.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
