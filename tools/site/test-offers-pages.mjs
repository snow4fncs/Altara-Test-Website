// The browser side of the two after-purchase offers, on the local server's stand-in data (serve.mjs):
// the thank-you page cards, the Rear Seat Cover page's add-on view, and a friend's link saving its $10 off.
// Nothing reaches Stripe or production. node tools/site/test-offers-pages.mjs   (add "shots" to save pictures)
import puppeteer from 'puppeteer-core';
const base = 'http://localhost:3000', shots = process.argv.includes('shots');
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const res = []; const ok = (t, p, n = '') => { res.push({ test: t, pass: p ? 'OK' : 'FAIL', note: String(n).slice(0, 96) }); console.error((p ? 'ok   ' : 'FAIL ') + t + (p ? '' : ' :: ' + String(n).slice(0, 200))); };
// never hang: after 2 minutes print what there is and stop
setTimeout(() => { console.table(res); console.log('TIMED OUT after', res.length, 'checks'); process.exit(1); }, 120000);
const wait = ms => new Promise(r => setTimeout(r, ms));
const errs = [];
async function open(path, { cart = null, promo = undefined, keep = false } = {}) {
  const pg = await b.newPage(); await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  pg.on('pageerror', e => errs.push(path + ': ' + e.message));
  await pg.setRequestInterception(true); pg.__posts = [];
  pg.on('request', r => { const u = r.url();
    if (/facebook\.(com|net)|connect\.facebook|google-analytics|googletagmanager/.test(u)) return r.abort();
    if (u.includes('/api/create-checkout') && r.method() === 'POST') { pg.__posts.push(r.postData());
      if (!JSON.parse(r.postData() || '{}').addon_for) return r.respond({ status: 200, contentType: 'application/json', body: '{"url":"http://localhost:3000/confirmation.html?session_id=cs_test_paidnooffer"}' }); }
    r.continue(); });
  if (!keep) { await pg.goto(base + '/terms.html', { waitUntil: 'domcontentloaded' }); await pg.evaluate((c, p) => { if (c) localStorage.setItem('altara-cart', JSON.stringify({ items: c })); else localStorage.removeItem('altara-cart'); if (p === undefined) localStorage.removeItem('altara-promo'); else localStorage.setItem('altara-promo', JSON.stringify(p)); }, cart, promo); }
  await pg.goto(base + '/' + path, { waitUntil: 'domcontentloaded', timeout: 30000 }); await wait(2200);   // not 'load': with requests intercepted it can wait on a stray image
  return pg;
}
const txt = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const vis = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0; }, sel);
const TW = { id: 'midnight-black-twin', name: 'Midnight Black Twin Set', price: 89, image: 'Product Photos/opt/twin-set-midnight-black-320.jpg', qty: 1 };

