---
title: "AI Ads Production Cost Per Variant in 2026"
description: "In 2026 a 30-second AI ad variant costs roughly $5 to $76 to generate and finish on ACT 3 AI credits, averaged across a batch of ten."
keywords: ["ai ads production cost per variant 2026", "AI filmmaking", "AI video generation"]
image: "https://act3ai.com/img/act3-social-card.jpg"
wrapperClassName: article-page
last_update:
  date: 2026-12-11
# Provenance -- authored upstream, published by scripts/sync-articles.js.
article_slug: "ai_ads_production"
article_target_query: "ai ads production cost per variant 2026"
article_persona: "Agency Commercials"
article_funnel_stage: "Buy"
article_search_intent: "Commercial"
article_content_type: "Guide"
article_key_value: "Automation"
---

{/* GENERATED FILE -- do not edit here.
    Source: <seo corpus>/ai_ads_production/ai_ads_production.md
    Regenerate with: node scripts/sync-articles.js */}
# AI Ads Production Cost Per Variant in 2026

**Short answer:** in 2026 a 30-second AI ad variant costs roughly $5 to $76 to generate and finish on ACT 3 AI credits, averaged across a batch of ten. The low end is ten variants sharing a locked product, location and presenter on Seedance 2.0 Fast 720p. The high end is every variant rebuilt from scratch on Veo 3.1 1080p.

What matters is what the tenth variant costs next to the first. Produced independently, ten variants cost ten times one. Produced from one approved base with ten scripts, every variant after the first costs a fraction, because its shared shots and approvals are already paid for. For AI against a live-action shoot, see [AI commercial cost vs a traditional shoot](/articles/ai_commercial_breakdown).

## How do you calculate the cost per ad variant?

The general per-shot budget formula is explained in [how much an AI movie costs to make](/articles/ai_movie_cost). Ad variants need two changes: count only the shots a variant generates new, and add the finishing lines every variant pays in full.

```
variant credits = new shots × attempts × (credits per shot + credits per first frame)
                + voice + lipsync
                (the final render that merges the shots is free)
dollars         = credits ÷ 500
batch average   = (hero + (N − 1) × locked variant) ÷ N
```

The hero is the first variant, built from scratch, where product shots, location, presenter and voice get approved. A locked variant reuses them and changes only the script.

<ArticleCTA />

## The inputs

| Input | Hero (from scratch) | Locked variant |
| --- | --- | --- |
| Spot, cut shot length, shots | 30 s ÷ 5 s = 6 shots | Same |
| New shots generated | 6 | 4 (close-up and end shot reused) |
| Generated length per shot | 8 s | 8 s |
| Attempts per new shot and first frame | 3 | 1.5 |
| First frame | Nano Banana 2, 27 credits | Same |
| Voice | 500 characters, 32 credits a take, 2 takes | 1 take |
| Lipsync | 2 clips at 40 credits, 2 attempts | 1 attempt |
| Final render | Free, 0 credits | Same |

Attempts are the assumption to replace with your own. Two models from the ACT 3 AI credit table bracket the range: Seedance 2.0 Fast 720p at 314 credits per 8-second shot ($0.628) and Veo 3.1 1080p at 2,080 ($4.16). Seedance figures are for 16:9.

The first-frame line is the picture alone, with a prompt you supply; when AI writes the frame's prompt for you, that adds up to 46 credits each time, on any image model.

## How much does one 30-second variant cost?

| Line | Seedance, hero | Seedance, locked | Veo 3.1, hero | Veo 3.1, locked |
| --- | --- | --- | --- | --- |
| Motion shots | 6 × 3 × 314 = 5,652 | 4 × 1.5 × 314 = 1,884 | 6 × 3 × 2,080 = 37,440 | 4 × 1.5 × 2,080 = 12,480 |
| First frames | 6 × 3 × 27 = 486 | 4 × 1.5 × 27 = 162 | 486 | 162 |
| Voice | 2 × 32 = 64 | 32 | 64 | 32 |
| Lipsync | 2 × 2 × 40 = 160 | 80 | 160 | 80 |
| Final render | 0 | 0 | 0 | 0 |
| **Credits** | **6,362** | **2,158** | **38,150** | **12,754** |
| **Dollars** | **$12.72** | **$4.32** | **$76.30** | **$25.51** |

Locking the base cuts a variant by about two-thirds on either model (66 percent on Seedance, 66.6 percent on Veo 3.1), because the saving lands on the motion line, which is most of the bill on both.

Even on a low-cost model, motion is the biggest line: 1,884 of a locked Seedance variant's 2,158 credits, about 87 percent, at Seedance 2.0 Fast 720p's 39.25 credits per generated second (314 ÷ 8). The final render that merges the shots is free. Motion is priced on generated seconds, not the 30-second cut, so shorter generated clips trim it. Each job's exact credit cost is shown on its generate button before you confirm.

## How does batch size change the cost per variant?

| Variants | Seedance total credits | Seedance average | Veo 3.1 total credits | Veo 3.1 average |
| --- | --- | --- | --- | --- |
| 1 | 6,362 | $12.72 | 38,150 | $76.30 |
| 3 | 10,678 | $7.12 | 63,658 | $42.44 |
| 5 | 14,994 | $6.00 | 89,166 | $35.67 |
| 10 | 25,784 | $5.16 | 152,936 | $30.59 |
| 25 | 58,154 | $4.65 | 344,246 | $27.54 |

