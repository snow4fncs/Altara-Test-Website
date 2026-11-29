// Scrolls a page so lazy images load, reports the "In the car" photos and screenshots that section and the top.
// node tools/site/cg-check.mjs [page]
import puppeteer from 'puppeteer-core';
const page = process.argv[2] || 'product-rear-seat-cover';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const pg = await b.newPage();
await pg.setViewport({ width: 1440, height: 900 });
await pg.goto(`http://localhost:3000/${page}.html`, { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 1200));
await pg.screenshot({ path: `temporary screenshots/site-cg-${page}-top.png` });
await pg.evaluate(() => document.querySelector('.cg').scrollIntoView());
await new Promise(r => setTimeout(r, 2000));
console.log(await pg.evaluate(() => [...document.querySelectorAll('.cg img')].map(i => `${i.getAttribute('src')} ${i.naturalWidth}`)));
await pg.screenshot({ path: `temporary screenshots/site-cg-${page}-cg.png` });
await b.close();
