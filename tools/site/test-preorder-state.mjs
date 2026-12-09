// What the shop says when Midnight Black has sold out and is selling as a pre-order (ships mid-January), and when
// Contrast White has sold out with no batch on order. Nothing may still say those covers "ship now" or promise
// Christmas delivery. Uses the local server's switchable stock signal (/api/stock-level?dev=preorder|whiteout|ok)
// and always puts it back to ok. Do not run at the same time as the other browser tests: they share that signal.
// node tools/site/test-preorder-state.mjs
import puppeteer from 'puppeteer-core';
const base = 'http://localhost:3000';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const res = []; const ok = (t, p, n = '') => { res.push({ test: t, pass: p ? 'OK' : 'FAIL', note: String(n).slice(0, 110) }); console.error((p ? 'ok   ' : 'FAIL ') + t + (p ? '' : ' :: ' + String(n).slice(0, 260))); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const setStock = s => fetch(base + '/api/stock-level?dev=' + s).then(r => r.json());
const finish = async code => { await setStock('ok').catch(() => {}); console.table(res); console.log(res.filter(r => r.pass === 'FAIL').length, 'failures'); await b.close().catch(() => {}); process.exit(code); };
setTimeout(() => { console.log('TIMED OUT'); finish(1); }, 170000);
const errs = [];
async function open(path, cart) {
  const pg = await b.newPage(); await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  pg.on('pageerror', e => errs.push(path + ': ' + e.message));
  await pg.setRequestInterception(true); pg.on('request', r => (/facebook\.(com|net)|connect\.facebook|google-analytics|googletagmanager/.test(r.url()) ? r.abort() : r.continue()));
  await pg.goto(base + '/terms.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(c => { sessionStorage.removeItem('altara-stock'); localStorage.removeItem('altara-promo'); if (c) localStorage.setItem('altara-cart', JSON.stringify({ items: c })); else localStorage.removeItem('altara-cart'); }, cart || null);
  await pg.goto(base + '/' + path, { waitUntil: 'domcontentloaded' }); await wait(2500); return pg;
}
const q = (pg, sel) => pg.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' || '), sel);
const body = pg => pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const TW = { id: 'midnight-black-twin', name: 'Midnight Black Twin Set', price: 89, image: 'Product Photos/opt/twin-set-midnight-black-320.jpg', qty: 1 };
const SET = { id: 'frontback-midnight-black', name: 'Front & Back Set · Midnight Black', price: 169, image: 'Product Photos/opt/frontback-midnight-black-320.jpg', qty: 1 };
const stale = t => /end of (December|November)/i.test(t);

// ── Midnight Black on pre-order ──
await setStock('preorder');
let pg = await open('product-midnight-black.html');
let t = { bar: await q(pg, '.announce-bar .ab-msg.is-on'), panel: await q(pg, '.bf'), btn: await q(pg, '#add-to-cart-btn'), card: await q(pg, '.fbc'), steps: await q(pg, '.pi-steps'), top: await q(pg, '.pi-preorder-top') };
ok('black page: the bar gives the ship date, not a Christmas order-by date', /pre-order/i.test(t.bar) && /mid-January/i.test(t.bar) && !/15 Dec/i.test(t.bar), t.bar);
ok('black page: the sale panel no longer says order by 15 Dec', !!t.panel && !/15 Dec/i.test(t.panel) && /mid-January/i.test(t.panel), t.panel);
ok('black page: button, note and steps say pre-order, ships mid-January', /pre-order/i.test(t.btn) && /Ships mid-January/i.test(t.top) && /Ships mid-January/i.test(t.steps), t.btn + ' | ' + t.steps);
ok('black page: the Front & Back Set card says the whole set ships together', /whole set ships together in mid-January/i.test(t.card) && !/ship now/i.test(t.card), t.card);
await pg.evaluate(() => document.getElementById('add-to-cart-btn').click()); await wait(1200);
t = await q(pg, '#cd-x-slot');
ok('black page cart: the Rear Seat Cover offer says one parcel, not "still ship now"', /ships with your front covers in mid-January/i.test(t) && !/still ship now/i.test(t), t);
ok('black page: no old date left on the page', !stale(await body(pg)));
await pg.close();

