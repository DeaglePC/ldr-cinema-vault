/**
 * Google Flow Music v2.0 Multi-Act Pure-Instrumental Score Generator & Downloader
 *
 * Reads configuration from /tmp/flow_music_job.json:
 * {
 *   "planPath": "/Volumes/256/my-film/scores_plan.json",
 *   "outDir": "/Volumes/256/my-film/scores",
 *   "format": "MP3",
 *   "taskSpaceName": "cinema-production"
 * }
 *
 * Run via:
 *   ego-browser nodejs < skills/google-flow-cinema-pipeline/scripts/flow_music_batch.mjs
 *
 * Key v2.0 fixes:
 *   - NEVER mention copyrighted composer names or movie titles in prompts
 *   - Tags the FIRST matching More options button with data-dl-target="1" to handle multi-take duplicates
 *   - Supports both waitForEvent("download").saveAs() and ~/Downloads polling fallback
 */
const fs = await import("node:fs");
const path = await import("node:path");
const os = await import("node:os");

const JOB_FILE = "/tmp/flow_music_job.json";
if (!fs.existsSync(JOB_FILE)) {
  throw new Error(`Missing ${JOB_FILE}. Write { planPath, outDir, format, taskSpaceName } first.`);
}
const job = JSON.parse(fs.readFileSync(JOB_FILE, "utf8"));
const PLAN_PATH = job.planPath;
const OUT_DIR = job.outDir;
const FORMAT = (job.format || "MP3").toUpperCase();
const TASK_SPACE_NAME = job.taskSpaceName || "cinema-production";
const DL_DIR = path.join(os.homedir(), "Downloads");
const ext = FORMAT.toLowerCase();

fs.mkdirSync(OUT_DIR, { recursive: true });
const plan = JSON.parse(fs.readFileSync(PLAN_PATH, "utf8"));
const pending = plan.filter((tr) => {
  const dest = path.join(OUT_DIR, `act${tr.act}.${ext}`);
  return !(fs.existsSync(dest) && fs.statSync(dest).size > 200_000);
});
if (pending.length === 0) {
  console.log("All Flow Music scores already downloaded!");
  process.exit(0);
}

const task = await taskSpace(TASK_SPACE_NAME);
const oldPages = await task.pages();
const page = await task.newPage();
for (const p of oldPages) { try { await p.close(); } catch (_) {} }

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
  await page.evaluate((t) => {
    const tas = Array.from(document.querySelectorAll("textarea"));
    const titleTa = tas.find((el) => !el.getAttribute("aria-label") && el.value !== "x");
    if (titleTa) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
      setter.call(titleTa, t);
      titleTa.dispatchEvent(new Event("input", { bubbles: true }));
      titleTa.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }, title);
}

// 1. Generate all pending tracks sequentially
for (const tr of pending) {
  console.log(`\n=== Generating Act ${tr.act}: ${tr.title} ===`);
  const instState = await page.evaluate(() => {
    const b = document.querySelector('button[aria-label="Toggle instrumental mode"]');
    return b ? (b.getAttribute("aria-checked") || b.getAttribute("data-state")) : null;
  });
  if (instState !== "true" && instState !== "checked") {
    await page.click('css:button[aria-label="Toggle instrumental mode"]', { label: "Enable Instrumental mode" });
    await page.waitForTimeout(350);
  }

  await page.fill('css:textarea[aria-label="Sound description"]', tr.prompt);
  await page.waitForTimeout(300);
  await setTitle(tr.title);
  await page.waitForTimeout(300);
  await page.click('role:button[name="Generate"]', { label: "Generate Act " + tr.act });

  await page.waitForTimeout(4500);
  for (let w = 0; w < 28; w++) {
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
      break;
    }
    await page.waitForTimeout(4000);
  }
  await page.waitForTimeout(1500);
}

// 2. Navigate to My Songs and download first take for each pending track
await page.goto("https://www.flowmusic.app/library/my-songs");
await page.waitForTimeout(4000);

for (const tr of pending) {
  const dest = path.join(OUT_DIR, `act${tr.act}.${ext}`);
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
  if (!tagged) throw new Error(`Could not find More options button for ${tr.title}`);

  const before = new Set(fs.readdirSync(DL_DIR));
  await page.click('css:button[data-dl-target="1"]', { label: "More options Act " + tr.act });
  await page.waitForTimeout(600);
  await page.hover('role:menuitem[name="Download"]', { label: "Hover Download submenu" });
  await page.waitForTimeout(700);

  const dlPromise = page.waitForEvent("download", { timeout: 25000 }).catch(() => null);
  const clicked = await page.evaluate((fmt) => {
    const item = Array.from(document.querySelectorAll('[role="menuitem"]')).find(
      (el) => el.innerText.trim().toUpperCase() === fmt
    );
    if (!item) return false;
    item.click();
    return true;
  }, FORMAT);
  if (!clicked) throw new Error(`Format ${FORMAT} not found for Act ${tr.act}`);

  const dl = await dlPromise;
  if (dl) {
    await dl.saveAs(dest);
    console.log(`  [OK saveAs] Act ${tr.act} -> ${dest} (${(fs.statSync(dest).size / 1e6).toFixed(2)} MB)`);
  } else {
    let landed = null;
    for (let w = 0; w < 25; w++) {
      await page.waitForTimeout(800);
      const fresh = fs.readdirSync(DL_DIR).filter((f) => !before.has(f) && f.toLowerCase().endsWith(`.${ext}`));
      if (fresh.length > 0) {
        const cand = path.join(DL_DIR, fresh[0]);
        await page.waitForTimeout(700);
        if (fs.statSync(cand).size > 200_000) { landed = cand; break; }
      }
    }
    if (!landed) throw new Error(`Timed out downloading Act ${tr.act}`);
    fs.copyFileSync(landed, dest);
    fs.unlinkSync(landed);
    console.log(`  [OK Downloads] Act ${tr.act} -> ${dest} (${(fs.statSync(dest).size / 1e6).toFixed(2)} MB)`);
  }
}

console.log("ALL FLOW MUSIC SCORES GENERATED & DOWNLOADED!");
