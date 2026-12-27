// Batch 3: variants of the two proven winners (plinth photo + serif headline + $89 line),
// plus native "regular post" statics on the real in-car iPhone photo.
export const JOBS = [
  { name: 'plinth-cantwash', tpl: 'plinth', params: { eb: 'Back in stock · Midnight Black', h1: 'You can’t wash a car seat.', sub: 'This one goes in the machine.<br>Two covers, $89, delivered free.' } },
  { name: 'plinth-soldout', tpl: 'plinth', params: { eb: 'Sold out twice · back in stock', h1: 'Two covers. $89.', sub: 'delivered free · 60-day guarantee' } },
  { name: 'plinth-30sec', tpl: 'plinth', params: { eb: 'Gym · beach · dog · kids', h1: 'On in 30 seconds.<br>Off on wash day.', sub: 'Two covers. $89. Delivered free.' } },
  { name: 'cw-restock', tpl: 'photo', params: { img: '/Product%20Photos/opt/twin-set-contrast-white-1200.jpg', eb: 'Contrast White · in stock', h1: 'Two covers. $89.', sub: 'delivered free · 60-day guarantee' } },
  { name: 'natty-wash', tpl: 'natty', params: { img: '/social/assets/incar-black.jpg', c1: 'wait, you can just wash your car seat now??', c2: 'two covers $89 · goes in the washing machine' } },
  { name: 'natty-towel', tpl: 'natty', params: { img: '/social/assets/incar-black.jpg', dark: '1', c1: 'POV: you finally stopped throwing a gym towel over your seat', c2: 'magnetic fit · waterproof backing · $89 for two' } },
];

// Wave 2: hooks from the 8 Oct research (problem-first, education + price anchor, audience call-out,
// organic TikTok hook lines, beach-towel comparison, Notes listicle).
JOBS.push(
  { name: 'plinth-6pm', tpl: 'plinth', params: { eb: 'Gym · beach · dog hair', h1: 'Your gym session is still<br>on the seat at 6pm.', sub: 'This comes off and goes in the wash.<br>Two covers, $89, delivered free.' } },
  { name: 'plinth-anchor', tpl: 'plinth', params: { eb: 'Sweat is salt, oil and bacteria', h1: 'Seat cleaning starts at<br>$55 a seat. Every time.', sub: 'Two covers that go in the washing machine: $89, once.' } },
  { name: 'plinth-dog', tpl: 'plinth', params: { eb: 'Dog owners with a new car', h1: 'Hair, mud, wet dog.', sub: 'On in 30 seconds, off into the wash.<br>Two covers, $89, delivered free.' } },
  { name: 'natty-shower', tpl: 'natty', params: { img: '/social/assets/incar-black.jpg', dark: '1', c1: '“just shower at the gym” they said. not every gym has one.', c2: 'sweat stays on the cover, cover goes in the wash · $89 for two' } },
  { name: 'natty-makesense', tpl: 'natty', params: { img: '/social/assets/incar-black.jpg', c1: 'things in my car that just make sense: a seat cover that goes in the washing machine', c2: 'magnets + grip base · waterproof backing · two for $89' } },
  { name: 'natty-seatproblem', tpl: 'natty', params: { img: '/social/assets/incar-black.jpg', dark: '1', c1: 'the sweat mark on the seat isn’t a you problem. it’s a seat problem.', c2: 'fix the seat · two covers $89 · machine washable' } },
  { name: 'vs-towel', tpl: 'vs', params: { h1: 'A beach towel <em>vs</em> this.', rows: 'Slides off at the first corner|Magnets at the headrest, grip base under the seat||Soaks straight through|Waterproof backing||Covers the seat, sort of|Shaped to the seat, both fronts||Sand and hair end up in the car anyway|Comes off, goes in the washing machine||Free, and a ruined seat|Two covers, $89, delivered free', foot: 'Sold out twice. Back in stock.' } },
  { name: 'notes-list', tpl: 'notes', params: { date: '8 October 2026 at 7:12 am', h1: 'Things worth buying the week you pick up the car', items: 'Seat covers that go in the washing machine|Altara Twin Set, $89 for two. Sold out twice, back in stock.||A phone mount that doesn’t fall off||A tyre inflator for the boot||A proper boot organiser||Floor mats before the first wet week' } },
);

// Wave 3 (13 Oct): Midnight Black sold out. Contrast White takes over, on real Contrast White photos.
JOBS.push(
  { name: 'cw-cantwash', tpl: 'photo', params: { img: '/Product%20Photos/opt/img2-wide.webp', eb: 'Contrast White · in stock', h1: 'You can’t wash a car seat.', sub: 'This one goes in the machine.<br>Two covers, $89, delivered free.' } },
  { name: 'cw-blackout', tpl: 'photo', params: { img: '/Product%20Photos/opt/img1-wide.webp', eb: 'Midnight Black sold out · Contrast White in stock', h1: 'Two covers. $89.', sub: 'delivered free · 60-day guarantee' } },
  { name: 'cw-natty', tpl: 'natty', params: { img: '/Product%20Photos/opt/img2-wide.webp', c1: 'wait, you can just wash your car seat now??', c2: 'two covers $89 · goes in the washing machine' } },
  { name: 'cw-backseat', tpl: 'photo', params: { img: '/Product%20Photos/opt/img3-wide.webp', eb: 'Gym · beach · dog · kids', h1: 'On in 30 seconds.<br>Off on wash day.', sub: 'Two covers. $89. Delivered free.' } },
);

