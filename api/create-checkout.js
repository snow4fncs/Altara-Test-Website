import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { summarise, preorderFor, PREORDER, shipsRank, laterShips } from './stock.js';
import { REAR_ADDON, rearAddonCheck } from './_offers.js';
import { orderRef } from './_ref.js';
import { boxingOn, boxingSaving, BOXING_FRONTBACK_PRICE } from './_boxing.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

// Covers needed per cart line, by colour. Refuses the session when the shelf cannot cover it.
const SKU_OF = { 'midnight-black': 'midnight-black', 'midnight-black-twin': 'midnight-black', 'contrast-white': 'contrast-white', 'contrast-white-twin': 'contrast-white', 'frontback-midnight-black': 'midnight-black', 'frontback-contrast-white': 'contrast-white' };
const LABEL = { 'midnight-black': 'Midnight Black', 'contrast-white': 'Contrast White' };
async function soldOutCheck(items) {
  const need = {};
  for (const i of items) { const sku = SKU_OF[i.id]; if (!sku) continue; need[sku] = (need[sku] || 0) + (/-twin$|^frontback-/.test(i.id) ? 2 : 1) * (Number(i.qty) || 1); }
  if (!Object.keys(need).length) return null;
  try {
    const [{ data: orders, error: oErr }, { data: movements, error: mErr }] = await Promise.all([
      supabase.from('orders').select('items, created_at, status').eq('status', 'paid').limit(2000),
      supabase.from('stock_movements').select('*'),
    ]);
    // A failed read must never refuse the sale. Fail open: let the order through, and flag any
    // colour that is currently set up for pre-order so the console still holds it for the batch.
    if (oErr || mErr || !Array.isArray(orders) || !Array.isArray(movements) || !movements.length) {
      console.error('stock check read failed, allowing checkout:', (oErr || mErr || {}).message || 'no rows');
      const pre = Object.keys(need).filter(sku => PREORDER[sku] && PREORDER[sku].on).map(sku => ({ sku, label: LABEL[sku], ships: PREORDER[sku].ships }));
      return pre.length ? { preorder: pre } : null;
    }
    const s = summarise(orders, movements);
    const pre = [];
    for (const [sku, n] of Object.entries(need)) {
      if (!s[sku] || s[sku].remaining >= n) continue;
      const p = preorderFor(sku, s[sku].remaining - n);
      if (!p) return { error: `${LABEL[sku]} is sold out. Remove it from your cart to continue, or join the waitlist on the product page.` };
      pre.push({ sku, label: LABEL[sku], ships: p.ships });
    }
    if (pre.length) return { preorder: pre };
  } catch (err) { console.error('stock check failed, allowing checkout:', err.message); }
  return null;
}

const PRODUCTS = {
  'midnight-black': process.env.STRIPE_PRICE_MIDNIGHT_BLACK_69 || 'price_1UINBuEHIlR7gqjNHepXoIOA',
  'midnight-black-twin': process.env.STRIPE_PRICE_MIDNIGHT_BLACK_TWIN || 'price_1U0ChIEHIlR7gqjNucCO3D2C',
  'contrast-white': process.env.STRIPE_PRICE_CONTRAST_WHITE_69 || 'price_1UINBvEHIlR7gqjNMSYqikSb',
  'contrast-white-twin': process.env.STRIPE_PRICE_CONTRAST_WHITE_TWIN || 'price_1U0CgsEHIlR7gqjNH2h19uVF',
  // Rear Seat Cover: A$109 from 30 Nov 2026 (owner: keep it there), priced inline below. Not a front cover:
  // no stock ledger, no bundle pricing. This old A$99 price id is no longer used.
  'rear-seat-cover': process.env.STRIPE_PRICE_REAR_SEAT_99 || 'price_1UgwLeEHIlR7gqjN9USLkqA5',
};

