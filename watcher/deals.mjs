// Deal watcher: real price drops on good things, not inflated "RRP" junk.
//
// Reads OzBargain's public RSS feeds (no browser needed), keeps only physical products from
// brands worth owning, and alerts on three kinds of deal:
//   1. a price error or glitch (title says so)
//   2. a deep cut: 55%+ off, already upvoted by the community
//   3. a hot deal: 35%+ off (or an "all time low") with 40+ upvotes
// Every candidate's OzBargain page is then opened: expired or out-of-stock deals are dropped,
// and so are deals where commenters call the RRP fake or inflated.
// Hits are POSTed to /api/watcher (same endpoint as the marketplace watcher), which dedupes
// them and sends the SMS / push / email, so each deal alerts once.
//
//   node watcher/deals.mjs --dry      (prints what would alert, every candidate and why)
const DRY = process.argv.includes('--dry');
const ENDPOINT = process.env.WATCHER_ENDPOINT || 'https://www.altaradesign.com/api/watcher';
const SECRET = process.env.WATCHER_SECRET || '';
const UA = 'personal-deal-watcher/1.0 (RSS reader, every 30 min)';
const MAX_AGE_H = 72;

const FEEDS = [
  'deals/feed', 'deals/popular/feed',
  'cat/home-garden/deals/feed', 'cat/electrical-electronics/deals/feed', 'cat/fashion-apparel/deals/feed',
  'cat/health-beauty/deals/feed', 'cat/computing/deals/feed', 'cat/sports-outdoors/deals/feed',
  'cat/toys-kids/deals/feed', 'cat/automotive/deals/feed',
].map(f => 'https://www.ozbargain.com.au/' + f);

const OK_CATS = /home|garden|electrical|electronics|fashion|apparel|health|beauty|computing|sports|outdoors|toys|kids|automotive/i;

// Not things: software, games, vouchers, food, services, freebies.
const NOT_A_THING = /\[(PC|Steam|PS4|PS5|Switch|Switch 2|XSX|XB1|Xbox|eBook|iOS|Android|Epic|GOG|Mac|Audible|Kindle|Prime Video)\]|^\s*(\[[^\]]*\]\s*)?free\b|\bfree (sample|trial|entry|tickets?|screening)|e-?book|subscription|gift ?cards?|e-?gift|cashback|\bplan\b|\bsim\b|membership|tickets?|fuel|credit card|store credit|voucher|beans|capsules?|pods\b|food|snack|chocolate|drinks?|wine|beer|spirits|whisky|toilet|tissue|nappies|detergent|shampoo|toothpaste|vitamins?|protein|supplement|insurance|nbn|streaming|course|lesson|hotel|flights?/i;

// Sellers whose "RRP" is routinely invented, and marketplaces full of unknown sellers.
const BAD_SELLER = /@\s*(kogan|catch|mydeal|dozen deals|temu|shein|aliexpress|wish|groupon|scoopon|ozsale|trade ?tested|crazy sales|edisons|lenoxx|dick smith)\b/i;