// Wave 4 (19 Oct sweep): white-only period. Own data says offer-forward beats problem-led, the
// plinth/studio + serif price line is the proven format, and "Contrast White" reads as a white
// cover to black buyers (72% of demand). So: say it is still black; push Full Car for AOV; a
// native Reels line for the stock-out story.
JOBS.push(
  { name: 'cw-stillblack', tpl: 'photo', params: { img: '/Product%20Photos/opt/img1-wide.jpg', eb: 'Midnight Black sold out · same cover, white piping', h1: 'Still black.<br>White piping.', sub: 'In stock. Two covers, $89, delivered free.' } },
  { name: 'cw-fullcar', tpl: 'photo', params: { img: '/Product%20Photos/opt/img3-wide.webp', eb: 'Four covers · fronts and the back row', h1: 'Full car. $159.', sub: 'That is $117 less than one at a time.<br>Delivered free · 60-day guarantee.' } },
  { name: 'cw-natty-soldout', tpl: 'natty', params: { img: '/Product%20Photos/opt/img2-wide.webp', c1: 'the black one sold out again so i got the white piping one. still black btw', c2: 'two covers $89 · goes in the washing machine' } },
);

// Wave 4b (19 Oct research): the two unclaimed angles in the AU market. Nobody sells on how the
// cover stays on (towels slide, canvas takes an hour), and nobody anchors against the $200-330
// fitted covers. Held PAUSED until the first three wave-4 ads have ~72h of data.
JOBS.push(
  { name: 'cw-magfit', tpl: 'photo', params: { img: '/Product%20Photos/opt/img1-wide.jpg', eb: 'No straps · no hooks · no sliding off', h1: 'Snaps on.<br>Stays put.', sub: 'Magnets behind the seat back, grip base under it.<br>Two covers, $89, delivered free.' } },
  { name: 'vs-anchor', tpl: 'vs', params: { h1: 'A beach towel vs this.', l: 'Beach towel · $0', r: 'Altara Twin Set · $89', rows: 'Slides off by the second roundabout|Magnets behind the seat back, grip base under it||Soaks straight through|Waterproof backing||Looks like a towel on a seat|Shaped to the seat, black with white piping||Or fitted canvas: $200 to $330 and an hour to put on|On in 30 seconds, off into the washing machine', foot: 'In stock · delivered free · 60-day fit guarantee' } },
);

// Wave 5 (19 Oct): Midnight Black pre-orders. The proven plinth format with the only honest
// eyebrow for a colour that is sold out but selling: the ship date. Upload only once the
// pre-order site build is live, or the ad would send people to a waitlist.
JOBS.push(
  { name: 'mb-preorder', tpl: 'plinth', params: { eb: 'Midnight Black · pre-order · ships end of November', h1: 'Two covers. $89.', sub: 'reserve yours now · delivered free · 60-day guarantee' } },
);

// Wave 6 (22 Oct): back to the format our own winners and the category's longest-running ads
// share: first line names the mess or the person, then a checklist. Avatar-first hooks.
JOBS.push(
  { name: 'pre-static5', tpl: 'plinth', params: { eb: 'Sold out twice · 400 landing end of November', h1: 'Pre-order. $89.', sub: 'Two covers · delivered free · 60-day guarantee' } },
  { name: 'pre-natty', tpl: 'natty', params: { img: '/Product%20Photos/opt/img2-wide.webp', dark: '1', c1: 'sold out of black twice. 400 land end of november, pre-orders open', c2: 'two covers $89 · ships end of november · goes in the washing machine' } },
  { name: 'cw-mess', tpl: 'photo', params: { img: '/Product%20Photos/opt/img2-wide.webp', eb: 'Sweat · sand · dog hair · coffee', h1: 'Cop it all week.<br>Wash it Sunday.', sub: 'Two covers, $89, delivered free. In stock.' } },
  { name: 'cw-dogowner', tpl: 'photo', params: { img: '/Product%20Photos/opt/img3-wide.webp', eb: 'Dog owners with a new car', h1: 'The dog rides.<br>The seat stays new.', sub: 'Off in 30 seconds, into the wash.<br>Two covers, $89, delivered free.' } },
  { name: 'cw-canvas', tpl: 'photo', params: { img: '/Product%20Photos/opt/img1-wide.jpg', eb: 'Canvas covers: $200 to $330, an hour to fit', h1: 'On in 30 seconds.<br>$89 for two.', sub: 'Magnets, waterproof backing, machine washable.' } },
  { name: 'cw-tradie', tpl: 'photo', params: { img: '/Product%20Photos/opt/img2-wide.webp', eb: 'Tradies · hi-vis · work pants', h1: 'The work day stays<br>on the cover.', sub: 'Comes off, goes in the wash.<br>Two covers, $89, delivered free.' } },
);

// Wave 7 (22 Oct): ads that land on the advertorial (cant-wash-a-car-seat.html) instead of the product page.
JOBS.push(
  { name: 'adv-list', tpl: 'notes', params: { date: '22 October 2026 at 6:40 am', h1: 'Things that end up on a car seat', items: 'Sweat after the gym|salt, oil, bacteria. $55 a seat to lift it||Sand|in the seams, scratches leather||Dog hair and wet dog|straight through a towel||Kids|juice, biscuits, the pouch||Coffee|milk in fabric, never comes out||The fix|a cover that goes in the washing machine. $89 for two' } },
  { name: 'adv-plinth', tpl: 'plinth', params: { eb: 'A two minute read', h1: 'You can’t wash<br>a car seat.', sub: 'Seven things that end up on it anyway,<br>and the $89 cover that goes in the machine.' } },
);

