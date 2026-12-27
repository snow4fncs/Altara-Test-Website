import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { shippedEmailHtml, reviewRequestEmailHtml, repeatOfferEmailHtml, sendEmail, esc } from './_emails.js';
import { orderRef } from './_ref.js';
import Stripe from 'stripe';
import { ensureReferralCode, referralLink } from './_offers.js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

// Same fail-closed pattern as the review queue: no ADMIN_TOKEN set means this
// endpoint is unusable rather than open.
function isAdmin(req) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return false;
  const a = Buffer.from(String(req.headers['x-admin-token'] || ''));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// How long after dispatch a review request unlocks. Long enough that the
// customer has actually used the thing, short enough that the purchase is
// still fresh in mind.
const REVIEW_UNLOCK_DAYS = 5;

const orderRefFrom = o => orderRef(o.stripe_payment_intent, o.items);

// A customer email must never carry a junk tracking link. Carriers here use
// 8-40 letters/digits (AusPost: 99722... or R...; Sendle/Aramex similar);
// anything else is a typo and the whole action is refused before any email.
const cleanTracking = s => String(s || '').replace(/\s+/g, '');
const looksLikeTracking = s => /^[A-Za-z0-9-]{8,40}$/.test(s);
const firstName = name => (String(name || '').trim().split(/\s+/)[0] || 'there');

// Australia Post is the default; the link shape is carrier-specific.
function trackUrl(carrier, number) {
  const n = encodeURIComponent(number);
  if (/sendle/i.test(carrier)) return `https://track.sendle.com/tracking?ref=${n}`;
  if (/aramex|fastway/i.test(carrier)) return `https://www.aramex.com.au/tools/track/?l=${n}`;
  if (/couriers\s*please/i.test(carrier)) return `https://www.couriersplease.com.au/tools-track/no/${n}`;
  return `https://auspost.com.au/mypost/track/search?id=${n}`;
}

const COLS = 'id, created_at, customer_email, customer_name, shipping_address, items, total, currency, status, stripe_payment_intent, tracking_number, carrier, shipped_at, shipped_email_at, label_printed_at, review_email_at, repeat_email_at';

// The shipped_email_at column ships in a migration (supabase-shipped-email.sql).
// Until it is run, orders must still be served and updated - just without the
// emailed-state - rather than 500ing the console.
const MISSING_COLUMN = '42703';
const COLS_NO_LABEL = COLS.replace(' label_printed_at,', '');
const COLS_LEGACY = COLS_NO_LABEL.replace(' shipped_email_at,', '');
async function stampShippedEmail(id) {
  const { error } = await supabase.from('orders')
    .update({ shipped_email_at: new Date().toISOString() }).eq('id', id);
  if (error && error.code !== MISSING_COLUMN) console.error('shipped_email_at stamp error:', error);
}

// Repeat offer goes out this many days after dispatch when sent by the daily
// job: long enough to have used the cover, soon enough to still be top of mind.
const REPEAT_OFFER_DAYS = 14;

async function sendRepeatOffers({ minDays, limit, code, discountLabel }) {
  const cutoff = new Date(Date.now() - minDays * 86400000).toISOString();
  const { data, error } = await supabase
    .from('orders').select('id, customer_email, customer_name, repeat_email_at, shipped_at')
    .eq('status', 'paid').is('repeat_email_at', null).not('shipped_at', 'is', null)
    .lte('shipped_at', cutoff).order('shipped_at', { ascending: true });
  if (error) { console.error('repeat_offer load error:', error); return { error: 'Could not load buyers' }; }

  // One email per person, not per order - repeat customers exist.
  const seen = new Set(); const targets = [];
  for (const o of data || []) {
    const key = String(o.customer_email || '').toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key); targets.push(o);
  }
  const batch = targets.slice(0, limit);

  let sent = 0;
  for (const o of batch) {
    const r = await sendEmail({
      to: o.customer_email,
      subject: 'Cover the back seats too',
      html: repeatOfferEmailHtml({ first: firstName(o.customer_name), code, discountLabel }),
      tag: 'repeat_offer',
    });
    if (r.sent) {
      sent++;
      await supabase.from('orders').update({ repeat_email_at: new Date().toISOString() })
        .ilike('customer_email', o.customer_email);
    }
  }
  return { recipients: batch.length, sent, remaining: targets.length - batch.length };
}

async function sendDueReviewRequests({ limit }) {
  const cutoff = new Date(Date.now() - REVIEW_UNLOCK_DAYS * 86400000).toISOString();
  const { data, error } = await supabase
    .from('orders').select('id, customer_email, customer_name, stripe_payment_intent, shipped_at, items, shipping_address')
    .eq('status', 'paid').is('review_email_at', null).not('shipped_at', 'is', null)
    .lte('shipped_at', cutoff).order('shipped_at', { ascending: true }).limit(limit);
  if (error) { console.error('review due load error:', error); return { error: 'Could not load orders' }; }
  // Australia Post gives us no delivery scan to work from, so this is the typical Parcel Post
  // transit time from Sydney for each state plus ten days of use before we ask for a review.
  const REVIEW_DAYS_BY_STATE = { NSW: 12, ACT: 12, VIC: 13, QLD: 14, SA: 14, TAS: 15, WA: 18, NT: 18 };
  const dueFor = o => { const st = String((o.shipping_address || {}).state || '').toUpperCase(); return REVIEW_DAYS_BY_STATE[st] || 9; };

  const { data: reviewRows } = await supabase.from('reviews').select('email');
  const reviewed = new Set((reviewRows || []).map(r => String(r.email || '').toLowerCase()));

  let sent = 0, skipped = 0;
  for (const o of data || []) {
    const key = String(o.customer_email || '').toLowerCase();
    if (!key || reviewed.has(key)) { skipped++; continue; }
    if (new Date(o.shipped_at).getTime() > Date.now() - dueFor(o) * 86400000) { skipped++; continue; }  // not there yet
    const r = await sendEmail({
      to: o.customer_email,
      subject: "How's your Altara cover holding up?",
      html: reviewRequestEmailHtml({ first: firstName(o.customer_name), ref: orderRefFrom(o) }),
      tag: 'review_request',
    });
    if (r.sent) {
      sent++;
      await supabase.from('orders').update({ review_email_at: new Date().toISOString() }).eq('id', o.id);
    }
  }
  return { due: (data || []).length, sent, skipped_already_reviewed: skipped };
}

