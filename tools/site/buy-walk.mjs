// Phone walk of the buying path as an Instagram in-app shopper: land, add to cart, checkout, counting taps.
// The checkout request is caught and answered locally, so no Stripe session is made.
//   node tools/site/buy-walk.mjs <base> <path> <out dir> <tag>
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:3000', path = process.argv[3] || '/product-midnight-black', out = process.argv[4], tag = process.argv[5] || 'w';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const pg = await b.newPage();
await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
await pg.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 330.0');
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.setRequestInterception(true);
const co = [];
pg.on('request', r => { if (/create-checkout/.test(r.url())) { co.push(r.postData()); r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ url: 'about:blank#stripe' }) }); } else r.continue(); });
const t0 = Date.now();
await pg.goto(base + path, { waitUntil: 'networkidle2', timeout: 60000 });
console.log('loaded', Date.now() - t0, 'ms');
await new Promise(r => setTimeout(r, 1200));
const shot = async n => pg.screenshot({ path: `${out}/${tag}-${n}.jpg`, type: 'jpeg', quality: 70 });
for (let i = 0; i < 3; i++) { await pg.evaluate(y => window.scrollTo(0, y), i * 780); await new Promise(r => setTimeout(r, 500)); await shot('s' + i); }
const vis = () => pg.evaluate(() => [...document.querySelectorAll('button, a')].filter(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 60 && r.height > 28 && r.top >= 0 && r.bottom <= innerHeight && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.1; }).map(e => (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40) + ' [' + (e.id || e.className.toString().slice(0, 30)) + ']').filter(t => t.length > 4));
console.log('VISIBLE at scroll 1560:', JSON.stringify(await vis()));
// tap the sticky add to cart
const tapped = await pg.evaluate(() => { const c = [...document.querySelectorAll('button, a')].filter(e => /add to cart/i.test(e.innerText || '') && e.getBoundingClientRect().top >= 0 && e.getBoundingClientRect().bottom <= innerHeight && e.getBoundingClientRect().width > 0); if (c[0]) { c[0].click(); return (c[0].id || c[0].className) + ' | ' + c[0].innerText; } return null; });
console.log('tapped:', tapped);
await new Promise(r => setTimeout(r, 1500)); await shot('after-add');
console.log('VISIBLE after add:', JSON.stringify(await vis()));
const t2 = await pg.evaluate(() => { const c = [...document.querySelectorAll('button, a')].filter(e => /checkout|pay now|buy now/i.test(e.innerText || '') && e.getBoundingClientRect().top >= 0 && e.getBoundingClientRect().bottom <= innerHeight && e.getBoundingClientRect().width > 0); if (c[0]) { const h = c[0].getAttribute('href'); c[0].click(); return (c[0].id || c[0].className) + ' | ' + c[0].innerText.replace(/\s+/g, ' ') + ' | href ' + h; } return null; });
console.log('tapped 2:', t2);
await new Promise(r => setTimeout(r, 2500)); await shot('after-2');
console.log('url now', pg.url(), '| checkout posts', co.length, co[0] ? co[0].slice(0, 300) : '');
console.log('VISIBLE now:', JSON.stringify(await vis()));
console.log('errors', errs.length, errs.slice(0, 2));
await b.close();
