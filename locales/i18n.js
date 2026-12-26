/* =====================================================================
 * LDR Cinema Vault · Global Multi-Language Engine (22 Languages + Auto)
 * - Default mode: "auto" (follows browser/OS navigator.languages)
 * - Pure Style Prompts remain in English (universal for all AI models)
 * - Zero-CORS dual loader: <script src="locales/<code>.js"> + JSON fallback
 * - Full RTL layout support for Arabic (ar) and Persian (fa)
 * ===================================================================== */
(function () {
  const STORE_KEY = "ldr_vault_ui_lang_v1";

  const SUPPORTED_LOCALES = [
    { code: "zh-CN", short: "简中", nativeName: "简体中文", englishName: "Simplified Chinese", dir: "ltr" },
    { code: "zh-TW", short: "繁中", nativeName: "繁體中文", englishName: "Traditional Chinese", dir: "ltr" },
    { code: "en",    short: "EN",   nativeName: "English", englishName: "English", dir: "ltr" },
    { code: "ja",    short: "日本語", nativeName: "日本語", englishName: "Japanese", dir: "ltr" },
    { code: "ko",    short: "한국어", nativeName: "한국어", englishName: "Korean", dir: "ltr" },
    { code: "es",    short: "ES",   nativeName: "Español", englishName: "Spanish", dir: "ltr" },
    { code: "fr",    short: "FR",   nativeName: "Français", englishName: "French", dir: "ltr" },
    { code: "de",    short: "DE",   nativeName: "Deutsch", englishName: "German", dir: "ltr" },
    { code: "pt",    short: "PT",   nativeName: "Português", englishName: "Portuguese", dir: "ltr" },
    { code: "it",    short: "IT",   nativeName: "Italiano", englishName: "Italian", dir: "ltr" },
    { code: "ru",    short: "RU",   nativeName: "Русский", englishName: "Russian", dir: "ltr" },
    { code: "uk",    short: "UK",   nativeName: "Українська", englishName: "Ukrainian", dir: "ltr" },
    { code: "pl",    short: "PL",   nativeName: "Polski", englishName: "Polish", dir: "ltr" },
    { code: "nl",    short: "NL",   nativeName: "Nederlands", englishName: "Dutch", dir: "ltr" },
    { code: "tr",    short: "TR",   nativeName: "Türkçe", englishName: "Turkish", dir: "ltr" },
    { code: "ar",    short: "AR",   nativeName: "العربية", englishName: "Arabic", dir: "rtl" },
    { code: "fa",    short: "FA",   nativeName: "فارسی", englishName: "Persian", dir: "rtl" },
    { code: "hi",    short: "HI",   nativeName: "हिन्दी", englishName: "Hindi", dir: "ltr" },
    { code: "id",    short: "ID",   nativeName: "Bahasa Indonesia", englishName: "Indonesian", dir: "ltr" },
    { code: "th",    short: "TH",   nativeName: "ไทย", englishName: "Thai", dir: "ltr" },
    { code: "vi",    short: "VI",   nativeName: "Tiếng Việt", englishName: "Vietnamese", dir: "ltr" },
    { code: "bn",    short: "BN",   nativeName: "বাংলা", englishName: "Bengali", dir: "ltr" }
  ];

  const LOCALE_MAP = Object.fromEntries(SUPPORTED_LOCALES.map(l => [l.code, l]));
  const loadedPacks = {};
  const inflight = {};

  window.__LDR_REGISTER_LOCALE = function (code, data) {
    loadedPacks[code] = data;
  };

  function matchBcp47(tag) {
    if (!tag) return null;
    const norm = String(tag).trim().toLowerCase().replace(/_/g, "-");
    if (norm === "auto" || norm === "system") return "auto";
    // Chinese script/region disambiguation
    if (norm.startsWith("zh")) {
      if (norm.includes("hant") || norm.includes("-tw") || norm.includes("-hk") || norm.includes("-mo")) {
        return "zh-TW";
      }
      return "zh-CN";
    }
    // Exact case-insensitive match
    for (const l of SUPPORTED_LOCALES) {
      if (l.code.toLowerCase() === norm) return l.code;
    }
    // Primary language subtag
    const base = norm.split("-")[0];
    if (base === "ms") return "id"; // Malay closely maps to Indonesian when ms pack absent
    if (base === "nb" || base === "nn" || base === "no") return "en";
    for (const l of SUPPORTED_LOCALES) {
      if (l.code.toLowerCase() === base) return l.code;
    }
    return null;
  }

  function detectSystemLocale() {
    const candidates = [];
    if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages);
    if (navigator.language) candidates.push(navigator.language);
    if (navigator.userLanguage) candidates.push(navigator.userLanguage);
    for (const raw of candidates) {
      const m = matchBcp47(raw);
      if (m && m !== "auto") return m;
    }
    return "en";
  }

  function loadLocalePack(code) {
    if (loadedPacks[code]) return Promise.resolve(loadedPacks[code]);
    if (inflight[code]) return inflight[code];

    inflight[code] = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `locales/${code}.js`;
      script.async = true;
      script.onload = () => {
        if (loadedPacks[code]) {
          resolve(loadedPacks[code]);
        } else {
          fetchFallback();
        }
      };
      script.onerror = fetchFallback;
      document.head.appendChild(script);

      function fetchFallback() {
        fetch(`locales/${code}.json`)
          .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
          .then(data => { loadedPacks[code] = data; resolve(data); })
          .catch(reject);
      }
    }).finally(() => { delete inflight[code]; });

    return inflight[code];
  }

  function getByPath(obj, path) {
    if (!obj) return undefined;
    const parts = path.split(".");
    let cur = obj;
    for (const p of parts) {
      if (cur == null) return undefined;
      cur = cur[p];
    }
    return cur;
  }

  function interpolate(str, vars) {
    if (typeof str !== "string" || !vars) return str;
    return str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
  }

  let currentPref = "auto";
  let activeCode = "en";
  const listeners = new Set();

  function getInitialPref() {
    try {
      const urlParam = new URLSearchParams(location.search).get("lang");
      if (urlParam) {
        const m = matchBcp47(urlParam);
        if (m) return m;
      }
    } catch {}
    try {
      const saved = localStorage.getItem(STORE_KEY);
      if (saved) {
        const m = matchBcp47(saved);
        if (m) return m;
      }
    } catch {}
    return "auto";
  }

  function t(path, vars) {
    const val = getByPath(loadedPacks[activeCode], path);
    const fb = val !== undefined ? val : getByPath(loadedPacks.en, path);
    return interpolate(fb !== undefined ? fb : path, vars);
  }

  function setText(sel, text) {
    const el = typeof sel === "string" ? document.querySelector(sel) : sel;
    if (el && typeof text === "string") el.textContent = text;
  }
  function setHtml(sel, html) {
    const el = typeof sel === "string" ? document.querySelector(sel) : sel;
    if (el && typeof html === "string") el.innerHTML = html;
  }

  function applyStaticDOM(pack) {
    if (!pack) return;
    document.documentElement.lang = pack.meta.code;
    document.documentElement.dir = pack.meta.dir || "ltr";
    document.title = pack.meta.htmlTitle;

    // Topbar
    setText(".brand-sub", pack.nav.brandSub);
    setText("#navScreeningBtn", pack.nav.screening);
    setText("#navPlaybookBtn", pack.nav.playbook);
    setText("#navPipelineBtn", pack.nav.pipeline);
    setText("#openSkillModalBtn", pack.nav.skillVault);
    setText("#openShowreelBtn", pack.nav.showreel);
    const info = LOCALE_MAP[activeCode] || LOCALE_MAP.en;
    const navLangCode = document.getElementById("navLangCode");
    if (navLangCode) {
      navLangCode.textContent = currentPref === "auto"
        ? `${pack.nav.langBtnAutoPrefix} · ${info.short}`
        : info.short;
    }

    // View 01 · Screening Room
    const sc = pack.screening;
    const vs = document.getElementById("viewScreening");
    if (vs) {
      setText(vs.querySelector(".masthead-eyebrow"), sc.eyebrow);
      setHtml(vs.querySelector(".masthead h1"), sc.h1Html);
      setText(vs.querySelector(".masthead-cn"), sc.subtitle);
      const statLbls = vs.querySelectorAll(".masthead-stats .stat-lbl");
      if (statLbls[0]) statLbls[0].textContent = sc.statStyles;
      if (statLbls[1]) statLbls[1].textContent = sc.statReels;
      if (statLbls[2]) statLbls[2].textContent = sc.statFoley;

      setText("#hudTech", sc.hudTech);
      const scopeBtns = vs.querySelectorAll(".scope-btn");
      if (scopeBtns[0]) scopeBtns[0].textContent = sc.scope169;
      if (scopeBtns[1]) scopeBtns[1].textContent = sc.scope239;
      setText("#prevReelBtn", sc.prev);
      setText("#nextReelBtn", sc.next);

      const specKs = vs.querySelectorAll(".stage-footer-specs .spec-k");
      const specVs = vs.querySelectorAll(".stage-footer-specs .spec-v");
      if (specKs[0]) specKs[0].textContent = sc.specEngineK;
      if (specVs[0]) specVs[0].textContent = sc.specEngineV;
      if (specKs[1]) specKs[1].textContent = sc.specContK;
      if (specVs[1]) specVs[1].textContent = sc.specContV;
      if (specKs[2]) specKs[2].textContent = sc.specSoundK;
      if (specVs[2]) specVs[2].textContent = sc.specSoundV;
      if (specKs[3]) specKs[3].textContent = sc.specShortK;

      setText(".dossier-story > span", sc.microStoryLabel);
      const dnaBs = vs.querySelectorAll(".dna-list .dna-item > b");
      if (dnaBs[0]) dnaBs[0].textContent = sc.visualDnaLabel;
      if (dnaBs[1]) dnaBs[1].textContent = sc.pipelineLabel;
      setText("#dosPromptLabel", sc.promptLabel);
      setText("#dosPromptBadge", sc.promptEnBadge);
      setText("#dosCopyBtn", sc.copyPromptBtn);
      setText("#dosInspectBtn", sc.darkroomBtn);

      setText(".catalog-header .masthead-eyebrow", sc.catalogEyebrow);
      setHtml(".catalog-header h2", sc.catalogH2Html);
      const searchInput = document.getElementById("searchInput");
      if (searchInput) searchInput.placeholder = sc.searchPlaceholder;

      const pills = vs.querySelectorAll("#filterPills .pill");
      const pillTexts = [sc.filterAll, sc.filterBase, sc.filterAdv, sc.filter2d, sc.filter3d];
      pills.forEach((p, idx) => { if (pillTexts[idx]) p.textContent = pillTexts[idx]; });
      const viewBtns = vs.querySelectorAll(".view-btn");
      if (viewBtns[0]) viewBtns[0].textContent = sc.viewGallery;
      if (viewBtns[1]) viewBtns[1].textContent = sc.viewLedger;
    }

    // View 02 · Director Playbook
    const pb = pack.playbook;
    const vp = document.getElementById("viewPlaybook");
    if (vp && pb) {
      setText(vp.querySelector(".masthead-eyebrow"), pb.eyebrow);
      setHtml(vp.querySelector(".masthead h1"), pb.h1Html);
      setText(vp.querySelector(".masthead-cn"), pb.subtitle);
      const pStats = vp.querySelectorAll(".masthead-stats .stat-lbl");
      if (pStats[0]) pStats[0].textContent = pb.statDepts;
      if (pStats[1]) pStats[1].textContent = pb.statGates;
      if (pStats[2]) pStats[2].textContent = pb.statReady;
      vp.querySelectorAll("#pbTabs .pb-tab").forEach((b, i) => {
        if (pb.tabs[i]) b.textContent = pb.tabs[i];
      });
      setText("#pbOpenSkillBtn", pb.openSkillBtn);

      // s1
      const s1 = document.getElementById("playbook-s1");
      if (s1) {
        setHtml(s1.querySelector("h2"), pb.s1.h2Html);
        setText(s1.querySelector(".pb-dept"), pb.s1.dept);
        setHtml(s1.querySelector(".pb-callout"), pb.s1.calloutHtml);
        setText(s1.querySelector(".pb-beat-label"), pb.s1.beatLabel);
        s1.querySelectorAll(".pb-beat-seg").forEach((seg, i) => {
          if (!pb.s1.beats[i]) return;
          setText(seg.querySelector("b"), pb.s1.beats[i].b);
          setText(seg.querySelector("span"), pb.s1.beats[i].span);
        });
        s1.querySelectorAll(".pb-card").forEach((card, i) => {
          const item = pb.s1.cards[i];
          if (!item) return;
          const h3 = card.querySelector("h3");
          const stamp = h3 ? h3.querySelector(".pb-stamp") : null;
          if (h3 && stamp) h3.innerHTML = `${stamp.outerHTML}${item.title}`;
          setText(card.querySelector("p"), item.desc);
        });
      }

      // s2
      const s2 = document.getElementById("playbook-s2");
      if (s2) {
        setHtml(s2.querySelector("h2"), pb.s2.h2Html);
        setText(s2.querySelector(".pb-dept"), pb.s2.dept);
        s2.querySelectorAll(".pb-card").forEach((card, i) => {
          const item = pb.s2.cards[i];
          if (!item) return;
          const h3 = card.querySelector("h3");
          const stamp = h3 ? h3.querySelector(".pb-stamp") : null;
          if (h3 && stamp) h3.innerHTML = `${stamp.outerHTML}${item.title}`;
          card.querySelectorAll("li").forEach((li, j) => {
            if (item.itemsHtml[j]) li.innerHTML = item.itemsHtml[j];
          });
        });
      }

      // s3
      const s3 = document.getElementById("playbook-s3");
      if (s3) {
        setHtml(s3.querySelector("h2"), pb.s3.h2Html);
        setText(s3.querySelector(".pb-dept"), pb.s3.dept);
        s3.querySelectorAll("thead th").forEach((th, i) => { if (pb.s3.th[i]) th.textContent = pb.s3.th[i]; });
        s3.querySelectorAll("tbody tr").forEach((tr, i) => {
          const r = pb.s3.rows[i];
          if (!r) return;
          const tds = tr.querySelectorAll("td");
          const strong = tds[0] ? tds[0].querySelector("strong") : null;
          if (strong) strong.textContent = r.title;
          if (tds[1]) tds[1].textContent = r.action;
          if (tds[2]) tds[2].textContent = r.mood;
        });
        s3.querySelectorAll(".pb-card").forEach((card, i) => {
          const item = pb.s3.cards[i];
          if (!item) return;
          const h3 = card.querySelector("h3");
          const stamp = h3 ? h3.querySelector(".pb-stamp") : null;
          if (h3 && stamp) h3.innerHTML = `${stamp.outerHTML}${item.title}`;
          card.querySelectorAll("li").forEach((li, j) => {
            if (item.itemsHtml[j]) li.innerHTML = item.itemsHtml[j];
          });
        });
      }

      // s4
      const s4 = document.getElementById("playbook-s4");
      if (s4) {
        setHtml(s4.querySelector("h2"), pb.s4.h2Html);
        setText(s4.querySelector(".pb-dept"), pb.s4.dept);
        s4.querySelectorAll(".pb-card").forEach((card, i) => {
          const item = pb.s4.cards[i];
          if (!item) return;
          const h3 = card.querySelector("h3");
          const stamp = h3 ? h3.querySelector(".pb-stamp") : null;
          if (h3 && stamp) h3.innerHTML = `${stamp.outerHTML}${item.title}`;
          setHtml(card.querySelector("p"), item.descHtml);
        });
      }

      // s5
      const s5 = document.getElementById("playbook-s5");
      if (s5) {
        setHtml(s5.querySelector("h2"), pb.s5.h2Html);
        setText(s5.querySelector(".pb-dept"), pb.s5.dept);
        s5.querySelectorAll(".pb-track").forEach((tr, i) => {
          const item = pb.s5.tracks[i];
          if (!item) return;
          setText(tr.querySelector(".pb-track-name strong"), item.name);
          setText(tr.querySelector(".pb-track-desc"), item.desc);
          setHtml(tr.querySelector(".pb-track-rule"), item.ruleHtml);
        });
      }

      // s6
      const s6 = document.getElementById("playbook-s6");
      if (s6) {
        setHtml(s6.querySelector("h2"), pb.s6.h2Html);
        setText(s6.querySelector(".pb-dept"), pb.s6.dept);
        s6.querySelectorAll(".pb-card").forEach((card, i) => {
          const item = pb.s6.cards[i];
          if (!item) return;
          const h3 = card.querySelector("h3");
          const stamp = h3 ? h3.querySelector(".pb-stamp") : null;
          if (h3 && stamp) h3.innerHTML = `${stamp.outerHTML}${item.title}`;
          setHtml(card.querySelector("p"), item.descHtml);
        });
      }

      // s7
      const s7 = document.getElementById("playbook-s7");
      if (s7) {
        setHtml(s7.querySelector("h2"), pb.s7.h2Html);
        setText(s7.querySelector(".pb-dept"), pb.s7.dept);
        s7.querySelectorAll("thead th").forEach((th, i) => { if (pb.s7.th[i]) th.textContent = pb.s7.th[i]; });
        s7.querySelectorAll("tbody tr").forEach((tr, i) => {
          const r = pb.s7.rows[i];
          if (!r) return;
          const tds = tr.querySelectorAll("td");
          if (tds[0]) setText(tds[0].querySelector(".pb-stamp"), r.tier);
          if (tds[1]) setText(tds[1].querySelector("strong"), r.share);
          if (tds[2]) tds[2].textContent = r.shots;
          if (tds[3]) tds[3].innerHTML = r.routeHtml;
        });
        s7.querySelectorAll(".pb-gate").forEach((g, i) => {
          const item = pb.s7.gates[i];
          if (!item) return;
          setText(g.querySelector("strong"), item.title);
          setHtml(g.querySelector("p"), item.descHtml);
        });
      }

      // s8
      const s8 = document.getElementById("playbook-s8");
      if (s8) {
        setHtml(s8.querySelector("h2"), pb.s8.h2Html);
        setText("#pbResetChecksBtn", pb.s8.resetBtn);
      }
    }

    // View 03 · Cinema Pipeline
    const pl = pack.pipeline;
    const vpl = document.getElementById("viewPipeline");
    if (vpl && pl) {
      setText(vpl.querySelector(".masthead-eyebrow"), pl.eyebrow);
      setHtml(vpl.querySelector(".masthead h1"), pl.h1Html);
      setHtml(vpl.querySelector(".masthead-cn"), pl.subtitleHtml);
      setText("#pipeOpenSkillBtn", pl.openSkillBtn);
      setText(vpl.querySelector("[data-jump-reel='06']"), pl.inspectStyle06Btn);

      const vBarSpans = vpl.querySelectorAll(".pipe-video-bar span");
      if (vBarSpans[0]) vBarSpans[0].textContent = pl.videoBarLeft;
      if (vBarSpans[1]) vBarSpans[1].textContent = pl.videoBarRight;

      const dossier = vpl.querySelector(".pipe-dossier");
      if (dossier) {
        const divs = dossier.children;
        if (divs[0]) divs[0].textContent = pl.caseEyebrow;
        const subSpan = divs[1] ? divs[1].querySelector("span") : null;
        if (subSpan) subSpan.textContent = pl.caseSubTitle;
        setText(dossier.querySelector("p"), pl.caseSynopsis);
        dossier.querySelectorAll(".pipe-spec-item").forEach((item, i) => {
          if (!pl.specs[i]) return;
          setText(item.querySelector(".pipe-spec-k"), pl.specs[i].k);
          setText(item.querySelector(".pipe-spec-v"), pl.specs[i].v);
        });
        const lastDiv = divs[divs.length - 1];
        if (lastDiv) lastDiv.innerHTML = pl.whyZeroDriftHtml;
      }

      const secHeads = vpl.querySelectorAll(".pipe-section-head");
      if (secHeads[0]) {
        setHtml(secHeads[0].querySelector("h2"), pl.phasesH2Html);
        setText(secHeads[0].querySelector("span"), pl.phasesSpan);
      }
      vpl.querySelectorAll(".pipe-phase-card").forEach((card, i) => {
        const ph = pl.phases[i];
        if (!ph) return;
        setText(card.querySelector(".pipe-phase-num"), ph.num);
        setText(card.querySelector(".pipe-phase-title"), ph.title);
        setHtml(card.querySelector(".pipe-phase-desc"), ph.descHtml);
      });

      if (secHeads[1]) {
        setText(secHeads[1].querySelector("h2"), pl.scoresH2);
        setText(secHeads[1].querySelector("span"), pl.scoresSpan);
      }
      vpl.querySelectorAll(".pipe-score-card").forEach((card, i) => {
        const scItem = pl.scores[i];
        if (!scItem) return;
        setText(card.querySelector(".pipe-phase-num"), scItem.num);
        setText(card.querySelector(".pipe-phase-title"), scItem.title);
        setText(card.querySelector(".pipe-phase-desc"), scItem.desc);
      });

      if (secHeads[2]) {
        setText(secHeads[2].querySelector("h2"), pl.platesH2);
        setText(secHeads[2].querySelector("span"), pl.platesSpan);
      }
      vpl.querySelectorAll(".pipe-thumb-card").forEach((card, i) => {
        const th = pl.thumbs[i];
        if (!th) return;
        setText(card.querySelector(".pipe-thumb-cap"), th.cap);
        card.dataset.pipeCap = th.modalCap;
      });
      const qcWide = vpl.querySelector(".pipe-qc-wide");
      if (qcWide) {
        qcWide.dataset.pipeCap = pl.qcModalCap;
        const spans = qcWide.querySelectorAll(".pipe-thumb-cap span");
        if (spans[0]) spans[0].textContent = pl.qcCaption;
        if (spans[1]) spans[1].textContent = pl.clickToEnlarge;
      }
    }

    // Modals static buttons
    setText("#modalPrevBtn", pack.modals.prev);
    setText("#modalNextBtn", pack.modals.next);
    setText("#modalCloseBtn", pack.modals.close);

    // Colophon Footer
    const ft = pack.footer;
    const colophon = document.querySelector("footer.colophon");
    if (colophon && ft) {
      const cols = colophon.children;
      if (cols[0]) {
        setText(cols[0].querySelector("h4"), ft.aboutH4);
        setHtml(cols[0].querySelector("p"), ft.aboutHtml);
      }
      if (cols[1]) {
        setText(cols[1].querySelector("h4"), ft.linksH4);
        cols[1].querySelectorAll("li a").forEach((a, i) => {
          if (ft.links[i]) a.textContent = ft.links[i];
        });
      }
      if (cols[2]) {
        setText(cols[2].querySelector("h4"), ft.shortcutsH4);
        cols[2].querySelectorAll("li").forEach((li, i) => {
          if (!ft.shortcuts[i]) return;
          const kbds = Array.from(li.querySelectorAll(".kbd")).map(k => k.outerHTML).join("");
          li.innerHTML = `${kbds} ${ft.shortcuts[i]}`;
        });
      }
    }
  }

  async function setLanguage(pref, { persist = true, silent = false } = {}) {
    const cleanPref = pref === "auto" ? "auto" : (matchBcp47(pref) || "en");
    const targetCode = cleanPref === "auto" ? detectSystemLocale() : cleanPref;

    // Always ensure English baseline is available as safety fallback
    if (!loadedPacks.en) {
      try { await loadLocalePack("en"); } catch {}
    }
    try {
      await loadLocalePack(targetCode);
    } catch {
      // Fall back cleanly to English if an unexpected fetch error occurs
    }

    currentPref = cleanPref;
    activeCode = loadedPacks[targetCode] ? targetCode : "en";
    if (persist) {
      try { localStorage.setItem(STORE_KEY, currentPref); } catch {}
    }

    const pack = loadedPacks[activeCode] || loadedPacks.en;
    applyStaticDOM(pack);
    listeners.forEach(fn => { try { fn(activeCode, currentPref, pack, silent); } catch (e) { console.error(e); } });
    return activeCode;
  }

  function getStyleMeta(idx) {
    const pack = loadedPacks[activeCode];
    const enPack = loadedPacks.en;
    return (pack && pack.styles && pack.styles[idx]) || (enPack && enPack.styles && enPack.styles[idx]) || null;
  }

  window.LDR_I18N = {
    SUPPORTED_LOCALES,
    LOCALE_MAP,
    detectSystemLocale,
    getInitialPref,
    getPref: () => currentPref,
    getActiveCode: () => activeCode,
    getPack: () => loadedPacks[activeCode] || loadedPacks.en,
    getStyleMeta,
    t,
    setLanguage,
    onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }
  };
})();
