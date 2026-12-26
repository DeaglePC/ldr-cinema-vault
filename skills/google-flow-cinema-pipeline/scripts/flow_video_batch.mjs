/**
 * Google Flow v4.0 Gentle Anti-Throttle + Main-Grid Video Filter + Strict Identity-Verified Batch Producer
 *
 * Reads configuration from --job <path> (or /tmp/flow_video_job.json):
 * {
 *   "root": "/Volumes/256/my-film",
 *   "projectUrl": "https://flow.google.com/u/2/project/<PROJECT_ID>",
 *   "taskSpaceName": "flow-video-my-film",
 *   "slashMode": "/video",
 *   "ingredientMap": { "K04": "K04", "Panel01": "panel_01.png" }
 * }
 *
 * v4.0 Production Hardening:
 *   1. Main-grid video filter (`button[aria-label="视频"]`) + geometry guard (`x > 320 && width >= 120`)
 *      to NEVER click left-sidebar chat thumbnails (which route to /chat/... and fail curl with 401).
 *   2. Optional slashMode ("/video" or "/animate") for the updated Google Flow Agent Chat composer.
 *   3. Retains all v3.0 guards: fixed progress regex, full normalized prompt match (zero guessing),
 *      .part download + ffprobe verification + cross-shot SHA-256 deduplication + _quarantine isolation.
 */
const fs = await import("node:fs");
const path = await import("node:path");
const crypto = await import("node:crypto");
const { execFileSync } = await import("node:child_process");

// Exportable pure helpers for automated regression testing
export const PERCENT_REGEX = /(?:^|[^\d])(100|[1-9]?\d)\s*[%％](?!\d)/gu;
export function extractActivePercents(text) {
  const out = [];
  for (const m of (text || "").matchAll(PERCENT_REGEX)) out.push(`${m[1]}%`);
  return out;
}
export function normalizePrompt(s) {
  return String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
}
export function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}
export function filterMainGridThumbs(items, minX = 320, minW = 120) {
  return (items || [])
    .filter((it) => it && it.src && Number(it.x) > minX && Number(it.width) >= minW)
    .map((it) => it.src);
}

function resolveJobPath() {
  const idx = process.argv.indexOf("--job");
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1];
  return "/tmp/flow_video_job.json";
}

function verifyDownloadedMp4(partPath, existingHashes, targetId) {
  if (!fs.existsSync(partPath)) return { ok: false, reason: "missing_file" };
  const sz = fs.statSync(partPath).size;
  if (sz < 500_000) return { ok: false, reason: `too_small_${sz}` };

  let probe;
  try {
    const out = execFileSync("ffprobe", [
      "-v", "error", "-show_entries", "stream=codec_type,nb_frames,width,height,sample_rate",
      "-show_entries", "format=duration", "-of", "json", partPath
    ], { encoding: "utf8" });
    probe = JSON.parse(out);
  } catch (e) {
    return { ok: false, reason: `ffprobe_decode_failed: ${e.message}` };
  }
  const streams = probe.streams || [];
  const v = streams.find((s) => s.codec_type === "video");
  const a = streams.find((s) => s.codec_type === "audio");
  const dur = parseFloat(probe.format?.duration || "0");
  if (!v || !v.width || !v.height || dur < 3.0) {
    return { ok: false, reason: `invalid_video_stream dur=${dur}` };
  }
  const digest = sha256File(partPath);
  for (const [otherId, otherSha] of Object.entries(existingHashes)) {
    if (otherId !== targetId && otherSha === digest) {
      return { ok: false, reason: `duplicate_sha256_matches_${otherId}`, sha256: digest };
    }
  }
  return { ok: true, sha256: digest, dur, w: v.width, h: v.height, hasAudio: !!a, size: sz };
}