// Wave 8 (22 Oct): natty captions built on the organic hook structures that carry the most views for
// the PROBLEM searches (objection-first, confession, POV, identity call, curiosity gap, three-beat).
JOBS.push(
  { name: 'nat-objection', tpl: 'natty', params: { img: '/Product%20Photos/opt/img2-wide.webp', dark: '1', c1: 'i already know what you’re going to say. “just put a towel down”. the towel is on the floor by the second corner', c2: 'magnets · grip base · $89 for two · goes in the wash' } },
  { name: 'nat-pov-gym', tpl: 'natty', params: { img: '/Product%20Photos/opt/img2-wide.webp', c1: 'POV: you drove home from the gym and there’s a you-shaped mark on the seat', c2: 'cover comes off, goes in the machine · $89 for two' } },
  { name: 'nat-identity', tpl: 'natty', params: { img: '/Product%20Photos/opt/img2-wide.webp', dark: '1', c1: 'if you drive straight from the beach, the gym or the dog park, this is for you', c2: 'towelling top · waterproof backing · magnets · $89 for two' } },
  { name: 'nat-biggest', tpl: 'natty', params: { img: '/Product%20Photos/opt/img2-wide.webp', c1: 'the biggest problem with seat covers isn’t the look. it’s that they slide.', c2: 'sewn-in magnets + grip base · $89 for two' } },
  { name: 'nat-threebeat', tpl: 'natty', params: { img: '/Product%20Photos/opt/img3-wide.webp', dark: '1', c1: 'the walk was lovely. the paw prints on the back seat? less lovely.', c2: 'off in ten seconds, into the wash · $89 for two' } },
);

// Wave 9 (27 Oct): the two all-time winners (HF Restock 47 buys, Static Ad 5 31 buys) rebuilt for
// Contrast White with a TRUE scarcity line: 173 covers left = fewer than 90 Twin Sets of this run.
JOBS.push(
  { name: 'cw-lastsets', tpl: 'plinth', params: { eb: 'Contrast White · fewer than 90 sets left', h1: 'Two covers. $89.', sub: 'delivered free · 60-day guarantee' } },
  { name: 'cw-static5', tpl: 'plinth', params: { eb: 'The Twin Set · Contrast White · in stock', h1: 'Two covers. $89.', sub: 'delivered free · 60-day guarantee' } },
);

// Wave 10 (27 Oct): from the buyer-psychology dossier. Resale loss aversion for the 45-54 core,
// the towel objection answered with the mechanism, the no-gimmick voice, and "looks factory" for black.
JOBS.push(
  { name: 'cw-recon', tpl: 'plinth', params: { eb: 'Steam-cleaning a set of seats: $350 to $650', h1: 'Two covers. $89.', sub: 'The dealer calls it reconditioning.<br>You call it a stain.' } },
  { name: 'cw-towelmag', tpl: 'photo', params: { img: '/social/assets/detail-grip.jpg', eb: 'Sewn-in magnets · perforated grip base', h1: 'A towel slides off.<br>This doesn’t.', sub: 'Two covers. $89. Delivered free.' } },
  { name: 'cw-gimmick', tpl: 'plinth', params: { eb: 'Contrast White · in stock · ships today', h1: 'Not a gimmick.', sub: 'Microfibre, magnets, machine wash.<br>Two covers, $89, delivered free.' } },
  { name: 'pre-factory', tpl: 'plinth', params: { eb: 'Midnight Black · pre-order · ships end of November', h1: 'Looks factory.<br>Nobody asks.', sub: 'Black on black. Two covers, $89. Reserve now.' } },
);

// Wave 10b (27 Oct): fourth angle for the pre-order set, resale loss aversion on black.
JOBS.push(
  { name: 'pre-resale', tpl: 'plinth', params: { eb: 'Midnight Black · pre-order · ships end of November', h1: 'The dealer calls it<br>reconditioning.', sub: 'You call it a stain. Two covers, $89. Reserve now.' } },
);

// Wave 11 (31 Oct): summer-facing persona hook from the dossier, uploaded with enhancements on.
JOBS.push(
  { name: 'cw-gymwork', tpl: 'plinth', params: { eb: 'Gym at 6 · work at 7 · same seat', h1: 'Two covers. $89.', sub: 'Sweat stays on the cover. The cover goes in the wash.' } },
);

// Wave 12 (2 Nov): the white winner rewritten (Sharma: when a static wins, rewrite it) and a
// summer/surf hook in the buyers' own words from the OzBargain thread.
JOBS.push(
  { name: 'cw-tensec', tpl: 'plinth', params: { eb: 'Off in ten seconds · in the wash · back on', h1: 'Two covers. $89.', sub: 'delivered free · 60-day guarantee' } },
  { name: 'cw-boardies', tpl: 'photo', params: { img: '/Product%20Photos/opt/img2-wide.webp', eb: 'Summer is coming', h1: 'Wet boardies.<br>Black seat. Sorted.', sub: 'Waterproof backing, magnets, machine washable.<br>Two covers, $89, delivered free.' } },
);

// Wave 13 (2 Nov): formats lifted from the longest-running AU competitor ads (Ad Library, 19 Oct
// dossier), rewritten for Altara with our own true numbers. Structure borrowed, words ours.
//  Tuff Towel "What your seats have already copped ... ✅ Nothing"     -> comp-copped (xlist)
//  Tuff Towel "Our last shipment sold out in four days"               -> pre-13days
//  Dryva (running since Feb 2024) "Tired of getting your seats sweaty and smelly?" -> comp-question
//  Tuff Towel headline "Skip the $150 detail"                          -> comp-detail
//  Tuff Towel / Companion&Co "2,500+ / 23,000 Aussies" proof number   -> comp-proof
//  Companion&Co "Most covers sag, slide and soak through. Ours doesn't." -> comp-slide
JOBS.push(
  { name: 'comp-copped', tpl: 'xlist', params: { img: '/Product%20Photos/opt/img2-wide.webp', k1: 'Already on your seats', was: 'Last summer’s sand|Three gym sessions a week|The dog, after the beach|The coffee at the roundabout', k2: 'From here on', now: 'A cover that goes in the wash', foot: 'Two covers · $89 · delivered free' } },
  { name: 'pre-13days', tpl: 'plinth', params: { eb: 'Midnight Black · 400 landing end of November', h1: 'The last 300<br>went in 13 days.', sub: 'Pre-order yours: two covers, $89, delivered free.' } },
  { name: 'comp-question', tpl: 'plinth', params: { eb: 'Sweaty seat? Sandy seat? Dog seat?', h1: 'Two covers. $89.', sub: 'Off in ten seconds, into the wash · delivered free' } },
  { name: 'comp-detail', tpl: 'plinth', params: { eb: 'An interior detail: $120 to $250, every time', h1: 'Or two covers.<br>$89, once.', sub: 'They go in the washing machine · delivered free' } },
  { name: 'comp-proof', tpl: 'plinth', params: { eb: '250+ orders · every state and territory', h1: 'Two covers. $89.', sub: '5 stars from verified buyers · delivered free' } },
  { name: 'comp-slide', tpl: 'photo', params: { img: '/Product%20Photos/opt/img3-wide.webp', eb: 'Magnets · grip base · waterproof backing', h1: 'Most covers slide<br>and soak through.<br><em>Ours doesn’t.</em>', sub: 'Two covers, $89, delivered free.' } },
);

