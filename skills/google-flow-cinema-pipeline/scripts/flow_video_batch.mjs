/**
 * Google Flow v2.0 Gentle Anti-Throttle + Anti-Hang Batch Video Producer
 *
 * Reads configuration from /tmp/flow_video_job.json:
 * {
 *   "root": "/Volumes/256/my-film",
 *   "projectUrl": "https://flow.google.com/u/2/project/<PROJECT_ID>",
 *   "taskSpaceName": "cinema-production",
 *   "ingredientMap": { "K04": "K04", "BobaShop": "loc_bobashop.jpg" }
 * }
 *
 * Run via:
 *   ego-browser nodejs < skills/google-flow-cinema-pipeline/scripts/flow_video_batch.mjs
 *
 * Battle-tested safeguards:
 *   - Strictly <= 2 concurrent, 10s intra-pair gap, 18s cooldown between pairs
 *   - Clicks "清除提示" before every shot to clear leftover chips & text
 *   - Searches ingredients via input[placeholder="搜索资源"] so assets stay reachable after 40+ clips
 *   - Recycles Chromium tab every 3 pairs to prevent SPA renderer memory hangs
 *   - Tracks completion via new img[alt="生成的视频缩略图"] thumbnails & zero "%" progress
 *   - Opens each new clip, verifies shot ID via prompt substring match, downloads signed CDN MP4 via curl
 *   - Fully resumable (skips any clips/SXX.mp4 > 1MB)
 */
const fs = await import("node:fs");
const path = await import("node:path");
const { execFileSync } = await import("node:child_process");

const JOB_FILE = "/tmp/flow_video_job.json";
if (!fs.existsSync(JOB_FILE)) {
  throw new Error(`Missing ${JOB_FILE}. Write { root, projectUrl, taskSpaceName, ingredientMap } first.`);
}
const job = JSON.parse(fs.readFileSync(JOB_FILE, "utf8"));
const ROOT = job.root;
const PROJECT_URL = job.projectUrl;
const TASK_SPACE_NAME = job.taskSpaceName || "cinema-production";
const ING_MAP = job.ingredientMap || {};
const CLIPS_DIR = path.join(ROOT, "clips");
fs.mkdirSync(CLIPS_DIR, { recursive: true });

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "shots_manifest.json"), "utf8"));

const pending = manifest.shots.filter((s) => {
  const f = path.join(CLIPS_DIR, `${s.id}.mp4`);
  return !(fs.existsSync(f) && fs.statSync(f).size > 1_000_000);
});

console.log(`=== FLOW BATCH: ${pending.length} shots pending (${manifest.shots.length - pending.length} already done) ===`);
if (pending.length === 0) {
  console.log("All shots already downloaded!");
  process.exit(0);
}

const task = await taskSpace(TASK_SPACE_NAME);
const existingPages = await task.pages();
let page = existingPages.length > 0 ? existingPages[0] : await task.newPage();

const curUrl = await page.url();
if (!curUrl.startsWith(PROJECT_URL) || curUrl.includes("/edit/")) {
  await page.goto(PROJECT_URL);
  await page.waitForTimeout(3500);
}

async function recyclePage() {
  console.log("  [MEM] Recycling browser tab to keep Chromium crisp...");
  const oldPage = page;
  page = await task.newPage();
  await page.goto(PROJECT_URL);
  await page.waitForTimeout(3500);
  try { await oldPage.close(); } catch (_) {}
}

async function ensureGridReady() {
  const u = await page.url();
  if (u.includes("/edit/")) {
    await page.click('css:button[aria-label="返回按钮，用于前往上一页"]', { label: "Return to grid" }).catch(async () => {
      await page.goto(PROJECT_URL);
    });
    await page.waitForTimeout(2500);
  }
}