// ── pre-order notice: one email to every paid, unshipped pre-order ──
// For updates the owner approves word for word (a delay, a confirmed ship date). The text comes in
// the request; paragraphs may use {first}, {phrase} ("the Midnight Black Twin Set", "two Midnight
// Black Twin Sets", "the Midnight Black cover") and {it} ("it" or "they"). dry: true returns who
// would get it and sends nothing. sku limits it to one batch's pre-orders. One Resend batch call with an idempotency key, so a retry never
// double-sends, plus a copy to the shop inbox as the record of exactly what customers received.
function greetName(raw) {
  let t = String(raw || '').trim().split(/\s+/)[0] || '';
  if (t.includes('@')) t = t.split('@')[0].split(/[._-]/)[0];
  t = t.replace(/[^A-Za-z'-]/g, '');
  // Junk in the name field ("8", "MR", keyboard mash) gets a plain "there".
  if (t.length < 2 || /^(mr|mrs|ms|miss|dr|mx)$/i.test(t) || !/[aeiouy]/i.test(t)) return 'there';
  if (t === t.toUpperCase() || t === t.toLowerCase()) t = t[0].toUpperCase() + t.slice(1).toLowerCase();
  return t;
}
function preorderPhrase(items) {
  const pre = (items || []).filter(i => i.preorder);
  const units = list => list.reduce((s, i) => s + (i.qty || 1), 0);
  const twins = units(pre.filter(i => /twin/i.test(i.name || '')));
  const fulls = units(pre.filter(i => /full\s*car/i.test(i.name || '')));
  const singles = units(pre.filter(i => !/twin|full\s*car/i.test(i.name || '')));
  // The colour comes from the pre-ordered lines (Midnight Black or, from 27 Dec 2026, Contrast White too).
  const white = pre.some(i => /contrast|white/i.test(i.name || '')), black = pre.some(i => /midnight|black/i.test(i.name || ''));
  if (white && black) return { phrase: 'your Midnight Black and Contrast White order', it: 'it', unusual: true };
  const c = white ? 'Contrast White' : 'Midnight Black';
  if (twins === 1 && !singles && !fulls) return { phrase: `the ${c} Twin Set`, it: 'it' };
  if (twins === 2 && !singles && !fulls) return { phrase: `two ${c} Twin Sets`, it: 'they' };
  if (!twins && singles === 1 && !fulls) return { phrase: `the ${c} cover`, it: 'it' };
  return { phrase: `your ${c} order`, it: 'it', unusual: true };
}
function noticeHtml(subject, preheader, paras) {
  const body = paras.map((t, i) => `<p style="margin:0 0 ${i === paras.length - 2 ? 22 : 16}px;">${esc(t)}</p>`).join('\n');
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#F4F1EA;">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>` : ''}
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#F4F1EA;padding:40px 16px;">
<tr><td align="center">
<table width="540" cellpadding="0" cellspacing="0" role="presentation" style="max-width:540px;width:100%;background:#FFFFFF;border:1px solid #E6E1D6;">
<tr><td style="padding:36px 40px 4px;font-family:Georgia,'Times New Roman',serif;font-size:13px;letter-spacing:0.32em;text-transform:uppercase;color:#151719;">Altara</td></tr>
<tr><td style="padding:20px 40px 12px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#151719;">
${body}
</td></tr>
<tr><td style="padding:20px 40px 30px;border-top:1px solid #EFEBE3;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:11px;line-height:1.6;color:#5E6873;">Altara &middot; <a href="https://www.altaradesign.com" style="color:#5E6873;">altaradesign.com</a> &middot; Questions? Reply to this email or write to hello@altaradesign.com</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}
async function preorderNotice(b) {
  const subject = String(b.subject || '').trim();
  const paragraphs = Array.isArray(b.paragraphs) ? b.paragraphs.map(p => String(p || '').trim()).filter(Boolean) : [];
  if (!subject || subject.length > 150 || !paragraphs.length || paragraphs.length > 12 || paragraphs.some(p => p.length > 1500)) {
    return { status: 400, json: { error: 'subject and 1-12 paragraphs are required' } };
  }
  const { data, error } = await supabase.from('orders')
    .select('id, created_at, customer_email, customer_name, items, shipped_at, tracking_number')
    .eq('status', 'paid').is('shipped_at', null).order('created_at', { ascending: true }).limit(1000);
  if (error) { console.error('preorder_notice query error:', error); return { status: 500, json: { error: 'Could not load orders' } }; }

  const skuRe = { 'midnight-black': /midnight|black/i, 'contrast-white': /contrast|white/i, 'rear-seat': /rear/i }[String(b.sku || '')] || null;
  const seen = new Set();
  const list = [];
  for (const o of data || []) {
    if (o.tracking_number || !(o.items || []).some(i => i.preorder)) continue;
    // b.sku ('midnight-black', 'contrast-white' or 'rear-seat') keeps a notice about one batch to that batch's
    // customers: two colours are on pre-order at once from 27 Dec 2026, landing at different times.
    if (skuRe && !(o.items || []).some(i => i.preorder && !i.sent_at && skuRe.test(String(i.name || '')) && (b.sku === 'rear-seat' || !/rear/i.test(String(i.name || ''))))) continue;
    const to = String(o.customer_email || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to) || seen.has(to.toLowerCase())) continue;
    seen.add(to.toLowerCase());
    const first = greetName(o.customer_name);
    const p = preorderPhrase(o.items);
    const fill = s => s.replace(/\{first\}/g, first).replace(/\{phrase\}/g, p.phrase).replace(/\{it\}/g, p.it);
    list.push({ to, first, phrase: p.phrase, unusual: !!p.unusual, paras: paragraphs.map(fill) });
  }
  const mask = e => e.slice(0, 2) + '***@' + e.split('@')[1];
  const preheader = String(b.preheader || '').trim();
  if (b.dry) {
    return { status: 200, json: { success: true, dry: true, count: list.length,
      recipients: list.map(r => ({ first: r.first, phrase: r.phrase, email: mask(r.to), unusual: r.unusual })),
      sample_text: list[0] ? list[0].paras.join('\n\n') : '' } };
  }
  if (!process.env.RESEND_API_KEY) return { status: 500, json: { error: 'RESEND_API_KEY not set' } };

  const from = 'Altara <hello@altaradesign.com>', reply_to = 'hello@altaradesign.com';
  const msgs = list.map(r => ({ from, reply_to, to: [r.to], subject, html: noticeHtml(subject, preheader, r.paras), text: r.paras.join('\n\n') }));
  const sample = paragraphs.map(s => s.replace(/\{first\}/g, 'there').replace(/\{phrase\}/g, 'the Midnight Black Twin Set').replace(/\{it\}/g, 'it'));
  msgs.push({ from, reply_to, to: [String(b.copy_to || 'hello@altaradesign.com')], subject: `[Copy: sent to ${list.length} pre-order customers] ${subject}`,
    html: noticeHtml(subject, preheader, sample), text: sample.join('\n\n') });

  const ids = [], failures = [];
  for (let i = 0; i < msgs.length; i += 100) {
    const headers = { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' };
    if (b.idempotency_key) headers['Idempotency-Key'] = `${String(b.idempotency_key).slice(0, 200)}-${i / 100}`;
    const r = await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers, body: JSON.stringify(msgs.slice(i, i + 100)) });
    const t = await r.text();
    if (!r.ok) { console.error('preorder_notice Resend', r.status, t); failures.push({ batch: i / 100, status: r.status, body: t.slice(0, 300) }); continue; }
    try { for (const d of JSON.parse(t).data || []) ids.push(d.id); } catch { /* accepted, ids unreadable */ }
  }
  console.log(`preorder_notice: ${list.length} customers, Resend accepted ${ids.length}, ${failures.length} failed batches`);
  return { status: failures.length ? 502 : 200, json: { success: !failures.length, customers: list.length, accepted: ids.length, failures } };
}

