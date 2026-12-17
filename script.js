/**
 * Cyber Safety and Digital Fraud Awareness App
 * Vanilla JavaScript Application Logic + PWA Registration + LocalStorage State
 * Target Community: Banashankari, Bengaluru
 */

(function () {
  "use strict";

  const DATA = window.CYBER_DATA;
  const STORAGE_KEYS = {
    LANG: "cyberSafety_lang",
    TEXT_SIZE: "cyberSafety_textSize",
    CONTRAST: "cyberSafety_contrast",
    QUIZ_LATEST: "cyberSafety_quizLatest",
    GUIDELINES_DONE: "cyberSafety_guidelinesDone",
    EVIDENCE_DONE: "cyberSafety_evidenceDone",
    FEEDBACK: "cyberSafety_feedback"
  };

  const VALID_SECTIONS = ["home", "frauds", "guidelines", "checker", "report", "quiz", "feedback"];

  const state = {
    lang: "en",
    textSize: "normal",
    highContrast: false,
    currentSection: "home",
    tipIndex: 0,
    fraudFilter: "all",
    fraudSearch: "",
    activeFraudId: null,
    lastCheckedUrl: null,
    quiz: {
      index: 0,
      score: 0,
      answered: false,
      selectedIndex: null,
      finished: false,
      wrongItems: []
    },
    deferredInstallPrompt: null
  };

  /* ==================== SAFE LOCALSTORAGE HELPERS ==================== */
  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function removeStorage(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (err) {
      /* Ignore storage restrictions */
    }
  }

  function t(key, vars) {
    const dict = DATA.UI[state.lang] || DATA.UI.en;
    let str = dict[key] !== undefined ? dict[key] : (DATA.UI.en[key] || key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace("{" + k + "}", String(vars[k]));
      });
    }
    return str;
  }

  /* ==================== INITIALIZATION ==================== */
  function init() {
    loadPreferences();
    bindGlobalEvents();
    applyAccessibilityAndLanguage();
    renderQuickTip();
    renderHomeSavedScore();
    renderFraudGrid();
    renderGuidelines();
    renderReportModule();
    renderQuizState();
    renderFeedbackHistory();
    updateNetworkStatus();
    registerServiceWorker();

    // Respect initial URL hash if valid
    const initialHash = window.location.hash.replace("#", "").trim().toLowerCase();
    if (VALID_SECTIONS.includes(initialHash)) {
      navigateTo(initialHash, false);
    } else {
      navigateTo("home", false);
    }
  }

  function loadPreferences() {
    const savedLang = readStorage(STORAGE_KEYS.LANG, "en");
    if (savedLang === "en" || savedLang === "kn") {
      state.lang = savedLang;
    }

    const savedSize = readStorage(STORAGE_KEYS.TEXT_SIZE, "normal");
    if (["normal", "large", "xlarge"].includes(savedSize)) {
      state.textSize = savedSize;
    }

    const savedContrast = readStorage(STORAGE_KEYS.CONTRAST, false);
    state.highContrast = Boolean(savedContrast);
  }

  /* ==================== ACCESSIBILITY & LANGUAGE ==================== */
  function applyAccessibilityAndLanguage() {
    // HTML lang attribute
    document.documentElement.lang = state.lang;
    document.title = t("pageTitle");

    // Text size class on <html>
    document.documentElement.classList.remove("text-size-normal", "text-size-large", "text-size-xlarge");
    document.documentElement.classList.add("text-size-" + state.textSize);

    // High contrast class on <html>
    document.documentElement.classList.toggle("high-contrast", state.highContrast);

    // Update control buttons pressed state
    document.querySelectorAll(".text-size-btn").forEach(function (btn) {
      const active = btn.dataset.size === state.textSize;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const contrastBtn = document.getElementById("contrast-toggle-btn");
    if (contrastBtn) {
      contrastBtn.classList.toggle("active", state.highContrast);
      contrastBtn.setAttribute("aria-pressed", state.highContrast ? "true" : "false");
    }

    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      const active = btn.dataset.lang === state.lang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    // Translate static HTML nodes
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.dataset.i18n;
      el.textContent = t(key);
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      const key = el.dataset.i18nAria;
      el.setAttribute("aria-label", t(key));
    });

    // Translate input placeholders
    const searchInput = document.getElementById("fraud-search-input");
    if (searchInput) searchInput.placeholder = t("fraudSearchPlaceholder");

    const urlInput = document.getElementById("url-input");
    if (urlInput) urlInput.placeholder = t("urlInputPlaceholder");

    const fbSuggestions = document.getElementById("fb-suggestions");
    if (fbSuggestions) fbSuggestions.placeholder = t("fbSuggestPlaceholder");

    updateNetworkStatus();
  }

  function setLanguage(lang) {
    if (lang !== "en" && lang !== "kn") return;
    state.lang = lang;
    writeStorage(STORAGE_KEYS.LANG, lang);
    applyAccessibilityAndLanguage();

    // Re-render dynamic modules so zero content remains half-translated
    renderQuickTip();
    renderHomeSavedScore();
    renderFraudGrid();
    if (state.activeFraudId) {
      openFraudDetail(state.activeFraudId, false);
    }
    renderGuidelines();
    renderReportModule();
    renderQuizState();
    renderFeedbackHistory();

    if (state.lastCheckedUrl !== null) {
      analyzeAndRenderUrl(state.lastCheckedUrl);
    }
  }

  function setTextSize(size) {
    if (!["normal", "large", "xlarge"].includes(size)) return;
    state.textSize = size;
    writeStorage(STORAGE_KEYS.TEXT_SIZE, size);
    applyAccessibilityAndLanguage();
  }

  function toggleHighContrast() {
    state.highContrast = !state.highContrast;
    writeStorage(STORAGE_KEYS.CONTRAST, state.highContrast);
    applyAccessibilityAndLanguage();
  }

  /* ==================== NAVIGATION ==================== */
  function navigateTo(sectionName, updateHash) {
    if (!VALID_SECTIONS.includes(sectionName)) sectionName = "home";
    state.currentSection = sectionName;

    document.querySelectorAll(".app-section").forEach(function (sec) {
      const isMatch = sec.id === "section-" + sectionName;
      sec.hidden = !isMatch;
      sec.classList.toggle("active", isMatch);
    });

    document.querySelectorAll(".nav-link, .mobile-nav-link").forEach(function (btn) {
      const isMatch = btn.dataset.nav === sectionName;
      btn.classList.toggle("active", isMatch);
      if (isMatch) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    closeMobileMenu();

    if (updateHash !== false && window.location.hash !== "#" + sectionName) {
      try {
        history.pushState({ section: sectionName }, "", "#" + sectionName);
      } catch (err) {
        window.location.hash = sectionName;
      }
    }

    // Reset scroll cleanly to top of page
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function toggleMobileMenu() {
    const drawer = document.getElementById("mobile-nav-drawer");
    const btn = document.getElementById("mobile-menu-btn");
    if (!drawer || !btn) return;
    const willOpen = drawer.hidden;
    drawer.hidden = !willOpen;
    btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
  }

  function closeMobileMenu() {
    const drawer = document.getElementById("mobile-nav-drawer");
    const btn = document.getElementById("mobile-menu-btn");
    if (drawer) drawer.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  /* ==================== MODULE 1: HOME DASHBOARD ==================== */
  function renderQuickTip() {
    const tips = DATA.QUICK_TIPS;
    const tipObj = tips[state.tipIndex] || tips[0];
    const tipText = document.getElementById("quick-tip-text");
    const tipCounter = document.getElementById("quick-tip-counter");
    if (tipText) tipText.textContent = tipObj[state.lang];
    if (tipCounter) tipCounter.textContent = (state.tipIndex + 1) + " / " + tips.length;
  }

  function renderHomeSavedScore() {
    const saved = readStorage(STORAGE_KEYS.QUIZ_LATEST, null);
    const homeBanner = document.getElementById("home-saved-score-banner");
    const homeScoreText = document.getElementById("home-saved-score-text");
    if (!homeBanner || !homeScoreText) return;

    if (saved && typeof saved.score === "number") {
      homeBanner.hidden = false;
      homeScoreText.textContent = saved.score + " / " + saved.total + " (" + saved.percent + "%)";
    } else {
      homeBanner.hidden = true;
    }
  }

  /* ==================== MODULE 2: TYPES OF CYBER FRAUD ==================== */
  function getFilteredFrauds() {
    const query = state.fraudSearch.trim().toLowerCase();
    return DATA.FRAUD_TYPES.filter(function (item) {
      if (state.fraudFilter !== "all" && item.category !== state.fraudFilter) {
        return false;
      }
      if (!query) return true;

      // Search across current language content + English content + universal keywords
      const loc = item[state.lang];
      const enLoc = item.en;
      const haystack = [
        item.keywords,
        loc.title,
        loc.summary,
        loc.whatIs,
        loc.example,
        loc.warningSigns.join(" "),
        enLoc.title,
        enLoc.summary
      ].join(" ").toLowerCase();

      return haystack.indexOf(query) !== -1;
    });
  }

  function renderFraudGrid() {
    const grid = document.getElementById("fraud-grid");
    const emptyState = document.getElementById("fraud-empty-state");
    const countEl = document.getElementById("fraud-result-count");
    const clearBtn = document.getElementById("fraud-search-clear");
    if (!grid) return;

    if (clearBtn) {
      clearBtn.hidden = state.fraudSearch.trim().length === 0;
    }

    const filtered = getFilteredFrauds();
    if (countEl) {
      countEl.textContent = t("fraudCountTemplate", {
        count: filtered.length,
        total: DATA.FRAUD_TYPES.length
      });
    }

    grid.innerHTML = "";
    if (filtered.length === 0) {
      grid.hidden = true;
      if (emptyState) emptyState.hidden = false;
      return;
    }

    if (emptyState) emptyState.hidden = true;
    // Keep grid hidden if detail view is open
    grid.hidden = Boolean(state.activeFraudId);

    filtered.forEach(function (fraud) {
      const loc = fraud[state.lang];
      const card = document.createElement("article");
      card.className = "fraud-card";

      const top = document.createElement("div");
      top.className = "fraud-card-top";

      const iconWrap = document.createElement("div");
      iconWrap.className = "module-icon icon-blue";
      iconWrap.setAttribute("aria-hidden", "true");
      iconWrap.innerHTML = fraud.icon;

      const badge = document.createElement("span");
      badge.className = "category-badge";
      badge.textContent = loc.categoryLabel;

      top.appendChild(iconWrap);
      top.appendChild(badge);

      const title = document.createElement("h2");
      title.textContent = loc.title;

      const summary = document.createElement("p");
      summary.textContent = loc.summary;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline-primary module-btn";
      btn.textContent = t("readGuideBtn");
      btn.addEventListener("click", function () {
        openFraudDetail(fraud.id, true);
      });

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(summary);
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  function openFraudDetail(fraudId, scrollIntoView) {
    const idx = DATA.FRAUD_TYPES.findIndex(function (f) { return f.id === fraudId; });
    if (idx === -1) return;

    state.activeFraudId = fraudId;
    const fraud = DATA.FRAUD_TYPES[idx];
    const loc = fraud[state.lang];

    const grid = document.getElementById("fraud-grid");
    const toolbar = document.getElementById("fraud-toolbar");
    const emptyState = document.getElementById("fraud-empty-state");
    const detailView = document.getElementById("fraud-detail-view");

    if (grid) grid.hidden = true;
    if (toolbar) toolbar.hidden = true;
    if (emptyState) emptyState.hidden = true;
    if (detailView) detailView.hidden = false;

    document.getElementById("detail-category-badge").textContent = loc.categoryLabel;
    document.getElementById("detail-icon-wrap").innerHTML = fraud.icon;
    document.getElementById("detail-title").textContent = loc.title;
    document.getElementById("detail-summary").textContent = loc.summary;
    document.getElementById("detail-what").textContent = loc.whatIs;
    document.getElementById("detail-how").textContent = loc.howItHappens;
    document.getElementById("detail-example").textContent = loc.example;

    populateList("detail-signs", loc.warningSigns);
    populateList("detail-prevent", loc.prevent);
    populateList("detail-action", loc.whatToDo);

    const prevBtn = document.getElementById("fraud-prev-btn");
    const nextBtn = document.getElementById("fraud-next-btn");
    const prevFraud = DATA.FRAUD_TYPES[(idx - 1 + DATA.FRAUD_TYPES.length) % DATA.FRAUD_TYPES.length];
    const nextFraud = DATA.FRAUD_TYPES[(idx + 1) % DATA.FRAUD_TYPES.length];

    prevBtn.onclick = function () { openFraudDetail(prevFraud.id, true); };
    nextBtn.onclick = function () { openFraudDetail(nextFraud.id, true); };

    if (scrollIntoView) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function closeFraudDetail() {
    state.activeFraudId = null;
    const grid = document.getElementById("fraud-grid");
    const toolbar = document.getElementById("fraud-toolbar");
    const detailView = document.getElementById("fraud-detail-view");
    if (detailView) detailView.hidden = true;
    if (toolbar) toolbar.hidden = false;
    if (grid) grid.hidden = false;
    renderFraudGrid();
  }

  function populateList(elementId, items) {
    const ul = document.getElementById(elementId);
    if (!ul) return;
    ul.innerHTML = "";
    items.forEach(function (text) {
      const li = document.createElement("li");
      li.textContent = text;
      ul.appendChild(li);
    });
  }

  /* ==================== MODULE 3: CYBER SAFETY GUIDELINES ==================== */
  function renderGuidelines() {
    const grid = document.getElementById("guidelines-grid");
    if (!grid) return;

    const reviewedIds = readStorage(STORAGE_KEYS.GUIDELINES_DONE, []);
    const validReviewed = Array.isArray(reviewedIds) ? reviewedIds : [];

    grid.innerHTML = "";
    DATA.GUIDELINES.forEach(function (item, index) {
      const loc = item[state.lang];
      const isDone = validReviewed.includes(item.id);

      const card = document.createElement("article");
      card.className = "guideline-card" + (isDone ? " reviewed" : "");

      const head = document.createElement("div");
      head.className = "guideline-head";

      const titleWrap = document.createElement("div");
      titleWrap.className = "guideline-title-wrap";

      const num = document.createElement("span");
      num.className = "guideline-num";
      num.textContent = String(index + 1);

      const title = document.createElement("h2");
      title.textContent = loc.title;

      titleWrap.appendChild(num);
      titleWrap.appendChild(title);
      head.appendChild(titleWrap);

      const ul = document.createElement("ul");
      ul.className = "styled-list";
      loc.points.forEach(function (pt) {
        const li = document.createElement("li");
        li.textContent = pt;
        ul.appendChild(li);
      });

      const exampleBox = document.createElement("div");
      exampleBox.className = "guideline-example";
      const exStrong = document.createElement("strong");
      exStrong.textContent = t("exampleLabel") + " ";
      const exSpan = document.createElement("span");
      exSpan.textContent = loc.example;
      exampleBox.appendChild(exStrong);
      exampleBox.appendChild(exSpan);

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn btn-sm guideline-toggle-btn " + (isDone ? "btn-primary" : "btn-outline-primary");
      toggleBtn.setAttribute("aria-pressed", isDone ? "true" : "false");
      toggleBtn.textContent = isDone ? t("reviewedBadgeBtn") : t("markReviewedBtn");
      toggleBtn.addEventListener("click", function () {
        toggleGuidelineReviewed(item.id);
      });

      card.appendChild(head);
      card.appendChild(ul);
      card.appendChild(exampleBox);
      card.appendChild(toggleBtn);
      grid.appendChild(card);
    });

    updateGuidelinesProgress(validReviewed.length, DATA.GUIDELINES.length);
  }

  function toggleGuidelineReviewed(id) {
    let list = readStorage(STORAGE_KEYS.GUIDELINES_DONE, []);
    if (!Array.isArray(list)) list = [];
    if (list.includes(id)) {
      list = list.filter(function (x) { return x !== id; });
    } else {
      list.push(id);
    }
    writeStorage(STORAGE_KEYS.GUIDELINES_DONE, list);
    renderGuidelines();
  }

  function updateGuidelinesProgress(doneCount, total) {
    const textEl = document.getElementById("guidelines-progress-text");
    const fillEl = document.getElementById("guidelines-progress-fill");
    const barEl = document.getElementById("guidelines-progressbar");
    if (textEl) {
      textEl.textContent = t("guidelinesProgressTemplate", { done: doneCount, total: total });
    }
    const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
    if (fillEl) fillEl.style.width = pct + "%";
    if (barEl) barEl.setAttribute("aria-valuenow", String(doneCount));
  }

  /* ==================== MODULE 4: SUSPICIOUS LINK AWARENESS CHECKER ==================== */
  const SUSPICIOUS_TLDS = [
    "xyz", "top", "tk", "ml", "ga", "cf", "gq", "click", "buzz",
    "loan", "icu", "work", "vip", "club", "support", "cam", "cfd"
  ];

  const URL_SHORTENERS = [
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "rb.gy",
    "shorturl.at", "cutt.ly", "is.gd", "ow.ly", "tiny.cc", "rebrand.ly"
  ];

  const IMPERSONATED_BRANDS = [
    { brand: "sbi", official: ["sbi.co.in", "onlinesbi.sbi", "sbi.bank"] },
    { brand: "hdfc", official: ["hdfcbank.com"] },
    { brand: "icici", official: ["icicibank.com"] },
    { brand: "axis", official: ["axisbank.com"] },
    { brand: "canara", official: ["canarabank.com"] },
    { brand: "paytm", official: ["paytm.com"] },
    { brand: "phonepe", official: ["phonepe.com"] },
    { brand: "npci", official: ["npci.org.in"] },
    { brand: "bescom", official: ["bescom.karnataka.gov.in", "bescom.co.in"] },
    { brand: "uidai", official: ["uidai.gov.in"] },
    { brand: "aadhaar", official: ["uidai.gov.in"] },
    { brand: "irctc", official: ["irctc.co.in"] },
    { brand: "cybercrime", official: ["cybercrime.gov.in"] },
    { brand: "amazon", official: ["amazon.in", "amazon.com"] },
    { brand: "flipkart", official: ["flipkart.com"] }
  ];

  const SCAM_KEYWORDS = [
    "kyc", "verify", "urgent", "suspend", "blocked", "refund", "reward",
    "prize", "lottery", "otp", "pin", "bonus", "claim", "challan", "disconnect", "update-bank"
  ];

  function getCheckerMessages() {
    if (state.lang === "kn") {
      return {
        missingScheme: "ಲಿಂಕ್‌ನಲ್ಲಿ http:// ಅಥವಾ https:// ಪ್ರೋಟೋಕಾಲ್ ಇಲ್ಲ; ಇದು ಅಪೂರ್ಣ ಅಥವಾ ಅನುಮಾನಾಸ್ಪದ ವಿಳಾಸವಾಗಿರಬಹುದು.",
        insecureHttp: "ಅಸುರಕ್ಷಿತ HTTP ಸಂಪರ್ಕ: ಈ ಲಿಂಕ್ 'https://' ಬದಲು 'http://' ಬಳಸುತ್ತದೆ. ಮಾಹಿತಿ ಎನ್‌ಕ್ರಿಪ್ಟ್ ಆಗಿರುವುದಿಲ್ಲ.",
        ipAddress: "ಡೊಮೇನ್ ಹೆಸರಿನ ಬದಲು IP ವಿಳಾಸ: ನೈಜ ಬ್ಯಾಂಕ್ ಅಥವಾ ಸರ್ಕಾರಿ ಸೈಟ್‌ಗಳು ಸಂಖ್ಯೆಯ IP ವಿಳಾಸ ಬಳಸುವುದಿಲ್ಲ.",
        atSymbol: "URL ನಲ್ಲಿ '@' ಚಿಹ್ನೆ ಇದೆ: ಇದು ನಿಜವಾದ ವೆಬ್ ವಿಳಾಸವನ್ನು ಮರೆಮಾಚಲು ವಂಚಕರು ಬಳಸುವ ತಂತ್ರವಾಗಿದೆ.",
        punycode: "ವಿಚಿತ್ರ / Punycode (xn--) ಅಥವಾ ಅನ್ಯ ಭಾಷೆಯ ಅಕ್ಷರಗಳಿವೆ: ನೈಜ ಡೊಮೇನ್‌ನಂತೆ ಕಾಣಿಸಲು ನಕಲಿ ಅಕ್ಷರ ಬಳಸಿರಬಹುದು.",
        shortener: "ಶಾರ್ಟ್ URL ಸೇವೆ ({host}): ಈ ಲಿಂಕ್ ನಿಜವಾಗಿ ಯಾವ ವೆಬ್‌ಸೈಟ್‌ಗೆ ಕರೆದೊಯ್ಯುತ್ತದೆ ಎಂಬುದನ್ನು ಮರೆಮಾಚುತ್ತದೆ.",
        suspiciousTld: "ಅಪಾಯಕಾರಿ ಅಥವಾ ತಾತ್ಕಾಲಿಕ ಡೊಮೇನ್ ವಿಸ್ತರಣೆ (.{tld}): ನಕಲಿ ಫಿಶಿಂಗ್ ಸೈಟ್‌ಗಳಲ್ಲಿ ಇವು ಹೆಚ್ಚಾಗಿ ಕಂಡುಬರುತ್ತವೆ.",
        manySubdomains: "ಹೆಚ್ಚುವರಿ ಅಥವಾ ಗೊಂದಲ ಹುಟ್ಟಿಸುವ ಸಬ್-ಡೊಮೇನ್‌ಗಳು: ನೈಜ ಕಂಪನಿಯ ಹೆಸರನ್ನು ಆರಂಭದಲ್ಲಿ ಹಾಕಿ ಜನರನ್ನು ಮೋಸಗೊಳಿಸಬಹುದು.",
        brandMismatch: "'{brand}' ಹೆಸರನ್ನು ಬಳಸಲಾಗಿದೆ ಆದರೆ ಡೊಮೇನ್ ({host}) ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ಅಲ್ಲ.",
        manyHyphens: "ಡೊಮೇನ್ ಹೆಸರಿನಲ್ಲಿ ಹಲವು ಹೈಫನ್‌ಗಳು (-) ಇವೆ: ಅನುಕರಣೆ ಮಾಡುವ ನಕಲಿ ಸೈಟ್‌ಗಳಲ್ಲಿ ಇದು ಸಾಮಾನ್ಯ.",
        scamKeywords: "ವೆಬ್ ವಿಳಾಸದಲ್ಲಿ ತುರ್ತು/ವಂಚನೆ ಸಂಬಂಧಿತ ಪದಗಳು ({words}) ಕಂಡುಬಂದಿವೆ.",
        apkWarning: "ಡೌನ್‌ಲೋಡ್ ಫೈಲ್ (.apk / .exe): ಅಪರಿಚಿತ ಲಿಂಕ್‌ನಿಂದ ಆ್ಯಪ್ ಫೈಲ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡುವುದು ಅಪಾಯಕಾರಿ.",
        longUrl: "ಅತಿ ಉದ್ದವಾದ URL ({len} ಅಕ್ಷರಗಳು): ಉದ್ದವಾದ ಲಿಂಕ್‌ಗಳು ಬಳಕೆದಾರರಿಗೆ ನಿಜವಾದ ಡೊಮೇನ್ ನೋಡದಂತೆ ಗೊಂದಲ ಉಂಟುಮಾಡುತ್ತವೆ.",
        cleanHttps: "ಸಂಪರ್ಕವು HTTPS ಬಳಸುತ್ತದೆ (ಗಮನಿಸಿ: HTTPS ಎಂದರೆ ಸೈಟ್ ನೈಜವಾದದ್ದು ಎಂದು ಖಾತರಿಯಲ್ಲ).",
        cleanDomain: "ಪ್ರಾಥಮಿಕ ಡೊಮೇನ್ ರಚನೆಯಲ್ಲಿ IP ವಿಳಾಸ, '@' ಚಿಹ್ನೆ ಅಥವಾ ಶಾರ್ಟ್ ಲಿಂಕ್ ಪತ್ತೆಯಾಗಿಲ್ಲ.",
        cleanVerifyAdvice: "ಯಾವುದೇ OTP, PIN ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ನೀಡುವ ಮೊದಲು ಅಧಿಕೃತ ಆ್ಯಪ್ ಅಥವಾ ವೆಬ್‌ಸೈಟ್‌ನಿಂದಲೇ ಪರಿಶೀಲಿಸಿ."
      };
    }

    return {
      missingScheme: "The link did not include http:// or https://. Incomplete links should be treated carefully.",
      insecureHttp: "Insecure HTTP connection: This link uses 'http://' instead of 'https://', meaning data is sent unencrypted.",
      ipAddress: "IP address used instead of a domain name: Legitimate banks and government portals do not ask users to log in via raw numeric IP addresses.",
      atSymbol: "Contains '@' symbol inside the web address: Attackers use '@' to hide the real destination website that comes after it.",
      punycode: "Unusual / Punycode (xn--) or non-ASCII characters detected: These can imitate familiar letters to spoof a real website.",
      shortener: "Shortened URL service ({host}): Short links hide the true destination website until clicked.",
      suspiciousTld: "High-risk or commonly abused top-level domain (.{tld}): Frequently seen in temporary phishing websites.",
      manySubdomains: "Multiple or misleading subdomains: Scammers often put a trusted brand name on the left while owning a different main domain on the right.",
      brandMismatch: "Mentions '{brand}', yet the main domain ({host}) does not match that organization's official domain.",
      manyHyphens: "Multiple hyphens (-) in the domain name: Very common in lookalike scam domains.",
      scamKeywords: "Contains high-pressure or phishing words in the URL ({words}).",
      apkWarning: "Links directly to an executable/installer file (.apk / .exe): Never install apps downloaded from unknown links.",
      longUrl: "Unusually long URL ({len} characters): Extra parameters can distract users from noticing the real domain.",
      cleanHttps: "Uses HTTPS encryption (Remember: HTTPS alone does NOT guarantee a website is trustworthy or safe).",
      cleanDomain: "No raw IP address, '@' trick, known shortener, or Punycode spoofing was detected in the URL structure.",
      cleanVerifyAdvice: "Still verify who sent the link and never enter OTP, UPI PIN, or passwords unless you opened the official site directly."
    };
  }

  function formatMsg(template, vars) {
    let out = template;
    Object.keys(vars).forEach(function (k) {
      out = out.replace("{" + k + "}", String(vars[k]));
    });
    return out;
  }

  function isHostMatch(hostname, officialList) {
    return officialList.some(function (off) {
      return hostname === off || hostname.endsWith("." + off);
    });
  }

  function analyzeAndRenderUrl(rawInput) {
    state.lastCheckedUrl = rawInput;
    const panel = document.getElementById("url-result-panel");
    const banner = document.getElementById("url-verdict-banner");
    const iconEl = document.getElementById("url-verdict-icon");
    const titleEl = document.getElementById("url-verdict-title");
    const subEl = document.getElementById("url-verdict-subtitle");
    const breakdownEl = document.getElementById("url-breakdown");
    const findingsList = document.getElementById("url-findings-list");

    if (!panel || !banner) return;
    panel.hidden = false;
    findingsList.innerHTML = "";
    banner.className = "url-verdict-banner";

    const trimmed = rawInput.trim();
    if (!trimmed) {
      banner.classList.add("verdict-invalid");
      iconEl.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
      titleEl.textContent = t("urlVerdictEmptyTitle");
      subEl.textContent = t("urlVerdictEmptySub");
      breakdownEl.hidden = true;
      return;
    }

    // Reject spaces, dangerous scripts, or completely invalid formats
    const lower = trimmed.toLowerCase();
    const hasWhitespace = /\s/.test(trimmed);
    const hasUnsupportedScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) &&
      !lower.startsWith("http://") && !lower.startsWith("https://");

    let normalized = trimmed;
    let missingSchemeFlag = false;
    if (!lower.startsWith("http://") && !lower.startsWith("https://") && !hasUnsupportedScheme) {
      normalized = "http://" + trimmed;
      missingSchemeFlag = true;
    }

    let parsed = null;
    if (!hasWhitespace && !hasUnsupportedScheme) {
      try {
        parsed = new URL(normalized);
      } catch (e) {
        parsed = null;
      }
    }

    const validHostname = parsed && parsed.hostname &&
      (parsed.hostname.includes(".") || /^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) &&
      !/^\.|\.$|\.\./.test(parsed.hostname);

    if (!parsed || !validHostname) {
      banner.classList.add("verdict-invalid");
      iconEl.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
      titleEl.textContent = t("urlVerdictInvalidTitle");
      subEl.textContent = t("urlVerdictInvalidSub");
      breakdownEl.hidden = true;
      return;
    }

    // Populate URL anatomy breakdown safely via textContent
    breakdownEl.hidden = false;
    document.getElementById("bd-protocol").textContent = missingSchemeFlag ? "(missing) " + parsed.protocol : parsed.protocol;
    document.getElementById("bd-host").textContent = parsed.hostname;
    document.getElementById("bd-path").textContent = (parsed.pathname + parsed.search) || "/";

    const msgs = getCheckerMessages();
    const warnings = [];
    const host = parsed.hostname.toLowerCase();
    const fullLower = parsed.href.toLowerCase();

    if (missingSchemeFlag) {
      warnings.push(msgs.missingScheme);
    } else if (parsed.protocol === "http:") {
      warnings.push(msgs.insecureHttp);
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[")) {
      warnings.push(msgs.ipAddress);
    }

    if (parsed.username || parsed.password || trimmed.includes("@")) {
      warnings.push(msgs.atSymbol);
    }

    if (host.includes("xn--") || /[^\x00-\x7F]/.test(host)) {
      warnings.push(msgs.punycode);
    }

    if (URL_SHORTENERS.some(function (s) { return host === s || host.endsWith("." + s); })) {
      warnings.push(formatMsg(msgs.shortener, { host: host }));
    }

    const hostParts = host.split(".");
    const tld = hostParts[hostParts.length - 1];
    if (SUSPICIOUS_TLDS.includes(tld)) {
      warnings.push(formatMsg(msgs.suspiciousTld, { tld: tld }));
    }

    if (hostParts.length >= 4 && !host.endsWith(".gov.in") && !host.endsWith(".co.in") && !host.endsWith(".org.in") && !host.endsWith(".nic.in")) {
      warnings.push(msgs.manySubdomains);
    }

    // Check brand keyword impersonation
    IMPERSONATED_BRANDS.forEach(function (entry) {
      if (host.includes(entry.brand) && !isHostMatch(host, entry.official)) {
        warnings.push(formatMsg(msgs.brandMismatch, { brand: entry.brand.toUpperCase(), host: host }));
      }
    });

    const hyphenCount = (host.match(/-/g) || []).length;
    if (hyphenCount >= 2) {
      warnings.push(msgs.manyHyphens);
    }

    const matchedKeywords = SCAM_KEYWORDS.filter(function (kw) {
      return fullLower.includes(kw);
    });
    if (matchedKeywords.length > 0) {
      warnings.push(formatMsg(msgs.scamKeywords, { words: matchedKeywords.slice(0, 4).join(", ") }));
    }

    if (/\.(apk|exe|bat|scr|msi)(\?|$)/i.test(parsed.pathname)) {
      warnings.push(msgs.apkWarning);
    }

    if (trimmed.length > 90) {
      warnings.push(formatMsg(msgs.longUrl, { len: trimmed.length }));
    }

    if (warnings.length > 0) {
      banner.classList.add("verdict-caution");
      iconEl.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
      titleEl.textContent = t("urlVerdictWarnTitle");
      subEl.textContent = t("urlVerdictWarnSub");

      warnings.forEach(function (w) {
        const li = document.createElement("li");
        li.className = "finding-warn";
        li.textContent = w;
        findingsList.appendChild(li);
      });
    } else {
      banner.classList.add("verdict-neutral");
      iconEl.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
      titleEl.textContent = t("urlVerdictClearTitle");
      subEl.textContent = t("urlVerdictClearSub");

      [msgs.cleanHttps, msgs.cleanDomain, msgs.cleanVerifyAdvice].forEach(function (msg) {
        const li = document.createElement("li");
        li.className = "finding-ok";
        li.textContent = msg;
        findingsList.appendChild(li);
      });
    }
  }

  /* ==================== MODULE 5: REPORT CYBER FRAUD ==================== */
  function renderReportModule() {
    const checklistEl = document.getElementById("evidence-checklist");
    const warningsEl = document.getElementById("never-share-list");
    if (!checklistEl || !warningsEl) return;

    let checkedIds = readStorage(STORAGE_KEYS.EVIDENCE_DONE, []);
    if (!Array.isArray(checkedIds)) checkedIds = [];

    checklistEl.innerHTML = "";
    DATA.EVIDENCE_ITEMS.forEach(function (item) {
      const li = document.createElement("li");
      const label = document.createElement("label");
      label.className = "checklist-item";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = checkedIds.includes(item.id);
      checkbox.addEventListener("change", function () {
        let current = readStorage(STORAGE_KEYS.EVIDENCE_DONE, []);
        if (!Array.isArray(current)) current = [];
        if (checkbox.checked && !current.includes(item.id)) {
          current.push(item.id);
        } else if (!checkbox.checked) {
          current = current.filter(function (x) { return x !== item.id; });
        }
        writeStorage(STORAGE_KEYS.EVIDENCE_DONE, current);
      });

      const span = document.createElement("span");
      span.textContent = item[state.lang];

      label.appendChild(checkbox);
      label.appendChild(span);
      li.appendChild(label);
      checklistEl.appendChild(li);
    });

    warningsEl.innerHTML = "";
    DATA.NEVER_SHARE_WARNINGS.forEach(function (warn) {
      const li = document.createElement("li");
      li.textContent = warn[state.lang];
      warningsEl.appendChild(li);
    });
  }

  /* ==================== MODULE 6: CYBER SAFETY QUIZ ==================== */
  function renderQuizState() {
    const saved = readStorage(STORAGE_KEYS.QUIZ_LATEST, null);
    const savedBadge = document.getElementById("quiz-saved-score-badge");
    if (savedBadge) {
      if (saved && typeof saved.score === "number") {
        savedBadge.textContent = saved.score + " / " + saved.total + " (" + saved.percent + "%)";
      } else {
        savedBadge.textContent = t("quizNoSavedYet");
      }
    }

    const activeCard = document.getElementById("quiz-active-card");
    const resultsCard = document.getElementById("quiz-results-card");
    const total = DATA.QUIZ_QUESTIONS.length;

    if (state.quiz.finished) {
      if (activeCard) activeCard.hidden = true;
      if (resultsCard) resultsCard.hidden = false;
      renderQuizResults();
      return;
    }

    if (activeCard) activeCard.hidden = false;
    if (resultsCard) resultsCard.hidden = true;

    const q = DATA.QUIZ_QUESTIONS[state.quiz.index];
    const loc = q[state.lang];

    document.getElementById("quiz-progress-text").textContent = (state.quiz.index + 1) + " / " + total;
    document.getElementById("quiz-live-score").textContent = String(state.quiz.score);
    document.getElementById("quiz-topic-badge").textContent = loc.topic;
    document.getElementById("quiz-q-number").textContent = t("quizQuestionOf", { num: state.quiz.index + 1, total: total });
    document.getElementById("quiz-question-text").textContent = loc.question;

    const pct = Math.round(((state.quiz.index + 1) / total) * 100);
    const fill = document.getElementById("quiz-progress-fill");
    const bar = document.getElementById("quiz-progressbar");
    if (fill) fill.style.width = pct + "%";
    if (bar) {
      bar.setAttribute("aria-valuemax", String(total));
      bar.setAttribute("aria-valuenow", String(state.quiz.index + 1));
    }

    const optionsList = document.getElementById("quiz-options-list");
    optionsList.innerHTML = "";
    const letters = ["A", "B", "C", "D"];

    loc.options.forEach(function (optText, optIndex) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option-btn";

      if (state.quiz.answered) {
        btn.disabled = true;
        if (optIndex === q.correctIndex) {
          btn.classList.add("opt-correct");
        } else if (optIndex === state.quiz.selectedIndex) {
          btn.classList.add("opt-wrong");
        }
      }

      const letterSpan = document.createElement("span");
      letterSpan.className = "quiz-option-letter";
      letterSpan.textContent = letters[optIndex];

      const textSpan = document.createElement("span");
      textSpan.textContent = optText;

      btn.appendChild(letterSpan);
      btn.appendChild(textSpan);

      if (!state.quiz.answered) {
        btn.addEventListener("click", function () {
          handleQuizAnswer(optIndex);
        });
      }

      optionsList.appendChild(btn);
    });

    const fbBox = document.getElementById("quiz-feedback-box");
    const fbStatus = document.getElementById("quiz-feedback-status");
    const fbExp = document.getElementById("quiz-feedback-explanation");
    const nextBtn = document.getElementById("quiz-next-btn");

    if (state.quiz.answered) {
      const isCorrect = state.quiz.selectedIndex === q.correctIndex;
      fbBox.hidden = false;
      fbBox.className = "quiz-feedback-box " + (isCorrect ? "fb-correct" : "fb-wrong");
      fbStatus.textContent = isCorrect ? t("quizCorrectStatus") : t("quizWrongStatus");
      fbExp.textContent = loc.explanation;

      nextBtn.disabled = false;
      nextBtn.textContent = state.quiz.index === total - 1 ? t("seeResultsBtn") : t("nextQuestionBtn");
    } else {
      fbBox.hidden = true;
      nextBtn.disabled = true;
      nextBtn.textContent = state.quiz.index === total - 1 ? t("seeResultsBtn") : t("nextQuestionBtn");
    }
  }

  function handleQuizAnswer(selectedIndex) {
    if (state.quiz.answered) return;
    const q = DATA.QUIZ_QUESTIONS[state.quiz.index];

    state.quiz.answered = true;
    state.quiz.selectedIndex = selectedIndex;

    if (selectedIndex === q.correctIndex) {
      state.quiz.score += 1;
    } else {
      state.quiz.wrongItems.push({
        questionId: q.id,
        selectedIndex: selectedIndex
      });
    }

    renderQuizState();
  }

  function advanceQuiz() {
    if (!state.quiz.answered) return;
    if (state.quiz.index < DATA.QUIZ_QUESTIONS.length - 1) {
      state.quiz.index += 1;
      state.quiz.answered = false;
      state.quiz.selectedIndex = null;
      renderQuizState();
    } else {
      finishQuiz();
    }
  }

  function finishQuiz() {
    state.quiz.finished = true;
    const total = DATA.QUIZ_QUESTIONS.length;
    const percent = Math.round((state.quiz.score / total) * 100);

    writeStorage(STORAGE_KEYS.QUIZ_LATEST, {
      score: state.quiz.score,
      total: total,
      percent: percent,
      date: new Date().toISOString()
    });

    renderHomeSavedScore();
    renderQuizState();
  }

  function renderQuizResults() {
    const total = DATA.QUIZ_QUESTIONS.length;
    const score = state.quiz.score;
    const percent = Math.round((score / total) * 100);

    document.getElementById("final-score-fraction").textContent = score + " / " + total;
    document.getElementById("final-score-percent").textContent = percent + "%";

    let badgeKey = "quizBadgeLow";
    let headKey = "quizResultHeadLow";
    let msgKey = "quizResultMsgLow";

    if (percent >= 80) {
      badgeKey = "quizBadgeHigh";
      headKey = "quizResultHeadHigh";
      msgKey = "quizResultMsgHigh";
    } else if (percent >= 55) {
      badgeKey = "quizBadgeMid";
      headKey = "quizResultHeadMid";
      msgKey = "quizResultMsgMid";
    }

    document.getElementById("final-badge-label").textContent = t(badgeKey);
    document.getElementById("final-result-heading").textContent = t(headKey);
    document.getElementById("final-result-message").textContent = t(msgKey);

    const reviewWrap = document.getElementById("quiz-review-wrap");
    const reviewList = document.getElementById("quiz-review-list");
    reviewList.innerHTML = "";

    if (state.quiz.wrongItems.length === 0) {
      reviewWrap.hidden = true;
      return;
    }

    reviewWrap.hidden = false;
    state.quiz.wrongItems.forEach(function (wrong) {
      const q = DATA.QUIZ_QUESTIONS.find(function (item) { return item.id === wrong.questionId; });
      if (!q) return;
      const loc = q[state.lang];

      const box = document.createElement("div");
      box.className = "review-item";

      const qTitle = document.createElement("strong");
      qTitle.textContent = loc.question;

      const yourP = document.createElement("p");
      yourP.textContent = t("quizYourAnswerLabel") + " " + loc.options[wrong.selectedIndex];

      const corrP = document.createElement("p");
      const corrStrong = document.createElement("strong");
      corrStrong.textContent = t("quizCorrectAnswerLabel") + " " + loc.options[q.correctIndex];
      corrP.appendChild(corrStrong);

      const expP = document.createElement("p");
      expP.textContent = loc.explanation;

      box.appendChild(qTitle);
      box.appendChild(yourP);
      box.appendChild(corrP);
      box.appendChild(expP);
      reviewList.appendChild(box);
    });
  }

  function restartQuiz() {
    state.quiz = {
      index: 0,
      score: 0,
      answered: false,
      selectedIndex: null,
      finished: false,
      wrongItems: []
    };
    renderQuizState();
  }

  /* ==================== MODULE 8: COMMUNITY FEEDBACK ==================== */
  function getSectionOptionLabel(val) {
    const map = {
      home_1930: "fbOptHome",
      fraud_types: "fbOptFrauds",
      guidelines: "fbOptGuidelines",
      link_checker: "fbOptChecker",
      report_fraud: "fbOptReport",
      quiz: "fbOptQuiz",
      language_access: "fbOptAccess"
    };
    return t(map[val] || "fbOptHome");
  }

  function getClarityLabel(val) {
    const map = {
      very_clear: "clarityYes",
      somewhat_clear: "claritySomewhat",
      needs_simpler: "clarityHard"
    };
    return t(map[val] || "clarityYes");
  }

  function handleFeedbackSubmit(event) {
    event.preventDefault();

    const ratingEl = document.querySelector('input[name="fbRating"]:checked');
    const clarityEl = document.querySelector('input[name="fbClarity"]:checked');
    const sectionEl = document.getElementById("fb-section");
    const suggestEl = document.getElementById("fb-suggestions");

    const errRating = document.getElementById("err-rating");
    const errClarity = document.getElementById("err-clarity");
    const errSection = document.getElementById("err-section");
    const errSuggest = document.getElementById("err-suggestions");
    const successBanner = document.getElementById("fb-success-banner");

    errRating.hidden = true;
    errClarity.hidden = true;
    errSection.hidden = true;
    errSuggest.hidden = true;
    successBanner.hidden = true;

    let isValid = true;

    if (!ratingEl) {
      errRating.textContent = t("fbErrRating");
      errRating.hidden = false;
      isValid = false;
    }

    if (!clarityEl) {
      errClarity.textContent = t("fbErrClarity");
      errClarity.hidden = false;
      isValid = false;
    }

    if (!sectionEl.value) {
      errSection.textContent = t("fbErrSection");
      errSection.hidden = false;
      isValid = false;
    }

    const suggestionText = suggestEl.value.trim();
    // Privacy guard: block accidental entry of 6+ digit sequences (phone/OTP/card)
    if (/\d{6,}/.test(suggestionText.replace(/[\s-]/g, ""))) {
      errSuggest.textContent = t("fbErrSensitive");
      errSuggest.hidden = false;
      isValid = false;
    }

    if (!isValid) return;

    const entry = {
      id: Date.now(),
      rating: Number(ratingEl.value),
      clarity: clarityEl.value,
      section: sectionEl.value,
      suggestions: suggestionText,
      createdAt: new Date().toLocaleString()
    };

    let history = readStorage(STORAGE_KEYS.FEEDBACK, []);
    if (!Array.isArray(history)) history = [];
    history.unshift(entry);
    writeStorage(STORAGE_KEYS.FEEDBACK, history.slice(0, 20));

    event.target.reset();
    document.getElementById("fb-char-count").textContent = "0 / 400";
    successBanner.hidden = false;
    renderFeedbackHistory();
  }

  function renderFeedbackHistory() {
    const listEl = document.getElementById("feedback-history-list");
    const clearBtn = document.getElementById("clear-feedback-btn");
    if (!listEl) return;

    const history = readStorage(STORAGE_KEYS.FEEDBACK, []);
    const entries = Array.isArray(history) ? history : [];

    listEl.innerHTML = "";
    if (entries.length === 0) {
      if (clearBtn) clearBtn.hidden = true;
      const emptyP = document.createElement("p");
      emptyP.className = "panel-sub";
      emptyP.textContent = t("fbEmptyList");
      listEl.appendChild(emptyP);
      return;
    }

    if (clearBtn) clearBtn.hidden = false;

    entries.forEach(function (entry) {
      const card = document.createElement("div");
      card.className = "fb-entry-card";

      const top = document.createElement("div");
      top.className = "fb-entry-top";

      const ratingStrong = document.createElement("strong");
      ratingStrong.textContent = t("fbRatingDisplay", { rating: entry.rating });

      const dateSpan = document.createElement("span");
      dateSpan.className = "fb-entry-meta";
      dateSpan.textContent = entry.createdAt || "";

      top.appendChild(ratingStrong);
      top.appendChild(dateSpan);

      const sectionP = document.createElement("div");
      sectionP.textContent = getSectionOptionLabel(entry.section);

      const clarityP = document.createElement("div");
      clarityP.className = "fb-entry-meta";
      clarityP.textContent = getClarityLabel(entry.clarity);

      card.appendChild(top);
      card.appendChild(sectionP);
      card.appendChild(clarityP);

      if (entry.suggestions) {
        const sugP = document.createElement("p");
        sugP.style.margin = "0.45rem 0 0";
        sugP.textContent = entry.suggestions;
        card.appendChild(sugP);
      }

      listEl.appendChild(card);
    });
  }

  /* ==================== PWA, NETWORK STATUS & MODAL ==================== */
  function updateNetworkStatus() {
    const pill = document.getElementById("network-status-pill");
    const text = document.getElementById("network-status-text");
    if (!pill || !text) return;

    if (navigator.onLine) {
      pill.classList.add("status-online");
      pill.classList.remove("status-offline");
      text.textContent = t("statusOnline");
    } else {
      pill.classList.remove("status-online");
      pill.classList.add("status-offline");
      text.textContent = t("statusOffline");
    }
  }

  function openInstallModal() {
    const modal = document.getElementById("install-modal");
    const nativeBox = document.getElementById("native-install-cta-box");
    if (!modal) return;
    if (nativeBox) nativeBox.hidden = !state.deferredInstallPrompt;
    modal.hidden = false;
    const closeBtn = document.getElementById("close-install-modal-btn");
    if (closeBtn) closeBtn.focus();
  }

  function closeInstallModal() {
    const modal = document.getElementById("install-modal");
    if (modal) modal.hidden = true;
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./service-worker.js").catch(function () {
          /* Service worker registration skipped if unsupported context (e.g. file://) */
        });
      });
    }
  }

  /* ==================== EVENT BINDING ==================== */
  function bindGlobalEvents() {
    // Navigation links & buttons across the page
    document.addEventListener("click", function (e) {
      const navTrigger = e.target.closest("[data-nav]");
      if (navTrigger) {
        e.preventDefault();
        if (navTrigger.dataset.nav === "frauds") {
          closeFraudDetail();
        }
        navigateTo(navTrigger.dataset.nav, true);
        return;
      }

      const fraudJump = e.target.closest("[data-fraud-jump]");
      if (fraudJump) {
        const fid = fraudJump.dataset.fraudJump;
        navigateTo("frauds", true);
        openFraudDetail(fid, true);
      }
    });

    window.addEventListener("hashchange", function () {
      const hash = window.location.hash.replace("#", "").trim().toLowerCase();
      if (VALID_SECTIONS.includes(hash) && hash !== state.currentSection) {
        navigateTo(hash, false);
      }
    });

    // Mobile Menu
    const mobileBtn = document.getElementById("mobile-menu-btn");
    if (mobileBtn) mobileBtn.addEventListener("click", toggleMobileMenu);

    // Language Switcher
    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setLanguage(btn.dataset.lang);
      });
    });

    // Text Size Controls
    document.querySelectorAll(".text-size-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTextSize(btn.dataset.size);
      });
    });

    // Contrast Toggle
    const contrastBtn = document.getElementById("contrast-toggle-btn");
    if (contrastBtn) contrastBtn.addEventListener("click", toggleHighContrast);

    // Quick Tips Controls
    document.getElementById("prev-tip-btn").addEventListener("click", function () {
      state.tipIndex = (state.tipIndex - 1 + DATA.QUICK_TIPS.length) % DATA.QUICK_TIPS.length;
      renderQuickTip();
    });
    document.getElementById("next-tip-btn").addEventListener("click", function () {
      state.tipIndex = (state.tipIndex + 1) % DATA.QUICK_TIPS.length;
      renderQuickTip();
    });

    // Module 2 Search & Filters
    const searchInput = document.getElementById("fraud-search-input");
    const searchClear = document.getElementById("fraud-search-clear");
    const resetBtn = document.getElementById("fraud-reset-btn");

    searchInput.addEventListener("input", function () {
      state.fraudSearch = searchInput.value;
      renderFraudGrid();
    });

    searchClear.addEventListener("click", function () {
      state.fraudSearch = "";
      searchInput.value = "";
      renderFraudGrid();
      searchInput.focus();
    });

    resetBtn.addEventListener("click", function () {
      state.fraudSearch = "";
      state.fraudFilter = "all";
      searchInput.value = "";
      document.querySelectorAll("[data-fraud-filter]").forEach(function (c) {
        c.classList.toggle("active", c.dataset.fraudFilter === "all");
      });
      renderFraudGrid();
    });

    document.querySelectorAll("[data-fraud-filter]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.fraudFilter = chip.dataset.fraudFilter;
        document.querySelectorAll("[data-fraud-filter]").forEach(function (c) {
          c.classList.toggle("active", c === chip);
        });
        renderFraudGrid();
      });
    });

    document.getElementById("fraud-back-btn").addEventListener("click", closeFraudDetail);

    // Module 4 URL Checker
    const urlForm = document.getElementById("url-checker-form");
    const urlInput = document.getElementById("url-input");
    urlForm.addEventListener("submit", function (e) {
      e.preventDefault();
      analyzeAndRenderUrl(urlInput.value);
    });

    document.querySelectorAll(".sample-url-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        urlInput.value = btn.dataset.sample;
        analyzeAndRenderUrl(urlInput.value);
      });
    });

    document.getElementById("clear-url-btn").addEventListener("click", function () {
      urlInput.value = "";
      state.lastCheckedUrl = null;
      document.getElementById("url-result-panel").hidden = true;
      urlInput.focus();
    });

    // Module 6 Quiz
    document.getElementById("quiz-next-btn").addEventListener("click", advanceQuiz);
    document.getElementById("quiz-restart-btn").addEventListener("click", restartQuiz);
    document.getElementById("quiz-restart-inline-btn").addEventListener("click", restartQuiz);

    // Module 8 Feedback
    document.getElementById("feedback-form").addEventListener("submit", handleFeedbackSubmit);
    const sugTextarea = document.getElementById("fb-suggestions");
    sugTextarea.addEventListener("input", function () {
      document.getElementById("fb-char-count").textContent = sugTextarea.value.length + " / 400";
    });
    document.getElementById("clear-feedback-btn").addEventListener("click", function () {
      removeStorage(STORAGE_KEYS.FEEDBACK);
      renderFeedbackHistory();
    });

    // PWA Install Modal & Events
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      const nativeBox = document.getElementById("native-install-cta-box");
      if (nativeBox) nativeBox.hidden = false;
    });

    window.addEventListener("appinstalled", function () {
      state.deferredInstallPrompt = null;
      closeInstallModal();
    });

    document.getElementById("install-app-btn").addEventListener("click", openInstallModal);
    document.getElementById("mobile-install-btn").addEventListener("click", function () {
      closeMobileMenu();
      openInstallModal();
    });
    document.getElementById("footer-install-guide-btn").addEventListener("click", openInstallModal);
    document.getElementById("close-install-modal-btn").addEventListener("click", closeInstallModal);

    document.getElementById("trigger-native-install-btn").addEventListener("click", function () {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      state.deferredInstallPrompt.userChoice.then(function () {
        state.deferredInstallPrompt = null;
        closeInstallModal();
      });
    });

    document.getElementById("install-modal").addEventListener("click", function (e) {
      if (e.target.id === "install-modal") closeInstallModal();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeInstallModal();
        closeMobileMenu();
      }
    });

    // Network status changes
    window.addEventListener("online", updateNetworkStatus);
    window.addEventListener("offline", updateNetworkStatus);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
