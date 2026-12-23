#!/usr/bin/env python3
"""
VoxCPM2-4bit (Apple Silicon MLX) Multi-Character Voice Synthesis Pipeline.
Stage 1: Voice Design anchor clips for each character in shots_manifest.json["voices"].
Stage 2: Reference Voice Cloning (ref_audio) + per-line emotion instruct for every spoken line.
Stage 3: Per-character acoustic EQ, silence trim, 48kHz stereo loudness normalization, and ear-QC reel.

Usage:
  /Volumes/256/voxcpm-env/bin/python generate_voices_voxcpm.py --root <PROJECT_DIR> --cache-dir /Volumes/256/hf_cache
"""
import argparse
import json
import os
import subprocess
import time
from pathlib import Path


def probe_dur(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ]).decode().strip()
    return float(out)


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
        chunks.append(np.array(res.audio, dtype=np.float32).flatten())
        sr = res.sample_rate
    audio = np.concatenate(chunks) if len(chunks) > 1 else chunks[0]
    return audio, sr


def process_eq(raw_wav: Path, proc_wav: Path, eq_filter: str):
    eq_part = f"{eq_filter}," if eq_filter else ""
    af = (
        f"silenceremove=start_periods=1:start_silence=0.06:start_threshold=-45dB,"
        f"areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB,areverse,"
        f"{eq_part}aresample=48000,aformat=channel_layouts=stereo,"
        f"loudnorm=I=-16:TP=-1.5:LRA=9"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", str(raw_wav),
        "-af", af,
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2",
        str(proc_wav)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    ap = argparse.ArgumentParser(description="VoxCPM2-4bit MLX Multi-Character Cinema Dubbing Pipeline")
    ap.add_argument("--root", required=True, help="Project directory containing shots_manifest.json")
    ap.add_argument("--cache-dir", default="/Volumes/256/hf_cache", help="HuggingFace/ModelScope cache directory")
    ap.add_argument("--model-id", default="mlx-community/VoxCPM2-4bit", help="ModelScope MLX model ID")
    ap.add_argument("--steps", type=int, default=8, help="Diffusion steps per line (default 8; cast uses 10)")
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
    voices_dir = root / "voices"
    raw_dir = voices_dir / "raw"
    proc_dir = voices_dir / "proc"
    audit_dir = root / "audit"
    for d in (voices_dir, raw_dir, proc_dir, audit_dir):
        d.mkdir(parents=True, exist_ok=True)

    t0 = time.time()
    print(f"[VoxCPM2-MLX] Downloading/verifying {args.model_id} via ModelScope...", flush=True)
    local_dir = snapshot_download(args.model_id, cache_dir=str(Path(args.cache_dir) / "ms"))
    print(f"[VoxCPM2-MLX] Ready at {local_dir} in {time.time()-t0:.1f}s", flush=True)

    t1 = time.time()
    model = load_model(local_dir)
    print(f"[VoxCPM2-MLX] Loaded on Apple Silicon MLX in {time.time()-t1:.1f}s (sample_rate={model.sample_rate}Hz)", flush=True)

    # Stage 1: Voice Casting (1 anchor WAV per character)
    cast_paths = {}
    for c_idx, (spk, vcfg) in enumerate(manifest.get("voices", {}).items(), 1):
        cpath = voices_dir / f"cast_{spk}.wav"
        cast_paths[spk] = cpath
        if cpath.exists() and cpath.stat().st_size > 20_000:
            print(f"[Cast] Reuse {cpath.name} ({probe_dur(cpath):.2f}s)", flush=True)
            continue
        ts = time.time()
        print(f"[Cast] Designing {spk} ({vcfg.get('name', spk)})...", flush=True)
        wav, sr = synth_one(
            model, mx, np,
            text=vcfg["seed_line"],
            instruct=vcfg["design_prompt"],
            seed=100 * c_idx + 42,
            steps=10,
        )
        sf.write(str(cpath), wav, sr)
        print(f"  -> Saved {cpath.name} ({len(wav)/sr:.2f}s in {time.time()-ts:.1f}s)", flush=True)

    # Stage 2: Per-shot dialogue synthesis with locked voice timbre + per-line emotion
    meta = {}
    total_lines = sum(len(s.get("lines", [])) for s in manifest["shots"])
    done = 0
    for s in manifest["shots"]:
        sid = s["id"]
        shot_lines = []
        for idx, line in enumerate(s.get("lines", []), 1):
            done += 1
            spk = line["speaker"]
            raw_wav = raw_dir / f"{sid}_L{idx}_{spk}.wav"
            proc_wav = proc_dir / f"{sid}_L{idx}_{spk}.wav"
            if not (raw_wav.exists() and raw_wav.stat().st_size > 10_000):
                ts = time.time()
                wav, sr = synth_one(
                    model, mx, np,
                    text=line["en"],
                    instruct=line.get("style"),
                    ref_audio=str(cast_paths[spk]),
                    seed=1000 + done * 17,
                    steps=args.steps,
                )
                sf.write(str(raw_wav), wav, sr)
                print(f"[Line {done}/{total_lines}] {sid}_L{idx} ({spk}) {len(wav)/sr:.2f}s in {time.time()-ts:.1f}s | {line['en'][:60]}", flush=True)
            if not (proc_wav.exists() and proc_wav.stat().st_size > 10_000):
                process_eq(raw_wav, proc_wav, manifest["voices"][spk].get("eq_filter", ""))
            dur = probe_dur(proc_wav)
            shot_lines.append({
                "idx": idx,
                "speaker": spk,
                "start": line["start"],
                "dur": round(dur, 3),
                "en": line["en"],
                "cn": line["cn"],
                "wav": str(proc_wav),
            })
        meta[sid] = shot_lines

    (voices_dir / "lines_meta.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # Stage 3: Build ear-QC audit reel (all cast voices + up to 6 processed lines)
    audit_inputs = [str(cast_paths[spk]) for spk in manifest.get("voices", {})]
    sample_procs = sorted(proc_dir.glob("*.wav"))
    if sample_procs:
        step = max(1, len(sample_procs) // 6)
        for p in sample_procs[::step][:6]:
            audit_inputs.append(str(p))

    if audit_inputs:
        ff_cmd = ["ffmpeg", "-y"]
        for p in audit_inputs:
            ff_cmd += ["-i", p]
        parts = [f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,apad=pad_dur=0.6[a{i}]" for i in range(len(audit_inputs))]
        concat = "".join(f"[a{i}]" for i in range(len(audit_inputs))) + f"concat=n={len(audit_inputs)}:v=0:a=1[out]"
        ff_cmd += ["-filter_complex", ";".join(parts) + ";" + concat, "-map", "[out]", "-b:a", "192k", str(audit_dir / "voxcpm_cast_audit.mp3")]
        subprocess.run(ff_cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"[VoxCPM2-MLX] ALL DONE in {time.time()-t0:.1f}s! {done} lines synthesized.", flush=True)


if __name__ == "__main__":
    main()
