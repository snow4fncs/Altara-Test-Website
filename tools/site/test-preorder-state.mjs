// What the shop says when Midnight Black has sold out and is selling as a pre-order (ships mid-January), and when
// Contrast White has sold out with no batch on order. Nothing may still say those covers "ship now" or promise
// Christmas delivery. Also Contrast White on pre-order (ships early February), alone and with black (27 Dec 2026).
// Uses the local server's switchable stock signal (/api/stock-level?dev=preorder|whiteout|whitepre|bothpre|ok)
// and always puts it back to ok. Do not run at the same time as the other browser tests: they share that signal.
// node tools/site/test-preorder-state.mjs
import puppeteer from 'puppeteer-core';
const base = process.env.BASE || 'http://localhost:3000';   // BASE=http://localhost:3001 for a second server copy
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const res = []; const ok = (t, p, n = '') => { res.push({ test: t, pass: p ? 'OK' : 'FAIL', note: String(n).slice(0, 110) }); console.error((p ? 'ok   ' : 'FAIL ') + t + (p ? '' : ' :: ' + String(n).slice(0, 260))); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const setStock = s => fetch(base + '/api/stock-level?dev=' + s).then(r => r.json());
const finish = async code => { await setStock('ok').catch(() => {}); console.table(res); console.log(res.filter(r => r.pass === 'FAIL').length, 'failures'); await b.close().catch(() => {}); process.exit(code); };
setTimeout(() => { console.log('TIMED OUT'); finish(1); }, 300000);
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
ok('black page: the bar gives no Christmas order-by date', !/15 Dec/i.test(t.bar) && (/mid-January/i.test(t.bar) || /boxing day|flash sale/i.test(t.bar)), t.bar);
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
ok('rear page, black set: button and phone bar say pre-order', /^pre-order · \$1[56]9/i.test(t.btn) && /PRE-ORDER$/i.test(t.bar) && /Full refund any time before it ships/.test(t.after), t.btn + ' | ' + t.bar);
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
ok('home page: the bar gives no 15 Dec order-by date', !/15 Dec/i.test(t) && (/mid-January/i.test(t) || /boxing day|flash sale/i.test(t)), t);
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

// ── Contrast White on pre-order too (27 Dec 2026): black mid-January, white early February ──
const WT = { id: 'contrast-white-twin', name: 'Contrast White Twin Set', price: 89, image: 'Product Photos/opt/twin-set-contrast-white-320.jpg', qty: 1 };
await setStock('bothpre');
pg = await open('product-contrast-white.html'); t = { btn: await q(pg, '#add-to-cart-btn'), top: await q(pg, '.pi-preorder-top'), steps: await q(pg, '.pi-steps'), panel: await q(pg, '.bf'), card: await q(pg, '.fbc'), all: await body(pg) };
ok('white page: pre-order, ships early February, not sold out', /pre-order/i.test(t.btn) && /Ships early February/i.test(t.top) && /Ships early February/i.test(t.steps) && !/sold out|notify me/i.test(t.all), t.btn + ' | ' + t.top);
ok('white page: the sale panel gives white’s own date', /early February/i.test(t.panel) && !/mid-January/i.test(t.panel), t.panel);
ok('white page: the Front & Back Set card ships together in early February', /whole set ships together in early February/i.test(t.card), t.card);
await pg.evaluate(() => document.getElementById('add-to-cart-btn').click()); await wait(1200);
t = await q(pg, '#cd-x-slot');
ok('white page cart: the Rear Seat Cover offer ships with the covers in early February', /ships with your front covers in early February/i.test(t), t);
await pg.close();
pg = await open('collection.html'); t = { tiles: await q(pg, '.product-tile'), panel: await q(pg, '.bf') };
ok('shop page: both tiles pre-order with their own dates, nothing sold out', /SHIPS MID-JANUARY[^|]*Midnight Black/i.test(t.tiles) && /SHIPS EARLY FEBRUARY[^|]*Contrast White/i.test(t.tiles) && !/sold out/i.test(t.tiles), t.tiles.slice(0, 200));
ok('shop page: the sale panel names each colour’s date', /Midnight Black ships mid-January/i.test(t.panel) && /Contrast White ships early February/i.test(t.panel), t.panel); await pg.close();
pg = await open('cart.html', [WT]); t = { item: await q(pg, '.cart-item'), all: await q(pg, '#cart-items-list'), offer: await q(pg, '#xsell-slot') };
ok('cart page, white Twin Set: pre-order, ships early February, no mixed-date note', /Pre-order · ships early February/.test(t.item) && !/ships together/i.test(t.all), t.item); await pg.close();
pg = await open('cart.html', [TW, WT]); t = { all: await q(pg, '#cart-items-list'), ship: await body(pg) };
ok('cart page, black + white: each line its own date, and the order ships together in early February', /ships mid-January/.test(t.all) && /ships early February/.test(t.all) && /Your order ships together in early February, in one parcel/.test(t.all) && /Pre-order in cart · ships early February/.test(t.ship), t.all);
await pg.close();
pg = await open('index.html', [TW, WT]); await pg.evaluate(() => window.openAlpineCart()); await wait(600); t = await q(pg, '#ald-items');
ok('shared cart, black + white: ships together in early February', /ships together in early February/.test(t), t); await pg.close();
await setStock('whitepre');
pg = await open('cart.html', [{ id: 'midnight-black', name: 'Midnight Black', price: 69, image: 'Product Photos/opt/img7-320.jpg', qty: 1 }]); t = await q(pg, '#xsell-slot');
ok('black in stock, white pre-order: a black cart is offered a second black set that ships now', /Second set, ships now/i.test(t) && /Midnight Black/.test(t), t); await pg.close();
pg = await open('product-midnight-black.html'); t = { btn: await q(pg, '#add-to-cart-btn'), all: await body(pg) };
ok('black in stock, white pre-order: black page buys normally', !/pre-order/i.test(t.btn), t.btn); await pg.close();

// ── back to normal: everything in stock ──
await setStock('ok');
pg = await open('product-midnight-black.html'); t = { bar: await q(pg, '.announce-bar .ab-msg.is-on'), panel: await q(pg, '.bf'), btn: await q(pg, '#add-to-cart-btn'), card: await q(pg, '.fbc') };
ok('in stock again: nothing says pre-order for black', !/pre-order/i.test(t.btn + t.panel) && /front covers ship now/i.test(t.card), t.bar + ' | ' + t.btn); await pg.close();
ok('no script errors', errs.length === 0, errs.join(' | '));
await finish(0);
