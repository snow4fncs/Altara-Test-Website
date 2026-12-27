import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

// Same fail-closed admin check as the fulfilment console.
function isAdmin(req) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return false;
  const a = Buffer.from(String(req.headers['x-admin-token'] || ''));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const SKUS = { 'midnight-black': 'Midnight Black', 'contrast-white': 'Contrast White' };
const KINDS = ['received', 'incoming', 'adjust'];
const MISSING_TABLE = '42P01';
// Below this many covers on hand a colour is flagged low (10 Twin Sets).
export const LOW_UNITS = 20;

// Order lines carry only a name, so colour and units per line are read from it.
export function lineSku(name) { return /contrast/i.test(name) ? 'contrast-white' : /midnight/i.test(name) ? 'midnight-black' : null; }
export function lineUnits(name) { return /full\s*car/i.test(name) ? 4 : /twin/i.test(name) ? 2 : 1; }

export function summarise(orders, movements) {
  const now = Date.now(), d30 = now - 30 * 86400000;
  const out = {};
  for (const sku of Object.keys(SKUS)) out[sku] = { sku, label: SKUS[sku], sold: 0, sold_30d: 0, received: 0, incoming: 0, remaining: 0, days_cover: null, low: false };
  for (const o of orders) for (const it of o.items || []) {
    const sku = lineSku(it.name); if (!sku) continue;
    const u = lineUnits(it.name) * (it.qty || 1);
    out[sku].sold += u;
    if (new Date(o.created_at).getTime() >= d30) out[sku].sold_30d += u;
  }
  for (const m of movements) {
    if (!out[m.sku]) continue;
    if (m.kind === 'incoming') out[m.sku].incoming += m.qty;
    else out[m.sku].received += m.qty;
  }
  for (const s of Object.values(out)) {
    s.remaining = s.received - s.sold;
    const rate = s.sold_30d / 30;
    s.days_cover = rate > 0 ? Math.max(0, Math.floor(s.remaining / rate)) : null;
    s.low = s.remaining <= LOW_UNITS;
  }
  return out;
}

// Public, coarse stock signal for the product pages (served at /api/stock-level by a rewrite in
// vercel.json, so it does not count as another serverless function). A band, never the exact count.
const LOW_AT = 60;
// 9 Dec 2026: the owner has reordered 400 Midnight Black covers, landing mid-January.
// 27 Dec 2026: the owner has ordered 100 Contrast White covers, shipping end of January to early February; the
// later, safe date is the one said. ('none' = no date line on the page, for a colour with nothing on order.)
const RESTOCK = { 'midnight-black': 'mid-January', 'contrast-white': 'early February' };  // edit when the supplier confirms
// Pre-orders: a sold-out colour keeps selling against the incoming batch, with the ship date said
// plainly everywhere (page, cart, Stripe, email, console). `cap` is how many covers may be pre-sold
// before the colour falls back to plain sold-out, so a late shipment never over-promises.
// The date reads as a label ("Ships end of November"); sentences add "at the" in front themselves.
// cap 300 of the 400-cover batch (16 Nov 2026): 114 were pre-sold against the old cap of 150, which
// would have flipped the page to sold out within days while pre-order ads were still running. Keep
// it under the batch size, so there is always a margin for miscounts and seconds.
// 25 Nov 2026: the 400-cover batch landed and was booked as received, so pre-orders are off. Turn
// back on (with a supplier-confirmed date) only for the next batch.
// 9 Dec 2026: on again for the 400-cover batch landing mid-January (owner: "when stock runs out, make the
// website automatically pre-order ... ship around mid-January"). Nothing changes while black is in stock; the
// moment fewer than two covers remain, every page, the cart, checkout and the emails switch to pre-order by
// themselves. cap 300 of 400, as before. Turn off when the batch is booked as received.
// 27 Dec 2026: Contrast White sells as a pre-order too, against the 100-cover batch (owner: "make white available for
// pre-order as well. I've ordered 100 pieces"). Ships early February (supplier said end of January to early
// February). cap 90 of 100, the same margin for miscounts. Turn off when that batch is booked as received.
export const PREORDER = {
  'midnight-black': { on: true, ships: 'mid-January', cap: 300 },
  'contrast-white': { on: true, ships: 'early February', cap: 90 },
};
// Orders ship-date labels ("mid-January", "end of January", "early February") so that when one order holds
// pre-orders from two batches, the later date governs. Months are counted forward from the current month, so
// January after December reads as later. A label with no month sorts first.
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
export function shipsRank(label, now = Date.now()) {
  const s = String(label || '').toLowerCase();
  const m = MONTHS.findIndex(x => s.includes(x));
  if (m < 0) return -1;
  const cur = new Date(now).getMonth();
  const phase = /early|start|beginning/.test(s) ? 0 : /end|late/.test(s) ? 2 : 1;
  return ((m - cur + 12) % 12) * 3 + phase;
}
export function laterShips(a, b) { return !a ? (b || '') : !b ? a : shipsRank(b) > shipsRank(a) ? b : a; }
export function preorderFor(sku, remaining) {
  const p = PREORDER[sku];
  return p && p.on && remaining > -p.cap ? p : null;
}
const band = n => Math.ceil(Math.max(n, 1) / 25) * 25;
async function publicLevel(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const [{ data: orders, error: oErr }, { data: movements, error: mErr }] = await Promise.all([
      supabase.from('orders').select('items, created_at, status').eq('status', 'paid').limit(2000),
      supabase.from('stock_movements').select('*'),
    ]);
    // A failed read must never look like an empty stock ledger: with no "received" rows every
    // colour reads as sold out and the site badges both. Say nothing instead, and don't cache it.
    if (oErr || mErr || !Array.isArray(orders) || !Array.isArray(movements) || !movements.length) {
      console.error('stock-level read failed or empty ledger:', (oErr || mErr || {}).message || 'no rows');
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({});
    }
    const s = summarise(orders, movements);
    const out = {};
    for (const [sku, v] of Object.entries(s)) {
      // Fewer than two covers cannot make a Twin Set, so the colour is treated as sold out.
      const pre = v.remaining < 2 ? preorderFor(sku, v.remaining) : null;
      out[sku] = pre ? { status: 'preorder', ships: pre.ships, restock: RESTOCK[sku] || pre.ships }
        : v.remaining < 2 ? { status: 'out', restock: RESTOCK[sku] || 'soon' }
        : v.remaining <= LOW_AT ? { status: 'low', under: band(v.remaining) } : { status: 'ok' };
    }
    res.setHeader('Cache-Control', 'public, max-age=120');
    return res.status(200).json(out);
  } catch (err) { console.error('stock-level error:', err.message); return res.status(200).json({}); }
}

