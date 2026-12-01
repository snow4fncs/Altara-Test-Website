// Phone (or desktop) screenshots of one page at successive scroll positions, so fixed bars and the buy area
// can be checked the way a shopper sees them, one screen at a time.
// usage (repo root, dev server on :3000): node tools/site/scrollshots.mjs <label> <path> [screens=6] [phone|desk]
//   e.g. node tools/site/scrollshots.mjs rear-before "product-rear-seat-cover.html?v=set" 7
//   saves to "temporary screenshots/scroll-<label>-<n>.png"
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const label = process.argv[2] || 'check';
const path = process.argv[3] || 'product-rear-seat-cover.html';
const screens = parseInt(process.argv[4] || '6', 10);
const kind = process.argv[5] || 'phone';
const dir = 'temporary screenshots';
fs.mkdirSync(dir, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
const vp = kind === 'phone' ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900, deviceScaleFactor: 1 };
await page.setViewport(vp);
if (kind === 'phone') await page.setUserAgent(UA);
// keep simulated visits out of the ad account and analytics
await page.setRequestInterception(true);
page.on('request', r => (/facebook\.(com|net)|connect\.facebook|google-analytics|googletagmanager/.test(r.url()) ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.goto('http://localhost:3000/' + path, { waitUntil: 'networkidle2', timeout: 45000 });
await new Promise(r => setTimeout(r, 1200));
await page.evaluate(() => document.querySelectorAll('.rev').forEach(el => { el.style.transition = 'none'; el.classList.add('in'); }));
const step = Math.round(vp.height * 0.82);
for (let i = 0; i < screens; i++) {
  await page.evaluate(y => window.scrollTo(0, y), i * step);
  await new Promise(r => setTimeout(r, 650));
  const out = `${dir}/scroll-${label}-${i + 1}.png`;
  await page.screenshot({ path: out });
  console.log('saved', out);
}
const h = await page.evaluate(() => document.documentElement.scrollHeight);
console.log('page height', h, 'screens to the end', Math.ceil(h / step), errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
await browser.close();
