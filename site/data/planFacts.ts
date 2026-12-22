// Plan facts every page shares, from site/data/plans.json (the dated snapshot of the
// app's plan list and the price catalog; refresh with `node scripts/update-plans.js`).
// Pages that show plan cards build their text from here, so no page types a price,
// a credit count or a per-plan feature by hand.
import catalog from "./plans.json";

export type Plan = {
  name: string;
  order: number;
  priceUsd: number | null;
  period: string | null;
  creditsPerMonth: number | null;
  rolloverBankCredits: number | null;
  storage: string | null;
  firstMonthsOnly: number | null;
  contactUs: boolean;
};

export const PLANS = catalog.plans as Plan[];
export const AS_OF: string = catalog.asOf;
export const CREDITS_PER_DOLLAR: number = catalog.creditsPerDollar;

export const usd = (n: number): string =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 0 });
export const count = (n: number): string => n.toLocaleString("en-US");

/** "500 credits = $1". */
export const CREDIT_RATE = `${count(CREDITS_PER_DOLLAR)} credits = $1`;

/** What is the same on every plan, and the one other difference: the desktop app needs a paid plan (Bryan
 *  2026-11-14, login_desktop.mdx §15; Rafin 2026-12-16, contract public_pricing_pages plans_differ_only_claim).
 *  scripts/sync-articles.js writes the same sentence into llms.txt, and the app's Pricing details says it too
 *  (planLadder.ts SAME_ON_EVERY_PLAN); keep the three in step. */
export const SAME_ON_EVERY_PLAN =
  "Every plan, including Free, can use every AI model and 4K upscale on the web. The ACT 3 desktop app needs a paid plan. Otherwise plans differ only in credits a month, rollover bank and cloud storage.";

export function plan(name: string): Plan {
  const p = PLANS.find((x) => x.name === name);
  if (!p) throw new Error(`plans.json has no plan named ${name}`);
  return p;
}

/** "$49" or "Custom" for a contact-us plan. */
export const planPrice = (p: Plan): string => (p.contactUs || p.priceUsd === null ? "Custom" : usd(p.priceUsd));

/** Card bullets: credits a month, rollover bank, cloud storage (only what differs between plans). */
export function planFeats(p: Plan): string[] {
  if (p.contactUs) return ["High credits / month", "High rollover bank", "High cloud storage"];
  return [
    `${count(p.creditsPerMonth ?? 0)} credits / month`,
    `${count(p.rolloverBankCredits ?? 0)} credit rollover bank`,
    ...(p.storage ? [`Cloud storage ${p.storage}`] : []),
  ];
}

/** "9 plans from Free to Iconic Edition" for a pointer to /pricing from pages that show a few. */
export const PLAN_RANGE = `${PLANS.length} plans, from ${PLANS[0].name} to ${PLANS[PLANS.length - 1].name}`;
