// 28 Dec 2026, owner: "The strike-through price should be $139 or whatever, how much it costs, not strike-through $89
// and just deduct $10. Make it seem like an actual good deal ... study consumer behaviors and redo all the ads."
// Study and panel: ad-src/research/2026-12-28-price-anchor.md. Struck figure = two covers bought one at a time
// ($69 each = $138), the figure the product pages already strike; every picture says "One cover alone is $69".
// What changes:
//   BD-A  $20 -> $40  the owner's doubling rule (27 Dec: BD-A1 6 sales on $28). BD-A1 itself is NOT touched
//                     (7 sales in 2 days); BD-A2 (mess hook, never delivered) gets the $138 artwork.
//   BD-B  $20         BD-B1 beach house PAUSED (kill line: $45, no sale). BD-B2 becomes the panel's first choice:
//                     "One cover $69. Two covers $79." on the plinth photo that sells.
//   BD-C  $20  NEW    the winner's photo and layout with one change: $138 struck in place of $89. Alone in its ad set,
//                     so it gets a clean read against BD-A1.
//   BD-W  $20         both white ads get the $138 artwork; the white hook now describes the cover, not the wait.
//   Old plinth ($89 artwork, no sale wording) PAUSED for the sale: 2 days, $20, no sale beside its $79 twin.
//                     RESUME IT ON 5 JAN (the BD ad sets end at 00:00 that day).
// Total $70 -> $100 (owner: cap stays $145, doubling tops out at about $100).
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
import { COPY } from '../copy.mjs';
const TESTING_CAMPAIGN = '120253076635830730';
const targeting = { age_min: 24, age_max: 65, geo_locations: { countries: ['AU'], location_types: ['home', 'recent'] }, targeting_automation: { advantage_audience: 1 } };
const attribution = [{ event_type: 'CLICK_THROUGH', window_days: 7 }];
const fromJob = (job) => ({ primary: COPY[job].primary, headline: COPY[job].headline, description: COPY[job].description, url: COPY[job].url.replace('.html', ''), name: `B3 — ${COPY[job].label} ${today}` });
const cr = (job) => [
  { id: `img-${job}`, type: 'images', job },
  { id: `cr-${job}`, type: 'creative', images: `img-${job}`, enhance: false, ...fromJob(job) },
];
export const PLAN = [
  ...cr('bd138-plinth'), ...cr('bd138-second'), ...cr('bd138-mess'), ...cr('bd138-white'), ...cr('bd138-both'),
  // losers and the no-deal ad off first, so the cap check sees the room
  { id: 'pause-beach', type: 'status', ad_id: '120254486696950730', status: 'PAUSED', why: 'BD-B1 beach house: $45, no sale (kill line)' },
  { id: 'pause-old-plinth', type: 'status', ad_id: '120253076635960730', status: 'PAUSED', why: 'old $89 plinth ad set: no sale beside its $79 twin; resume 5 Jan' },
  // swaps: same ad ids, new pictures and text
  { id: 'swap-a2', type: 'swap', ad_id: '120254486692500730', creative: 'cr-bd138-mess', name: 'BD-A2 Boxing Day $138 anchor: J mess list hook, two covers $79' },
  { id: 'swap-b2', type: 'swap', ad_id: '120254486699520730', creative: 'cr-bd138-second', name: 'BD-B2 Boxing Day: plinth, one cover $69 / two covers $79' },
  { id: 'swap-w1', type: 'swap', ad_id: '120254500545690730', creative: 'cr-bd138-both', name: 'BD-W1 Boxing Day $138 anchor: plinth, both colours, $79' },
  { id: 'swap-w2', type: 'swap', ad_id: '120254500546420730', creative: 'cr-bd138-white', name: 'BD-W2 Boxing Day $138 anchor: Contrast White (ships early Feb), $79' },
  // the $138 twin of the winner, alone
  { id: 'adset-bd-c', type: 'adset', campaign: TESTING_CAMPAIGN, dollars: 20, status: 'ACTIVE', name: 'BD-C · Boxing Day $79 · plinth with $138 struck (pre-order) · AU 24-65', targeting, attribution },
  { id: 'ad-bd138-plinth', type: 'ad', adset: 'adset-bd-c', creative: 'cr-bd138-plinth', name: 'BD-C1 Boxing Day $138 anchor: plinth winner, two covers $79' },
  // the doubling step, on the proven ad set only
  { id: 'double-bd-a', type: 'budget', target: '120254486687290730', dollars: 40, why: 'owner doubling rule: BD-A1 made 6 sales on $28 on 27 Dec' },
];
