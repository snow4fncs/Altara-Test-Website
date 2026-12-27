import Stripe from 'stripe';
import { orderRef as buildRef } from './_ref.js';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { recoveryEmailHtml, referralRewardEmailHtml, sendEmail } from './_emails.js';
import { REAR_ADDON, REFERRAL, rearAddonFits, rearAddonUntil, rearAddonUrl, ensureReferralCode, referralLink, referralReward } from './_offers.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

// ─── Meta Conversions API ───────────────────────────────────────────────────
// Purchase is reported from here, not from the browser. The confirmation page
// cannot be relied on: the customer may close the tab the moment Stripe
// finishes, and Safari, iOS and ad blockers drop the request outright. Stripe
// calls this webhook server to server on every completed payment, so it is the
// only signal that always arrives.
const META_PIXEL_ID = process.env.META_PIXEL_ID || '1907598646567033';
const META_API_VERSION = process.env.META_API_VERSION || 'v21.0';

// Meta requires customer data to be SHA-256 hashed, over a normalised value.
const sha256 = v => crypto.createHash('sha256').update(String(v)).digest('hex');
const hashed = v => {
  const norm = String(v ?? '').trim().toLowerCase();
  return norm ? sha256(norm) : undefined;
};
// Phone numbers normalise to digits only, keeping the country code.
const hashedPhone = v => {
  const digits = String(v ?? '').replace(/\D/g, '');
  return digits ? sha256(digits) : undefined;
};
const dropEmpty = obj => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== ''));

export function buildPurchaseEvent(session, items, shipping) {
  const md = session.metadata || {};
  const details = session.customer_details || {};
  const addr = shipping?.address || details.address || {};
  const name = (shipping?.name || details.name || '').trim();
  const [first, ...rest] = name.split(/\s+/);

  return {
    event_name: 'Purchase',
    // Seconds, and Meta rejects events older than 7 days.
    event_time: session.created || Math.floor(Date.now() / 1000),
    // Stable and derived from the session, so a Stripe retry of this webhook
    // reports the same id and Meta discards the duplicate instead of counting
    // the sale twice.
    event_id: 'ord_' + session.id,
    event_source_url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.altaradesign.com') + '/confirmation.html',
    action_source: 'website',
    user_data: dropEmpty({
      em: hashed(details.email),
      external_id: hashed(details.email),
      ph: hashedPhone(details.phone),
      fn: hashed(first),
      ln: hashed(rest.join(' ')),
      ct: hashed(addr.city),
      st: hashed(addr.state),
      zp: hashed(addr.postal_code),
      country: hashed(addr.country),
      fbp: md.meta_fbp || undefined,
      fbc: md.meta_fbc || undefined,
      client_user_agent: md.meta_ua || undefined,
      client_ip_address: md.meta_ip || undefined,
    }),
    custom_data: {
      currency: String(session.currency || 'aud').toUpperCase(),
      value: (session.amount_total || 0) / 100,
      num_items: items.reduce((n, i) => n + (i.qty || 1), 0),
      order_id: orderRef(session, items),
      content_type: 'product',
      contents: items.map(i => ({ id: i.name, quantity: i.qty || 1, item_price: i.price })),
    },
  };
}