// Brands worth owning. A deal must name one of these.
const BRANDS = new RegExp('\\b(' + [
  // kitchen and coffee
  'kitchenaid', 'breville', "de'?longhi", 'delonghi', 'smeg', 'nespresso', 'jura', 'sage', 'lelit', 'gaggia', 'rancilio', 'la marzocco', 'rocket espresso', 'baratza', 'eureka', 'fellow', 'moccamaster',
  'le creuset', 'staub', 'scanpan', 'global (knife|knives|chef|cook)', 'shun', 'wusthof', 'wüsthof', 'zwilling', 'miyabi', 'victorinox', 'tefal', 'all-?clad', 'essteele', 'circulon', 'anolon', 'mauviel', 'lodge', 'ninja', 'vitamix', 'thermomix', 'magimix', 'kenwood', 'philips', 'sodastream', 'joseph joseph', 'oxo', 'stanley', 'yeti', 'hydro flask', 'thermos', 'weber', 'traeger', 'ooni', 'gozney', 'kitchen ?warehouse',
  // cleaning, home and climate
  'dyson', 'roborock', 'dreame', 'ecovacs', 'shark', 'miele', 'bosch', 'siemens', 'electrolux', 'samsung', 'lg', 'panasonic', 'mitsubishi', 'daikin', 'fujitsu', 'karcher', 'kärcher', 'irobot', 'roomba', 'tineco', 'vax', 'hoover', 'makita', 'dewalt', 'milwaukee', 'ryobi', 'festool', 'stihl', 'husqvarna', 'ego power',
  'sheridan', 'kas', 'linen house', 'tempur', 'koala', 'ecosa', 'sealy', 'sleepyhead', 'ikea', 'adairs', 'country road', 'bed bath',
  // audio, video, tech
  'sony', 'bose', 'sennheiser', 'bang ?& ?olufsen', 'b&o', 'sonos', 'jbl', 'marshall', 'technics', 'audio-?technica', 'shure', 'apple', 'airpods', 'ipad', 'iphone', 'macbook', 'apple watch', 'beats', 'google pixel', 'pixel', 'nest', 'garmin', 'fitbit', 'whoop', 'oura', 'kindle', 'remarkable', 'nintendo', 'playstation', 'xbox', 'steam deck', 'meta quest', 'gopro', 'dji', 'insta360', 'canon', 'nikon', 'fujifilm', 'lenovo', 'thinkpad', 'asus', 'dell', 'lg', 'logitech', 'razer', 'anker', 'ugreen', 'belkin', 'tp-?link', 'eufy', 'ring (doorbell|camera|indoor|stick)', 'hp (laptop|omnibook|spectre|envy|elitebook)', 'arlo', 'kef', 'yamaha', 'denon', 'marantz', 'harman', 'devialet', 'oneplus', 'samsung galaxy',
  // grooming and beauty tools
  'ghd', 'braun', 'oral-?b', 'philips sonicare', 'sonicare', 'panasonic', 'foreo', 'therabody', 'theragun', 'hyperice', 'remington', 'wahl', 'babyliss', 'cloud nine', 'shark flexstyle', 'laifen',
  // fragrance
  'jimmy choo', 'chanel', 'dior', 'tom ford', 'ysl', 'yves saint laurent', 'armani', 'prada', 'gucci', 'versace', 'hugo boss', 'burberry', 'jo malone', 'le labo', 'byredo', 'creed', 'carolina herrera', 'paco rabanne', 'rabanne', 'valentino', 'givenchy', 'lancome', 'lancôme', 'clinique', 'estee lauder', 'estée lauder', 'aesop',
  // clothing, shoes, bags, watches
  'nike', 'adidas', 'new balance', 'asics', 'hoka', 'on running', 'on cloud', 'brooks', 'saucony', 'salomon', 'puma', 'vans', 'converse', 'dr\\.? martens', 'birkenstock', 'blundstone', 'r\\.?m\\.? williams', 'ugg', 'crocs', 'keen', 'merrell', 'timberland', 'veja',
  'lululemon', 'patagonia', 'the north face', 'north face', 'arcteryx', "arc'?teryx", 'columbia', 'kathmandu', 'macpac', 'uniqlo', 'levi\'?s', 'ralph lauren', 'polo ralph', 'tommy hilfiger', 'calvin klein', 'lacoste', 'hugo', 'superdry', 'represent', 'stussy', 'carhartt', 'champion', 'country road', 'trenery', 'witchery', 'politix', 'mimco', 'oroton', 'seed heritage', 'cotton on body', 'gant', 'barbour', 'icebreaker', 'smartwool', 'bonds',
  'seiko', 'citizen', 'tissot', 'casio', 'g-?shock', 'orient', 'hamilton', 'tag heuer', 'longines', 'swatch', 'fossil', 'daniel wellington', 'ray-?ban', 'oakley', 'tumi', 'samsonite', 'monos', 'herschel', 'bellroy', 'peak design',
  // sport and outdoors
  'garmin', 'wahoo', 'shimano', 'giant', 'trek', 'specialized', 'cannondale', 'yeti', 'coleman', 'black diamond', 'osprey', 'deuter', 'sea to summit', 'oztrail', 'darche', 'dometic', 'engel', 'anker solix', 'ecoflow', 'bluetti', 'jackery', 'head (radical|speed|gravity|boom|extreme|endure|pickleball|tennis)', 'wilson', 'babolat', 'yonex', 'titleist', 'callaway', 'taylormade',
  // kids
  'lego', 'bugaboo', 'uppababy', 'babyzen', 'yoyo', 'cybex', 'britax', 'maxi-?cosi', 'stokke', 'nuna',
].join('|') + ')\\b', 'i');

