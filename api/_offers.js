// Two offers made after an order (owner approved both on 1 Dec 2026). A library, not an endpoint: the leading
// underscore keeps Vercel from routing it.
//
// 1. Rear Seat Cover add-on. Someone who bought front covers without a Rear Seat Cover may add one for $80
//    (the Front & Back Set price: $169 less the $89 Twin Set) for 7 days after their order. One per order.
//    It is a separate order of its own, a pre-order like any other Rear Seat Cover, so nothing about the
//    first order changes and the console needs no new handling.
//
// 2. Referrals. Every customer has a personal code (FRIEND + six characters). A friend who uses it gets $10 off
//    an order of $80 or more; when that order is paid, the customer is emailed a one-use $10 code of their own,
//    valid for 180 days. Both are ordinary Stripe promotion codes, so the cart, the checkout and the existing
//    "one discount per session" merging all treat them like any other code.
import crypto from 'crypto';

export const REAR_ADDON = { price: 80, was: 109, days: 7 };
export const REFERRAL = { friendOff: 10, reward: 10, minimum: 80, rewardDays: 180 };

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.altaradesign.com';
const FRIEND_COUPON = 'altara-referral-friend-10';
const REWARD_COUPON = 'altara-referral-reward-10';

// ─── Rear Seat Cover add-on ──────────────────────────────────────────────────
const isRear = n => /rear|front\s*&\s*back/i.test(String(n || ''));
// Front covers in a list of { name, qty } lines: a Twin Set is two, a single is one.
export function frontCovers(lines) {
  return (lines || []).reduce((n, l) => {
    const name = String(l.name || l.description || ''), qty = Number(l.qty || l.quantity) || 1;
    if (isRear(name) || !/midnight|contrast|black|white/i.test(name)) return n;
    return n + (/twin/i.test(name) ? 2 : 1) * qty;
  }, 0);
}
// Offered to an order with a front pair (two or more front covers) and no Rear Seat Cover of any kind.
export function rearAddonFits(lines) {
  return frontCovers(lines) >= 2 && !(lines || []).some(l => isRear(l.name || l.description));
}
export const rearAddonUntil = createdUnix => (Number(createdUnix) || 0) + REAR_ADDON.days * 86400;
export const rearAddonUrl = sessionId => `${SITE}/product-rear-seat-cover.html?addon=${encodeURIComponent(sessionId)}`;

// Checks an add-on request against the order it names. Never trusts the browser: the session is read from
// Stripe and the "already used" test from the orders table.
export async function rearAddonCheck(stripe, supabase, sessionId) {
  const no = (reason, error) => ({ ok: false, reason, error });
  if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(String(sessionId || ''))) return no('bad_id', 'This offer link is not valid.');
  let session, lines;
  try {
    [session, lines] = await Promise.all([
      stripe.checkout.sessions.retrieve(sessionId),
      stripe.checkout.sessions.listLineItems(sessionId, { limit: 20 }),
    ]);
  } catch (err) { return no('not_found', 'This offer link is not valid.'); }
  if (session.payment_status !== 'paid') return no('unpaid', 'This offer link is not valid.');
  if (session.metadata && session.metadata.addon_for) return no('is_addon', 'This offer link is not valid.');
  const until = rearAddonUntil(session.created);
  if (Date.now() / 1000 > until) return no('ended', `This offer has ended. The Rear Seat Cover is $${REAR_ADDON.was} on the site.`);
  if (!rearAddonFits(lines.data)) return no('not_eligible', 'This offer is for orders of two front covers without a Rear Seat Cover.');
  try {
    // a JSON string, so PostgREST reads it as jsonb containment (an array value would be sent as a Postgres array)
    const { data } = await supabase.from('orders').select('id').contains('items', JSON.stringify([{ addon_for: sessionId }])).limit(1);
    if (Array.isArray(data) && data.length) return no('used', 'This offer has already been used for your order.');
  } catch (err) { console.error('add-on used-check failed, allowing:', err.message); }
  return { ok: true, until, email: (session.customer_details && session.customer_details.email) || '', session, lines: lines.data };
}

