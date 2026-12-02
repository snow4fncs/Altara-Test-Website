// Click-through test of the buying path and the gallery, on a phone and a desktop.
// node tools/site/flows.mjs [base]
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:3000';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const results = [];
const ok = (name, pass, note = '') => { results.push({ test: name, pass: pass ? 'OK' : 'FAIL', note: String(note).slice(0, 90) }); };
const wait = ms => new Promise(r => setTimeout(r, ms));

for (const dev of ['phone', 'desk']) {
  const phone = dev === 'phone';
  for (const p of ['product-midnight-black', 'product-contrast-white', 'product-rear-seat-cover']) {
    const pg = await b.newPage();
    await pg.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1440, height: 900 });
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(`${base}/${p}.html`, { waitUntil: 'networkidle0' });
    await pg.evaluate(() => localStorage.removeItem('altara-cart'));
    await wait(600);
    const tag = `${dev} ${p.replace('product-', '')}`;
    // every gallery photo actually loads (scroll each into view so lazy ones fetch)
    const n = await pg.$$eval('.ph-thumb', t => t.length);
    for (let i = 0; i < n; i++) { await pg.evaluate(i => { const t = document.querySelectorAll('.ph-thumb')[i]; t.scrollIntoView({ block: 'nearest', inline: 'start' }); }, i); await wait(250); }
    await wait(800);
    const loaded = await pg.$$eval('.ph-thumb img', im => im.filter(i => i.complete && i.naturalWidth > 0).length);
    ok(`${tag}: gallery photos load`, loaded === n, `${loaded}/${n}`);
    if (phone) {
      await pg.evaluate(() => { const t = document.querySelector('.ph-thumbs'); t.style.scrollBehavior = 'auto'; t.scrollLeft = 0; });
      await wait(200);
      await pg.evaluate(() => { const t = document.querySelector('.ph-thumbs'); t.scrollLeft = t.clientWidth; });
      await wait(500);
      const on = await pg.$$eval('.ph-prog i', bars => bars.findIndex(x => x.classList.contains('on')));
      ok(`${tag}: swipe moves the progress bar`, on === 1, 'bar ' + on);
      await pg.evaluate(() => { document.querySelector('.ph-thumbs').scrollLeft = 0; });
      await wait(300);
    }
    // tap a photo: the viewer opens on that photo, next works, Escape closes
    await pg.evaluate(() => window.scrollTo(0, 0));
    await pg.click('.ph-thumb'); await wait(500);
    let v = await pg.evaluate(() => { const r = document.getElementById('pgl'); const im = r && r.querySelector('.pgl-img'); return r && !r.hidden && im && im.complete && im.naturalWidth > 0 ? im.getAttribute('src') : null; });
    ok(`${tag}: tap opens the photo viewer`, !!v, v || 'not open');
    await pg.evaluate(() => document.querySelector('.pgl-next').click()); await wait(500);
    const v2 = await pg.evaluate(() => document.querySelector('.pgl-img').getAttribute('src'));
    ok(`${tag}: viewer next photo`, v2 && v2 !== v, v2);
    await pg.keyboard.press('Escape'); await wait(400);
    ok(`${tag}: viewer closes`, await pg.evaluate(() => document.getElementById('pgl').hidden));
    // pack options (front covers)
    if (await pg.$('#pack-single')) {
      const vis = await pg.evaluate(() => { const e = document.getElementById('pack-single'); e.scrollIntoView({ block: 'center' }); return !!e.offsetParent; });
      await pg.evaluate(() => document.getElementById('pack-single').click()); await wait(200);
      const a = await pg.evaluate(() => document.getElementById('pack-single').classList.contains('active'));
      await pg.evaluate(() => document.getElementById('pack-twin').click()); await wait(200);
      if (!vis) ok(`${tag}: pack options visible`, false, 'hidden on this layout');
      ok(`${tag}: pack options switch`, a && await pg.evaluate(() => document.getElementById('pack-twin').classList.contains('active')));
    }
    // accordions
    // the first accordion (Overview) starts open, so tap the first closed one
    const acc = await pg.$('.pi-acc:not(.open) .pi-acc-btn');
    if (acc) { await acc.evaluate(e => { e.scrollIntoView({ block: 'center' }); e.click(); }); await wait(250); ok(`${tag}: accordion opens`, await acc.evaluate(e => e.closest('.pi-acc').classList.contains('open'))); }
    // add to cart
    await pg.evaluate(() => document.getElementById('add-to-cart-btn').scrollIntoView({ block: 'center' })); await wait(200);
    await pg.evaluate(() => document.getElementById('add-to-cart-btn').click()); await wait(700);
    const cart = await pg.evaluate(() => JSON.parse(localStorage.getItem('altara-cart') || '{"items":[]}').items);
    ok(`${tag}: add to cart`, cart.length > 0, JSON.stringify(cart));
    ok(`${tag}: no script errors`, errs.length === 0, errs.join(' | '));
    // cart page and checkout request (intercepted: nothing reaches Stripe)
    if (!phone || p !== 'product-rear-seat-cover') { await pg.close(); continue; }
    await pg.setRequestInterception(true);
    let sent = null;
    pg.on('request', r => { if (r.url().includes('/api/create-checkout')) { sent = r.postData(); r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ url: base + '/confirmation.html?test=1' }) }); } else r.continue(); });
    await pg.goto(`${base}/cart.html`, { waitUntil: 'networkidle0' }); await wait(600);
    const rows = await pg.evaluate(() => /Rear Seat Cover|Front & Back Set/.test(document.body.innerText));
    ok('cart shows the items', rows);
    await pg.evaluate(() => startCheckout()); await wait(1500);
    ok('checkout sends the cart', !!sent && /rear-seat-cover|frontback-/.test(sent), sent || 'no request');
    await pg.close();
  }
  // menu, search and cart icons
  const pg = await b.newPage();
  await pg.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1440, height: 900 });
  await pg.goto(`${base}/`, { waitUntil: 'networkidle0' }); await wait(500);
  if (phone) {
    const btn = await pg.$('.nav-burger, .hamburger, .mob-menu-btn, [aria-label*="menu" i]');
    if (btn) { await btn.click(); await wait(500); ok('phone menu opens', await pg.evaluate(() => { const o = document.querySelector('.mob-overlay'); return !!o && getComputedStyle(o).visibility !== 'hidden' && getComputedStyle(o).opacity !== '0'; })); }
    else ok('phone menu button found', false);
  }
  const links = await pg.$$eval('nav a[href]', as => as.filter(a => a.offsetParent).map(a => a.getAttribute('href')));
  ok(`${dev} nav links present`, links.length >= 2, links.join(' '));
  await pg.close();
}
console.table(results);
console.log(results.filter(r => r.pass === 'FAIL').length, 'failures');
await b.close();
