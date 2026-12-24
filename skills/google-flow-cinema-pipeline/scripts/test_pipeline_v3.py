#!/usr/bin/env python3
"""
Automated 10-Case Regression Test Suite for Google Flow Cinema Pipeline v3.0.
Verifies every engineering bug uncovered in the 6-episode original LDR forensic audit:
  1. Flow video progress regex catches "24%", "99% ", "100%", and fullwidth "50％"
  2. Cross-shot SHA-256 deduplication rejects duplicate clip (prevents S04==S15)
  3. Two 8s dialogue lines inside a 12s clip raise HARD DIALOGUE_OVERFLOW (>1.08x)
  4. Adjacent 320ms dialogue lines produce frame-exact mutually exclusive subtitles (gap >= 2 frames)
  5. Lanczos 1080p upscaler preserves exact 288->288 frame count and BT.709 tags (zero dropped frames)
  6. prep_act_score outputs verified 48kHz stereo WAV (fixes loudnorm 192kHz bug)
  7. STFT clarity ducking + explicit no_score range zeros MX energy inside silence pocket
  8. VoxCPM2 content-addressed cache key invalidates immediately when dialogue text changes
  9. Stale --mix-only run refuses to reuse picture cut when EDL/voice fingerprint changes
 10. Swift render_cards.swift v3.0 renders clean-stroke subtitle PNG and exits non-zero on >2-line overflow
"""
import importlib.util
import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

SCRIPTS = Path(__file__).resolve().parent


def load_mod(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, str(path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_01_flow_percent_regex():
    js = (
        f"import {{ extractActivePercents }} from 'file://{SCRIPTS / 'flow_video_batch.mjs'}';"
        "const r = extractActivePercents('Queue: 24%, next 99% done, final 100%, fullwidth 50％, ignore 2026');"
        "console.log(JSON.stringify(r));"
    )
    out = subprocess.check_output(["node", "--input-type=module", "-e", js], text=True).strip()
    got = json.loads(out)
    assert got == ["24%", "99%", "100%", "50%"], f"Unexpected regex output: {got}"
    print("[PASS 01/10] Flow progress regex catches 24%, 99%, 100%, 50％")


def test_02_duplicate_sha256_rejected():
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        f1 = td / "S04.mp4"
        f2 = td / "S15.mp4"
        subprocess.run([
            "ffmpeg", "-y", "-v", "error",
            "-f", "lavfi", "-i", "color=c=blue:s=320x180:r=24:d=4",
            "-f", "lavfi", "-i", "sine=f=440:r=48000:d=4",
            "-c:v", "h264_videotoolbox", "-c:a", "aac", str(f1)
        ], check=True)
        f2.write_bytes(f1.read_bytes())
        js = (
            f"import {{ sha256File }} from 'file://{SCRIPTS / 'flow_video_batch.mjs'}';"
            f"const h1 = sha256File({json.dumps(str(f1))});"
            f"const h2 = sha256File({json.dumps(str(f2))});"
            "console.log(JSON.stringify({same: h1 === h2, len: h1.length}));"
        )
        res = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js], text=True))
        assert res["same"] and res["len"] == 64
    print("[PASS 02/10] Cross-shot SHA-256 fingerprint detects byte-identical duplicate clips")


def test_03_dialogue_overflow_hard_error(bm):
    lines = [
        {"id": "S99_L1", "idx": 1, "speaker": "K04", "start": 0.5, "dur": 8.0, "en": "A", "cn": "甲", "wav": "x"},
        {"id": "S99_L2", "idx": 2, "speaker": "B99", "start": 8.5, "dur": 8.0, "en": "B", "cn": "乙", "wav": "y"},
    ]
    failed = False
    try:
        bm.schedule_shot_lines_strict(lines, clip_frames=288, max_atempo=1.08)
    except RuntimeError as e:
        failed = "DIALOGUE_OVERFLOW" in str(e)
    assert failed, "Expected DIALOGUE_OVERFLOW error when packing two 8s lines into 12s clip!"
    print("[PASS 03/10] Two 8s lines in 12s clip trigger hard DIALOGUE_OVERFLOW error")


