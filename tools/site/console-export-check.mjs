// Read-only test of the console's "export labels" button on the live console: the request that would mark the
// orders "Label printed" is answered locally and never reaches the server, so nothing changes. Prints what the
// button did and checks every row of the file for things Australia Post rejects.
//   node tools/site/console-export-check.mjs [base]
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const env = Object.fromEntries(fs.readFileSync('.env', 'utf8').split('\n').filter(l => l.includes('=')).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }));
const base = process.argv[2] || 'https://www.altaradesign.com';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 1400 });
pg.on('pageerror', e => console.log('PAGE ERROR', e.message));
pg.on('dialog', d => { console.log('DIALOG', d.type(), d.message().slice(0, 200)); d.dismiss(); });
await pg.setRequestInterception(true);
let posted = null;
pg.on('request', r => {
  if (r.method() === 'POST' && /\/api\/(fulfilment|stock)/.test(r.url())) { posted = r.postData(); return r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, marked: 0 }) }); }
  r.continue();
});
await pg.goto(base + '/admin-orders.html', { waitUntil: 'domcontentloaded' });
await pg.evaluate(t => sessionStorage.setItem('altara-admin-token', t), env.ADMIN_TOKEN);
await pg.reload({ waitUntil: 'networkidle0', timeout: 60000 }); await new Promise(r => setTimeout(r, 1200));
await pg.evaluate(() => { window.__csv = null; const orig = URL.createObjectURL; URL.createObjectURL = function (blob) { blob.text().then(t => { window.__csv = t; }); return orig.call(URL, blob); }; });
const btn = await pg.$('#export-csv');
console.log('export button:', btn ? await pg.evaluate(el => el.textContent.trim() + (el.disabled ? ' [disabled]' : ''), btn) : 'NOT FOUND');
if (btn) { await btn.click(); await new Promise(r => setTimeout(r, 2500)); }
const csv = await pg.evaluate(() => window.__csv);
console.log('note after click:', await pg.evaluate(() => (document.getElementById('note') || {}).textContent || ''));
console.log('mark request the page tried to send:', posted ? posted.slice(0, 80) + '… (' + (JSON.parse(posted).ids || []).length + ' ids, answered locally, not sent)' : 'none');
if (!csv) { console.log('NO FILE WAS MADE'); await b.close(); process.exit(0); }
const parse = line => { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
const rows = csv.split('\r\n').map(parse), head = rows[0];
console.log('file: ' + (rows.length - 1) + ' rows, ' + head.length + ' columns');
const ST = ['NSW', 'VIC', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT'];
for (const r of rows.slice(1)) {
  const [, , , , , , name, l1, l2, city, st, pc] = r; const bad = [];
  if (r.length !== head.length) bad.push('column count ' + r.length);
  if (!name.trim() || !/\s/.test(name.trim())) bad.push('one-word name');
  if (!l1) bad.push('no street'); if (!city) bad.push('no suburb');
  if (!ST.includes(st)) bad.push('state "' + st + '"'); if (!/^\d{4}$/.test(pc)) bad.push('postcode "' + pc + '"');
  if (/[^\x20-\x7e]/.test(r.join(''))) bad.push('unusual character');
  if (!/\s/.test(city) && /[a-z][A-Z]/.test(city)) bad.push('suburb run together');
  console.log((bad.length ? 'CHECK ' : 'ok    ') + name.padEnd(26) + '| ' + [l1, l2, city, st, pc].filter(Boolean).join(', ').slice(0, 70).padEnd(70) + (bad.length ? ' <- ' + bad.join('; ') : ''));
}
await b.close();