// Wave 14 (2 Nov): two static formats from the 2 Nov refresh (Seat Hoodie stacked lines + inset,
// Actv8 review card), plus Black Friday and gift ads held PAUSED for the second half of November.
JOBS.push(
  { name: 'comp-stack', tpl: 'stack', params: { img: '/Product%20Photos/opt/img2-wide.webp', inset: '/social/assets/detail-grip.jpg', lines: 'on in 30 seconds|off for the wash|magnets sewn in, grip base under it', cap: 'the side you never see', price: 'Two covers · $89' } },
  { name: 'comp-review', tpl: 'review', params: { img: '/Product%20Photos/opt/img2-wide.webp', foot: 'From a verified order', h: 'Beach seats? Sorted.', q: '“Front covers are excellent and the anti-slip base actually works. Took these to the beach and the sand shakes straight out.”', who: 'Marcus T' } },
  { name: 'bf-everyday', tpl: 'plinth', params: { eb: 'No Black Friday games', h1: 'Two covers. $89.', sub: 'The same price every day of the year · delivered free' } },
  { name: 'gift-dad', tpl: 'plinth', params: { eb: 'The gift he won’t buy himself', h1: 'Two covers. $89.', sub: 'Delivered free · 60-day fit guarantee' } },
);

// Wave 15 (3 Nov): BLACK PRE-ORDER push, competitor formats rebuilt with black-on-black photos.
//  Tuff Towel "We sold out again... Pre Order is Now Live!"        -> pre-soldagain
//  Tuff Towel "If you've been seeing ... you're not imagining it"   -> pre-everywhere
//  Tuff Towel "Still Using An Old Bath Towel?"                     -> pre-towel
//  Actv8 review card "Hot leather seats? Sorted."                   -> pre-review (Priya, real black review)
//  Seat Hoodie stacked lines + mechanism inset                      -> pre-stack
//  Tuff Towel "What your seats have already copped... Nothing"     -> pre-copped
const MBP = '/Product%20Photos/opt/twin-set-midnight-black-1200.jpg', MBS = '/Product%20Photos/opt/img7-wide.webp';
JOBS.push(
  { name: 'pre-soldagain', tpl: 'plinth', params: { eb: 'Midnight Black · we sold out again', h1: 'Pre-orders<br>are open.', sub: 'Two covers, $89 · ships end of November · delivered free' } },
  { name: 'pre-everywhere', tpl: 'photo', params: { img: MBP, eb: '250+ orders · black sold out twice', h1: 'Seen us in your<br>feed lately?', sub: 'Midnight Black pre-orders are open.<br>Two covers, $89, delivered free.' } },
  { name: 'pre-towel', tpl: 'photo', params: { img: MBS, eb: 'Midnight Black · pre-order', h1: 'Still using a towel<br>on the seat?', sub: 'Magnets sewn in, black on black.<br>Two covers, $89. Ships end of November.' } },
  { name: 'pre-review', tpl: 'review', params: { img: MBP, foot: 'Midnight Black · pre-order', h: 'Dog seats? Sorted.', q: '“I bought these after the dog ruined my seats. The microfibre is thicker than I expected and it doesn’t slide around when you get in and out.”', who: 'Priya' } },
  { name: 'pre-stack', tpl: 'stack', params: { img: MBS, inset: '/social/assets/detail-grip.jpg', lines: 'black on black|looks factory|ships end of November · reserve yours', cap: 'magnets + grip base', price: 'Pre-order · $89 for two' } },
  { name: 'pre-copped', tpl: 'xlist', params: { img: MBP, k1: 'Already on your seats', was: 'Last summer’s sand|Three gym sessions a week|The dog, after the beach|The coffee at the roundabout', k2: 'From here on', now: 'Black on black, in the wash', foot: 'Midnight Black · pre-order · $89 for two' } },
);

// Wave 16 (16 Nov): the ship date moved to the end of November, so every "mid November" above became
// "end of November" and the live pre-order ads were re-rendered and swapped on the same ad ids.
// What the numbers said that day: the plinth with a TRUE specific number as the headline is the winner
// ("The last 300 went in 13 days": 11 sales on $185 in 7 days, against 6 on $260 for "Two covers. $89."
// with a ship-date eyebrow, and 0 on $107 for "Pre-orders are open."). So the new black ad keeps the
// winner's eyebrow and photo and swaps in the other true number (114 of the 400 pre-sold). Women 45 to 64
// bought at about 60% of the men's cost per sale in the fortnight, five weeks before Christmas, hence
// one gift ad on the in-stock colour. Contrast White is down to 111 covers, so the proven
// "fewer than N sets left" line returns with the number that is true now.
JOBS.push(
  { name: 'pre-reserved', tpl: 'plinth', params: { eb: 'Midnight Black · 400 landing end of November', h1: 'Over 100 are<br>already reserved.', sub: 'Pre-order yours: two covers, $89, delivered free.' } },
  { name: 'gift-xmas', tpl: 'plinth', params: { eb: 'Christmas · the gift he won’t buy himself', h1: 'Two covers. $89.', sub: 'in stock · ships from Sydney · delivered free' } },
  { name: 'cw-last60', tpl: 'plinth', params: { eb: 'Contrast White · fewer than 60 sets left', h1: 'Two covers. $89.', sub: 'delivered free · 60-day guarantee' } },
);