async function run() {
  const JOB_FILE = resolveJobPath();
  if (!fs.existsSync(JOB_FILE)) {
    throw new Error(`Missing job config: ${JOB_FILE}`);
  }
  const job = JSON.parse(fs.readFileSync(JOB_FILE, "utf8"));
  const ROOT = job.root;
  const PROJECT_URL = job.projectUrl;
  const TASK_SPACE_NAME = job.taskSpaceName || `flow-video-${path.basename(ROOT)}`;
  const ING_MAP = job.ingredientMap || {};
  const CLIPS_DIR = path.join(ROOT, "clips");
  const TMP_DIR = path.join(CLIPS_DIR, ".tmp");
  const QUAR_DIR = path.join(CLIPS_DIR, "_quarantine");
  for (const d of [CLIPS_DIR, TMP_DIR, QUAR_DIR]) fs.mkdirSync(d, { recursive: true });

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "shots_manifest.json"), "utf8"));

  // Build existing hash registry so duplicate files can NEVER slip into clips/
  const existingHashes = {};
  for (const f of fs.readdirSync(CLIPS_DIR)) {
    if (!f.endsWith(".mp4")) continue;
    const sid = f.replace(/\.mp4$/, "");
    const full = path.join(CLIPS_DIR, f);
    if (fs.statSync(full).size > 500_000) {
      existingHashes[sid] = sha256File(full);
    }
  }

  const pending = manifest.shots.filter((s) => !existingHashes[s.id]);
  const SLASH_MODE = job.slashMode || "";
  console.log(`=== FLOW BATCH v4.0: ${pending.length} pending (${Object.keys(existingHashes).length} verified, slashMode=${SLASH_MODE || "default"}) ===`);
  if (pending.length === 0) {
    console.log("All shots already verified!");
    return;
  }

  const task = await taskSpace(TASK_SPACE_NAME);
  const ownedPages = [];
  async function openFreshPage() {
    const p = await task.newPage();
    ownedPages.push(p);
    await p.goto(PROJECT_URL);
    await p.waitForTimeout(3500);
    return p;
  }
  let page = await openFreshPage();

  async function recyclePage() {
    console.log("  [MEM] Recycling owned Chromium tab...");
    const prev = page;
    page = await openFreshPage();
    try { await prev.close(); } catch (_) {}
  }

  async function ensureGridReady() {
    const u = await page.url();
    if (u.includes("/edit/") || u.includes("/chat/")) {
      await page.click('css:button[aria-label="返回按钮，用于前往上一页"]', { label: "Return to grid" }).catch(async () => {
        await page.goto(PROJECT_URL);
      });
      await page.waitForTimeout(2500);
    }
    // Activate main-grid Video filter when present so video tiles stay isolated from images
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="视频"], button[aria-label="Videos"]');
      if (btn && btn.getAttribute("aria-pressed") !== "true") btn.click();
    }).catch(() => {});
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

  async function addIngredientStrict(matchText) {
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
    if (!clicked) {
      throw new Error(`Missing required ingredient in Flow project: "${matchText}"`);
    }
    await page.waitForTimeout(450);
    const hasAddBtn = await page.evaluate(() =>
      Array.from(document.querySelectorAll("button")).some((x) => x.innerText.trim() === "添加到提示")
    );
    if (hasAddBtn) {
      await page.click('role:button[name="添加到提示"]', { label: "Add " + matchText });
      await page.waitForTimeout(650);
    }
  }

  function buildFullPrompt(shot) {
    const parts = [];
    if (manifest.style_prefix) parts.push(manifest.style_prefix.trim());
    parts.push(shot.prompt.trim());
    if (shot.lighting_and_camera) parts.push(shot.lighting_and_camera.trim());
    if (manifest.audio_suffix) parts.push(manifest.audio_suffix.trim());
    return parts.join(" ");
  }

  async function submitShot(shot) {
    await ensureGridReady();
    await clearPromptIngredientsAndText();
    for (const ing of (shot.ingredients || [])) {
      await addIngredientStrict(ING_MAP[ing] || ing);
    }
    if (await page.evaluate(() => !!document.querySelector('[role="listbox"]'))) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(350);
    }
    const fullPrompt = buildFullPrompt(shot);
    await page.click('role:textbox[name="您希望创作什么？"]', { label: "Focus prompt for " + shot.id });
    await page.waitForTimeout(250);
    if (SLASH_MODE) {
      await page.keyboard.insertText(`${SLASH_MODE} `);
      await page.waitForTimeout(350);
    }
    await page.keyboard.insertText(fullPrompt);
    await page.waitForTimeout(500);
    await page.click('css:button[aria-label="开始生成"]', { label: "Generate " + shot.id });
    console.log(`[SUBMIT] ${shot.id} (${shot.act}) ingredients=${JSON.stringify(shot.ingredients || [])}`);
  }

  async function getVideoThumbSrcs() {
    const raw = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img[alt="生成的视频缩略图"], img[alt="Generated video thumbnail"]'))
        .map((img) => {
          const r = img.getBoundingClientRect();
          return { src: img.getAttribute("src"), x: r.x, width: r.width };
        })
    );
    return filterMainGridThumbs(raw);
  }

  async function getActiveState() {
    const raw = await page.evaluate(() => document.body.innerText || "");
    const pcts = extractActivePercents(raw);
    const hasErr = /无法生成|生成失败|Something went wrong|异常活动|请稍后再试/i.test(raw);
    return { pcts, hasErr };
  }

  const report = { verified: [], quarantined: [], failed: [] };

  async function downloadAndVerifyNewClips(newSrcs, pairShots) {
    const claimed = new Set();
    for (const src of newSrcs) {
      await ensureGridReady();
      await page.waitForTimeout(700);
      try {
        await page.click(`css:img[src="${src}"]`, { label: "Open completed clip" });
      } catch (_) {
        await page.evaluate((s) => {
          const el = document.querySelector(`img[src="${s}"]`);
          if (el) { el.scrollIntoView({ block: "center" }); el.click(); }
        }, src);
      }
      await page.waitForTimeout(2600);

      let info = { videoSrc: null, body: "", editUrl: "" };
      for (let k = 0; k < 8; k++) {
        info = await page.evaluate(() => {
          const v = document.querySelector("video");
          return {
            videoSrc: v ? (v.src || v.currentSrc || null) : null,
            body: document.body.innerText || "",
            editUrl: location.href,
          };
        });
        if (info.videoSrc && info.videoSrc.startsWith("http")) break;
        await page.waitForTimeout(1000);
      }

      // STRICT exact prompt match (NEVER guess on 1 remaining!)
      const normBody = normalizePrompt(info.body);
      const matches = pairShots.filter((s) => !claimed.has(s.id) && normBody.includes(normalizePrompt(s.prompt)));
      if (matches.length !== 1 || !info.videoSrc) {
        const qName = `unmatched_${Date.now()}.mp4`;
        if (info.videoSrc) {
          try { execFileSync("curl", ["-fsSL", "-o", path.join(QUAR_DIR, qName), info.videoSrc]); } catch (_) {}
        }
        console.error(`  [QUARANTINE] Ambiguous or unmatched clip (matches=${matches.map((m) => m.id).join(",")}, hasSrc=${!!info.videoSrc})`);
        report.quarantined.push({ editUrl: info.editUrl, file: qName, reason: `match_count_${matches.length}` });
      } else {
        const shot = matches[0];
        const partPath = path.join(TMP_DIR, `${shot.id}.mp4.part`);
        const destPath = path.join(CLIPS_DIR, `${shot.id}.mp4`);
        try {
          execFileSync("curl", ["-fsSL", "--max-time", "90", "-o", partPath, info.videoSrc]);
          const qc = verifyDownloadedMp4(partPath, existingHashes, shot.id);
          if (!qc.ok) {
            const qDest = path.join(QUAR_DIR, `${shot.id}_${qc.reason}_${Date.now()}.mp4`);
            fs.renameSync(partPath, qDest);
            console.error(`  [QUARANTINE] ${shot.id} failed QC: ${qc.reason} -> ${qDest}`);
            report.quarantined.push({ shot: shot.id, editUrl: info.editUrl, reason: qc.reason, file: qDest });
          } else {
            fs.renameSync(partPath, destPath);
            existingHashes[shot.id] = qc.sha256;
            claimed.add(shot.id);
            report.verified.push({ shot: shot.id, editUrl: info.editUrl, sha256: qc.sha256, dur: qc.dur, size: qc.size });
            console.log(`  [VERIFIED] ${shot.id}.mp4 (${(qc.size / 1e6).toFixed(2)} MB, ${qc.dur.toFixed(2)}s, sha=${qc.sha256.slice(0, 10)})`);
          }
        } catch (dlErr) {
          console.error(`  [FAIL] Download error for ${shot.id}: ${dlErr.message}`);
          report.failed.push({ shot: shot.id, reason: dlErr.message });
        }
      }

      await page.click('css:button[aria-label="返回按钮，用于前往上一页"]', { label: "Back to grid" }).catch(async () => {
        await page.goto(PROJECT_URL);
      });
      await page.waitForTimeout(1800);
    }

    for (const s of pairShots) {
      if (!existingHashes[s.id]) report.failed.push({ shot: s.id, reason: "not_verified_after_pair" });
    }
  }

  for (let i = 0; i < pending.length; i += 2) {
    const pairIdx = Math.floor(i / 2);
    if (pairIdx > 0 && pairIdx % 3 === 0) await recyclePage();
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
        const st = await getActiveState();
        console.log(`  Wait ${(w + 1) * 10}s: new=${newSrcs.length}/${pair.length} pcts=${JSON.stringify(st.pcts)} err=${st.hasErr}`);
        if (newSrcs.length >= pair.length && st.pcts.length === 0) break;
        if (st.hasErr && st.pcts.length === 0 && w >= 4) break;
      }
      await downloadAndVerifyNewClips(newSrcs, pair);
    } catch (pairErr) {
      console.error(`  [PAIR ERROR] ${pair.map((s) => s.id).join("+")}: ${pairErr.message}`);
      for (const s of pair) {
        if (!existingHashes[s.id]) report.failed.push({ shot: s.id, reason: pairErr.message });
      }
      try { await recyclePage(); } catch (_) {}
    }

    if (i + 2 < pending.length) {
      console.log("  Cooldown 18s before next pair...");
      await page.waitForTimeout(18000);
    }
  }

  for (const p of ownedPages) { try { await p.close(); } catch (_) {} }
  const reportPath = path.join(CLIPS_DIR, "batch_report.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`\n=== BATCH COMPLETE === verified=${report.verified.length} quarantined=${report.quarantined.length} failed=${report.failed.length}`);
  if (report.quarantined.length > 0 || report.failed.length > 0) {
    process.exit(2);
  }
}

if (typeof taskSpace === "function") {
  await run();
}
