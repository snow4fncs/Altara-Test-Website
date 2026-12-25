import Stripe from 'stripe';
import { boxingOn, boxingSaving, BOXING_NO_CODES } from './_boxing.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Validates a promotion code before checkout so the cart can show the saving,
// instead of the customer discovering an invalid code after leaving the site.
// Read-only; the code is applied for real in create-checkout.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const code = String(req.query.code || '').trim();
  if (!code || code.length > 50) return res.status(400).json({ error: 'Enter a code first' });

  // The payable cart total (after any bundle saving), so codes with a
  // minimum-order restriction are refused here with the shortfall spelled
  // out, rather than "applying" in the cart and failing inside Stripe.
  const subtotal = Number(req.query.subtotal);

  // Boxing Day sale (api/_boxing.js): a code never stacks with the sale price. The cart sends its lines as
  // items=id:qty,id:qty; a code is refused when any of them carries a Boxing Day price (a pair of front covers or
  // the Front & Back Set). Without the lines (an older page, a friend's link) every code waits until the sale ends.
  // api/create-checkout.js enforces the same rule again at payment.
  if (boxingOn()) {
    const raw = typeof req.query.items === 'string' ? req.query.items : null;
    const items = raw === null ? null : raw.split(',').slice(0, 20).map(s => { const [id, q] = s.split(':'); return { id: String(id || '').slice(0, 40), qty: Math.min(99, Math.max(1, parseInt(q, 10) || 1)) }; }).filter(i => i.id);
    if (!items || boxingSaving(items) > 0 || items.some(i => /^frontback-/.test(i.id))) {
      return res.status(400).json({ error: BOXING_NO_CODES, boxing: true });
    }
  }

  try {
    const found = await stripe.promotionCodes.list({ code, active: true, limit: 1, expand: ['data.coupon'] });
    const pc = found.data[0];
    if (!pc || !pc.coupon || !pc.coupon.valid) {
      return res.status(404).json({ error: 'That code is not valid' });
    }

    const minimum = pc.restrictions?.minimum_amount ? pc.restrictions.minimum_amount / 100 : null;
    if (minimum && Number.isFinite(subtotal) && subtotal < minimum) {
      const short = (minimum - subtotal).toFixed(2).replace(/\.00$/, '');
      return res.status(400).json({
        error: `${pc.code} unlocks at $${minimum}. Add $${short} more.`,
        minimum,
      });
    }

    return res.status(200).json({
      code: pc.code,
      name: pc.coupon.name || pc.code,
      percent_off: pc.coupon.percent_off || null,
      amount_off: pc.coupon.amount_off ? pc.coupon.amount_off / 100 : null,
      currency: pc.coupon.currency || 'aud',
      minimum,
    });
  } catch (err) {
    console.error('Code validation error:', err);
    return res.status(500).json({ error: 'Could not check that code' });
  }
}
