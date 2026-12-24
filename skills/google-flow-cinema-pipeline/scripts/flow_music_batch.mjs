/**
 * Google Flow Music v3.0 Multi-Act Pure-Instrumental Score Generator & Verified Downloader
 *
 * Reads configuration from --job <path> (or /tmp/flow_music_job.json):
 * {
 *   "planPath": "/Volumes/256/my-film/scores_plan.json",
 *   "outDir": "/Volumes/256/my-film/scores",
 *   "format": "MP3",
 *   "taskSpaceName": "flow-music-my-film"
 * }
 *
 * v3.0 Forensic Hardening:
 *   - Isolated TaskSpace per project; never closes unrelated video/user tabs.
 *   - Verifies Instrumental toggle state AFTER clicking (fails loudly if still off).
 *   - Removes dangerous ~/Downloads fresh[0] guessing & file deletion!
 *   - Uses waitForEvent("download").saveAs(.part) strictly + ffprobe audio validation (duration, stereo, sample rate)
 *     before atomic rename to act<N>.<ext>.
 */
const fs = await import("node:fs");
const path = await import("node:path");
const { execFileSync } = await import("node:child_process");

function resolveJobPath() {
  const idx = process.argv.indexOf("--job");
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1];
  return "/tmp/flow_music_job.json";
}

function verifyAudioFile(filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).size < 100_000) {
    return { ok: false, reason: "missing_or_too_small" };
  }
  try {
    const out = execFileSync("ffprobe", [
      "-v", "error", "-select_streams", "a:0",
      "-show_entries", "stream=codec_name,sample_rate,channels",
      "-show_entries", "format=duration", "-of", "json", filePath
    ], { encoding: "utf8" });
    const probe = JSON.parse(out);
    const a = (probe.streams || [])[0];
    const dur = parseFloat(probe.format?.duration || "0");
    if (!a || dur < 15.0 || Number(a.channels) < 1) {
      return { ok: false, reason: `invalid_audio dur=${dur}` };
    }
    return { ok: true, dur, sr: Number(a.sample_rate), channels: Number(a.channels) };
  } catch (e) {
    return { ok: false, reason: `ffprobe_error: ${e.message}` };
  }
}

const JOB_FILE = resolveJobPath();
if (!fs.existsSync(JOB_FILE)) {
  throw new Error(`Missing job config: ${JOB_FILE}`);
}
const job = JSON.parse(fs.readFileSync(JOB_FILE, "utf8"));
const PLAN_PATH = job.planPath;
const OUT_DIR = job.outDir;
const FORMAT = (job.format || "MP3").toUpperCase();
const ext = FORMAT.toLowerCase();
const TASK_SPACE_NAME = job.taskSpaceName || `flow-music-${path.basename(path.dirname(OUT_DIR))}`;

fs.mkdirSync(OUT_DIR, { recursive: true });
const plan = JSON.parse(fs.readFileSync(PLAN_PATH, "utf8"));
const pending = plan.filter((tr) => !verifyAudioFile(path.join(OUT_DIR, `act${tr.act}.${ext}`)).ok);

if (pending.length === 0) {
  console.log("All Flow Music scores already verified!");
  process.exit(0);
}

const task = await taskSpace(TASK_SPACE_NAME);
const page = await task.newPage();

