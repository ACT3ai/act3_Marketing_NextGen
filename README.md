# act3_Marketing_NextGen
## WeTheCitizens Ads click-id hand-off (sign_up_cpa test 2026-12-08)

A WeTheCitizens Ads cost-per-action campaign (ACT3 pays $1 per new ACT3 account) sends visitors to
act3ai.com with `?wtc_clid=...&wtc_ref=...`. `site/static/js/wtc_attrib.js` (served at
`/js/wtc_attrib.js`) keeps those ids (cookie + localStorage `wtc_attrib`, 30 days, last click wins;
sessionStorage only under Global Privacy Control / Do Not Track), strips them from the address bar, and
appends them to every link to `https://app.act3ai.com` so the app's sign-up can credit the click.
With nothing stored it changes nothing. On a `*.localhost` host (local test track) app links point at
`http://app.act3.localhost:5588`. Inside the built-in browser of X, Instagram, Facebook and the like the
ids stay in the address: "Open in browser" takes the address and nothing else.

The same script can hand over where a visitor came from (campaign tags `utm_*`, the linking site's host,
the first page read here), so that the app can save it with the new account. **Off by default:** the app's
server decides (its switch `signup_source`), the script asks `https://api.act3ai.com/auth/signup-source`,
and without a "yes" it keeps nothing and changes no link. Tests: `tests/unit/wtcAttrib.test.mjs`.

Loaded on every page: Docusaurus pages through `scripts` in `docusaurus.config.ts`; every static
`site/static/step_guides/**/*.html` page (and `_shared/TEMPLATE_page.html`) through its own
`<script src="/js/wtc_attrib.js" defer>`. New step-guide pages must keep that tag. Full rules: the
script's header comment.
