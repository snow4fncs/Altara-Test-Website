// What the announcement line says on the live pages, and whether a dated word is still on the page.
// node tools/site/announce.mjs [base] [word]   e.g. node tools/site/announce.mjs https://www.altaradesign.com "Black Friday"
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:3000';
const word = process.argv[3] || 'Black Friday';
const PAGES = ['/', '/collection', '/product-midnight-black', '/product-contrast-white', '/product-rear-seat-cover?v=set'];
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
let bad = 0;
for (const dev of ['phone', 'desk']) {
  for (const p of PAGES) {
    const pg = await b.newPage();
    await pg.setViewport(dev === 'phone' ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1440, height: 900 });
    await pg.goto(base + p, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 600));
    const d = await pg.evaluate((word) => {
      const msgs = [...document.querySelectorAll('.ab-msg')].map(m => m.textContent.trim());
      const on = document.querySelector('.ab-msg.is-on');
      return { first: on ? on.textContent.trim() : null, msgs, panel: !!document.querySelector('.bf'), inText: document.body.innerText.includes(word), inHtml: document.documentElement.outerHTML.split(word).length - 1 };
    }, word);
    const fail = d.panel || d.inText || d.msgs.some(m => m.includes(word));
    if (fail) bad++;
    console.log(`${fail ? 'FAIL' : 'OK  '} ${dev.padEnd(5)} ${p.padEnd(32)} first: "${d.first}" | ${d.msgs.length} lines | "${word}" shown: ${d.inText} | offer panel: ${d.panel}`);
    await pg.close();
  }
}
console.log(bad, 'pages still show', JSON.stringify(word));
await b.close();
