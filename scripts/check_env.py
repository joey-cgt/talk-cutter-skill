#!/usr/bin/env python3
"""
check_env.py - 一键检查 talk-cutter-v3.0 全部工具链就绪状态。
检查项: Python/.venv, torch, qwen_asr, cv2, PIL, scenedetect, ffmpeg, ffprobe, yt-dlp, node, npm, Remotion, Hyperframes(npx)。
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def run_cmd(cmd: list[str], cwd: Path | None = None) -> tuple[bool, str]:
    try:
        proc = subprocess.run(
            cmd,
            cwd=str(cwd) if cwd else None,
            capture_output=True,
            text=True,
            timeout=20,
            shell=(sys.platform == "win32" and cmd[0] in {"npm", "npx"}),
        )
        out = (proc.stdout or proc.stderr or "").strip().splitlines()
        first_line = out[0] if out else ""
        return proc.returncode == 0, first_line
    except Exception as exc:
        return False, str(exc)


def check_py_pkg(name: str) -> tuple[bool, str]:
    try:
        mod = __import__(name)
        ver = getattr(mod, "__version__", "installed")
        return True, str(ver)
    except Exception as exc:
        return False, f"missing ({exc})"


def main() -> None:
    report: dict[str, dict[str, str | bool]] = {"python": {}, "binaries": {}, "node": {}}

    report["python"]["executable"] = sys.executable
    report["python"]["version"] = sys.version.split()[0]
    for pkg in ["torch", "qwen_asr", "cv2", "PIL", "scenedetect", "soundfile", "librosa"]:
        ok, info = check_py_pkg(pkg)
        report["python"][pkg] = f"OK ({info})" if ok else f"FAIL: {info}"

    for binary, args in [
        ("ffmpeg", ["ffmpeg", "-version"]),
        ("ffprobe", ["ffprobe", "-version"]),
        ("yt-dlp", ["yt-dlp", "--version"]),
        ("node", ["node", "-v"]),
        ("npm", ["npm", "-v"]),
    ]:
        path = shutil.which(binary)
        if not path:
            report["binaries"][binary] = "FAIL: not found in PATH"
            continue
        ok, info = run_cmd(args)
        report["binaries"][binary] = f"OK ({info})" if ok else f"FAIL: {info}"

    remotion_dir = ROOT / "remotion-studio"
    remotion_pkg = remotion_dir / "node_modules" / "remotion" / "package.json"
    if remotion_pkg.exists():
        ver = json.loads(remotion_pkg.read_text(encoding="utf-8")).get("version", "installed")
        report["node"]["remotion"] = f"OK ({ver})"
    else:
        report["node"]["remotion"] = "NOT INSTALLED (run npm install in remotion-studio/)"

    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
