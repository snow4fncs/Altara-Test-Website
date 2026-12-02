// The cart's add-on offer (alpine.js 2a): a Twin Set is offered the Rear Seat Cover at the Front & Back Set price,
// a Rear Seat Cover the front pair, both together the set price. Checked in the product pages' drawer, the shared
// drawer and the cart page, down to the checkout request (intercepted: nothing reaches Stripe).
// Local only: node tools/site/test-set-offer.mjs
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:3000';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const res = []; const ok = (t, p, n = '') => res.push({ test: t, pass: p ? 'OK' : 'FAIL', note: String(n).slice(0, 90) });
const wait = ms => new Promise(r => setTimeout(r, ms));
const errs = [];
async function open(path, cartItems) {
  const pg = await b.newPage(); await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  pg.on('pageerror', e => errs.push(path + ': ' + e.message));
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (/facebook\.(com|net)|connect\.facebook|google-analytics|googletagmanager/.test(u)) return r.abort();
    if (u.includes('/api/create-checkout')) { pg.__sent = r.postData(); return r.respond({ status: 200, contentType: 'application/json', body: '{"url":"http://localhost:3000/confirmation.html?test=1"}' }); }
    r.continue(); });
  await pg.goto(base + '/' + path, { waitUntil: 'domcontentloaded' });
  await pg.evaluate(items => { if (items) localStorage.setItem('altara-cart', JSON.stringify({ items })); else localStorage.removeItem('altara-cart'); localStorage.removeItem('altara-promo'); }, cartItems || null);
  await pg.reload({ waitUntil: 'networkidle0' }); await wait(500);
  return pg;
}
const cartOf = pg => pg.evaluate(() => (JSON.parse(localStorage.getItem('altara-cart') || '{"items":[]}').items || []).map(i => i.id + ' x' + i.qty + ' $' + i.price).join(', '));
const txt = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const TW = (c, q = 1) => ({ id: c + '-twin', name: (c === 'midnight-black' ? 'Midnight Black' : 'Contrast White') + ' Twin Set', price: 89, image: 'Product Photos/opt/twin-set-' + c + '-320.jpg', qty: q });
const REAR = { id: 'rear-seat-cover', name: 'Rear Seat Cover', price: 109, image: 'Product Photos/opt/rear-pro-studio2-320.jpg', qty: 1 };
const SET = c => ({ id: 'frontback-' + c, name: 'Front & Back Set', price: 169, image: 'Product Photos/opt/frontback-' + c + '-320.jpg', qty: 1 });

// 1. front cover pages: add a Twin Set the normal way, take the offer in the drawer
for (const c of ['midnight-black', 'contrast-white']) {
  const pg = await open('product-' + c + '.html');
  await pg.evaluate(() => document.getElementById('add-to-cart-btn').click()); await wait(900);
  const offer = await txt(pg, '#cd-x-slot');
  ok(`${c} page drawer: Twin Set is offered the Rear Seat Cover for +$80`, /Rear Seat Cover/.test(offer) && /\+\$80/.test(offer) && /\$109/.test(offer) && /front covers still ship now/i.test(offer), offer);
  ok(`${c} page drawer: total before is $89`, /\$89\.00/.test(await txt(pg, '#cd-checkout-label')), await txt(pg, '#cd-checkout-label'));
  await pg.evaluate(() => document.getElementById('cd-x-add').click()); await wait(500);
  ok(`${c} page drawer: taking it leaves one Front & Back Set at $169`, (await cartOf(pg)) === `frontback-${c} x1 $169`, await cartOf(pg));
  ok(`${c} page drawer: total after is $169, no further add-on`, /\$169\.00/.test(await txt(pg, '#cd-checkout-label')) && (await txt(pg, '#cd-x-slot')) === '', (await txt(pg, '#cd-checkout-label')) + ' | ' + (await txt(pg, '#cd-x-slot')));
  await pg.close();
}
// 2. two Twin Sets (Full Car pricing): the honest difference is +$99
{ const pg = await open('product-midnight-black.html', [TW('midnight-black', 2)]);
  await pg.evaluate(() => window.openCartDrawer()); await wait(500);
  const offer = await txt(pg, '#cd-x-slot'), before = await txt(pg, '#cd-checkout-label');
  await pg.evaluate(() => document.getElementById('cd-x-add').click()); await wait(500);
  const after = await txt(pg, '#cd-checkout-label');
  ok('two Twin Sets: offer says +$99 and totals move $159 to $258', /\+\$99/.test(offer) && /\$159\.00/.test(before) && /\$258\.00/.test(after), `${offer} | ${before} | ${after}`);
  ok('two Twin Sets: cart is one Twin Set and one set', (await cartOf(pg)) === 'midnight-black-twin x1 $89, frontback-midnight-black x1 $169', await cartOf(pg));
  await pg.close(); }
