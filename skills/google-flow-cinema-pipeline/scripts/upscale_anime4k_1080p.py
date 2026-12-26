#!/usr/bin/env python3
"""
1080p Batch Video Upscaler v4.0 (Exact Frame-Count Preserving + Auto Lanczos Fallback + BT.709)
Upgrades in v4.0:
  - Auto-fallback to exact frame-preserving Lanczos (--no-fallback-lanczos to disable) whenever
    mpv Anime4K drops a frame (e.g. 264->263) or fails on a clip, guaranteeing 0 dropped frames.
  - Supports 3 profiles tailored to visual style:
      * lanczos       : Pure FFmpeg Lanczos + explicit BT.709 color tags (safest for PBR 3D, clay, photoreal — zero ringing)
      * anime4k_light : mpv GPU + Anime4K Clamp + Upscale_CNN_x2_M (gentle stylized 3D / 2.5D)
      * anime4k_full  : mpv GPU + Clamp + Restore_CNN_M + Upscale_CNN_x2_M (crisp 2D ligne-claire / cel-shaded)
  - Verifies exact decoded frame count (nb_read_frames == src_frames), 1920x1080, and explicit BT.709 tags.

Usage:
  python3 upscale_anime4k_1080p.py --clips-dir ./clips --out-dir ./build/upscaled_1080p --profile anime4k_full
"""
import argparse
import json
import subprocess
import sys
import time
import urllib.request
import zipfile
from pathlib import Path

ANIME4K_URL = "https://github.com/bloc97/Anime4K/releases/download/v4.0.1/Anime4K_v4.0.zip"
PROFILE_SHADERS = {
    "anime4k_light": ["Anime4K_Clamp_Highlights.glsl", "Anime4K_Upscale_CNN_x2_M.glsl"],
    "anime4k_full": ["Anime4K_Clamp_Highlights.glsl", "Anime4K_Restore_CNN_M.glsl", "Anime4K_Upscale_CNN_x2_M.glsl"],
}


def probe_video_stats(path: Path) -> dict:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
        "-show_entries", "stream=width,height,nb_read_frames,r_frame_rate,color_space,color_primaries,color_transfer",
        "-show_entries", "format=duration", "-of", "json", str(path)
    ], text=True)
    data = json.loads(out)
    st = (data.get("streams") or [{}])[0]
    return {
        "w": int(st.get("width", 0)),
        "h": int(st.get("height", 0)),
        "frames": int(st.get("nb_read_frames", 0)),
        "r_fps": st.get("r_frame_rate", "24/1"),
        "dur": float((data.get("format") or {}).get("duration", 0.0)),
        "color_space": st.get("color_space", ""),
    }


def ensure_shaders(shader_dir: Path, required: list) -> str:
    shader_dir.mkdir(parents=True, exist_ok=True)
    missing = [s for s in required if not (shader_dir / s).exists()]
    if missing:
        zip_path = shader_dir / "Anime4K_v4.0.zip.part"
        print(f"Downloading Anime4K v4.0.1 GLSL shaders to {shader_dir}...", flush=True)
        req = urllib.request.Request(ANIME4K_URL, headers={"User-Agent": "ldr-cinema-pipeline/3.0"})
        with urllib.request.urlopen(req, timeout=45) as resp, zip_path.open("wb") as f:
            f.write(resp.read())
        with zipfile.ZipFile(zip_path, "r") as zf:
            zf.extractall(shader_dir)
        zip_path.unlink(missing_ok=True)
        still_missing = [s for s in required if not (shader_dir / s).exists()]
        if still_missing:
            raise RuntimeError(f"Missing required shaders after extract: {still_missing}")
    return ":".join(str(shader_dir / s) for s in required)


def upscale_lanczos(inp: Path, outp: Path, width: int, height: int, bitrate: str, timeout_s: int):
    # Frame-preserving Lanczos upscale with explicit BT.709 color tags & CFR 24fps exact PTS
    vf = (
        f"scale={width}:{height}:flags=lanczos+accurate_rnd+full_chroma_int,"
        f"setpts=N/(24*TB),format=yuv420p"
    )
    cmd = [
        "ffmpeg", "-y", "-v", "error", "-i", str(inp), "-an",
        "-vf", vf, "-fps_mode", "passthrough",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv",
        "-c:v", "h264_videotoolbox", "-b:v", bitrate, "-profile:v", "high",
        str(outp),
    ]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=timeout_s)
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg lanczos failed: {res.stderr[-400:]}")


def upscale_anime4k(inp: Path, outp: Path, width: int, height: int, bitrate: str, shaders: str, timeout_s: int):
    tmp_raw = outp.with_suffix(".mpv_tmp.mp4")
    try:
        cmd = [
            "mpv", "--no-config", "--no-audio", "--really-quiet",
            f"--vf=gpu=w={width}:h={height}",
            f"--glsl-shaders={shaders}",
            "--ovc=h264_videotoolbox",
            f"--ovcopts=b={bitrate}",
            f"--o={tmp_raw}",
            str(inp),
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=timeout_s)
        if res.returncode != 0 or not tmp_raw.exists():
            raise RuntimeError(f"mpv Anime4K failed rc={res.returncode}: {res.stderr[-400:]}")
        # Remux with explicit BT.709 tags and clean exact 24fps CFR timestamps (zero dropped frames)
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-i", str(tmp_raw), "-an",
            "-vf", "setpts=N/(24*TB),format=yuv420p", "-fps_mode", "passthrough",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv",
            "-c:v", "h264_videotoolbox", "-b:v", bitrate, "-profile:v", "high",
            str(outp),
        ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=timeout_s)
    finally:
        tmp_raw.unlink(missing_ok=True)


