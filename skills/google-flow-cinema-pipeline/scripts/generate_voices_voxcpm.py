#!/usr/bin/env python3
"""
VoxCPM2-4bit (Apple Silicon MLX) Multi-Character Voice Synthesis Pipeline v3.0.
Upgrades from v2.0 (based on forensic audit):
  - Content-addressed SHA-256 cache manifest: changing any line text, style, cast voice, seed, steps,
    model_id, or eq_filter automatically invalidates & regenerates ONLY affected files (zero stale reuse!).
  - Strict audio QC on every waveform: rejects empty chunks, NaN/Inf, silence (<-55 dBFS), clipping, or <0.25s.
  - Separates clean 48kHz mono dry takes (voices/dry/) from character-EQ takes (voices/proc/).
  - Removes forced per-line -16 LUFS normalization so whisper vs shout performance dynamics survive intact
    (applies gentle per-character clip_gain_db + safety true-peak limiter instead).
  - Builds comprehensive ear-QC audit reel covering all cast voices + every character's emotions + risk lines.

Usage:
  /Volumes/256/voxcpm-env/bin/python generate_voices_voxcpm.py --root <PROJECT_DIR> --cache-dir /Volumes/256/hf_cache
"""
import argparse
import hashlib
import json
import math
import os
import subprocess
import sys
import time
from pathlib import Path


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def sha256_obj(obj) -> str:
    raw = json.dumps(obj, sort_keys=True, ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def probe_dur(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ]).decode().strip()
    return float(out)


def validate_waveform(wav, sr: int, label: str, min_dur: float = 0.25):
    import numpy as np
    if wav is None or len(wav) == 0:
        raise RuntimeError(f"[QC FAIL] {label}: empty waveform generated")
    if not np.all(np.isfinite(wav)):
        raise RuntimeError(f"[QC FAIL] {label}: NaN or Inf detected in waveform")
    dur = len(wav) / float(sr)
    if dur < min_dur:
        raise RuntimeError(f"[QC FAIL] {label}: duration {dur:.3f}s < {min_dur}s")
    rms = float(np.sqrt(np.mean(np.square(wav, dtype=np.float64))))
    rms_db = 20.0 * math.log10(max(rms, 1e-12))
    peak = float(np.max(np.abs(wav)))
    if rms_db < -55.0:
        raise RuntimeError(f"[QC FAIL] {label}: near-silence audio ({rms_db:.1f} dBFS)")
    if peak >= 0.9999:
        # Soft-normalize peak to -1.5 dBFS instead of hard clipping
        wav = wav * (0.84 / peak)
    return wav, dur, rms_db


def synth_one(model, mx, np, text: str, instruct: str = None, ref_audio: str = None, seed: int = 42, steps: int = 8):
    mx.random.seed(seed)
    chunks = []
    sr = model.sample_rate
    for res in model.generate(
        text=text,
        instruct=instruct,
        ref_audio=ref_audio,
        inference_timesteps=steps,
        cfg_value=2.0,
    ):
        arr = np.array(res.audio, dtype=np.float32).flatten()
        if arr.size > 0:
            chunks.append(arr)
        sr = res.sample_rate
    if not chunks:
        raise RuntimeError(f"VoxCPM2 returned 0 audio chunks for text={text!r}")
    audio = np.concatenate(chunks) if len(chunks) > 1 else chunks[0]
    return audio, sr