const GLITCH = /price (error|mistake|glitch)|pricing (error|mistake|glitch)|mis-?pric|\bglitch\b|\bmistake\b/i;
const glitchIn = d => GLITCH.test(d.title) || /price (error|mistake|glitch)|pricing (error|mistake)|mis-?priced/i.test(d.desc || '');
const LOW = /all[- ]time low|\batl\b|lowest (ever|price)|historical low|half price|clearance|ex-?display|run-?out/i;
const FAKE_RRP = /fake rrp|inflated|never (been )?sold (at|for)|bogus|rrp is (a joke|made up|fake)|fake discount|not a real (rrp|discount)|made[- ]up rrp/i;
const DEAD = /sold out|out of stock|\boos\b|no (more )?stock|price (has )?(gone|went) (back|up)|back to \$|dead deal|all gone|missed (it|out)/i;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const decode = s => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const tag = (xml, t) => decode((new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(xml) || [])[1]);
const attr = (xml, a) => (new RegExp(`${a}="([^"]*)"`).exec(xml) || [])[1];

async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xml;q=0.9,*/*;q=0.8' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}

// Percentage off, from "$X (RRP/Was $Y)" or "N% off" in the title. The larger wins.
function percentOff(title) {
  let pct = 0;
  const m = /\$([\d,]+(?:\.\d+)?)[^$]*?(?:RRP|Was|was|rrp|Usually|Orig\.?)\s*\$([\d,]+(?:\.\d+)?)/.exec(title);
  if (m) {
    const now = +m[1].replace(/,/g, ''), was = +m[2].replace(/,/g, '');
    if (was > now && now > 0) pct = Math.round(100 * (1 - now / was));
  }
  const p = /(\d{2})%\s*off/i.exec(title);
  if (p && +p[1] > pct) pct = +p[1];
  return pct;
}
const firstPrice = t => { const m = /\$([\d,]+(?:\.\d{2})?)/.exec(t); return m ? Math.round(+m[1].replace(/,/g, '')) : null; };

// ── 1. read the feeds ────────────────────────────────────────────────────────────
const items = new Map();
const meta = {};
for (const f of FEEDS) {
  try {
    const xml = await get(f);
    const list = xml.split('<item>').slice(1);
    for (const it of list) {
      const link = tag(it, 'link');
      const node = (/node\/(\d+)/.exec(link) || [])[1];
      if (!node || items.has(node)) continue;
      const m = (/<ozb:meta[^>]*>/.exec(it) || [''])[0];
      items.set(node, {
        node, link, title: tag(it, 'title'), cat: tag(it, 'category'),
        desc: tag(it, 'description').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '),
        date: new Date(tag(it, 'pubDate')),
        up: +(attr(m, 'votes-pos') || 0), down: +(attr(m, 'votes-neg') || 0),
        comments: +(attr(m, 'comment-count') || 0),
        expiry: attr(m, 'expiry') ? new Date(attr(m, 'expiry')) : null,
      });
    }
    meta[f.replace('https://www.ozbargain.com.au/', '')] = { found: list.length };
  } catch (e) {
    meta[f.replace('https://www.ozbargain.com.au/', '')] = { error: String(e).slice(0, 100) };
  }
  await sleep(600);
}

// ── 2. first cut, from the feed alone ───────────────────────────────────────────────
const now = Date.now();
const candidates = [];
const rejected = [];
for (const d of items.values()) {
  const why = [];
  const ageH = (now - d.date) / 36e5;
  if (!(ageH <= MAX_AGE_H)) why.push('old');
  if (d.expiry && d.expiry < now) why.push('expired');
  if (/^\s*\[?expired|out of stock/i.test(d.title)) why.push('expired');
  if (d.cat && !OK_CATS.test(d.cat)) why.push('category ' + d.cat);
  if (NOT_A_THING.test(d.title)) why.push('not a product');
  if (BAD_SELLER.test(d.title)) why.push('inflated-RRP seller');
  const brand = BRANDS.exec(d.title);
  // The post body often carries the real "was" price when the title does not (the $193 KitchenAid did).
  const pct = Math.max(percentOff(d.title), percentOff(d.desc || ''));
  const glitch = glitchIn(d);
  if (!brand && !glitch) why.push('no quality brand');
  if (d.down > Math.max(3, d.up / 4)) why.push('downvoted');

  // State-only deals elsewhere are no use from Sydney: "[SA]", "[VIC, QLD]" etc. without NSW.
  const states = /^\s*(?:\[[^\]]*\]\s*)*?\[((?:NSW|VIC|QLD|WA|SA|TAS|ACT|NT)(?:\s*,\s*(?:NSW|VIC|QLD|WA|SA|TAS|ACT|NT))*)\]/.exec(d.title);
  if (states && !/NSW/.test(states[1])) why.push('other states only');
  // Small stuff is not the point: under $40 only counts if it is a price error.
  const price = firstPrice(d.title);
  if (!glitch && price != null && price < 40) why.push(`under $40 ($${price})`);

  let reason = '';
  if (glitch) reason = 'Price error';
  else if (pct >= 70 && d.up >= 3) reason = `${pct}% off`;  // glitch-sized cuts go fast: alert early
  else if (pct >= 55 && d.up >= 8) reason = `${pct}% off`;
  else if (pct >= 35 && d.up >= 40) reason = `Hot: ${pct}% off, ${d.up} votes`;
  else if (LOW.test(d.title + ' ' + (d.desc || '')) && d.up >= 40) reason = `Hot: lowest price, ${d.up} votes`;
  if (!reason) why.push(`not deep enough (${pct}% off, ${d.up} votes)`);

  (why.length ? rejected : candidates).push({ ...d, pct, brand: brand && brand[0], reason, why });
}

// ── 3. open each candidate: still live, and is the discount real? ─────────────────
const hits = [];
for (const c of candidates) {
  try {
    const html = await get(c.link);
    const status = [...html.matchAll(/<span class="expired">([^<]*)/g)].map(m => m[1].trim().toLowerCase());
    if (status.length) { c.why.push(status.join(', ')); rejected.push(c); continue; }
    const comments = [...html.matchAll(/<div class="content">([\s\S]*?)<\/div>/g)].map(m => m[1].replace(/<[^>]+>/g, ' ').toLowerCase());
    const fake = comments.filter(t => FAKE_RRP.test(t)).length;
    const dead = comments.slice(-6).filter(t => DEAD.test(t)).length;
    if (fake >= 2) { c.why.push(`${fake} comments say the RRP is fake`); rejected.push(c); continue; }
    if (dead >= 2) { c.why.push('latest comments say sold out or price back up'); rejected.push(c); continue; }
    hits.push({
      id: 'ozb:' + c.node,
      watch: `Deal · ${c.reason}`,
      title: c.title.slice(0, 150),
      price: firstPrice(c.title),
      url: c.link,
    });
  } catch (e) {
    c.why.push('page failed: ' + String(e).slice(0, 60));
    rejected.push(c);
  }
  await sleep(800);
}
meta.summary = { items: items.size, candidates: candidates.length, hits: hits.length };

if (DRY) {
  console.log('WOULD ALERT:');
  hits.forEach(h => console.log(`  ${h.watch} | ${h.title} | ${h.url}`));
  console.log('\nREJECTED (brand-name deals only):');
  rejected.filter(r => r.brand).forEach(r => console.log(`  ${r.title.slice(0, 90)} | ${r.why.join('; ')}`));
  console.log('\n' + JSON.stringify(meta));
  process.exit(0);
}

if (!hits.length) { console.log('no deals this scan', JSON.stringify(meta)); process.exit(0); }
const res = await fetch(`${ENDPOINT}?key=${encodeURIComponent(SECRET)}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ hits, meta }),
});
console.log('POST', res.status, await res.text());
if (!res.ok) process.exit(1);
