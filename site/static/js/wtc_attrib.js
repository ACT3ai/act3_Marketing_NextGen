/*
 * wtc_attrib.js — what a visitor's landing hands over: act3ai.com -> app.act3ai.com sign-up.
 *   A. the click id of a WeTheCitizens Ads link (steps 1-5);
 *   B. where the visitor came from, ONLY while the app's server says it may be kept (step 6).
 *
 * (sign_up_cpa test 2026-12-08)
 * A WeTheCitizens Ads cost-per-action campaign (ACT3 pays $1 per new ACT3 account) sends visitors
 * here with ?wtc_clid={click id}&wtc_ref={referrer code}. The ACT3 app credits the sign-up when the
 * click id reaches its sign-up page. The marketing site is a different origin from the app, so this
 * script carries the ids across:
 *
 *   1. On load, read wtc_clid / wtc_ref from the URL and validate them (anything invalid is ignored).
 *      `cref` (the Go Ad Center's CPA click id, a 26-character ULID added by /ads/cpa/r/{key}) is read
 *      as wtc_clid when wtc_clid is absent, and stripped the same way (act3_film paid CPA test 2026-12-11):
 *        wtc_clid  ^t2_[A-Za-z0-9_\-.~]{8,200}$   (legacy: ^[A-Za-z0-9_\-.~]{8,256}$)
 *        wtc_ref   ^[A-Za-z0-9_\-]{1,64}$
 *   2. Keep them (last click wins: a newer landing with params overwrites):
 *        cookie        wtc_attrib = encodeURIComponent("wtc_clid=..&wtc_ref=..&ts={ms epoch}")
 *                      Path=/; Max-Age=2592000 (30 days); SameSite=Lax; Secure on https only
 *        localStorage  wtc_attrib = {"wtc_clid":"..","wtc_ref":"..","saved_at":{ms epoch}}
 *      With Global Privacy Control (navigator.globalPrivacyControl === true) or Do Not Track ("1"),
 *      only sessionStorage wtc_attrib (same JSON) is written: no cookie, no localStorage
 *      (privacy policy: a DNT signal means no non-essential cookies). A same-session sign-up is still
 *      attributed. Records older than 30 days are ignored.
 *   3. Strip wtc_clid / wtc_ref from the address bar (history.replaceState; other params + hash kept).
 *      NOT inside an app's built-in browser (X, Instagram, Facebook, ...): Google refuses sign-in there, so the
 *      person leaves for Safari or Chrome with the app's own "Open in browser", which takes the address and
 *      nothing else. There the ids stay in the address, on every page (IN_APP: the same browsers as the app's
 *      inAppBrowserOf, act3ai-appclient src/@core/ui/auth/authJourney.ts).
 *   4. Decorate every <a> whose href points at the ACT3 app (https://app.act3ai.com, any path) with
 *      wtc_clid / wtc_ref (only the ones present; set, never duplicated): on load, on DOM changes
 *      (MutationObserver: React re-renders, client-side route changes), and in capture-phase
 *      pointerdown / mousedown / auxclick / contextmenu / focusin / keydown(Enter) so middle-click,
 *      open-in-new-tab and copy-link carry them too.
 *      With nothing stored the script changes NOTHING: every link stays byte-identical.
 *   5. Test track only: when location.hostname ends with ".localhost", the app origin is rewritten to
 *      http://app.act3.localhost:5588 (override: localStorage "wtc_app_base", or
 *      <meta name="act3-app-base" content="http://...">). On any real host the origin is never touched.
 *   6. Where the visitor came from (ACT3 spec create_account.mdx §12.7): the campaign tags of the link (utm_*), the
 *      HOST of the site that linked here (src_site) and the first page read here, without its query (src_page).
 *      Nothing else of an address. Without this the app sees one referrer for everybody: this website.
 *      The app's server decides. A page opened from outside (or while something is kept) asks
 *      https://api.act3ai.com/auth/signup-source once:
 *        "no" (its switch is off, or it does not know the question): nothing is kept, what an earlier "yes" kept
 *             is removed, and every link stays byte-identical;
 *        no answer: nothing is kept or handed over by this page;
 *        "yes": localStorage act3_signup_source = {"utm_source":"..","src_site":"..","src_page":"..","saved_at":..}
 *             for 30 days (sessionStorage only with GPC / DNT), and the links to the app carry it.
 *      The FIRST landing that says something wins (the click id is the other way round); a first page alone gives
 *      way to a later landing with a tag or a site. The app and its server check every value again.
 *
 * Loaded on every page: Docusaurus pages via docusaurus.config.ts `scripts`, static step guides via a
 * <script src="/js/wtc_attrib.js" defer> in each HTML file. No dependencies; the one call is step 6's.
 * Tests: tests/unit/wtcAttrib.test.mjs.
 */
