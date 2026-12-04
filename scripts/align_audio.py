#!/usr/bin/env python3
"""
align_audio.py - 本地 CPU 语音转录 + Qwen3-ForcedAligner 精准字/词级时间轴工具。
支持两种模式:
  1. 无文稿模式 (默认): Qwen3-ASR-0.6B 自动转录 + Qwen3-ForcedAligner-0.6B 联合强制对齐（自动长音频切片）
  2. 已有文稿模式 (--text / --text-file): 直接调用 Qwen3-ForcedAligner-0.6B 对齐（跳过 ASR，速度更快且文案零误差）

输出:
  - alignment.json: 包含 full_text, language, words(字/词级时间戳), segments(适合口播字幕的断句), pauses(气口/静音停顿检测)
  - subtitles.srt: 标准 SRT 字幕文件
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import torch
from qwen_asr import Qwen3ASRModel, Qwen3ForcedAligner


def format_srt_ts(sec: float) -> str:
    ms = max(0, int(round(sec * 1000)))
    h = ms // 3_600_000
    ms %= 3_600_000
    m = ms // 60_000
    ms %= 60_000
    s = ms // 1000
    ms %= 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def build_segments(
    words: list[dict],
    full_text: str,
    max_chars: int = 16,
    pause_split_sec: float = 0.38,
) -> tuple[list[dict], list[dict]]:
    """
    Group character/word tokens into natural talking-head subtitle segments,
    preserving punctuation hints from full_text when possible, and detect pauses.
    """
    pauses: list[dict] = []
    if not words:
        return [], pauses

    # Build a set of sentence-break positions from punctuation in full_text
    punct_after_indices: set[int] = set()
    clean_idx = 0
    for ch in full_text:
        if ch in "，。！？；：、,.!?;:\n":
            if clean_idx > 0:
                punct_after_indices.add(clean_idx - 1)
        elif not ch.isspace():
            clean_idx += 1

    segments: list[dict] = []
    buf: list[dict] = []
    char_cursor = 0

    def flush_buf() -> None:
        nonlocal buf
        if not buf:
            return
        # Join CJK cleanly without extra spaces, keep space between consecutive Latin tokens
        parts: list[str] = []
        for idx, w in enumerate(buf):
            tok = w["text"]
            if idx > 0 and tok.isascii() and parts[-1].isascii():
                parts.append(" " + tok)
            else:
                parts.append(tok)
        seg_text = "".join(parts).strip()
        segments.append(
            {
                "id": len(segments) + 1,
                "start": round(buf[0]["start"], 3),
                "end": round(buf[-1]["end"], 3),
                "text": seg_text,
                "words": buf,
            }
        )
        buf = []

    for i, w in enumerate(words):
        if i > 0:
            gap = round(w["start"] - words[i - 1]["end"], 3)
            if gap >= pause_split_sec:
                pauses.append(
                    {
                        "start": round(words[i - 1]["end"], 3),
                        "end": round(w["start"], 3),
                        "duration": gap,
                    }
                )
                flush_buf()

        buf.append(w)
        tok_len = len(w["text"])
        token_end_char_idx = char_cursor + tok_len - 1
        char_cursor += tok_len

        cur_len = sum(len(x["text"]) for x in buf)
        hit_punct = any(
            idx in punct_after_indices
            for idx in range(token_end_char_idx, token_end_char_idx + 1)
        )
        if cur_len >= max_chars or (hit_punct and cur_len >= 5):
            flush_buf()

    flush_buf()
    return segments, pauses


def write_srt(segments: list[dict], srt_path: Path) -> None:
    lines: list[str] = []
    for seg in segments:
        lines.append(str(seg["id"]))
        lines.append(f"{format_srt_ts(seg['start'])} --> {format_srt_ts(seg['end'])}")
        lines.append(seg["text"])
        lines.append("")
    srt_path.write_text("\n".join(lines), encoding="utf-8")


def resolve_model_path(model_id_or_path: str, source: str) -> str:
    """Resolve local path, or download via ModelScope when source=='modelscope'."""
    p = Path(model_id_or_path)
    if p.exists():
        return str(p.resolve())
    if source == "modelscope":
        from modelscope import snapshot_download

        print(f"[align] Resolving model via ModelScope: {model_id_or_path}", file=sys.stderr)
        return snapshot_download(model_id_or_path)
    return model_id_or_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Transcribe and force-align audio with Qwen3-ASR + Qwen3-ForcedAligner.")
    parser.add_argument("--audio", required=True, help="Path to 16kHz mono WAV or video/audio file")
    parser.add_argument("--out-dir", required=True, help="Output directory for alignment.json & subtitles.srt")
    parser.add_argument("--language", default="Chinese", help="Language name (e.g. Chinese, English, or auto)")
    parser.add_argument("--text", default=None, help="Optional ground-truth transcript text (skips ASR)")
    parser.add_argument("--text-file", default=None, help="Optional path to ground-truth transcript text file")
    parser.add_argument("--asr-model", default="Qwen/Qwen3-ASR-0.6B", help="Repo id or local path for Qwen3-ASR")
    parser.add_argument("--aligner-model", default="Qwen/Qwen3-ForcedAligner-0.6B", help="Repo id or local path for Qwen3-ForcedAligner")
    parser.add_argument("--model-source", choices=["modelscope", "huggingface"], default="modelscope", help="Model download source")
    parser.add_argument("--max-chars", type=int, default=16, help="Max characters per subtitle segment")
    parser.add_argument("--pause-sec", type=float, default=0.38, help="Silence gap threshold (sec) to split segments & record pauses")
    args = parser.parse_args()

    audio_path = Path(args.audio).resolve()
    if not audio_path.exists():
        raise FileNotFoundError(f"Audio file not found: {audio_path}")

    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    device = "cuda:0" if torch.cuda.is_available() else "cpu"
    dtype = torch.bfloat16 if device.startswith("cuda") else torch.float32
    lang_arg = None if args.language.lower() == "auto" else args.language

    ref_text = args.text
    if args.text_file:
        ref_text = Path(args.text_file).read_text(encoding="utf-8").strip()

    words: list[dict] = []
    detected_lang = args.language
    full_text = ""

    aligner_path = resolve_model_path(args.aligner_model, args.model_source)

    if ref_text:
        print(f"[align] Running Qwen3ForcedAligner directly on {device} ({dtype})...", file=sys.stderr)
        aligner = Qwen3ForcedAligner.from_pretrained(
            aligner_path,
            dtype=dtype,
            device_map=device,
        )
        results = aligner.align(
            audio=str(audio_path),
            text=ref_text,
            language=lang_arg or "Chinese",
        )
        full_text = ref_text
        for item in results[0].items:
            words.append(
                {
                    "text": item.text,
                    "start": round(float(item.start_time), 3),
                    "end": round(float(item.end_time), 3),
                }
            )
    else:
        asr_path = resolve_model_path(args.asr_model, args.model_source)
        print(
            f"[align] Loading {asr_path} + {aligner_path} on {device} ({dtype})...",
            file=sys.stderr,
        )
        model = Qwen3ASRModel.from_pretrained(
            asr_path,
            dtype=dtype,
            device_map=device,
            max_inference_batch_size=8,
            max_new_tokens=512,
            forced_aligner=aligner_path,
            forced_aligner_kwargs={"dtype": dtype, "device_map": device},
        )
        results = model.transcribe(
            audio=str(audio_path),
            language=lang_arg,
            return_time_stamps=True,
        )
        res = results[0]
        full_text = res.text.strip()
        detected_lang = res.language or (args.language if args.language else "unknown")
        if res.time_stamps is not None:
            for item in res.time_stamps.items:
                words.append(
                    {
                        "text": item.text,
                        "start": round(float(item.start_time), 3),
                        "end": round(float(item.end_time), 3),
                    }
                )

    segments, pauses = build_segments(
        words=words,
        full_text=full_text,
        max_chars=args.max_chars,
        pause_split_sec=args.pause_sec,
    )

    payload = {
        "audio": str(audio_path),
        "device": device,
        "language": detected_lang,
        "full_text": full_text,
        "word_count": len(words),
        "segment_count": len(segments),
        "pause_count": len(pauses),
        "segments": segments,
        "pauses": pauses,
        "words": words,
    }

    align_json = out_dir / "alignment.json"
    srt_path = out_dir / "subtitles.srt"
    align_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    write_srt(segments, srt_path)

    print(
        json.dumps(
            {
                "alignment_json": str(align_json),
                "srt": str(srt_path),
                "language": detected_lang,
                "word_count": len(words),
                "segment_count": len(segments),
                "pause_count": len(pauses),
                "preview_text": full_text[:120],
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