// 3. the drawer no longer shows a pair discount for things that are not single covers
{ const pg = await open('product-midnight-black.html', [SET('midnight-black'), REAR]);
  await pg.evaluate(() => window.openCartDrawer()); await wait(500);
  const rows = await txt(pg, '#cd-rows');
  ok('set + rear cover: no Twin Set bundle discount shown, total $278', !/bundle/i.test(rows) && /\$278\.00/.test(rows), rows);
  await pg.close(); }
// 4. cart page
{ let pg = await open('cart.html', [TW('midnight-black')]);
  let offer = await txt(pg, '#xsell-slot');
  ok('cart page: Twin Set is offered the Rear Seat Cover for +$80', /Rear Seat Cover/.test(offer) && /\+\$80/.test(offer) && /\$109/.test(offer), offer);
  await pg.evaluate(() => document.getElementById('xsell-add').click()); await wait(500);
  ok('cart page: taking it leaves one set at $169', (await cartOf(pg)) === 'frontback-midnight-black x1 $169' && (await txt(pg, '#xsell-slot')) === '', await cartOf(pg));
  await pg.evaluate(() => startCheckout()); await wait(900);
  ok('cart page: checkout is asked for the set', pg.__sent && JSON.parse(pg.__sent).items.length === 1 && JSON.parse(pg.__sent).items[0].id === 'frontback-midnight-black', pg.__sent);
  await pg.close();
  pg = await open('cart.html', [REAR]); offer = await txt(pg, '#xsell-slot');
  ok('cart page: Rear Seat Cover alone is offered the front pair for +$60', /Midnight Black Twin Set/.test(offer) && /\+\$60/.test(offer) && /\$89/.test(offer), offer);
  await pg.evaluate(() => document.getElementById('xsell-add').click()); await wait(500);
  ok('cart page: taking it leaves one set', (await cartOf(pg)) === 'frontback-midnight-black x1 $169', await cartOf(pg));
  await pg.close();
  pg = await open('cart.html', [TW('contrast-white'), REAR]); offer = await txt(pg, '#xsell-slot');
  ok('cart page: both bought separately are offered the set price', /Save \$29/.test(offer) && /\$169, not \$198/.test(offer), offer);
  await pg.evaluate(() => document.getElementById('xsell-add').click()); await wait(500);
  ok('cart page: applying it leaves one white set', (await cartOf(pg)) === 'frontback-contrast-white x1 $169', await cartOf(pg));
  await pg.close();
  pg = await open('cart.html', [{ id: 'midnight-black', name: 'Midnight Black', price: 69, image: 'Product Photos/opt/img7-320.jpg', qty: 1 }]); offer = await txt(pg, '#xsell-slot');
  ok('cart page: a single cover keeps the older offer', !/Rear Seat Cover/.test(offer) && offer.length > 0, offer);
  await pg.close(); }
// 5. shared drawer (home page)
{ const pg = await open('index.html', [TW('midnight-black')]);
  await pg.evaluate(() => window.openAlpineCart()); await wait(500);
  const offer = await txt(pg, '#ald-x');
  ok('shared drawer: Twin Set is offered the Rear Seat Cover for +$80', /Rear Seat Cover/.test(offer) && /\+\$80/.test(offer), offer);
  await pg.evaluate(() => document.getElementById('ald-x-add').click()); await wait(500);
  ok('shared drawer: taking it leaves one set, checkout reads $169', (await cartOf(pg)) === 'frontback-midnight-black x1 $169' && /\$169/.test(await txt(pg, '#ald-checkout-label')) && (await txt(pg, '#ald-x')) === '', (await cartOf(pg)) + ' | ' + (await txt(pg, '#ald-checkout-label')));
  const over = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok('shared drawer: no sideways scroll', !over);
  await pg.close(); }
ok('no script errors', errs.length === 0, errs.join(' | '));
console.table(res); console.log(res.filter(r => r.pass === 'FAIL').length, 'failures');
await b.close(); process.exit(0);