// ── broadcast: one approved email to a named group, sent in slices ──────────
// audience 'past_buyers': every address with a paid order, minus anyone who owns or awaits a Rear Seat Cover,
// anyone with a refunded/disputed order, anyone still waiting on a parcel, and b.exclude. Sorted by address so
// offset/limit slices are stable between calls. {first} {code} {link} fill per person (code = their referral code).
// audience 'rear_preorders': paid, unshipped orders with a Rear Seat Cover not yet sent, ordered before b.before.
const isRearName = n => /rear|front\s*&\s*back/i.test(String(n || ''));
function broadcastHtml(subject, preheader, paras, cta, unsubscribe) {
  const body = paras.map(t => `<p style="margin:0 0 16px;">${esc(t)}</p>`).join('\n');
  const button = cta ? `<p style="margin:8px 0 18px;"><a href="${esc(cta.href)}" style="display:inline-block;background:#151719;color:#FFFFFF;text-decoration:none;padding:13px 28px;font-size:13px;letter-spacing:0.08em;">${esc(cta.label)}</a></p>` : '';
  const unsub = unsubscribe ? ' &middot; Prefer not to get emails like this? Reply with "unsubscribe" and we will take you off the list.' : '';
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#F4F1EA;">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>` : ''}
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#F4F1EA;padding:40px 16px;">
<tr><td align="center">
<table width="540" cellpadding="0" cellspacing="0" role="presentation" style="max-width:540px;width:100%;background:#FFFFFF;border:1px solid #E6E1D6;">
<tr><td style="padding:36px 40px 4px;font-family:Georgia,'Times New Roman',serif;font-size:13px;letter-spacing:0.32em;text-transform:uppercase;color:#151719;">Altara</td></tr>
<tr><td style="padding:20px 40px 12px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#151719;">
${body}
${button}
</td></tr>
<tr><td style="padding:20px 40px 30px;border-top:1px solid #EFEBE3;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:11px;line-height:1.6;color:#5E6873;">Altara &middot; <a href="https://www.altaradesign.com" style="color:#5E6873;">altaradesign.com</a> &middot; Questions? Reply to this email or write to hello@altaradesign.com${unsub}</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}
async function broadcast(b) {
  const subject = String(b.subject || '').trim();
  const paragraphs = Array.isArray(b.paragraphs) ? b.paragraphs.map(p => String(p || '').trim()).filter(Boolean) : [];
  if (!subject || subject.length > 150 || !paragraphs.length || paragraphs.length > 12 || paragraphs.some(p => p.length > 1500)) {
    return { status: 400, json: { error: 'subject and 1-12 paragraphs are required' } };
  }
  const audience = String(b.audience || '');
  if (!['past_buyers', 'rear_preorders'].includes(audience)) return { status: 400, json: { error: 'audience must be past_buyers or rear_preorders' } };
  let rows = [];
  for (let off = 0; off < 20000; off += 1000) {
    const { data, error } = await supabase.from('orders').select('id, created_at, customer_email, customer_name, items, status, shipped_at')
      .order('created_at', { ascending: true }).range(off, off + 999);
    if (error) { console.error('broadcast query error:', error); return { status: 500, json: { error: 'Could not load orders' } }; }
    rows = rows.concat(data || []);
    if (!data || data.length < 1000) break;
  }
  const exclude = new Set((Array.isArray(b.exclude) ? b.exclude : []).map(e => String(e).trim().toLowerCase()));
  const valid = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
  let people = [];
  if (audience === 'past_buyers') {
    const by = new Map();
    for (const o of rows) { const e = String(o.customer_email || '').trim().toLowerCase(); if (!valid(e)) continue; if (!by.has(e)) by.set(e, []); by.get(e).push(o); }
    for (const [e, os] of by) {
      if (exclude.has(e)) continue;
      if (os.some(o => o.status !== 'paid')) continue;
      if (os.some(o => !o.shipped_at)) continue;
      if (os.some(o => (o.items || []).some(i => isRearName(i.name)))) continue;
      const last = os[os.length - 1];
      people.push({ to: e, first: greetName(last.customer_name) });
    }
    people.sort((x, y) => x.to < y.to ? -1 : 1);
  } else {
    const before = b.before ? new Date(b.before) : new Date();
    const seen = new Set();
    for (const o of rows) {
      const e = String(o.customer_email || '').trim().toLowerCase();
      if (o.status !== 'paid' || o.shipped_at || !valid(e) || exclude.has(e) || seen.has(e)) continue;
      if (new Date(o.created_at) >= before) continue;
      if (!(o.items || []).some(i => isRearName(i.name) && i.preorder && !i.sent_at)) continue;
      seen.add(e); people.push({ to: e, first: greetName(o.customer_name) });
    }
  }
  // b.after: resume after this address (stable even if orders change between slices); else offset
  if (b.after) { const after = String(b.after).trim().toLowerCase(); people = people.filter(p => p.to > after); }
  const total = people.length;
  const offset = Math.max(0, Number(b.offset) || 0), limit = Math.min(Math.max(1, Number(b.limit) || 50), 100);
  people = people.slice(offset, offset + limit);
  const last = people.length ? people[people.length - 1].to : null;
  const wantCode = paragraphs.some(p => /\{code\}|\{link\}/.test(p));
  if (wantCode) {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    for (let i = 0; i < people.length; i += 10) {
      await Promise.all(people.slice(i, i + 10).map(async p => {
        p.code = b.dry ? 'FRIEND??????' : await ensureReferralCode(stripe, p.to);
        p.link = p.code ? referralLink(p.code) : '';
      }));
    }
    const missing = people.filter(p => !p.code).length;
    if (missing) return { status: 502, json: { error: `${missing} referral codes could not be made; nothing sent` } };
  }
  const fill = (s, p) => s.replace(/\{first\}/g, p.first).replace(/\{code\}/g, p.code || '').replace(/\{link\}/g, p.link || '');
  const cta = b.cta && b.cta.href && b.cta.label ? { href: String(b.cta.href), label: String(b.cta.label) } : null;
  const unsubscribe = audience === 'past_buyers';
  const preheader = String(b.preheader || '').trim();
  const mask = e => e.slice(0, 2) + '***@' + e.split('@')[1];
  if (b.dry) {
    return { status: 200, json: { success: true, dry: true, total, offset, count: people.length,
      recipients: people.map(p => ({ first: p.first, email: mask(p.to) })), last,
      sample_text: people[0] ? paragraphs.map(s => fill(s, people[0])).join('\n\n') : '' } };
  }
  if (!process.env.RESEND_API_KEY) return { status: 500, json: { error: 'RESEND_API_KEY not set' } };
  const from = 'Altara <hello@altaradesign.com>', reply_to = 'hello@altaradesign.com';
  const headers = unsubscribe ? { 'List-Unsubscribe': '<mailto:hello@altaradesign.com?subject=unsubscribe>' } : undefined;
  const msgs = people.map(p => {
    const paras = paragraphs.map(s => fill(s, p));
    return { from, reply_to, to: [p.to], subject, html: broadcastHtml(subject, preheader, paras, cta, unsubscribe), text: paras.join('\n\n') + (cta ? `\n\n${cta.label}: ${cta.href}` : ''), ...(headers ? { headers } : {}) };
  });
  if (b.copy_to && offset === 0 && !b.after) {
    const sample = paragraphs.map(s => fill(s, { first: 'there', code: 'FRIENDXXXXXX', link: referralLink('FRIENDXXXXXX') }));
    msgs.push({ from, reply_to, to: [String(b.copy_to)], subject: `[Copy: ${audience}, ${total} people] ${subject}`, html: broadcastHtml(subject, preheader, sample, cta, unsubscribe), text: sample.join('\n\n') });
  }
  const rh = { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' };
  if (b.idempotency_key) rh['Idempotency-Key'] = `${String(b.idempotency_key).slice(0, 120)}-${offset}-${String(b.after || '').slice(0, 60)}`;
  const r = await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers: rh, body: JSON.stringify(msgs) });
  const t = await r.text();
  if (!r.ok) { console.error('broadcast Resend', r.status, t); return { status: 502, json: { success: false, status: r.status, body: t.slice(0, 400), total, offset } }; }
  let accepted = 0; try { accepted = (JSON.parse(t).data || []).length; } catch { /* accepted, ids unreadable */ }
  console.log(`broadcast ${audience}: offset ${offset}, ${people.length} people, Resend accepted ${accepted}`);
  return { status: 200, json: { success: true, total, offset, count: people.length, accepted, last, next_offset: offset + people.length < total ? offset + people.length : null } };
}