export default async function handler(req, res) {
  if (req.query && req.query.public === '1') return publicLevel(req, res);
  if (!isAdmin(req)) return res.status(401).json({ error: 'Admin token required' });

  if (req.method === 'GET') {
    const { data: orders, error: oErr } = await supabase.from('orders')
      .select('items, created_at, status').eq('status', 'paid').limit(2000);
    if (oErr) { console.error('stock: orders read', oErr); return res.status(500).json({ error: 'Could not read orders' }); }
    let { data: movements, error: mErr } = await supabase.from('stock_movements')
      .select('*').order('created_at', { ascending: false });
    let migration_required = false;
    if (mErr && mErr.code === MISSING_TABLE) { migration_required = true; movements = []; }
    else if (mErr) { console.error('stock: movements read', mErr); return res.status(500).json({ error: 'Could not read stock movements' }); }
    return res.status(200).json({ summary: summarise(orders || [], movements), movements, migration_required, low_units: LOW_UNITS });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { action, id } = req.body || {};

  if (action === 'add') {
    const { sku, kind, note, expected_at } = req.body;
    const qty = Math.trunc(Number(req.body.qty));
    if (!SKUS[sku]) return res.status(400).json({ error: 'Choose a colour' });
    if (!KINDS.includes(kind)) return res.status(400).json({ error: 'Choose a type' });
    if (!Number.isFinite(qty) || qty === 0 || Math.abs(qty) > 100000) return res.status(400).json({ error: 'Enter a quantity in covers' });
    if (kind !== 'adjust' && qty < 0) return res.status(400).json({ error: 'Received and incoming quantities must be positive' });
    const row = { sku, kind, qty, note: String(note || '').slice(0, 200) || null, expected_at: kind === 'incoming' && expected_at ? expected_at : null };
    const { data, error } = await supabase.from('stock_movements').insert(row).select().single();
    if (error && error.code === MISSING_TABLE) return res.status(409).json({ error: 'Run supabase-stock.sql in Supabase first', migration_required: true });
    if (error) { console.error('stock: insert', error); return res.status(500).json({ error: 'Could not save' }); }
    return res.status(200).json({ success: true, movement: data });
  }

  if (action === 'receive') {
    if (!id) return res.status(400).json({ error: 'id is required' });
    const { data, error } = await supabase.from('stock_movements')
      .update({ kind: 'received', received_at: new Date().toISOString() }).eq('id', id).eq('kind', 'incoming').select().single();
    if (error) { console.error('stock: receive', error); return res.status(500).json({ error: 'Could not mark received' }); }
    if (!data) return res.status(404).json({ error: 'No incoming order with that id' });
    return res.status(200).json({ success: true, movement: data });
  }

  if (action === 'delete') {
    if (!id) return res.status(400).json({ error: 'id is required' });
    const { error } = await supabase.from('stock_movements').delete().eq('id', id);
    if (error) { console.error('stock: delete', error); return res.status(500).json({ error: 'Could not delete' }); }
    return res.status(200).json({ success: true });
  }

  return res.status(400).json({ error: 'Unknown action' });
}