// Wave 9 (25 Nov 2026): the 400-cover Midnight Black batch landed. The two black winners (plinth,
// "13 days") come back as in-stock versions of the same artwork, swapped onto the same ad ids.
JOBS.push(
  { name: 'mb-instock2', tpl: 'studio', params: { eb: 'Midnight Black · back in stock', h1: 'Two covers. $89.', sub: 'in stock now · delivered free · 60-day guarantee' } },
  { name: 'mb-instock', tpl: 'plinth', params: { eb: 'Midnight Black · back in stock', h1: 'Two covers. $89.', sub: 'in stock now · delivered free · 60-day guarantee' } },
  { name: 'mb-back-13days', tpl: 'plinth', params: { eb: 'Midnight Black · back in stock', h1: 'The last 300<br>went in 13 days.', sub: 'The next 400 just landed. Two covers, $89, delivered free.' } },
);

// Wave 10 (26 Nov 2026): Black Friday 27-30 Nov. Prices unchanged (owner): the offer is the everyday
// bundle ladder said plainly, with no fake "was" prices. Pause these on Tue 1 Dec.
JOBS.push(
  { name: 'bf-mb', tpl: 'studio', params: { eb: 'Black Friday · Midnight Black · in stock', h1: 'Two covers. $89.', sub: 'One is $69, so the pair saves you $49 · delivered free' } },
  { name: 'bf-cw', tpl: 'plinth', params: { eb: 'Black Friday · Contrast White · in stock', h1: 'Two covers. $89.', sub: 'One is $69, so the pair saves you $49 · delivered free' } },
);

// Wave 11 (26 Nov 2026): Black Friday TESTS, each in its own ad set (plans/2026-11-26-bf-tests.mjs).
// bf-fullcar = the proven studio layout with the other true number as the headline (4 covers, $159).
// bf-ugc-* = phone-style photos GENERATED with Higgsfield from our real product photos (kept in
// Ad Creatives/ugc-2026-11-26/), hooks adapted from the category's longest-running ads ("Still using an old
// bath towel?", "We all know someone like this"). No invented customers, quotes or demos. Pause on 1 Dec.
JOBS.push(
  { name: 'bf-fullcar', tpl: 'studio', params: { img: 'fullcar-black.jpg', fit: '1080,30;850,10;1080,300', eb: 'Black Friday · Midnight Black · in stock', h1: 'Four covers. $159.', sub: 'One is $69, so four saves you $117 · delivered free' } },
  { name: 'bf-ugc-towel', tpl: 'ugc', params: { img: '/Ad Creatives/ugc-2026-11-26/drive-b.jpg', cap: 'still throwing a beach towel<br>over the seat?', offer: 'Black Friday · 2 covers $89', sub: 'save $49 · delivered free · in stock' } },
  { name: 'bf-ugc-gym', tpl: 'ugc', params: { img: '/Ad Creatives/ugc-2026-11-26/gym-b.jpg', cap: 'the drive home from the gym, sorted', offer: 'Black Friday · 2 covers $89', sub: 'save $49 · delivered free · in stock', pos: '60% 50%' } },
);

// Wave 12 (26 Nov 2026): first test from the owner's standing order (premium, clean, keep testing; see QUEUE.md).
// Same words as the plinth winner on a premium in-car photo of both front seats, generated with Higgsfield from
// the real product photos (Ad Creatives/premium-2026-11-26/incar-b.jpg). Evergreen: no Black Friday wording.
JOBS.push(
  { name: 'mb-incar', tpl: 'photo', params: { img: '/Ad Creatives/premium-2026-11-26/incar-b.jpg', eb: 'Midnight Black · back in stock', h1: 'Two covers. $89.', sub: 'in stock now · delivered free · 60-day guarantee' } },
);

