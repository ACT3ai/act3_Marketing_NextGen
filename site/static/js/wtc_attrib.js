/*
 * wtc_attrib.js — WeTheCitizens Ads click-id hand-off: act3ai.com -> app.act3ai.com sign-up.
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
 *   4. Decorate every <a> whose href points at the ACT3 app (https://app.act3ai.com, any path) with
 *      wtc_clid / wtc_ref (only the ones present; set, never duplicated): on load, on DOM changes
 *      (MutationObserver: React re-renders, client-side route changes), and in capture-phase
 *      pointerdown / mousedown / auxclick / contextmenu / focusin / keydown(Enter) so middle-click,
 *      open-in-new-tab and copy-link carry them too.
 *      With nothing stored the script changes NOTHING: every link stays byte-identical.
 *   5. Test track only: when location.hostname ends with ".localhost", the app origin is rewritten to
 *      http://app.act3.localhost:5588 (override: localStorage "wtc_app_base", or
 *      <meta name="act3-app-base" content="http://...">). On any real host the origin is never touched.
 *
 * Loaded on every page: Docusaurus pages via docusaurus.config.ts `scripts`, static step guides via a
 * <script src="/js/wtc_attrib.js" defer> in each HTML file. No dependencies, no network calls.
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

  // ---- 1-3: capture from the landing URL, then strip it from the address bar ----
  var attrib = null;
  try {
    var here = new URL(window.location.href);
    var sp = here.searchParams;
    if (sp.has("wtc_clid") || sp.has("wtc_ref") || sp.has("cref")) {
      var landed = clean({ wtc_clid: sp.get("wtc_clid") || sp.get("cref"), wtc_ref: sp.get("wtc_ref"), saved_at: Date.now() });
      if (landed) { save(landed); attrib = landed; }
      sp.delete("wtc_clid");
      sp.delete("wtc_ref");
      sp.delete("cref");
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

  if (!attrib && !appBase) return; // production with nothing stored: inert

  // ---- 4: decorate links to the app ----
  var appOrigins = [APP_ORIGIN];
  if (appBase) appOrigins.push(appBase);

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
    var next = u.toString();
    if (next !== raw) a.setAttribute("href", next);
  }

  function decorateAll(root) {
    var list = (root || document).querySelectorAll ? (root || document).querySelectorAll('a[href*="act3"]') : [];
    for (var i = 0; i < list.length; i++) decorate(list[i]);
  }

  function fromEvent(e) {
    if (e.type === "keydown" && e.key !== "Enter") return;
    var t = e.target;
    var a = t && t.closest ? t.closest("a[href]") : null;
    if (a) decorate(a);
  }

  ["pointerdown", "mousedown", "auxclick", "contextmenu", "focusin", "keydown"].forEach(function (type) {
    document.addEventListener(type, fromEvent, true);
  });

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

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