async function clearPromptIngredientsAndText() {
  const hadClear = await page.evaluate(() => {
    const b = document.querySelector('button[aria-label="清除提示"]');
    if (b) { b.click(); return true; }
    return false;
  });
  if (hadClear) await page.waitForTimeout(450);

  await page.click('role:textbox[name="您希望创作什么？"]', { label: "Focus prompt box" });
  await page.waitForTimeout(200);
  await page.keyboard.press("Meta+a");
  await page.keyboard.press("Backspace");
  await page.waitForTimeout(200);
}

async function addIngredient(matchText) {
  const hasList = await page.evaluate(() => !!document.querySelector('[role="listbox"]'));
  if (!hasList) {
    await page.click('css:button[aria-label="在提示框中添加素材"]', { label: "Open ingredients picker" });
    await page.waitForTimeout(800);
  }
  await page.fill('css:input[placeholder="搜索资源"]', matchText);
  await page.waitForTimeout(600);
  const clicked = await page.evaluate((txt) => {
    const opts = Array.from(document.querySelectorAll('[role="option"]'));
    const target = opts.find((el) => el.innerText.includes(txt));
    if (!target) return false;
    target.click();
    return true;
  }, matchText);
  await page.waitForTimeout(450);
  if (clicked) {
    const hasAddBtn = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button")).find((x) => x.innerText.trim() === "添加到提示");
      return !!b;
    });
    if (hasAddBtn) {
      await page.click('role:button[name="添加到提示"]', { label: "Add " + matchText });
      await page.waitForTimeout(650);
    }
  } else {
    console.warn("  [WARN] Could not find ingredient:", matchText);
  }
}

async function submitShot(shot) {
  await ensureGridReady();
  await clearPromptIngredientsAndText();

  for (const ing of (shot.ingredients || [])) {
    const label = ING_MAP[ing] || ing;
    await addIngredient(label);
  }
  if (await page.evaluate(() => !!document.querySelector('[role="listbox"]'))) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(350);
  }

  const prefix = manifest.style_prefix ? `${manifest.style_prefix} ` : "";
  const suffix = manifest.audio_suffix ? ` ${manifest.audio_suffix}` : "";
  const fullPrompt = `${prefix}${shot.prompt}${suffix}`;
  await page.click('role:textbox[name="您希望创作什么？"]', { label: "Focus prompt for " + shot.id });
  await page.waitForTimeout(250);
  await page.keyboard.insertText(fullPrompt);
  await page.waitForTimeout(500);
  await page.click('css:button[aria-label="开始生成"]', { label: "Generate " + shot.id });
  console.log(`[SUBMIT] ${shot.id} (${shot.act}) ingredients=${JSON.stringify(shot.ingredients || [])}`);
}

async function getVideoThumbSrcs() {
  return await page.evaluate(() =>
    Array.from(document.querySelectorAll('img[alt="生成的视频缩略图"]'))
      .map((img) => img.getAttribute("src"))
      .filter(Boolean)
  );
}

async function getActivePercentages() {
  return await page.evaluate(() => {
    const txt = document.body.innerText || "";
    const pcts = txt.match(/\b\d{1,2}%\b/g) || [];
    const hasErr = /无法生成|生成失败|Something went wrong|异常活动|请稍后再试/i.test(txt);
    return { pcts, hasErr };
  });
}

