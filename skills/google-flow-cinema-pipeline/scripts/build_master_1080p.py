#!/usr/bin/env python3
"""
Reusable v2.0 1080p Bilingual + VoxCPM2 Multi-Character Voice + Multi-Act Flow Music Cinema Mastering Pipeline.
Features:
  - 1080p upscaled clips (<root>/build/upscaled_1080p/SXX.mp4)
  - Per-line synced VoxCPM2 English/Bilingual voices (<root>/voices/lines_meta.json) with gentle pitch-preserving
    atempo fit (<=1.18x) so zero words get clipped at shot boundaries
  - Native 1920x1080 auto-fit Swift CoreGraphics bilingual cards & per-line timed subtitles
  - Original 48kHz Google Flow ambient Foley softly balanced beneath dialogue
  - Bespoke multi-Act Google Flow Music scores (<root>/scores/act1..actN.*) with 3.0s crossfades and
    Python sample-accurate smooth cosine auto-ducking (zero FFmpeg nested expression recursion limit!)
  - Subtle 35mm film grain + -16 LUFS broadcast stereo mastering

Usage:
  python3 build_master_1080p.py --root <PROJECT_DIR> --picture-only
  python3 build_master_1080p.py --root <PROJECT_DIR> --mix-only --output <PROJECT_DIR>/FINAL_1080p_Master.mp4
"""
import argparse
import array
import json
import math
import subprocess
import sys
import time
import wave
from pathlib import Path

W, H, FPS = 1920, 1080, 24
SWIFT_RENDERER = Path(__file__).resolve().parent / "render_cards.swift"


def probe_duration(media: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(media)
    ]).decode().strip()
    return float(out)


def find_score(scores_dir: Path, act_num: int) -> Path:
    for ext in ("wav", "mp3", "m4a", "flac", "ogg"):
        p = scores_dir / f"act{act_num}.{ext}"
        if p.exists() and p.stat().st_size > 100_000:
            return p
    raise FileNotFoundError(f"Missing score file for Act {act_num} in {scores_dir}")