export default async function handler(req, res) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'Admin token required' });

  // ── list orders with fulfilment state ──
  if (req.method === 'GET') {
    let { data, error } = await supabase
      .from('orders').select(COLS).eq('status', 'paid')
      .order('created_at', { ascending: false }).limit(200);
    if (error && error.code === MISSING_COLUMN) {
      console.error('orders.label_printed_at missing - run supabase-label-printed.sql. Trying without it.');
      ({ data, error } = await supabase.from('orders').select(COLS_NO_LABEL).eq('status', 'paid')
        .order('created_at', { ascending: false }).limit(200));
    }
    if (error && error.code === MISSING_COLUMN) {
      console.error('orders.shipped_email_at missing - run supabase-shipped-email.sql. Serving without it.');
      ({ data, error } = await supabase.from('orders').select(COLS_LEGACY).eq('status', 'paid')
        .order('created_at', { ascending: false }).limit(200));
    }
    if (error) { console.error('Fulfilment list error:', error); return res.status(500).json({ error: 'Could not load orders' }); }

    // An order that still has something to send must never fall off the console because 200 newer orders came in
    // after it (a Front & Back Set waits weeks for its Rear Seat Cover). So every unshipped order is added to the
    // newest 200, whatever its age. If this second read fails, the newest 200 are still served.
    let totalPaid = null;
    try {
      const cols = data && data[0] ? Object.keys(data[0]).join(', ') : COLS_LEGACY;
      const [open, counted] = await Promise.all([
        supabase.from('orders').select(cols).eq('status', 'paid').is('shipped_at', null)
          .order('created_at', { ascending: false }).limit(500),
        supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'paid'),
      ]);
      if (open.error) console.error('Fulfilment open-orders read error:', open.error);
      const seen = new Set((data || []).map(o => o.id));
      const extra = (open.data || []).filter(o => !seen.has(o.id));
      if (extra.length) data = (data || []).concat(extra).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      if (!counted.error && typeof counted.count === 'number') totalPaid = counted.count;
    } catch (e) { console.error('Fulfilment open-orders read failed:', e && e.message); }

    // Who has already written a review. Matched by email rather than by order,
    // because a repeat customer reviews the product once, not once per order -
    // and nobody should be asked again after they have already obliged.
    const { data: reviewRows } = await supabase
      .from('reviews').select('email, rating, approved');
    const reviewsByEmail = new Map();
    for (const r of reviewRows || []) {
      const key = String(r.email || '').toLowerCase();
      if (key && !reviewsByEmail.has(key)) reviewsByEmail.set(key, r);
    }

    const now = Date.now();
    const orders = (data || []).map(o => {
      const shippedDaysAgo = o.shipped_at ? Math.floor((now - new Date(o.shipped_at)) / 86400000) : null;
      const review = reviewsByEmail.get(String(o.customer_email || '').toLowerCase()) || null;
      return {
        ...o,
        ref: orderRefFrom(o),
        has_review: !!review,
        review_rating: review ? review.rating : null,
        review_published: review ? !!review.approved : null,
        // A review nudge only makes sense once the parcel has landed and been
        // used, only once per order, and never once they have already written one.
        review_due: !!o.shipped_at && !o.review_email_at && !review && shippedDaysAgo >= REVIEW_UNLOCK_DAYS,
        shipped_days_ago: shippedDaysAgo,
      };
    });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ orders, review_unlock_days: REVIEW_UNLOCK_DAYS, total_paid: totalPaid });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { action, id, tracking_number, carrier, shipped_at, notify } = req.body || {};
  // Default to notifying: the normal case is a parcel the customer is waiting on.
  const shouldNotify = notify !== false;
  if (!action) return res.status(400).json({ error: 'action is required' });

  // ── repeat-purchase offer: past buyers, one email each ──
  // Only people whose parcel has had time to arrive and be used (min_days
  // after dispatch, default 10). Each recipient is stamped the moment their
  // email sends, so a timeout part-way through can never double-send on retry.
  if (action === 'repeat_offer') {
    const r = await sendRepeatOffers({
      minDays: Number(req.body.min_days) || 10,
      limit: Math.min(Number(req.body.limit) || 40, 80),
      code: req.body.code, discountLabel: req.body.discount_label,
    });
    return res.status(200).json({ success: true, ...r });
  }

  // ── daily automation: review requests + repeat offers that are due ──
  // Hit once a day by .github/workflows/daily-emails.yml. Idempotent: every
  // send is stamped on the order, so running it twice sends nothing twice.
  // -- morning ad watch: yesterday's numbers, kill-rule flags, rejected ads, account changes --
  if (action === 'ad_watch') {
    const report = await adWatch();
    const to = String(req.body.to || process.env.WATCHER_ALERT_TO || 'hello@altaradesign.com');
    const sent = req.body.dry ? { sent: false, reason: 'dry' } : await sendEmail({ to, subject: report.subject, html: report.html, tag: 'ad-watch' });
    return res.status(200).json({ success: true, sent, ...report.data, ...(req.body.dry ? { html: report.html, subject: report.subject } : {}) });
  }

  if (action === 'daily_emails') {
    const reviews = await sendDueReviewRequests({ limit: 40 });
    const repeats = await sendRepeatOffers({ minDays: REPEAT_OFFER_DAYS, limit: 40 });
    return res.status(200).json({ success: true, reviews, repeats });
  }

  // -- one approved update to every paid, unshipped pre-order (see preorderNotice) --
  if (action === 'preorder_notice') {
    const r = await preorderNotice(req.body || {});
    return res.status(r.status).json(r.json);
  }

  // -- one approved email to a named group (see broadcast) --
  if (action === 'broadcast') {
    const r = await broadcast(req.body || {});
    return res.status(r.status).json(r.json);
  }

  // -- mark a batch of orders as exported / postage bought --
  if (action === 'mark_labels') {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.filter(Boolean).slice(0, 200) : [];
    if (!ids.length) return res.status(400).json({ error: 'ids are required' });
    const { error } = await supabase.from('orders')
      .update({ label_printed_at: new Date().toISOString() })
      .in('id', ids).is('shipped_at', null);
    if (error && error.code === MISSING_COLUMN) {
      return res.status(200).json({ success: false, migration_required: true });
    }
    if (error) { console.error('mark_labels error:', error); return res.status(500).json({ error: 'Could not mark labels' }); }
    return res.status(200).json({ success: true, marked: ids.length });
  }

  // -- undo a label mark on one order --
  if (action === 'label_reset') {
    if (!req.body.id) return res.status(400).json({ error: 'id is required' });
    const { error } = await supabase.from('orders')
      .update({ label_printed_at: null }).eq('id', req.body.id);
    if (error) { console.error('label_reset error:', error); return res.status(500).json({ error: 'Could not reset the label mark' }); }
    return res.status(200).json({ success: true });
  }

  if (!id) return res.status(400).json({ error: 'id is required' });

  let { data: order, error: findErr } = await supabase
    .from('orders').select(COLS).eq('id', id).single();
  if (findErr && findErr.code === MISSING_COLUMN) {
    ({ data: order, error: findErr } = await supabase.from('orders').select(COLS_NO_LABEL).eq('id', id).single());
  }
  if (findErr && findErr.code === MISSING_COLUMN) {
    ({ data: order, error: findErr } = await supabase.from('orders').select(COLS_LEGACY).eq('id', id).single());
  }
  if (findErr || !order) return res.status(404).json({ error: 'Order not found' });

  const ref = orderRefFrom(order);
  const first = firstName(order.customer_name);

  // ── mark shipped + send tracking ──
  if (action === 'ship') {
    const num = cleanTracking(tracking_number);
    if (!num) return res.status(400).json({ error: 'tracking_number is required' });
    if (!looksLikeTracking(num)) return res.status(400).json({ error: 'That tracking number does not look valid (8-40 letters/digits) - nothing saved, no email sent' });
    const car = String(carrier || 'Australia Post').trim();
    // A parcel posted days ago should carry its real dispatch date, otherwise
    // the review-request clock restarts from whenever it was keyed in.
    let when = new Date().toISOString();
    if (shipped_at) {
      const d = new Date(shipped_at);
      if (isNaN(d)) return res.status(400).json({ error: 'shipped_at is not a valid date' });
      if (d.getTime() > Date.now() + 864e5) return res.status(400).json({ error: 'shipped_at cannot be in the future' });
      when = d.toISOString();
    }

    const { error: upErr } = await supabase.from('orders')
      .update({ tracking_number: num, carrier: car, shipped_at: when })
      .eq('id', id);
    if (upErr) { console.error('Ship update error:', upErr); return res.status(500).json({ error: 'Could not save tracking' }); }

    const result = shouldNotify ? await sendEmail({
      to: order.customer_email,
      subject: `Your Altara order has shipped - ${ref}`,
      html: shippedEmailHtml({
        first, ref, trackingNumber: num, carrier: car,
        suburb: order.shipping_address?.city || '',
        trackUrl: trackUrl(car, num),
      }),
      tag: 'shipped',
    }) : { sent: false, reason: 'not_requested' };
    if (result.sent) await stampShippedEmail(id);
    // Tracking is saved either way; the email is best-effort.
    return res.status(200).json({ success: true, notified: shouldNotify, emailed: result.sent, reason: result.reason });
  }

  // ── split shipping: send the in-stock lines now, keep the order open for the pre-order lines ──
  // Each sent line is stamped in the order's items (sent_at, tracking, carrier), so no new column is
  // needed. The label mark is cleared so the order comes back into the CSV when the rest lands; the
  // order-level shipped_at is set later by the normal 'ship' action for the last parcel.
  if (action === 'ship_part') {
    if (order.shipped_at) return res.status(409).json({ error: 'That order is already marked shipped' });
    const num = cleanTracking(tracking_number);
    if (!num) return res.status(400).json({ error: 'tracking_number is required' });
    if (!looksLikeTracking(num)) return res.status(400).json({ error: 'That tracking number does not look valid (8-40 letters/digits) - nothing saved, no email sent' });
    const car = String(carrier || 'Australia Post').trim();
    const when = new Date().toISOString();
    const items = Array.isArray(order.items) ? order.items.map(i => ({ ...i })) : [];
    const now = items.filter(i => !i.sent_at && !i.preorder);
    const later = items.filter(i => !i.sent_at && i.preorder);
    if (!now.length) return res.status(409).json({ error: 'Nothing in this order is ready to ship yet' });
    if (!later.length) return res.status(409).json({ error: 'Nothing is held back: use the normal ship action' });
    now.forEach(i => { i.sent_at = when; i.tracking = num; i.carrier = car; });
    const update = { items, label_printed_at: null };
    let { error: upErr } = await supabase.from('orders').update(update).eq('id', id);
    if (upErr && upErr.code === MISSING_COLUMN) ({ error: upErr } = await supabase.from('orders').update({ items }).eq('id', id));
    if (upErr) { console.error('ship_part error:', upErr); return res.status(500).json({ error: 'Could not save tracking' }); }
    const followsWhat = later.map(i => String(i.name || '').replace(/\s*\(Front & Back Set\)/, '')).join(' and ');
    const result = shouldNotify ? await sendEmail({
      to: order.customer_email,
      subject: `Your front covers have shipped - ${ref}`,
      html: shippedEmailHtml({
        first, ref, trackingNumber: num, carrier: car,
        suburb: order.shipping_address?.city || '',
        trackUrl: trackUrl(car, num),
        followsWhat, followsWhen: later[0].ships || 'mid-January',
      }),
      tag: 'shipped_part',
    }) : { sent: false, reason: 'not_requested' };
    return res.status(200).json({ success: true, part: true, notified: shouldNotify, emailed: result.sent, reason: result.reason });
  }

  // ── correct a tracking number without re-dating the dispatch ──
  if (action === 'edit_tracking') {
    if (!order.shipped_at) return res.status(409).json({ error: 'That order has not been marked shipped yet' });
    const num = cleanTracking(tracking_number);
    if (!num) return res.status(400).json({ error: 'tracking_number is required' });
    if (!looksLikeTracking(num)) return res.status(400).json({ error: 'That tracking number does not look valid (8-40 letters/digits) - nothing saved, no email sent' });
    const car = String(carrier || order.carrier || 'Australia Post').trim();

    // shipped_at is deliberately untouched - the parcel left when it left, and
    // the review-request clock runs from that, not from when a typo was fixed.
    const { error: upErr } = await supabase.from('orders')
      .update({ tracking_number: num, carrier: car }).eq('id', id);
    if (upErr) { console.error('Edit tracking error:', upErr); return res.status(500).json({ error: 'Could not save tracking' }); }

    // Re-notifying is opt-in here: most edits are correcting a typo, and the
    // customer has already had one email.
    const result = shouldNotify ? await sendEmail({
      to: order.customer_email,
      subject: `Updated tracking for your Altara order - ${ref}`,
      html: shippedEmailHtml({
        first, ref, trackingNumber: num, carrier: car,
        suburb: order.shipping_address?.city || '',
        trackUrl: trackUrl(car, num),
      }),
      tag: 'tracking_updated',
    }) : { sent: false, reason: 'not_requested' };
    if (result.sent) await stampShippedEmail(id);
    return res.status(200).json({ success: true, notified: shouldNotify, emailed: result.sent, reason: result.reason });
  }

  // ── review request ──
  if (action === 'review_request') {
    if (order.review_email_at) return res.status(409).json({ error: 'Review request already sent for this order' });
    // The UI hides the button, but the endpoint must refuse independently -
    // asking someone who has already reviewed is the one thing this must not do.
    const { data: existing } = await supabase
      .from('reviews').select('id').ilike('email', order.customer_email || '').limit(1);
    if (existing && existing.length) {
      return res.status(409).json({ error: 'This customer has already left a review' });
    }
    const result = await sendEmail({
      to: order.customer_email,
      subject: "How's your Altara cover holding up?",
      html: reviewRequestEmailHtml({ first, ref }),
      tag: 'review_request',
    });
    if (result.sent) await supabase.from('orders').update({ review_email_at: new Date().toISOString() }).eq('id', id);
    return res.status(200).json({ success: true, emailed: result.sent, reason: result.reason });
  }

  return res.status(400).json({ error: 'Unknown action' });
}

