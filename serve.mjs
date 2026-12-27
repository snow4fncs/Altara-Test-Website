import http from 'http';
import { orderRef } from './api/_ref.js';
import { boxingOn, boxingSaving, BOXING_NO_CODES } from './api/_boxing.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;   // PORT=3001 runs a second copy for tests without touching the main one

const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
};

// ─────────────────────────────────────────────────────────────────────────────
// Local mock of /api/reviews.
//
// This file is the dev server only - it is never deployed (Vercel serves the
// real functions in api/). It exists so the review flow can be exercised end to
// end on localhost without a Supabase connection: submit a review, see it land
// in the moderation queue, publish it, watch it appear on the product page.
//
// Differences from production, deliberately:
//   - reviews live in memory, so a restart returns to the seed set below
//   - anyone can post; the Verified badge comes from MOCK_ORDER_EMAILS below
//     (production matches the email against real paid orders instead)
//   - the admin token is the literal string "dev"
// ─────────────────────────────────────────────────────────────────────────────

const DEV_ADMIN_TOKEN = 'dev';
const REVIEW_UNLOCK_DAYS = 5;   // mirrors api/fulfilment.js
// Stands in for the reviews table: who has already written one.
const mockReviewEmails = new Map([['yahyashahid99@gmail.com', { rating: 5, approved: true }]]);
// Stands in for the orders table: these emails get the Verified badge.
const MOCK_ORDER_EMAILS = new Set(['yahyashahid99@gmail.com', 'buyer@test.com']);
const PRODUCTS = ['midnight-black', 'contrast-white'];
const baseId = id => String(id || '').replace(/-twin$/, '');

let nextId = 100;

