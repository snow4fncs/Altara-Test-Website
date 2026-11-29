// The Front & Back Set landing variant (?v=set), phone and desktop: name, first photo, gallery, viewer, add to cart,
// and that the plain page is unchanged. node tools/site/test-set-landing.mjs [base]
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:3000';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const res = []; const ok = (t, p, n = '') => res.push({ test: t, pass: p ? 'OK' : 'FAIL', note: String(n).slice(0, 80) });
const wait = ms => new Promise(r => setTimeout(r, ms));
for (const dev of ['phone', 'desk']) {
  const phone = dev === 'phone';
  for (const variant of ['?v=set', '']) {
    const pg = await b.newPage();
    await pg.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1440, height: 900 });
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(`${base}/product-rear-seat-cover.html${variant}`, { waitUntil: 'networkidle0' });
    await pg.evaluate(() => localStorage.removeItem('altara-cart')); await wait(500);
    const tag = `${dev} ${variant || 'plain'}`;
    const d = await pg.evaluate(() => ({
      h1: document.querySelector('.pi-name').innerText.replace(/\s+/g, ' '), n: document.querySelectorAll('.ph-thumb').length,
      first: document.querySelector('.ph-thumb').getAttribute('data-src'), fronts: !!document.querySelector('.rs-fronts').offsetParent,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1, title: document.title,
    }));
    const set = variant !== '';
    ok(`${tag}: name`, set ? /Front & Back Set/.test(d.h1) : /Rear Seat Cover/.test(d.h1), d.h1);
    ok(`${tag}: photo count and first photo`, set ? d.n === 5 && /set-card/.test(d.first) : d.n === 4 && /rear-pro-studio2/.test(d.first), `${d.n} ${d.first}`);
    ok(`${tag}: front cover facts ${set ? 'shown' : 'hidden'}`, d.fronts === set);
    ok(`${tag}: no sideways scroll`, !d.overflow);
    for (let i = 0; i < d.n; i++) { await pg.evaluate(i => document.querySelectorAll('.ph-thumb')[i].scrollIntoView({ block: 'nearest', inline: 'start' }), i); await wait(250); }
    await wait(700);
    const loaded = await pg.$$eval('.ph-thumb img', im => im.filter(i => i.complete && i.naturalWidth > 0).length);
    ok(`${tag}: all photos load`, loaded === d.n, `${loaded}/${d.n}`);
    if (phone) {
      const bars = await pg.$$eval('.ph-prog i', x => x.length);
      ok(`${tag}: progress bars match photos`, bars === d.n, bars);
    }
    await pg.evaluate(() => { const t = document.querySelector('.ph-thumbs'); if (t) t.scrollLeft = 0; window.scrollTo(0, 0); }); await wait(300);
    await pg.click('.ph-thumb'); await wait(500);
    const v = await pg.evaluate(() => { const r = document.getElementById('pgl'); const im = r && r.querySelector('.pgl-img'); return r && !r.hidden && im ? im.getAttribute('src') : null; });
    ok(`${tag}: viewer opens on the first photo`, !!v && (set ? /set-card/.test(v) : /studio2/.test(v)), v);
    await pg.keyboard.press('Escape'); await wait(300);
    await pg.evaluate(() => document.getElementById('add-to-cart-btn').scrollIntoView({ block: 'center' })); await wait(200);
    await pg.evaluate(() => document.getElementById('add-to-cart-btn').click()); await wait(700);
    const cart = await pg.evaluate(() => JSON.parse(localStorage.getItem('altara-cart') || '{"items":[]}').items);
    ok(`${tag}: add to cart gives the set at $169`, cart.length === 1 && cart[0].id === 'frontback-midnight-black' && cart[0].price === 169, JSON.stringify(cart).slice(0, 70));
    // the front covers alone: offered to set-ad visitors only; choosing it must not move the button
    const twinVisible = await pg.evaluate(() => !!document.querySelector('.fb-opt-twin').offsetParent);
    ok(`${tag}: front-covers-only option ${set ? 'shown' : 'hidden'}`, twinVisible === set);
    if (set) {
      await pg.evaluate(() => localStorage.removeItem('altara-cart'));
      const y0 = await pg.evaluate(() => Math.round(document.getElementById('add-to-cart-btn').getBoundingClientRect().top + scrollY));
      await pg.evaluate(() => document.querySelector('.fb-opt-twin').click()); await wait(250);
      const t = await pg.evaluate(() => ({ btn: document.getElementById('add-to-cart-btn').innerText, price: document.getElementById('rs-price-now').innerText, was: document.getElementById('rs-price-was').innerText, pre: document.querySelector('#rs-pre span').innerText, y: Math.round(document.getElementById('add-to-cart-btn').getBoundingClientRect().top + scrollY), bnpl: document.getElementById('rs-bnpl').innerText }));
      ok(`${tag}: front-only shows $89 and ships now`, /89/.test(t.btn) && t.price === '$89' && t.was === '' && /ships now/i.test(t.pre) && t.bnpl === '$22.25', JSON.stringify(t));
      ok(`${tag}: button does not move when the choice changes`, Math.abs(t.y - y0) <= 1, `${y0} -> ${t.y}`);
      await pg.evaluate(() => document.querySelector('.fb-sw[data-colour="contrast-white"]').click()); await wait(200);
      await pg.evaluate(() => document.getElementById('add-to-cart-btn').click()); await wait(700);
      const c2 = await pg.evaluate(() => JSON.parse(localStorage.getItem('altara-cart') || '{"items":[]}').items);
      ok(`${tag}: front-only adds the white Twin Set at $89`, c2.length === 1 && c2[0].id === 'contrast-white-twin' && c2[0].price === 89, JSON.stringify(c2).slice(0, 70));
      await pg.evaluate(() => { const x = document.querySelector('.cart-close, .drawer-close, [aria-label="Close cart"]'); if (x) x.click(); }); await wait(300);
      await pg.evaluate(() => document.querySelector('.fb-opt[data-opt="rear"]').click()); await wait(200);
      const r = await pg.evaluate(() => ({ btn: document.getElementById('add-to-cart-btn').innerText, off: document.getElementById('fb-colour').classList.contains('is-off') }));
      ok(`${tag}: rear-only still works after switching`, /109/.test(r.btn) && r.off, JSON.stringify(r));
    }
    ok(`${tag}: no script errors`, errs.length === 0, errs.join(' | '));
    await pg.close();
  }
}
console.table(res); console.log(res.filter(r => r.pass === 'FAIL').length, 'failures');
await b.close();
