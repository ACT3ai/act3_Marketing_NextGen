// ─────────────────────────────────────────────────────────────────────────────
// Refresh site/data/plans.json, the plan catalog behind /pricing and the price
// line in llms.txt, from the live app's public plan list.
//
//   node scripts/update-plans.js            (or: pnpm update-plans)
//
// Source: GET https://api.act3ai.com/plans, the same unauthenticated endpoint the
// app's plans page (https://app.act3ai.com/settings/plans/) reads for a guest
// (appsrv PlanController.productPlans; appclient usePlanControllerProductPlans).
// The prices live in Stripe; appsrv syncs them into that list.
//
// The credit-to-dollar rate (creditsPerDollar) comes from the public price catalog,
// GET https://api.act3ai.com/pricing/catalog (constants.creditsPerDollar), which
// is built from the billing code.
//
// NOT part of `pnpm build`: the build never depends on the network. Run this when
// a price changes, review the diff, commit. The page shows the `asOf` date.
// Shaping mirrors the app: "Starter" is hidden (retired), plans sort by `order`,
// storage is formatted from metadata.storage like formatPlanStorage().
//
// The app's free-text plan `description` is NOT copied. Plans differ only in
// credits a month, roll-over bank and cloud storage (every plan gets every model
// and 4K), and those come from the structured fields. The description has carried
// wrong text (Pro "4k (Upscale)" and other per-plan features, Iconic "208 TB"
// while metadata.storage is 203.2 TB); it is checked here and any line beyond
// credits / bank / storage, or a storage figure that disagrees, is printed as a
// WARNING so the app's plan text gets fixed at its source.
// ─────────────────────────────────────────────────────────────────────────────
const fs = require("node:fs");
const path = require("node:path");

const SOURCE = "https://api.act3ai.com/plans";
const CATALOG = "https://api.act3ai.com/pricing/catalog";
const OUT = path.join(__dirname, "..", "site/data/plans.json");

/** The app's formatPlanStorage (act3ai-appclient src/@util/helpers.ts). */
function formatPlanStorage(bytes) {
  let value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return null;
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return `${Number(value.toFixed(1))} ${units[i]}`;
}

const num = (v) => (v === undefined || v === null || v === "" ? null : Number(v));

/** Warnings for a plan whose app description says more than (or other than) its structured fields. */
function checkDescription(name, description, storage) {
  const out = [];
  const lines = String(description || "")
    .split("***")
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  for (const line of lines) {
    if (/credits \/ month|rollover bank/i.test(line)) continue;
    if (/cloud storage/i.test(line)) {
      const m = line.match(/([\d.]+)\s*(B|KB|MB|GB|TB)/i);
      if (m && storage && `${Number(m[1])} ${m[2].toUpperCase()}` !== storage) {
        out.push(`${name}: description says "${line}" but metadata.storage is ${storage}`);
      }
      continue;
    }
    out.push(`${name}: description lists a per-plan feature "${line}" (plans differ only in credits, bank and storage)`);
  }
  return out;
}

async function getJson(url) {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json();
}

async function main() {
  const [body, catalog] = await Promise.all([getJson(SOURCE), getJson(CATALOG)]);
  const creditsPerDollar = Number(catalog?.constants?.creditsPerDollar);
  if (!Number.isFinite(creditsPerDollar) || creditsPerDollar <= 0) {
    throw new Error(`${CATALOG} has no constants.creditsPerDollar`);
  }
  const warnings = [];
  const plans = (body.items || [])
    .filter((p) => p.active && String(p.name || "").trim().toLowerCase() !== "starter")
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((p) => {
      const m = p.metadata || {};
      const contactUs = p.name === "Enterprise"; // the app shows "Contact Us" instead of a price
      const storage = formatPlanStorage(m.storage);
      if (!contactUs) warnings.push(...checkDescription(p.name, p.description, storage));
      return {
        name: p.name,
        order: p.order,
        priceUsd: contactUs ? null : Number(p.priceAmount),
        period: contactUs ? null : p.frequency === "/mo" ? "month" : p.frequency,
        creditsPerMonth: num(m.credits),
        rolloverBankCredits: contactUs ? null : num(m.rolloverCredits) ?? 0,
        storage,
        firstMonthsOnly: num(m.limitedForMonths),
        contactUs,
      };
    });
  const asOf = new Date().toLocaleDateString("en-CA"); // local YYYY-MM-DD
  const out = { source: SOURCE, catalogSource: CATALOG, plansPage: "https://app.act3ai.com/settings/plans/", asOf, creditsPerDollar, plans };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
  console.log(`[plans] wrote ${path.relative(process.cwd(), OUT)}: ${plans.length} plans, ${creditsPerDollar} credits = $1, as of ${asOf}`);
  for (const w of warnings) console.warn(`[plans] WARNING (fix the app's plan description): ${w}`);
}

main().catch((err) => {
  console.error(`[plans] ${err.message}`);
  process.exit(1);
});