// Wave 12 (26 Nov 2026): Christmas, to go live on 1 Dec when the Black Friday tests come down (owner, 26 Nov:
// "entice people to buy for Christmas gifting season"). The earlier gift test (white plinth, women 25 to 65+,
// "the gift he won't buy himself") made no sale on $47 and was stopped on 23 Nov, so these change three things:
// Midnight Black (the colour in stock), the broad audience that buys, and a true date as the hook
// ("Order by 15 Dec": Australia Post's own Parcel Post cut-off is 21 Dec interstate, so six days to spare).
//   xmas-mb    the proven studio layout and winning words, with the order-by date
//   xmas-gift  a gift headline on the premium in-car photo that is not in any other ad (incar-a)
JOBS.push(
  { name: 'xmas-mb', tpl: 'studio', params: { eb: 'Christmas · Midnight Black · in stock', h1: 'Two covers. $89.', sub: 'Order by 15 Dec for Christmas · delivered free' } },
  { name: 'xmas-gift', tpl: 'photo', params: { img: '/Ad Creatives/premium-2026-11-26/incar-a.jpg', eb: 'Christmas · order by 15 Dec', h1: 'The gift they’ll<br>use every day.', sub: 'Two covers, $89 · delivered free' } },
  // 28 Nov 2026: the gym phone photo passed its Black Friday test (2 sales on $25). The same photo and caption
  // without the Black Friday words, so the ad can keep running from 1 Dec (plans/2026-12-01-christmas.mjs).
  { name: 'ugc-gym', tpl: 'ugc', params: { img: '/Ad Creatives/ugc-2026-11-26/gym-b.jpg', cap: 'the drive home from the gym, sorted', offer: '2 covers $89', sub: 'save $49 · delivered free · in stock', pos: '60% 50%' } },
  // 28 Nov 2026 (owner asked for story ads that build tension): a three-beat story told in the third person, so it
  // reads as a joke and not as a customer's words. Suspicion, then the turn, then the offer. The photo is the
  // golden retriever picture made for the Amazon panels (Higgsfield, from the real product photos).
  { name: 'story-dog', tpl: 'ugc', params: { img: '/Product Photos/amazon/aplus/src/dog.jpg', cap: 'she found a long blonde hair<br>on his passenger seat', offer: 'it was the dog’s.', sub: '2 covers $89 · goes in the wash · delivered free', pos: '94% 50%' } },
  // 29 Nov 2026: new formats from the owner's own photos (retouched), owner: "give me high conversion ads".
  // rear-launch  the Rear Seat Cover pre-order, premium photo layout on the realistic studio shot
  // rear-ugly    the same product as a rough phone photo with story stickers (4x4 rear bench, from the door)
  // ugly-notes   Notes-app screenshot, no product photo at all: the classic ugly ad
  // mb-super     premium photo layout on the owner's supercar photo, the plinth's winning words
  // 29 Nov 2026 night: owner "get rid of the ai slop images": the launch ad on the owner's real photo (light retouch only)
  { name: 'rear-real', tpl: 'photo', params: { img: '/Product Photos/opt/rp-rear-defender-bench-1200.jpg', eb: 'New · Rear Seat Cover', h1: 'Now the<br>back seat.', sub: 'Pre-order $99 · ships end of December' } },
  // 30 Nov 2026: Rear Seat Cover A$109 (owner), Front & Back Set A$169
  { name: 'rear-real-109', tpl: 'photo', params: { img: '/Product Photos/opt/rp-rear-defender-bench-1200.jpg', eb: 'New · Rear Seat Cover', h1: 'Now the<br>back seat.', sub: '$109 · pre-order, ships end of December' } },
  { name: 'rear-launch', tpl: 'photo', params: { img: '/Product Photos/opt/rear-studio-p-1200.jpg', eb: 'New · Rear Seat Cover', h1: 'Now the<br>back seat.', sub: 'Pre-order $99 · ships end of December' } },
  { name: 'rear-ugly', tpl: 'ugc', params: { img: '/Product Photos/opt/np-rear-defender-side-1200.jpg', cap: 'the dog is allowed in<br>the back seat now', offer: 'Rear Seat Cover $99', sub: 'pre-order · ships end of December', pos: '50% 60%' } },
  { name: 'ugly-notes', tpl: 'notes', params: { date: '29 November 2026 at 9:14 pm', h1: 'Things I wish I bought sooner', items: 'Proper car seat covers|not a beach towel that slides off||They go in the washing machine|sweat, sand, dog hair, all of it||Magnets at the headrest|on in under 30 seconds||Two of them were $89|delivered free' } },
  // 30 Nov 2026, test J: the category's longest-running hook (the mess list: Tuff Towel 206 days, Dryva 879 days,
  // Seat Hoodie, CapyCool) across the top, our proven price block below, on the owner's real supercar photo.
  // temerario-ad.jpg = the light-retouch photo with the maker's sticker and sill plate softened (tools note in the study).
  { name: 'mess-super', tpl: 'photo', params: { img: '/ad-src/batch3/temerario-ad.jpg', hk: 'Sweat. Sand. Wet dog.<br><em>Not your seats’ problem.</em>', pos: 'center 100%', sq: 'left', h1: 'Two covers. $89.', sub: 'In stock · delivered free · 60-day guarantee' } },
  // 30 Nov 2026: Front & Back Set, $169 (front pair ships now, Rear Seat Cover pre-order, end of December).
  //   set-whole  studio card, the price as the headline
  //   set-every  the same card with the benefit as the headline and the price in the line under it
  //   set-back   the Rear Seat Cover fitted in a 4x4 (the product page's own photo), the back seat's mess named across the top
  //              (the category's dog and back seat hook). The shopper panel ranked this first, 3 of 4; set-every last, 4 of 4: not launched.
  // set-hero is not an ad: its 4:5 render is the first photo on the product page for visitors from a set ad (?v=set).
  { name: 'set-hero', tpl: 'set', params: { l1: '2 front covers|ship now', l2: 'Rear seat cover|ships end of December', eb: 'The whole car', h1: 'Front & Back Set', sub: 'Two front covers and the Rear Seat Cover' } },
  { name: 'set-whole', tpl: 'set', params: { l1: '2 front covers|ship now', l2: 'Rear seat cover|ships end of December', eb: 'Front & Back Set · Midnight Black', h1: 'The whole car. $169.', sub: '$198 bought separately · delivered free', foot: '60-day fit guarantee · Afterpay available' } },
  { name: 'set-every', tpl: 'set', params: { l1: '2 front covers|ship now', l2: 'Rear seat cover|ships end of December', eb: 'New · Front & Back Set', h1: 'Every seat covered.', sub: 'Front pair + rear cover · $169 the set, delivered free', foot: '60-day fit guarantee · Afterpay available' } },
  { name: 'set-back', tpl: 'photo', params: { img: '/Product Photos/opt/rear-pro-4x4-1200.jpg', hk: 'The dog. The kids. The sand.<br><em>The back seat’s covered too.</em>', hkfs: '72', pos: 'center 30%', eb: 'New · Front & Back Set', h1: 'Front and back. $169.', sub: 'Front covers ship now · rear end of December' } },
  // 1 Dec 2026: Christmas challenger candidates, for the shopper panel (ad-src/research/2026-12-01-christmas-panel.md).
  // Tuff Towel moved to Christmas on 30 Nov with gift hooks ("Better than another pair of socks" x11, "the one
  // present he won't shove in a drawer" x11). Ours, reframed, price in the headline (the 30 Nov panel's rule):
  //   xmas-gift2   the gift line across the top of the premium in-car photo (incar-a, not in any live ad). PANEL WINNER
  //                (3 of 4 first); brightness 1.22 because all four said black on black was hard to see at feed size.
  //   xmas-folded  the socks line across the owner's real photo of the cover folded on a seat, cropped so
  //                both headrest badges and the starter flap are outside the frame (ad-src/batch3/folded-gift.jpg)
  { name: 'xmas-gift2', tpl: 'photo', params: { img: '/Ad Creatives/premium-2026-11-26/incar-a.jpg', bright: '1.22', hk: 'The gift they’ll use<br><em>every single drive.</em>', hkfs: '72', sq: 'left', h1: 'Two covers. $89.', sub: 'Order by 15 Dec for Christmas · delivered free' } },
  { name: 'xmas-folded', tpl: 'photo', params: { img: '/ad-src/batch3/folded-gift.jpg', hk: 'Not socks again.<br><em>A present that gets used.</em>', hkfs: '72', pos: 'center 100%', sq: 'left', h1: 'Two covers. $89.', sub: 'Order by 15 Dec for Christmas · delivered free' } },
  { name: 'mb-super', tpl: 'photo', params: { img: '/Product Photos/opt/np-front-mb-temerario-1200.jpg', eb: 'Midnight Black · in stock', h1: 'Two covers. $89.', sub: 'Delivered free · 60-day fit guarantee' } },
);

