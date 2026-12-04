#!/usr/bin/env python3
"""
index_broll.py - 混合 B-roll 素材库增量扫描、代表帧抽帧、网格图拼装与语义标签持久化工具。
设计目标:
  1. 递归扫描指定 B-roll 文件夹（支持视频 + 图片、横竖屏混杂、任意杂乱文件名）
  2. 以 (relative_path, size, mtime_ns) 做增量缓存：已有且未变更的素材直接复用语义标签，绝不重复抽帧/重复理解
  3. 对新增/变更素材抽取代表帧（图片 1 帧、短视频 1~2 帧、长视频 3~4 帧），并拼装带素材 ID / 横竖屏 / 时长 / 时间码的高清 Contact Sheet
  4. 支持 --apply-tags tags.json 将多模态视觉理解产出的语义标签写回持久化索引，供后续任意项目秒级复用
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import subprocess
import sys
from pathlib import Path

import cv2
from PIL import Image, ImageDraw, ImageFont

VIDEO_EXTS = {".mp4", ".mov", ".mkv", ".webm", ".avi", ".m4v", ".ts"}
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
ROOT = Path(__file__).resolve().parent.parent


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "C:/Windows/Fonts/msyhbd.ttc",
        "C:/Windows/Fonts/consolab.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
        "/System/Library/Fonts/PingFang.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                continue
    return ImageFont.load_default()


def folder_cache_key(broll_dir: Path) -> str:
    norm = str(broll_dir.resolve()).lower()
    h = hashlib.sha1(norm.encode("utf-8")).hexdigest()[:10]
    slug = "".join(ch if ch.isalnum() else "_" for ch in broll_dir.name).strip("_")[:24] or "broll"
    return f"{slug}_{h}"


def probe_video_meta(path: Path) -> dict:
    proc = subprocess.run(
        [
            "ffprobe",
            "-v",
            "quiet",
            "-print_format",
            "json",
            "-show_format",
            "-show_streams",
            str(path),
        ],
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"ffprobe failed on {path}: {proc.stderr}")
    raw = json.loads(proc.stdout)
    v_stream = next((s for s in raw.get("streams", []) if s.get("codec_type") == "video"), None)
    if not v_stream:
        raise ValueError(f"No video stream in {path}")

    w = int(v_stream.get("width", 0))
    h = int(v_stream.get("height", 0))
    rotation = 0
    for sd in v_stream.get("side_data_list", []):
        if "rotation" in sd:
            rotation = int(sd["rotation"])
    if abs(rotation) in (90, 270):
        w, h = h, w

    fps_str = v_stream.get("avg_frame_rate") or v_stream.get("r_frame_rate") or "30/1"
    if "/" in fps_str:
        n, d = fps_str.split("/", 1)
        fps = round(float(n) / float(d), 2) if float(d) != 0 else 30.0
    else:
        fps = round(float(fps_str), 2)

    dur = float(raw.get("format", {}).get("duration") or v_stream.get("duration") or 0.0)
    orient = "portrait" if h > w else ("square" if h == w else "landscape")
    return {
        "width": w,
        "height": h,
        "orientation": orient,
        "fps": fps,
        "duration_sec": round(dur, 2),
        "video_codec": v_stream.get("codec_name"),
    }


def extract_representative_frames(
    src_path: Path,
    media_type: str,
    duration_sec: float,
    asset_id: str,
    thumbs_dir: Path,
) -> list[dict]:
    thumbs_dir.mkdir(parents=True, exist_ok=True)
    thumbs: list[dict] = []

    if media_type == "image":
        img = Image.open(src_path).convert("RGB")
        w, h = img.size
        img.thumbnail((640, 640), Image.Resampling.LANCZOS)
        out = thumbs_dir / f"{asset_id}_img.jpg"
        img.save(out, quality=88)
        thumbs.append({"timestamp_sec": 0.0, "path": str(out.resolve()), "orig_size": [w, h]})
        return thumbs

    # Video: choose representative timestamps based on duration
    if duration_sec <= 4.0:
        sample_ts = [round(max(0.2, duration_sec * 0.45), 2)]
    elif duration_sec <= 10.0:
        sample_ts = [round(duration_sec * 0.25, 2), round(duration_sec * 0.72, 2)]
    else:
        sample_ts = [
            round(duration_sec * 0.15, 2),
            round(duration_sec * 0.45, 2),
            round(duration_sec * 0.75, 2),
        ]

    # Use ffmpeg for frame extraction so HEVC/MOV rotation metadata is always honored cleanly
    for idx, ts in enumerate(sample_ts, start=1):
        out = thumbs_dir / f"{asset_id}_f{idx}_{ts:06.2f}s.jpg"
        cmd = [
            "ffmpeg",
            "-y",
            "-ss",
            str(ts),
            "-i",
            str(src_path),
            "-frames:v",
            "1",
            "-vf",
            "scale='min(640,iw)':-2",
            "-q:v",
            "3",
            str(out),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True)
        if proc.returncode == 0 and out.exists():
            thumbs.append({"timestamp_sec": ts, "path": str(out.resolve())})
    return thumbs


def make_broll_sheets(items_to_render: list[dict], sheets_dir: Path, cols: int = 3, rows: int = 4) -> list[str]:
    sheets_dir.mkdir(parents=True, exist_ok=True)
    tiles: list[dict] = []
    for item in items_to_render:
        for th in item.get("thumbs", []):
            tiles.append(
                {
                    "asset_id": item["id"],
                    "rel_path": item["rel_path"],
                    "media_type": item["media_type"],
                    "orientation": item["orientation"],
                    "duration_sec": item["duration_sec"],
                    "timestamp_sec": th["timestamp_sec"],
                    "thumb_path": th["path"],
                }
            )

    if not tiles:
        return []

    per_sheet = cols * rows
    total_sheets = math.ceil(len(tiles) / per_sheet)
    font = load_font(18)
    tile_w, tile_h = 400, 280
    header_h = 46
    pad = 10
    sheet_paths: list[str] = []

    for s_idx in range(total_sheets):
        chunk = tiles[s_idx * per_sheet : (s_idx + 1) * per_sheet]
        canvas_w = cols * (tile_w + pad) + pad
        canvas_h = rows * (tile_h + header_h + pad) + pad
        canvas = Image.new("RGB", (canvas_w, canvas_h), color=(20, 22, 28))
        draw = ImageDraw.Draw(canvas)

        for idx, tile in enumerate(chunk):
            r = idx // cols
            c = idx % cols
            x = pad + c * (tile_w + pad)
            y = pad + r * (tile_h + header_h + pad)

            draw.rectangle([x, y, x + tile_w, y + header_h], fill=(36, 40, 50))
            orient_tag = {"portrait": "9:16竖", "landscape": "16:9横", "square": "1:1方"}.get(
                tile["orientation"], tile["orientation"]
            )
            dur_str = "IMG" if tile["media_type"] == "image" else f"{tile['duration_sec']:.1f}s @{tile['timestamp_sec']:.1f}s"
            line1 = f"{tile['asset_id']} [{orient_tag} | {dur_str}]"
            fname = Path(tile["rel_path"]).name
            line2 = fname if len(fname) <= 28 else fname[:25] + "..."
            draw.text((x + 8, y + 4), line1, fill=(250, 232, 112), font=font)
            draw.text((x + 8, y + 24), line2, fill=(226, 232, 240), font=font)

            # Letterbox thumbnail into tile_w x tile_h without distortion
            draw.rectangle([x, y + header_h, x + tile_w, y + header_h + tile_h], fill=(10, 10, 14))
            try:
                im = Image.open(tile["thumb_path"]).convert("RGB")
                im.thumbnail((tile_w, tile_h), Image.Resampling.LANCZOS)
                ox = x + (tile_w - im.width) // 2
                oy = y + header_h + (tile_h - im.height) // 2
                canvas.paste(im, (ox, oy))
            except Exception:
                pass

        out = sheets_dir / f"broll_sheet_{s_idx + 1:02d}.jpg"
        canvas.save(out, quality=88)
        sheet_paths.append(str(out.resolve()))

    return sheet_paths


def main() -> None:
    parser = argparse.ArgumentParser(description="Incrementally index a B-roll folder and generate contact sheets.")
    parser.add_argument("--broll-dir", required=True, help="Path to user's B-roll library directory")
    parser.add_argument("--index-dir", default=None, help="Optional custom cache directory (defaults to workspace/broll_indexes/<hash>)")
    parser.add_argument("--apply-tags", default=None, help="Optional JSON file mapping asset_id -> semantic tags to persist into broll-index.json")
    parser.add_argument("--rebuild-sheets", action="store_true", help="Force regenerate contact sheets for all items")
    args = parser.parse_args()

    broll_dir = Path(args.broll_dir).resolve()
    if not broll_dir.exists() or not broll_dir.is_dir():
        raise FileNotFoundError(f"B-roll directory does not exist: {broll_dir}")

    cache_dir = (
        Path(args.index_dir).resolve()
        if args.index_dir
        else (ROOT / "workspace" / "broll_indexes" / folder_cache_key(broll_dir)).resolve()
    )
    cache_dir.mkdir(parents=True, exist_ok=True)
    index_path = cache_dir / "broll-index.json"
    thumbs_dir = cache_dir / "thumbs"
    sheets_dir = cache_dir / "sheets"

    # Load existing persistent index if present
    existing_by_rel: dict[str, dict] = {}
    if index_path.exists():
        old_data = json.loads(index_path.read_text(encoding="utf-8"))
        for item in old_data.get("items", []):
            existing_by_rel[item["rel_path"]] = item

    # If --apply-tags is given, merge semantic tags into existing index and exit cleanly
    if args.apply_tags:
        if not index_path.exists():
            raise FileNotFoundError(f"Run scan before --apply-tags. Index missing: {index_path}")
        index_data = json.loads(index_path.read_text(encoding="utf-8"))
        tags_map = json.loads(Path(args.apply_tags).read_text(encoding="utf-8"))
        updated = 0
        for item in index_data.get("items", []):
            if item["id"] in tags_map:
                t = tags_map[item["id"]]
                item["semantic"] = {
                    "summary": t.get("summary", ""),
                    "scene_tags": t.get("scene_tags", []),
                    "mood": t.get("mood", ""),
                    "best_subclips": t.get("best_subclips", []),
                }
                item["tagged"] = True
                updated += 1
        index_path.write_text(json.dumps(index_data, ensure_ascii=False, indent=2), encoding="utf-8")
        print(json.dumps({"index_path": str(index_path), "updated_tags": updated}, ensure_ascii=False, indent=2))
        return

    # Discover all media files recursively
    discovered: list[Path] = []
    for p in sorted(broll_dir.rglob("*")):
        if not p.is_file():
            continue
        ext = p.suffix.lower()
        if ext in VIDEO_EXTS or ext in IMAGE_EXTS:
            discovered.append(p)

    # Preserve existing IDs where possible; allocate next sequential B01, B02...
    used_nums = []
    for it in existing_by_rel.values():
        if it.get("id", "").startswith("B") and it["id"][1:].isdigit():
            used_nums.append(int(it["id"][1:]))
    next_num = max(used_nums, default=0) + 1

    new_items: list[dict] = []
    untagged_or_new: list[dict] = []
    reused_count = 0

    for p in discovered:
        rel = str(p.relative_to(broll_dir)).replace("\\", "/")
        stat = p.stat()
        size = stat.st_size
        mtime_ns = stat.st_mtime_ns
        ext = p.suffix.lower()
        media_type = "image" if ext in IMAGE_EXTS else "video"

        prev = existing_by_rel.get(rel)
        if prev and prev.get("size") == size and prev.get("mtime_ns") == mtime_ns:
            # Update absolute path in case drive/mount moved, keep cached metadata & semantic tags
            prev["abs_path"] = str(p.resolve())
            new_items.append(prev)
            reused_count += 1
            if not prev.get("tagged"):
                untagged_or_new.append(prev)
            continue

        asset_id = prev["id"] if prev else f"B{next_num:02d}"
        if not prev:
            next_num += 1

        try:
            if media_type == "image":
                with Image.open(p) as im:
                    w, h = im.size
                orient = "portrait" if h > w else ("square" if h == w else "landscape")
                meta = {"width": w, "height": h, "orientation": orient, "fps": 0, "duration_sec": 0.0, "video_codec": None}
            else:
                meta = probe_video_meta(p)

            thumbs = extract_representative_frames(
                src_path=p,
                media_type=media_type,
                duration_sec=meta["duration_sec"],
                asset_id=asset_id,
                thumbs_dir=thumbs_dir,
            )
        except Exception as exc:
            print(f"[index_broll] WARN skipping unreadable file {rel}: {exc}", file=sys.stderr)
            continue

        entry = {
            "id": asset_id,
            "rel_path": rel,
            "abs_path": str(p.resolve()),
            "media_type": media_type,
            "size": size,
            "mtime_ns": mtime_ns,
            **meta,
            "thumbs": thumbs,
            "tagged": False,
            "semantic": {"summary": "", "scene_tags": [], "mood": "", "best_subclips": []},
        }
        new_items.append(entry)
        untagged_or_new.append(entry)

    sheet_targets = new_items if args.rebuild_sheets else untagged_or_new
    sheets = make_broll_sheets(sheet_targets, sheets_dir)

    index_payload = {
        "schemaVersion": "1.0.0",
        "broll_dir": str(broll_dir),
        "cache_dir": str(cache_dir),
        "total_assets": len(new_items),
        "tagged_assets": sum(1 for x in new_items if x.get("tagged")),
        "untagged_assets": sum(1 for x in new_items if not x.get("tagged")),
        "contact_sheets": sheets,
        "items": new_items,
    }
    index_path.write_text(json.dumps(index_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        json.dumps(
            {
                "index_path": str(index_path),
                "total_assets": len(new_items),
                "reused_from_cache": reused_count,
                "needs_visual_tagging": len(untagged_or_new),
                "contact_sheets": sheets,
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
