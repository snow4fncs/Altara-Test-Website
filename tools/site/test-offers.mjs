// The two after-purchase offers (api/_offers.js): the $80 Rear Seat Cover add-on and the $10 referral codes.
// Runs the offer library, api/create-checkout.js, api/webhook.js and api/order-ref.js with Stripe, Supabase and
// the email sender faked. Nothing is sent anywhere and no real code or coupon is created.
// node tools/site/test-offers.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.env.NEXT_PUBLIC_SITE_URL = 'https://www.altaradesign.com';
process.env.SUPABASE_URL = 'http://127.0.0.1:9'; process.env.SUPABASE_SERVICE_KEY = 'test';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test'; process.env.RESEND_API_KEY = 'test'; delete process.env.META_CAPI_TOKEN;

const res = []; const ok = (t, p, n = '') => res.push({ test: t, pass: p ? 'OK' : 'FAIL', note: String(n).slice(0, 96) });
const now = () => Math.floor(Date.now() / 1000);
const fileUrl = p => 'file://' + p.split(path.sep).map(encodeURIComponent).join('/') + '?t=' + Date.now();

// ── fakes ──
const world = { sessions: {}, lines: {}, promos: [], coupons: {}, usedAddons: new Set(), created: [], emails: [], saved: [], sessionCreated: null };
const stripeErr = (code, status, message) => Object.assign(new Error(message || code), { raw: { code }, statusCode: status });
const fakeStripe = {
  checkout: { sessions: {
    retrieve: async (id) => { if (!world.sessions[id]) throw stripeErr('resource_missing', 404); return world.sessions[id]; },
    listLineItems: async (id) => ({ data: world.lines[id] || [] }),
    create: async (p) => { world.sessionCreated = p; return { url: 'https://example.test/pay' }; },
  } },
  coupons: {
    retrieve: async (id) => { if (!world.coupons[id]) throw stripeErr('resource_missing', 404); return world.coupons[id]; },
    create: async (c) => { world.coupons[c.id] = c; world.created.push('coupon ' + c.id + ' $' + c.amount_off / 100); return c; },
  },
  promotionCodes: {
    list: async ({ code }) => ({ data: world.promos.filter(p => p.code === code) }),
    create: async (p) => {
      if (world.promos.some(x => x.code === p.code)) throw new Error('A promotion code with code `' + p.code + '` already exists.');
      const pc = { id: 'promo_' + p.code, active: true, code: p.code, coupon: { id: p.coupon, valid: true, amount_off: (world.coupons[p.coupon] || {}).amount_off }, restrictions: p.restrictions || {}, metadata: p.metadata || {}, max_redemptions: p.max_redemptions || null, expires_at: p.expires_at || null };
      world.promos.push(pc); world.created.push('code ' + p.code); return pc;
    },
  },
  webhooks: { constructEvent: () => world.event },
};
const chain = () => { const c = {
  insert: async row => { world.saved.push(row); return { error: null }; },
  select: () => c, eq: () => c, update: () => c, limit: () => c,
  contains: (col, val) => { c._val = val; return c; },
  then: (resolve) => resolve({ data: c._val && [...world.usedAddons].some(id => String(c._val).includes(id)) ? [{ id: 1 }] : [], error: null }),
}; return c; };
const fakeSupabase = { from: () => chain() };
globalThis.__fakeStripe = fakeStripe; globalThis.__fakeSupabase = fakeSupabase;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  if (String(url).includes('api.resend.com')) { world.emails.push(JSON.parse(opts.body)); return { ok: true, status: 200, text: async () => '{"id":"x"}' }; }
  throw new Error('test blocked a network call to ' + url);
};

const TWIN = { description: 'Midnight Black - Twin Set', quantity: 1, amount_total: 8900 };
const paid = (id, lines, extra = {}) => { world.sessions[id] = { id, payment_status: 'paid', payment_intent: 'pi_' + id.slice(-8), created: now() - 86400, amount_subtotal: 8900, amount_total: 8900, currency: 'aud', metadata: {}, customer_details: { email: 'buyer@example.com', name: 'Test Buyer' }, collected_information: { shipping_details: { name: 'Test Buyer', address: { line1: '1 Test St', city: 'Mosman', state: 'NSW', postal_code: '2088', country: 'AU' } } }, ...extra }; world.lines[id] = lines; return world.sessions[id]; };