// 1. thank-you page
{ const pg = await open('confirmation.html?session_id=cs_test_demo1');
  const rear = await txt(pg, '#conf-rear'), href = await pg.evaluate(() => document.getElementById('conf-rear-link').getAttribute('href'));
  ok('thank-you page: offers the Rear Seat Cover for $80, not $109, with an end date', (await vis(pg, '#conf-rear')) && /\$80/.test(rear) && /\$109/.test(rear) && /until \d+ \w+/.test(rear), rear);
  ok('thank-you page: the offer links to the add-on view for this order', href === 'product-rear-seat-cover.html?addon=cs_test_demo1', href);
  const link = await pg.evaluate(() => document.getElementById('conf-ref-link').value);
  ok('thank-you page: shows the customer\'s own link', (await vis(pg, '#conf-ref')) && /\?ref=FRIENDTEST22$/.test(link) && /Give \$10, get \$10/i.test(await txt(pg, '#conf-ref')), link);
  ok('thank-you page: no sideways scroll', !(await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
  if (shots) { await pg.evaluate(() => { document.querySelectorAll('*').forEach(e => { const s = getComputedStyle(e); if (s.animationName !== 'none') { e.style.animation = 'none'; e.style.opacity = '1'; e.style.transform = 'none'; } }); document.getElementById('conf-rear').scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); }); await wait(300); await pg.screenshot({ path: 'temporary screenshots/offers-thankyou.png' }); }
  await pg.close();
  const p2 = await open('confirmation.html?session_id=cs_test_nooffer9');
  ok('thank-you page: no Rear Seat Cover offer when it does not apply, link still shown', !(await vis(p2, '#conf-rear')) && (await vis(p2, '#conf-ref')));
  await p2.close(); }

// 2. the add-on view of the Rear Seat Cover page
{ const pg = await open('product-rear-seat-cover.html?addon=cs_test_demo1');
  const d = await pg.evaluate(() => ({ cls: document.documentElement.className, head: document.querySelector('.rs-price').innerText.replace(/\s+/g, ' '), pre: document.querySelector('#rs-pre').innerText.replace(/\s+/g, ' '),
    opts: [...document.querySelectorAll('.fb-opt')].filter(o => o.getClientRects().length).map(o => o.dataset.opt + ':' + o.innerText.replace(/\s+/g, ' ')).join(' || '),
    colour: getComputedStyle(document.getElementById('fb-colour')).display, sum: document.getElementById('rs-sum').innerText.replace(/\s+/g, ' '), btn: document.getElementById('add-to-cart-btn').innerText, bar: document.getElementById('satc').innerText.replace(/\s+/g, ' '), bnpl: document.getElementById('rs-bnpl').innerText }));
  ok('add-on view: page price is $80 against $109, with the end date', /v-addon/.test(d.cls) && /\$80/.test(d.head) && /\$109/.test(d.head) && /until \d+ \w+/.test(d.pre), d.head + ' | ' + d.pre);
  ok('add-on view: one choice only, the Rear Seat Cover at $80, no colour step', /^rear:/.test(d.opts) && !/\|\|/.test(d.opts) && /\$80/.test(d.opts) && d.colour === 'none', d.opts);
  ok('add-on view: Your order reads $80, saves $29, names the first order', /1 × Rear Seat Cover/.test(d.sum) && /\$109 \$80/.test(d.sum) && /save \$29/i.test(d.sum) && /Added to order ALT-/.test(d.sum), d.sum);
  ok('add-on view: button and phone bar say pre-order at $80', /pre-order · \$80/i.test(d.btn) && /\$80/.test(d.bar) && /pre-order/i.test(d.bar) && d.bnpl === '$20.00', d.btn + ' | ' + d.bar);
  if (shots) { await pg.evaluate(() => { document.querySelector('.pi-cat').scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); }); await wait(500); await pg.screenshot({ path: 'temporary screenshots/offers-addon-1.png' }); await pg.evaluate(() => window.scrollBy(0, 640)); await wait(500); await pg.screenshot({ path: 'temporary screenshots/offers-addon-2.png' }); }
  await Promise.all([pg.waitForNavigation({ waitUntil: 'load', timeout: 15000 }).catch(() => {}), pg.evaluate(() => document.getElementById('add-to-cart-btn').click())]); await wait(600);
  const sent = pg.__posts[0] ? JSON.parse(pg.__posts[0]) : null;
  const cartAfter = await pg.evaluate(() => localStorage.getItem('altara-cart')).catch(() => 'unreadable');
  ok('add-on view: goes straight to payment for that order, nothing put in the cart', !!sent && sent.addon_for === 'cs_test_demo1' && !sent.items && /confirmation\.html/.test(pg.url()) && cartAfter === null, pg.__posts[0] + ' -> ' + pg.url() + ' cart ' + cartAfter);
  await pg.close();
  const p2 = await open('product-rear-seat-cover.html?addon=cs_test_nooffer1');
  const n = await p2.evaluate(() => ({ cls: document.documentElement.className, btn: document.getElementById('add-to-cart-btn').innerText, head: document.querySelector('.rs-price').innerText.replace(/\s+/g, ' ') }));
  ok('add-on link after the offer has ended: the ordinary page at $109', !/v-addon/.test(n.cls) && /\$109/.test(n.head) && !/\$80/.test(n.head) && /\$169/.test(n.btn), n.head + ' | ' + n.btn);
  await p2.close(); }

