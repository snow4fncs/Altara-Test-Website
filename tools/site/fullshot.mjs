// Full-page screenshot after scrolling through, so lazy photos are loaded. node tools/site/fullshot.mjs <page> <label> [width]
import puppeteer from 'puppeteer-core';
const [page, label, width] = process.argv.slice(2); const w = +width || 1440;
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const pg = await b.newPage(); await pg.setViewport({ width: w, height: 900, isMobile: w < 800, hasTouch: w < 800, deviceScaleFactor: 1 });
await pg.goto(`http://localhost:3000/${page === 'index' ? '' : page + '.html'}`, { waitUntil: 'networkidle0' });
const H = await pg.evaluate(() => document.body.scrollHeight);
for (let y = 0; y < H; y += 600) { await pg.evaluate(y => scrollTo(0, y), y); await new Promise(r => setTimeout(r, 250)); }
await pg.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('.rev').forEach(e => e.classList.add('in')); }); await new Promise(r => setTimeout(r, 800));
await pg.screenshot({ path: `temporary screenshots/full-${label}-${page}-${w}.png`, fullPage: true });
await b.close(); console.log('saved');