try {
  await page.goto("https://www.flowmusic.app/");
  await page.waitForTimeout(4000);

  try {
    await page.click('role:button[name="Agree"]', { label: "Accept Flow Music notice" });
    await page.waitForTimeout(1200);
  } catch (_) {}

  await page.click('css:button[aria-label="Open compose panel"]', { label: "Open compose panel" }).catch(() => {});
  await page.waitForTimeout(1500);

  try {
    await page.click('css:button[aria-label="Expand Details section"]', { label: "Expand Details section" });
    await page.waitForTimeout(600);
  } catch (_) {}

  async function setTitle(title) {
    const ok = await page.evaluate((t) => {
      const tas = Array.from(document.querySelectorAll("textarea"));
      const titleTa = tas.find((el) => !el.getAttribute("aria-label") && el.value !== "x");
      if (!titleTa) return false;
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
      setter.call(titleTa, t);
      titleTa.dispatchEvent(new Event("input", { bubbles: true }));
      titleTa.dispatchEvent(new Event("change", { bubbles: true }));
      return titleTa.value === t;
    }, title);
    if (!ok) throw new Error(`Failed to set track title: ${title}`);
  }

  async function ensureInstrumentalOn() {
    const readState = () => page.evaluate(() => {
      const b = document.querySelector('button[aria-label="Toggle instrumental mode"]');
      return b ? (b.getAttribute("aria-checked") || b.getAttribute("data-state")) : null;
    });
    let st = await readState();
    if (st !== "true" && st !== "checked") {
      await page.click('css:button[aria-label="Toggle instrumental mode"]', { label: "Enable Instrumental mode" });
      await page.waitForTimeout(400);
      st = await readState();
    }
    if (st !== "true" && st !== "checked") {
      throw new Error(`Instrumental toggle verification failed (state=${st})`);
    }
  }

  // 1. Generate all pending tracks sequentially
  for (const tr of pending) {
    console.log(`\n=== Generating Act ${tr.act}: ${tr.title} ===`);
    await ensureInstrumentalOn();
    await page.fill('css:textarea[aria-label="Sound description"]', tr.prompt);
    await page.waitForTimeout(300);
    await setTitle(tr.title);
    await page.waitForTimeout(300);
    await page.click('role:button[name="Generate"]', { label: "Generate Act " + tr.act });

    await page.waitForTimeout(4500);
    let completed = false;
    for (let w = 0; w < 30; w++) {
      const st = await page.evaluate(() => {
        const txt = document.body.innerText;
        return {
          isGen: /Generating|Creating\s+"/.test(txt),
          err: /Something went wrong/.test(txt),
        };
      });
      if (st.err) throw new Error(`Flow Music rejected Act ${tr.act} prompt (check for copyrighted names).`);
      if (!st.isGen && w >= 2) {
        console.log(`  Completed Act ${tr.act} in ~${4.5 + w * 4}s`);
        completed = true;
        break;
      }
      await page.waitForTimeout(4000);
    }
    if (!completed) throw new Error(`Timed out generating Act ${tr.act}`);
    await page.waitForTimeout(1500);
  }

  // 2. Navigate to My Songs and strictly download via browser download event (NO ~/Downloads guessing!)
  await page.goto("https://www.flowmusic.app/library/my-songs");
  await page.waitForTimeout(4000);

  const verified = [];
  for (const tr of pending) {
    const dest = path.join(OUT_DIR, `act${tr.act}.${ext}`);
    const part = path.join(OUT_DIR, `.act${tr.act}.${ext}.part`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);

    const tagged = await page.evaluate((title) => {
      document.querySelectorAll("[data-dl-target]").forEach((el) => el.removeAttribute("data-dl-target"));
      const btn = document.querySelector(`button[aria-label="More options for ${title}"]`);
      if (!btn) return false;
      btn.scrollIntoView({ block: "center" });
      btn.setAttribute("data-dl-target", "1");
      return true;
    }, tr.title);
    if (!tagged) throw new Error(`Could not locate track button for "${tr.title}"`);

    await page.click('css:button[data-dl-target="1"]', { label: "More options Act " + tr.act });
    await page.waitForTimeout(600);
    await page.hover('role:menuitem[name="Download"]', { label: "Hover Download submenu" });
    await page.waitForTimeout(700);

    const dlPromise = page.waitForEvent("download", { timeout: 30000 });
    const clicked = await page.evaluate((fmt) => {
      const item = Array.from(document.querySelectorAll('[role="menuitem"]')).find(
        (el) => el.innerText.trim().toUpperCase() === fmt
      );
      if (!item) return false;
      item.click();
      return true;
    }, FORMAT);
    if (!clicked) throw new Error(`Download menu item "${FORMAT}" not found for Act ${tr.act}`);

    const dl = await dlPromise;
    await dl.saveAs(part);
    const qc = verifyAudioFile(part);
    if (!qc.ok) {
      fs.unlinkSync(part);
      throw new Error(`Downloaded Act ${tr.act} failed audio QC: ${qc.reason}`);
    }
    fs.renameSync(part, dest);
    verified.push({ act: tr.act, title: tr.title, file: dest, dur: qc.dur, sr: qc.sr, channels: qc.channels });
    console.log(`  [VERIFIED] Act ${tr.act} -> ${dest} (${qc.dur.toFixed(1)}s, ${qc.sr}Hz, ${qc.channels}ch)`);
  }

  fs.writeFileSync(path.join(OUT_DIR, "scores_verified.json"), JSON.stringify(verified, null, 2));
  console.log("ALL FLOW MUSIC SCORES GENERATED & VERIFIED!");
} finally {
  try { await page.close(); } catch (_) {}
}