def make_card_video(png_path: Path, out_mp4: Path, dur: float):
    subprocess.run([
        "ffmpeg", "-y", "-loop", "1", "-i", str(png_path),
        "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000",
        "-t", f"{dur:.2f}",
        "-vf", f"scale={W}:{H},fps={FPS},fade=t=in:st=0:d=0.80,fade=t=out:st={dur-0.80:.2f}:d=0.80,format=yuv420p",
        "-c:v", "h264_videotoolbox", "-b:v", "11000k", "-profile:v", "high",
        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2",
        str(out_mp4)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def render_all_cards_and_subs(root: Path, manifest: dict, lines_meta: dict):
    cards_dir = root / "build" / "cards_1080p"
    cards_dir.mkdir(parents=True, exist_ok=True)
    cards = [
        {
            "out": str(cards_dir / "00_open.png"),
            "eyebrow": manifest.get("eyebrow", "AN ORIGINAL AI SHORT FILM"),
            "title_en": manifest.get("title_en", "UNTITLED"),
            "title_cn": manifest.get("title_cn", ""),
            "subtitle": manifest.get("tagline", ""),
            "palette": manifest.get("open_palette", "ochre"),
        }
    ]
    for act in manifest["acts"]:
        cards.append({
            "out": str(cards_dir / f"{act['id']}.png"),
            "eyebrow": act["num"],
            "title_en": act["en"],
            "title_cn": act["cn"],
            "subtitle": act.get("sub", ""),
            "palette": act.get("palette", "indigo"),
        })
    cards.append({
        "out": str(cards_dir / "99_end.png"),
        "eyebrow": manifest.get("end_eyebrow", "FIN"),
        "title_en": manifest.get("title_en", "UNTITLED"),
        "title_cn": manifest.get("title_cn", ""),
        "subtitle": manifest.get("end_tagline", manifest.get("tagline", "")),
        "palette": manifest.get("end_palette", "mars"),
    })

    subs = []
    voices_cfg = manifest.get("voices", {})
    for s in manifest["shots"]:
        sid = s["id"]
        if lines_meta.get(sid):
            for line in lines_meta[sid]:
                vinfo = voices_cfg.get(line["speaker"], {})
                spk_label = vinfo.get("cn_name") or vinfo.get("name") or line["speaker"]
                subs.append({
                    "out": str(cards_dir / f"sub_{sid}_L{line['idx']}.png"),
                    "text_cn": f"{spk_label}：{line['cn']}",
                    "text_en": line["en"],
                })
        elif s.get("narration_cn") or s.get("narration_en"):
            subs.append({
                "out": str(cards_dir / f"sub_{sid}.png"),
                "text_cn": s.get("narration_cn", ""),
                "text_en": s.get("narration_en", ""),
            })

    job_path = root / "build" / "render_job_1080p.json"
    job_path.write_text(json.dumps({"cards": cards, "subs": subs}, ensure_ascii=False, indent=2), encoding="utf-8")
    subprocess.run(["swift", str(SWIFT_RENDERER), str(job_path)], check=True)


def schedule_shot_lines(shot_lines: list, clip_dur: float) -> list:
    if not shot_lines:
        return []
    gap = 0.32
    raw_total = sum(float(ln["dur"]) for ln in shot_lines) + gap * max(0, len(shot_lines) - 1)
    max_budget = clip_dur - 0.45
    tempo = 1.0
    if raw_total > max_budget:
        tempo = min(1.18, (raw_total / max_budget) * 1.02)

    scheduled = []
    cursor = 0.25 if tempo > 1.0 else 0.30
    for idx, ln in enumerate(shot_lines):
        eff_dur = float(ln["dur"]) / tempo
        desired_st = float(ln["start"]) if tempo == 1.0 else cursor
        rem_dur = sum(float(x["dur"]) / tempo for x in shot_lines[idx + 1:]) + gap * max(0, len(shot_lines) - idx - 1)
        latest_st = max(cursor, clip_dur - 0.20 - rem_dur - eff_dur)
        st = min(max(desired_st, cursor), latest_st)
        en = min(clip_dur - 0.10, st + eff_dur)
        scheduled.append({**ln, "t0": round(st, 3), "t1": round(en, 3), "tempo": round(tempo, 4)})
        cursor = en + gap
    return scheduled


def composite_shot(up_vid: Path, orig_clip: Path, cards_dir: Path, sid: str, scheduled: list, fallback_sub: Path, out_mp4: Path, grain: int):
    clip_dur = probe_duration(up_vid)
    inputs = ["-i", str(up_vid), "-i", str(orig_clip)]
    v_filters = []
    grain_part = f",noise=alls={grain}:allf=t+u" if grain > 0 else ""
    v_filters.append(f"[0:v]scale={W}:{H},fps={FPS}{grain_part},format=yuv420p[vbase]")
    v_cur = "[vbase]"

    img_idx_start = 2
    if scheduled:
        for i, ln in enumerate(scheduled):
            sub_png = cards_dir / f"sub_{sid}_L{ln['idx']}.png"
            inputs += ["-loop", "1", "-t", f"{clip_dur:.3f}", "-i", str(sub_png)]
            idx = img_idx_start + i
            t0 = max(0.0, ln["t0"] - 0.08)
            t1 = min(clip_dur, ln["t1"] + 0.28)
            nxt = f"[v{i}]"
            v_filters.append(f"{v_cur}[{idx}:v]overlay=0:0:enable='between(t,{t0:.3f},{t1:.3f})'{nxt}")
            v_cur = nxt
        voice_idx_start = img_idx_start + len(scheduled)
    elif fallback_sub and fallback_sub.exists():
        inputs += ["-loop", "1", "-t", f"{clip_dur:.3f}", "-i", str(fallback_sub)]
        v_filters.append(f"{v_cur}[{img_idx_start}:v]overlay=0:0:enable='between(t,0.35,{clip_dur-0.35:.3f})'[v0]")
        v_cur = "[v0]"
        voice_idx_start = img_idx_start + 1
    else:
        voice_idx_start = img_idx_start

    a_filters = []
    foley_vol = "0.52" if scheduled else "0.78"
    a_filters.append(f"[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{clip_dur:.3f},asetpts=PTS-STARTPTS,volume={foley_vol}[afoley]")

    mix_labels = ["[afoley]"]
    for i, ln in enumerate(scheduled):
        inputs += ["-i", ln["wav"]]
        idx = voice_idx_start + i
        delay_ms = int(round(ln["t0"] * 1000))
        tempo_part = f"atempo={ln['tempo']:.4f}," if ln.get("tempo", 1.0) > 1.005 else ""
        lbl = f"[av{i}]"
        a_filters.append(f"[{idx}:a]{tempo_part}aresample=48000,aformat=channel_layouts=stereo,adelay={delay_ms}|{delay_ms},volume=1.20{lbl}")
        mix_labels.append(lbl)

    if len(mix_labels) == 1:
        a_filters.append(f"[afoley]apad=whole_dur={clip_dur:.3f},atrim=0:{clip_dur:.3f}[aout]")
    else:
        a_filters.append(
            f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=longest:normalize=0,"
            f"apad=whole_dur={clip_dur:.3f},atrim=0:{clip_dur:.3f}[aout]"
        )

    fc = ";".join(v_filters + a_filters)
    subprocess.run([
        "ffmpeg", "-y", *inputs,
        "-filter_complex", fc,
        "-map", v_cur, "-map", "[aout]",
        "-t", f"{clip_dur:.3f}",
        "-c:v", "h264_videotoolbox", "-b:v", "11500k", "-profile:v", "high",
        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2",
        str(out_mp4)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return clip_dur


def prep_act_score(src: Path, target_dur: float, out_wav: Path):
    src_dur = probe_duration(src)
    if src_dur >= target_dur + 1.0:
        subprocess.run([
            "ffmpeg", "-y", "-i", str(src), "-t", f"{target_dur:.3f}",
            "-af", "aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-19:TP=-2:LRA=11",
            "-c:a", "pcm_s16le", str(out_wav)
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        fade_d = min(4.0, src_dur * 0.2)
        n_copies = int(target_dur / max(1.0, src_dur - fade_d)) + 2
        inputs = []
        for _ in range(n_copies):
            inputs += ["-i", str(src)]
        parts = []
        prev = "[0:a]"
        for k in range(1, n_copies):
            nxt = f"[m{k}]" if k < n_copies - 1 else "[merged]"
            parts.append(f"{prev}[{k}:a]acrossfade=d={fade_d:.2f}:c1=tri:c2=tri{nxt}")
            prev = nxt
        parts.append(f"[merged]atrim=0:{target_dur:.3f},aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-19:TP=-2:LRA=11[aout]")
        subprocess.run([
            "ffmpeg", "-y", *inputs, "-filter_complex", ";".join(parts),
            "-map", "[aout]", "-c:a", "pcm_s16le", str(out_wav)
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def merge_windows(windows: list, gap: float = 1.2) -> list:
    if not windows:
        return []
    ws = sorted(windows)
    merged = [list(ws[0])]
    for a, b in ws[1:]:
        if a <= merged[-1][1] + gap:
            merged[-1][1] = max(merged[-1][1], b)
        else:
            merged.append([a, b])
    return [tuple(x) for x in merged]


def apply_smooth_duck_wav(in_wav: Path, out_wav: Path, dialogue_windows: list, duck_level: float = 0.28):
    merged = merge_windows(dialogue_windows, gap=1.2)
    with wave.open(str(in_wav), "rb") as wf:
        params = wf.getparams()
        sr = wf.getframerate()
        ch = wf.getnchannels()
        raw = wf.readframes(wf.getnframes())

    samples = array.array("h")
    samples.frombytes(raw)
    n_frames = len(samples) // ch
    block = max(1, sr // 50)
    n_blocks = (n_frames + block - 1) // block
    gains = [1.0] * n_blocks

    fade_in_s, fade_out_s = 0.45, 0.70
    for t0, t1 in merged:
        a = max(0.0, t0 - fade_in_s)
        b = max(0.0, t0 - 0.05)
        c = t1 + 0.10
        d = t1 + fade_out_s
        i_a = max(0, int(a * sr // block))
        i_d = min(n_blocks - 1, int(d * sr // block) + 1)
        for bi in range(i_a, i_d + 1):
            t = (bi * block) / sr
            if t < a or t > d:
                continue
            elif t < b:
                u = (t - a) / max(0.01, b - a)
                g = 1.0 - (1.0 - duck_level) * (0.5 - 0.5 * math.cos(math.pi * u))
            elif t <= c:
                g = duck_level
            else:
                u = (t - c) / max(0.01, d - c)
                g = duck_level + (1.0 - duck_level) * (0.5 - 0.5 * math.cos(math.pi * u))
            if g < gains[bi]:
                gains[bi] = g

    out_samples = array.array("h", [0] * len(samples))
    for bi in range(n_blocks):
        g = gains[bi]
        f0 = bi * block * ch
        f1 = min(len(samples), (bi + 1) * block * ch)
        if g >= 0.999:
            out_samples[f0:f1] = samples[f0:f1]
        else:
            for j in range(f0, f1):
                v = int(samples[j] * g)
                out_samples[j] = 32767 if v > 32767 else (-32768 if v < -32768 else v)

    with wave.open(str(out_wav), "wb") as wo:
        wo.setparams(params)
        wo.writeframes(out_samples.tobytes())


def build_continuous_score(scores_dir: Path, seg_dir: Path, act_windows: list, total_sec: float, dialogue_windows: list, out_wav: Path):
    xf = 3.0
    prep_wavs = []
    for idx, (act_num, dur) in enumerate(act_windows):
        extra = xf if idx < len(act_windows) - 1 else 0.0
        src = find_score(scores_dir, act_num)
        pw = seg_dir / f"score_act{act_num}_prep.wav"
        prep_act_score(src, dur + extra, pw)
        prep_wavs.append(pw)
        print(f"  Score Act {act_num}: {src.name} ({probe_duration(src):.1f}s) -> window {dur:.1f}s", flush=True)

    inputs = []
    for pw in prep_wavs:
        inputs += ["-i", str(pw)]
    parts = []
    prev = "[0:a]"
    for k in range(1, len(prep_wavs)):
        nxt = f"[a0{k}]" if k < len(prep_wavs) - 1 else "[merged]"
        parts.append(f"{prev}[{k}:a]acrossfade=d={xf}:c1=tri:c2=tri{nxt}")
        prev = nxt
    merged = "[merged]" if len(prep_wavs) > 1 else "[0:a]"

    raw_wav = seg_dir / "continuous_score_raw.wav"
    parts.append(
        f"{merged}atrim=0:{total_sec:.3f},asetpts=PTS-STARTPTS,"
        f"afade=t=in:st=0:d=2.0,afade=t=out:st={max(1.0, total_sec-4.0):.2f}:d=4.0[aout]"
    )
    subprocess.run([
        "ffmpeg", "-y", *inputs, "-filter_complex", ";".join(parts),
        "-map", "[aout]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", str(raw_wav)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    print(f"  Applying Python cosine auto-ducking across {len(dialogue_windows)} dialogue windows...", flush=True)
    apply_smooth_duck_wav(raw_wav, out_wav, dialogue_windows, duck_level=0.28)


def main():
    ap = argparse.ArgumentParser(description="v2.0 1080p Bilingual + VoxCPM2 + Flow Music Cinema Master")
    ap.add_argument("--root", required=True, help="Project directory")
    ap.add_argument("--dialogue-shots", default="", help="Optional comma-separated native-dialogue shot IDs (v1 compat)")
    ap.add_argument("--output", default="", help="Final 1080p master MP4 path")
    ap.add_argument("--grain", type=int, default=2, help="35mm subtle film grain strength (0 to disable)")
    ap.add_argument("--picture-only", action="store_true")
    ap.add_argument("--mix-only", action="store_true")
    args = ap.parse_args()

    t_start = time.time()
    root = Path(args.root)
    manifest = json.loads((root / "shots_manifest.json").read_text(encoding="utf-8"))
    lines_meta_path = root / "voices" / "lines_meta.json"
    lines_meta = json.loads(lines_meta_path.read_text(encoding="utf-8")) if lines_meta_path.exists() else {}
    native_dialogue_set = {x.strip() for x in args.dialogue_shots.split(",") if x.strip()}

    clips_dir = root / "clips"
    up_dir = root / "build" / "upscaled_1080p"
    cards_dir = root / "build" / "cards_1080p"
    seg_dir = root / "build" / "segments_1080p"
    scores_dir = root / "scores"
    seg_dir.mkdir(parents=True, exist_ok=True)

    master_mp4 = Path(args.output) if args.output else (root / "FINAL_1080p_Bilingual_Master.mp4")
    meta_path = seg_dir / "timeline_meta.json"
    rough_mp4 = seg_dir / "rough_cut_1080p.mp4"

    if args.mix_only and meta_path.exists() and rough_mp4.exists():
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        total_sec = meta["total_sec"]
        act_durs = meta["act_durs"]
        dialogue_windows = [tuple(w) for w in meta.get("dialogue_windows", [])]
        print(f"Reusing cached 1080p rough cut ({total_sec:.1f}s), {len(dialogue_windows)} voice windows", flush=True)
    else:
        print("1/5 Rendering native 1920x1080 auto-fit bilingual cards & subtitles...", flush=True)
        render_all_cards_and_subs(root, manifest, lines_meta)

        print("2/5 Encoding title / act / end cards...", flush=True)
        open_mp4 = seg_dir / "00_open.mp4"
        make_card_video(cards_dir / "00_open.png", open_mp4, 5.0)
        act_card_mp4s = {}
        for act in manifest["acts"]:
            amp4 = seg_dir / f"{act['id']}_card.mp4"
            make_card_video(cards_dir / f"{act['id']}.png", amp4, 3.2)
            act_card_mp4s[act["id"]] = amp4
        end_mp4 = seg_dir / "99_end.mp4"
        make_card_video(cards_dir / "99_end.png", end_mp4, 6.5)

        print("3/5 Compositing 1080p shots + VoxCPM2 voices + synced bilingual subtitles...", flush=True)
        concat_entries = [("OPEN", "OPEN", open_mp4, [])]
        current_act = None
        for idx, s in enumerate(manifest["shots"], 1):
            if s["act"] != current_act:
                current_act = s["act"]
                concat_entries.append((current_act, f"{current_act}_CARD", act_card_mp4s[current_act], []))
            sid = s["id"]
            up_vid = up_dir / f"{sid}.mp4"
            orig_clip = clips_dir / f"{sid}.mp4"
            clip_dur = probe_duration(up_vid)
            scheduled = schedule_shot_lines(lines_meta.get(sid, []), clip_dur)
            fallback_sub = cards_dir / f"sub_{sid}.png"
            seg_mp4 = seg_dir / f"{sid}_seg.mp4"
            composite_shot(up_vid, orig_clip, cards_dir, sid, scheduled, fallback_sub, seg_mp4, args.grain)
            concat_entries.append((s["act"], sid, seg_mp4, scheduled))
            if idx % 5 == 0 or idx == len(manifest["shots"]):
                print(f"  Composited {idx}/{len(manifest['shots'])} ({sid})", flush=True)
        concat_entries.append(("END", "END", end_mp4, []))

        concat_txt = seg_dir / "concat.txt"
        concat_txt.write_text("\n".join(f"file '{e[2]}'" for e in concat_entries) + "\n", encoding="utf-8")
        subprocess.run([
            "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt),
            "-c", "copy", str(rough_mp4)
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

        t_cursor = 0.0
        act_durs = {}
        dialogue_windows = []
        for act_id, tag, path, scheduled in concat_entries:
            d = probe_duration(path)
            act_durs[act_id] = act_durs.get(act_id, 0.0) + d
            if scheduled:
                for ln in scheduled:
                    dialogue_windows.append((round(t_cursor + ln["t0"], 3), round(t_cursor + ln["t1"], 3)))
            elif tag in native_dialogue_set:
                dialogue_windows.append((round(t_cursor, 3), round(t_cursor + d, 3)))
            t_cursor += d
        total_sec = t_cursor
        meta_path.write_text(json.dumps({
            "total_sec": total_sec,
            "act_durs": act_durs,
            "dialogue_windows": dialogue_windows,
        }, indent=2), encoding="utf-8")
        print(f"  Rough cut ready: {total_sec:.1f}s ({len(dialogue_windows)} voice windows)", flush=True)

        if args.picture_only:
            print(f"PICTURE_ONLY DONE in {time.time()-t_start:.1f}s -> {rough_mp4}", flush=True)
            return

    print("4/5 Mixing multi-Act Flow Music score with cosine auto-ducking...", flush=True)
    act_ids = [a["id"] for a in manifest["acts"]]
    act_windows = []
    for i, aid in enumerate(act_ids, 1):
        d = act_durs.get(aid, 0.0)
        if i == 1:
            d += act_durs.get("OPEN", 0.0)
        if i == len(act_ids):
            d += act_durs.get("END", 0.0)
        act_windows.append((i, d))

    score_wav = seg_dir / "continuous_score_ducked.wav"
    build_continuous_score(scores_dir, seg_dir, act_windows, total_sec, dialogue_windows, score_wav)

    print("5/5 Final cinema mastering (-16 LUFS broadcast stereo + H.264 1080p)...", flush=True)
    subprocess.run([
        "ffmpeg", "-y",
        "-i", str(rough_mp4),
        "-i", str(score_wav),
        "-filter_complex",
        "[0:a]volume=1.05[vo_foley];[1:a]volume=0.58[bgm];"
        "[vo_foley][bgm]amix=inputs=2:duration=first:normalize=0,"
        "loudnorm=I=-16:TP=-1.5:LRA=11[aout]",
        "-map", "0:v", "-map", "[aout]",
        "-c:v", "copy",
        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart",
        str(master_mp4)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    sz = master_mp4.stat().st_size / 1e6
    print(f"MASTER COMPLETE in {time.time()-t_start:.1f}s -> {master_mp4} ({sz:.1f} MB, {total_sec:.1f}s)", flush=True)


if __name__ == "__main__":
    main()