// ── 1. the offer library ──
const O = await import(fileUrl(path.join(root, 'api/_offers.js')));
paid('cs_test_twin', [TWIN]);
paid('cs_test_old', [TWIN], { created: now() - 8 * 86400 });
paid('cs_test_set', [{ description: 'Front & Back Set · Midnight Black', quantity: 1, amount_total: 16900 }]);
paid('cs_test_withrear', [TWIN, { description: 'Rear Seat Cover', quantity: 1, amount_total: 10900 }]);
paid('cs_test_single', [{ description: 'Midnight Black', quantity: 1, amount_total: 6900 }]);
paid('cs_test_twosingles', [{ description: 'Midnight Black', quantity: 1, amount_total: 6900 }, { description: 'Contrast White', quantity: 1, amount_total: 6900 }]);
paid('cs_test_used', [TWIN]); world.usedAddons.add('cs_test_used');
paid('cs_test_isaddon', [{ description: 'Rear Seat Cover', quantity: 1, amount_total: 8000 }], { metadata: { addon_for: 'cs_test_twin' } });
paid('cs_test_unpaid', [TWIN], { payment_status: 'unpaid' });
const chk = id => O.rearAddonCheck(fakeStripe, fakeSupabase, id);
for (const [id, want] of [['cs_test_twin', 'ok'], ['cs_test_twosingles', 'ok'], ['cs_test_old', 'ended'], ['cs_test_set', 'not_eligible'], ['cs_test_withrear', 'not_eligible'], ['cs_test_single', 'not_eligible'], ['cs_test_used', 'used'], ['cs_test_isaddon', 'is_addon'], ['cs_test_unpaid', 'unpaid'], ['cs_test_missing', 'not_found'], ['not-a-session', 'bad_id']]) {
  const r = await chk(id); ok(`add-on check ${id}: ${want}`, (r.ok ? 'ok' : r.reason) === want, r.ok ? 'ok' : r.reason + ' | ' + r.error);
}
const c1 = O.referralCodeFor('Buyer@Example.com '), c2 = O.referralCodeFor('buyer@example.com');
ok('referral code: same for the same email, any case', c1 === c2 && /^FRIEND[A-Z2-9]{6}$/.test(c1), c1);
ok('referral code: different people get different codes', O.referralCodeFor('other@example.com') !== c1);
world.created = [];
const made = await O.ensureReferralCode(fakeStripe, 'buyer@example.com');
const pc = world.promos.find(p => p.code === made);
ok('referral code: first need creates the $10 coupon and the code, $80 minimum', made === c1 && world.created.join('; ') === `coupon altara-referral-friend-10 $10; code ${c1}` && pc.restrictions.minimum_amount === 8000 && pc.metadata.kind === 'referral' && pc.metadata.referrer === 'buyer@example.com', world.created.join('; '));
world.created = [];
ok('referral code: second need creates nothing', (await O.ensureReferralCode(fakeStripe, 'BUYER@example.com')) === c1 && world.created.length === 0, world.created.join('; '));
ok('referral code: no email, no code', (await O.ensureReferralCode(fakeStripe, '')) === null);

// ── 2. checkout ──
const prep = (file, tmpName) => { let src = fs.readFileSync(path.join(root, file), 'utf8');
  src = src.replace("import Stripe from 'stripe';", 'const Stripe = function () { return globalThis.__fakeStripe; };').replace("import { createClient } from '@supabase/supabase-js';", 'const createClient = () => globalThis.__fakeSupabase;');
  const tmp = path.join(root, 'api', tmpName); fs.writeFileSync(tmp, src); return tmp; };
const { default: checkout } = await import(fileUrl(prep('api/create-checkout.js', '.test-offers-checkout.mjs')));
const post = async body => { world.sessionCreated = null; let out = null; const r = { status(c) { this.c = c; return this; }, json(j) { out = { code: this.c, ...j }; return this; } };
  await checkout({ method: 'POST', body, headers: {} }, r); return { out, p: world.sessionCreated }; };
