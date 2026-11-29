// Runs api/create-checkout.js with Stripe and Supabase faked, and prints what Stripe would receive.
// Nothing is sent anywhere. node tools/site/test-checkout.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tmp = path.join(root, 'api', '.test-create-checkout.mjs');
let src = fs.readFileSync(path.join(root, 'api/create-checkout.js'), 'utf8');
src = src.replace("import Stripe from 'stripe';", "const Stripe = function () { return globalThis.__fakeStripe; };")
  .replace("import { createClient } from '@supabase/supabase-js';", "const createClient = () => globalThis.__fakeSupabase;");
fs.writeFileSync(tmp, src);
let captured = null;
globalThis.__fakeStripe = {
  checkout: { sessions: { create: async p => { captured = p; return { url: 'https://example.test/session' }; } } },
  coupons: { retrieve: async id => ({ id }), create: async c => c },
  promotionCodes: { list: async () => ({ data: [] }) },
};
globalThis.__fakeSupabase = { from: () => ({ select: () => ({ eq: () => ({ limit: async () => ({ data: null, error: { message: 'offline' } }) }), then: undefined }) }) };
process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000';
// stock.js builds its own client at import; give it a dead local address so nothing real is reached
process.env.SUPABASE_URL = process.env.SUPABASE_URL_TEST || 'http://127.0.0.1:9';
process.env.SUPABASE_SERVICE_KEY = 'test';
const { default: handler } = await import('file://' + tmp.split(path.sep).map(encodeURIComponent).join('/') + '?t=' + Date.now());
const run = async items => {
  captured = null; let out = null;
  const res = { status(c) { this.c = c; return this; }, json(j) { out = { code: this.c, ...j }; return this; } };
  await handler({ method: 'POST', body: { items }, headers: {} }, res);
  return { out, captured };
};
const cases = {
  'Front & Back Set (black)': [{ id: 'frontback-midnight-black', qty: 1 }],
  'Twin Set + Rear Seat Cover bought separately': [{ id: 'contrast-white-twin', qty: 1 }, { id: 'rear-seat-cover', qty: 1 }],
  'Rear Seat Cover alone': [{ id: 'rear-seat-cover', qty: 1 }],
  'Twin Set alone': [{ id: 'midnight-black-twin', qty: 1 }],
};
for (const [name, items] of Object.entries(cases)) {
  const { out, captured: c } = await run(items);
  console.log('\n== ' + name);
  if (!c) { console.log('  no session:', JSON.stringify(out)); continue; }
  c.line_items.forEach(l => console.log('  line:', l.price || `${l.price_data.product_data.name} $${l.price_data.unit_amount / 100} | ${l.price_data.product_data.description}`, 'x' + l.quantity));
  console.log('  shipping:', c.shipping_options[0].shipping_rate_data.display_name, '$' + c.shipping_options[0].shipping_rate_data.fixed_amount.amount / 100);
  console.log('  metadata:', JSON.stringify({ preorder: c.metadata.preorder, ships: c.metadata.preorder_ships, split: c.metadata.split, bundle: c.metadata.bundle_discount_aud }));
  console.log('  above Pay:', c.custom_text ? c.custom_text.submit.message : '(none)');
  console.log('  discounts:', JSON.stringify(c.discounts || []));
}
fs.unlinkSync(tmp);