// Front & Back Set (from 30 Nov 2026): a front Twin Set in one colour plus the Rear Seat Cover, A$169.
// Priced inline (price_data), so there is no Stripe price to create or keep in step. The front pair ships
// now from stock; the Rear Seat Cover is a pre-order and follows in a second parcel at no extra cost.
// The webhook splits this line into a Twin Set row and a Rear Seat Cover row so the console can ship each.
export const FRONTBACK = {
  'frontback-midnight-black': { name: 'Front & Back Set · Midnight Black', colour: 'Midnight Black' },
  'frontback-contrast-white': { name: 'Front & Back Set · Contrast White', colour: 'Contrast White' },
};
export const FRONTBACK_PRICE = 169;
// $159 during the Boxing Day sale (api/_boxing.js), back to $169 by itself when it ends.
export const frontbackPrice = (now = Date.now()) => (boxingOn(now) ? BOXING_FRONTBACK_PRICE : FRONTBACK_PRICE);
const isFrontBack = id => Object.prototype.hasOwnProperty.call(FRONTBACK, String(id));

// The names the Stripe prices above carry, used for a pre-order line priced inline (see line_items).
const LINE_NAME = {
  'midnight-black': 'Midnight Black',
  'midnight-black-twin': 'Midnight Black - Twin Set',
  'contrast-white': 'Contrast White',
  'contrast-white-twin': 'Contrast White - Twin Set',
};

const PRICES = {
  'midnight-black': 69,
  'midnight-black-twin': 89,
  'contrast-white': 69,
  'contrast-white-twin': 89,
  'rear-seat-cover': 109,
  'frontback-midnight-black': 169,
  'frontback-contrast-white': 169,
};

// The Rear Seat Cover is sold as a pre-order until its batch lands. Turn `on` off then.
export const REAR_PREORDER = { on: true, sku: 'rear-seat', label: 'Rear Seat Cover', ships: 'mid-January' };
const isFrontCover = id => /^(midnight-black|contrast-white)(-twin)?$/.test(String(id));

const FREE_SHIP_THRESHOLD = 80;

// ─── Twin Set bundle ────────────────────────────────────────────────────────
// Any two single covers are charged as a Twin Set: 2 x $69 = $138 becomes $89,
// so $39 comes off per pair. Mix or match, because two singles of one colour
// are the same goods as that colour's Twin Set and must not cost more.
//
// This is recomputed here from the submitted cart. The cart page shows the same
// figure for transparency, but nothing the browser sends about pricing is
// trusted - only the item ids and quantities.
const BUNDLE_PAIR_SAVING = 49;

// Two Twin Sets in one order (the Full Car) take a further $19 off:
// 2 x $89 = $178 becomes $159. Mixed colours qualify the same way.
const TWIN_PAIR_SAVING = 19;

// The Boxing Day saving (api/_boxing.js) is part of this figure while the sale is on: $10 per pair, $10 per Full
// Car rather than $20. It goes into the same one coupon, named so the Stripe page says what it is.
export function bundleDiscount(items, now = Date.now()) {
  return twinBundleDiscount(items) + boxingSaving(items, now);
}

function twinBundleDiscount(items) {
  const singles = items
    .filter(i => isFrontCover(i.id) && !/-twin$/.test(String(i.id)))
    .reduce((n, i) => n + Math.max(1, Number(i.qty) || 1), 0);
  const twins = items
    .filter(i => /-twin$/.test(String(i.id)))
    .reduce((n, i) => n + Math.max(1, Number(i.qty) || 1), 0);
  // Any four covers make a Full Car: two Twin Sets, a Twin Set plus a mixed pair, or four singles.
  const pairs = Math.floor(singles / 2) + twins;
  return Math.floor(singles / 2) * BUNDLE_PAIR_SAVING + Math.floor(pairs / 2) * TWIN_PAIR_SAVING;
}

// Coupons are reused by deterministic id so we do not litter the account with a
// new object per checkout. Created on first use, so there is nothing to set up
// in the Stripe dashboard.
async function getOrCreateCoupon(id, amountCents, name) {
  try {
    const existing = await stripe.coupons.retrieve(id);
    return existing.id;
  } catch (err) {
    if (err?.raw?.code !== 'resource_missing' && err?.statusCode !== 404) throw err;
    const created = await stripe.coupons.create({
      id,
      amount_off: amountCents,
      currency: 'aud',
      duration: 'once',
      name,
    });
    return created.id;
  }
}

