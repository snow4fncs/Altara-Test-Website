// Do the product page accordions open? Read-only: taps each accordion heading on a phone and a desktop and reports
// whether its panel opened. Adds nothing to the cart and starts no checkout.
// node tools/site/acc-check.mjs [base] [pages,comma]      (base defaults to the live site)
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'https://www.altaradesign.com';
const pages = (process.argv[3] || 'product-midnight-black,product-contrast-white,product-rear-seat-cover').split(',');
const ext = base.includes('localhost') ? '.html' : '';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
let bad = 0;
for (const [label, w] of [['phone', 390], ['desk', 1280]]) {
  const pg = await b.newPage();
  await pg.setViewport({ width: w, height: 844, isMobile: w < 800, hasTouch: w < 800, deviceScaleFactor: 2 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  for (const p of pages) {
    await pg.goto(`${base}/${p}${ext}`, { waitUntil: 'networkidle2', timeout: 60000 });
    await new Promise(r => setTimeout(r, 600));
    const res = await pg.evaluate(async () => {
      const out = [];
      for (const btn of document.querySelectorAll('.pi-acc-btn')) {
        const wrap = btn.closest('.pi-acc');
        const visible = !!btn.offsetParent;
        const was = wrap ? wrap.classList.contains('open') : null;
        btn.scrollIntoView({ block: 'center' }); btn.click();
        await new Promise(r => setTimeout(r, 300));
        const now = wrap ? wrap.classList.contains('open') : null;
        const panel = wrap ? [...wrap.children].find(c => c !== btn) : btn.nextElementSibling;
        out.push({ text: btn.textContent.trim().replace(/\s+/g, ' ').slice(0, 28), visible, wrap: !!wrap, was, now, panelHeight: panel ? Math.round(panel.getBoundingClientRect().height) : null, expanded: btn.getAttribute('aria-expanded') });
      }
      return out;
    });
    for (const r of res) {
      const toggled = r.wrap ? r.was !== r.now : null;
      const okay = !r.visible || toggled || (r.panelHeight > 0);
      if (!okay) bad++;
      console.log((okay ? 'OK  ' : 'FAIL'), label.padEnd(5), p.padEnd(26), JSON.stringify(r));
    }
    if (!res.length) console.log('none ', label.padEnd(5), p, 'no accordion headings on this page');
  }
  if (errs.length) console.log(label, 'script errors:', errs.slice(0, 3).join(' | '));
  await pg.close();
}
await b.close();
console.log(bad ? bad + ' accordion(s) did not respond' : 'every visible accordion responds');