// Seed set for local review. All dated August 2026. Written to vary in length,
// register and shape rather than repeating one template - some are a single
// blunt line, some ramble, some lead with a complaint. Each is tied to something
// specific about its colourway: Midnight Black hides marks and disappears into a
// dark interior, Contrast White is the styling pick that shows dirt sooner.
const reviews = [
  // ── Midnight Black ────────────────────────────────────────────────────────
  {
    id: 'seed-mb-1', product: 'midnight-black', email: 'seed.mb1@example.com',
    reviewer_name: 'Dani R.', rating: 5, created_at: '2026-08-09T07:40:00Z',
    title: 'Solved a problem I had stopped trying to solve',
    body: 'Maroubra, in the water by quarter to six most mornings. For about two years my solution was an old towel folded over the seat, which slid into the footwell roughly every second time I got in. I had accepted that as just part of swimming. This does not move. I have not thought about it once since the first week, which is the highest compliment I can give a thing like this.',
    verified: true, approved: true, photos: ['https://qhyactfkoumechqkwfdr.supabase.co/storage/v1/object/public/review-photos/ca69b0f5-e41f-49ca-a320-4493a0e7271f-0.jpg','https://qhyactfkoumechqkwfdr.supabase.co/storage/v1/object/public/review-photos/274974b7-ac52-4c76-9764-f1bdda103029-1.jpg'],
  },
  {
    id: 'seed-mb-2', product: 'midnight-black', email: 'seed.mb2@example.com',
    reviewer_name: 'Kon S.', rating: 5, created_at: '2026-08-09T21:15:00Z',
    title: '',
    body: 'Ordered a second one four days later for my wife’s car. That is the review.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-mb-3', product: 'midnight-black', email: 'seed.mb3@example.com',
    reviewer_name: 'Marcus T.', rating: 4, created_at: '2026-08-08T19:05:00Z',
    title: 'Netball season saviour, with a caveat about washing',
    body: 'Bought it for the drive home from the gym and it has ended up earning its keep on Saturdays instead, when two kids get in still damp and covered in whatever the courts are made of. Handles it. My only gripe is that you do end up washing it more than you expect — twice a week here — and I would rather have bought two from the start so there is always one on the seat. Four stars because I had to learn that the hard way.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-mb-4', product: 'midnight-black', email: 'seed.mb4@example.com',
    reviewer_name: 'Ellie K.', rating: 5, created_at: '2026-08-07T12:22:00Z',
    title: 'The black was the right call with kids',
    body: 'Two under four, so the back seat had genuinely become a lost cause — water bottles, half a sandwich, sand from god knows where. I nearly ordered the white one because it is prettier and I am glad I did not. This hides everything between washes and that turns out to matter far more to me day to day than how much water it can hold. My husband did not notice it was there for about a fortnight, which I am taking as a good sign.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-mb-5', product: 'midnight-black', email: 'seed.mb5@example.com',
    reviewer_name: 'Sam O.', rating: 5, created_at: '2026-08-06T06:15:00Z',
    title: '',
    body: 'Shift work, so I am getting into the car at 7am and again at 11pm, often not fresh. Six weeks in, washed weekly, no smell has developed. That was the specific thing I was worried about and it has not happened.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-mb-6', product: 'midnight-black', email: 'seed.mb6@example.com',
    reviewer_name: 'Trent B.', rating: 4, created_at: '2026-08-05T16:48:00Z',
    title: 'The grip backing is the actual feature',
    body: 'Concreting, so the car takes dust, sweat and whatever is on my boots. Material is fine, no complaints. What sold me was the rubber backing — I have had two of these style covers before and both crept forward until they bunched behind my back by lunchtime. This one has not shifted. Losing a star only because getting it seated over the headrest properly took me two goes and I would not have worked it out without the note.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-mb-7', product: 'midnight-black', email: 'seed.mb7@example.com',
    reviewer_name: 'Wes L.', rating: 3, created_at: '2026-08-04T11:00:00Z',
    title: 'Good product, wrong car',
    body: 'Being fair to it: it absorbs well, the backing grips properly, and the stitching looks like it will outlast the car. Three stars is about fit, not quality. The bench in my Hilux is wider than a normal front seat and there is a strip of about four centimetres either side left uncovered, so I still get a damp patch at the edges. If you drive a ute, measure before you order. If I had a sedan this would be five.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-mb-8', product: 'midnight-black', email: 'seed.mb8@example.com',
    reviewer_name: 'Priya N.', rating: 4, created_at: '2026-08-03T09:30:00Z',
    title: '',
    body: 'My reasoning was resale rather than comfort. Leather interior, three years from selling, and I did not want the driver’s seat looking obviously more worn than the other three. On that measure it does the job and it looks considerably more deliberate than I expected — nobody has asked why I have a towel on my seat, because it does not read as one. I would prefer a slightly deeper drop at the back of the base but that is a preference, not a fault.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-mb-9', product: 'midnight-black', email: 'seed.mb9@example.com',
    reviewer_name: 'Hana K.', rating: 5, created_at: '2026-08-02T14:10:00Z',
    title: 'Eleven weeks of rideshare, still holding',
    body: 'I drive Friday to Sunday so the seat sees a lot of strangers and I wash the cover about four times a week. Eleven weeks in: no pilling, no fading, the embroidery has not lifted. Off and back on in under a minute between shifts. At this rate of washing I expected to be replacing it by now.',
    verified: true, approved: true, photos: [],
  },

  // ── Contrast White ────────────────────────────────────────────────────────
  {
    id: 'seed-cw-1', product: 'contrast-white', email: 'seed.cw1@example.com',
    reviewer_name: 'Jules W.', rating: 5, created_at: '2026-08-09T15:20:00Z',
    title: 'For anyone worried the white goes grey',
    body: 'That was the only thing stopping me ordering, so: five washes in, still white. Not bright-white-out-of-the-packet white, but nowhere near grey either. The piping is the whole reason I chose this over the black and it still looks sharp against a dark interior. Two people have assumed it came with the car.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-cw-2', product: 'contrast-white', email: 'seed.cw2@example.com',
    reviewer_name: 'Cass M.', rating: 5, created_at: '2026-08-08T08:55:00Z',
    title: '',
    body: 'Pilates at six, school drop-off at half eight, and I did not want the inside of my car to look like a gym bag in between. This is the first thing I have found that handles the sweaty part without looking utilitarian. The light trim genuinely lifts the interior.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-cw-3', product: 'contrast-white', email: 'seed.cw3@example.com',
    reviewer_name: 'Ben A.', rating: 4, created_at: '2026-08-07T17:35:00Z',
    title: 'Buy the black one instead if you have a dog',
    body: 'Performance is not the issue — wet labrador straight off the sand, muddy boots, all absorbed without reaching the seat. The issue is that I picked the wrong colour for my life. Paw marks show on the white within a day or two and I am washing it more often than I would like as a result. Excellent product, and I would give it five if I had ordered the Midnight Black. Learn from me.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-cw-4', product: 'contrast-white', email: 'seed.cw4@example.com',
    reviewer_name: 'Nadia F.', rating: 5, created_at: '2026-08-06T10:05:00Z',
    title: 'Bought it for sweat, kept it for the heat',
    body: 'Brisbane, no garage, car parked in full sun all day. The thing I actually use it for now is not absorbency at all — it is that I can get in at four in the afternoon and sit down without the leather burning the back of my legs. Completely unexpected benefit and now the main one. Handles the gym side of things too.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-cw-5', product: 'contrast-white', email: 'seed.cw5@example.com',
    reviewer_name: 'Rory D.', rating: 4, created_at: '2026-08-05T13:40:00Z',
    title: '',
    body: 'Two to three hours on the bike Sunday mornings, then an hour’s drive home in kit that is completely soaked through. Nothing reaches the seat, which is all I wanted. Four rather than five because I got chain grease on it being careless climbing in and it took two washes to shift — on the black that would never have shown.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-cw-6', product: 'contrast-white', email: 'seed.cw6@example.com',
    reviewer_name: 'Imogen S.', rating: 5, created_at: '2026-08-04T09:15:00Z',
    title: 'Get the twin, not the single',
    body: 'Ordered one, immediately wished I had ordered two, ordered a second. One on its own looks slightly odd and unbalanced from the outside. Fit is snug on a sedan and the embroidery is neat rather than shouty.',
    verified: true, approved: true, photos: [],
  },
  {
    id: 'seed-cw-7', product: 'contrast-white', email: 'seed.cw7@example.com',
    reviewer_name: 'Dev M.', rating: 5, created_at: '2026-08-03T18:30:00Z',
    title: 'Bought for Dad, he has since bought his own',
    body: 'Father’s Day was coming and he plays bowls three times a week in the heat, so it seemed like a safe bet. Arrived in four days, packaged well enough that I did not need to re-wrap it. He then ordered the black one for the passenger side, which tells you more than anything I could say about it.',
    verified: true, approved: true, photos: [],
  },

  // ── One left unpublished so the moderation queue is not empty locally ─────
  {
    id: 'seed-pending', product: 'midnight-black', email: 'seed.pending@example.com',
    reviewer_name: 'Alex P.', rating: 5, created_at: '2026-08-09T06:30:00Z',
    title: 'Pending example, for the moderation queue',
    body: 'This one is deliberately left unpublished so the queue has something in it when you open it locally. Publish or reject it to watch the flow work end to end.',
    verified: true, approved: false, photos: [],
  },
];

