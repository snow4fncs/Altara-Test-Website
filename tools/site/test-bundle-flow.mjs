// Shopper path for the Front & Back Set on localhost: choose Contrast White, add, read the drawer and the cart,
// then intercept the checkout request (nothing reaches Stripe). node tools/site/test-bundle-flow.mjs
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const pg = await b.newPage(); await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto('http://localhost:3000/product-rear-seat-cover.html', { waitUntil: 'networkidle0' });
await pg.evaluate(() => localStorage.removeItem('altara-cart'));
const state = () => pg.evaluate(() => ({ total: document.getElementById('rs-sum-now').textContent, btn: document.getElementById('add-to-cart-btn').textContent, order: document.getElementById('rs-sum').innerText.replace(/\s+/g, ' '), bnpl: document.getElementById('rs-bnpl').textContent, guarantee: document.getElementById('rs-guarantee').textContent, bar: document.getElementById('satc').innerText.replace(/\s+/g, ' ') }));
console.log('default:', await state());
await pg.evaluate(() => document.querySelector('.fb-opt[data-opt="rear"]').click()); console.log('rear only:', await state());
await pg.evaluate(() => document.querySelector('.fb-opt[data-opt="set"]').click());
await pg.evaluate(() => document.querySelector('.fb-sw[data-colour="contrast-white"]').click()); console.log('white set:', await state());
await pg.evaluate(() => document.getElementById('add-to-cart-btn').click()); await new Promise(r => setTimeout(r, 900));
console.log('cart:', await pg.evaluate(() => localStorage.getItem('altara-cart')));
console.log('drawer:', await pg.evaluate(() => { const d = document.querySelector('.ald-item'); const r = document.getElementById('ald-rows'); return (d ? d.innerText.replace(/\s+/g, ' ') : 'no drawer row') + ' || ' + (r ? r.innerText.replace(/\s+/g, ' ') : ''); }));
await pg.setRequestInterception(true); let sent = null;
pg.on('request', r => { if (r.url().includes('/api/create-checkout')) { sent = r.postData(); r.respond({ status: 200, contentType: 'application/json', body: '{"url":"http://localhost:3000/confirmation.html?test=1"}' }); } else r.continue(); });
await pg.goto('http://localhost:3000/cart.html', { waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 900));
console.log('cart page row:', await pg.evaluate(() => { const a = document.querySelector('.cart-item'); return a ? a.innerText.replace(/\s+/g, ' ') : 'none'; }));
console.log('summary:', await pg.evaluate(() => { const s = document.querySelector('.order-summary, .summary'); return s ? s.innerText.replace(/\s+/g, ' ').slice(0, 400) : 'none'; }));
await pg.evaluate(() => startCheckout()); await new Promise(r => setTimeout(r, 1200));
console.log('checkout sent:', sent);
console.log('errors:', errs.length ? errs : 'none');
await pg.screenshot({ path: 'temporary screenshots/bundle-cart.png' });
await b.close();