(function () {
  "use strict";

  var KEY = "wtc_attrib";
  var MAX_AGE_S = 30 * 24 * 60 * 60;
  var APP_ORIGIN = "https://app.act3ai.com";
  var TEST_APP_BASE = "http://app.act3.localhost:5588";
  var RE_CLID = /^t2_[A-Za-z0-9_\-.~]{8,200}$/;
  var RE_CLID_LEGACY = /^[A-Za-z0-9_\-.~]{8,256}$/;
  var RE_REF = /^[A-Za-z0-9_\-]{1,64}$/;

  // the app whose built-in browser this is (step 3); every real browser on an iPhone says "Safari/"
  var UA = (window.navigator && navigator.userAgent) || "";
  var IN_APP =
    /Twitter for i(Phone|Pad)|TwitterAndroid|\bInstagram\b|LinkedInApp|musical_ly|BytedanceWebview|TikTok|Snapchat|MicroMessenger|\bPinterest\b|\bReddit\/|\bTelegram(-Android)?\b|\bDiscord\b|\bSlack(_SSB)?\//i.test(UA) ||
    /\bBarcelona\b|FBAN|FBAV|FB_IAB|FBIOS|\bMessenger\b|\bLine\/\d|Android.*;\s*wv\)/.test(UA) ||
    (/\b(iPhone|iPad|iPod)\b/.test(UA) && /AppleWebKit\//.test(UA) && !/Safari\//.test(UA));

  function validClid(v) { return typeof v === "string" && (RE_CLID.test(v) || RE_CLID_LEGACY.test(v)); }
  function validRef(v) { return typeof v === "string" && RE_REF.test(v); }

  function privacySignal() {
    try {
      if (navigator.globalPrivacyControl === true) return true;
      var dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
      return dnt === "1" || dnt === "yes";
    } catch (e) { return false; }
  }

  function clean(rec) {
    if (!rec || typeof rec !== "object") return null;
    var out = { saved_at: Number(rec.saved_at) || 0 };
    if (validClid(rec.wtc_clid)) out.wtc_clid = rec.wtc_clid;
    if (validRef(rec.wtc_ref)) out.wtc_ref = rec.wtc_ref;
    if (!out.wtc_clid && !out.wtc_ref) return null;
    if (Date.now() - out.saved_at > MAX_AGE_S * 1000) return null;
    return out;
  }

  function readStore(store) {
    try { return clean(JSON.parse(store.getItem(KEY) || "null")); } catch (e) { return null; }
  }

  function readCookie() {
    try {
      var parts = document.cookie ? document.cookie.split("; ") : [];
      for (var i = 0; i < parts.length; i++) {
        var eq = parts[i].indexOf("=");
        if (parts[i].slice(0, eq) !== KEY) continue;
        var p = new URLSearchParams(decodeURIComponent(parts[i].slice(eq + 1)));
        return clean({ wtc_clid: p.get("wtc_clid"), wtc_ref: p.get("wtc_ref"), saved_at: p.get("ts") });
      }
    } catch (e) { /* unreadable cookie: treat as absent */ }
    return null;
  }

  function newest() {
    var best = null;
    var all = [readCookie()];
    try { all.push(readStore(window.localStorage)); } catch (e) { /* storage blocked */ }
    try { all.push(readStore(window.sessionStorage)); } catch (e) { /* storage blocked */ }
    for (var i = 0; i < all.length; i++) if (all[i] && (!best || all[i].saved_at > best.saved_at)) best = all[i];
    return best;
  }

  function save(rec) {
    var json = JSON.stringify(rec);
    if (privacySignal()) {
      try { window.sessionStorage.setItem(KEY, json); } catch (e) { /* storage blocked */ }
      return;
    }
    var q = new URLSearchParams();
    if (rec.wtc_clid) q.set("wtc_clid", rec.wtc_clid);
    if (rec.wtc_ref) q.set("wtc_ref", rec.wtc_ref);
    q.set("ts", String(rec.saved_at));
    try {
      document.cookie = KEY + "=" + encodeURIComponent(q.toString()) + "; Path=/; Max-Age=" + MAX_AGE_S +
        "; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
    } catch (e) { /* cookies blocked */ }
    try { window.localStorage.setItem(KEY, json); } catch (e) { /* storage blocked */ }
  }

  // ---- 6, first half: where this page was opened from, read before the address is cleaned. In memory only. ----
  var SOURCE_KEY = "act3_signup_source";
  var TAGS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
  var SOURCE_PARAMS = TAGS.concat(["src_site", "src_page"]);

  /** Host of a site that is not ours, or "". The app's server has the full list of what is no source. */
  function outsideSite(raw) {
    var host = "";
    try { host = new URL(raw.indexOf("://") === -1 ? "https://" + raw : raw).hostname.toLowerCase().replace(/^www\./, ""); } catch (e) { /* none */ }
    var real = host.length <= 100 && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) && !/^[\d.]+$/.test(host);
    return real && !/(^|\.)(act3ai\.com|aitaskassembly\.com|localhost)$/.test(host) ? host : "";
  }

  function saysWhereFrom(rec) {
    return !!rec.src_site || TAGS.some(function (name) { return !!rec[name]; });
  }

  /** This page's landing, or null when it was opened from another page of ours. */
  function landing(params) {
    var rec = {};
    TAGS.forEach(function (name) {
      var tag = (params.get(name) || "").trim();
      // some mail tools put the reader's address into a tag: a person, never a campaign
      if (tag && !/@|%40/.test(tag)) rec[name] = Array.from(tag).slice(0, 100).join("");
    });
    var site = outsideSite(params.get("src_site") || document.referrer || "");
    if (site) rec.src_site = site;
    if (document.referrer && !saysWhereFrom(rec)) return null;
    // a plain path only: a mistyped address can hold anything
    rec.src_page = [params.get("src_page") || "", "act3ai.com" + window.location.pathname, "act3ai.com/"]
      .filter(function (page) { return page.length <= 120 && /^act3ai\.com(\/[\w.~-]*)*$/.test(page); })[0];
    rec.saved_at = Date.now();
    return rec;
  }

  // ---- 1-3: capture from the landing URL, then strip it from the address bar ----
  var attrib = null;
  var came = null;
  try {
    var here = new URL(window.location.href);
    var sp = here.searchParams;
    came = landing(sp);
    if (sp.has("wtc_clid") || sp.has("wtc_ref") || sp.has("cref")) {
      var landed = clean({ wtc_clid: sp.get("wtc_clid") || sp.get("cref"), wtc_ref: sp.get("wtc_ref"), saved_at: Date.now() });
      if (landed) { save(landed); attrib = landed; }
    }
    var forUs = ["wtc_clid", "wtc_ref", "cref", "src_site", "src_page"].filter(function (name) { return sp.has(name); });
    if (forUs.length && !IN_APP) {
      forUs.forEach(function (name) { sp.delete(name); });
      var q = sp.toString();
      history.replaceState(history.state, "", here.pathname + (q ? "?" + q : "") + here.hash);
    }
  } catch (e) { /* malformed URL: nothing to capture */ }
  if (!attrib) attrib = newest();

  // ---- 5: test-track app base (only on *.localhost) ----
  var appBase = null;
  if (/\.localhost$/i.test(location.hostname)) {
    appBase = TEST_APP_BASE;
    try {
      var meta = document.querySelector('meta[name="act3-app-base"]');
      var o = (window.localStorage && window.localStorage.getItem("wtc_app_base")) || (meta && meta.getAttribute("content"));
      if (o && /^https?:\/\/[^\/?#]+/i.test(o)) appBase = new URL(o).origin;
    } catch (e) { /* keep the default test base */ }
  }

  // ---- 4: decorate links to the app ----
  var appOrigins = [APP_ORIGIN];
  if (appBase) appOrigins.push(appBase);
  var source = null; // step 6: set only once the app's server has said yes

  /** Where from: only on an address that does not say so itself. */
  function addSource(params) {
    if (!source || SOURCE_PARAMS.some(function (name) { return params.has(name); })) return;
    SOURCE_PARAMS.forEach(function (name) { if (source[name]) params.set(name, source[name]); });
  }

  /** Inside an app's browser: what is kept goes on this page's own address (step 3). */
  function keepOnAddress() {
    if (!IN_APP) return;
    try {
      var u = new URL(window.location.href);
      var before = u.href;
      if (attrib && !u.searchParams.has("wtc_clid") && !u.searchParams.has("wtc_ref") && !u.searchParams.has("cref")) {
        if (attrib.wtc_clid) u.searchParams.set("wtc_clid", attrib.wtc_clid);
        if (attrib.wtc_ref) u.searchParams.set("wtc_ref", attrib.wtc_ref);
      }
      addSource(u.searchParams);
      if (u.href !== before) history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    } catch (e) { /* the address stays as it is */ }
  }

  function decorate(a) {
    if (!a || a.tagName !== "A") return;
    var raw = a.getAttribute("href");
    if (!raw || raw.indexOf("act3") === -1) return;
    var u;
    try { u = new URL(raw, document.baseURI); } catch (e) { return; }
    if (appOrigins.indexOf(u.origin) === -1) return;
    if (appBase && u.origin !== appBase) {
      var b = new URL(appBase);
      u.protocol = b.protocol;
      u.host = b.host;
    }
    if (attrib && attrib.wtc_clid) u.searchParams.set("wtc_clid", attrib.wtc_clid);
    if (attrib && attrib.wtc_ref) u.searchParams.set("wtc_ref", attrib.wtc_ref);
    addSource(u.searchParams);
    var next = u.toString();
    if (next !== raw) a.setAttribute("href", next);
  }

  function decorateAll(root) {
    var list = (root || document).querySelectorAll ? (root || document).querySelectorAll('a[href*="act3"]') : [];
    for (var i = 0; i < list.length; i++) decorate(list[i]);
    keepOnAddress();
  }

  function fromEvent(e) {
    if (e.type === "keydown" && e.key !== "Enter") return;
    var t = e.target;
    var a = t && t.closest ? t.closest("a[href]") : null;
    if (a) decorate(a);
  }

  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    (window.requestAnimationFrame || setTimeout)(function () { pending = false; decorateAll(document); });
  }

  function start() {
    decorateAll(document);
    if (window.MutationObserver) {
      new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.type === "childList" ? m.addedNodes.length : m.target.tagName === "A") { schedule(); return; }
        }
      }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });
    }
  }

  var begun = false;
  /** From now on the links to the app carry what is kept. */
  function begin() {
    if (begun) return schedule();
    begun = true;
    ["pointerdown", "mousedown", "auxclick", "contextmenu", "focusin", "keydown"].forEach(function (type) {
      document.addEventListener(type, fromEvent, true);
    });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }

  if (attrib || appBase) begin(); // production with nothing stored: inert

  // ---- 6, second half: may it be kept? Nothing is written before the answer. ----
  var api = /^(www\.)?act3ai\.com$/i.test(location.hostname)
    ? "https://api.act3ai.com"
    : appBase ? appBase.replace(/:5588$/, ":5589") : ""; // another host (a developer's): never asked, nothing kept
  var stores = ["localStorage", "sessionStorage"];

  function keptSource() {
    for (var i = 0; i < stores.length; i++) {
      try {
        var rec = JSON.parse(window[stores[i]].getItem(SOURCE_KEY) || "null");
        if (rec && Date.now() - Number(rec.saved_at) <= MAX_AGE_S * 1000) return rec;
      } catch (e) { /* blocked or unreadable: treat as absent */ }
    }
    return null;
  }

  function forgetSource() {
    stores.forEach(function (name) { try { window[name].removeItem(SOURCE_KEY); } catch (e) { /* storage blocked */ } });
  }

  function answered(answer) {
    if (!answer) return;
    if (answer.keep !== true) return forgetSource();
    source = keptSource();
    if (came && (!source || (saysWhereFrom(came) && !saysWhereFrom(source)))) {
      source = came;
      forgetSource();
      try { window[privacySignal() ? stores[1] : stores[0]].setItem(SOURCE_KEY, JSON.stringify(came)); } catch (e) { /* this page still has it */ }
    }
    if (source) begin();
  }

  if (api && window.fetch && (came || keptSource())) {
    window.fetch(api + "/auth/signup-source")
      .then(function (r) { return r.ok ? r.json() : r.status === 404 ? { keep: false } : null; })
      .then(answered)
      .catch(function () { /* no answer: nothing is kept or handed over */ });
  }
})();