function bundleCouponId(amountAud) {
  return getOrCreateCoupon(`altara-twin-bundle-${amountAud}`, amountAud * 100, `Twin Set bundle (-$${amountAud})`);
}

// Boxing Day: the bundle saving (may be 0, for a lone Twin Set) and the Boxing Day saving in one coupon, under
// its own ids so it never reuses an everyday bundle coupon's name.
function boxingCouponId(bundleAud, boxingAud) {
  const total = bundleAud + boxingAud;
  return bundleAud > 0
    ? getOrCreateCoupon(`altara-boxing-${bundleAud}-${boxingAud}`, total * 100, `Twin Set bundle + Boxing Day saving (-$${total})`)
    : getOrCreateCoupon(`altara-boxing-0-${boxingAud}`, total * 100, `Boxing Day saving (-$${total})`);
}

// Bundle saving and a promotion code, folded into one coupon because Stripe
// permits a single discount per checkout session.
function comboCouponId(bundleAud, promoCode, promoCents) {
  const code = String(promoCode).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
  const total = bundleAud * 100 + promoCents;
  return getOrCreateCoupon(
    `altara-combo-${bundleAud}-${code}-${promoCents}`,
    total,
    `Twin Set bundle + ${code} (-$${(total / 100).toFixed(2).replace(/\.00$/, '')})`,
  );
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { fbp, fbc, addon_for } = req.body;
    let { items, promo_code, customer_email } = req.body;
    // After-purchase offer (api/_offers.js): one Rear Seat Cover at the set price, added to a recent order of
    // front covers. Whatever the browser sent as items is ignored: the order it names decides everything.
    let addon = null;
    if (addon_for) {
      addon = await rearAddonCheck(stripe, supabase, String(addon_for));
      if (!addon.ok) return res.status(409).json({ error: addon.error, reason: addon.reason });
      items = [{ id: 'rear-seat-cover', qty: 1 }];
      promo_code = undefined;                                   // the offer price does not stack with a code
      if (!customer_email) customer_email = addon.email;
    }
    if (!items || !items.length) return res.status(400).json({ error: 'No items' });
    // One clock reading for the whole request, so every price in this session comes from the same side of the
    // Boxing Day cut-off.
    const now = Date.now();
    const stockCheck = await soldOutCheck(items);
    if (stockCheck && stockCheck.error) return res.status(409).json({ error: stockCheck.error });
    const preorder = stockCheck && stockCheck.preorder ? stockCheck.preorder : [];
    // Rear Seat Cover (alone or in a Front & Back Set): always a pre-order until its batch lands.
    const hasRear = items.some(i => i.id === 'rear-seat-cover' || isFrontBack(i.id));
    if (REAR_PREORDER.on && hasRear) preorder.push({ sku: REAR_PREORDER.sku, label: REAR_PREORDER.label, ships: REAR_PREORDER.ships });
    // With more than one pre-order date, the latest one governs the shipment: preorder[0] is always the latest.
    preorder.sort((a, b) => shipsRank(b.ships) - shipsRank(a.ships));
    const shipsOf = sku => (preorder.find(p => p.sku === sku) || {}).ships || '';
    // Front covers from two batches (say Midnight Black mid-January, Contrast White early February), or a
    // pre-order with in-stock front covers, leave together in one parcel at the later date (preorder[0].ships).

    // Meta's browser cookies and the user agent, carried through Stripe so the
    // webhook can attach them to the server-side Purchase event. Without these
    // the event still lands but Meta matches it to a person far less often.
    const clip = v => (v ? String(v).slice(0, 480) : '');
    const metaContext = {
      fbp: clip(fbp),
      fbc: clip(fbc),
      ua: clip(req.headers['user-agent']),
      ip: clip((req.headers['x-forwarded-for'] || '').split(',')[0].trim()),
    };

    const line_items = items.map(item => {
      if (isFrontBack(item.id)) {
        return { quantity: item.qty || 1, price_data: { currency: 'aud', unit_amount: frontbackPrice(now) * 100, product_data: {
          name: FRONTBACK[item.id].name,
          description: preorder.some(p => p.sku === SKU_OF[item.id])
            ? `Pre-order: the ${FRONTBACK[item.id].colour} Twin Set and the Rear Seat Cover ship together ${laterShips(shipsOf(SKU_OF[item.id]), REAR_PREORDER.on ? REAR_PREORDER.ships : '')}.`
            : `${FRONTBACK[item.id].colour} Twin Set ships now. Rear Seat Cover is a pre-order, ships ${REAR_PREORDER.ships}.`,
        } } };
      }
      if (item.id === 'rear-seat-cover') {
        if (addon) {
          const first = orderRef(addon.session.payment_intent || addon.session.id, addon.lines.map(l => ({ name: l.description, qty: l.quantity })));
          return { quantity: 1, price_data: { currency: 'aud', unit_amount: REAR_ADDON.price * 100, product_data: {
            name: 'Rear Seat Cover',
            description: `Added to order ${first} at the Front & Back Set price.` + (REAR_PREORDER.on ? ` Pre-order, ships ${REAR_PREORDER.ships}.` : ''),
          } } };
        }
        return { quantity: item.qty || 1, price_data: { currency: 'aud', unit_amount: PRICES['rear-seat-cover'] * 100, product_data: {
          name: 'Rear Seat Cover',
          description: REAR_PREORDER.on ? `Pre-order, ships ${REAR_PREORDER.ships}.` : 'Black towelling rear seat cover.',
        } } };
      }
      const priceId = PRODUCTS[item.id];
      if (!priceId) throw new Error(`Unknown product: ${item.id}`);
      // A pre-ordered front cover says so on its own line, with its own batch's date. Priced inline at the same
      // figure and under the same name as its Stripe price, so the order rows, stock count and references read
      // exactly as before.
      const lineShips = isFrontCover(item.id) ? shipsOf(SKU_OF[item.id]) : '';
      if (lineShips) {
        const together = preorder[0].ships !== lineShips ? ` Your order ships together ${preorder[0].ships}.` : '';
        return { quantity: item.qty || 1, price_data: { currency: 'aud', unit_amount: PRICES[item.id] * 100, product_data: {
          name: LINE_NAME[item.id],
          description: `Pre-order, ships ${lineShips}.${together}`,
        } } };
      }
      return { price: priceId, quantity: item.qty || 1 };
    });

    // An add-on order is one Rear Seat Cover at the offer price: no bundle, no Boxing Day saving.
    const boxing = addon ? 0 : boxingSaving(items, now);
    // Any Boxing Day price in the order (a pair's saving, or the Front & Back Set at $159) shuts codes out.
    const boxingPrice = !addon && (boxing > 0 || (boxingOn(now) && items.some(i => isFrontBack(i.id))));
    const discount = addon ? 0 : bundleDiscount(items, now);
    const grossTotal = addon ? REAR_ADDON.price : items.reduce((sum, item) => sum + (isFrontBack(item.id) ? frontbackPrice(now) : (PRICES[item.id] || 0)) * (item.qty || 1), 0);
    // Free shipping is judged on what the customer actually pays.
    const orderTotal = grossTotal - discount;
    const freeShipping = {
      shipping_rate_data: {
        type: 'fixed_amount',
        fixed_amount: { amount: 0, currency: 'aud' },
        display_name: 'Free Shipping · Australia Post, tracked',
        delivery_estimate: {
          minimum: { unit: 'business_day', value: 3 },
          maximum: { unit: 'business_day', value: 7 },
        },
      },
    };
    const standardShipping = {
      shipping_rate_data: {
        type: 'fixed_amount',
        fixed_amount: { amount: 995, currency: 'aud' },
        display_name: 'Standard Shipping · Australia Post, tracked',
        delivery_estimate: {
          minimum: { unit: 'business_day', value: 3 },
          maximum: { unit: 'business_day', value: 7 },
        },
      },
    };

    // Boxing Day: judged before the sale saving, so a $79 pair keeps the free shipping an $89 pair has.
    const shippingChoice = orderTotal + boxing >= FREE_SHIP_THRESHOLD ? freeShipping : standardShipping;
    // A pre-order does not arrive 3-7 business days from today. Stripe prints the estimate right under
    // the shipping line, where it reads as a delivery date, so a pre-order says when it ships instead.
    // Split shipping: front covers in stock go now and the Rear Seat Cover follows when it lands, in a
    // second parcel at no extra cost. Only when the front covers themselves are not a pre-order.
    const hasFront = items.some(i => isFrontCover(i.id) || isFrontBack(i.id));
    const split = REAR_PREORDER.on && hasRear && hasFront && !preorder.some(p => p.sku !== REAR_PREORDER.sku);
    if (split) {
      shippingChoice.shipping_rate_data.display_name += ` · front covers now, Rear Seat Cover ${REAR_PREORDER.ships}`;
      delete shippingChoice.shipping_rate_data.delivery_estimate;
    } else if (preorder.length) {
      shippingChoice.shipping_rate_data.display_name += ` · ships ${preorder[0].ships}`;
      delete shippingChoice.shipping_rate_data.delivery_estimate;
    }

    const params = {
      mode: 'payment',
      line_items,
      currency: 'aud',
      shipping_address_collection: { allowed_countries: ['AU'] },
      // Phone doubles as a courier contact and one of Meta's strongest match
      // keys - it was the notable absence from the pixel's match quality score.
      phone_number_collection: { enabled: true },
      shipping_options: [shippingChoice],
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/confirmation.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/cart.html`,
      metadata: {
        source: 'altara-web',
        bundle_discount_aud: String(discount),
        boxing_day_aud: boxing ? String(boxing) : '',
        preorder: preorder.map(p => p.sku).join(','),
        preorder_ships: preorder[0] ? preorder[0].ships : '',
        // Each pre-ordered colour's own date (sku:date,...), so the order rows and emails can say it per line.
        preorder_dates: preorder.map(p => `${p.sku}:${p.ships}`).join(','),
        split: split ? '1' : '',
        addon_for: addon ? String(addon_for) : '',
        meta_fbp: metaContext.fbp,
        meta_fbc: metaContext.fbc,
        meta_ua: metaContext.ua,
        meta_ip: metaContext.ip,
      },
    };

    // Say the pre-order ship date on the Stripe page itself, above the Pay button.
    if (split) {
      params.custom_text = { submit: { message: `Your front covers ship now. The Rear Seat Cover is a pre-order: it follows ${REAR_PREORDER.ships} in a second parcel, at no extra cost. Full refund on it any time before it leaves. We email tracking for each parcel.` } };
    } else if (preorder.length) {
      // "The rest ships with it" only when something in the order is NOT itself a pre-order.
      const frontInStock = items.some(i => (isFrontCover(i.id) || isFrontBack(i.id)) && !preorder.some(p => p.sku === SKU_OF[i.id]));
      const dates = [...new Set(preorder.map(p => p.ships))];
      // One date: "Pre-order: Contrast White ships early February". Two batches: each with its own date, then
      // the plain fact that the order leaves together at the later one.
      const said = dates.length > 1
        ? `Pre-order: ${preorder.slice().reverse().map(p => `${p.label} ships ${p.ships}`).join(', ')}. Your whole order ships together ${preorder[0].ships}`
        : `Pre-order: ${preorder.map(p => p.label).join(' and ')} ${preorder.length > 1 ? 'ship' : 'ships'} ${preorder[0].ships}` + (frontInStock ? ', and the rest of this order ships with it' : '');
      params.custom_text = { submit: { message: said + `. Full refund any time before it leaves, just reply to your order email. We email tracking the day it ships.` } };
    }

    // The cart validated this before checkout; re-verify here because the
    // browser is never trusted with pricing. Minimums are judged on what the
    // customer actually pays after the bundle saving. Invalid, expired, or
    // below the minimum by now -> the code is simply dropped.
    let promoPc = null;
    // Boxing Day: a code never stacks with the sale saving. The cart already refuses it; a code sent anyway is
    // dropped here and the customer pays the sale price.
    if (promo_code && boxingPrice) promo_code = undefined;
    if (promo_code) {
      const found = await stripe.promotionCodes.list({
        code: String(promo_code).slice(0, 50), active: true, limit: 1, expand: ['data.coupon'],
      });
      const pc = found.data[0];
      const belowMinimum = pc?.restrictions?.minimum_amount
        ? orderTotal * 100 < pc.restrictions.minimum_amount
        : false;
      if (pc?.coupon?.valid && !belowMinimum) promoPc = pc;
    }
    // Named in the metadata so the webhook knows which code was used even when it is merged with a bundle
    // saving into one plain coupon (referral rewards depend on this, see api/_offers.js).
    if (promoPc) params.metadata.promo_code = promoPc.code;

    // Stripe allows exactly ONE discount per session, so a bundle order that
    // also carries a valid code gets both merged into a single combined coupon
    // rather than losing one of them.
    if (boxing > 0) {
      params.discounts = [{ coupon: await boxingCouponId(discount - boxing, boxing) }];
    } else if (discount > 0 && promoPc) {
      const promoCents = promoPc.coupon.amount_off
        ? promoPc.coupon.amount_off
        : Math.round(orderTotal * 100 * (promoPc.coupon.percent_off || 0) / 100);
      params.discounts = [{ coupon: await comboCouponId(discount, promoPc.code, promoCents) }];
    } else if (discount > 0) {
      params.discounts = [{ coupon: await bundleCouponId(discount) }];
    } else if (promoPc) {
      params.discounts = [{ promotion_code: promoPc.id }];
    } else if (!addon && !boxingPrice) {   // a Front & Back Set at the Boxing Day price takes no code on the Stripe page either
      params.allow_promotion_codes = true;
    }

    // Abandoned-checkout recovery. Stripe keeps the cart alive after the
    // session expires and mints a recovery URL, which api/webhook.js emails to
    // the customer on checkout.session.expired. Recovery's own promo-code
    // field is mutually exclusive with the discounts parameter - Stripe
    // rejects the whole session if both are sent - so it is only offered when
    // no discount is attached.
    params.after_expiration = {
      recovery: { enabled: true, allow_promotion_codes: !params.discounts && !addon && !boxingPrice },
    };
    // Stripe's default is 24 hours, so the "still in your cart" email arrived a day later.
    // Two hours keeps it while the customer still remembers the cart; the recovery link
    // restores everything if they come back after that.
    params.expires_at = Math.floor(Date.now() / 1000) + 2 * 3600;

    // Email collected on the cart page, when given. It prefills Stripe's form
    // and, more importantly, means an abandoned session still has an address
    // the recovery email can go to. Without it, only the few who typed their
    // email into Stripe before leaving could ever be recovered.
    const email = String(customer_email || '').trim().slice(0, 254);
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) params.customer_email = email;

    // A promotion code must never cost a sale. If Stripe rejects the session
    // because of the attached code (restriction changed, redemptions exhausted,
    // deactivated between validation and now), retry once without it and let
    // the customer enter a code on the Stripe page instead.
    let session;
    try {
      session = await stripe.checkout.sessions.create(params);
    } catch (err) {
      if (params.discounts?.[0]?.promotion_code) {
        console.error('Promo rejected at session create, retrying without it:', err.message);
        delete params.discounts;
        delete params.metadata.promo_code;
        params.allow_promotion_codes = true;
        session = await stripe.checkout.sessions.create(params);
      } else {
        throw err;
      }
    }

    res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('Checkout error:', err);
    res.status(500).json({ error: err.message });
  }
}
