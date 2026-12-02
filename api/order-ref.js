import Stripe from 'stripe';
import { orderRef } from './_ref.js';
import { REAR_ADDON, REFERRAL, rearAddonFits, rearAddonUntil, ensureReferralCode, referralLink } from './_offers.js';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// The confirmation page only knows the Checkout session id. This returns the
// same ALT-MB2-XXXXXX reference the emails and the fulfilment console use, so
// the customer never sees two different numbers for one order. Read-only, and
// it reveals nothing beyond colour and cover count.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const id = String(req.query.session_id || '');
  if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(id)) return res.status(400).json({ error: 'Bad session id' });
  try {
    const [session, lines] = await Promise.all([
      stripe.checkout.sessions.retrieve(id),
      stripe.checkout.sessions.listLineItems(id, { limit: 20 }),
    ]);
    const items = lines.data.map(l => ({ name: l.description, qty: l.quantity }));
    const out = { ref: orderRef(session.payment_intent || session.id, items), preorder: session.metadata?.preorder_ships || null };
    // The two after-purchase offers (api/_offers.js), for the thank-you page and the Rear Seat Cover page.
    if (session.payment_status === 'paid') {
      const code = await ensureReferralCode(stripe, session.customer_details?.email);
      if (code) out.referral = { code, link: referralLink(code), friend_off: REFERRAL.friendOff, reward: REFERRAL.reward, minimum: REFERRAL.minimum };
      const until = rearAddonUntil(session.created);
      if (!session.metadata?.addon_for && rearAddonFits(lines.data) && Date.now() / 1000 < until) {
        let used = false;
        try {
          const { data } = await supabase.from('orders').select('id').contains('items', JSON.stringify([{ addon_for: id }])).limit(1);
          used = Array.isArray(data) && data.length > 0;
        } catch (e) { /* treat as unused: checkout checks again before any money moves */ }
        if (!used) out.rear_offer = { price: REAR_ADDON.price, was: REAR_ADDON.was, until };
      }
    }
    // Short cache: the offers change (used, ended) and the reference never does.
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.status(200).json(out);
  } catch (err) {
    console.error('order-ref error:', err.message);
    res.status(404).json({ error: 'Session not found' });
  }
}
