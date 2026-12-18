// Sends the next daily slice of an approved broadcast (owner 18 Dec 2026: about 90 a day for Resend).
// State (body, resume address, log) lives in tools/orders/private/<name>.json, which is never committed.
// node tools/orders/broadcast-next.mjs <state.json> [--dry]
import fs from 'fs';
const file = process.argv[2], dry = process.argv.includes('--dry');
const st = JSON.parse(fs.readFileSync(file, 'utf8'));
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
if (st.sent.some(s => s.date === today) && !dry) { console.log('already sent today', today); process.exit(0); }
if (!st.after && st.done) { console.log('broadcast finished'); process.exit(0); }
const env = Object.fromEntries(fs.readFileSync(new URL('../../.env', import.meta.url), 'utf8').split('\n').filter(l => l.includes('='))
  .map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^"|"$/g, '')]));
const body = { ...st.body, after: st.after, offset: 0, dry };
const r = await fetch('https://www.altaradesign.com/api/fulfilment', { method: 'POST', headers: { 'x-admin-token': env.ADMIN_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(body) });
const j = await r.json();
if (!j.success) { console.log('FAILED', r.status, JSON.stringify(j).slice(0, 400)); process.exit(1); }
console.log(`${dry ? 'DRY ' : ''}${today}: ${j.count} of ${j.total} left${dry ? '' : `, Resend accepted ${j.accepted}`}`);
if (!dry) {
  st.sent.push({ date: today, count: j.count, accepted: j.accepted });
  st.left = j.total - j.count; if (j.last) st.after = j.last; if (st.left <= 0) st.done = true;
  fs.writeFileSync(file, JSON.stringify(st, null, 1));
  console.log(st.done ? 'broadcast finished' : `${st.left} still to send`);
}