// 5 Dec 2026 (owner: "make sure to make variations of ad winners"). Each job changes ONE thing from a winner.
//   mb-last60     the plinth winner with the white winner's line, true for black today (112 covers = 56 Twin Sets)
//   plinth-mess   the plinth winner's photo with test J's passed hook across the top
//   incar-proof   D's premium in-car photo with a proof eyebrow in place of "back in stock" (which dates from 25 Nov)
//   incar-mess    D's photo with J's hook: the passed hook on the photo with the cheapest sales
JOBS.push(
  { name: 'mb-last60', tpl: 'plinth', params: { eb: 'Midnight Black · fewer than 60 sets left', h1: 'Two covers. $89.', sub: 'delivered free · 60-day guarantee' } },
  { name: 'plinth-mess', tpl: 'photo', params: { img: '/ad-src/batch3/plinth-clean.jpg', hk: 'Sweat. Sand. Wet dog.<br><em>Not your seats’ problem.</em>', pos: 'center 20%', sq: 'left', h1: 'Two covers. $89.', sub: 'In stock · delivered free · 60-day guarantee' } },
  { name: 'incar-proof', tpl: 'photo', params: { img: '/Ad Creatives/premium-2026-11-26/incar-b.jpg', eb: '300+ orders · 5 stars from verified buyers', h1: 'Two covers. $89.', sub: 'in stock now · delivered free · 60-day guarantee' } },
  // incar-mess after the 5 Dec panel (first for 4 of 4): band 1 lifts the hook clear of the headrest, bright 1.18 answers "very dark"
  { name: 'incar-mess', tpl: 'photo', params: { img: '/Ad Creatives/premium-2026-11-26/incar-b.jpg', band: '1', bright: '1.18', hk: 'Sweat. Sand. Wet dog.<br><em>Not your seats’ problem.</em>', hkfs: '72', h1: 'Two covers. $89.', sub: 'In stock · delivered free · 60-day guarantee' } },
);

// 5 Dec 2026, midday (owner: "it isnt black friday anymore.. christmas sale perhaps? ... the back in stock [ad], make
// variations of that because it is already a winning ad"). The plinth winner, same photo, same headline, with Christmas
// in the line above and the true order-by date in the line below. No "sale": the price has not changed.
JOBS.push(
  // the winner's own line ("Midnight Black · back in stock") is kept whole, with Christmas in front of it
  // 5 Dec, 1.30pm, owner: "say christmas sale because the price will go higher". "back in stock" (the winner's words) stays.
  { name: 'plinth-xmas', tpl: 'plinth', params: { eb: 'Christmas sale · back in stock', h1: 'Two covers. $89.', sub: 'order by 15 Dec · delivered free · 60-day guarantee' } },
);


// 13 Dec 2026, owner: "make new ones for pre order ... im getting no orders with ad spent". Black flipped to
// pre-order on 11 Dec (ships mid-January). The two proven black ads keep their pictures and hooks; only the
// stock words change, so nobody clicks "in stock" and lands on a pre-order page.
JOBS.push(
  { name: 'plinth-pre-jan', tpl: 'plinth', params: { eb: 'Midnight Black · pre-order · ships mid-January', h1: 'Two covers. $89.', sub: 'reserve yours now · delivered free · 60-day guarantee' } },
  { name: 'mess-super-pre', tpl: 'photo', params: { img: '/ad-src/batch3/temerario-ad.jpg', hk: 'Sweat. Sand. Wet dog.<br><em>Not your seats’ problem.</em>', pos: 'center 100%', sq: 'left', h1: 'Two covers. $89.', sub: 'Pre-order · ships mid-January · delivered free' } },
);

// 14 Dec 2026: owner "run pre-order ads, highest converting, be meticulous". The plinth photo showed a Contrast White
// cover (white is sold out, no restock): plinth-black.jpg is the same photo with that cover's piping retouched to tonal
// black, so the ad shows only what can be bought. Text on the image unchanged (it is the proven winner's).
JOBS.push(
  { name: 'plinth-pre-black', tpl: 'plinth', params: { img: 'plinth-black.jpg', eb: 'Midnight Black · pre-order · ships mid-January', h1: 'Two covers. $89.', sub: 'reserve yours now · delivered free · 60-day guarantee' } },
  { name: 'mess-super-pre2', tpl: 'photo', params: { img: '/ad-src/batch3/temerario-ad.jpg', hk: 'Sweat. Sand. Wet dog.<br><em>Not your seats’ problem.</em>', pos: 'center 100%', sq: 'left', h1: 'Two covers. $89.', sub: 'Pre-order · ships mid-January · delivered free' } },
);