// ── Ad watch ─────────────────────────────────────────────────────────────────
// One morning email: what yesterday cost and sold, which ads have tripped the
// kill rule ($15+ in three days with no sale), anything Meta has rejected, and
// every change made in the account in the last day. Facts only, no decisions.
const SYD = ts => new Date(ts).toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
const ACT = 'act_2548980925519496';
async function fbGet(path, params) {
  const u = new URL('https://graph.facebook.com/v21.0/' + path);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, typeof v === 'string' ? v : JSON.stringify(v));
  u.searchParams.set('access_token', process.env.FB_USER_TOKEN_LL);
  let out = []; let j = await (await fetch(u)).json();
  if (j.error) throw new Error(j.error.message);
  out.push(...(j.data || []));
  for (let i = 0; i < 5 && j.paging?.next; i++) { j = await (await fetch(j.paging.next)).json(); out.push(...(j.data || [])); }
  return out;
}
const acts = r => { const m = {}; for (const x of r.actions || []) m[x.action_type] = Number(x.value); for (const x of r.action_values || []) m[x.action_type + '_value'] = Number(x.value); return m; };
const money = n => '$' + (Math.round(Number(n) || 0)).toLocaleString('en-AU');

async function adWatch() {
  const now = Date.now();
  const today = SYD(now), yesterday = SYD(now - 86400000), threeAgo = SYD(now - 3 * 86400000);
  const [yRows, wRows, bad, changes, { data: orders }] = await Promise.all([
    fbGet(ACT + '/insights', { level: 'ad', fields: 'ad_id,ad_name,adset_name,spend,impressions,inline_link_clicks,actions,action_values', time_range: { since: yesterday, until: yesterday }, limit: 500 }),
    fbGet(ACT + '/insights', { level: 'ad', fields: 'ad_id,ad_name,adset_name,spend,actions,action_values', time_range: { since: threeAgo, until: yesterday }, limit: 500 }),
    fbGet(ACT + '/ads', { fields: 'name,effective_status,ad_review_feedback', effective_status: ['DISAPPROVED', 'WITH_ISSUES'], limit: 100 }),
    fbGet(ACT + '/activities', { fields: 'event_type,event_time,object_name,actor_name,extra_data', since: yesterday, until: today, limit: 200 }),
    supabase.from('orders').select('created_at, total, items').eq('status', 'paid').gte('created_at', new Date(now - 8 * 86400000).toISOString()),
  ]);
  const real = (orders || []).filter(o => SYD(o.created_at) === yesterday);
  const realRev = real.reduce((n, o) => n + Number(o.total || 0), 0);
  // Profit the same way the finance page does it: Stripe fee estimate, covers at COGS, postage and packaging per order, ads.
  const UNIT = { cogs: 9.33, post: 13.35, pack: 1, feePct: 0.0175, feeFixed: 0.30 };
  const coversOf = os => os.reduce((n, o) => n + (o.items || []).reduce((m, i) => m + (/twin/i.test(String(i.name || '')) ? 2 : 1) * (Number(i.qty) || 1), 0), 0);
  const profitOf = (os, ads) => { const rev = os.reduce((n, o) => n + Number(o.total || 0), 0); const fees = rev * UNIT.feePct + os.length * UNIT.feeFixed; const goods = coversOf(os) * UNIT.cogs; const post = os.length * (UNIT.post + UNIT.pack); return { rev, fees, goods, post, ads, profit: rev - fees - goods - post - ads, covers: coversOf(os) }; };
  const preorders = real.filter(o => (o.items || []).some(i => i.preorder)).length;
  let spend = 0, imp = 0, clicks = 0, metaPur = 0;
  const yByAd = yRows.map(r => { const a = acts(r); spend += +r.spend; imp += +r.impressions; clicks += +r.inline_link_clicks; metaPur += a.purchase || 0; return { name: r.ad_name, set: r.adset_name, spend: +r.spend, pur: a.purchase || 0, rev: a.purchase_value || 0 }; }).sort((p, q) => q.spend - p.spend);
  const kill = wRows.map(r => { const a = acts(r); return { id: r.ad_id, name: r.ad_name, set: r.adset_name, spend: +r.spend, pur: a.purchase || 0 }; }).filter(x => x.spend >= 15 && x.pur === 0).sort((p, q) => q.spend - p.spend);
  // Say which of those are still running: a paused ad on the list is history, a live one is money going out today.
  if (kill.length) {
    try { const j = await (await fetch(`https://graph.facebook.com/v21.0/?ids=${kill.map(k => k.id).join(',')}&fields=effective_status&access_token=${process.env.FB_USER_TOKEN_LL}`)).json(); for (const k of kill) k.live = (j[k.id] || {}).effective_status === 'ACTIVE'; } catch (e) { for (const k of kill) k.live = true; }
  }
  const liveKill = kill.filter(k => k.live);
  const winners = wRows.map(r => { const a = acts(r); return { name: r.ad_name, spend: +r.spend, pur: a.purchase || 0, rev: a.purchase_value || 0 }; }).filter(x => x.pur >= 2).sort((p, q) => (q.rev / q.spend) - (p.rev / p.spend));
  const changeRows = changes.filter(c => !/^ad_account_/.test(c.event_type)).slice(0, 25);
  const mer = spend ? realRev / spend : 0;
  const yP = profitOf(real, spend);
  // Last seven full days, for the trend.
  const sevenAgo = SYD(now - 7 * 86400000);
  const weekSpend = (await fbGet(ACT + '/insights', { level: 'account', fields: 'spend', time_range: { since: sevenAgo, until: yesterday }, limit: 10 })).reduce((n, r) => n + Number(r.spend || 0), 0);
  const weekOrders = (orders || []).filter(o => { const d = SYD(o.created_at); return d >= sevenAgo && d <= yesterday; });
  const wP = profitOf(weekOrders, weekSpend);

  const esc = v => String(v == null ? '' : v).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const row = cells => '<tr>' + cells.map((c, i) => `<td style="padding:6px 8px;border-bottom:1px solid #2a2d33;font-size:13px;color:#EDE8DF;${i ? 'text-align:right;white-space:nowrap;' : ''}">${c}</td>`).join('') + '</tr>';
  const table = (head, rows) => `<table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:8px 0 22px;">${row(head.map(h => `<span style="font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#9A9590">${h}</span>`))}${rows.join('')}</table>`;
  const h2 = t => `<p style="margin:22px 0 4px;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#C4A97A;">${t}</p>`;
  const verdict = mer >= 2.5 ? 'Good day.' : mer >= 1.6 ? 'Profitable, thin.' : spend ? 'Lost money on ads.' : 'No spend recorded.';
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body style="margin:0;background:#0C0D10;font-family:Helvetica,Arial,sans-serif;"><div style="max-width:620px;margin:0 auto;padding:36px 24px;color:#EDE8DF;">
    <p style="margin:0 0 6px;font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:#C4A97A;">Altara ad watch</p>
    <p style="margin:0 0 18px;font-family:Georgia,serif;font-size:30px;font-weight:300;color:#EDE8DF;">${esc(yesterday)} &middot; ${verdict}</p>
    ${table(['', 'Spend', 'Orders', 'Revenue', 'MER'], [row(['Yesterday (real orders from the store)', money(spend), String(real.length) + (preorders ? ` <span style="color:#C4A97A">(${preorders} pre-order)</span>` : ''), money(realRev), mer.toFixed(2)]), row(['Meta-attributed purchases', '', String(metaPur), '', '']), row(['Click rate / landing page views', (imp ? (100 * clicks / imp).toFixed(2) + '%' : '-'), '', '', ''])])}
    ${h2('Profit')}${table(['', 'Yesterday', 'Last 7 days'], [row(['Revenue', money(yP.rev), money(wP.rev)]), row(['Stripe fees', money(-yP.fees), money(-wP.fees)]), row(['Ads', money(-yP.ads), money(-wP.ads)]), row([`Covers at $${UNIT.cogs} (${yP.covers} / ${wP.covers})`, money(-yP.goods), money(-wP.goods)]), row([`Postage and packaging at $${(UNIT.post + UNIT.pack).toFixed(2)} an order`, money(-yP.post), money(-wP.post)]), row(['<strong style="color:#C4A97A">Net profit</strong>', `<strong style="color:${yP.profit >= 0 ? '#7FBF9A' : '#D98A8A'}">${money(yP.profit)}</strong>`, `<strong style="color:${wP.profit >= 0 ? '#7FBF9A' : '#D98A8A'}">${money(wP.profit)}</strong>`]), row(['Ads as % of revenue', yP.rev ? Math.round(100 * yP.ads / yP.rev) + '%' : '-', wP.rev ? Math.round(100 * wP.ads / wP.rev) + '%' : '-'])])}
    ${h2('Spend by ad yesterday')}${table(['Ad', 'Spend', 'Sales', 'Rev'], yByAd.filter(a => a.spend >= 1).map(a => row([esc(a.name), money(a.spend), String(a.pur), money(a.rev)])))}
    ${h2('Kill rule: $15+ over three days, no sale')}${kill.length ? table(['Ad', '3-day spend'], kill.map(k => row([esc(k.name) + ` <span style="color:#9A9590">(${esc(k.set)})</span>` + (k.live ? ' <strong style="color:#D98A8A">LIVE</strong>' : ' <span style="color:#72787F">paused</span>'), money(k.spend)]))) : '<p style="font-size:13px;color:#9A9590">Nothing tripped it.</p>'}
    ${h2('Working: 2+ sales in three days')}${winners.length ? table(['Ad', 'Spend', 'Sales', 'ROAS'], winners.map(w => row([esc(w.name), money(w.spend), String(w.pur), (w.rev / w.spend).toFixed(1)]))) : '<p style="font-size:13px;color:#9A9590">Nothing with two sales yet.</p>'}
    ${h2('Rejected or flagged by Meta')}${bad.length ? table(['Ad', 'Status'], bad.map(b => row([esc(b.name), esc(b.effective_status)]))) : '<p style="font-size:13px;color:#9A9590">None. Account is clean.</p>'}
    ${h2('Changes in the account, last day')}${changeRows.length ? table(['When', 'What', 'Object'], changeRows.map(c => row([esc(new Date(c.event_time).toLocaleTimeString('en-AU', { timeZone: 'Australia/Sydney', hour: '2-digit', minute: '2-digit' })), esc(c.event_type.replace(/_/g, ' ')), esc(c.object_name || '')]))) : '<p style="font-size:13px;color:#9A9590">No changes.</p>'}
    <p style="margin-top:28px;font-size:11px;color:#72787F;">Sent by the fulfilment API each morning. Spend is Meta's figure for the Sydney day; orders and revenue are the store's own.</p>
  </div></body></html>`;
  const subject = `Ads ${yesterday}: ${money(spend)} spent, ${real.length} order${real.length === 1 ? '' : 's'}, ${money(realRev)}, profit ${money(yP.profit)}${liveKill.length ? `, ${liveKill.length} to kill` : ''}${bad.length ? `, ${bad.length} REJECTED` : ''}`;
  return { subject, html, data: { day: yesterday, spend, real_orders: real.length, revenue: realRev, mer, profit: Math.round(yP.profit), week: { spend: Math.round(weekSpend), orders: weekOrders.length, revenue: Math.round(wP.rev), profit: Math.round(wP.profit) }, meta_purchases: metaPur, kill: kill.map(k => ({ id: k.id, name: k.name, spend: k.spend, live: !!k.live })), rejected: bad.map(b => b.name), changes: changeRows.length } };
}
