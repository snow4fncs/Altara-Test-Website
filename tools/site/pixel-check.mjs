// Does the Meta pixel fire on a landing URL, and how soon? Phone viewport, fresh browser, an ad-style click id.
// node tools/site/pixel-check.mjs <url> [<url> ...]
import puppeteer from 'puppeteer-core';
const urls = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
for (const url of urls) {
  for (const net of ['fast', 'slow 4G']) {
    const ctx = await b.createBrowserContext();
    const pg = await ctx.newPage();
    await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await pg.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/490.0.0;FBDV/iPhone15,2]');
    if (net !== 'fast') { const c = await pg.createCDPSession(); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); }
    const t0 = Date.now(); const ev = []; const errs = [];
    pg.on('request', r => { const u = r.url(); if (/facebook\.com\/tr/.test(u)) { const m = u.match(/[?&]ev=([^&]+)/); ev.push(`${m ? m[1] : '?'}@${((Date.now() - t0) / 1000).toFixed(1)}s`); } });
    pg.on('pageerror', e => errs.push(e.message.slice(0, 80)));
    await pg.goto(url + (url.includes('?') ? '&' : '?') + 'fbclid=IwAR0test', { waitUntil: 'load', timeout: 60000 }).catch(e => errs.push('goto ' + e.message.slice(0, 60)));
    const tLoad = ((Date.now() - t0) / 1000).toFixed(1);
    const fcp = await pg.evaluate(() => { const e = performance.getEntriesByName('first-contentful-paint')[0]; return e ? (e.startTime / 1000).toFixed(1) : '?'; });
    await new Promise(r => setTimeout(r, 2500));
    const h1 = await pg.evaluate(() => (document.querySelector('.pi-name') || document.querySelector('h1') || {}).innerText || '').catch(() => '');
    console.log(`${net.padEnd(8)} ${url.replace('https://www.altaradesign.com', '').padEnd(34)} first paint ${fcp}s | load ${tLoad}s | pixel: ${ev.join(', ') || 'NONE'} | "${h1.replace(/\s+/g, ' ').slice(0, 30)}" ${errs.length ? '| ERR ' + errs.join(' ; ') : ''}`);
    await ctx.close();
  }
}
await b.close();
