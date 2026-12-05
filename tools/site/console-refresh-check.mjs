// Local check of the console's self-refresh (serve.mjs mock, token 'dev'): the count line carries an "updated" time,
// a quiet refresh does not redraw an unchanged page, and nothing is fetched while a tracking number is typed.
//   node tools/site/console-refresh-check.mjs
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 1400 });
let errors = 0, gets = 0;
pg.on('pageerror', e => { errors++; console.log('PAGE ERROR', e.message); });
pg.on('request', r => { if (r.method() === 'GET' && /\/api\/fulfilment/.test(r.url())) gets++; });
await pg.goto('http://localhost:3000/admin-orders.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(() => sessionStorage.setItem('altara-admin-token', 'dev'));
await pg.reload({ waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 1000));
const count1 = await pg.evaluate(() => document.getElementById('count').textContent);
console.log('count line:', count1);
const show = () => pg.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
await pg.evaluate(() => document.querySelector('article.card').setAttribute('data-probe', '1'));
let g0 = gets; await show(); await new Promise(r => setTimeout(r, 1500));
const kept = await pg.evaluate(() => !!document.querySelector('article.card[data-probe]'));
console.log('quiet refresh fetched:', gets - g0, '| page left as it was (nothing changed):', kept);
const inp = await pg.$('#tab-orders input[type="text"][data-track]');
await inp.type('TESTTRACK123'); await pg.evaluate(() => document.activeElement.blur());
g0 = gets; await show(); await new Promise(r => setTimeout(r, 1200));
const still = await pg.evaluate(() => (document.querySelector('#tab-orders input[type="text"][data-track]') || {}).value);
console.log('while a tracking number is typed, fetched:', gets - g0, '| typed text kept:', still);
await pg.evaluate(() => { const i = document.querySelector('#tab-orders input[type="text"][data-track]'); i.value = ''; });
g0 = gets; await pg.click('#refresh'); await new Promise(r => setTimeout(r, 1500));
console.log('Refresh button fetched:', gets - g0, '| count line:', await pg.evaluate(() => document.getElementById('count').textContent));
console.log(errors ? errors + ' page error(s)' : 'no page errors');
await b.close();
