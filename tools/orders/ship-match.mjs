// Match AusPost labels to unshipped paid orders on FULL NAME + POSTCODE (rule-shipping-match-discipline),
// then mark them shipped through /api/fulfilment (which sends the tracking email).
// usage: node tools/orders/ship-match.mjs labels.json          (dry run: prints the pairings)
//        node tools/orders/ship-match.mjs labels.json --apply  (ships the clean matches only)
// labels.json: [{ "name": "Full Name", "postcode": "2570", "tracking": "997..." }, ...]
import fs from 'fs';
const env = Object.fromEntries(fs.readFileSync('.env', 'utf8').split('\n').filter(l => l.includes('=')).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }));
const U = env.SUPABASE_URL, K = env.SUPABASE_SERVICE_KEY;
const labels = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const apply = process.argv.includes('--apply');
const norm = s => String(s || '').normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const r = await fetch(U + '/rest/v1/orders?select=id,created_at,customer_name,shipping_address,items,tracking_number,shipped_at&status=eq.paid&shipped_at=is.null&limit=1000', { headers: { apikey: K, Authorization: 'Bearer ' + K } });
if (!r.ok) throw new Error('read failed ' + r.status);
const orders = await r.json();
// A pre-order line is held only while its colour has not landed (live stock band not ok/low).
const lv = await fetch('https://www.altaradesign.com/api/stock-level').then(x => x.ok ? x.json() : {}).catch(() => ({}));
const heldLine = it => { if (!it.preorder) return false; const sku = /contrast/i.test(it.name) ? 'contrast-white' : /midnight/i.test(it.name) ? 'midnight-black' : null; const st = sku && lv[sku] && lv[sku].status; return !(st === 'ok' || st === 'low'); };
// A front cover pre-order still waiting holds the whole order (it ships together, at the later date when two colours
// are on pre-order); only the Rear Seat Cover goes on its own in a second parcel. Same rule as the packing console.
const frontHeld = o => (o.items || []).some(i => !i.sent_at && !/rear/i.test(i.name || '') && heldLine(i));
let cur = null;
const held = it => (cur && frontHeld(cur) && !it.sent_at) || heldLine(it);

const plan = [], skipped = [];
for (const l of labels) {
  const hits = orders.filter(o => norm(o.customer_name) === norm(l.name) && String(o.shipping_address?.postal_code || '').trim() === l.postcode);
  if (hits.length !== 1) { skipped.push(l.name + ' ' + l.postcode + ': ' + hits.length + ' matching unshipped orders'); continue; }
  const o = hits[0]; cur = o;
  const preorder = (o.items || []).some(held);
  // Split shipping (Front & Back Set, or front covers bought with a Rear Seat Cover): the in-stock lines go now
  // with this label through 'ship_part'; the order stays open for the pre-order line. An order whose in-stock
  // lines have already gone, or that is all pre-order, is skipped.
  const ready = (o.items || []).filter(i => !i.sent_at && !held(i));
  const part = preorder && ready.length > 0;
  if (preorder && !part) { skipped.push(l.name + ' ' + l.postcode + ': only pre-order lines are left on this order'); continue; }
  plan.push({ o, l, part });
  console.log((part ? 'PART  ' : 'MATCH ') + o.customer_name + ' | ' + (o.shipping_address?.city || '') + ' ' + o.shipping_address?.postal_code + ' | ' + (part ? 'now: ' + ready.map(i => i.qty + 'x ' + i.name).join(', ') + ' | later: ' + (o.items || []).filter(held).map(i => i.name).join(', ') : (o.items || []).map(i => i.qty + 'x ' + i.name).join(', ')) + ' | ' + o.id.slice(0, 8) + ' -> ' + l.tracking);
}
for (const s of skipped) console.log('SKIP  ' + s);
cur = null;
const left = orders.filter(o => !plan.some(p => p.o.id === o.id) && !frontHeld(o) && (o.items || []).some(i => !i.sent_at && !heldLine(i)));
console.log('in-stock orders still unshipped after this: ' + left.length + (left.length ? ' (' + left.map(o => o.customer_name + ' ' + o.shipping_address?.postal_code).join('; ') + ')' : ''));

if (apply) for (const { o, l, part } of plan) {
  const res = await fetch('https://www.altaradesign.com/api/fulfilment', { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': env.ADMIN_TOKEN }, body: JSON.stringify({ action: part ? 'ship_part' : 'ship', id: o.id, tracking_number: l.tracking, carrier: 'Australia Post' }) });
  console.log((part ? 'SHIP PART ' : 'SHIP ') + o.customer_name + ': ' + res.status + ' ' + await res.text());
}