Rebuilt from scratch, ten variants cost 63,620 credits ($127.24) on Seedance and 381,500 ($763.00) on Veo. Locked, the same ten cost $51.57 and $305.87. The average flattens fast: from 10 to 25 variants it falls only 51 cents on Seedance, and it never drops below the locked variant's $4.32.

Ten 30-second product spots with ten scripts is the common case. For structuring the test they feed, see [how to A/B test dozens of ad variants](/articles/test_dozens_ai).

## What has to be locked for variants to get cheaper?

The locked column is only real if later variants inherit what the hero approved:

| Element | Locked means |
| --- | --- |
| Product | The same approved first frames, so the label and colour never drift |
| Location | One set with the same light |
| Presenter | One character sheet and outfit, so face approvals never restart |
| Voice | The same TTS voice |
| Model and resolution | One per batch |
| Delivery spec | Same length, aspect ratio and end shot |
| Script | The only thing that varies |

A variant that changes a location or presenter is a hero again: fresh first frames, three-attempt shots. For language versions, see [localizing one ad into ten languages](/articles/localize_ten_ai).

## What do scrapped variants cost?

A variant scrapped after it is finished has paid every line, so the honest figure is credits for every variant rendered ÷ variants shipped. The final render itself is free, so the saving from killing a variant early comes from the motion attempts you never generate: drop it at the script or first-frame stage, before motion.

Render 12 variants from a locked base (the hero plus 11) and ship 10, and the Seedance batch becomes 6,362 + 11 × 2,158 = 30,100 credits ($60.20), or $6.02 per shipped variant. The Veo batch becomes 38,150 + 11 × 12,754 = 178,444 credits ($356.89), or $35.69 per shipped variant. Budget for your real kill rate, not zero.

## Which ACT 3 AI plan does an ad batch need?

**Licence.** Ads are commercial use, and every plan, including Free, allows commercial use of what you make; plans differ in credits, roll-over bank and storage. Plan details are on the [plans page](https://app.act3ai.com/settings/plans/).

**Models.** Every plan, including Free, can use every video model in the model picker, including Seedance 2.0, and 4K upscale; plans differ in credits, roll-over bank and storage.

**Credits.** $1 buys 500 credits, held in one pool owned by your organization that every project draws from. The 12-rendered, 10-shipped batch against three plans:

| Batch | Credits | Pro: 70,000, $175 | Advanced Edition: 158,000, $395 | Premiere Edition: 318,000, $795 |
| --- | --- | --- | --- | --- |
| Seedance 2.0 Fast 720p | 30,100 | Fits, 39,900 left | Fits, 127,900 left | Fits |
| Veo 3.1 1080p | 178,444 | Short by 108,444 | Short by 20,444 | Fits, 139,556 left |

One Seedance batch fits a Pro month with 39,900 credits to spare, enough for a second locked batch of about 18 variants; a Veo 3.1 1080p batch fits neither Pro nor Advanced Edition on one month's credits. Unused credits roll into a bank worth 2.5 months of credits (175,000 on Pro), drawn on once the month's credits run out. Rollover credits expire on cancel or downgrade.

The locked-base workflow is built in: first frames, first-frame prompts, video prompts and character sheets with the right outfits are generated shot by shot, and completed shots can be locked against accidental regeneration. To hand over scripts and notes instead, the [Assistant Director Team](/level2) can produce the spots for you inside ACT 3 AI.

## FAQ

**How much does an AI ad variant cost in 2026?**

Roughly $5 to $76 per 30-second variant to generate and finish on ACT 3 AI credits, averaged across a batch of ten: about $5 with a locked product, location and presenter on Seedance 2.0 Fast 720p, about $76 rebuilt from scratch on Veo 3.1 1080p.

**Why does the tenth ad variant cost less than the first?**

The first pays to approve the product shots, location, presenter and voice. Later variants reuse shared shots and approved first frames, so they need fewer new shots and attempts: 2,158 credits against 6,362 on Seedance 2.0 Fast 720p.

**How many variants before batching pays off?**

Most of the fall comes early. On Seedance 2.0 Fast 720p the average drops from $12.72 for one variant to $7.12 for three and $5.16 for ten, then only to $4.65 for twenty-five.

**Should I switch to a cheaper model or lock the base?**

Lock the base first. It cuts a Veo 3.1 1080p variant from $76.30 to $25.51 without changing how the ad looks; a model switch does change it.

**How do I budget for ad variants that never ship?**

Divide the credits for every variant rendered by the number shipped. Rendering 12 Seedance 2.0 Fast 720p variants from a locked base to ship 10 raises the average from $5.16 to $6.02.

**Can I make client ads on the ACT 3 AI Creator plan?**

Yes. Every plan, including Free and Creator, allows commercial use of what you make; plans differ in credits, roll-over bank and storage.

## The test to run on your next campaign

These figures rest on assumptions: 3 and 1.5 attempts, two of six shots reused, two of twelve rendered variants scrapped. Build the hero spot for your next brief and note the credits each line draws. Then build three variants that change only the script, divide their total by three, and compare it with the hero. If the locked figure is not well below the hero's, something is being regenerated that should be locked. Put the four presenters and product shots side by side too. If a face or label drifts, the base was never locked, and variant ten will cost what variant one did.