// 3. a friend's link
{ const pg = await open('index.html?ref=FRIENDTEST22'); await wait(600);
  const note = await txt(pg, '.ref-note'), saved = await pg.evaluate(() => JSON.parse(localStorage.getItem('altara-promo') || 'null'));
  ok('friend link: says the $10 off is saved', /friend.s \$10 off is saved/i.test(note) && /orders of \$80 or more/.test(note), note);
  ok('friend link: the code is saved for the cart', !!saved && saved.code === 'FRIENDTEST22' && saved.amount_off === 10 && saved.minimum === 80, JSON.stringify(saved));
  if (shots) await pg.screenshot({ path: 'temporary screenshots/offers-friend-link.png' });
  await pg.evaluate(i => { localStorage.setItem('altara-cart', JSON.stringify({ items: [i] })); window.__alpinePaint(); window.openAlpineCart(); }, TW); await wait(500);
  const rows = await txt(pg, '#ald-rows'), label = await txt(pg, '#ald-checkout-label');
  ok('friend link, shared cart: $10 comes off, shipping stays free, total $79', /Code FRIENDTEST22 -\$10/.test(rows) && /Shipping Free/.test(rows) && /Total \$79/.test(rows) && /\$79/.test(label), rows);
  await Promise.all([pg.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {}), pg.evaluate(() => document.getElementById('ald-checkout').click())]); await wait(400);
  const sent = pg.__posts[0] ? JSON.parse(pg.__posts[0]) : null;
  ok('friend link, shared cart: checkout is sent the code', !!sent && sent.promo_code === 'FRIENDTEST22' && sent.items[0].id === 'midnight-black-twin', pg.__posts[0]);
  await pg.close();
  const promo = { code: 'FRIENDTEST22', name: "A friend's $10 off", percent_off: null, amount_off: 10, currency: 'aud', minimum: 80 };
  const pd = await open('product-midnight-black.html', { promo });
  await pd.evaluate(() => document.getElementById('add-to-cart-btn').click()); await wait(900);
  const r2 = await txt(pd, '#cd-rows');
  ok('friend link, product page cart: $10 off, shipping free, total $79', /FRIENDTEST22/.test(r2) && /-\$10\.00/.test(r2) && /Shipping Free/.test(r2) && /Total \$79\.00/.test(r2), r2);
  const bar = await txt(pd, '.announce-bar');
  ok('friend link: later pages keep saying the $10 off is saved', /friend.s \$10 off is saved/i.test(bar), bar);
  await pd.close();
  const pc = await open('cart.html', { cart: [TW], promo });
  const sum = await pc.evaluate(() => { const e = document.getElementById('summary-total') || document.querySelector('.summary-total, #total, .order-total'); const s = document.querySelector('.order-summary, .summary, #order-summary'); return (s ? s.innerText : document.body.innerText).replace(/\s+/g, ' '); });
  ok('friend link, cart page: $10 off, shipping free, total $79', /FRIENDTEST22/.test(sum) && /Free/.test(sum) && /\$79\.00/.test(sum) && !/\$88\.95/.test(sum), sum.slice(0, 200));
  await pc.close();
  const bad = await open('index.html?ref=NOPE1234'); await wait(500);
  ok('an unknown link: nothing saved, nothing shown', (await bad.evaluate(() => localStorage.getItem('altara-promo'))) === null && !(await vis(bad, '.ref-note')));
  await bad.close(); }

ok('no script errors', errs.length === 0, errs.join(' | '));
console.table(res); console.log(res.filter(r => r.pass === 'FAIL').length, 'failures');
await b.close(); process.exit(0);
