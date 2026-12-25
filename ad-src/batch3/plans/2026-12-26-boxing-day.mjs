// 26 Dec 2026, owner: "start running ads again for Boxing Day ... use Higgsfield ... use my winning creatives,
// make new creatives ... pre-order ... $50 a day ... if cost per purchase holds under about $10, keep doubling"
// (cap stays $145, so doubling stops at $100). Offer chosen within the owner's "not below about $79": Twin Set $79
// (was $89), Full Car $149 (was $159), to midnight Sun 4 Jan (site and checkout switch back by themselves).
// Owner override of the one-challenger rule for this sale ("run multiple test ads").
//   BD-A ($20): the two proven winners reworked to $79 (plinth artwork, J mess list hook).
//   BD-B ($20): new Higgsfield beach-house photo made from the owner's real plinth photo (product unchanged).
//   The plinth winner itself (ad 120253411570550730) is NOT touched and stays at $10. Total $50.
// Everything is created PAUSED. The status steps at the end run only after the $79 site is live:
//   node ad-src/batch3/apply.mjs ad-src/batch3/plans/2026-12-26-boxing-day.mjs --only on-bd-a,on-bd-b
// Pause by 5 Jan 00:00 (the site reverts to $89 at that moment).
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
import { COPY } from '../copy.mjs';
const TESTING_CAMPAIGN = '120253076635830730';
const targeting = { age_min: 24, age_max: 65, geo_locations: { countries: ['AU'], location_types: ['home', 'recent'] }, targeting_automation: { advantage_audience: 1 } };
const attribution = [{ event_type: 'CLICK_THROUGH', window_days: 7 }];
const fromJob = (job) => ({ primary: COPY[job].primary, headline: COPY[job].headline, description: COPY[job].description, url: COPY[job].url.replace('.html', ''), name: `B3 — ${COPY[job].label} ${today}` });
const ad = (set, job, adName) => [
  { id: `img-${job}`, type: 'images', job },
  { id: `cr-${job}`, type: 'creative', images: `img-${job}`, enhance: false, ...fromJob(job) },
  { id: `ad-${job}`, type: 'ad', adset: set, creative: `cr-${job}`, name: adName },
];
export const PLAN = [
  { id: 'adset-bd-a', type: 'adset', campaign: TESTING_CAMPAIGN, dollars: 20, status: 'PAUSED', name: 'BD-A · Boxing Day $79 · winners reworked (pre-order) · AU 24-65', targeting, attribution },
  ...ad('adset-bd-a', 'bd-plinth', 'BD-A1 Boxing Day: plinth winner, two covers $79 (pre-order)'),
  ...ad('adset-bd-a', 'bd-mess', 'BD-A2 Boxing Day: J mess list hook, two covers $79 (pre-order)'),
  { id: 'adset-bd-b', type: 'adset', campaign: TESTING_CAMPAIGN, dollars: 20, status: 'PAUSED', name: 'BD-B · Boxing Day $79 · new beach house photo (pre-order) · AU 24-65', targeting, attribution },
  ...ad('adset-bd-b', 'bd-beach', 'BD-B1 Boxing Day: beach house, summer is hard on car seats, $79'),
  ...ad('adset-bd-b', 'bd-beach-69', 'BD-B2 Boxing Day: beach house, one is $69 two are $79'),
  { id: 'on-bd-a', type: 'status', ref: 'adset-bd-a', status: 'ACTIVE', why: 'only after the $79 site is live' },
  { id: 'on-bd-b', type: 'status', ref: 'adset-bd-b', status: 'ACTIVE', why: 'only after the $79 site is live' },
];
