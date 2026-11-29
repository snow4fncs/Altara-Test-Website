// Drives the local orders console (serve.mjs mock, token 'dev') through a split shipment of the sample
// Front & Back Set order o6: it should sit in To ship with a part-ship button, then move to the pre-order
// list with its first parcel recorded. Local only. node tools/site/test-console.mjs
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 1600 });
pg.on('pageerror', e => console.log('PAGE ERROR', e.message));
pg.on('dialog', d => d.accept());
await pg.goto('http://localhost:3000/admin-orders.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(() => sessionStorage.setItem('altara-admin-token', 'dev'));
await pg.reload({ waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 1200));
const sections = async () => pg.evaluate(() => [...document.querySelectorAll('h2.sec')].map(h => {
  const out = { title: h.textContent.trim(), cards: [] }; let el = h.nextElementSibling;
  while (el && !(el.matches && el.matches('h2.sec'))) { if (el.matches('article.card')) out.cards.push(el.querySelector('.ref').textContent + ' | ' + el.querySelector('.meta').innerText.slice(0, 220) + ' | buttons: ' + [...el.querySelectorAll('button.go')].map(x => x.textContent).join(', ')); el = el.nextElementSibling; }
  out.pick = h.nextElementSibling && h.nextElementSibling.matches('.pick') ? h.nextElementSibling.innerText.replace(/\s+/g, ' ') : '';
  return out; }));
const before = await sections();
console.log('BEFORE'); before.forEach(s => { console.log(' ' + s.title + (s.pick ? '  [' + s.pick + ']' : '')); s.cards.filter(c => /Front & Back|FRONTBACK|Test Frontback|Rear/i.test(c)).forEach(c => console.log('   ' + c)); });
await pg.type('[data-track="o6"]', 'TEST12345678AU');
await pg.click('[data-act="ship_part"][data-id="o6"]'); await new Promise(r => setTimeout(r, 1500));
console.log('NOTE:', await pg.evaluate(() => (document.getElementById('note') || {}).textContent || ''));
const after = await sections();
console.log('AFTER'); after.forEach(s => { console.log(' ' + s.title); s.cards.filter(c => /Front & Back|Rear/i.test(c)).forEach(c => console.log('   ' + c)); });
await pg.screenshot({ path: 'temporary screenshots/console-split.png', fullPage: false });
await b.close();