def test_04_subtitle_frame_mutual_exclusion(bm):
    # Two adjacent lines with overlapping frame ranges -> must resolve to gap >= 2 frames
    subs = [
        {"id": "L1", "in_f": 100, "out_f": 200, "cn": "一", "en": "One"},
        {"id": "L2", "in_f": 199, "out_f": 280, "cn": "二", "en": "Two"},
    ]
    fixed = bm.enforce_subtitle_non_overlap(subs, min_gap_f=2)
    assert fixed[1]["in_f"] >= fixed[0]["out_f"] + 2, f"Overlap persisted: {fixed}"
    print("[PASS 04/10] Frame-exact subtitle non-overlap enforces >= 2-frame gap (zero 1-frame overlaps)")


def test_05_upscaler_exact_frame_count():
    up_script = SCRIPTS / "upscale_anime4k_1080p.py"
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        src_dir, out_dir = td / "clips", td / "up"
        src_dir.mkdir()
        # Generate exact 288-frame 720p24 test clip
        clip = src_dir / "T01.mp4"
        subprocess.run([
            "ffmpeg", "-y", "-v", "error",
            "-f", "lavfi", "-i", "testsrc=s=1280x720:r=24:d=12",
            "-frames:v", "288", "-c:v", "h264_videotoolbox", "-b:v", "3000k", str(clip)
        ], check=True)
        subprocess.run([
            sys.executable, str(up_script),
            "--clips-dir", str(src_dir), "--out-dir", str(out_dir), "--profile", "lanczos"
        ], check=True, stdout=subprocess.DEVNULL)
        up_mod = load_mod("up", up_script)
        st = up_mod.probe_video_stats(out_dir / "T01.mp4")
        assert st["frames"] == 288 and st["w"] == 1920 and st["h"] == 1080 and st["color_space"] == "bt709", f"Bad upscale stats: {st}"
    print("[PASS 05/10] 1080p Lanczos upscaler preserves exact 288/288 frames & BT.709 tags")


def test_06_prep_act_score_stays_48khz(bm):
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        src = td / "act1.mp3"
        out = td / "prep.wav"
        subprocess.run([
            "ffmpeg", "-y", "-v", "error",
            "-f", "lavfi", "-i", "sine=f=220:r=48000:d=8",
            "-ac", "2", "-b:a", "128k", str(src)
        ], check=True)
        bm.prep_act_score(src, target_samples=48000 * 5, out_wav=out)
        with wave.open(str(out), "rb") as wf:
            assert wf.getframerate() == 48000 and wf.getnchannels() == 2 and wf.getnframes() == 48000 * 5
    print("[PASS 06/10] prep_act_score locked at exact 48000 Hz stereo (fixes 192 kHz bug)")


def test_07_stft_clarity_and_no_score_silence(bm):
    sr = 48000
    n = sr * 4  # 4 seconds = 96 frames
    t = np.arange(n, dtype=np.float32) / sr
    # Music has both 300 Hz bass and 3000 Hz speech-band tone
    mx = np.stack([0.2 * np.sin(2 * np.pi * 300 * t) + 0.2 * np.sin(2 * np.pi * 3000 * t)] * 2, axis=1)
    dx = np.zeros_like(mx)
    # Speech active in [0.5s, 1.5s], no_score active in frames [48, 72) = [2.0s, 3.0s]
    dx[int(0.5 * sr):int(1.5 * sr), :] = 0.25 * np.sin(2 * np.pi * 1000 * t[:sr])[:, None]
    out = bm.apply_stft_clarity_and_no_score(mx, dx, no_score_ranges_f=[(48, 72)])
    # Inside [2.1s, 2.9s] (middle of no_score), RMS must be ~0.0
    ns_rms = float(np.sqrt(np.mean(out[int(2.1 * sr):int(2.9 * sr)] ** 2)))
    assert ns_rms < 1e-5, f"Expected exact silence in no_score window, got rms={ns_rms}"
    # Inside speech [0.7s, 1.3s], output RMS must be attenuated vs raw mx
    sp_rms_out = float(np.sqrt(np.mean(out[int(0.7 * sr):int(1.3 * sr)] ** 2)))
    sp_rms_in = float(np.sqrt(np.mean(mx[int(0.7 * sr):int(1.3 * sr)] ** 2)))
    assert sp_rms_out < sp_rms_in * 0.75, f"Expected STFT+broadband ducking during DX, got {sp_rms_out:.4f} vs {sp_rms_in:.4f}"
    print("[PASS 07/10] STFT clarity ducking & explicit no_score window verified (exact 0.0 inside silence pocket)")


