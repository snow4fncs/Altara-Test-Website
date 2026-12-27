/* Altara · Alpine edition runtime. Injected on every white-site page by build.mjs.
   1. Announcement carousel      2. Global cart drawer + quick-add    3. Sticky mobile buy bar (home)
   4. FAQ search                  5. Delivery date estimate (product pages)                          */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // The stock signal last seen in this visit (saved by the fetch at the foot of this file), so every page after the
  // first knows at once whether Midnight Black is in stock, on pre-order or sold out, with no flash of the wrong line.
  function cachedStock() { try { return JSON.parse(sessionStorage.getItem('altara-stock') || '{}') || {}; } catch (e) { return {}; } }
  function stockOf(lv, colour) { return (lv && lv[colour]) || {}; }
  // Boxing Day sale (owner approved 26 Dec 2026): live until midnight at the end of Thu 31 Dec 2026 (Sydney), then off
  // by itself. Same window and figures as api/_boxing.js, which is what checkout charges: every pair of front covers
  // $10 less ($79), four covers $149, the Front & Back Set $159. Singles, the Rear Seat Cover and the $80 add-on are
  // unchanged, and codes do not stack with the sale price. Read through boxingOn() at the moment of use.
  var BOXING_END = Date.parse('2027-01-01T00:00:00+11:00');
  function boxingOn() { return Date.now() < BOXING_END; }
  // Ship-date labels in order ("mid-January" before "early February"), so an order holding pre-orders from two
  // batches is told the later date. Same rule as api/stock.js shipsRank: months counted forward from this month.
  var MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  function shipsRank(label) {
    var s = String(label || '').toLowerCase(), m = -1;
    MONTHS.forEach(function (x, i) { if (m < 0 && s.indexOf(x) !== -1) m = i; });
    if (m < 0) return -1;
    var phase = /early|start|beginning/.test(s) ? 0 : /end|late/.test(s) ? 2 : 1;
    return ((m - new Date().getMonth() + 12) % 12) * 3 + phase;
  }
  function laterShips(a, b) { return !a ? (b || '') : !b ? a : shipsRank(b) > shipsRank(a) ? b : a; }
  function inWhen(d) { return (/^end of/i.test(d) ? 'at the ' : /^(mid|early|late)/i.test(d) ? 'in ' : '') + d; }
  window.alpineLaterShips = laterShips; window.alpineInWhen = inWhen;
  // The Boxing Day line and panel foot speak for the colour on the page (a product page), or else for the shop as a
  // whole. Both colours sell as pre-orders from 27 Dec 2026 (Midnight Black mid-January, Contrast White early
  // February), so each says its own date; a colour that is sold out drops out, and with neither for sale there is no line.
  var FRONTS = ['midnight-black', 'contrast-white'], FRONT_NAME = { 'midnight-black': 'Midnight Black', 'contrast-white': 'Contrast White' };
  function saleColours(lv) {
    var page = document.body.getAttribute('data-product');
    if (FRONTS.indexOf(page) !== -1 && stockOf(lv, page).status !== 'out') return [page];
    return FRONTS.filter(function (c) { return stockOf(lv, c).status !== 'out'; });
  }
  function boxingLine(lv) {
    var cs = saleColours(lv); if (!cs.length) return null;
    var pres = cs.filter(function (c) { return stockOf(lv, c).status === 'preorder'; });
    var dates = pres.map(function (c) { return stockOf(lv, c).ships || 'soon'; });
    // in stock somewhere, or one ship date: say it; two dates: the earliest, as "from"
    var pre = pres.length && pres.length === cs.length
      ? ' \u00b7 pre-order, ships ' + (dates[0] !== dates[dates.length - 1] ? 'from ' + dates.reduce(function (a, b) { return shipsRank(b) < shipsRank(a) ? b : a; }) : dates[0]) : '';
    return { t: 'Flash sale: 2 covers $79, save $59 on 2 singles' + pre + ' \u00b7 ends midnight Thu 31 Dec', s: 'Flash sale: 2 covers $79, save $59', h: cs.length === 1 ? 'product-' + cs[0] + '.html' : 'collection.html', k: 'boxing' };
  }
  function boxingFoot(lv) {
    var page = document.body.getAttribute('data-product');
    if (FRONTS.indexOf(page) !== -1 && stockOf(lv, page).status === 'out') return '';   // a sold-out colour's page has no sale panel
    var cs = saleColours(lv); if (!cs.length) return '';
    var pres = cs.filter(function (c) { return stockOf(lv, c).status === 'preorder'; });
    var shipLine = !pres.length ? 'Delivered free'
      : cs.length === 1 ? 'Pre-order: ships ' + (stockOf(lv, cs[0]).ships || 'soon')
      : 'Pre-order: ' + pres.map(function (c) { return FRONT_NAME[c] + ' ships ' + (stockOf(lv, c).ships || 'soon'); }).join(', ');
    return shipLine + ' \u00b7 Sale ends midnight Thu 31 Dec';
  }
  // Christmas delivery can only be promised for what ships now. While Midnight Black (the main product) is a
  // pre-order or sold out, the "order by 15 Dec" lines are replaced by the true ship date.
  function christmasLine(lv) {
    var b = stockOf(lv, 'midnight-black');
    if (b.status === 'preorder') return { t: 'Midnight Black: pre-order now \u00b7 ships ' + (b.ships || 'mid-January') + ' \u00b7 2 covers $89 \u00b7 delivered free', s: 'Midnight Black: pre-order \u00b7 ships ' + (b.ships || 'mid-January'), h: 'product-midnight-black.html' };
    if (b.status === 'out') return { t: 'Midnight Black is sold out' + (b.restock && b.restock !== 'none' ? ' \u00b7 back ' + b.restock : ''), s: 'Midnight Black is sold out', h: 'collection.html' };
    return null;
  }
  function panelFoot(lv) {
    var page = document.body.getAttribute('data-product'), mine = stockOf(lv, page), b = stockOf(lv, 'midnight-black');
    if (page && mine.status === 'preorder') return 'Pre-order \u00b7 ships ' + (mine.ships || 'mid-January') + ' \u00b7 delivered free';
    if (page && mine.status === 'out') return '';   // sold out: the panel is removed (see __alpineStockNotices)
    if (!page && (b.status === 'preorder' || b.status === 'out')) return 'Delivered free';
    return 'Order by 15 Dec \u00b7 delivered free';
  }
  // Applied again when the live signal arrives, in case it differs from what this visit last saw.
  window.__alpineStockNotices = function (lv) {
    var m = christmasLine(lv), a = $('.announce-bar .ab-msg[data-k="xmas"]'), f = $('.bf .bf-foot');
    var bxa = $('.announce-bar .ab-msg[data-k="boxing"]');
    if (bxa) { var bl = boxingLine(lv); if (bl) bxa.textContent = window.matchMedia('(max-width: 768px)').matches ? bl.s : bl.t; else { bxa.textContent = 'Free tracked shipping on orders over $80'; bxa.setAttribute('href', 'shipping.html'); } }
    if (f && $('.bf.bf-boxing')) { var bft = boxingFoot(lv); if (bft) f.textContent = bft; else $('.bf.bf-boxing').remove(); f = null; }
    if (a) { var narrowNow = window.matchMedia('(max-width: 768px)').matches;
      if (m) { a.textContent = narrowNow ? m.s : m.t; a.setAttribute('href', m.h); }
      else { a.textContent = narrowNow ? 'Christmas sale: order by 15 Dec' : 'Christmas sale: order by 15 Dec \u00b7 2 covers $89 \u00b7 delivered free'; a.setAttribute('href', 'collection.html'); } }
    if (f) { var ft = panelFoot(lv); if (ft) f.textContent = ft; else { var bfEl = $('.bf'); if (bfEl) bfEl.remove(); } }
  };

  /* ───────────── 1. Announcement carousel ───────────── */
  (function () {
    var bar = $('.announce-bar'); if (!bar) return;
    var msgs = [
      { t: 'Free tracked shipping on orders over $80', s: 'Free shipping over $80', h: 'shipping.html' },
      { t: '60-day fit guarantee. Wrong fit, full refund', s: '60-day fit guarantee', h: 'returns.html' },
      { t: 'Pay in 4 with Afterpay, Zip or Klarna', s: 'Pay in 4 with Afterpay or Zip', h: 'collection.html' },
      { t: '300+ orders delivered across every state', s: '300+ orders, every state', h: 'reviews.html' }
    ];
    // Christmas (to 15 Dec 2026): the order-by date the ads give, said on the site too. Australia Post's own
    // Parcel Post cut-off is 21 Dec interstate, so 15 Dec leaves six days. Second behind the Black Friday line
    // until 30 Nov, first from 1 Dec, gone by itself at midnight on 15 Dec (Sydney).
    msgs.unshift({ t: 'New: the Rear Seat Cover \u00b7 $109 \u00b7 pre-order, ships mid-January', s: 'New: Rear Seat Cover \u00b7 $109', h: 'product-rear-seat-cover.html' });
    // A visitor who arrived on a friend's link (section 2c) keeps seeing that their $10 off is saved.
    try { var fp = JSON.parse(localStorage.getItem('altara-promo') || 'null'); if (fp && /^FRIEND/.test(fp.code || '') && fp.amount_off) msgs.unshift({ t: 'Your friend\u2019s $' + fp.amount_off + ' off is saved \u00b7 it comes off at checkout on orders of $' + (fp.minimum || 80) + ' or more', s: 'Your friend\u2019s $' + fp.amount_off + ' off is saved', h: 'collection.html' }); } catch (e) {}
    if (Date.now() < Date.parse('2026-12-16T00:00:00+11:00')) { var xm = christmasLine(cachedStock()) || { t: 'Christmas sale: order by 15 Dec \u00b7 2 covers $89 \u00b7 delivered free', s: 'Christmas sale: order by 15 Dec', h: 'collection.html' }; xm.k = 'xmas'; msgs.unshift(xm); }
    // Black Friday weekend (26-30 Nov 2026): the ads say "2 covers $89, save $49", so the first thing on the
    // site says it too. Everyday bundle prices, no markdown. Drops out by itself at midnight on 30 Nov (Sydney).
    if (Date.now() < Date.parse('2026-12-01T00:00:00+11:00')) msgs.unshift({ t: 'Black Friday: 2 covers $89 (save $49) \u00b7 4 covers $159 (save $117) \u00b7 delivered free', s: 'Black Friday: 2 covers $89, save $49', h: 'collection.html' });
    // Boxing Day sale (to 31 Dec 2026): first in the bar, gone by itself at midnight on 31 Dec (Sydney).
    if (boxingOn()) { var bx = boxingLine(cachedStock()); if (bx) msgs.unshift(bx); }
    var narrow = window.matchMedia('(max-width: 768px)');
    var label = function (m) { return narrow.matches ? m.s : m.t; };
    var chev = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="' + (d < 0 ? '15 18 9 12 15 6' : '9 18 15 12 9 6') + '"/></svg>'; };
    bar.innerHTML =
      '<button type="button" class="ab-arrow ab-prev" aria-label="Previous message">' + chev(-1) + '</button>' +
      '<div class="ab-track" aria-live="polite">' + msgs.map(function (m, i) { return '<a class="ab-msg' + (i ? '' : ' is-on') + '" href="' + m.h + '"' + (m.k ? ' data-k="' + m.k + '"' : '') + (i ? ' tabindex="-1" aria-hidden="true"' : '') + '>' + esc(label(m)) + '</a>'; }).join('') + '</div>' +
      '<button type="button" class="ab-arrow ab-next" aria-label="Next message">' + chev(1) + '</button>' +
      '<div class="ab-dots" role="tablist" aria-label="Announcements">' + msgs.map(function (m, i) { return '<button type="button" class="ab-dot' + (i ? '' : ' is-on') + '" role="tab" aria-label="Message ' + (i + 1) + '" aria-selected="' + (i ? 'false' : 'true') + '"></button>'; }).join('') + '</div>';
    bar.classList.add('ab-carousel');
    var items = $$('.ab-msg', bar), dots = $$('.ab-dot', bar), cur = 0, timer = null, paused = false;
    function go(n, dir) {
      if (n === cur) return;
      var out = items[cur], inn = items[n];
      out.classList.remove('is-on'); out.classList.add(dir > 0 ? 'is-out-up' : 'is-out-down'); out.setAttribute('aria-hidden', 'true'); out.tabIndex = -1;
      setTimeout(function () { out.classList.remove('is-out-up', 'is-out-down'); }, 520);
      inn.classList.remove('is-out-up', 'is-out-down'); inn.classList.add(dir > 0 ? 'is-in-up' : 'is-in-down');
      requestAnimationFrame(function () { requestAnimationFrame(function () { inn.classList.add('is-on'); inn.classList.remove('is-in-up', 'is-in-down'); }); });
      inn.removeAttribute('aria-hidden'); inn.tabIndex = 0;
      dots[cur].classList.remove('is-on'); dots[cur].setAttribute('aria-selected', 'false');
      dots[n].classList.add('is-on'); dots[n].setAttribute('aria-selected', 'true');
      cur = n;
    }
    function next() { go((cur + 1) % items.length, 1); }
    function prev() { go((cur - 1 + items.length) % items.length, -1); }
    function start() { stop(); if (reduceMotion) return; timer = setInterval(function () { if (!paused) next(); }, 4500); }
    function stop() { if (timer) clearInterval(timer); timer = null; }
    $('.ab-next', bar).addEventListener('click', function () { next(); start(); });
    $('.ab-prev', bar).addEventListener('click', function () { prev(); start(); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i, i > cur ? 1 : -1); start(); }); });
    bar.addEventListener('mouseenter', function () { paused = true; });
    bar.addEventListener('mouseleave', function () { paused = false; });
    bar.addEventListener('focusin', function () { paused = true; });
    bar.addEventListener('focusout', function () { paused = false; });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    (narrow.addEventListener ? narrow.addEventListener('change', relabel) : narrow.addListener(relabel));
    function relabel() { items.forEach(function (el, i) { el.textContent = label(msgs[i]); }); }
    start();
    window.__abGo = go; window.__abIndex = function () { return cur; };
  })();

  /* ───────────── 1b. Black Friday offer panel (to 30 Nov 2026) ─────────────
     The ads say "Black Friday · 2 covers $89 · save $49", so the page a shopper lands on says the same thing in
     the same words, next to the price: home hero, collection header and both product pages. These are the
     everyday bundle prices, so there is no countdown and no "ends" line. It removes itself at midnight on
     30 Nov (Sydney), together with the announcement line above. */
  (function () {
    if (Date.now() >= Date.parse('2026-12-01T00:00:00+11:00')) return;
    var html = '<p class="bf-h">Black Friday</p>' +
      '<ul class="bf-rows">' +
        '<li class="bf-row"><span>2 covers</span><b>$89</b><i>save $49</i></li>' +
        '<li class="bf-row"><span>4 covers</span><b>$159</b><i>save $117</i></li>' +
      '</ul>' +
      '<p class="bf-foot">Delivered free with Australia Post</p>';
    function put(anchor, extra) {
      if (!anchor || $('.bf')) return;
      var el = document.createElement('aside');
      el.className = 'bf ' + extra; el.setAttribute('aria-label', 'Black Friday offer');
      el.innerHTML = html;
      anchor.insertAdjacentElement('afterend', el);
    }
    // 29 Nov 2026: not in the home hero any more (owner: the hero looked cheap with it).
    put($('.collection-header .collection-desc'), 'bf-coll');
    put($('#pi-price-display'), 'bf-pdp');
  })();

  /* ───────────── 1b-2. Christmas offer panel (5 to 15 Dec 2026) ─────────────
     Owner, 5 Dec: the store should move on from Black Friday to Christmas. The same panel, in the same two places
     (collection header, front cover product pages), with the true order-by date. It says "Christmas sale" on the owner's word
     (5 Dec: "say christmas sale because the price will go higher"): true only while a price rise follows. Not on the Rear Seat Cover page: that cover ships in mid-January, after
     Christmas. It removes itself at midnight on 15 Dec (Sydney), with the Christmas line in the announcement bar. */
  (function () {
    if (Date.now() >= Date.parse('2026-12-16T00:00:00+11:00')) return;
    if (/product-rear-seat-cover/.test(location.pathname)) return;
    var html = '<p class="bf-h">Christmas sale</p>' +
      '<ul class="bf-rows">' +
        '<li class="bf-row"><span>2 covers</span><b>$89</b><i>save $49</i></li>' +
        '<li class="bf-row"><span>4 covers</span><b>$159</b><i>save $117</i></li>' +
      '</ul>' +
      '<p class="bf-note">Against covers bought singly at $69 each. Our everyday Twin Set is $89.</p>' +
      '<p class="bf-foot">' + esc(panelFoot(cachedStock())) + '</p>';
    function put(anchor, extra) {
      if (!anchor || $('.bf')) return;
      var el = document.createElement('aside');
      el.className = 'bf ' + extra; el.setAttribute('aria-label', 'Christmas sale');
      el.innerHTML = html;
      anchor.insertAdjacentElement('afterend', el);
    }
    put($('.collection-header .collection-desc'), 'bf-coll');
    put($('#pi-price-display'), 'bf-pdp');
  })();

  /* ───────────── 1b-3. Boxing Day offer panel (to 31 Dec 2026) ─────────────
     The Christmas panel's twin: the collection header and both front cover product pages (Contrast White too, now it
     sells as a pre-order; a sold-out colour's page drops the panel). Not on the Rear Seat Cover page. The foot says the
     true ship date from the stock feed and when the sale ends. It removes itself at midnight on 31 Dec (Sydney), with
     the announcement line. */
  (function () {
    if (!boxingOn()) return;
    var page = document.body.getAttribute('data-product');
    var onBlack = FRONTS.indexOf(page) !== -1 || /product-(midnight-black|contrast-white)/.test(location.pathname);
    var onColl = !!$('.collection-header .collection-desc');
    if (!onBlack && !onColl) return;
    var foot = boxingFoot(cachedStock()); if (!foot) return;
    var html = '<p class="bf-h">Boxing Day flash sale</p>' +
      '<ul class="bf-rows">' +
        '<li class="bf-row"><span>2 covers</span><b>$79</b><i><s>$138</s> save $59</i></li>' +
        '<li class="bf-row"><span>4 covers</span><b>$149</b><i><s>$276</s> save $127</i></li>' +
      '</ul>' +
      '<p class="bf-note">Against covers bought singly at $69 each. Our everyday Twin Set is $89.</p>' +
      '<p class="bf-foot">' + esc(foot) + '</p>';
    function put(anchor, extra) {
      if (!anchor || $('.bf')) return;
      var el = document.createElement('aside');
      el.className = 'bf bf-boxing ' + extra; el.setAttribute('aria-label', 'Boxing Day sale');
      el.innerHTML = html;
      anchor.insertAdjacentElement('afterend', el);
    }
    put($('.collection-header .collection-desc'), 'bf-coll');
    if (onBlack) put($('#pi-price-display'), 'bf-pdp');
  })();

  /* ───────────── 1c. Rear Seat Cover in the main menus (pre-order from 29 Nov 2026) ───────────── */
  (function () {
    if (/product-rear-seat-cover/.test(location.pathname)) return;
    var ul = $('.nav-links');
    if (ul && !$('.nav-new', ul)) {
      var li = document.createElement('li');
      li.innerHTML = '<a class="nav-new" href="product-rear-seat-cover.html">Rear Seat Cover <span class="nav-new-tag">New</span></a>';
      var first = ul.children[0]; ul.insertBefore(li, first ? first.nextSibling : null);
    }
    var mob = $$('.mob-main-link'), last = null;
    mob.forEach(function (a) { if (/product-(contrast-white|midnight-black)/.test(a.getAttribute('href') || '')) last = a; });
    if (last && !$('.mob-new')) {
      var a = document.createElement('a'); a.href = 'product-rear-seat-cover.html'; a.className = 'mob-main-link mob-new';
      a.innerHTML = 'Rear Seat Cover <span class="nav-new-tag">New</span> <span class="mob-main-arr">\u2192</span>';
      last.parentNode.insertBefore(a, last.nextSibling);
    }
  })();

  /* ───────────── 2. Cart: storage, pricing, badge ───────────── */
  var CART_KEY = 'altara-cart', EMAIL_KEY = 'altara-email';
  var PAIR_SAVE = 49, TWINPAIR_SAVE = 19;                 // same rule as cart.html: two singles price as a Twin Set, two Twin Sets as a Full Car
  var PRODUCTS = {
    'midnight-black-twin': { name: 'Midnight Black Twin Set', price: 89, image: 'Product Photos/opt/twin-set-midnight-black-320.jpg', colour: 'midnight-black' },
    'contrast-white-twin': { name: 'Contrast White Twin Set', price: 89, image: 'Product Photos/opt/twin-set-contrast-white-320.jpg', colour: 'contrast-white' },
    'rear-seat-cover': { name: 'Rear Seat Cover', price: 109, image: 'Product Photos/opt/rear-pro-sq-480.jpg', colour: 'rear-seat', preorder: 'mid-January' },
    // Front & Back Set: the colour's Twin Set ($89) plus the Rear Seat Cover ($109) for $169. Fronts ship now, the rear follows.
    'frontback-midnight-black': { name: 'Front & Back Set · Midnight Black', price: 169, worth: 198, image: 'Product Photos/opt/frontback-midnight-black-320.jpg', colour: 'midnight-black', split: 'mid-January' },
    'frontback-contrast-white': { name: 'Front & Back Set · Contrast White', price: 169, worth: 198, image: 'Product Photos/opt/frontback-contrast-white-320.jpg', colour: 'contrast-white', split: 'mid-January' },
    'midnight-black': { name: 'Midnight Black', price: 69, image: 'Product Photos/opt/img7-320.jpg', colour: 'midnight-black' },
    'contrast-white': { name: 'Contrast White', price: 69, image: 'Product Photos/opt/img1-320.jpg', colour: 'contrast-white' }
  };
  // Boxing Day: the Front & Back Set is $159 (worth $188 against today's separate $79 + $109). Twin Sets keep their
  // $89 line price and the $10 comes off as the Boxing Day saving in bundle(), exactly as the Stripe coupon does.
  if (boxingOn()) ['frontback-midnight-black', 'frontback-contrast-white'].forEach(function (id) { PRODUCTS[id].price = 159; PRODUCTS[id].worth = 188; });
  // What a shopper is told a product costs today (button labels, offers): a Twin Set reads $79 during the sale.
  function shownPrice(id) { var p = PRODUCTS[id]; return p ? (boxingOn() && /-twin$/.test(id) ? p.price - 10 : p.price) : 0; }
  window.alpineBoxingOn = boxingOn;
  var STOCK = {};                                           // filled from /api/stock-level
  // A discount code saved by the cart page, a product page drawer or a friend's link (section 2c). Same key and
  // shape everywhere: the answer /api/validate-code gave. Checkout re-checks it, so this is display only.
  var PROMO_KEY = 'altara-promo';
  function readPromo() { try { return JSON.parse(localStorage.getItem(PROMO_KEY)) || null; } catch (e) { return null; } }
  function promoOff(p, base) { if (!p) return 0; if (p.minimum && base < p.minimum) return 0; var d = p.amount_off ? Number(p.amount_off) : base * (Number(p.percent_off) || 0) / 100; return Math.min(Math.max(d, 0), base); }
  function readCart() { try { var c = JSON.parse(localStorage.getItem(CART_KEY) || '{"items":[]}'); if (!c || !Array.isArray(c.items)) c = { items: [] };
    c.items.forEach(function (i) { if (PRODUCTS[i.id]) { i.price = PRODUCTS[i.id].price; i.image = PRODUCTS[i.id].image || i.image; } });   // a saved cart always shows today's price and photo
    return c; } catch (e) { return { items: [] }; } }
  function saveCart(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) {} paintBadge(); if (window.__alpinePaint) window.__alpinePaint(); }
  function count(c) { return c.items.reduce(function (n, i) { return n + (Number(i.qty) || 0); }, 0); }
  function subtotal(c) { return c.items.reduce(function (s, i) { return s + (Number(i.price) || 0) * (Number(i.qty) || 0); }, 0); }
  function bundle(c) {
    var singles = c.items.filter(function (i) { return /^(midnight-black|contrast-white)$/.test(i.id); }).reduce(function (n, i) { return n + i.qty; }, 0);
    var twins = c.items.filter(function (i) { return /-twin$/.test(i.id); }).reduce(function (n, i) { return n + i.qty; }, 0);
    var pairs = Math.floor(singles / 2), fullcars = Math.floor((pairs + twins) / 2);
    // Boxing Day (api/_boxing.js): $10 per pair, but a Full Car takes $10 in all, not $20.
    var boxing = boxingOn() ? (pairs + twins - fullcars) * 10 : 0;
    return { singles: singles, twins: twins, pairs: pairs, fullcars: fullcars, boxing: boxing, discount: pairs * PAIR_SAVE + fullcars * TWINPAIR_SAVE + boxing };
  }
  // Codes do not stack with a Boxing Day price (a pair's saving or the Front & Back Set); checkout drops them too.
  var NO_CODES = 'Codes can\u2019t be combined with the Boxing Day price.';
  function codesBlocked(c) { return boxingOn() && (bundle(c).boxing > 0 || c.items.some(function (i) { return /^frontback-/.test(i.id); })); }
  window.alpineCodesBlocked = codesBlocked;
  function money(n) { return '$' + (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, ''); }
  function paintBadge() {
    var b = $('#nav-cart-badge'); if (!b) return;
    var n = count(readCart()); b.textContent = n ? String(n) : ''; b.classList.toggle('visible', n > 0);
  }
  function isPreorder(colour) { var s = STOCK[colour] || cachedStock()[colour]; return !!(s && s.status === 'preorder'); }   // falls back to this visit's last signal until the live one arrives
  function isOut(colour) { var s = STOCK[colour]; return !!(s && s.status === 'out'); }
  function shipsOf(colour) { var s = STOCK[colour] || cachedStock()[colour]; return (s && s.status === 'preorder' && s.ships) || ''; }
  // One parcel, one date: when a cart's front covers come from two batches (Midnight Black mid-January, Contrast
  // White early February), or a pre-order sits with covers in stock, the order ships together at the later date.
  // Checkout says the same. The Rear Seat Cover beside in-stock front covers keeps its own second parcel instead.
  window.alpineShipTogether = function (cart) {
    var items = (cart && cart.items) || [], dates = [], now = false, rear = '';
    items.forEach(function (i) {
      if (i.id === 'rear-seat-cover' || /^frontback-/.test(i.id)) rear = PRODUCTS['rear-seat-cover'].preorder;
      if (i.id === 'rear-seat-cover') return;
      var p = PRODUCTS[i.id]; if (!p || FRONTS.indexOf(p.colour) === -1) return;
      var d = shipsOf(p.colour); if (d) dates.push(d); else now = true;
    });
    if (!dates.length) return null;
    var distinct = dates.filter(function (d, k) { return dates.indexOf(d) === k; });
    if (distinct.length < 2 && !now) return null;
    var latest = dates.concat(rear ? [rear] : []).reduce(laterShips, '');
    return { ships: latest, text: 'Your order ships together ' + inWhen(latest) + ', in one parcel.' };
  };

  window.alpineAdd = function (id, qty, source) {
    var p = PRODUCTS[id]; if (!p) return;
    if (isOut(p.colour)) { window.location.href = 'product-' + p.colour + '.html'; return; }
    var c = readCart(), ex = c.items.filter(function (i) { return i.id === id; })[0];
    if (ex) ex.qty += (qty || 1); else c.items.push({ id: id, name: p.name, price: p.price, image: p.image, qty: qty || 1 });
    saveCart(c);
    if (typeof fbq === 'function') fbq('track', 'AddToCart', { content_ids: [id], content_name: p.name, value: shownPrice(id) * (qty || 1), currency: 'AUD' });
    if (window.openAlpineCart) window.openAlpineCart(); else if (window.openCartDrawer) window.openCartDrawer();
    document.dispatchEvent(new CustomEvent('alpine:add', { detail: { id: id, source: source || '' } }));
  };

  /* ───────────── 2a. The cart's add-on offer: complete the car at the Front & Back Set price ─────────────
     A Twin Set in the cart is offered the Rear Seat Cover for the difference to the set (+$80, not $109). A Rear Seat
     Cover on its own is offered the front pair the same way (+$60, not $89). Both bought separately are offered the
     set price (save $29). Taking the offer swaps those lines for one Front & Back Set line, which checkout, the order
     email and the packing console already handle (front covers ship now, the rear follows). No new price: every
     figure is today's set price against today's separate prices, worked out with the cart's own bundle rule.
     Used by this drawer, the product pages' own drawer and the cart page, so all three say the same thing. */
  var TWIN_IDS = ['midnight-black-twin', 'contrast-white-twin'];
  var COLOUR_NAME = { 'midnight-black': 'Midnight Black', 'contrast-white': 'Contrast White' };
  function payable(c) { return subtotal(c) - bundle(c).discount; }
  window.alpineSetOffer = function (cart) {
    var c = { items: ((cart && cart.items) || []).map(function (i) { var p = PRODUCTS[i.id] || {}; return { id: i.id, name: i.name || p.name, price: p.price != null ? p.price : Number(i.price) || 0, image: i.image || p.image, qty: Number(i.qty) || 0 }; }).filter(function (i) { return i.qty > 0; }) };
    var qty = function (id) { var x = c.items.filter(function (i) { return i.id === id; })[0]; return x ? x.qty : 0; };
    if (c.items.some(function (i) { return /^frontback-/.test(i.id); })) return null;            // a set is already in the cart
    var twin = TWIN_IDS.filter(function (id) { return qty(id) > 0; })[0], rear = qty('rear-seat-cover') > 0;
    if (!twin && !rear) return null;
    var colour = twin ? twin.replace(/-twin$/, '') : (isOut('midnight-black') ? 'contrast-white' : 'midnight-black');
    if (!twin && isOut(colour)) return null;                                                      // no front covers to add
    var setId = 'frontback-' + colour, set = PRODUCTS[setId];
    var after = { items: c.items.map(function (i) { return { id: i.id, name: i.name, price: i.price, image: i.image, qty: i.qty }; }) };
    var take = function (id) { var x = after.items.filter(function (i) { return i.id === id; })[0]; if (x) x.qty -= 1; };
    if (twin) take(twin); if (rear) take('rear-seat-cover');
    after.items = after.items.filter(function (i) { return i.qty > 0; });
    after.items.push({ id: setId, name: set.name, price: set.price, image: set.image, qty: 1 });
    var delta = Math.round(payable(after) - payable(c));
    var kind = twin && rear ? 'merge' : twin ? 'rear' : 'fronts';
    var alone = kind === 'rear' ? PRODUCTS['rear-seat-cover'].price : kind === 'fronts' ? shownPrice(colour + '-twin') : 0;
    var save = alone - delta;
    if (save <= 0) return null;                                                                   // nothing to offer
    var tog = window.alpineShipTogether(c);                                                      // another colour's later batch holds the whole order
    var end = laterShips(set.split || 'mid-January', tog ? tog.ships : ''), when = function (d) { return (/^end of/i.test(d) ? 'at the ' : /^(mid|early|late)/i.test(d) ? 'in ' : '') + d; };
    return {
      kind: kind, setId: setId, colour: colour, delta: delta, alone: alone, save: save, after: after,
      image: kind === 'fronts' ? PRODUCTS[colour + '-twin'].image : PRODUCTS['rear-seat-cover'].image,
      label: kind === 'rear' ? 'Add the back seat' : kind === 'fronts' ? 'Add the front pair' : 'Front & Back Set price',
      name: kind === 'rear' ? 'Rear Seat Cover' : kind === 'fronts' ? COLOUR_NAME[colour] + ' Twin Set' : 'Your covers, priced as the set',
      price: kind === 'merge' ? 'Save $' + save : '+$' + delta, was: kind === 'merge' ? '' : '$' + alone,
      note: tog && kind !== 'merge' ? 'Pre-order: ships with the rest of your order ' + when(end) + ', in one parcel.'
          : kind === 'rear' ? (isPreorder(colour) ? 'Pre-order: ships with your front covers ' + when(laterShips(shipsOf(colour), end)) + ', in one parcel.' : 'Pre-order: follows ' + when(end) + '. Your front covers still ship now.')
          : kind === 'fronts' ? (isPreorder(colour) ? 'Pre-order: both ship together ' + when(laterShips(shipsOf(colour), end)) + '.' : 'The front covers ship now. The Rear Seat Cover follows ' + when(end) + '.')
          : 'The same covers for $' + set.price + ', not $' + (set.price + save) + '.',
      cta: kind === 'merge' ? 'Apply' : '+ Add'
    };
  };
  window.alpineTakeSetOffer = function (source) {
    var c = readCart(), o = window.alpineSetOffer(c); if (!o) return false;
    c.items = o.after.items; saveCart(c);
    if (typeof fbq === 'function') fbq('track', 'AddToCart', { content_ids: [o.setId], content_name: PRODUCTS[o.setId].name, value: Math.max(o.delta, 0), currency: 'AUD' });
    document.dispatchEvent(new CustomEvent('alpine:add', { detail: { id: o.setId, source: source || 'set-offer' } }));
    return true;
  };

  /* ───────────── 2c. A friend's link: ?ref=CODE ─────────────
     Every customer has a personal link (api/_offers.js). Opening it saves the friend's $10 off as the cart's
     discount code, so it is already applied in the cart and at checkout, and says so once in a small notice.
     The code is checked with the server first; an unknown or switched-off code does nothing. */
  (function () {
    var m = /[?&]ref=([A-Za-z0-9-]{4,40})(?:&|$)/.exec(location.search); if (!m) return;
    var code = m[1].toUpperCase(), had = readPromo();
    if (had && had.code === code) return;                   // already saved on an earlier page
    fetch('/api/validate-code?code=' + encodeURIComponent(code)).then(function (r) { return r.ok ? r.json() : null; }).then(function (p) {
      if (!p || !p.code) return;
      try { localStorage.setItem(PROMO_KEY, JSON.stringify(p)); } catch (e) { return; }
      if (window.__alpinePaint) window.__alpinePaint();
      var what = p.amount_off ? '$' + p.amount_off + ' off' : (p.percent_off || '') + '% off';
      var n = document.createElement('div'); n.className = 'ref-note'; n.setAttribute('role', 'status');
      n.innerHTML = '<p><b>Your friend\u2019s ' + esc(what) + ' is saved.</b> It comes off at checkout' + (p.minimum ? ' on orders of $' + esc(p.minimum) + ' or more' : '') + '.</p><button type="button" aria-label="Close">OK</button>';
      document.body.appendChild(n);
      requestAnimationFrame(function () { n.classList.add('is-on'); });
      var gone = function () { n.classList.remove('is-on'); setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 400); };
      n.querySelector('button').addEventListener('click', gone); setTimeout(gone, 9000);
    }).catch(function () {});
  })();

  /* ───────────── 2b. Global cart drawer (pages that have none of their own) ───────────── */
  (function () {
    if ($('#cd')) return;                                   // product pages keep their own drawer
    var root = document.createElement('div'); root.id = 'ald-root';
    root.innerHTML =
      '<div class="ald-overlay" id="ald-overlay" aria-hidden="true"></div>' +
      '<aside class="ald" id="ald" role="dialog" aria-modal="true" aria-label="Shopping cart" aria-hidden="true">' +
        '<div class="ald-head"><span class="ald-title">Your cart <span class="ald-count" id="ald-count"></span></span><button type="button" class="ald-close" id="ald-close" aria-label="Close cart">&times;</button></div>' +
        '<ol class="ald-steps" aria-label="Checkout progress"><li class="is-on"><span>1</span>Cart</li><li><span>2</span>Payment</li><li><span>3</span>Delivered</li></ol>' +
        '<div class="ald-body"><div id="ald-items"></div><div id="ald-x"></div><div class="ald-rows" id="ald-rows"></div></div>' +
        '<div class="ald-foot">' +
          '<p class="ald-ship" id="ald-ship"></p>' +
          '<button type="button" class="ald-checkout" id="ald-checkout"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg><span id="ald-checkout-label">Checkout</span></button>' +
          '<p class="ald-pay-note">Apple Pay, Google Pay, Afterpay, Zip and Klarna on the next screen</p>' +
          '<span class="ald-pays" role="img" aria-label="Visa, Mastercard, American Express, Apple Pay, Google Pay, Afterpay, Zip, Klarna"><span class="pay pay-visa">VISA</span><span class="pay pay-mc" aria-hidden="true"><i></i><i></i></span><span class="pay pay-amex">AMEX</span><span class="pay pay-apple">&#63743; Pay</span><span class="pay pay-gpay">G Pay</span><span class="pay pay-zip">zip</span><span class="pay pay-afterpay">afterpay</span><span class="pay pay-klarna">Klarna.</span></span>' +
          '<ul class="ald-trust"><li>60-day fit guarantee, full refund if it isn\'t right</li><li>Same-day dispatch on weekdays, tracked with Australia Post</li></ul>' +
          '<a class="ald-view" href="cart.html">View full cart</a>' +
        '</div>' +
      '</aside>';
    document.body.appendChild(root);
    var drawer = $('#ald'), overlay = $('#ald-overlay');

    function paint() {
      var c = readCart(), b = bundle(c), sub = subtotal(c), total = sub - b.discount, n = count(c);
      $('#ald-count').textContent = n ? '(' + n + ')' : '';
      var items = $('#ald-items');
      if (!c.items.length) {
        items.innerHTML = '<div class="ald-empty"><p>Your cart is empty.</p><a class="btn-primary" href="collection.html">Shop the collection</a></div>';
        $('#ald-rows').innerHTML = ''; $('#ald-x').innerHTML = ''; $('#ald-ship').textContent = ''; $('#ald-checkout').disabled = true; $('#ald-checkout-label').textContent = 'Checkout';
        return;
      }
      var so = window.alpineSetOffer(c);
      $('#ald-x').innerHTML = so ? '<div class="ald-x"><img src="' + esc(so.image) + '" alt="" width="56" height="56"><div class="ald-x-info"><span class="ald-x-k">' + esc(so.label) + '</span>' +
        '<span class="ald-x-n">' + esc(so.name) + ' &middot; <span style="white-space:nowrap"><b>' + esc(so.price) + '</b>' + (so.was ? ' <s>' + esc(so.was) + '</s>' : '') + '</span></span><span class="ald-x-note">' + esc(so.note) + '</span></div>' +
        '<button type="button" class="ald-x-add" id="ald-x-add">' + esc(so.cta) + '</button></div>' : '';
      items.innerHTML = c.items.map(function (i) {
        var p = PRODUCTS[i.id] || {}; var pre = !!p.preorder || isPreorder(p.colour || '');
        return '<div class="ald-item" data-id="' + esc(i.id) + '"><img src="' + esc(i.image || p.image || '') + '" alt="" width="64" height="64">' +
          '<div class="ald-item-info"><p class="ald-item-name">' + esc(i.name) + '</p>' + (p.split ? (isPreorder(p.colour) ? '<p class="ald-item-note">Pre-order · the whole set ships together ' + esc(laterShips(shipsOf(p.colour), p.split)) + '</p>' : '<p class="ald-item-note">Front covers ship now · Rear Seat Cover is a pre-order, follows ' + esc(p.split) + '</p>') : pre ? '<p class="ald-item-note">Pre-order · ships ' + esc(p.preorder || (STOCK[p.colour] && STOCK[p.colour].ships) || 'soon') + '</p>' : '<p class="ald-item-note">In stock · ships same day weekdays</p>') +
          '<div class="ald-qty"><button type="button" data-act="dec" aria-label="Decrease quantity">&minus;</button><span>' + i.qty + '</span><button type="button" data-act="inc" aria-label="Increase quantity">+</button><button type="button" class="ald-rm" data-act="rm">Remove</button></div></div>' +
          '<p class="ald-item-price">' + money(i.price * i.qty) + '</p></div>';
      }).join('');
      var tog = window.alpineShipTogether(c);
      if (tog) items.innerHTML += '<p class="ald-item-note ald-together">' + esc(tog.text) + '</p>';
      // The saving is measured against single covers at $69 each, so a Twin Set bought outright shows "You save $49"
      // just as the product page promised, and two singles paired into a Twin Set show the same figure.
      var single = (PRODUCTS['midnight-black'] && PRODUCTS['midnight-black'].price) || 69;
      var isSet = function (i) { return !!(PRODUCTS[i.id] && PRODUCTS[i.id].worth); };
      var covers = c.items.reduce(function (s, i) { return s + (isSet(i) || (PRODUCTS[i.id] && PRODUCTS[i.id].preorder) ? 0 : i.qty * (/-twin$/.test(i.id) ? 2 : 1)); }, 0);
      var others = c.items.reduce(function (s, i) { return s + (isSet(i) || (PRODUCTS[i.id] && PRODUCTS[i.id].preorder) ? i.price * i.qty : 0); }, 0);
      var setSaving = c.items.reduce(function (s, i) { return s + (isSet(i) ? (PRODUCTS[i.id].worth - PRODUCTS[i.id].price) * i.qty : 0); }, 0);
      var beforeBx = total + b.boxing;                       // the Boxing Day saving gets its own row below
      var saving = Math.max(0, covers * single - (beforeBx - others)) + setSaving;
      var rows = '<div class="ald-row"><span>Subtotal</span><span>' + money(sub) + '</span></div>';
      if (saving) rows += '<div class="ald-row ald-row-save"><span>You save' + (setSaving && !(covers * single - (beforeBx - others) > 0) ? ' · Front & Back Set' : b.fullcars || covers >= 4 ? ' · Full Car pricing' : ' · Twin Set pricing') + '</span><span>' + money(saving) + '</span></div>';
      if (b.boxing) rows += '<div class="ald-row ald-row-save"><span>Boxing Day saving</span><span>-' + money(b.boxing) + '</span></div>';
      // A saved code comes off here as it will at checkout. Free shipping is judged before the code, as checkout does.
      var promo = readPromo(), blocked = codesBlocked(c), off = blocked ? 0 : promoOff(promo, total), pay = total - off + (beforeBx >= 80 ? 0 : 9.95);
      if (off) rows += '<div class="ald-row ald-row-save"><span>Code ' + esc(promo.code) + '</span><span>-' + money(off) + '</span></div>';
      else if (promo && blocked) rows += '<div class="ald-row"><span>' + esc(NO_CODES) + '</span><span></span></div>';
      rows += '<div class="ald-row' + (beforeBx >= 80 ? ' ald-row-ship' : '') + '"><span>Shipping</span><span>' + (beforeBx >= 80 ? 'Free · Australia Post tracked' : '$9.95 · Australia Post tracked') + '</span></div>';
      rows += '<div class="ald-row ald-row-total"><span>Total</span><span>' + money(pay) + ' <small>AUD</small></span></div>';
      $('#ald-rows').innerHTML = rows;
      var ship = $('#ald-ship');
      if (beforeBx >= 80) ship.innerHTML = '';
      else ship.innerHTML = 'Add <strong>' + money(80 - beforeBx) + '</strong> more for free tracked shipping.';
      $('#ald-checkout').disabled = false; $('#ald-checkout-label').textContent = 'Checkout · ' + money(pay);
    }
    window.__alpinePaint = paint;
    function open() { paint(); drawer.classList.add('open'); overlay.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); overlay.setAttribute('aria-hidden', 'false'); document.documentElement.style.overflow = 'hidden'; $('#ald-close').focus(); document.body.classList.add('ald-open'); }
    function close() { drawer.classList.remove('open'); overlay.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); overlay.setAttribute('aria-hidden', 'true'); document.documentElement.style.overflow = ''; document.body.classList.remove('ald-open'); }
    window.openAlpineCart = open; window.closeAlpineCart = close;
    $('#ald-close').addEventListener('click', close);
    overlay.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('open')) close(); });
    $('#ald-x').addEventListener('click', function (e) { if (e.target.closest('#ald-x-add')) window.alpineTakeSetOffer('drawer'); });
    $('#ald-items').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]'); if (!btn) return;
      var id = btn.closest('.ald-item').getAttribute('data-id'), c = readCart(), it = c.items.filter(function (i) { return i.id === id; })[0]; if (!it) return;
      if (btn.dataset.act === 'inc') it.qty += 1;
      if (btn.dataset.act === 'dec') it.qty -= 1;
      if (btn.dataset.act === 'rm' || it.qty <= 0) c.items = c.items.filter(function (i) { return i.id !== id; });
      saveCart(c);
    });
    // The nav cart icon is a plain link to the cart page. (It used to open the drawer as well, and with the page
    // transition script also firing on the same click the drawer flashed open just before the page changed.)
    $('#ald-checkout').addEventListener('click', function () {
      var c = readCart(); if (!c.items.length) return;
      // No email asked for here: secure payment collects it, and nothing stands between the cart and paying.
      var btn = $('#ald-checkout'), label = $('#ald-checkout-label'), was = label.textContent; btn.disabled = true; label.textContent = 'Taking you to secure payment…';
      var readCookie = function (name) { var m = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)'); return m ? decodeURIComponent(m[2]) : ''; };
      if (typeof fbq === 'function') fbq('track', 'InitiateCheckout', { content_ids: c.items.map(function (i) { return i.id; }), num_items: count(c), value: subtotal(c) - bundle(c).discount, currency: 'AUD' });
      fetch('/api/create-checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: c.items.map(function (i) { return { id: i.id, qty: i.qty }; }), fbp: readCookie('_fbp'), fbc: readCookie('_fbc'), promo_code: (function () { var p = readPromo(); return p && !codesBlocked(c) && promoOff(p, subtotal(c) - bundle(c).discount) > 0 ? p.code : undefined; })() }) })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); })
        .then(function (d) { if (d && d.url) window.location.href = d.url; else throw new Error(d && d.error || 'no url'); })
        .catch(function () { window.location.href = 'cart.html'; })   // the full cart page has the same checkout and its own error handling
        .then(function () { setTimeout(function () { btn.disabled = false; label.textContent = was; }, 4000); });
    });
    paint();
  })();

  /* ───────────── 2c. Quick-add buttons in every block ───────────── */
  function qaLabel(id, named) {
    var p = PRODUCTS[id]; var pre = isPreorder(p.colour);
    if (isOut(p.colour)) return named ? (/white/.test(id) ? 'Contrast White' : 'Midnight Black') + ' · sold out' : 'Sold out';
    // side-by-side buttons for both colours must say which colour each one adds
    if (named) return (pre ? 'Pre-order ' : '') + (/white/.test(id) ? 'Contrast White' : 'Midnight Black') + ' · $' + shownPrice(id);
    return (pre ? 'Pre-order' : 'Add') + ' ' + (/-twin$/.test(id) ? 'Twin Set' : 'single') + ' · $' + shownPrice(id);
  }
  function qaButton(id, cls) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'qa-btn ' + (cls || ''); b.setAttribute('data-add', id); var named = /qa-primary|qa-ghost/.test(cls || ''); if (named) b.setAttribute('data-named', '1'); b.textContent = qaLabel(id, named);
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); window.alpineAdd(id, 1, cls || 'qa'); });
    return b;
  }
  function relabelQa() { $$('.qa-btn[data-add]').forEach(function (b) { b.textContent = qaLabel(b.getAttribute('data-add'), b.hasAttribute('data-named')); }); }
  function injectQuickAdd() {
    // homepage and collection tiles
    $$('a.range-tile, a.product-tile').forEach(function (a) {
      var href = a.getAttribute('href') || ''; var id = /contrast-white/.test(href) ? 'contrast-white-twin' : /midnight-black/.test(href) ? 'midnight-black-twin' : null; if (!id) return;
      var body = $('.range-tile-body', a) || $('.product-tile-info', a); if (!body || $('.qa-btn', body)) return;
      // collection tiles: the caption is a name-left / link-right row, so the button joins the right-hand side
      var right = $('.product-tile-right', body);
      if (right) { right.insertBefore(qaButton(id, 'qa-tile'), right.firstChild); return; }
      var row = document.createElement('div'); row.className = 'qa-row'; row.appendChild(qaButton(id, 'qa-tile'));
      var link = $('.range-tile-link, .product-tile-explore', body); if (link) { row.appendChild(link); }
      body.appendChild(row);
    });
    // homepage showcase, features and craft blocks
    var sc = $('.showcase-copy'); if (sc && !$('.qa-inline', sc)) { var w = document.createElement('div'); w.className = 'qa-inline'; w.appendChild(qaButton('midnight-black-twin', 'qa-primary')); w.appendChild(qaButton('contrast-white-twin', 'qa-ghost')); sc.appendChild(w); }
    var fs = $('.features-sec'); if (fs && !$('.qa-strip', fs)) { var s = document.createElement('div'); s.className = 'qa-strip'; s.innerHTML = boxingOn() ? '<p><strong>Boxing Day flash sale: two covers $79 (2 singles cost $138), delivered free.</strong> 60-day fit guarantee. Ends midnight Thu 31 Dec.</p>' : '<p><strong>Two covers, $89, delivered free.</strong> 60-day fit guarantee.</p>'; var btns = document.createElement('div'); btns.className = 'qa-strip-btns'; btns.appendChild(qaButton('midnight-black-twin', 'qa-primary')); btns.appendChild(qaButton('contrast-white-twin', 'qa-ghost')); s.appendChild(btns); fs.appendChild(s); }
    var cc = $('.craft-copy'); if (cc && !$('.qa-inline', cc)) { var w2 = document.createElement('div'); w2.className = 'qa-inline'; w2.appendChild(qaButton('midnight-black-twin', 'qa-primary')); cc.appendChild(w2); }
  }

  /* ───────────── 3. Sticky mobile buy bar (homepage) ───────────── */
  function injectStickyBar() {
    if (!document.body.classList.contains('page-index')) return;
    var bar = document.createElement('div'); bar.className = 'home-satc'; bar.id = 'home-satc'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<div class="home-satc-info"><span class="home-satc-k">Midnight Black · Twin Set</span><span class="home-satc-p">' + (boxingOn() ? '<s>$138</s> $79' : '$89') + ' <small>delivered free</small></span></div>';
    bar.appendChild(qaButton('midnight-black-twin', 'home-satc-btn'));
    document.body.appendChild(bar);
    var hero = $('.hero'), on = false;
    function tick() { var y = window.scrollY, h = hero ? hero.offsetTop + hero.offsetHeight - 120 : 600, want = y > h && !document.body.classList.contains('ald-open'); if (want !== on) { on = want; bar.classList.toggle('is-on', on); bar.setAttribute('aria-hidden', on ? 'false' : 'true'); } }
    window.addEventListener('scroll', tick, { passive: true }); document.addEventListener('alpine:add', function () { setTimeout(tick, 50); }); tick();
  }

  /* ───────────── 4. FAQ search ───────────── */
  function injectFaqSearch() {
    var wrap = $('.faq-wrap'); if (!wrap) return;
    var box = document.createElement('div'); box.className = 'faq-search';
    box.innerHTML = '<label for="faq-q" class="faq-search-label">Search the answers</label><div class="faq-search-row"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><input type="search" id="faq-q" placeholder="Try “wash”, “fit” or “magnets”" autocomplete="off"></div><p class="faq-search-count" id="faq-count" aria-live="polite"></p>';
    wrap.insertBefore(box, wrap.firstChild);
    var items = $$('.faq-item', wrap), sections = $$('.faq-section', wrap), input = $('#faq-q', box), countEl = $('#faq-count', box);
    var none = document.createElement('p'); none.className = 'faq-none'; none.hidden = true; none.innerHTML = 'No answer matches that. <a href="contact.html">Ask us directly</a> and we reply within a business day.'; wrap.appendChild(none);
    function run() {
      var q = input.value.trim().toLowerCase(), shown = 0;
      items.forEach(function (it) { var t = it.textContent.toLowerCase(); var hit = !q || t.indexOf(q) !== -1; it.hidden = !hit; if (hit) shown++; if (hit && q && !it.classList.contains('open')) { it.classList.add('open'); var b = $('.faq-btn', it); if (b) b.setAttribute('aria-expanded', 'true'); } });
      sections.forEach(function (s) { s.hidden = $$('.faq-item', s).every(function (i) { return i.hidden; }); });
      none.hidden = shown > 0; countEl.textContent = q ? (shown ? shown + (shown === 1 ? ' answer' : ' answers') : '') : '';
    }
    input.addEventListener('input', run);
  }

  /* ───────────── 5. Delivery estimate on product pages ───────────── */
  function injectDelivery() {
    var steps = $$('.pi-step'); if (!steps.length) return;
    var delivered = steps.filter(function (s) { return /Delivered/i.test(($('.pi-step-k', s) || {}).textContent || ''); })[0]; if (!delivered) return;
    if (window.__preorderShip || $('.pre-ribbon-wrap')) return;      // pre-order keeps its ship date
    var now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Australia/Sydney' }));
    function addBiz(d, n) { var x = new Date(d); while (n > 0) { x.setDate(x.getDate() + 1); if (x.getDay() !== 0 && x.getDay() !== 6) n--; } return x; }
    var dispatch = new Date(now); var isBiz = now.getDay() !== 0 && now.getDay() !== 6;
    if (!(isBiz && now.getHours() < 14)) dispatch = addBiz(now, 1);
    var from = addBiz(dispatch, 3), to = addBiz(dispatch, 7);
    var wd = function (d) { return d.toLocaleDateString('en-AU', { weekday: 'short' }) + ' ' + d.getDate(); };
    var mo = function (d) { return d.toLocaleDateString('en-AU', { month: 'short' }); };
    var sub = $('.pi-step-s', delivered);
    if (sub) sub.textContent = wd(from) + (mo(from) !== mo(to) ? ' ' + mo(from) : '') + ' – ' + wd(to) + ' ' + mo(to);
  }

  /* ───────────── 6. Product gallery, Gymshark-style (29 Nov 2026) ─────────────
     Every photo is a full panel (alpine.css "Product gallery, Gymshark-style"). Desktop: a two-column grid and the
     buy column rides along. Phones and tablets: a swipe carousel with a slim progress bar. Pre-order and sold-out
     marks, which the page scripts put on the (now hidden) large photo, are copied onto the first panel. */
  (function () {
    var track = $('.ph-thumbs'), thumbs = $$('.ph-thumb'); if (!track || !thumbs.length) return;
    var wide = window.matchMedia('(min-width: 769px)');
    // marks
    var area = $('.ph-image-area'), first = thumbs[0];
    function marks() {
      if (!area) return;
      ['.pre-ribbon-wrap', '.pre-band', '.ph-soldout'].forEach(function (sel) {
        var src = $(sel, area); if (!src || $(sel, first)) return;
        var c = src.cloneNode(true); c.removeAttribute('style'); first.appendChild(c);
      });
    }
    marks(); if (area) new MutationObserver(marks).observe(area, { childList: true });
    // progress bar under the carousel
    if (thumbs.length > 1) {
      var prog = document.createElement('div'); prog.className = 'ph-prog'; prog.setAttribute('aria-hidden', 'true');
      prog.innerHTML = thumbs.map(function () { return '<i></i>'; }).join('');
      track.insertAdjacentElement('afterend', prog);
      var bars = $$('i', prog), raf = 0;
      var paint = function () {
        raf = 0;
        var w = thumbs[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
        var k = w ? Math.round(track.scrollLeft / w) : 0;
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) k = thumbs.length - 1;
        bars.forEach(function (bar, i) { bar.classList.toggle('on', i === k); });
      };
      track.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
      window.addEventListener('resize', paint); paint();
    }
    // desktop: the buy column pins by its top when it fits the window, by its foot when it is taller
    // whichever column is shorter (photos or buy column) rides along, so no blank space ever shows beside the other
    var info = $('.ph-info'), left = $('.ph-left');
    function pin(el, name) {
      var navTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 104;
      var h = el.offsetHeight, vh = window.innerHeight;
      el.style.setProperty('--' + name + '-top', Math.min(navTop, vh - h) + 'px');
      el.style.setProperty('--' + name + '-top-hidden', Math.min(64, vh - h) + 'px');
    }
    function ride() {
      if (!info || !left) return;
      if (!wide.matches) { ['--info-top', '--info-top-hidden', '--gal-top', '--gal-top-hidden'].forEach(function (v) { info.style.removeProperty(v); left.style.removeProperty(v); }); return; }
      pin(info, 'info'); pin(left, 'gal');
    }
    ride(); window.addEventListener('resize', ride);
    (wide.addEventListener ? wide.addEventListener('change', ride) : wide.addListener(ride));
    if (window.ResizeObserver) { if (info) new ResizeObserver(ride).observe(info); if (left) new ResizeObserver(ride).observe(left); }
  })();

  /* ───────────── 6b. Product gallery viewer: click any photo to see it large, then arrow, swipe or scroll to the next ───────────── */
  (function () {
    var thumbs = $$('.ph-thumb'), main = $('.ph-main-img'); if (!thumbs.length) return;
    var items = thumbs.map(function (t) { var img = $('img', t); var src = (img && img.getAttribute('src')) || ''; return { src: t.dataset.src || src.replace(/-320\.jpg$/, '-1200.jpg'), alt: (img && img.alt) || 'Altara seat cover' }; });
    var root = document.createElement('div'); root.className = 'pgl'; root.id = 'pgl'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Product photos'); root.hidden = true;
    root.innerHTML = '<button type="button" class="pgl-x" aria-label="Close">&times;</button>' +
      '<button type="button" class="pgl-arrow pgl-prev" aria-label="Previous photo"><svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg></button>' +
      '<figure class="pgl-fig"><img class="pgl-img" alt=""><figcaption class="pgl-cap"></figcaption></figure>' +
      '<button type="button" class="pgl-arrow pgl-next" aria-label="Next photo"><svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg></button>' +
      '<div class="pgl-dots" role="tablist">' + items.map(function (_, i) { return '<button type="button" class="pgl-dot" role="tab" aria-label="Photo ' + (i + 1) + '"></button>'; }).join('') + '</div>' +
      '<div class="pgl-n" aria-live="polite"></div>';
    document.body.appendChild(root);
    var img = $('.pgl-img', root), cap = $('.pgl-cap', root), n = $('.pgl-n', root), dots = $$('.pgl-dot', root), cur = 0, opener = null, lock = 0;
    function show(i, dir) {
      cur = (i + items.length) % items.length;
      img.classList.remove('is-in-left', 'is-in-right'); void img.offsetWidth;
      img.src = items[cur].src; img.alt = items[cur].alt; cap.textContent = items[cur].alt; n.textContent = (cur + 1) + ' / ' + items.length;
      if (dir) img.classList.add(dir > 0 ? 'is-in-right' : 'is-in-left');
      dots.forEach(function (d, k) { d.classList.toggle('is-on', k === cur); d.setAttribute('aria-selected', k === cur ? 'true' : 'false'); });
      [cur + 1, cur - 1].forEach(function (k) { var pre = new Image(); pre.src = items[(k + items.length) % items.length].src; });
    }
    function open(i, from) { opener = from || null; show(i, 0); root.hidden = false; requestAnimationFrame(function () { root.classList.add('open'); }); document.documentElement.style.overflow = 'hidden'; root.tabIndex = -1; root.focus({ preventScroll: true }); }
    function close() { root.classList.remove('open'); document.documentElement.style.overflow = ''; setTimeout(function () { root.hidden = true; }, 260); if (opener && opener.focus) opener.focus(); }
    function step(d) { var t = Date.now(); if (t - lock < 350) return; lock = t; show(cur + d, d); }
    window.openGallery = open;
    $('.pgl-x', root).addEventListener('click', close);
    $('.pgl-prev', root).addEventListener('click', function () { step(-1); });
    $('.pgl-next', root).addEventListener('click', function () { step(1); });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { show(k, k > cur ? 1 : -1); }); });
    root.addEventListener('click', function (e) { if (e.target === root || e.target.classList.contains('pgl-fig')) close(); });
    document.addEventListener('keydown', function (e) { if (root.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
    // scroll or trackpad swipe moves through the photos
    root.addEventListener('wheel', function (e) { e.preventDefault(); var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) > 18) step(d > 0 ? 1 : -1); }, { passive: false });
    var tx = null; root.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) { if (tx == null) return; var dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); }, { passive: true });
    // triggers: grid cells on desktop, the large photo on phones (thumbs there keep switching the large photo)
    var wide = window.matchMedia('(min-width: 1101px)');
    thumbs.forEach(function (t, i) { t.addEventListener('click', function () { open(i, t); }); t.setAttribute('aria-label', 'View photo ' + (i + 1) + ' of ' + items.length); });
    if (main) { main.style.cursor = 'zoom-in'; main.addEventListener('click', function () { var act = thumbs.findIndex(function (t) { return t.classList.contains('active'); }); open(act < 0 ? 0 : act, main); }); }
  })();

  /* ───────────── 6c. Phones: a deliberate left/right swipe on the large photo moves to the next one ─────────────
     A swipe counts only when the finger travels a real distance mostly sideways (not a scroll, not a tap), so a
     thumb brushing the photo while scrolling never flips it. Ends do not wrap: the thumbnail strip shows where you are. */
  (function () {
    var area = $('.ph-image-area'), main = $('.ph-main-img'), thumbs = $$('.ph-thumb');
    if (!area || !main || thumbs.length < 2) return;
    var MIN_X = 64, MAX_SLOPE = 0.6;
    var sx = 0, sy = 0, mx = 0, my = 0, live = false, scrolling = false;
    function active() { return Math.max(0, thumbs.findIndex(function (t) { return t.classList.contains('active'); })); }
    function srcOf(k) { var t = thumbs[k]; return t && t.dataset && t.dataset.src ? t.dataset.src.replace('-wide.webp', '-1200.webp') : ''; }
    function warm(k) { var s = srcOf(k); if (s) { var im = new Image(); im.src = s; } }
    function go(d) {
      var i = active(), k = i + d;
      if (k < 0 || k >= thumbs.length) return;
      thumbs[k].click();
      var cls = d > 0 ? 'is-in-right' : 'is-in-left';
      main.classList.remove('is-in-left', 'is-in-right');
      var armed = false;
      var arm = function () { if (armed) return; armed = true; void main.offsetWidth; main.classList.add(cls); };
      main.addEventListener('load', arm, { once: true });
      if (main.complete) arm();
      warm(k - 1); warm(k + 1);
    }
    // the slide moves the photo, so anything pinned to its edges (pre-order marks) re-measures once it settles
    main.addEventListener('animationend', function () { main.classList.remove('is-in-left', 'is-in-right'); window.dispatchEvent(new Event('resize')); });
    area.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { live = false; return; }
      live = true; scrolling = false; sx = mx = e.touches[0].clientX; sy = my = e.touches[0].clientY;
    }, { passive: true });
    area.addEventListener('touchmove', function (e) {
      if (!live || e.touches.length !== 1) { live = false; return; }
      mx = e.touches[0].clientX; my = e.touches[0].clientY;
      if (!scrolling && Math.abs(my - sy) > 24 && Math.abs(my - sy) > Math.abs(mx - sx)) scrolling = true;
    }, { passive: true });
    area.addEventListener('touchend', function (e) {
      if (!live) return; live = false;
      var t = e.changedTouches && e.changedTouches[0]; if (t) { mx = t.clientX; my = t.clientY; }
      var dx = mx - sx, dy = my - sy;
      if (scrolling || Math.abs(dx) < MIN_X || Math.abs(dy) > Math.abs(dx) * MAX_SLOPE) return;
      go(dx < 0 ? 1 : -1);
    }, { passive: true });
    area.addEventListener('touchcancel', function () { live = false; }, { passive: true });
    warm(active() + 1);
  })();

  /* ───────────── 6d. Phones: one tap on the other colourway opens it ─────────────
     iPhone Safari can spend a first tap on a link without opening it: a tap while the page still glides after a swipe
     only stops the glide. The colourway tiles sit a screen below the photo, so the tap that reaches them usually comes
     straight after a swipe, and shoppers had to tap twice. A clean tap on a tile (one finger, down and up on the same
     tile, under 10px of travel and 600ms) now opens its page here, and the browser's own click is cancelled so the page
     never opens twice. A drag that starts on a tile still scrolls, a long press still gets Safari's link preview, and
     mouse, keyboard and VoiceOver use the plain link as before. white-site/probe-colourway-tap.mjs checks all of it. */
  (function () {
    $$('a.pi-var[href]').forEach(function (a) {
      var x = 0, y = 0, t0 = 0, live = false;
      a.addEventListener('touchstart', function (e) {
        live = e.touches.length === 1;
        if (live) { x = e.touches[0].clientX; y = e.touches[0].clientY; t0 = Date.now(); }
      }, { passive: true });
      a.addEventListener('touchmove', function (e) {
        var p = e.touches[0];
        if (live && (!p || Math.abs(p.clientX - x) > 10 || Math.abs(p.clientY - y) > 10)) live = false;
      }, { passive: true });
      a.addEventListener('touchcancel', function () { live = false; }, { passive: true });
      a.addEventListener('touchend', function (e) {
        if (!live) return;
        live = false;
        var p = e.changedTouches && e.changedTouches[0];
        if (!p || e.touches.length || Date.now() - t0 > 600 || Math.abs(p.clientX - x) > 10 || Math.abs(p.clientY - y) > 10) return;
        var r = a.getBoundingClientRect();
        if (p.clientX < r.left || p.clientX > r.right || p.clientY < r.top || p.clientY > r.bottom) return;
        if (e.cancelable) e.preventDefault();
        a.click();
      });
    });
  })();

  /* ───────────── 7. Announcement bar leaves on scroll; the nav stays ───────────── */
  (function () {
    var on = false;
    function tick() { var y = window.scrollY; var want = on ? y > 12 : y > 72; if (want !== on) { on = want; document.body.classList.toggle('ab-hidden', on); } }
    window.addEventListener('scroll', tick, { passive: true }); tick();
  })();

  /* ───────────── 8. "Ships from Sydney, Australia" with the flag, next to every buy and checkout button ───────────── */
  // The flag is drawn once (official proportions, 2:1, viewBox scaled 1/84 from 10080 x 5040) and reused.
  function injectOrigin() {
    function star(cx, cy, r, n) {
      var p = [], ri = r * 4 / 9;
      for (var i = 0; i < n * 2; i++) {
        var a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? ri : r;
        p.push((cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2));
      }
      return '<polygon fill="#fff" points="' + p.join(' ') + '"/>';
    }
    if (!document.getElementById('alp-au-flag')) {
      var sprite = document.createElement('div');
      sprite.setAttribute('aria-hidden', 'true');
      sprite.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      sprite.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg"><defs>' +
        '<clipPath id="alp-uj-s"><rect width="60" height="30"/></clipPath>' +
        '<clipPath id="alp-uj-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>' +
        '<symbol id="alp-au-flag" viewBox="0 0 120 60">' +
          '<rect width="120" height="60" fill="#012169"/>' +
          '<g clip-path="url(#alp-uj-s)">' +
            '<path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/>' +
            '<path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#alp-uj-t)" stroke="#C8102E" stroke-width="4"/>' +
            '<path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/>' +
            '<path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/>' +
          '</g>' +
          star(30, 45, 9, 7) +                                  // Commonwealth Star
          star(90, 50, 4.29, 7) + star(75, 26.25, 4.29, 7) +    // Southern Cross: Alpha, Beta
          star(90, 10, 4.29, 7) + star(103.33, 22.25, 4.29, 7) + // Gamma, Delta
          star(96, 32.5, 2.5, 5) +                              // Epsilon
        '</symbol></defs></svg>';
      document.body.appendChild(sprite);
    }
    var html = '<span class="alp-flag" aria-hidden="true"><svg viewBox="0 0 120 60"><use href="#alp-au-flag"/></svg></span><span>Ships from Sydney, Australia</span>';
    function put(anchor, where, extra) {
      if (!anchor || anchor.parentNode.querySelector(':scope > .alp-origin')) return;
      var p = document.createElement('p');
      p.className = 'alp-origin' + (extra ? ' ' + extra : '');
      p.innerHTML = html;
      anchor.insertAdjacentElement(where, p);
    }
    put($('#add-to-cart-btn'), 'afterend', 'alp-origin-pdp');
    put($('#cd-checkout'), 'beforebegin');
    put($('#ald-checkout'), 'beforebegin');
    put($('#btn-checkout'), 'beforebegin');
  }

  /* ───────────── boot ───────────── */
  paintBadge();
  injectOrigin();
  injectQuickAdd(); injectStickyBar(); injectFaqSearch();
  // Boxing Day: the home page's own price lines say the sale price while it lasts (the static HTML keeps $89/$169).
  if (boxingOn()) {
    var ctaP = $('.cta-strip p'); if (ctaP && /\$89/.test(ctaP.textContent)) ctaP.textContent = 'Boxing Day sale: two covers $79, $59 less than two singles, delivered free. A 60-day fit guarantee on every Twin Set.';
    var rbSet = $('a.rb-set'); if (rbSet && /\$169/.test(rbSet.textContent)) rbSet.innerHTML = 'Or the whole car: Front &amp; Back Set, $159 <span>(Boxing Day price)</span>';
  }
  // product page pack cards: the saving and the free tracked shipping line carry the gold
  $$('.pack-opt-list li').forEach(function (li) { if (/^\s*Save \$|free Australia Post/i.test(li.textContent)) li.classList.add('is-save'); });
  // product-page drawer (live markup): its free-shipping row goes gold and names the carrier like the other carts
  var cdRows = $('#cd-rows');
  if (cdRows) {
    var markShip = function () {
      $$('.cd-row', cdRows).forEach(function (r) {
        var k = r.children[0], v = r.children[1];
        if (k && v && /^Shipping$/.test(k.textContent.trim()) && /^Free$/.test(v.textContent.trim())) { r.classList.add('save'); v.textContent = 'Free · Australia Post tracked'; }
      });
    };
    new MutationObserver(markShip).observe(cdRows, { childList: true }); markShip();
  }
  fetch('/api/stock-level').then(function (r) { return r.ok ? r.json() : {}; }).then(function (lv) { STOCK = lv || {}; try { sessionStorage.setItem('altara-stock', JSON.stringify(STOCK)); } catch (e) {} window.__alpineStockNotices(STOCK); document.dispatchEvent(new CustomEvent('alpine:stock')); relabelQa(); if (window.__alpinePaint) window.__alpinePaint(); setTimeout(injectDelivery, 400); }).catch(function () { setTimeout(injectDelivery, 400); });
  window.addEventListener('storage', function (e) { if (e.key === CART_KEY) { paintBadge(); if (window.__alpinePaint) window.__alpinePaint(); } });
})();