function summarise(list) {
  const count = list.length;
  const average = count ? list.reduce((s, r) => s + r.rating, 0) / count : 0;
  const distribution = [5, 4, 3, 2, 1].map(n => ({ stars: n, count: list.filter(r => r.rating === n).length }));
  return { count, average: Math.round(average * 10) / 10, distribution };
}

const publicShape = r => ({
  reviewer_name: r.reviewer_name, rating: r.rating, title: r.title,
  body: r.body, verified: r.verified, created_at: r.created_at,
  product: r.product, photos: r.photos || [],
});

function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readBody(req) {
  return new Promise(resolve => {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch { resolve(null); } });
  });
}

async function handleReviews(req, res, query) {
  const isAdmin = (req.headers['x-admin-token'] || '') === DEV_ADMIN_TOKEN;

  if (req.method === 'GET') {
    // moderation queue
    if (query.get('pending') === '1') {
      if (!isAdmin) return send(res, 401, { error: 'Admin token required' });
      const pending = reviews.filter(r => !r.approved)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return send(res, 200, { reviews: pending.map(r => ({ ...publicShape(r), id: r.id, email: r.email })) });
    }

    const requested = query.get('product') || 'all';
    let scope;
    if (requested === 'all') {
      scope = reviews.filter(r => r.approved);
    } else {
      const product = baseId(requested);
      if (!PRODUCTS.includes(product)) return send(res, 400, { error: 'Unknown product' });
      scope = reviews.filter(r => r.approved && r.product === product);
    }
    scope = scope.slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return send(res, 200, { ...summarise(scope), reviews: scope.map(publicShape) });
  }

  if (req.method === 'POST') {
    const payload = await readBody(req);
    if (!payload) return send(res, 400, { error: 'Malformed request' });

    // moderation actions
    if (payload.action === 'approve' || payload.action === 'reject') {
      if (!isAdmin) return send(res, 401, { error: 'Admin token required' });
      const idx = reviews.findIndex(r => r.id === payload.id);
      if (idx === -1) return send(res, 404, { error: 'Review not found' });
      if (payload.action === 'approve') {
        reviews[idx].approved = true;
        if (typeof payload.verified === 'boolean') reviews[idx].verified = payload.verified;
      } else reviews.splice(idx, 1);
      return send(res, 200, { success: true });
    }

    const { product, email, name, rating, title, body, photos } = payload;
    const prod = baseId(product);
    if (!PRODUCTS.includes(prod)) return send(res, 400, { error: 'Unknown product' });
    if (!email || !String(email).includes('@')) return send(res, 400, { error: 'A valid email is required' });
    const stars = Number(rating);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return send(res, 400, { error: 'Rating must be 1-5' });
    if (!body || String(body).trim().length < 10) return send(res, 400, { error: 'Please write a little more' });

    const cleanEmail = String(email).toLowerCase().trim();
    if (reviews.some(r => r.email === cleanEmail && r.product === prod)) {
      return send(res, 409, { error: 'You have already reviewed this product.' });
    }

    reviews.push({
      id: 'local-' + (nextId++),
      product: prod,
      email: cleanEmail,
      reviewer_name: String(name || '').trim().slice(0, 60) || 'Altara customer',
      rating: stars,
      title: String(title || '').trim().slice(0, 120) || null,
      body: String(body).trim().slice(0, 2000),
      // Kept as data URLs locally: no bucket on the dev server, and it proves the
      // browser-side resize produced something displayable.
      photos: (Array.isArray(photos) ? photos.slice(0, 3) : []),
      verified: MOCK_ORDER_EMAILS.has(cleanEmail),
      approved: false,
      created_at: new Date().toISOString(),
    });
    const nPh = Array.isArray(photos) ? photos.slice(0,3).length : 0;
    const kb = Math.round((Array.isArray(photos)?photos.slice(0,3):[]).reduce((n,d)=>n+String(d).length*0.75,0)/1024);
    console.log(`  → review submitted for ${prod} (${stars}★, ${nPh} photo(s) ${kb}KB) — pending in /admin-reviews.html`);
    return send(res, 200, { success: true });
  }

  return send(res, 405, { error: 'Method not allowed' });
}