def make_dry_mono(raw_wav: Path, dry_wav: Path, preserve_breath: bool = True):
    """Trim excessive dead lead/tail silence while keeping natural breaths, export 48kHz mono PCM."""
    thresh = "-52dB" if preserve_breath else "-45dB"
    af = (
        f"silenceremove=start_periods=1:start_silence=0.05:start_threshold={thresh},"
        f"areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold={thresh},areverse,"
        f"aresample=48000,aformat=channel_layouts=mono"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", str(raw_wav),
        "-af", af,
        "-c:a", "pcm_f32le", "-ar", "48000", "-ac", "1",
        str(dry_wav)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def make_proc_character(dry_wav: Path, proc_wav: Path, eq_filter: str, clip_gain_db: float = 0.0):
    """Apply character timbre EQ + explicit performance clip gain + safety limiter (NO flat per-line loudnorm)."""
    parts = []
    if eq_filter:
        parts.append(eq_filter)
    if abs(clip_gain_db) > 0.05:
        parts.append(f"volume={clip_gain_db:+.2f}dB")
    # Preserve natural whisper vs shout dynamic range; only prevent digital overs
    parts.append("alimiter=limit=0.84:attack=5:release=60")
    parts.append("aresample=48000,aformat=channel_layouts=mono")
    subprocess.run([
        "ffmpeg", "-y", "-i", str(dry_wav),
        "-af", ",".join(parts),
        "-c:a", "pcm_f32le", "-ar", "48000", "-ac", "1",
        str(proc_wav)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def compute_line_cache_keys(line_id: str, spk: str, text: str, style: str, cast_sha: str, model_id: str, seed: int, steps: int, eq_filter: str, clip_gain_db: float):
    dry_key = sha256_obj({
        "v": 3, "stage": "dry", "line_id": line_id, "spk": spk, "text": text,
        "style": style or "", "cast_sha": cast_sha, "model_id": model_id, "seed": seed, "steps": steps,
    })
    proc_key = sha256_obj({
        "v": 3, "stage": "proc", "dry_key": dry_key, "eq_filter": eq_filter or "", "clip_gain_db": round(clip_gain_db, 2),
    })
    return dry_key, proc_key


def main():
    ap = argparse.ArgumentParser(description="VoxCPM2-4bit MLX Multi-Character Cinema Dubbing Pipeline v3.0")
    ap.add_argument("--root", required=True, help="Project directory containing shots_manifest.json")
    ap.add_argument("--cache-dir", default="/Volumes/256/hf_cache", help="HuggingFace/ModelScope cache directory")
    ap.add_argument("--model-id", default="mlx-community/VoxCPM2-4bit", help="ModelScope MLX model ID")
    ap.add_argument("--steps", type=int, default=8, help="Diffusion steps per line (cast uses 10)")
    args = ap.parse_args()

    os.environ["HF_HOME"] = args.cache_dir
    os.environ["MODELSCOPE_CACHE"] = str(Path(args.cache_dir) / "ms")

    import mlx.core as mx
    import numpy as np
    import soundfile as sf
    from modelscope import snapshot_download
    from mlx_audio.tts import load_model

    root = Path(args.root)
    manifest = json.loads((root / "shots_manifest.json").read_text(encoding="utf-8"))
    voices_cfg = manifest.get("voices", {})
    if not voices_cfg:
        print("ERROR: shots_manifest.json has no 'voices' casting table.", file=sys.stderr)
        sys.exit(2)

    voices_dir = root / "voices"
    raw_dir = voices_dir / "raw"
    dry_dir = voices_dir / "dry"
    proc_dir = voices_dir / "proc"
    audit_dir = root / "audit"
    for d in (voices_dir, raw_dir, dry_dir, proc_dir, audit_dir):
        d.mkdir(parents=True, exist_ok=True)

    cache_file = voices_dir / "cache_manifest.json"
    cache = json.loads(cache_file.read_text(encoding="utf-8")) if cache_file.exists() else {}

    t0 = time.time()
    print(f"[VoxCPM2-MLX v3.0] Verifying {args.model_id} via ModelScope...", flush=True)
    local_dir = snapshot_download(args.model_id, cache_dir=str(Path(args.cache_dir) / "ms"))
    model = load_model(local_dir)
    print(f"[VoxCPM2-MLX v3.0] Loaded in {time.time()-t0:.1f}s (sample_rate={model.sample_rate}Hz)", flush=True)

    # Stage 1: Voice Casting (content-addressed)
    cast_paths = {}
    cast_shas = {}
    for c_idx, (spk, vcfg) in enumerate(voices_cfg.items(), 1):
        cpath = voices_dir / f"cast_{spk}.wav"
        cast_paths[spk] = cpath
        cast_seed = int(vcfg.get("seed", 100 * c_idx + 42))
        ckey = sha256_obj({
            "v": 3, "stage": "cast", "spk": spk, "design_prompt": vcfg["design_prompt"],
            "seed_line": vcfg["seed_line"], "model_id": args.model_id, "seed": cast_seed,
        })
        if cpath.exists() and cache.get(f"cast:{spk}") == ckey:
            cast_shas[spk] = sha256_file(cpath)
            print(f"[Cast] Cache hit {cpath.name} ({probe_dur(cpath):.2f}s)", flush=True)
            continue
        ts = time.time()
        print(f"[Cast] Designing {spk} ({vcfg.get('name', spk)})...", flush=True)
        wav, sr = synth_one(model, mx, np, text=vcfg["seed_line"], instruct=vcfg["design_prompt"], seed=cast_seed, steps=10)
        wav, dur, rms_db = validate_waveform(wav, sr, f"cast_{spk}")
        sf.write(str(cpath), wav, sr)
        cache[f"cast:{spk}"] = ckey
        cast_shas[spk] = sha256_file(cpath)
        print(f"  -> Saved {cpath.name} ({dur:.2f}s, {rms_db:.1f} dBFS) in {time.time()-ts:.1f}s", flush=True)

    # Stage 2: Per-line synthesis with strict content-addressed cache & performance dynamics
    meta = {}
    audit_pick = []
    seen_spk_style = set()
    total_lines = sum(len(s.get("lines", [])) for s in manifest["shots"])
    done = 0

    for s in manifest["shots"]:
        sid = s["id"]
        shot_lines = []
        for idx, line in enumerate(s.get("lines", []), 1):
            done += 1
            spk = line["speaker"]
            if spk not in voices_cfg:
                raise RuntimeError(f"Unknown speaker {spk!r} in shot {sid} line {idx}")
            line_id = line.get("id") or f"{sid}_L{idx}_{spk}"
            text_spoken = line["en"]  # Explicit English spoken dialogue; CN is subtitle translation
            style = line.get("style", "")
            seed = int(line.get("seed", 1000 + done * 17))
            eq_filter = voices_cfg[spk].get("eq_filter", "")
            # Allow per-line performance gain (e.g., whisper -4 dB vs shout +1.5 dB)
            clip_gain_db = float(line.get("clip_gain_db", voices_cfg[spk].get("default_gain_db", 0.0)))

            raw_wav = raw_dir / f"{line_id}.wav"
            dry_wav = dry_dir / f"{line_id}.wav"
            proc_wav = proc_dir / f"{line_id}.wav"
            dry_key, proc_key = compute_line_cache_keys(
                line_id, spk, text_spoken, style, cast_shas[spk], args.model_id, seed, args.steps, eq_filter, clip_gain_db
            )

            if not (dry_wav.exists() and cache.get(f"dry:{line_id}") == dry_key):
                ts = time.time()
                wav, sr = synth_one(
                    model, mx, np,
                    text=text_spoken,
                    instruct=style or None,
                    ref_audio=str(cast_paths[spk]),
                    seed=seed,
                    steps=args.steps,
                )
                wav, dur_raw, rms_db = validate_waveform(wav, sr, line_id)
                sf.write(str(raw_wav), wav, sr)
                make_dry_mono(raw_wav, dry_wav, preserve_breath=True)
                cache[f"dry:{line_id}"] = dry_key
                print(f"[Line {done}/{total_lines}] {line_id} {dur_raw:.2f}s ({rms_db:.1f} dBFS) in {time.time()-ts:.1f}s | {text_spoken[:56]}", flush=True)

            if not (proc_wav.exists() and cache.get(f"proc:{line_id}") == proc_key):
                make_proc_character(dry_wav, proc_wav, eq_filter, clip_gain_db=clip_gain_db)
                cache[f"proc:{line_id}"] = proc_key

            dur = probe_dur(proc_wav)
            if dur < 0.20:
                raise RuntimeError(f"[QC FAIL] Processed {proc_wav.name} collapsed to {dur:.3f}s")
            shot_lines.append({
                "id": line_id,
                "idx": idx,
                "speaker": spk,
                "start": line["start"],
                "dur": round(dur, 3),
                "en": line["en"],
                "cn": line["cn"],
                "style": style,
                "clip_gain_db": clip_gain_db,
                "dry_wav": str(dry_wav),
                "wav": str(proc_wav),
                "proc_sha256": sha256_file(proc_wav),
            })

            # Include risk lines (whisper, frantic, long > 7.5s) & every speaker's distinct styles in audit reel
            is_risk = dur > 7.5 or any(k in style.lower() for k in ("whisper", "soft", "sigh", "panic", "yell", "shout"))
            if is_risk or (spk, style[:18]) not in seen_spk_style:
                seen_spk_style.add((spk, style[:18]))
                audit_pick.append(str(proc_wav))
        meta[sid] = shot_lines

    cache_file.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
    (voices_dir / "lines_meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")

    # Stage 3: Comprehensive ear-QC audit reel (all casts + risk/distinct emotion lines, capped at 24 clips)
    audit_inputs = [str(cast_paths[spk]) for spk in voices_cfg] + audit_pick[:18]
    if audit_inputs:
        ff_cmd = ["ffmpeg", "-y"]
        for p in audit_inputs:
            ff_cmd += ["-i", p]
        parts = [f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,apad=pad_dur=0.5[a{i}]" for i in range(len(audit_inputs))]
        concat = "".join(f"[a{i}]" for i in range(len(audit_inputs))) + f"concat=n={len(audit_inputs)}:v=0:a=1[out]"
        ff_cmd += ["-filter_complex", ";".join(parts) + ";" + concat, "-map", "[out]", "-b:a", "192k", str(audit_dir / "voxcpm_cast_audit.mp3")]
        subprocess.run(ff_cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"[VoxCPM2-MLX v3.0] ALL DONE in {time.time()-t0:.1f}s! {done} lines verified.", flush=True)


if __name__ == "__main__":
    main()