let r = await post({ addon_for: 'cs_test_twin', items: [{ id: 'midnight-black-twin', qty: 5 }], promo_code: c1 });
const li = r.p && r.p.line_items;
ok('add-on checkout: one Rear Seat Cover at $80, whatever the browser sent', !!li && li.length === 1 && li[0].quantity === 1 && li[0].price_data.unit_amount === 8000 && li[0].price_data.product_data.name === 'Rear Seat Cover', li && JSON.stringify(li[0].price_data.product_data));
ok('add-on checkout: no code field, no code applied, free shipping', r.p && !r.p.allow_promotion_codes && !r.p.discounts && !r.p.metadata.promo_code && r.p.shipping_options[0].shipping_rate_data.fixed_amount.amount === 0 && r.p.after_expiration.recovery.allow_promotion_codes === false);
ok('add-on checkout: tied to the first order, pre-order, email carried over', r.p && r.p.metadata.addon_for === 'cs_test_twin' && r.p.metadata.preorder === 'rear-seat' && r.p.customer_email === 'buyer@example.com' && /Pre-order/.test(r.p.custom_text.submit.message), r.p && r.p.custom_text.submit.message);
r = await post({ addon_for: 'cs_test_old' });
ok('add-on checkout: refused after 7 days, no session made', r.out.code === 409 && /ended/.test(r.out.error) && !r.p, JSON.stringify(r.out));
r = await post({ addon_for: 'cs_test_used' });
ok('add-on checkout: refused when already used', r.out.code === 409 && /already been used/.test(r.out.error) && !r.p, JSON.stringify(r.out));
r = await post({ items: [{ id: 'midnight-black-twin', qty: 1 }] });
ok('ordinary checkout unchanged: Twin Set by its Stripe price, code field on', r.p && typeof r.p.line_items[0].price === 'string' && r.p.allow_promotion_codes === true && r.p.metadata.addon_for === '' && !r.p.metadata.promo_code);
r = await post({ items: [{ id: 'midnight-black-twin', qty: 1 }], promo_code: c1 });
ok('friend checkout: the referral code is applied and named for the webhook', r.p && r.p.discounts[0].promotion_code === 'promo_' + c1 && r.p.metadata.promo_code === c1, r.p && JSON.stringify(r.p.discounts));
r = await post({ items: [{ id: 'midnight-black-twin', qty: 2 }], promo_code: c1 });
ok('friend checkout with a Full Car: bundle and code merged, code still named', r.p && /^altara-combo-19-/.test(r.p.discounts[0].coupon) && r.p.metadata.promo_code === c1, r.p && JSON.stringify(r.p.discounts));
r = await post({ items: [{ id: 'midnight-black', qty: 1 }], promo_code: c1 });
ok('friend checkout under $80: code not applied', r.p && !r.p.discounts && !r.p.metadata.promo_code && r.p.allow_promotion_codes === true);

// ── 3. webhook ──
const hook = await import(fileUrl(prep('api/webhook.js', '.test-offers-webhook.mjs')));
const deliver = async session => { world.event = { type: 'checkout.session.completed', data: { object: session } }; world.emails = []; world.saved = []; world.created = [];
  const rq = { method: 'POST', headers: { 'stripe-signature': 'x' }, on: (e, f) => { if (e === 'data') f(Buffer.from('{}')); if (e === 'end') f(); } };
  await hook.default(rq, { status() { return this; }, send() { return this; }, json() { return this; }, end() { return this; } }); };