async function downloadNewClips(newSrcs, pairShots) {
  const remaining = new Set(pairShots.map((s) => s.id));
  for (const src of newSrcs) {
    await ensureGridReady();
    await page.waitForTimeout(800);
    try {
      await page.click(`css:img[src="${src}"]`, { label: "Open completed clip" });
    } catch (e) {
      await page.evaluate((s) => {
        const el = document.querySelector(`img[src="${s}"]`);
        if (el) { el.scrollIntoView({ block: "center" }); el.click(); }
      }, src);
    }
    await page.waitForTimeout(2800);

    let info = { videoSrc: null, body: "" };
    for (let k = 0; k < 8; k++) {
      info = await page.evaluate(() => {
        const v = document.querySelector("video");
        return {
          videoSrc: v ? (v.src || v.currentSrc || null) : null,
          body: document.body.innerText || "",
        };
      });
      if (info.videoSrc && info.videoSrc.startsWith("http")) break;
      await page.waitForTimeout(1000);
    }

    let matchedShot = null;
    for (const s of pairShots) {
      if (info.body.includes(s.prompt.slice(0, 55))) {
        matchedShot = s;
        break;
      }
    }
    if (!matchedShot && remaining.size === 1) {
      const onlyId = Array.from(remaining)[0];
      matchedShot = pairShots.find((s) => s.id === onlyId);
    }

    if (matchedShot && info.videoSrc) {
      const dest = path.join(CLIPS_DIR, `${matchedShot.id}.mp4`);
      execFileSync("curl", ["-sL", "-o", dest, info.videoSrc]);
      const sz = fs.existsSync(dest) ? fs.statSync(dest).size : 0;
      console.log(`  [SAVED] ${matchedShot.id}.mp4 (${(sz / 1e6).toFixed(2)} MB)`);
      if (sz > 1_000_000) remaining.delete(matchedShot.id);
    } else {
      console.warn(`  [WARN] Unmatched clip! matched=${matchedShot?.id} hasSrc=${!!info.videoSrc}`);
    }

    await page.click('css:button[aria-label="返回按钮，用于前往上一页"]', { label: "Back to grid" }).catch(async () => {
      await page.goto(PROJECT_URL);
    });
    await page.waitForTimeout(2000);
  }
  return Array.from(remaining);
}

const failedIds = [];
for (let i = 0; i < pending.length; i += 2) {
  const pairIdx = Math.floor(i / 2);
  if (pairIdx > 0 && pairIdx % 3 === 0) {
    await recyclePage();
  }
  const pair = pending.slice(i, i + 2);
  console.log(`\n--- Pair ${pairIdx + 1}/${Math.ceil(pending.length / 2)}: ${pair.map((s) => s.id).join(" + ")} ---`);
  try {
    await ensureGridReady();
    const beforeSet = new Set(await getVideoThumbSrcs());

    await submitShot(pair[0]);
    if (pair.length > 1) {
      await page.waitForTimeout(10000);
      await submitShot(pair[1]);
    }

    let newSrcs = [];
    for (let w = 0; w < 24; w++) {
      await page.waitForTimeout(10000);
      const nowSrcs = await getVideoThumbSrcs();
      newSrcs = nowSrcs.filter((s) => !beforeSet.has(s));
      const st = await getActivePercentages();
      console.log(`  Wait ${(w + 1) * 10}s: new=${newSrcs.length}/${pair.length} pcts=${JSON.stringify(st.pcts)} err=${st.hasErr}`);
      if (newSrcs.length >= pair.length && st.pcts.length === 0) break;
      if (st.hasErr && st.pcts.length === 0 && w >= 4) break;
    }

    if (newSrcs.length > 0) {
      const missed = await downloadNewClips(newSrcs, pair);
      for (const m of missed) failedIds.push(m);
    } else {
      for (const s of pair) failedIds.push(s.id);
    }
  } catch (pairErr) {
    console.warn(`  [PAIR RECOVER] ${pair.map((s) => s.id).join("+")} error: ${pairErr.message}`);
    for (const s of pair) {
      const f = path.join(CLIPS_DIR, `${s.id}.mp4`);
      if (!(fs.existsSync(f) && fs.statSync(f).size > 1_000_000)) failedIds.push(s.id);
    }
    try { await recyclePage(); } catch (_) {}
  }

  if (i + 2 < pending.length) {
    console.log("  Cooldown 18s before next pair...");
    await page.waitForTimeout(18000);
  }
}

console.log(`\n=== BATCH COMPLETE === Failed/missed shots: ${JSON.stringify(failedIds)}`);