// ─────────────────────────────────────────────────────────────────────────────
// Local mock of /api/fulfilment, mirroring the real orders in shape so the
// admin page can be driven end to end without Supabase or Resend. Emails are
// not sent here - they are logged, so you can see exactly what would go out.
// ─────────────────────────────────────────────────────────────────────────────
let mockOrders = [
  { id:'o1', created_at:'2026-08-13T03:43:00Z', customer_email:'yahyashahid99@gmail.com', customer_name:'Yahya Shahid',
    shipping_address:{ line1:'22 Primrose Loop', city:'Byford', state:'WA', postal_code:'6122', country:'AU' },
    items:[{name:'Midnight Black - Twin Set',qty:1,price:89}], total:89, currency:'aud', status:'paid',
    stripe_payment_intent:'pi_xxxx0TCIUW8W', tracking_number:'R245358034873445006120909', carrier:'Australia Post',
    shipped_at:'2026-08-21T02:00:00Z', shipped_email_at:'2026-08-21T02:05:00Z', review_email_at:null, repeat_email_at:null },
  { id:'o2', created_at:'2026-08-13T11:53:00Z', customer_email:'brucecrayton@hotmail.com', customer_name:'Bruce Crayton',
    shipping_address:{ line1:'187 Lucas Rd', city:'Lalor Park', state:'NSW', postal_code:'2147', country:'AU' },
    items:[{name:'Midnight Black - Twin Set',qty:1,price:89}], total:89, currency:'aud', status:'paid',
    stripe_payment_intent:'pi_xxxx1MWYZMTM', tracking_number:'R245358034873467006120901', carrier:'Australia Post',
    shipped_at:'2026-08-08T02:00:00Z', shipped_email_at:null, review_email_at:null, repeat_email_at:null },
  { id:'o3', created_at:'2026-08-17T22:10:00Z', customer_email:'tommym20iphone@icloud.com', customer_name:'Tommy Martin',
    shipping_address:{ line1:'4 Example St', city:'Narraweena', state:'NSW', postal_code:'2099', country:'AU' },
    items:[{ preorder:true, ships:'end of November',name:'Midnight Black - Twin Set',qty:1,price:89}], total:89, currency:'aud', status:'paid',
    stripe_payment_intent:'pi_xxxxTOMMY001', tracking_number:null, carrier:null,
    shipped_at:null, label_printed_at:null, review_email_at:null, repeat_email_at:null },
  { id:'o4', created_at:'2026-08-18T05:20:00Z', customer_email:'gjdouglas71@gmail.com', customer_name:'Gary Douglas',
    shipping_address:{ line1:'9 Example Rd', city:'Eungai Rail', state:'NSW', postal_code:'2441', country:'AU' },
    items:[{name:'Midnight Black - Twin Set',qty:1,price:89}], total:89, currency:'aud', status:'paid',
    stripe_payment_intent:'pi_xxxxGARY0001', tracking_number:null, carrier:null,
    shipped_at:null, label_printed_at:null, review_email_at:null, repeat_email_at:null },
  { id:'o5', created_at:'2026-08-21T09:05:00Z', customer_email:'yahyashahid99@gmail.com', customer_name:'Yahya Shahid',
    shipping_address:{ line1:'22 Primrose Loop', city:'Byford', state:'WA', postal_code:'6122', country:'AU' },
    items:[{name:'Contrast White - Twin Set',qty:2,price:178}], total:178, currency:'aud', status:'paid',
    stripe_payment_intent:'pi_xxxxYAHYA002', tracking_number:null, carrier:null,
    shipped_at:null, label_printed_at:null, review_email_at:null, repeat_email_at:null },
  // Front & Back Set (split shipping): the Twin Set ships now, the Rear Seat Cover waits for its batch.
  { id:'o6', created_at:'2026-11-30T01:15:00Z', customer_email:'test.frontback@example.com', customer_name:'Test Frontback',
    shipping_address:{ line1:'1 Test St', city:'Mosman', state:'NSW', postal_code:'2088', country:'AU' },
    items:[{name:'Midnight Black Twin Set (Front & Back Set)',qty:1,price:80.13,set:'front-back'},{name:'Rear Seat Cover (Front & Back Set)',qty:1,price:88.87,set:'front-back',preorder:true,ships:'mid-January'}],
    total:169, currency:'aud', status:'paid', stripe_payment_intent:'pi_xxxxFRONTBACK1', tracking_number:null, carrier:null,
    shipped_at:null, label_printed_at:null, review_email_at:null, repeat_email_at:null },
  // Rear Seat Cover on its own: a pre-order, nothing to send until the batch lands.
  { id:'o7', created_at:'2026-11-30T04:40:00Z', customer_email:'test.rearonly@example.com', customer_name:'Test Rearonly',
    shipping_address:{ line1:'2 Test Ave', city:'Cronulla', state:'NSW', postal_code:'2230', country:'AU' },
    items:[{name:'Rear Seat Cover',qty:1,price:109,preorder:true,ships:'mid-January'}],
    total:109, currency:'aud', status:'paid', stripe_payment_intent:'pi_xxxxREARONLY1', tracking_number:null, carrier:null,
    shipped_at:null, label_printed_at:null, review_email_at:null, repeat_email_at:null },
];

