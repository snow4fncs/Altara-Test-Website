// Runs api/webhook.js on a fake paid Front & Back Set session with Stripe, Supabase and email faked.
// Prints the order row that would be saved and the order email text. Nothing is sent. node tools/site/test-webhook.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tmp = path.join(root, 'api', '.test-webhook.mjs');
let src = fs.readFileSync(path.join(root, 'api/webhook.js'), 'utf8');
src = src.replace(/import Stripe from 'stripe';/, "const Stripe = function () { return globalThis.__fakeStripe; };")
  .replace(/import \{ createClient \} from '@supabase\/supabase-js';/, "const createClient = () => globalThis.__fakeSupabase;");
fs.writeFileSync(tmp, src);
let saved = null;
const session = { id: 'cs_test', payment_intent: 'pi_test123456', amount_subtotal: 16900, amount_total: 16900, currency: 'aud',
  metadata: { preorder: 'rear-seat', preorder_ships: 'end of December', split: '1' },
  customer_details: { email: 'test@example.com', name: 'Test Buyer' },
  collected_information: { shipping_details: { name: 'Test Buyer', address: { line1: '1 Test St', city: 'Mosman', state: 'NSW', postal_code: '2088', country: 'AU' } } } };
globalThis.__fakeStripe = {
  webhooks: { constructEvent: () => ({ type: 'checkout.session.completed', data: { object: session } }) },
  checkout: { sessions: { listLineItems: async () => ({ data: [{ description: 'Front & Back Set · Midnight Black', quantity: 1, amount_total: 16900 }] }) } },
};
const chain = { insert: async row => { saved = row; return { error: null }; }, select: () => chain, eq: () => chain, update: () => chain, single: async () => ({ data: null }), then: r => r({ data: [], error: null }) };
globalThis.__fakeSupabase = { from: () => chain };
process.env.SUPABASE_URL = 'http://127.0.0.1:9'; process.env.SUPABASE_SERVICE_KEY = 'test';
delete process.env.RESEND_API_KEY; delete process.env.META_CAPI_TOKEN;
const mod = await import('file://' + tmp.split(path.sep).map(encodeURIComponent).join('/') + '?t=' + Date.now());
const res = { status() { return this; }, send() { return this; }, json() { return this; }, setHeader() {} };
const req = { method: 'POST', headers: { 'stripe-signature': 'x' }, body: Buffer.from('{}'), on: (e, f) => { if (e === 'data') f(Buffer.from('{}')); if (e === 'end') f(); }, [Symbol.asyncIterator]: async function* () { yield Buffer.from('{}'); } };
try { await mod.default(req, res); } catch (e) { console.log('handler stopped after saving:', e.message); }
console.log('saved items:', JSON.stringify(saved && saved.items, null, 1));
const html = mod.orderEmailHtml({ first: 'Test', ref: 'ALT-TEST', items: saved.items, subtotal: 169, shipping: 0, total: 169, address: null, recipient: 'Test', preorderShips: 'end of December', split: true });
console.log('email says:', html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').match(/Your front covers ship now[^.]*\.[^.]*\.[^.]*\./)?.[0]);
fs.unlinkSync(tmp);
