#!/usr/bin/env python3
"""
build_sfx_library.py - TalkCutter 音效库波形自动切分、响度归一化、增量入库与 AI 双索引构建工具。

子命令:
  split            从合集音频 + 顺序清单 txt 自动按波形切分并构建完整音效库与双索引
  add              增量导入单条新音效（自动去静音头尾 + 响度归一化 + 5ms 淡入淡出 + 更新双索引）
  rebuild-catalog  从现有 sfx-index.json 重新生成 sfx-catalog.md
  search           按语义关键词 / 分类 / 模板 / 视觉组件快速检索音效
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import re
import subprocess
import sys
import wave
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFont

SAMPLE_RATE = 44100
CHANNELS = 2
HOP_SAMPLES = 220  # ~5ms @ 44.1kHz


def decode_audio_f32(audio_path: Path, sr: int = SAMPLE_RATE, channels: int = CHANNELS) -> np.ndarray:
    cmd = [
        "ffmpeg", "-v", "error",
        "-i", str(audio_path),
        "-f", "f32le", "-ac", str(channels), "-ar", str(sr),
        "-",
    ]
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, channels).copy()


def write_wav_pcm16(out_path: Path, data: np.ndarray, sr: int = SAMPLE_RATE) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    clipped = np.clip(data, -1.0, 1.0)
    pcm = np.round(clipped * 32767.0).astype("<i2")
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(clipped.shape[1])
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def frame_rms_db(wav: np.ndarray, hop: int = HOP_SAMPLES) -> np.ndarray:
    n = len(wav) // hop
    if n == 0:
        return np.array([-120.0], dtype=np.float32)
    frames = wav[: n * hop].reshape(n, hop, wav.shape[1])
    rms = np.sqrt(np.mean(frames * frames, axis=(1, 2)))
    return 20.0 * np.log10(rms + 1e-9)


def detect_segments_two_stage(
    wav: np.ndarray,
    sr: int = SAMPLE_RATE,
    coarse_db: float = -48.0,
    fine_db: float = -62.0,
    min_gap_ms: int = 300,
    pre_pad_ms: int = 10,
    post_pad_ms: int = 20,
) -> list[tuple[int, int]]:
    hop = HOP_SAMPLES
    hop_ms = hop * 1000.0 / sr
    db = frame_rms_db(wav, hop)
    n = len(db)
    min_gap_hops = max(1, int(round(min_gap_ms / hop_ms)))

    active = db > coarse_db
    coarse: list[list[int]] = []
    in_seg = False
    sil_cnt = 0
    s = e = 0
    for i, a in enumerate(active):
        if a:
            if not in_seg:
                s = i
                in_seg = True
            e = i
            sil_cnt = 0
        elif in_seg:
            sil_cnt += 1
            if sil_cnt >= min_gap_hops:
                coarse.append([s, e])
                in_seg = False
    if in_seg:
        coarse.append([s, e])

    pre_hops = int(round(pre_pad_ms / hop_ms))
    post_hops = int(round(post_pad_ms / hop_ms))
    refined: list[tuple[int, int]] = []
    for idx, (cs, ce) in enumerate(coarse):
        left_lim = 0 if idx == 0 else (coarse[idx - 1][1] + cs) // 2
        right_lim = n - 1 if idx == len(coarse) - 1 else (ce + coarse[idx + 1][0]) // 2
        rs = cs
        while rs > left_lim and db[rs - 1] > fine_db:
            rs -= 1
        re_i = ce
        while re_i < right_lim and db[re_i + 1] > fine_db:
            re_i += 1
        rs = max(left_lim, rs - pre_hops)
        re_i = min(right_lim, re_i + post_hops)
        refined.append((rs * hop, min(len(wav), (re_i + 1) * hop)))
    return refined


def trim_single_clip(wav: np.ndarray, sr: int = SAMPLE_RATE) -> np.ndarray:
    segs = detect_segments_two_stage(wav, sr=sr, coarse_db=-50.0, fine_db=-64.0, min_gap_ms=400)
    if not segs:
        return wav
    return wav[segs[0][0] : segs[-1][1]].copy()


def normalize_and_fade(
    clip: np.ndarray,
    sr: int = SAMPLE_RATE,
    target_active_rms_db: float = -16.0,
    peak_ceiling_db: float = -1.5,
    max_boost_db: float = 16.0,
    max_cut_db: float = -12.0,
    fade_ms: float = 5.0,
) -> tuple[np.ndarray, dict[str, float]]:
    raw_peak = float(np.max(np.abs(clip))) + 1e-9
    raw_rms = float(np.sqrt(np.mean(clip * clip))) + 1e-9
    db_frames = frame_rms_db(clip, hop=HOP_SAMPLES)
    max_frame_db = float(np.max(db_frames))
    active_mask = db_frames >= (max_frame_db - 20.0)
    if np.any(active_mask):
        active_lin = np.power(10.0, db_frames[active_mask] / 10.0)
        active_rms_db = 10.0 * math.log10(float(np.mean(active_lin)) + 1e-12)
    else:
        active_rms_db = 20.0 * math.log10(raw_rms)

    desired_gain_db = target_active_rms_db - active_rms_db
    desired_gain_db = max(max_cut_db, min(max_boost_db, desired_gain_db))

    raw_peak_db = 20.0 * math.log10(raw_peak)
    max_allowed_gain_db = peak_ceiling_db - raw_peak_db
    applied_gain_db = min(desired_gain_db, max_allowed_gain_db)

    gain_lin = 10.0 ** (applied_gain_db / 20.0)
    out = clip * gain_lin

    fade_samples = min(int(round(fade_ms * sr / 1000.0)), len(out) // 4)
    if fade_samples > 1:
        ramp = 0.5 - 0.5 * np.cos(np.linspace(0.0, math.pi, fade_samples, dtype=np.float32))
        out[:fade_samples] *= ramp[:, None]
        out[-fade_samples:] *= ramp[::-1, None]

    out_peak_idx = int(np.argmax(np.max(np.abs(out), axis=1)))
    out_peak_db = 20.0 * math.log10(float(np.max(np.abs(out))) + 1e-9)
    out_rms_db = 20.0 * math.log10(float(np.sqrt(np.mean(out * out))) + 1e-9)

    stats = {
        "durationSec": round(len(out) / sr, 3),
        "peakOffsetSec": round(out_peak_idx / sr, 3),
        "rawPeakDb": round(raw_peak_db, 1),
        "rawRmsDb": round(20.0 * math.log10(raw_rms), 1),
        "appliedGainDb": round(applied_gain_db, 1),
        "peakDb": round(out_peak_db, 1),
        "rmsDb": round(out_rms_db, 1),
    }
    return out, stats


def parse_manifest_txt(manifest_path: Path) -> list[dict[str, Any]]:
    raw_lines = [ln.strip() for ln in manifest_path.read_text(encoding="utf-8").splitlines() if ln.strip()]
    items: list[dict[str, Any]] = []
    for ln in raw_lines:
        if ln.startswith("序号"):
            continue
        m = re.match(r"^(\d+)\s*[.、．]\s*(.+)$", ln)
        if not m:
            continue
        idx = int(m.group(1))
        body = m.group(2).strip()
        if "适用于" in body:
            name_part, use_part = body.split("适用于", 1)
            name = name_part.strip(" 。，,")
            use_case = use_part.strip(" 。，,")
        else:
            name = body.strip(" 。，,")
            use_case = ""
        items.append({"index": idx, "name": name, "useCase": use_case, "rawLine": ln})
    return items


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        r"C:\Windows\Fonts\msyh.ttc",
        r"C:\Windows\Fonts\simhei.ttf",
        r"C:\Windows\Fonts\arial.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def render_waveform_qa_sheet(
    clips: list[tuple[dict[str, Any], np.ndarray]],
    out_image: Path,
    cols: int = 5,
) -> None:
    out_image.parent.mkdir(parents=True, exist_ok=True)
    rows = math.ceil(len(clips) / cols)
    cell_w, cell_h = 340, 128
    pad_x, pad_y = 14, 14
    header_h = 56
    img_w = cols * cell_w + (cols + 1) * pad_x
    img_h = header_h + rows * cell_h + (rows + 1) * pad_y

    img = Image.new("RGB", (img_w, img_h), (15, 18, 26))
    draw = ImageDraw.Draw(img)
    f_title = load_font(22)
    f_lbl = load_font(13)
    f_small = load_font(11)

    draw.text(
        (pad_x, 14),
        f"TalkCutter SFX Library Waveform QA ({len(clips)} clips | 44.1kHz 16-bit WAV | Normalized -16dBFS RMS / -1.5dBFS Peak)",
        fill=(235, 240, 250),
        font=f_title,
    )

    for idx, (meta, wav) in enumerate(clips):
        r, c = divmod(idx, cols)
        x0 = pad_x + c * (cell_w + pad_x)
        y0 = header_h + pad_y + r * (cell_h + pad_y)
        x1, y1 = x0 + cell_w, y0 + cell_h

        draw.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=(24, 29, 42), outline=(54, 65, 88), width=1)
        title_txt = f"{meta['index']:02d} {meta['name'][:14]}"
        draw.text((x0 + 8, y0 + 6), title_txt, fill=(248, 250, 252), font=f_lbl)
        sub_txt = f"{meta['durationSec']:.2f}s | pk@{meta['peakOffsetSec']:.2f}s | {meta['alignMode']} | {meta['category']}"
        draw.text((x0 + 8, y0 + 25), sub_txt, fill=(148, 163, 184), font=f_small)

        wx0, wx1 = x0 + 8, x1 - 8
        wy0, wy1 = y0 + 44, y1 - 10
        mid_y = (wy0 + wy1) // 2
        half_h = (wy1 - wy0) // 2 - 2
        draw.rectangle([wx0, wy0, wx1, wy1], fill=(14, 17, 24))
        draw.line([(wx0, mid_y), (wx1, mid_y)], fill=(45, 55, 72), width=1)

        mono = np.mean(wav, axis=1)
        bins = max(1, wx1 - wx0)
        chunk = max(1, len(mono) // bins)
        usable = mono[: bins * chunk].reshape(bins, chunk)
        mins = np.min(usable, axis=1)
        maxs = np.max(usable, axis=1)
        for bx in range(bins):
            y_top = int(mid_y - maxs[bx] * half_h)
            y_bot = int(mid_y - mins[bx] * half_h)
            draw.line([(wx0 + bx, y_top), (wx0 + bx, y_bot)], fill=(56, 189, 248), width=1)

        # Peak marker line
        if meta["durationSec"] > 0:
            px = wx0 + int(min(1.0, meta["peakOffsetSec"] / meta["durationSec"]) * (bins - 1))
            draw.line([(px, wy0), (px, wy1)], fill=(250, 204, 21), width=2)

    img.save(out_image)


def render_catalog_markdown(index_data: dict[str, Any]) -> str:
    categories: dict[str, str] = index_data.get("categories", {})
    items: list[dict[str, Any]] = index_data.get("items", [])

    lines: list[str] = [
        "# TalkCutter AI 音效库速查表 (`sfx-catalog.md`)",
        "",
        f"- **音频规格**：`{index_data['audioSpec']['sampleRate']}Hz` / `{index_data['audioSpec']['bitDepth']}-bit` / `{index_data['audioSpec']['channels']}ch WAV`（去头尾静音 + 活跃 RMS 归一化至 `-16 dBFS` / 峰值上限 `-1.5 dBFS` + `5ms` 防爆音淡入淡出）",
        f"- **总条数**：`{len(items)}` 条（最后更新：`{index_data['updatedAt']}`）",
        "- **卡点模式说明**：`start` = 音效起点对齐目标时间 `atSec`；`peak` = 音效能量峰值 `peakOffsetSec` 对齐目标时间 `atSec`（Remotion `SfxTrack` 自动前移起播，适合转场“唰/呼/闪光”类音效）。",
        "",
        "## 按场景分类速查",
        "",
    ]

    by_cat: dict[str, list[dict[str, Any]]] = {}
    for it in items:
        by_cat.setdefault(it["category"], []).append(it)

    for cat_key, cat_desc in categories.items():
        cat_items = by_cat.get(cat_key, [])
        if not cat_items:
            continue
        lines.append(f"### `{cat_key}` — {cat_desc}")
        lines.append("")
        lines.append("| ID | 名称（别名） | 适用场景 & 关键词 | 时长 / 峰值 / 对齐 | 建议音量 | 适配模板 | 视觉组件绑定 |")
        lines.append("| :--- | :--- | :--- | :--- | :--- | :--- | :--- |")
        for it in cat_items:
            aliases = [a for a in it.get("aliases", []) if a != it["name"]]
            name_col = f"**{it['name']}**" + (f"（{'/'.join(aliases[:2])}）" if aliases else "")
            kw_col = f"{it['useCase']}｜`{'、'.join(it.get('keywords', [])[:5])}`"
            time_col = f"`{it['durationSec']:.2f}s` / pk `{it['peakOffsetSec']:.2f}s` / `{it['alignMode']}`"
            vol_col = f"`{it['suggestedVolume']:.2f}`"
            tpl_col = ", ".join(f"`{t}`" for t in it.get("templateFit", []))
            vis_col = ", ".join(f"`{v}`" for v in it.get("visualBindings", [])[:3])
            lines.append(f"| `{it['id']}` | {name_col} | {kw_col} | {time_col} | {vol_col} | {tpl_col} | {vis_col} |")
        lines.append("")

    # Any extra category not listed in categories dict
    for cat_key, cat_items in by_cat.items():
        if cat_key in categories:
            continue
        lines.append(f"### `{cat_key}`")
        lines.append("")
        lines.append("| ID | 名称 | 适用场景 | 时长 / 峰值 / 对齐 | 建议音量 |")
        lines.append("| :--- | :--- | :--- | :--- | :--- |")
        for it in cat_items:
            lines.append(
                f"| `{it['id']}` | **{it['name']}** | {it['useCase']} | "
                f"`{it['durationSec']:.2f}s` / pk `{it['peakOffsetSec']:.2f}s` / `{it['alignMode']}` | `{it['suggestedVolume']:.2f}` |"
            )
        lines.append("")

    lines.extend([
        "## 增量扩展方式",
        "",
        "日后新增单条音效无需重切全库，直接运行：",
        "```powershell",
        r'.venv\Scripts\python.exe scripts\build_sfx_library.py add --file "新音效.mp3" --name "清脆翻页" --slug "clean_page_turn" --use-case "出现卡片" --category "transition" --keywords "翻页,卡片,切换" --align-mode "start" --volume 0.40',
        "```",
        "",
    ])
    return "\n".join(lines)


def slugify_fallback(name: str, index: int) -> str:
    ascii_part = re.sub(r"[^a-zA-Z0-9]+", "_", name).strip("_").lower()
    return ascii_part if ascii_part else f"sfx_{index:02d}"


def cmd_split(args: argparse.Namespace) -> None:
    audio_path = Path(args.audio).resolve()
    manifest_path = Path(args.manifest).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    seed_map: dict[int, dict[str, Any]] = {}
    categories: dict[str, str] = {}
    if args.seed_catalog and Path(args.seed_catalog).exists():
        seed = json.loads(Path(args.seed_catalog).read_text(encoding="utf-8"))
        categories = seed.get("categories", {})
        for entry in seed.get("entries", []):
            seed_map[int(entry["index"])] = entry

    manifest_items = parse_manifest_txt(manifest_path)
    wav = decode_audio_f32(audio_path, sr=SAMPLE_RATE, channels=CHANNELS)
    segments = detect_segments_two_stage(
        wav,
        sr=SAMPLE_RATE,
        coarse_db=args.coarse_db,
        fine_db=args.fine_db,
        min_gap_ms=args.min_gap_ms,
    )

    if len(segments) != len(manifest_items):
        raise SystemExit(
            f"[ERROR] 波形检测到 {len(segments)} 段，但清单有 {len(manifest_items)} 条！请微调 --coarse-db 或 --min-gap-ms。"
        )

    index_items: list[dict[str, Any]] = []
    qa_clips: list[tuple[dict[str, Any], np.ndarray]] = []
    min_gap_sec = 999.0

    for i, ((s_idx, e_idx), man) in enumerate(zip(segments, manifest_items)):
        if i > 0:
            gap = (s_idx - segments[i - 1][1]) / SAMPLE_RATE
            min_gap_sec = min(min_gap_sec, gap)

        idx_num = man["index"]
        seed_entry = seed_map.get(idx_num, {})
        slug = seed_entry.get("slug") or slugify_fallback(man["name"], idx_num)
        sfx_id = f"sfx_{idx_num:02d}_{slug}"
        wav_filename = f"{idx_num:02d}_{slug}.wav"
        wav_path = out_dir / wav_filename

        clip_raw = wav[s_idx:e_idx].copy()
        clip_proc, stats = normalize_and_fade(clip_raw, sr=SAMPLE_RATE)
        write_wav_pcm16(wav_path, clip_proc, sr=SAMPLE_RATE)

        aliases = list(dict.fromkeys([man["name"], *seed_entry.get("aliases", [])]))
        keywords = list(dict.fromkeys([
            *seed_entry.get("keywords", []),
            *[k.strip() for k in re.split(r"[、，,\s]+", man["useCase"]) if k.strip()],
        ]))

        item = {
            "id": sfx_id,
            "index": idx_num,
            "slug": slug,
            "name": man["name"],
            "aliases": aliases,
            "useCase": man["useCase"],
            "category": seed_entry.get("category", "ui_pop"),
            "mood": seed_entry.get("mood", []),
            "keywords": keywords,
            "visualBindings": seed_entry.get("visualBindings", []),
            "templateFit": seed_entry.get("templateFit", ["cream-knowledge-host", "editorial-kinetic-serif"]),
            "alignMode": seed_entry.get("alignMode", "start"),
            "suggestedVolume": float(seed_entry.get("suggestedVolume", 0.38)),
            "file": f"sfx/{wav_filename}",
            "sourceSpanSec": [round(s_idx / SAMPLE_RATE, 3), round(e_idx / SAMPLE_RATE, 3)],
            **stats,
        }
        index_items.append(item)
        qa_clips.append((item, clip_proc))

    now_iso = dt.datetime.now().astimezone().isoformat(timespec="seconds")
    index_data = {
        "schemaVersion": "1.0.0",
        "updatedAt": now_iso,
        "sourceBundle": {
            "audioFile": audio_path.name,
            "manifestFile": manifest_path.name,
            "segmentCount": len(segments),
            "minInterSegmentGapSec": round(min_gap_sec, 3),
        },
        "audioSpec": {
            "format": "wav",
            "sampleRate": SAMPLE_RATE,
            "bitDepth": 16,
            "channels": CHANNELS,
            "targetActiveRmsDb": -16.0,
            "peakCeilingDb": -1.5,
            "fadeMs": 5.0,
        },
        "categories": categories,
        "items": index_items,
    }

    index_path = out_dir / "sfx-index.json"
    catalog_path = out_dir / "sfx-catalog.md"
    index_path.write_text(json.dumps(index_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    catalog_path.write_text(render_catalog_markdown(index_data), encoding="utf-8")

    qa_out = Path(args.qa_image).resolve()
    render_waveform_qa_sheet(qa_clips, qa_out)

    print(f"[OK] 成功切分 {len(index_items)} 条 WAV 音效 -> {out_dir}")
    print(f"[OK] 最小段间静音间隔: {min_gap_sec:.3f}s")
    print(f"[OK] 索引已生成: {index_path}")
    print(f"[OK] 速查表已生成: {catalog_path}")
    print(f"[OK] 波形验收图已生成: {qa_out}")


DEFAULT_CATEGORIES: dict[str, str] = {
    "transition": "转场/切镜/闪回（高音闪光、唰、呼、翻页、闪回）",
    "ui_pop": "UI 提示/知识点/文字弹出（Ding、叮叮叮、啵、鼠标单击、嘟咚、打响指、UI滑动）",
    "emphasis_impact": "重点强调/撞击/定音（系统音、悬疑咚、碰撞、拳击砰、匕首）",
    "suspense_tension": "悬疑/紧张/痛点铺垫（滴水、轻敲、紧张叮咚、沉重心跳、空旷咚、颤抖）",
    "question_doubt": "疑问/困惑/设问（低声滴水、疑问啊、疑惑）",
    "positive_reward": "肯定/正确/干货/喝彩（金币、哇呜、仙尘、喝彩、正确）",
    "negative_fail": "错误/失落/反面案例（笛子、失落、综艺咚）",
    "comic_variety": "综艺/卡通/尴尬/转折（弹簧拉伸、布谷鸟/不顾、卡通挤压、惊讶嚯、转晕）",
    "camera_foley": "镜头/拟物交互（收线放大、拍照快门）",
}


def load_or_init_index(out_dir: Path) -> dict[str, Any]:
    index_path = out_dir / "sfx-index.json"
    if index_path.exists():
        return json.loads(index_path.read_text(encoding="utf-8"))
    now_iso = dt.datetime.now().astimezone().isoformat(timespec="seconds")
    return {
        "schemaVersion": "1.0.0",
        "updatedAt": now_iso,
        "audioSpec": {
            "format": "wav",
            "sampleRate": SAMPLE_RATE,
            "bitDepth": 16,
            "channels": CHANNELS,
            "targetActiveRmsDb": -16.0,
            "peakCeilingDb": -1.5,
            "fadeMs": 5.0,
        },
        "categories": dict(DEFAULT_CATEGORIES),
        "items": [],
    }


def cmd_add(args: argparse.Namespace) -> None:
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    index_path = out_dir / "sfx-index.json"
    index_data = load_or_init_index(out_dir)
    items: list[dict[str, Any]] = index_data.get("items", [])
    next_idx = max((int(it["index"]) for it in items), default=0) + 1

    slug = args.slug or slugify_fallback(args.name, next_idx)
    sfx_id = f"sfx_{next_idx:02d}_{slug}"
    wav_filename = f"{next_idx:02d}_{slug}.wav"
    wav_path = out_dir / wav_filename

    wav_raw = decode_audio_f32(Path(args.file).resolve(), sr=SAMPLE_RATE, channels=CHANNELS)
    trimmed = trim_single_clip(wav_raw, sr=SAMPLE_RATE)
    clip_proc, stats = normalize_and_fade(trimmed, sr=SAMPLE_RATE)
    write_wav_pcm16(wav_path, clip_proc, sr=SAMPLE_RATE)

    split_csv = lambda s: [x.strip() for x in re.split(r"[、，,]+", s) if x.strip()] if s else []
    item = {
        "id": sfx_id,
        "index": next_idx,
        "slug": slug,
        "name": args.name,
        "aliases": list(dict.fromkeys([args.name, *split_csv(args.aliases)])),
        "useCase": args.use_case or "",
        "category": args.category,
        "mood": split_csv(args.mood),
        "keywords": list(dict.fromkeys([*split_csv(args.keywords), *split_csv(args.use_case)])),
        "visualBindings": split_csv(args.visual_bindings),
        "templateFit": split_csv(args.template_fit) or ["cream-knowledge-host", "editorial-kinetic-serif"],
        "alignMode": args.align_mode,
        "suggestedVolume": float(args.volume),
        "file": f"sfx/{wav_filename}",
        **stats,
    }
    items.append(item)
    index_data["items"] = items
    index_data["updatedAt"] = dt.datetime.now().astimezone().isoformat(timespec="seconds")

    index_path.write_text(json.dumps(index_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (out_dir / "sfx-catalog.md").write_text(render_catalog_markdown(index_data), encoding="utf-8")
    print(f"[OK] 已增量入库: {sfx_id} -> {wav_path} ({stats['durationSec']:.2f}s, pk@{stats['peakOffsetSec']:.2f}s)")


def cmd_import_dir(args: argparse.Namespace) -> None:
    src_dir = Path(args.dir).resolve()
    if not src_dir.is_dir():
        raise SystemExit(f"[ERROR] 目录不存在: {src_dir}")
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    index_path = out_dir / "sfx-index.json"
    index_data = load_or_init_index(out_dir)
    items: list[dict[str, Any]] = index_data.get("items", [])
    existing_names = {it["name"].strip().lower() for it in items}
    next_idx = max((int(it["index"]) for it in items), default=0) + 1

    exts = {".wav", ".mp3", ".m4a", ".aac", ".flac", ".ogg", ".opus"}
    audio_files = sorted(p for p in src_dir.iterdir() if p.is_file() and p.suffix.lower() in exts)
    if not audio_files:
        raise SystemExit(f"[ERROR] 目录中未找到音频文件: {src_dir}")

    split_csv = lambda s: [x.strip() for x in re.split(r"[、，,]+", s) if x.strip()] if s else []
    tpl_fit = split_csv(args.template_fit) or ["cream-knowledge-host", "editorial-kinetic-serif"]
    added = 0
    skipped = 0

    for fp in audio_files:
        name = fp.stem.strip()
        if name.lower() in existing_names and not args.allow_duplicate:
            skipped += 1
            continue
        slug = slugify_fallback(name, next_idx)
        sfx_id = f"sfx_{next_idx:02d}_{slug}"
        wav_filename = f"{next_idx:02d}_{slug}.wav"
        wav_path = out_dir / wav_filename

        wav_raw = decode_audio_f32(fp, sr=SAMPLE_RATE, channels=CHANNELS)
        trimmed = trim_single_clip(wav_raw, sr=SAMPLE_RATE)
        clip_proc, stats = normalize_and_fade(trimmed, sr=SAMPLE_RATE)
        write_wav_pcm16(wav_path, clip_proc, sr=SAMPLE_RATE)

        items.append({
            "id": sfx_id,
            "index": next_idx,
            "slug": slug,
            "name": name,
            "aliases": [name],
            "useCase": args.use_case or name,
            "category": args.category,
            "mood": [],
            "keywords": list(dict.fromkeys([name, *split_csv(args.keywords)])),
            "visualBindings": [],
            "templateFit": tpl_fit,
            "alignMode": args.align_mode,
            "suggestedVolume": float(args.volume),
            "file": f"sfx/{wav_filename}",
            **stats,
        })
        existing_names.add(name.lower())
        next_idx += 1
        added += 1

    index_data["items"] = items
    index_data["updatedAt"] = dt.datetime.now().astimezone().isoformat(timespec="seconds")
    index_path.write_text(json.dumps(index_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (out_dir / "sfx-catalog.md").write_text(render_catalog_markdown(index_data), encoding="utf-8")
    print(f"[OK] 批量导入完成: 新增 {added} 条，跳过重复 {skipped} 条 -> {out_dir}")


def cmd_rebuild_catalog(args: argparse.Namespace) -> None:
    out_dir = Path(args.out_dir).resolve()
    index_path = out_dir / "sfx-index.json"
    index_data = json.loads(index_path.read_text(encoding="utf-8"))
    catalog_path = out_dir / "sfx-catalog.md"
    catalog_path.write_text(render_catalog_markdown(index_data), encoding="utf-8")
    print(f"[OK] 已重建速查表: {catalog_path}")


def cmd_search(args: argparse.Namespace) -> None:
    index_path = Path(args.out_dir).resolve() / "sfx-index.json"
    index_data = json.loads(index_path.read_text(encoding="utf-8"))
    q = (args.query or "").strip().lower()
    results: list[tuple[int, dict[str, Any]]] = []

    for it in index_data.get("items", []):
        if args.category and it["category"] != args.category:
            continue
        if args.template and args.template not in it.get("templateFit", []):
            continue
        if args.visual and not any(args.visual.lower() in vb.lower() for vb in it.get("visualBindings", [])):
            continue
        score = 1
        if q:
            haystack = " ".join([
                it["id"], it["name"], it["useCase"], it["category"],
                *it.get("aliases", []), *it.get("keywords", []), *it.get("mood", []), *it.get("visualBindings", []),
            ]).lower()
            tokens = [t for t in re.split(r"[\s,，、]+", q) if t]
            score = sum(3 if t in it["name"].lower() or t in " ".join(it.get("keywords", [])).lower() else (1 if t in haystack else 0) for t in tokens)
            if score == 0:
                continue
        results.append((score, it))

    results.sort(key=lambda x: (-x[0], x[1]["index"]))
    for score, it in results[: args.limit]:
        print(
            f"{it['id']:32s} | {it['name']:12s} | {it['category']:16s} | "
            f"{it['durationSec']:.2f}s (pk@{it['peakOffsetSec']:.2f}s {it['alignMode']:5s}) | "
            f"vol={it['suggestedVolume']:.2f} | {it['useCase']}"
        )
    if not results:
        print("(no matching SFX found)")


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="TalkCutter SFX library splitter, normalizer, and indexer")
    sub = p.add_subparsers(dest="command", required=True)

    sp = sub.add_parser("split", help="从合集音频与清单 txt 批量切分并建库")
    sp.add_argument("--audio", required=True, help="合集音频路径（mp3/wav/m4a 等）")
    sp.add_argument("--manifest", required=True, help="顺序音效说明 txt 路径")
    sp.add_argument("--out-dir", default="remotion-studio/public/sfx", help="输出 WAV 与索引目录")
    sp.add_argument("--seed-catalog", default="scripts/sfx_seed_catalog.json", help="语义补全配置 JSON")
    sp.add_argument("--qa-image", default="workspace/sfx_qa/sfx_waveform_qa.png", help="波形抽检总览图输出路径")
    sp.add_argument("--coarse-db", type=float, default=-48.0)
    sp.add_argument("--fine-db", type=float, default=-62.0)
    sp.add_argument("--min-gap-ms", type=int, default=300)
    sp.set_defaults(func=cmd_split)

    ad = sub.add_parser("add", help="增量导入单条新音效并更新双索引")
    ad.add_argument("--file", required=True, help="单条音效文件路径")
    ad.add_argument("--name", required=True, help="中文名称")
    ad.add_argument("--slug", default="", help="英文标识符（可选）")
    ad.add_argument("--use-case", default="", help="适用场景说明")
    ad.add_argument("--category", default="ui_pop")
    ad.add_argument("--aliases", default="")
    ad.add_argument("--keywords", default="")
    ad.add_argument("--mood", default="")
    ad.add_argument("--visual-bindings", default="")
    ad.add_argument("--template-fit", default="cream-knowledge-host,editorial-kinetic-serif")
    ad.add_argument("--align-mode", choices=["start", "peak"], default="start")
    ad.add_argument("--volume", type=float, default=0.38)
    ad.add_argument("--out-dir", default="remotion-studio/public/sfx")
    ad.set_defaults(func=cmd_add)

    im = sub.add_parser("import-dir", help="批量导入文件夹内的散装音频文件并增量追加到音效库")
    im.add_argument("--dir", required=True, help="包含散装音频文件的目录")
    im.add_argument("--category", default="ui_pop")
    im.add_argument("--use-case", default="")
    im.add_argument("--keywords", default="")
    im.add_argument("--template-fit", default="cream-knowledge-host,editorial-kinetic-serif")
    im.add_argument("--align-mode", choices=["start", "peak"], default="start")
    im.add_argument("--volume", type=float, default=0.38)
    im.add_argument("--allow-duplicate", action="store_true")
    im.add_argument("--out-dir", default="remotion-studio/public/sfx")
    im.set_defaults(func=cmd_import_dir)

    rb = sub.add_parser("rebuild-catalog", help="从 sfx-index.json 重建 sfx-catalog.md")
    rb.add_argument("--out-dir", default="remotion-studio/public/sfx")
    rb.set_defaults(func=cmd_rebuild_catalog)

    se = sub.add_parser("search", help="按关键词/分类/模板/视觉组件检索音效")
    se.add_argument("--query", default="")
    se.add_argument("--category", default="")
    se.add_argument("--template", default="")
    se.add_argument("--visual", default="")
    se.add_argument("--limit", type=int, default=10)
    se.add_argument("--out-dir", default="remotion-studio/public/sfx")
    se.set_defaults(func=cmd_search)

    return p


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
