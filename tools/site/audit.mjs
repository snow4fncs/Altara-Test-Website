// Site audit: per page on a phone profile (4G-ish throttling) reports bytes, requests, LCP, CLS, console errors,
// failed requests and broken internal links. node tools/site/audit.mjs [base] [pages,comma]
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:3000';
const PAGES = (process.argv[3] || 'index,collection,product-midnight-black,product-contrast-white,product-rear-seat-cover,cart,reviews,faq,about,contact,shipping,returns,privacy,terms,search,account,gym-sweat-car-seat-protection,beach-sand-car-seats,cant-wash-a-car-seat').split(',');
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const links = new Set();
const rows = [];
for (const p of PAGES) {
  const pg = await b.newPage();
  await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  const cdp = await pg.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 1.6e6, uploadThroughput: 7.5e5 });
  let bytes = 0, reqs = 0; const big = [], errs = [], fails = [];
  cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; reqs++; });
  pg.on('response', r => { const u = r.url(); if (r.status() >= 400 && !/favicon|vercel\/insights|_vercel/.test(u)) fails.push(r.status() + ' ' + u.replace(base, '')); const len = +r.headers()['content-length'] || 0; if (len > 250000) big.push(Math.round(len / 1024) + 'k ' + decodeURIComponent(u.replace(base, ''))); });
  pg.on('pageerror', e => errs.push(String(e.message).slice(0, 140)));
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|facebook|fbevents|insights/.test(m.text())) errs.push(m.text().slice(0, 140)); });
  await pg.evaluateOnNewDocument(() => {
    window.__lcp = 0; window.__cls = 0;
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  const t0 = Date.now();
  try { await pg.goto(`${base}/${p === 'index' ? '' : p + '.html'}`, { waitUntil: 'load', timeout: 60000 }); } catch (e) { errs.push('goto ' + e.message); }
  const load = Date.now() - t0;
  await new Promise(r => setTimeout(r, 1500));
  const m = await pg.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(3), w: document.documentElement.scrollWidth,
    links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
    deadBtns: [...document.querySelectorAll('a:not([href]),a[href=""],a[href="#"]')].filter(a => a.offsetParent && !a.onclick && !a.getAttribute('role')).map(a => (a.className || a.textContent).toString().trim().slice(0, 40)) }));
  m.links.forEach(h => { if (h && !/^(https?:|mailto:|tel:|#|javascript:)/.test(h)) links.add(h.split('#')[0].split('?')[0]); else if (/altaradesign\.com/.test(h)) links.add(h.replace(/^https?:\/\/(www\.)?altaradesign\.com\/?/, '').split('#')[0].split('?')[0]); });
  rows.push({ page: p, kb: Math.round(bytes / 1024), reqs, loadMs: load, lcp: m.lcp, cls: m.cls, overflow: m.w > 390 ? m.w : '', errs: errs.length, fails: fails.length });
  if (errs.length) console.log(`  ${p} errors:`, [...new Set(errs)].slice(0, 5));
  if (fails.length) console.log(`  ${p} failed:`, [...new Set(fails)].slice(0, 8));
  if (big.length) console.log(`  ${p} big files:`, [...new Set(big)].slice(0, 6));
  if (m.deadBtns.length) console.log(`  ${p} links without a target:`, m.deadBtns.slice(0, 6));
  await pg.close();
}
console.table(rows);
const bad = [];
for (const l of links) {
  if (!l || l === '/') continue;
  const u = `${base}/${l.replace(/^\//, '')}`;
  try { const r = await fetch(u, { redirect: 'manual' }); if (r.status >= 400) bad.push(r.status + ' ' + l); } catch (e) { bad.push('ERR ' + l); }
}
console.log('internal links checked:', links.size, bad.length ? 'BROKEN: ' + bad.join(', ') : 'all OK');
await b.close();