const orderRefFrom = o => orderRef(o.stripe_payment_intent, o.items);

async function handleFulfilment(req, res) {
  if ((req.headers['x-admin-token'] || '') !== DEV_ADMIN_TOKEN) return send(res, 401, { error: 'Admin token required' });

  if (req.method === 'GET') {
    const now = Date.now();
    const orders = mockOrders.filter(o => o.status === 'paid')
      .slice().sort((a,b) => new Date(b.created_at) - new Date(a.created_at))
      .map(o => {
        const days = o.shipped_at ? Math.floor((now - new Date(o.shipped_at)) / 86400000) : null;
        const rv = mockReviewEmails.get(String(o.customer_email||'').toLowerCase()) || null;
        return { ...o, ref: orderRefFrom(o),
                 has_review: !!rv, review_rating: rv?rv.rating:null, review_published: rv?rv.approved:null,
                 review_due: !!o.shipped_at && !o.review_email_at && !rv && days >= REVIEW_UNLOCK_DAYS, shipped_days_ago: days };
      });
    return send(res, 200, { orders, review_unlock_days: REVIEW_UNLOCK_DAYS });
  }

  if (req.method === 'POST') {
    const body = await readBody(req);
    if (!body) return send(res, 400, { error: 'Malformed request' });
    const { action, id, tracking_number, carrier, shipped_at, notify } = body;
    if (action === 'mark_labels') {
      const now = new Date().toISOString();
      (body.ids || []).forEach(x => { const o = mockOrders.find(o => o.id === x && !o.shipped_at); if (o) o.label_printed_at = now; });
      return send(res, 200, { success: true, marked: (body.ids || []).length });
    }
    if (action === 'label_reset') {
      const o = mockOrders.find(o => o.id === id);
      if (o) o.label_printed_at = null;
      return send(res, 200, { success: true });
    }
    const shouldNotify = notify !== false;

    if (action === 'repeat_offer') {
      const seen = new Set(); const targets = [];
      for (const o of mockOrders.filter(o => o.status==='paid' && !o.repeat_email_at)) {
        const k = o.customer_email.toLowerCase();
        if (seen.has(k)) continue; seen.add(k); targets.push(o);
      }
      targets.forEach(t => { mockOrders.filter(o => o.customer_email === t.customer_email)
        .forEach(o => o.repeat_email_at = new Date().toISOString()); });
      targets.forEach(t => console.log('  [email] repeat_offer -> ' + t.customer_email));
      return send(res, 200, { success: true, recipients: targets.length, sent: targets.length });
    }

    const o = mockOrders.find(x => x.id === id);
    if (!o) return send(res, 404, { error: 'Order not found' });

    if (action === 'ship') {
      const num = String(tracking_number || '').trim();
      if (!num) return send(res, 400, { error: 'tracking_number is required' });
      o.tracking_number = num;
      o.carrier = carrier || 'Australia Post';
      o.shipped_at = shipped_at ? new Date(shipped_at).toISOString() : new Date().toISOString();
      if (shouldNotify) console.log('  [email] shipped -> ' + o.customer_email + '  tracking ' + num + ' via ' + o.carrier);
      else console.log('  [no email] shipped recorded -> ' + o.customer_email + '  ' + num);
      return send(res, 200, { success: true, notified: shouldNotify, emailed: shouldNotify });
    }

    if (action === 'ship_part') {
      const num = String(tracking_number || '').trim();
      if (!num) return send(res, 400, { error: 'tracking_number is required' });
      const now = (o.items || []).filter(i => !i.sent_at && !i.preorder), later = (o.items || []).filter(i => !i.sent_at && i.preorder);
      if (!now.length) return send(res, 409, { error: 'Nothing in this order is ready to ship yet' });
      if (!later.length) return send(res, 409, { error: 'Nothing is held back: use the normal ship action' });
      const when = new Date().toISOString();
      now.forEach(i => { i.sent_at = when; i.tracking = num; i.carrier = carrier || 'Australia Post'; });
      o.label_printed_at = null;
      console.log('  [email] part shipped -> ' + o.customer_email + '  tracking ' + num + '; still to come: ' + later.map(i => i.name).join(', '));
      return send(res, 200, { success: true, part: true, notified: shouldNotify, emailed: shouldNotify });
    }

    if (action === 'edit_tracking') {
      if (!o.shipped_at) return send(res, 409, { error: 'That order has not been marked shipped yet' });
      const num = String(tracking_number || '').trim();
      if (!num) return send(res, 400, { error: 'tracking_number is required' });
      o.tracking_number = num;
      o.carrier = carrier || o.carrier || 'Australia Post';
      if (shouldNotify) console.log('  [email] tracking_updated -> ' + o.customer_email + '  ' + num);
      else console.log('  [no email] tracking corrected -> ' + o.customer_email + '  ' + num);
      return send(res, 200, { success: true, notified: shouldNotify, emailed: shouldNotify });
    }

    if (action === 'review_request') {
      if (o.review_email_at) return send(res, 409, { error: 'Review request already sent for this order' });
      if (mockReviewEmails.has(String(o.customer_email||'').toLowerCase())) return send(res, 409, { error: 'This customer has already left a review' });
      o.review_email_at = new Date().toISOString();
      console.log('  [email] review_request -> ' + o.customer_email);
      return send(res, 200, { success: true, emailed: true });
    }
    return send(res, 400, { error: 'Unknown action' });
  }
  return send(res, 405, { error: 'Method not allowed' });
}