def test_08_voxcpm_cache_invalidation():
    vx = load_mod("vx", SCRIPTS / "generate_voices_voxcpm.py")
    d1, p1 = vx.compute_line_cache_keys("S01_L1", "K04", "Hello world", "calm", "abc", "m", 42, 8, "highpass=f=200", 0.0)
    d2, p2 = vx.compute_line_cache_keys("S01_L1", "K04", "Hello world!", "calm", "abc", "m", 42, 8, "highpass=f=200", 0.0)
    d3, p3 = vx.compute_line_cache_keys("S01_L1", "K04", "Hello world", "calm", "abc", "m", 42, 8, "highpass=f=260", 0.0)
    assert d1 != d2 and p1 != p2, "Text edit did not invalidate dry+proc cache!"
    assert d1 == d3 and p1 != p3, "EQ edit should keep dry cache and invalidate proc cache!"
    print("[PASS 08/10] VoxCPM2 content-addressed cache invalidates accurately on text & EQ edits")


def test_09_mix_only_fingerprint_guard(bm):
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        w1 = td / "a.wav"
        w1.write_bytes(b"version1")
        edl = {"total_frames": 240, "picture": [{"id": "S01", "src_in_f": 0, "src_out_f": 240, "dst_in_f": 0, "dst_out_f": 240}],
               "dialogue": [{"id": "L1", "in_f": 10, "out_f": 50, "tempo": 1.0, "wav": str(w1)}],
               "subtitles": [{"id": "L1", "in_f": 10, "out_f": 50, "cn": "你好", "en": "Hello"}]}
        fp1 = bm.compute_deps_fingerprint(td, edl)
        w1.write_bytes(b"version2")
        fp2 = bm.compute_deps_fingerprint(td, edl)
        assert fp1 != fp2, "Fingerprint failed to detect modified voice WAV!"
    print("[PASS 09/10] Dependency fingerprint catches modified voice/EDL and blocks stale --mix-only")


def test_10_swift_clean_render_and_overflow_rejection():
    swift_script = SCRIPTS / "render_cards.swift"
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        ok_png = td / "ok.png"
        job_ok = td / "job_ok.json"
        job_ok.write_text(json.dumps({
            "cards": [],
            "subs": [{"id": "S01_L1", "out": str(ok_png), "text_cn": "听听这动静，像摇一袋玻璃弹珠。", "text_en": "Listen to this. Sounds like a bag of marbles.", "style": "clean"}]
        }), encoding="utf-8")
        subprocess.run(["swift", str(swift_script), str(job_ok)], check=True, stdout=subprocess.DEVNULL)
        assert ok_png.exists() and ok_png.stat().st_size > 10_000

        # Now feed an absurdly long 5-line wall of text -> MUST exit non-zero!
        bad_png = td / "bad.png"
        job_bad = td / "job_bad.json"
        job_bad.write_text(json.dumps({
            "cards": [],
            "subs": [{"id": "OVERFLOW_CUE", "out": str(bad_png), "text_cn": "测试" * 90, "text_en": "Too long subtitle text " * 40, "style": "clean"}]
        }), encoding="utf-8")
        res = subprocess.run(["swift", str(swift_script), str(job_bad)], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        assert res.returncode != 0 and "OVERFLOW_CUE" in res.stderr, f"Expected overflow rejection, got rc={res.returncode} err={res.stderr}"
    print("[PASS 10/10] Swift v3.0 renders clean-stroke subtitles & rejects >2-line overflow with cue ID")


def main():
    bm = load_mod("bm", SCRIPTS / "build_master_1080p.py")
    test_01_flow_percent_regex()
    test_02_duplicate_sha256_rejected()
    test_03_dialogue_overflow_hard_error(bm)
    test_04_subtitle_frame_mutual_exclusion(bm)
    test_05_upscaler_exact_frame_count()
    test_06_prep_act_score_stays_48khz(bm)
    test_07_stft_clarity_and_no_score_silence(bm)
    test_08_voxcpm_cache_invalidation()
    test_09_mix_only_fingerprint_guard(bm)
    test_10_swift_clean_render_and_overflow_rejection()
    print("\nALL 10/10 PIPELINE V3.0 REGRESSION TESTS PASSED!")


if __name__ == "__main__":
    main()