JOBS.push(
  // Boxing Day sale (owner 26 Dec 2026): Twin Set $79 (was $89), Full Car $149, to midnight Sun 4 Jan. Pre-order, black only.
  { name: 'bd-plinth', tpl: 'plinth', params: { img: 'plinth-black.jpg', eb: 'Boxing Day sale · Midnight Black', h1: 'Two covers. <span style="text-decoration:line-through;opacity:.55;font-size:.72em">$89</span> $79.', sub: 'Ships mid-January · refundable until then' } },
  { name: 'bd-mess', tpl: 'photo', params: { img: '/ad-src/batch3/temerario-ad.jpg', hk: 'Sweat. Sand. Wet dog.<br><em>Not your seats’ problem.</em>', pos: 'center 100%', sq: 'left', h1: 'Two covers. <span style="text-decoration:line-through;opacity:.55;font-size:.72em">$89</span> $79.', sub: 'Waterproof underneath · ships mid-January' } },
  { name: 'bd-beach', tpl: 'photo', params: { img: '/ad-src/batch3/bd-beachhouse.jpg', hk: 'Summer is hard<br><em>on car seats.</em>', pos: 'center 30%', h1: 'Two covers. <span style="text-decoration:line-through;opacity:.55;font-size:.72em">$89</span> $79.', sub: 'Boxing Day sale · ships mid-January · delivered free' } },
  { name: 'bd-beach-69', tpl: 'photo', params: { img: '/ad-src/batch3/bd-beachhouse.jpg', hk: 'One cover is $69.<br><em>The second is $10.</em>', pos: 'center 30%', h1: 'Boxing Day sale', sub: 'Ships mid-January · refundable until then' } },
);

// 27 Dec 2026, owner: "make white available for pre-order as well. I've ordered 100 pieces ... maximize pre-orders".
// Contrast White pre-order ships early February (owner 17 Dec: end of January to early February; the later date is said).
JOBS.push(
  { name: 'bd-both', tpl: 'plinth', params: { eb: 'Boxing Day sale · both colours', h1: 'Two covers. <span style="text-decoration:line-through;opacity:.55;font-size:.72em">$89</span> $79.', sub: 'Pre-order either colour · refundable until it ships' } },
  { name: 'bd-white', tpl: 'photo', params: { img: '/Product%20Photos/opt/twin-set-contrast-white-1200.jpg', hk: 'Contrast White<br><em>is on pre-order.</em>', h1: 'Two covers. <span style="text-decoration:line-through;opacity:.55;font-size:.72em">$89</span> $79.', sub: 'Boxing Day sale · ships early February' } },
);

// 28 Dec 2026, owner: "The strike-through price should be $139 or whatever, how much it costs, not strike-through
// $89 and just deduct $10. Make it seem like an actual good deal ... study consumer behaviors and redo all the ads."
// The struck figure is the TRUE price of the same covers bought singly on the site today ($69 each: $138 for two,
// $276 for four), the same figure the product pages strike (commit 9305523) and the same anchor Dryva uses
// ($138 struck, $109). Never a made-up number: nothing has ever been $149. The basis ("two singles") is said in
// the artwork, and the text names the everyday $89 Twin Set. Study: ad-src/research/2026-12-28-price-anchor.md
const S138 = '<span style="text-decoration:line-through;text-decoration-thickness:3px;opacity:.72;font-size:.78em">$138</span>';
const S138P = S138.replace('opacity:.72', 'opacity:.9');   // on dark photos the struck price was too faint (panel)
const S276 = '<span style="text-decoration:line-through;text-decoration-thickness:3px;opacity:.72;font-size:.78em">$276</span>';
// Panel 28 Dec (six simulated shoppers): "two singles" was not understood by two of six; "One cover alone is $69"
// was, and it carries the "second one is $10" logic. End date in the eyebrow lifted two shoppers. The four-cover ad
// scored last (3.5 of 10: "don't need four", "$276, nobody pays that") and is NOT launched.
const END = 'Boxing Day sale · ends Sunday 4 Jan';
JOBS.push(
  { name: 'bd138-plinth', tpl: 'plinth', params: { img: 'plinth-black.jpg', eb: END, h1: `Two covers. ${S138} $79.`, sub: 'One cover alone is $69 · ships mid-January' } },
  { name: 'bd138-second', tpl: 'plinth', params: { img: 'plinth-black.jpg', eb: END, h1: 'One cover $69.<br>Two covers $79.', sub: 'The second cover is $10 · ships mid-January' } },
  { name: 'bd138-four', tpl: 'studio', params: { img: 'fullcar-black.jpg', fit: '1080,30;850,10;1080,300', eb: 'Boxing Day sale · the whole car', h1: `Four covers. ${S276} $149.`, sub: '$127 less than four singles · ships mid-January' } },  // not launched (panel)
  { name: 'bd138-mess', tpl: 'photo', params: { img: '/ad-src/batch3/temerario-ad.jpg', hk: 'Sweat. Sand. Wet dog.<br><em>Not your seats’ problem.</em>', pos: 'center 100%', sq: 'left', eb: END, h1: `Two covers. ${S138P} $79.`, sub: 'One cover alone is $69 · ships mid-January' } },
  { name: 'bd138-white', tpl: 'photo', params: { img: '/Product%20Photos/opt/twin-set-contrast-white-1200.jpg', hk: 'Black towelling.<br><em>White piping.</em>', eb: END, h1: `Two covers. ${S138P} $79.`, sub: 'One cover alone is $69 · ships early February' } },
  { name: 'bd138-both', tpl: 'plinth', params: { eb: 'Boxing Day sale · both colours · ends 4 Jan', h1: `Two covers. ${S138} $79.`, sub: 'One cover alone is $69 · ships from mid-January' } },
);