async function sendPurchaseToMeta(session, items, shipping) {
  if (!process.env.META_CAPI_TOKEN) {
    console.error('META_CAPI_TOKEN not set - Purchase not reported to Meta for', orderRef(session, items));
    return;
  }
  try {
    const res = await fetch(`https://graph.facebook.com/${META_API_VERSION}/${META_PIXEL_ID}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [buildPurchaseEvent(session, items, shipping)],
        access_token: process.env.META_CAPI_TOKEN,
        ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
      }),
    });
    const body = await res.text();
    if (!res.ok) console.error(`Meta CAPI error ${res.status}:`, body);
    else console.log('Purchase reported to Meta for', orderRef(session, items), body);
  } catch (err) {
    // Never allowed to fail the webhook: Stripe would retry and we would write
    // a duplicate order row.
    console.error('Meta CAPI request failed:', err);
  }
}

export const config = { api: { bodyParser: false } };

async function getRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => '$' + Number(n).toFixed(2);

// Short, human-readable reference customers can quote back to us, built from
// what they bought (see api/_ref.js): ALT-MB2-XXXXXX is a Midnight Black Twin Set.
export function orderRef(session, items = []) {
  return buildRef(session.payment_intent || session.id || '', items);
}

// The pre-ordered colours named in a session's metadata ("midnight-black,contrast-white"), for the recovery email.
const preorderColours = skus => {
  const n = String(skus || '').split(',').map(k => ({ 'midnight-black': 'Midnight Black', 'contrast-white': 'Contrast White' })[k]).filter(Boolean);
  return n.length ? n.join(' and ') : 'Midnight Black';
};

// A date for emails, in Sydney time: "8 December".
const sydDate = unix => new Date(unix * 1000).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', timeZone: 'Australia/Sydney' });

// The pre-order box in the order email. Each pre-ordered thing is named with its own batch's date (Midnight Black
// mid-January, Contrast White early February, the Rear Seat Cover mid-January); an order holding two dates ships
// together at the later one, and says so.
const inWhen = d => (/^end of/i.test(d) ? 'at the ' : /^(mid|early|late)/i.test(d) ? 'in ' : '') + d;
const goldDate = d => `<strong style="color:#C4A97A;">${esc(d)}</strong>`;
function preorderNoteHtml(items, latest, split) {
  const when = d => (/^end of/i.test(d) ? 'at the ' : /^(mid|early|late)/i.test(d) ? 'in ' : '') + goldDate(d);
  if (split) return `Your front covers ship now, and we email the tracking the day they leave. Your Rear Seat Cover is a pre-order from the batch landing ${when(latest)}: it follows in a second parcel at no extra cost, with its own tracking. Changed your mind about it? Reply to this email for a full refund on it any time before it ships.`;
  const pre = items.filter(i => i.preorder);
  const units = list => list.reduce((n, i) => n + (i.qty || 1) * (/twin/i.test(i.name || '') ? 2 : 1), 0);
  const groups = [];
  for (const [colour, re] of [['Midnight Black', /midnight|black/i], ['Contrast White', /contrast|white/i]]) {
    const rows = pre.filter(i => !/rear/i.test(i.name || '') && re.test(i.name || ''));
    if (rows.length) groups.push({ what: `Your ${colour} cover${units(rows) > 1 ? 's' : ''}`, plural: units(rows) > 1, ships: rows[0].ships || latest });
  }
  const rear = pre.filter(i => /rear/i.test(i.name || ''));
  if (rear.length) groups.push({ what: 'Your Rear Seat Cover', plural: false, rear: true, ships: rear[0].ships || latest });
  const dates = [...new Set(groups.map(g => g.ships))];
  if (dates.length > 1) {
    return groups.map((g, k) => `${k ? g.what.replace(/^Your/, 'your') : g.what} ${g.plural ? 'are' : 'is'} from the batch landing ${when(g.ships)}`).join(', and ')
      + `. Your whole order ships together ${inWhen(latest)}, once it has all landed, and we email you the tracking number then. Changed your mind? Reply to this email for a full refund any time before it ships, no questions.`;
  }
  if (rear.length) return `Your Rear Seat Cover is a pre-order from the batch landing ${when(latest)}. Your whole order ships together the day it arrives, and we email you the tracking number then. Want anything else in this order sooner, or changed your mind? Reply to this email and we will sort it, full refund any time before it ships.`;
  const what = groups.length > 1 ? 'Your Midnight Black and Contrast White covers' : groups.length ? groups[0].what : 'Your covers';
  const plural = groups.length > 1 || (groups[0] && groups[0].plural);
  return `${what} ${plural ? 'are' : 'is'} part of the batch landing ${when(latest)}. Your whole order ships together the day it arrives, and we email you the tracking number then. Changed your mind? Reply to this email for a full refund any time before it ships, no questions.`;
}

export function orderEmailHtml({ first, ref, items, subtotal, shipping, total, address, recipient, preorderShips = '', split = false, rearOffer = null, referral = null }) {
  const rows = items.map(i => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
          <p style="margin:0;font-size:13px;color:#EDE8DF;">${esc(i.name)}${i.preorder ? ` <span style="color:#C4A97A;font-size:11px;letter-spacing:.1em;text-transform:uppercase;">&middot; pre-order${i.ships ? `, ships ${esc(i.ships)}` : ''}</span>` : ''}</p>
          <p style="margin:3px 0 0;font-size:11px;color:#72787F;">Qty ${esc(i.qty)}</p>
        </td>
        <td align="right" style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:13px;color:#EDE8DF;white-space:nowrap;">${esc(money(i.price))}</td>
      </tr>`).join('');

  const addrLines = address
    ? [address.line1, address.line2, [address.city, address.state, address.postal_code].filter(Boolean).join(' '), address.country]
        .filter(Boolean).map(l => esc(l)).join('<br>')
    : 'Address on file';

  const totalRow = (label, value, strong) => `
      <tr>
        <td style="padding:${strong ? '14px 0 0' : '6px 0 0'};font-size:${strong ? '13' : '12'}px;color:${strong ? '#EDE8DF' : '#9A9590'};">${label}</td>
        <td align="right" style="padding:${strong ? '14px 0 0' : '6px 0 0'};font-size:${strong ? '15' : '12'}px;color:${strong ? '#EDE8DF' : '#9A9590'};font-weight:${strong ? '600' : '400'};white-space:nowrap;">${value}</td>
      </tr>`;

  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#0C0D10;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0C0D10;padding:48px 20px;">
<tr><td align="center">
<table width="540" cellpadding="0" cellspacing="0" style="background:#111317;border:1px solid rgba(255,255,255,0.08);max-width:540px;width:100%;">
  <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#C4A97A,transparent);font-size:0;">&nbsp;</td></tr>

  <tr><td align="center" style="padding:52px 48px 32px;">
    <p style="margin:0 0 8px;font-size:10px;letter-spacing:0.3em;text-transform:uppercase;color:#C4A97A;font-weight:500;">Order Confirmed</p>
    <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:44px;font-weight:300;color:#EDE8DF;line-height:1.05;font-style:italic;">Thank you,<br>${esc(first)}.</p>
  </td></tr>

  <tr><td style="padding:0 48px;"><div style="height:1px;background:rgba(255,255,255,0.07);"></div></td></tr>

  <tr><td style="padding:26px 48px 8px;">
    <p style="margin:0;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:rgba(237,232,223,0.3);">Order Reference</p>
    <p style="margin:6px 0 0;font-size:15px;color:#C4A97A;letter-spacing:0.08em;">${esc(ref)}</p>
  </td></tr>
${preorderShips ? `
  <tr><td style="padding:18px 48px 0;">
    <div style="border:1px solid rgba(196,169,122,0.45);padding:16px 18px;">
      <p style="margin:0 0 6px;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:#C4A97A;">Pre-order</p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#EDE8DF;">${preorderNoteHtml(items, preorderShips, split)}</p>
    </div>
  </td></tr>` : ''}

  <tr><td style="padding:18px 48px 4px;">
    <p style="margin:0 0 6px;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:rgba(237,232,223,0.3);">Your Order</p>
    <table cellpadding="0" cellspacing="0" width="100%">${rows}
      ${totalRow('Subtotal', esc(money(subtotal)))}
      ${totalRow('Shipping', shipping > 0 ? esc(money(shipping)) : 'Free')}
      ${totalRow('Total', esc(money(total)) + ' AUD', true)}
    </table>
  </td></tr>

${rearOffer ? `
  <tr><td style="padding:24px 48px 0;">
    <div style="border:1px solid rgba(196,169,122,0.45);padding:16px 18px;">
      <p style="margin:0 0 6px;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:#C4A97A;">Add the back seat</p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#EDE8DF;">Because you ordered front covers, the Rear Seat Cover is <strong style="color:#C4A97A;">$${esc(rearOffer.price)}</strong> for you instead of $${esc(rearOffer.was)}, until ${esc(sydDate(rearOffer.until))}. It is a pre-order: it ships in mid-January in its own parcel, with free shipping.</p>
      <p style="margin:12px 0 0;font-size:13px;"><a href="${esc(rearOffer.url)}" style="color:#C4A97A;">Add the Rear Seat Cover for $${esc(rearOffer.price)}</a></p>
    </div>
  </td></tr>` : ''}

  <tr><td style="padding:26px 48px 0;"><div style="height:1px;background:rgba(255,255,255,0.07);"></div></td></tr>

  <tr><td style="padding:24px 48px;">
    <p style="margin:0 0 6px;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:rgba(237,232,223,0.3);">Delivering To</p>
    <p style="margin:0;font-size:13px;color:#EDE8DF;line-height:1.65;">${esc(recipient)}<br><span style="color:#9A9590;">${addrLines}</span></p>
  </td></tr>

  <tr><td style="padding:0 48px;"><div style="height:1px;background:rgba(255,255,255,0.07);"></div></td></tr>

  <tr><td style="padding:24px 48px;">
    <p style="margin:0 0 14px;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:rgba(237,232,223,0.3);">What Happens Next</p>
    <table cellpadding="0" cellspacing="0" width="100%">
      <tr><td style="padding:9px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
        <p style="margin:0;font-size:13px;color:#EDE8DF;">We pack your order</p>
        <p style="margin:3px 0 0;font-size:11px;color:#72787F;">Dispatched within 1&ndash;2 business days</p>
      </td></tr>
      <tr><td style="padding:9px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
        <p style="margin:0;font-size:13px;color:#EDE8DF;">Tracking arrives by email</p>
        <p style="margin:3px 0 0;font-size:11px;color:#72787F;">Sent the moment it leaves us</p>
      </td></tr>
      <tr><td style="padding:9px 0;">
        <p style="margin:0;font-size:13px;color:#EDE8DF;">Delivery</p>
        <p style="margin:3px 0 0;font-size:11px;color:#72787F;">3&ndash;7 business days with Australia Post</p>
      </td></tr>
    </table>
  </td></tr>

${referral ? `
  <tr><td style="padding:0 48px;"><div style="height:1px;background:rgba(255,255,255,0.07);"></div></td></tr>
  <tr><td style="padding:24px 48px;">
    <p style="margin:0 0 6px;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:rgba(237,232,223,0.3);">Give $${esc(referral.friendOff)}, get $${esc(referral.reward)}</p>
    <p style="margin:0;font-size:13px;line-height:1.65;color:#9A9590;">Send a friend your link. They get $${esc(referral.friendOff)} off an order of $${esc(referral.minimum)} or more, and when they order we email you a $${esc(referral.reward)} code for your next one.</p>
    <p style="margin:10px 0 0;font-size:13px;word-break:break-all;"><a href="${esc(referral.link)}" style="color:#C4A97A;">${esc(referral.link)}</a></p>
  </td></tr>` : ''}

  <tr><td align="center" style="padding:8px 48px 44px;">
    <a href="https://www.altaradesign.com/collection.html" style="display:inline-block;background:#4D6272;color:#EDE8DF;text-decoration:none;padding:14px 44px;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;font-weight:500;">View the Collection</a>
    <p style="margin:20px 0 0;font-size:11px;color:#72787F;line-height:1.7;">Changed your mind? You have 30 days.<br>Questions about this order? Reply to this email or contact <a href="mailto:hello@altaradesign.com" style="color:#C4A97A;text-decoration:none;">hello@altaradesign.com</a>.</p>
  </td></tr>

  <tr><td style="padding:20px 48px;background:#0C0D10;border-top:1px solid rgba(255,255,255,0.06);">
    <p style="margin:0;font-size:10px;color:rgba(237,232,223,0.2);text-align:center;letter-spacing:0.1em;">ALTARA &nbsp;&middot;&nbsp; Tailored for Every Drive</p>
  </td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

async function sendOrderEmail(payload) {
  if (!process.env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY not set - order confirmation email skipped for', payload.ref);
    return;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Altara <hello@altaradesign.com>',
        reply_to: 'hello@altaradesign.com',
        to: payload.email,
        subject: `Order confirmed - ${payload.ref}`,
        html: orderEmailHtml(payload),
      }),
    });
    if (!res.ok) console.error(`Resend error ${res.status}:`, await res.text());
    else console.log('Order confirmation sent for', payload.ref);
  } catch (err) {
    console.error('Order email failed:', err);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const sig = req.headers['stripe-signature'];
  const rawBody = await getRawBody(req);

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature error:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;

    // Get line items
    const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { expand: ['data.price.product'] });

    // Pre-ordered colours were named in the session metadata by create-checkout;
    // the flag travels with the item so the console and emails can say so.
    const preSkus = String(session.metadata?.preorder || '').split(',').filter(Boolean);
    const preShips = session.metadata?.preorder_ships || '';
    // Each pre-ordered colour's own date ("midnight-black:mid-January,contrast-white:early February"); a session
    // made before this field existed falls back to the one order-wide date.
    const preDates = Object.fromEntries(String(session.metadata?.preorder_dates || '').split(',').map(x => x.split(':')).filter(x => x.length === 2 && x[1]));
    const shipsFor = sku => preDates[sku] || preShips;
    const skuOfName = n => /rear/i.test(n || '') ? 'rear-seat' : /white|contrast/i.test(n || '') ? 'contrast-white' : /black|midnight/i.test(n || '') ? 'midnight-black' : null;
    const items = [];
    for (const item of lineItems.data) {
      const name = item.description || '';
      // A Front & Back Set is two things that leave at different times: record it as the colour's Twin Set
      // (ships now, counts 2 covers against stock) and the Rear Seat Cover (pre-order), each with its share.
      if (/front\s*&\s*back\s*set/i.test(name)) {
        const colour = /white|contrast/i.test(name) ? 'Contrast White' : 'Midnight Black';
        const paid = item.amount_total / 100, frontShare = Math.round(paid * 89 / 198 * 100) / 100;
        const twin = { name: `${colour} Twin Set (Front & Back Set)`, qty: item.quantity, price: frontShare, set: 'front-back' };
        if (preSkus.includes(skuOfName(colour))) { twin.preorder = true; twin.ships = shipsFor(skuOfName(colour)); }
        items.push(twin);
        items.push({ name: 'Rear Seat Cover (Front & Back Set)', qty: item.quantity, price: Math.round((paid - frontShare) * 100) / 100, set: 'front-back', preorder: true, ships: preDates['rear-seat'] || preShips || 'mid-January' });
        continue;
      }
      const row = { name, qty: item.quantity, price: item.amount_total / 100 };
      if (preSkus.includes(skuOfName(name))) { row.preorder = true; row.ships = shipsFor(skuOfName(name)); }
      // An add-on order names the order it was added to. This is also the record that the offer was used.
      if (session.metadata?.addon_for && /rear/i.test(name)) row.addon_for = session.metadata.addon_for;
      items.push(row);
    }

    // Stripe moved shipping details under collected_information; keep the old
    // path as a fallback so this works across API versions.
    const shipping = session.collected_information?.shipping_details
      || session.shipping_details
      || null;

    if (!shipping?.address) {
      console.error('No shipping address on session', session.id, '- order is not shippable');
    }

    // Save order to Supabase. Prefer the delivery recipient over the cardholder:
    // they are often different people.
    const { error } = await supabase.from('orders').insert({
      stripe_session_id: session.id,
      stripe_payment_intent: session.payment_intent,
      customer_email: session.customer_details?.email,
      customer_name: shipping?.name || session.customer_details?.name || null,
      shipping_address: shipping?.address || null,
      items,
      subtotal: session.amount_subtotal / 100,
      total: session.amount_total / 100,
      currency: session.currency,
      status: 'paid',
    });

    if (error) console.error('Supabase insert error:', error);

    // Confirmation email. Awaited so the serverless function is not torn down
    // mid-request, and never allowed to fail the webhook - Stripe would retry
    // and we would write a duplicate order.
    const email = session.customer_details?.email;
    if (email) {
      const recipient = shipping?.name || session.customer_details?.name || '';
      // Both offers are extras: neither may hold up or break the confirmation (api/_offers.js never throws).
      const myCode = await ensureReferralCode(stripe, email);
      const rearOffer = !session.metadata?.addon_for && rearAddonFits(items)
        ? { url: rearAddonUrl(session.id), price: REAR_ADDON.price, was: REAR_ADDON.was, until: rearAddonUntil(session.created || Math.floor(Date.now() / 1000)) } : null;
      await sendOrderEmail({
        rearOffer,
        referral: myCode ? { code: myCode, link: referralLink(myCode), friendOff: REFERRAL.friendOff, reward: REFERRAL.reward, minimum: REFERRAL.minimum } : null,
        email,
        first: (recipient.trim().split(' ')[0]) || 'there',
        recipient: recipient || 'Customer',
        ref: orderRef(session, items),
        items,
        subtotal: session.amount_subtotal / 100,
        shipping: (session.shipping_cost?.amount_total || 0) / 100,
        total: session.amount_total / 100,
        address: shipping?.address || null,
        preorderShips: items.some(i => i.preorder) ? (preShips || 'mid-January') : '',
        split: session.metadata?.split === '1',
      });
    } else {
      console.error('No customer email on session', session.id, '- confirmation email skipped');
    }

    // A friend's order that used someone's referral code earns that person a one-use code of their own.
    const reward = await referralReward(stripe, session);
    if (reward) {
      await sendEmail({
        to: reward.email,
        subject: `A friend used your link: $${REFERRAL.reward} off for you`,
        html: referralRewardEmailHtml({ code: reward.code, amount: REFERRAL.reward, expires: reward.expires }),
        tag: 'referral_reward',
      });
    }

    // Awaited for the same reason as the email: a serverless function torn down
    // mid-request would drop the request silently.
    await sendPurchaseToMeta(session, items, shipping);
  }

  // ── abandoned checkout ──
  // Fires ~24h after a session is created and never paid. Stripe hands us a
  // recovery URL that restores the exact cart, so the customer resumes rather
  // than rebuilding it. Only reachable when after_expiration.recovery was set
  // on the session in api/create-checkout.js.
  if (event.type === 'checkout.session.expired') {
    const session = event.data.object;
    // Email typed into Stripe's form, or the one passed from the cart (customer_email).
    // Reading only customer_details missed every cart-supplied address.
    const email = session.customer_details?.email || session.customer_email;
    const recoveryUrl = session.after_expiration?.recovery?.url;

    if (!email) {
      console.log('Expired session', session.id, '- no email captured, nothing to recover');
    } else if (!recoveryUrl) {
      console.log('Expired session', session.id, '- no recovery URL, cart cannot be restored');
    } else {
      // Recorded first, with the session id unique, so a Stripe redelivery of
      // this event cannot email the same person twice.
      const { error: insErr } = await supabase.from('abandoned_carts').insert({
        stripe_session_id: session.id,
        email,
        recovery_url: recoveryUrl,
        amount: (session.amount_total || 0) / 100,
        currency: session.currency,
      });

      if (insErr) {
        // 23505 = unique violation: we have already handled this session.
        if (insErr.code === '23505') console.log('Abandoned cart already emailed for', session.id);
        else console.error('Abandoned cart insert error:', insErr);
      } else {
        const result = await sendEmail({
          to: email,
          subject: /rear-seat/.test(session.metadata?.preorder || '') ? 'Your Rear Seat Cover pre-order is still saved' : session.metadata?.preorder ? `Your ${preorderColours(session.metadata.preorder)} pre-order is still saved` : 'You left something in your cart',
          html: recoveryEmailHtml({
            recoveryUrl,
            amount: (session.amount_total || 0) / 100,
            currency: session.currency,
            preorderShips: session.metadata?.preorder ? (session.metadata.preorder_ships || 'mid-January') : '',
            preorderWhat: /,/.test(session.metadata?.preorder || '') ? 'Your order' : /rear-seat/.test(session.metadata?.preorder || '') ? 'The Rear Seat Cover' : preorderColours(session.metadata?.preorder),
          }),
          tag: 'cart_recovery',
        });
        if (result.sent) {
          await supabase.from('abandoned_carts')
            .update({ emailed_at: new Date().toISOString() })
            .eq('stripe_session_id', session.id);
        }
      }
    }
  }

  res.status(200).json({ received: true });
}
