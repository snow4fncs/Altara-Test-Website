// Phone screenshots (top two screens) of pages, plus any line that mentions a sale, a saving or a season.
//   node tools/site/phone-shot.mjs <base> <out dir> <path> [path ...]
import puppeteer from 'puppeteer-core';
const [base, out, ...paths] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
for (const p of paths) {
  const pg = await b.newPage();
  await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await pg.goto(base + p, { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise(r => setTimeout(r, 900));
  const name = (p.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home');
  await pg.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 390, height: 1688 } });
  const t = await pg.evaluate(() => document.body.innerText.match(/[^\n]*(sale|friday|christmas|save \$|was )[^\n]*/gi) || []);
  console.log(p, '|', [...new Set(t)].slice(0, 12).join(' || '));
  await pg.close();
}
await b.close();