// ─── Referrals ───────────────────────────────────────────────────────────────
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no 0/O, 1/I/L
function shortHash(text, len) {
  const h = crypto.createHmac('sha256', process.env.REFERRAL_SECRET || process.env.STRIPE_WEBHOOK_SECRET || 'altara').update(String(text)).digest();
  let out = ''; for (let i = 0; i < len; i++) out += ALPHABET[h[i] % ALPHABET.length];
  return out;
}
const normEmail = e => String(e || '').trim().toLowerCase();
export const referralCodeFor = email => 'FRIEND' + shortHash('friend:' + normEmail(email), 6);
export const referralLink = code => `${SITE}/?ref=${encodeURIComponent(code)}`;

async function ensureCoupon(stripe, id, amountAud, name) {
  try { await stripe.coupons.retrieve(id); }
  catch (err) {
    if (err?.raw?.code !== 'resource_missing' && err?.statusCode !== 404) throw err;
    try { await stripe.coupons.create({ id, amount_off: amountAud * 100, currency: 'aud', duration: 'once', name }); }
    catch (e2) { if (e2?.raw?.code !== 'resource_already_exists') throw e2; }   // another request made it first
  }
  return id;
}

// The customer's own code, created on first need. Returns null rather than throwing: a referral code must never
// cost an order, an email or a page load.
export async function ensureReferralCode(stripe, email) {
  const who = normEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(who)) return null;
  const code = referralCodeFor(who);
  try {
    const found = await stripe.promotionCodes.list({ code, limit: 1 });
    if (found.data[0]) return found.data[0].active ? code : null;
    await ensureCoupon(stripe, FRIEND_COUPON, REFERRAL.friendOff, `A friend's $${REFERRAL.friendOff} off`);
    try {
      await stripe.promotionCodes.create({
        coupon: FRIEND_COUPON, code,
        restrictions: { minimum_amount: REFERRAL.minimum * 100, minimum_amount_currency: 'aud' },
        metadata: { kind: 'referral', referrer: who },
      });
    } catch (err) { if (!/already exists/i.test(err?.message || '')) throw err; }   // made by a parallel request
    return code;
  } catch (err) { console.error('referral code error:', err.message); return null; }
}

// The promotion code a paid session used, if any: the one our site attached (carried in metadata, because a code
// merged with a bundle saving reaches Stripe as a plain coupon), else one typed on Stripe's own page.
export async function promoCodeUsed(stripe, session) {
  const fromSite = session.metadata && session.metadata.promo_code;
  try {
    if (fromSite) {
      const found = await stripe.promotionCodes.list({ code: String(fromSite).slice(0, 50), limit: 1 });
      return found.data[0] || null;
    }
    const full = await stripe.checkout.sessions.retrieve(session.id, { expand: ['discounts.promotion_code'] });
    const d = (full.discounts || []).find(x => x && x.promotion_code && typeof x.promotion_code === 'object');
    return d ? d.promotion_code : null;
  } catch (err) { console.error('promo lookup error:', err.message); return null; }
}

// When a friend's order used someone's referral code, make that person a one-use $10 code. Returns
// { email, code, expires } for the thank-you email, or null when there is nothing to send. The code is derived
// from the friend's session id, so a webhook that Stripe delivers twice cannot issue two rewards.
export async function referralReward(stripe, session) {
  try {
    const pc = await promoCodeUsed(stripe, session);
    if (!pc || !pc.metadata || pc.metadata.kind !== 'referral') return null;
    const referrer = normEmail(pc.metadata.referrer);
    const buyer = normEmail(session.customer_details && session.customer_details.email);
    if (!referrer || referrer === buyer) return null;                 // nobody earns a reward on their own order
    const code = 'THANKS' + shortHash('reward:' + session.id, 6);
    const expires = Math.floor(Date.now() / 1000) + REFERRAL.rewardDays * 86400;
    await ensureCoupon(stripe, REWARD_COUPON, REFERRAL.reward, `Referral thank-you ($${REFERRAL.reward})`);
    try {
      await stripe.promotionCodes.create({
        coupon: REWARD_COUPON, code, max_redemptions: 1, expires_at: expires,
        metadata: { kind: 'referral_reward', referrer, for_session: session.id },
      });
    } catch (err) {
      if (/already exists/i.test(err?.message || '')) return null;    // this order's reward went out on an earlier delivery
      throw err;
    }
    return { email: referrer, code, expires };
  } catch (err) { console.error('referral reward error:', err.message); return null; }
}