pg = await open('product-rear-seat-cover.html');
t = { opts: await q(pg, '.fb-opt'), sum: await q(pg, '#rs-sum'), btn: await q(pg, '#add-to-cart-btn'), bar: await q(pg, '#satc'), after: await q(pg, '.rs-after') };
ok('rear page, black set: option and Your order say pre-order, one parcel', /ships together mid-January, one parcel/i.test(t.opts) && /Front seat cover, Midnight Black Pre-order\. Ships in mid-January\./.test(t.sum) && /Ships with your front covers in mid-January/.test(t.sum) && !/ships? now/i.test(t.opts + t.sum), t.sum);
ok('rear page, black set: button and phone bar say pre-order', /^pre-order · \$169/i.test(t.btn) && /PRE-ORDER$/i.test(t.bar) && /Full refund any time before it ships/.test(t.after), t.btn + ' | ' + t.bar);
await pg.evaluate(() => document.querySelector('.fb-sw[data-colour="contrast-white"]').click()); await wait(300);
t = { sum: await q(pg, '#rs-sum'), btn: await q(pg, '#add-to-cart-btn'), opts: await q(pg, '.fb-opt.active') };
ok('rear page, white set (in stock): front covers ship now again', /Front seat cover, Contrast White Ships now from Sydney/.test(t.sum) && /second parcel/.test(t.sum) && /^add to cart/i.test(t.btn) && /ship now/i.test(t.opts), t.sum);
ok('rear page: no old date left on the page', !stale(await body(pg)));
await pg.close();
pg = await open('product-rear-seat-cover.html?v=set'); t = await q(pg, '#rs-pre');
ok('set page: the header says the whole set ships together', /whole set ships together in mid-January/i.test(t) && !/ship now/i.test(t), t); await pg.close();

pg = await open('collection.html'); t = { tiles: await q(pg, '.product-tile'), panel: await q(pg, '.bf') };
ok('shop page: black tile says pre-order, ships mid-January; panel has no order-by date', /PRE-ORDER SHIPS MID-JANUARY[^|]*Midnight Black/i.test(t.tiles) && !/15 Dec/i.test(t.panel), t.tiles.slice(0, 160) + ' | ' + t.panel); await pg.close();
pg = await open('index.html'); t = await q(pg, '.announce-bar .ab-msg.is-on');
ok('home page: the bar gives the ship date, not 15 Dec', /mid-January/i.test(t) && !/15 Dec/i.test(t), t);
ok('home page: no old date left on the page', !stale(await body(pg))); await pg.close();

pg = await open('cart.html', [TW]); t = { item: await q(pg, '.cart-item'), offer: await q(pg, '#xsell-slot') };
ok('cart page, black Twin Set: line says pre-order, offer says one parcel', /Pre-order · ships mid-January/.test(t.item) && /ships with your front covers in mid-January/i.test(t.offer), t.item + ' | ' + t.offer); await pg.close();
pg = await open('cart.html', [SET]); t = await q(pg, '.cart-item');
ok('cart page, black set: the whole set ships together', /whole set ships together mid-January/i.test(t) && !/ships now/i.test(t), t); await pg.close();
pg = await open('index.html', [SET]); await pg.evaluate(() => window.openAlpineCart()); await wait(600); t = await q(pg, '#ald-items');
ok('shared cart, black set: the whole set ships together', /whole set ships together mid-January/i.test(t) && !/ship now/i.test(t), t); await pg.close();

// ── Contrast White also sold out, nothing on order ──
await setStock('whiteout');
pg = await open('product-contrast-white.html'); t = { note: await q(pg, '.pi-soldout-top, #pi-lowstock, .pi-preorder-top'), panel: await q(pg, '.bf'), btn: await q(pg, '#add-to-cart-btn'), all: await body(pg) };
ok('white page: sold out, with no promise of a next batch and no sale panel', /sold out/i.test(t.all) && !/next batch lands/i.test(t.all) && t.panel === '', t.note + ' | panel: ' + t.panel); await pg.close();
pg = await open('collection.html'); t = await q(pg, '.product-tile');
ok('shop page: white tile and its button say sold out', /SOLD OUT[^|]*Contrast White[^|]*SOLD OUT/i.test(t), t.slice(0, 140)); await pg.close();
pg = await open('product-rear-seat-cover.html'); t = await pg.evaluate(() => { const w = document.querySelector('.fb-sw[data-colour="contrast-white"]'); return w.disabled + ' ' + w.innerText.replace(/\s+/g, ' '); });
ok('rear page: white front covers cannot be chosen', /^true .*sold out/i.test(t), t); await pg.close();

// ── back to normal: everything in stock ──
await setStock('ok');
pg = await open('product-midnight-black.html'); t = { bar: await q(pg, '.announce-bar .ab-msg.is-on'), panel: await q(pg, '.bf'), btn: await q(pg, '#add-to-cart-btn'), card: await q(pg, '.fbc') };
ok('in stock again: Christmas order-by date is back and nothing says pre-order for black', /15 Dec/i.test(t.bar) && /15 Dec/i.test(t.panel) && !/pre-order/i.test(t.btn) && /front covers ship now/i.test(t.card), t.bar + ' | ' + t.btn); await pg.close();
ok('no script errors', errs.length === 0, errs.join(' | '));
await finish(0);