await deliver(world.sessions['cs_test_twin']);
let mail = world.emails.find(e => /Order confirmed/.test(e.subject));
ok('order email (Twin Set): offers the Rear Seat Cover for $80 with its link', !!mail && /Add the back seat/.test(mail.html) && /\$80/.test(mail.html) && /instead of \$109/.test(mail.html) && mail.html.includes('product-rear-seat-cover.html?addon=cs_test_twin'), mail && mail.subject);
ok('order email (Twin Set): carries the buyer\'s own referral link', !!mail && mail.html.includes('https://www.altaradesign.com/?ref=' + c1) && /Give \$10, get \$10/.test(mail.html));
ok('order email (Twin Set): no em dash, no reward sent', !!mail && !/—/.test(mail.html.replace(/&mdash;/g, '—')) && world.emails.length === 1, world.emails.map(e => e.subject).join(' | '));
await deliver(world.sessions['cs_test_set']);
mail = world.emails.find(e => /Order confirmed/.test(e.subject));
ok('order email (Front & Back Set): no add-on offer, referral link still there', !!mail && !/Add the back seat/.test(mail.html) && /\?ref=FRIEND/.test(mail.html));
await deliver(paid('cs_test_addonorder', [{ description: 'Rear Seat Cover', quantity: 1, amount_total: 8000 }], { amount_subtotal: 8000, amount_total: 8000, metadata: { addon_for: 'cs_test_twin', preorder: 'rear-seat', preorder_ships: 'end of December' } }));
const row = world.saved[0] && world.saved[0].items[0];
ok('add-on order saved: a Rear Seat Cover pre-order that names the first order', !!row && row.name === 'Rear Seat Cover' && row.price === 80 && row.preorder === true && row.addon_for === 'cs_test_twin', JSON.stringify(row));
ok('add-on order email: no second add-on offer', !/Add the back seat/.test((world.emails[0] || {}).html || 'Add the back seat'));
// a friend orders with the buyer's code
const friend = paid('cs_test_friend', [TWIN], { amount_total: 7900, metadata: { promo_code: c1 }, customer_details: { email: 'friend@example.com', name: 'A Friend' } });
await deliver(friend);
const thanks = world.emails.find(e => /A friend used your link/.test(e.subject));
const rewardCode = world.promos.find(p => /^THANKS/.test(p.code));
ok('friend order: the referrer is emailed a $10 code', !!thanks && thanks.to === 'buyer@example.com' && !!rewardCode && thanks.html.includes(rewardCode.code) && /\$10 off/.test(thanks.html), thanks && thanks.subject);
ok('friend order: the reward is one use and expires in 180 days', !!rewardCode && rewardCode.max_redemptions === 1 && Math.abs(rewardCode.expires_at - (now() + 180 * 86400)) < 60 && rewardCode.coupon.id === 'altara-referral-reward-10' && world.coupons['altara-referral-reward-10'].amount_off === 1000);
ok('friend order: the friend gets their own link too', world.emails.some(e => /Order confirmed/.test(e.subject) && e.to === 'friend@example.com' && e.html.includes('?ref=' + O.referralCodeFor('friend@example.com'))));
const before = world.promos.length; await deliver(friend);
ok('friend order delivered twice by Stripe: no second reward', world.promos.length === before && !world.emails.some(e => /A friend used your link/.test(e.subject)), world.emails.map(e => e.subject).join(' | '));
await deliver(paid('cs_test_self', [TWIN], { metadata: { promo_code: c1 } }));
ok('own code on own order: no reward', !world.emails.some(e => /A friend used your link/.test(e.subject)));
world.promos.push({ id: 'promo_PHOTO10', active: true, code: 'PHOTO10', coupon: { valid: true, amount_off: 1000 }, restrictions: {}, metadata: {} });
await deliver(paid('cs_test_othercode', [TWIN], { metadata: { promo_code: 'PHOTO10' }, customer_details: { email: 'third@example.com', name: 'Third' } }));
ok('an ordinary code: no reward', !world.emails.some(e => /A friend used your link/.test(e.subject)));

// ── 4. order lookup for the thank-you page ──
const { default: orderRef } = await import(fileUrl(prep('api/order-ref.js', '.test-offers-orderref.mjs')));
const get = async id => { let out = null; const rs = { status(c) { this.c = c; return this; }, json(j) { out = j; return this; }, setHeader() {} }; await orderRef({ method: 'GET', query: { session_id: id } }, rs); return out; };
world.usedAddons.add('cs_test_twin');   // its add-on was bought above
let j = await get('cs_test_twosingles');
ok('thank-you data (two front covers): reference, referral link and the $80 offer', /^ALT-/.test(j.ref) && j.referral && j.referral.code === c1 && j.rear_offer && j.rear_offer.price === 80 && j.rear_offer.was === 109, JSON.stringify(j).slice(0, 96));
j = await get('cs_test_twin'); ok('thank-you data: no offer once the add-on has been bought', !!j.ref && !j.rear_offer && !!j.referral);
j = await get('cs_test_old'); ok('thank-you data: no offer after 7 days', !!j.ref && !j.rear_offer);
j = await get('cs_test_set'); ok('thank-you data: no offer on a Front & Back Set', !!j.ref && !j.rear_offer);

globalThis.fetch = realFetch;
console.table(res); console.log(res.filter(x => x.pass === 'FAIL').length, 'failures');