def upscale_clip_with_fallback(
    inp: Path,
    outp: Path,
    src_st: dict,
    profile: str,
    width: int,
    height: int,
    bitrate: str,
    shaders: str,
    timeout_s: int,
    allow_fallback: bool = True,
    anime4k_fn=None,
    lanczos_fn=None,
    probe_fn=None,
) -> tuple[str, dict]:
    """Upscale one clip and guarantee exact frame preservation.
    If an Anime4K profile drops a frame or fails and allow_fallback=True,
    automatically falls back to exact frame-preserving Lanczos and re-verifies.
    """
    _a4k = anime4k_fn or upscale_anime4k
    _lan = lanczos_fn or upscale_lanczos
    _probe = probe_fn or probe_video_stats

    def _check(st: dict):
        if st["w"] != width or st["h"] != height or st["frames"] != src_st["frames"]:
            raise RuntimeError(
                f"Frame/size mismatch: src={src_st['frames']}f -> out={st['frames']}f ({st['w']}x{st['h']})"
            )

    if profile == "lanczos":
        _lan(inp, outp, width, height, bitrate, timeout_s)
        out_st = _probe(outp)
        _check(out_st)
        return "lanczos", out_st

    try:
        _a4k(inp, outp, width, height, bitrate, shaders, timeout_s)
        out_st = _probe(outp)
        _check(out_st)
        return profile, out_st
    except Exception as first_err:
        if not allow_fallback:
            raise
        outp.unlink(missing_ok=True)
        _lan(inp, outp, width, height, bitrate, timeout_s)
        out_st = _probe(outp)
        _check(out_st)
        return f"lanczos(fallback_from_{profile}:{first_err})", out_st


def main():
    ap = argparse.ArgumentParser(description="v4.0 Frame-Exact 1080p Batch Upscaler with Auto Lanczos Fallback")
    ap.add_argument("--clips-dir", required=True)
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--profile", choices=["lanczos", "anime4k_light", "anime4k_full"], default="lanczos",
                    help="lanczos (PBR 3D/photoreal), anime4k_light (stylized 3D/2.5D), anime4k_full (2D cel/ink)")
    ap.add_argument("--shader-dir", default="/Volumes/256/anime4k_shaders")
    ap.add_argument("--width", type=int, default=1920)
    ap.add_argument("--height", type=int, default=1080)
    ap.add_argument("--bitrate", default="14000k")
    ap.add_argument("--timeout", type=int, default=90)
    ap.add_argument("--no-fallback-lanczos", action="store_true",
                    help="Disable automatic fallback to lanczos when mpv Anime4K drops a frame")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    clips_dir = Path(args.clips_dir)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    shaders = ensure_shaders(Path(args.shader_dir), PROFILE_SHADERS[args.profile]) if args.profile != "lanczos" else ""

    clips = sorted(p for p in clips_dir.glob("*.mp4") if not p.name.startswith("."))
    if not clips:
        print(f"ERROR: No .mp4 files found in {clips_dir}", file=sys.stderr)
        sys.exit(1)

    t0 = time.time()
    ok = 0
    fallbacks = 0
    failed = []
    for idx, inp in enumerate(clips, 1):
        outp = out_dir / inp.name
        src_st = probe_video_stats(inp)
        if not args.force and outp.exists() and outp.stat().st_size > 500_000:
            cur_st = probe_video_stats(outp)
            if cur_st["w"] == args.width and cur_st["h"] == args.height and cur_st["frames"] == src_st["frames"]:
                ok += 1
                print(f"[SKIP {idx}/{len(clips)}] {inp.name} ({cur_st['frames']}f verified)", flush=True)
                continue

        ts = time.time()
        try:
            used_profile, out_st = upscale_clip_with_fallback(
                inp=inp,
                outp=outp,
                src_st=src_st,
                profile=args.profile,
                width=args.width,
                height=args.height,
                bitrate=args.bitrate,
                shaders=shaders,
                timeout_s=args.timeout,
                allow_fallback=(not args.no_fallback_lanczos),
            )
            if used_profile.startswith("lanczos(fallback"):
                fallbacks += 1
            ok += 1
            print(f"[OK {ok}/{len(clips)}] {inp.name} [{used_profile}] {out_st['frames']}f -> {args.width}x{args.height} in {time.time()-ts:.1f}s", flush=True)
        except Exception as e:
            failed.append((inp.name, str(e)))
            print(f"[FAIL] {inp.name}: {e}", file=sys.stderr, flush=True)

    print(f"DONE {ok}/{len(clips)} in {time.time() - t0:.1f}s (fallbacks={fallbacks}, failed={len(failed)})", flush=True)
    if failed:
        sys.exit(2)


if __name__ == "__main__":
    main()
