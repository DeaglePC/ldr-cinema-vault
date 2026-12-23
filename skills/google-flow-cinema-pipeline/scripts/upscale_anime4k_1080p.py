#!/usr/bin/env python3
"""
Apple Silicon GPU Anime4K v4.0 CNN 1080p Batch Neural Upscaler
Upscales 720p 2D / Ligne-Claire / Anime / Comic video clips to crisp 1920x1080
at ~75-80 fps on Apple M-series GPU via mpv --vf=gpu + MoltenVK + h264_videotoolbox.

Usage:
  python3 upscale_anime4k_1080p.py --clips-dir ./clips --out-dir ./build/upscaled_1080p
"""
import argparse
import os
import subprocess
import sys
import time
import urllib.request
import zipfile
from pathlib import Path

ANIME4K_URL = "https://github.com/bloc97/Anime4K/releases/download/v4.0.1/Anime4K_v4.0.zip"
REQUIRED_SHADERS = [
    "Anime4K_Clamp_Highlights.glsl",
    "Anime4K_Restore_CNN_M.glsl",
    "Anime4K_Upscale_CNN_x2_M.glsl",
]


def ensure_shaders(shader_dir: Path) -> str:
    shader_dir.mkdir(parents=True, exist_ok=True)
    missing = [s for s in REQUIRED_SHADERS if not (shader_dir / s).exists()]
    if missing:
        zip_path = shader_dir / "Anime4K_v4.0.zip"
        print(f"Downloading Anime4K v4.0.1 GLSL shaders to {shader_dir}...", flush=True)
        urllib.request.urlretrieve(ANIME4K_URL, zip_path)
        with zipfile.ZipFile(zip_path, "r") as zf:
            zf.extractall(shader_dir)
        zip_path.unlink(missing_ok=True)
    return ":".join(str(shader_dir / s) for s in REQUIRED_SHADERS)


def main():
    ap = argparse.ArgumentParser(description="Anime4K CNN 1080p batch upscaler via mpv GPU")
    ap.add_argument("--clips-dir", required=True, help="Directory containing source 720p .mp4 clips")
    ap.add_argument("--out-dir", required=True, help="Output directory for 1080p video-only .mp4 clips")
    ap.add_argument("--shader-dir", default="/tmp/anime4k", help="Directory for Anime4K GLSL shaders")
    ap.add_argument("--width", type=int, default=1920)
    ap.add_argument("--height", type=int, default=1080)
    ap.add_argument("--bitrate", default="12000k", help="VideoToolbox H.264 target bitrate")
    ap.add_argument("--force", action="store_true", help="Re-upscale even if output file already exists")
    args = ap.parse_args()

    clips_dir = Path(args.clips_dir)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    shaders = ensure_shaders(Path(args.shader_dir))

    clips = sorted(p for p in clips_dir.glob("*.mp4") if not p.name.startswith("."))
    if not clips:
        print(f"ERROR: No .mp4 files found in {clips_dir}", file=sys.stderr)
        sys.exit(1)

    t0 = time.time()
    ok = 0
    for idx, inp in enumerate(clips, 1):
        outp = out_dir / inp.name
        if not args.force and outp.exists() and outp.stat().st_size > 1_500_000:
            ok += 1
            print(f"[SKIP {idx}/{len(clips)}] {inp.name} ({outp.stat().st_size/1e6:.1f} MB)", flush=True)
            continue

        ts = time.time()
        cmd = [
            "mpv", "--no-config", "--no-audio", "--really-quiet",
            f"--vf=gpu=w={args.width}:h={args.height}",
            f"--glsl-shaders={shaders}",
            "--ovc=h264_videotoolbox",
            f"--ovcopts=b={args.bitrate}",
            f"--o={outp}",
            str(inp),
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        dt = time.time() - ts
        sz = outp.stat().st_size if outp.exists() else 0
        if res.returncode == 0 and sz > 500_000:
            ok += 1
            print(f"[OK {ok}/{len(clips)}] {inp.name} -> {args.width}x{args.height} in {dt:.1f}s ({sz/1e6:.1f} MB)", flush=True)
        else:
            print(f"[FAIL] {inp.name} rc={res.returncode} sz={sz} err={res.stderr[-250:]}", flush=True)

    print(f"DONE {ok}/{len(clips)} in {time.time() - t0:.1f}s", flush=True)
    if ok != len(clips):
        sys.exit(2)


if __name__ == "__main__":
    main()
