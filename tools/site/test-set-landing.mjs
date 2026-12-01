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
    const head = await pg.evaluate(() => document.querySelector('.rs-price').innerText.replace(/\s+/g, ' '));
    ok(`${tag}: page price`, set ? /\$169/.test(head) : /\$109/.test(head) && !/169/.test(head), head);
    const sum = await pg.evaluate(() => ({ lines: [...document.querySelectorAll('.rs-sum-lines li')].filter(l => !l.hidden).map(l => l.innerText.replace(/\s+/g, ' ')).join(' | '), total: document.getElementById('rs-sum-now').innerText, colourStep: !document.getElementById('fb-colour').classList.contains('is-off') }));
    ok(`${tag}: Your order lists both parts of the set and $169`, /2 × Front seat cover, Midnight Black/.test(sum.lines) && /1 × Rear Seat Cover/.test(sum.lines) && sum.total === '$169' && sum.colourStep, JSON.stringify(sum).slice(0, 78));
    if (phone) {
      await pg.evaluate(() => window.scrollTo(0, 0)); await wait(500);
      const bar0 = await pg.evaluate(() => { const b = document.getElementById('satc'), r = b.getBoundingClientRect(); return { show: b.classList.contains('show'), onScreen: r.top < innerHeight && r.bottom <= innerHeight + 1, text: b.innerText.replace(/\s+/g, ' ') }; });
      ok(`${tag}: bottom bar on screen at the top of the page`, bar0.show && bar0.onScreen && /Front & Back Set/i.test(bar0.text) && /\$169/.test(bar0.text), bar0.text);
      await pg.evaluate(() => document.getElementById('satc-btn').click()); await wait(700);
      const viaBar = await pg.evaluate(() => JSON.parse(localStorage.getItem('altara-cart') || '{"items":[]}').items);
      ok(`${tag}: bottom bar button adds the set`, viaBar.length === 1 && viaBar[0].id === 'frontback-midnight-black', JSON.stringify(viaBar).slice(0, 60));
      await pg.evaluate(() => { localStorage.removeItem('altara-cart'); const x = document.querySelector('.ald-close, .cd-close, [aria-label="Close cart"]'); if (x) x.click(); }); await wait(400);
      await pg.evaluate(() => document.getElementById('add-to-cart-btn').scrollIntoView({ block: 'center' })); await wait(700);
      ok(`${tag}: bottom bar steps aside while the main button is on screen`, await pg.evaluate(() => !document.getElementById('satc').classList.contains('show')));
    } else {
      ok(`${tag}: no bottom bar on desktop`, await pg.evaluate(() => getComputedStyle(document.getElementById('satc')).display === 'none'));
    }
    await pg.evaluate(() => document.getElementById('add-to-cart-btn').scrollIntoView({ block: 'center' })); await wait(200);
    await pg.evaluate(() => document.getElementById('add-to-cart-btn').click()); await wait(700);
    const cart = await pg.evaluate(() => JSON.parse(localStorage.getItem('altara-cart') || '{"items":[]}').items);
    ok(`${tag}: add to cart gives the set at $169`, cart.length === 1 && cart[0].id === 'frontback-midnight-black' && cart[0].price === 169, JSON.stringify(cart).slice(0, 70));
    // the front covers alone: offered to set-ad visitors only; choosing it must not move the button
    const twinVisible = await pg.evaluate(() => !!document.querySelector('.fb-opt-twin').offsetParent);
    ok(`${tag}: front-covers-only option ${set ? 'shown' : 'hidden'}`, twinVisible === set);
    if (set) {
      await pg.evaluate(() => localStorage.removeItem('altara-cart'));
      await pg.evaluate(() => document.querySelector('.fb-opt-twin').click()); await wait(250);
      const t = await pg.evaluate(() => ({ btn: document.getElementById('add-to-cart-btn').innerText, total: document.getElementById('rs-sum-now').innerText, was: document.getElementById('rs-sum-was').innerText,
        front: !document.getElementById('rs-sum-front').hidden, rear: !document.getElementById('rs-sum-rear').hidden, bnpl: document.getElementById('rs-bnpl').innerText,
        bar: document.getElementById('satc-name').innerText + ' ' + document.getElementById('satc-price').innerText, head: document.querySelector('.rs-price').innerText.replace(/\s+/g, ' ') }));
      ok(`${tag}: front-only order reads $89, front covers only`, /89/.test(t.btn) && t.total === '$89' && t.was === '' && t.front && !t.rear && t.bnpl === '$22.25', JSON.stringify(t));
      ok(`${tag}: phone bar names the front-only order`, /front covers/i.test(t.bar) && /\$89/.test(t.bar), t.bar);
      ok(`${tag}: page price stays the set's own`, /\$169/.test(t.head) && /\$198/.test(t.head), t.head);
      await pg.evaluate(() => document.querySelector('.fb-sw[data-colour="contrast-white"]').click()); await wait(200);
      await pg.evaluate(() => document.getElementById('add-to-cart-btn').click()); await wait(700);
      const c2 = await pg.evaluate(() => JSON.parse(localStorage.getItem('altara-cart') || '{"items":[]}').items);
      ok(`${tag}: front-only adds the white Twin Set at $89`, c2.length === 1 && c2[0].id === 'contrast-white-twin' && c2[0].price === 89, JSON.stringify(c2).slice(0, 70));
      await pg.evaluate(() => { const x = document.querySelector('.cart-close, .drawer-close, [aria-label="Close cart"]'); if (x) x.click(); }); await wait(300);
      await pg.evaluate(() => document.querySelector('.fb-opt[data-opt="rear"]').click()); await wait(200);
      const r = await pg.evaluate(() => ({ btn: document.getElementById('add-to-cart-btn').innerText, off: document.getElementById('fb-colour').classList.contains('is-off') }));
      ok(`${tag}: rear-only still works after switching`, /109/.test(r.btn) && r.off, JSON.stringify(r));
    }
    if (!set) {
      await pg.evaluate(() => { localStorage.removeItem('altara-cart'); const x = document.querySelector('.ald-close, .cd-close, [aria-label="Close cart"]'); if (x) x.click(); }); await wait(300);
      await pg.evaluate(() => document.querySelector('.fb-opt[data-opt="rear"]').click()); await wait(250);
      const r = await pg.evaluate(() => ({ btn: document.getElementById('add-to-cart-btn').innerText, total: document.getElementById('rs-sum-now').innerText, front: !document.getElementById('rs-sum-front').hidden,
        colourHidden: getComputedStyle(document.getElementById('fb-colour')).display === 'none', bar: document.getElementById('satc-name').innerText + ' / ' + document.getElementById('satc-btn').innerText }));
      ok(`${tag}: rear only reads pre-order $109, no front covers, no colour step`, /pre-order/i.test(r.btn) && /109/.test(r.btn) && r.total === '$109' && !r.front && r.colourHidden && /rear seat cover/i.test(r.bar) && /pre-order/i.test(r.bar), JSON.stringify(r).slice(0, 110));
      await pg.evaluate(() => document.getElementById('add-to-cart-btn').click()); await wait(700);
      const c3 = await pg.evaluate(() => JSON.parse(localStorage.getItem('altara-cart') || '{"items":[]}').items);
      ok(`${tag}: rear only adds the Rear Seat Cover at $109`, c3.length === 1 && c3[0].id === 'rear-seat-cover' && c3[0].price === 109, JSON.stringify(c3).slice(0, 70));
    }
    ok(`${tag}: no script errors`, errs.length === 0, errs.join(' | '));
    await pg.close();
  }
}
{ // a set link from the Contrast White page opens with white front covers chosen
  const pg = await b.newPage(); await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await pg.goto(`${base}/product-rear-seat-cover.html?v=set&c=contrast-white`, { waitUntil: 'networkidle0' }); await wait(400);
  const c = await pg.evaluate(() => ({ line: document.getElementById('rs-sum-front').innerText.replace(/\s+/g, ' '), on: document.querySelector('.fb-sw.is-on').dataset.colour, bar: document.getElementById('satc-name').innerText }));
  ok('set link with c=contrast-white: white chosen', /Contrast White/.test(c.line) && c.on === 'contrast-white' && /Contrast White/i.test(c.bar), JSON.stringify(c).slice(0, 100));
  await pg.close();
}
console.table(res); console.log(res.filter(r => r.pass === 'FAIL').length, 'failures');
await b.close();
