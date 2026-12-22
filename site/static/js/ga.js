/*
 * ga.js — Google Analytics for act3ai.com, loaded through Google Tag Manager (container GTM-59TPLTDV,
 * which holds the GA4 property G-08SRJ4GMB9). Added 2026-12-10.
 *
 * Privacy: Google Analytics sets non-essential cookies. Our privacy policy treats a Do Not Track or
 * Global Privacy Control signal as "no non-essential cookies", so with either signal on this script
 * does nothing: Tag Manager is never fetched, no Google cookie is set, nothing is sent. The signal
 * check is the same one wtc_attrib.js uses. On a local host (localhost, *.localhost, 127.0.0.1) it does
 * nothing either.
 *
 * Loaded on every page: the Docusaurus pages through `scripts` in docusaurus.config.ts, and the
 * static step guides (site/static/step_guides/**) with their own <script> tag. A new static HTML
 * page must add `<script src="/js/ga.js" defer></script>` too.
 *
 * Marketing site only. The ACT3 app (app.act3ai.com) does not load this: product analytics there
 * is planned on our own self-hosted tool (film/pm/subp/admin/user_progress.mdx).
 */
(function () {
  "use strict";

  var GTM_ID = "GTM-59TPLTDV";

  function privacySignal() {
    try {
      if (navigator.globalPrivacyControl === true) return true;
      var dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
      return dnt === "1" || dnt === "yes";
    } catch (e) { return false; }
  }

  // A local build or a test run (localhost, *.localhost, 127.0.0.1) never reports to the production
  // property: it would count test visitors as real ones (act3_film paid CPA test 2026-12-11).
  function localHost() {
    var h = String(location.hostname || "").toLowerCase();
    return h === "localhost" || /\.localhost$/.test(h) || h === "127.0.0.1" || h === "[::1]" || h === "::1";
  }

  if (privacySignal() || localHost()) return;
  if (document.getElementById("act3-gtm")) return; // already loaded on this page

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });

  var s = document.createElement("script");
  s.id = "act3-gtm";
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
  (document.head || document.documentElement).appendChild(s);
})();