// Local mock of /api/stock. Movements live in memory; covers sold come from
// mockOrders the same way the real endpoint reads the orders table.
let mockStock = [
  { id:'s1', created_at:'2026-08-01T00:00:00Z', sku:'midnight-black', kind:'received', qty:260, note:'Opening count', expected_at:null, received_at:null },
  { id:'s2', created_at:'2026-08-01T00:00:00Z', sku:'contrast-white', kind:'received', qty:60,  note:'Opening count', expected_at:null, received_at:null },
  { id:'s3', created_at:'2026-09-28T00:00:00Z', sku:'midnight-black', kind:'incoming', qty:400, note:'Factory run 2', expected_at:'2026-10-20', received_at:null },
];
const STOCK_SKUS = { 'midnight-black':'Midnight Black', 'contrast-white':'Contrast White' };
const stockLineSku = n => /contrast/i.test(n) ? 'contrast-white' : /midnight/i.test(n) ? 'midnight-black' : null;
const stockLineUnits = n => /full\s*car/i.test(n) ? 4 : /twin/i.test(n) ? 2 : 1;
function stockSummary() {
  const now = Date.now(), d30 = now - 30*86400000, out = {};
  for (const sku of Object.keys(STOCK_SKUS)) out[sku] = { sku, label: STOCK_SKUS[sku], sold:0, sold_30d:0, received:0, incoming:0, remaining:0, days_cover:null, low:false };
  for (const o of mockOrders.filter(o => o.status==='paid')) for (const it of o.items||[]) { const k = stockLineSku(it.name); if (!k) continue; const u = stockLineUnits(it.name)*(it.qty||1); out[k].sold += u; if (new Date(o.created_at) >= d30) out[k].sold_30d += u; }
  for (const m of mockStock) { if (!out[m.sku]) continue; if (m.kind==='incoming') out[m.sku].incoming += m.qty; else out[m.sku].received += m.qty; }
  for (const s of Object.values(out)) { s.remaining = s.received - s.sold; const r = s.sold_30d/30; s.days_cover = r>0 ? Math.max(0, Math.floor(s.remaining/r)) : null; s.low = s.remaining <= 20; }
  return out;
}
async function handleStock(req, res) {
  if ((req.headers['x-admin-token'] || '') !== DEV_ADMIN_TOKEN) return send(res, 401, { error: 'Admin token required' });
  if (req.method === 'GET') return send(res, 200, { summary: stockSummary(), movements: mockStock.slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)), migration_required:false, low_units:20 });
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const body = await readBody(req); if (!body) return send(res, 400, { error: 'Malformed request' });
  if (body.action === 'add') {
    const qty = Math.trunc(Number(body.qty));
    if (!STOCK_SKUS[body.sku]) return send(res, 400, { error: 'Choose a colour' });
    if (!['received','incoming','adjust'].includes(body.kind)) return send(res, 400, { error: 'Choose a type' });
    if (!Number.isFinite(qty) || qty === 0) return send(res, 400, { error: 'Enter a quantity in covers' });
    const m = { id:'s'+Date.now(), created_at:new Date().toISOString(), sku:body.sku, kind:body.kind, qty, note:body.note||null, expected_at: body.kind==='incoming' ? (body.expected_at||null) : null, received_at:null };
    mockStock.push(m); return send(res, 200, { success:true, movement:m });
  }
  if (body.action === 'receive') { const m = mockStock.find(x => x.id===body.id && x.kind==='incoming'); if (!m) return send(res, 404, { error:'No incoming order with that id' }); m.kind='received'; m.received_at=new Date().toISOString(); return send(res, 200, { success:true, movement:m }); }
  if (body.action === 'delete') { mockStock = mockStock.filter(x => x.id!==body.id); return send(res, 200, { success:true }); }
  return send(res, 400, { error: 'Unknown action' });
}

