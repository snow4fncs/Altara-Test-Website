// Phone walk-through of the set landing page: what an ad click sees, screen by screen, then add and checkout request.
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'https://www.altaradesign.com';
const path = process.argv[3] || '/product-rear-seat-cover';
const out = process.argv[4] || '/private/tmp/claude-501/-Users-samuelnguyen-Website-Design/6b25329d-571c-47d2-8b1a-c904daf0de82/scratchpad/pass30';
const tag = process.argv[5] || 'land';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const pg = await b.newPage();
await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await pg.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 330.0');
const errs = []; pg.on('pageerror', e => errs.push(e.message));
const t0 = Date.now();
await pg.goto(base + path, { waitUntil: 'networkidle2', timeout: 60000 });
console.log('loaded in', Date.now() - t0, 'ms');
await new Promise(r => setTimeout(r, 1200));
const H = await pg.evaluate(() => document.documentElement.scrollHeight);
console.log('page height', H, 'screens', (H / 844).toFixed(1));
for (let i = 0; i < 4; i++) {
  await pg.evaluate(y => window.scrollTo(0, y), i * 760); await new Promise(r => setTimeout(r, 500));
  await pg.screenshot({ path: `${out}/${tag}-${i}.jpg`, type: 'jpeg', quality: 60 });
}
const info = await pg.evaluate(() => {
  const r = e => e ? Math.round(e.getBoundingClientRect().top + scrollY) : null;
  const btn = document.getElementById('add-to-cart-btn');
  return { h1: (document.querySelector('h1') || {}).innerText, addBtnText: btn && btn.innerText, addBtnY: r(btn), chooserY: r(document.querySelector('.fb-opt')), priceTexts: [...document.querySelectorAll('.fb-opt')].map(o => o.innerText.replace(/\s+/g, ' ').slice(0, 140)), when: (document.getElementById('fb-when') || {}).innerText };
});
console.log(JSON.stringify(info, null, 1));
console.log('script errors', errs.length, errs.slice(0, 2));
await b.close();
