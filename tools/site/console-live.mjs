// Read-only look at the live orders console: loads it with the admin token, reports page errors, failed requests,
// the count line and each section with its number of cards. Clicks nothing.
//   node tools/site/console-live.mjs [base] [screenshot path]
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const env = Object.fromEntries(fs.readFileSync('.env', 'utf8').split('\n').filter(l => l.includes('=')).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }));
const base = process.argv[2] || 'https://www.altaradesign.com', shot = process.argv[3];
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
for (const vp of [{ width: 1280, height: 1600 }, { width: 390, height: 844, isMobile: true, hasTouch: true }]) {
  const pg = await b.newPage(); await pg.setViewport(vp);
  pg.on('pageerror', e => console.log('  PAGE ERROR', e.message));
  pg.on('console', m => { if (m.type() === 'error') console.log('  CONSOLE ERROR', m.text().slice(0, 200)); });
  pg.on('requestfailed', r => console.log('  REQUEST FAILED', r.url().slice(0, 120), r.failure() && r.failure().errorText));
  pg.on('response', r => { if (r.status() >= 400) console.log('  HTTP', r.status(), r.url().slice(0, 120)); });
  pg.on('dialog', d => { console.log('  DIALOG', d.message().slice(0, 160)); d.dismiss(); });
  await pg.goto(base + '/admin-orders.html', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(t => { try { sessionStorage.setItem('altara-admin-token', t); localStorage.setItem('altara-admin-token', t); } catch (e) {} }, env.ADMIN_TOKEN);
  const t0 = Date.now();
  await pg.reload({ waitUntil: 'networkidle0', timeout: 60000 }); await new Promise(r => setTimeout(r, 1500));
  const d = await pg.evaluate(() => ({
    count: (document.querySelector('#count') || {}).textContent || '',
    note: (document.getElementById('note') || {}).textContent || '',
    gate: !!document.querySelector('#gate:not([hidden]), .gate:not([hidden])') && getComputedStyle(document.querySelector('#gate, .gate')).display !== 'none',
    sections: [...document.querySelectorAll('h2.sec')].map(h => { let n = 0, el = h.nextElementSibling; while (el && !(el.matches && el.matches('h2.sec'))) { if (el.matches('article.card')) n++; el = el.nextElementSibling; } return h.textContent.trim().replace(/\s+/g, ' ') + ' = ' + n + ' cards'; }),
    firstCards: [...document.querySelectorAll('article.card')].slice(0, 3).map(c => c.innerText.replace(/\s+/g, ' ').slice(0, 160)),
    wide: document.documentElement.scrollWidth > window.innerWidth,
  }));
  console.log(vp.width + 'px, loaded in ' + (Date.now() - t0) + 'ms |', d.count, '| note:', d.note, '| sign-in showing:', d.gate, '| sideways scroll:', d.wide);
  d.sections.forEach(s => console.log('   ', s)); d.firstCards.forEach(c => console.log('    >', c));
  if (shot && vp.width > 1000) await pg.screenshot({ path: shot, type: 'jpeg', quality: 70, clip: { x: 0, y: 0, width: 1280, height: 1600 } });
  await pg.close();
}
await b.close();