const server = http.createServer(async (req, res) => {
  const [rawPath, rawQuery] = req.url.split('?');
  const query = new URLSearchParams(rawQuery || '');

  if (rawPath === '/api/reviews') return handleReviews(req, res, query);
  if (rawPath === '/api/fulfilment') return handleFulfilment(req, res);
  if (rawPath === '/api/stock') return handleStock(req, res);
  if (rawPath === '/api/stock-level') {
    // Local stand-in for the public stock signal, matching live since the black batch landed on 25 Nov 2026.
    // To see the other states: { status: 'preorder', ships: '<date>', restock: '<date>' } or { status: 'out' }.
    // Switch the local state with /api/stock-level?dev=preorder (black sold out, selling as a pre-order),
    // ?dev=whiteout (also white sold out, no batch on order), ?dev=whitepre (black in stock, white a pre-order,
    // ships early February), ?dev=bothpre (both colours pre-order: black mid-January, white early February, as live
    // from 27 Dec 2026) or ?dev=ok. It stays until changed or restarted.
    const dev = query.get('dev');
    if (dev) globalThis.__devStock = dev;
    const st = globalThis.__devStock || 'ok';
    const black = st === 'ok' || st === 'whitepre' ? { status: 'ok' } : { status: 'preorder', ships: 'mid-January', restock: 'mid-January' };
    const white = st === 'whiteout' ? { status: 'out', restock: 'none' }
      : st === 'bothpre' || st === 'whitepre' ? { status: 'preorder', ships: 'early February', restock: 'early February' } : { status: 'ok' };
    return send(res, 200, { 'midnight-black': black, 'contrast-white': white });
  }
  if (rawPath === '/api/waitlist' && req.method === 'POST') {
    let b = ''; req.on('data', c => b += c); return req.on('end', () => { console.log('  [waitlist] ' + b); send(res, 200, { success: true }); });
  }
  if (rawPath === '/api/order-ref') {
    // Local stand-in for api/order-ref.js: a Midnight Black Twin Set reference.
    // Both after-purchase offers are shown unless the session id contains "nooffer" (so each state can be viewed).
    const sid = query.get('session_id') || 'pi_mockDEMO01';
    const out = { ref: orderRef(sid, [{ name: 'Midnight Black - Twin Set', qty: 1 }]), preorder: null,
      referral: { code: 'FRIENDTEST22', link: `http://localhost:${PORT}/?ref=FRIENDTEST22`, friend_off: 10, reward: 10, minimum: 80 } };
    if (!/nooffer/.test(sid)) out.rear_offer = { price: 80, was: 109, until: Math.floor(Date.now() / 1000) + 6 * 86400 };
    return send(res, 200, out);
  }
  if (rawPath === '/api/finance') {
    if ((req.headers['x-admin-token'] || '') !== DEV_ADMIN_TOKEN) return send(res, 401, { error: 'Admin token required' });
    const days = [];
    const now = Date.now();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now - i * 86400000).toISOString().slice(0, 10);
      const orders = 3 + Math.floor(Math.random() * 5);
      const gross = orders * 89;
      const fees = +(gross * 0.029 + orders * 0.3).toFixed(2);
      days.push({ day: d, gross, fees, refunds: 0, net: +(gross - fees).toFixed(2), orders, covers: orders * 2, adspend: 70 + Math.floor(Math.random() * 40) });
    }
    return send(res, 200, { days, payouts: [{ day: days[5].day, amount: 1200 }, { day: days[15].day, amount: 1900 }], total_payouts: 3100, ad_spend_available: true, window_days: 30 });
  }
  if (rawPath === '/api/create-checkout' && req.method === 'POST') {
    // Local preview only: the session comes from the production API, so Checkout lands on Stripe's own page
    // here too instead of falling back to the cart page. (Live mode: a completed test payment is a real order.)
    const raw = await new Promise(r => { let b = ''; req.on('data', c => { b += c; }); req.on('end', () => r(b)); });
    // The add-on order (api/_offers.js) is answered here, never sent to production: it lands on the local thank-you page.
    try { if (JSON.parse(raw || '{}').addon_for) { console.log('  [checkout] add-on Rear Seat Cover for', JSON.parse(raw).addon_for); return send(res, 200, { url: `http://localhost:${PORT}/confirmation.html?session_id=cs_test_addonnooffer` }); } } catch (e) {}
    try {
      const up = await fetch('https://www.altaradesign.com/api/create-checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw });
      const text = await up.text();
      res.writeHead(up.status, { 'Content-Type': up.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' });
      return res.end(text);
    } catch (e) { return send(res, 502, { error: 'Could not reach the checkout API: ' + e.message }); }
  }
  if (rawPath === '/api/contact' && req.method === 'POST') {
    const body = await readBody(req);
    console.log('  [contact] enquiry from', body?.email, '-', String(body?.message || '').slice(0, 60));
    return send(res, 200, { success: true });
  }
  if (rawPath === '/api/validate-code') {
    const code = String(query.get('code')||'').toUpperCase();
    const subtotal = query.has('subtotal') ? Number(query.get('subtotal')) : NaN;   // absent = not judged, as in api/validate-code.js
    if (boxingOn()) {   // Boxing Day: same refusal as api/validate-code.js
      const its = query.has('items') ? String(query.get('items')).split(',').map(s => { const [id, q] = s.split(':'); return { id, qty: parseInt(q, 10) || 1 }; }).filter(i => i.id) : null;
      if (!its || boxingSaving(its) > 0 || its.some(i => /^frontback-/.test(i.id))) return send(res, 400, { error: BOXING_NO_CODES, boxing: true });
    }
    if (code === 'DEV10')  return send(res, 200, { code, name: 'Dev 10% off', percent_off: 10, amount_off: null, currency: 'aud', minimum: null });
    if (/^FRIEND[A-Z0-9]{6}$/.test(code)) {   // a referral code (api/_offers.js): $10 off orders of $80 or more
      if (Number.isFinite(subtotal) && subtotal < 80) return send(res, 400, { error: `${code} unlocks at $80. Add $${(80 - subtotal).toFixed(2).replace(/\.00$/, '')} more.`, minimum: 80 });
      return send(res, 200, { code, name: "A friend's $10 off", percent_off: null, amount_off: 10, currency: 'aud', minimum: 80 });
    }
    if (code === 'FIVER')  return send(res, 200, { code, name: 'Five off', percent_off: null, amount_off: 5, currency: 'aud', minimum: null });
    if (code === 'SELLOUT10') {
      const minimum = 150;
      if (Number.isFinite(subtotal) && subtotal < minimum) {
        const short = (minimum - subtotal).toFixed(2).replace(/\.00$/, '');
        return send(res, 400, { error: `SELLOUT10 unlocks at $${minimum}. Add $${short} more.`, minimum });
      }
      return send(res, 200, { code, name: '$10 off — Sell-Out', percent_off: null, amount_off: 10, currency: 'aud', minimum });
    }
    return send(res, 404, { error: 'That code is not valid' });
  }

  let urlPath = rawPath;
  if (urlPath === '/') urlPath = '/index.html';
  // Clean URLs like production: /cart serves cart.html
  if (!path.extname(urlPath) && fs.existsSync(path.join(__dirname, decodeURIComponent(urlPath) + '.html'))) urlPath += '.html';

  const filePath = path.join(__dirname, decodeURIComponent(urlPath));
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';

  // Streams files and honours Range requests like the production host does, so <video> can seek locally.
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const size = st.size;
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      const start = range[1] ? +range[1] : Math.max(0, size - +range[2]);
      const end = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1;
      if (start >= size || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${size}` });
        res.end();
        return;
      }
      res.writeHead(206, { 'Content-Type': contentType, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes' });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType, 'Content-Length': size, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`Serving at http://localhost:${PORT}`);
  console.log(`Mock reviews API active — ${reviews.filter(r => r.approved).length} published, ${reviews.filter(r => !r.approved).length} pending`);
  console.log(`Moderation queue: http://localhost:${PORT}/admin-reviews.html  (token: ${DEV_ADMIN_TOKEN})`);
  console.log(`Fulfilment:       http://localhost:${PORT}/admin-orders.html   (token: ${DEV_ADMIN_TOKEN})`);
});
