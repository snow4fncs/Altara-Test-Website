// After a push: are the two after-purchase offers working on the live site? Uses the newest paid order that
// holds front covers only (a real customer's own thank-you page), so it shows exactly what that customer sees.
// It reads the thank-you data, checks the referral code validates, opens the thank-you page, the Rear Seat Cover
// add-on view and a friend's link on a phone, and saves pictures. It never presses a pay button, adds nothing to
// a cart and starts no checkout. The first read creates that customer's own referral code, as their visit would.
// node tools/site/offers-live.mjs [picture folder] [base]
import fs from 'fs';
import puppeteer from 'puppeteer-core';
const out = process.argv[2] || '.';
const base = process.argv[3] || 'https://www.altaradesign.com';
const env = Object.fromEntries(fs.readFileSync('.env', 'utf8').split('\n').filter(l => l.includes('=')).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }));
const H = { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY };
const rows = await (await fetch(env.SUPABASE_URL + '/rest/v1/orders?select=created_at,stripe_session_id,items,total&status=eq.paid&order=created_at.desc&limit=12', { headers: H })).json();
const pick = rows.find(o => /^cs_live_/.test(o.stripe_session_id || '') && (o.items || []).length && (o.items || []).every(i => !/rear/i.test(i.name)));
if (!pick) { console.log('no recent front-cover order found'); process.exit(1); }
const sid = pick.stripe_session_id;
const res = []; const ok = (t, p, n = '') => { res.push({ check: t, pass: p ? 'OK' : 'FAIL', note: String(n).slice(0, 110) }); };
console.log('order used:', new Date(pick.created_at).toLocaleString('en-AU', { timeZone: 'Australia/Sydney' }), '| $' + pick.total, '|', (pick.items || []).map(i => i.qty + 'x ' + i.name).join(' + '));

const d = await (await fetch(base + '/api/order-ref?session_id=' + sid)).json();
ok('thank-you data: order reference', /^ALT-/.test(d.ref || ''), d.ref);
ok('thank-you data: referral code made', /^FRIEND[A-Z0-9]{6}$/.test(d.referral?.code || ''), d.referral ? `${d.referral.code} | friend $${d.referral.friend_off} | reward $${d.referral.reward} | minimum $${d.referral.minimum}` : JSON.stringify(d).slice(0, 100));
ok('thank-you data: Rear Seat Cover offer at $80', d.rear_offer?.price === 80, d.rear_offer ? `$${d.rear_offer.price} (was $${d.rear_offer.was}) until ${new Date(d.rear_offer.until * 1000).toLocaleDateString('en-AU', { timeZone: 'Australia/Sydney' })}` : 'none');
const code = d.referral?.code || '';
if (code) {
  const v = await fetch(base + '/api/validate-code?code=' + code + '&subtotal=89'); const vj = await v.json();
  ok('friend code validates on an $89 cart', v.status === 200, JSON.stringify(vj).slice(0, 110));
  const lo = await fetch(base + '/api/validate-code?code=' + code + '&subtotal=45'); const lj = await lo.json();
  ok('friend code refused under the $80 minimum', lo.status === 400, lj.error || lo.status);
}

const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const pg = await b.newPage(); await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', e => errs.push(e.message));
const txt = sel => pg.evaluate(s => { const e = document.querySelector(s); return e && e.offsetParent ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);

// thank-you page
await pg.goto(`${base}/confirmation?session_id=${sid}`, { waitUntil: 'networkidle2', timeout: 60000 }); await new Promise(r => setTimeout(r, 1500));
const cards = await pg.evaluate(() => [...document.querySelectorAll('[class*="offer"], [id*="offer"], [class*="referral"], [id*="referral"], [class*="ref-"]')].filter(e => e.offsetParent && e.innerText.trim().length > 20).map(e => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 170)));
const body1 = await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
ok('thank-you page: Rear Seat Cover offer shown', /Rear Seat Cover/i.test(body1) && /\$80/.test(body1), (cards.find(c => /\$80/.test(c)) || '').slice(0, 110));
// the link sits in a text box (for the Copy link button), so read the box's value, not the page text
const linkBox = await pg.evaluate(() => { const e = [...document.querySelectorAll('input')].find(i => i.offsetParent && /[?&]ref=/.test(i.value)); return e ? e.value : null; });
ok('thank-you page: referral link shown', !!code && !!linkBox && linkBox.includes(code), linkBox);
await pg.screenshot({ path: `${out}/offers-live-thankyou.png`, fullPage: true });

// add-on view
await pg.goto(`${base}/product-rear-seat-cover?addon=${sid}`, { waitUntil: 'networkidle2', timeout: 60000 }); await new Promise(r => setTimeout(r, 1500));
const isAddon = await pg.evaluate(() => document.documentElement.classList.contains('v-addon'));
const body2 = await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const buy = await pg.evaluate(() => [...document.querySelectorAll('button, a')].filter(e => e.offsetParent && /\$80/.test(e.innerText)).map(e => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)));
ok('add-on view: page switches to the $80 offer', isAddon && /\$80/.test(body2), buy.join(' | '));
// $109 may only appear crossed out beside $80 (never as the price a button charges)
// (the site-wide announcement bar's "New: Rear Seat Cover · $109" line is the regular price and is left out)
ok('add-on view: $109 only appears crossed out', await pg.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.children.length === 0 && /\$109/.test(e.textContent) && !e.closest('.announce-bar')).every(e => /line-through/.test(getComputedStyle(e).textDecorationLine) || /line-through/.test(getComputedStyle(e.parentElement).textDecorationLine) || ['S', 'DEL', 'STRIKE'].includes(e.tagName))));
await pg.screenshot({ path: `${out}/offers-live-addon.png` });
await pg.evaluate(() => { const e = [...document.querySelectorAll('button, a')].find(x => x.offsetParent && /\$80/.test(x.innerText)); if (e) e.scrollIntoView({ block: 'center' }); }); await new Promise(r => setTimeout(r, 400));
await pg.screenshot({ path: `${out}/offers-live-addon-buy.png` });

// a friend's link
if (code) {
  const pg2 = await b.newPage(); await pg2.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  pg2.on('pageerror', e => errs.push(e.message));
  await pg2.goto(`${base}/?ref=${code}`, { waitUntil: 'networkidle2', timeout: 60000 }); await new Promise(r => setTimeout(r, 1800));
  const saved = await pg2.evaluate(() => localStorage.getItem('altara-promo'));
  ok("friend's link: code saved for checkout", !!saved && saved.includes(code), saved);
  const note = await pg2.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.children.length < 3 && /\$10 off/i.test(e.innerText || '')).map(e => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 110))[0] || null);
  ok("friend's link: notice shown", !!note, note);
  await pg2.screenshot({ path: `${out}/offers-live-friend.png` });
}
ok('no script errors', errs.length === 0, errs.slice(0, 2).join(' | '));
await b.close();
console.table(res);
console.log(res.filter(r => r.pass === 'FAIL').length + ' failures');
