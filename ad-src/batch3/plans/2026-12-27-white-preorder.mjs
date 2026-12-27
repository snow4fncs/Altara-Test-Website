// 27 Dec 2026, owner: "make white available for pre-order as well. I've ordered 100 pieces ... maximize pre-orders.
// I need a lot of revenue coming in." Contrast White pre-order ships early February, cap 90 covers on the site.
// BD-W ($20): both colours on the plinth winner photo + a Contrast White pre-order ad. Total $50 -> $70 (cap $145).
// Created PAUSED. Turn on only after the white pre-order site is live:
//   node ad-src/batch3/apply.mjs ad-src/batch3/plans/2026-12-27-white-preorder.mjs --only on-bd-w
// Ends with the sale: end_time 2027-01-05T00:00:00+1100 (set after creation).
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
  { id: 'adset-bd-w', type: 'adset', campaign: TESTING_CAMPAIGN, dollars: 20, status: 'PAUSED', name: 'BD-W · Boxing Day $79 · Contrast White + both colours (pre-order) · AU 24-65', targeting, attribution },
  ...ad('adset-bd-w', 'bd-both', 'BD-W1 Boxing Day: plinth, both colours on pre-order, $79'),
  ...ad('adset-bd-w', 'bd-white', 'BD-W2 Boxing Day: Contrast White on pre-order (ships early Feb), $79'),
  { id: 'on-bd-w', type: 'status', ref: 'adset-bd-w', status: 'ACTIVE', why: 'only after the white pre-order site is live' },
];
