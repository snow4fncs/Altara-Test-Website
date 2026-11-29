// node tools/site/probe.mjs <page> <js expression> [width]
import puppeteer from 'puppeteer-core';
const [page, expr, width] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const pg = await b.newPage(); await pg.setViewport({ width: +width || 390, height: 844, isMobile: (+width || 390) < 800, hasTouch: true, deviceScaleFactor: 2 });
pg.on('pageerror', e => console.log('PAGE ERROR', e.message));
await pg.goto(`http://localhost:3000/${page}.html`, { waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 800));
console.log(JSON.stringify(await pg.evaluate(expr), null, 1));
await b.close();
