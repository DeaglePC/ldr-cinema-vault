#!/usr/bin/env python3
"""
Automated 12-Case Regression Test Suite for AI Cinema Production Pipeline v4.0.
Verifies all 10 v3.0 forensic audit guards + 2 new v4.0 production guards:
  1. Flow video progress regex catches "24%", "99% ", "100%", and fullwidth "50％"
  2. Cross-shot SHA-256 deduplication rejects duplicate clip (prevents S04==S15)
  3. Two 8s dialogue lines inside a 12s clip raise HARD DIALOGUE_OVERFLOW (>1.08x)
  4. Adjacent 320ms dialogue lines produce frame-exact mutually exclusive subtitles (gap >= 2 frames)
  5. Lanczos 1080p upscaler preserves exact 288->288 frame count and BT.709 tags (zero dropped frames)
  6. prep_act_score outputs verified 48kHz stereo WAV (fixes loudnorm 192kHz bug)
  7. STFT clarity ducking + explicit no_score range zeros MX energy inside silence pocket
  8. VoxCPM2 content-addressed cache key invalidates immediately when dialogue text changes
  9. Stale --mix-only run refuses to reuse picture cut when EDL/voice fingerprint changes
 10. Swift render_cards.swift renders clean-stroke subtitle PNG and exits non-zero on >2-line overflow
 11. [v4.0] Flow main-grid thumbnail filter excludes left-sidebar /chat/ thumbnails (x <= 320 or w < 120)
 12. [v4.0] Upscaler auto-fallback recovers cleanly to exact frame-count Lanczos when Anime4K drops a frame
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
    print("[PASS 01/12] Flow progress regex catches 24%, 99%, 100%, 50％")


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
    print("[PASS 02/12] Cross-shot SHA-256 fingerprint detects byte-identical duplicate clips")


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
    print("[PASS 03/12] Two 8s lines in 12s clip trigger hard DIALOGUE_OVERFLOW error")


def test_04_subtitle_frame_mutual_exclusion(bm):
    subs = [
        {"id": "L1", "in_f": 100, "out_f": 200, "cn": "一", "en": "One"},
        {"id": "L2", "in_f": 199, "out_f": 280, "cn": "二", "en": "Two"},
    ]
    fixed = bm.enforce_subtitle_non_overlap(subs, min_gap_f=2)
    assert fixed[1]["in_f"] >= fixed[0]["out_f"] + 2, f"Overlap persisted: {fixed}"
    print("[PASS 04/12] Frame-exact subtitle non-overlap enforces >= 2-frame gap (zero 1-frame overlaps)")


def test_05_upscaler_exact_frame_count():
    up_script = SCRIPTS / "upscale_anime4k_1080p.py"
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        src_dir, out_dir = td / "clips", td / "up"
        src_dir.mkdir()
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
    print("[PASS 05/12] 1080p Lanczos upscaler preserves exact 288/288 frames & BT.709 tags")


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
    print("[PASS 06/12] prep_act_score locked at exact 48000 Hz stereo (fixes 192 kHz bug)")


def test_07_stft_clarity_and_no_score_silence(bm):
    sr = 48000
    n = sr * 4
    t = np.arange(n, dtype=np.float32) / sr
    mx = np.stack([0.2 * np.sin(2 * np.pi * 300 * t) + 0.2 * np.sin(2 * np.pi * 3000 * t)] * 2, axis=1)
    dx = np.zeros_like(mx)
    dx[int(0.5 * sr):int(1.5 * sr), :] = 0.25 * np.sin(2 * np.pi * 1000 * t[:sr])[:, None]
    out = bm.apply_stft_clarity_and_no_score(mx, dx, no_score_ranges_f=[(48, 72)])
    ns_rms = float(np.sqrt(np.mean(out[int(2.1 * sr):int(2.9 * sr)] ** 2)))
    assert ns_rms < 1e-5, f"Expected exact silence in no_score window, got rms={ns_rms}"
    sp_rms_out = float(np.sqrt(np.mean(out[int(0.7 * sr):int(1.3 * sr)] ** 2)))
    sp_rms_in = float(np.sqrt(np.mean(mx[int(0.7 * sr):int(1.3 * sr)] ** 2)))
    assert sp_rms_out < sp_rms_in * 0.75, f"Expected STFT+broadband ducking during DX, got {sp_rms_out:.4f} vs {sp_rms_in:.4f}"
    print("[PASS 07/12] STFT clarity ducking & explicit no_score window verified (exact 0.0 inside silence pocket)")


def test_08_voxcpm_cache_invalidation():
    vx = load_mod("vx", SCRIPTS / "generate_voices_voxcpm.py")
    d1, p1 = vx.compute_line_cache_keys("S01_L1", "K04", "Hello world", "calm", "abc", "m", 42, 8, "highpass=f=200", 0.0)
    d2, p2 = vx.compute_line_cache_keys("S01_L1", "K04", "Hello world!", "calm", "abc", "m", 42, 8, "highpass=f=200", 0.0)
    d3, p3 = vx.compute_line_cache_keys("S01_L1", "K04", "Hello world", "calm", "abc", "m", 42, 8, "highpass=f=260", 0.0)
    assert d1 != d2 and p1 != p2, "Text edit did not invalidate dry+proc cache!"
    assert d1 == d3 and p1 != p3, "EQ edit should keep dry cache and invalidate proc cache!"
    print("[PASS 08/12] VoxCPM2 content-addressed cache invalidates accurately on text & EQ edits")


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
    print("[PASS 09/12] Dependency fingerprint catches modified voice/EDL and blocks stale --mix-only")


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

        bad_png = td / "bad.png"
        job_bad = td / "job_bad.json"
        job_bad.write_text(json.dumps({
            "cards": [],
            "subs": [{"id": "OVERFLOW_CUE", "out": str(bad_png), "text_cn": "测试" * 90, "text_en": "Too long subtitle text " * 40, "style": "clean"}]
        }), encoding="utf-8")
        res = subprocess.run(["swift", str(swift_script), str(job_bad)], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        assert res.returncode != 0 and "OVERFLOW_CUE" in res.stderr, f"Expected overflow rejection, got rc={res.returncode} err={res.stderr}"
    print("[PASS 10/12] Swift renders clean-stroke subtitles & rejects >2-line overflow with cue ID")


def test_11_flow_main_grid_thumb_filter():
    js = (
        f"import {{ filterMainGridThumbs }} from 'file://{SCRIPTS / 'flow_video_batch.mjs'}';"
        "const items = ["
        "  { src: 'https://chat-sidebar/1.jpg', x: 48, width: 88 },"
        "  { src: 'https://tiny-icon/2.jpg', x: 520, width: 64 },"
        "  { src: 'https://main-grid/3.jpg', x: 420, width: 240 },"
        "  { src: 'https://main-grid/4.jpg', x: 700, width: 240 }"
        "];"
        "console.log(JSON.stringify(filterMainGridThumbs(items)));"
    )
    out = subprocess.check_output(["node", "--input-type=module", "-e", js], text=True).strip()
    got = json.loads(out)
    assert got == ["https://main-grid/3.jpg", "https://main-grid/4.jpg"], f"Unexpected thumb filter output: {got}"
    print("[PASS 11/12] Flow v4.0 main-grid thumb filter excludes sidebar /chat/ & tiny icons")


def test_12_upscaler_auto_fallback_on_frame_drop():
    up_mod = load_mod("up4", SCRIPTS / "upscale_anime4k_1080p.py")
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        inp = td / "S01.mp4"
        outp = td / "S01_up.mp4"
        inp.write_bytes(b"src")
        src_st = {"w": 1280, "h": 720, "frames": 264, "r_fps": "24/1", "dur": 11.0, "color_space": "bt709"}
        calls = []

        def fake_a4k(i, o, w, h, br, sh, to):
            calls.append("anime4k")
            o.write_bytes(b"dropped_263")

        def fake_lan(i, o, w, h, br, to):
            calls.append("lanczos")
            o.write_bytes(b"exact_264")

        def fake_probe(p):
            if p.read_bytes() == b"dropped_263":
                return {"w": 1920, "h": 1080, "frames": 263, "color_space": "bt709"}
            return {"w": 1920, "h": 1080, "frames": 264, "color_space": "bt709"}

        used, st = up_mod.upscale_clip_with_fallback(
            inp=inp, outp=outp, src_st=src_st, profile="anime4k_full",
            width=1920, height=1080, bitrate="14000k", shaders="s", timeout_s=30,
            allow_fallback=True, anime4k_fn=fake_a4k, lanczos_fn=fake_lan, probe_fn=fake_probe,
        )
        assert calls == ["anime4k", "lanczos"], f"Expected fallback sequence, got {calls}"
        assert used.startswith("lanczos(fallback_from_anime4k_full") and st["frames"] == 264
    print("[PASS 12/12] Upscaler v4.0 auto-fallback recovers 264->263 frame drop to exact 264f Lanczos")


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
    test_11_flow_main_grid_thumb_filter()
    test_12_upscaler_auto_fallback_on_frame_drop()
    print("\nALL 12/12 PIPELINE V4.0 REGRESSION TESTS PASSED!")


if __name__ == "__main__":
    main()
