# Altara creative test queue

Owner's standing order (26 Nov 2026): never touch or crowd an ad that performs; keep testing; sweep competitors
daily; premium, clean creative; maximise revenue.

## How the loop runs (every morning) — changed 30 Nov 2026

Owner, 30 Nov: "I don't want you to create so many ad tests with basically a small budget, because then the
ads are going to become pointless ... create well-documented and studied winning ads from multiple competitors
... reusing and reframing these hooks that are already established." Study and run order:
`ad-src/research/2026-11-30-winning-hooks.md`.

1. `node tools/ads/adlib.mjs` : competitor sweep, diff against yesterday. Only a hook that two or more
   advertisers have run for 60+ days, or copied 5+ times, goes in "Ideas". Look at the picture too
   (`node tools/ads/adlib-shots.mjs <dir> <ad id>`).
2. **One funded challenger at a time: $20 a day, alone in its own ad set.** A second challenger slot opens
   only when another $20 is free inside the cap (white sells out about 10 Dec). No $10 test ad sets.
   - KILL at $45 with no sale, at $30 with no sale and no add-to-cart, or at ROAS under 1.5 after $15+.
   - PASS at 2+ sales and ROAS 2.5+: it keeps its own ad set.
3. The morning the slot frees, launch the next from "Ready" (artwork rendered, every size viewed).
4. Write the verdict in the log at the bottom, and in the memory file project-altara-ad-feedback-loop.

Rules: winners are never edited or given neighbours. New money goes to proven ads. Words on a winner are never
edited. Copy says 300+ orders. No was/now prices, no invented customers, quotes, reviews or demos. No sale
deadline that is not real. Generated photos must come from the real product photos and be checked for fidelity.

## Running (9 Dec 2026) — total $130 (stepped back from $150: 3 days at $20.09 an order), nothing says "Black Friday"

| Slot | Ad set | Ad | Budget | Status |
|---|---|---|---|---|
| Winner | 120253076635960730 | plinth "Midnight Black · back in stock" 120253411570550730, alone | $70 | never edited |
| Winner | 120253076654200730 | white: "fewer than 60 sets" and short | $20 | back ON 7 Dec (paused one day, 6 Dec, and white sold nothing that day); 8 sets left on 8 Dec; pause only when white reads "out" |
| Proven | 120253975192080730 | D premium in-car photo (7 days: 7 sales on $68, ROAS 10.2; last 3 days 3 sales on $28) | **$20** from 4 Dec | passed 29 Nov; took C's $10 on 4 Dec; watch ended 8 Dec (7 Dec: 3 sales on $22), stays $20 |
| Proven | 120254032936070730 | **J mess list hook on the real supercar photo**, ad 120254032940120730, job `mess-super` | $20 | **PASSED 3 Dec**: $57, 44 visits, 5 add-to-carts, 2 sales ($178), ROAS 3.1; keeps its own ad set |
| Challenger | none | slot empty from 9 Dec: the step back, and black has about 3 days of stock | $0 | next when there is stock: `mb-last60` |

Paused 9 Dec (kill line): Test L `plinth-xmas`, ad set 120254159133300730 ($47 in 3 days, 35 visits, 5 add-to-carts, no sale).
Paused 7 Dec (kill rule): Front & Back Set ad set 120254025328290730 (SET 2: 7 days $114, 1 sale, ROAS 1.48); the set sells from the product page.
Paused 4 Dec: C gym ad set 120253969454390730 ($30 over 3 days since its 1 Dec artwork swap, 1 add-to-cart, no sale; it passed on 28 Nov with 3 sales on $75).
Paused 1 Dec (Black Friday over): ad set A 120253969416770730 (A2 studio: 2 sales on $43) and the Black Friday
white ad 120253968615170730 ($3, never delivered).
Paused 30 Nov, unread, to fund J: G story `story-dog` ($17, 5 visits, no add-to-cart) and I `ugly-notes` ($12, 1 sale).

## Ready (rendered or one step from it)

Owner, 5 Dec 2026: "make sure to make variations of ad winners". The challenger slot is filled from one-change
variations of our own winners first. Study and panel: `ad-src/research/2026-12-05-winner-variations.md`.

00. (LIVE since 6 Dec, see Running) **Test L: `plinth-xmas`** (owner, 5 Dec midday: "just use what is already
   winning ... the back in stock [ad], make variations of that"; "christmas sale perhaps?"). The plinth winner's
   photo, headline and line kept whole, with "Christmas" in front ("Christmas · Midnight Black · back in stock") and
   "order by 15 Dec · delivered free · 60-day guarantee" below. No "sale": the price has not changed. All three
   sizes viewed. `plans/ready-var-plinth-xmas.mjs`: **apply at the 6 Dec morning pass** (first step pauses the white
   ad set, 12 sets left, and takes its $20). Pause the ad on 16 Dec or when black reads "out".
01. **`mb-last60`**: the plinth winner with the white winner's line, "Midnight Black · fewer than 60 sets left"
   (true from 5 Dec; 17 real sales for that line on white). Next after Test L's verdict.
02. **`plinth-mess`**: the plinth winner's photo with J's hook. Rendered, text written, no plan yet.
03. **`incar-mess`**: D's photo with J's hook, first for 4 of 4 on the 5 Dec panel; `plans/ready-var-incar-mess.mjs`
   (rename its test letter before use). Behind the plinth variations on the owner's word: real winners before panels.

0a. **Christmas test K, THE NEXT FUNDED CHALLENGER (chosen by the 1 Dec shopper panel, 3 of 4 first)**: job
   `xmas-gift2`: the covers fitted in a car (premium in-car photo `incar-a`, brightness 1.22), top line "The gift
   they'll use every single drive.", "Two covers. $89." / "Order by 15 Dec for Christmas · delivered free".
   `plans/ready-xmas-gift2.mjs`, $20, launched the morning $20 is free inside the cap (J's verdict, a kill, or
   the owner lifting the ceiling), not after about 9 Dec, paused 16 Dec. All three sizes viewed 1 Dec. Study:
   `ad-src/research/2026-12-01-christmas-panel.md`.

0b. **Christmas test E: FALLBACK ONLY since 1 Dec** (the panel ranked the studio card second or last: "a
   catalogue page") (hook: gift and order-early, on our winning studio layout;
   job `xmas-mb`, "Two covers. $89." / "Order by 15 Dec for Christmas"). `plans/ready-xmas-mb.mjs`, $20, launched
   the morning $20 is free (J's verdict or a kill), not after about 9 Dec, paused 16 Dec. It also carries on
   A2's layout (black studio, "Two covers. $89."), which sold twice on Cyber Monday. The 1 Dec plan
   (`plans/2026-12-01-christmas.mjs`, applied 1 Dec) did not launch it: it paused A and the Black Friday white
   ad, swapped C to `ugc-gym`, and moved A's $10 to the Front & Back Set ad set ($20).

0c. **Christmas gift headline, test F** (`xmas-gift`, premium in-car photo incar-a, "The gift they'll use every
   day."): split into `plans/ready-xmas-gift.mjs`. Next free slot after G and E; not worth launching after
   about 9 Dec; pauses on 16 Dec.

1. **Beach POV** (`Ad Creatives/ugc-2026-11-26/beach-a.jpg`): wet boardies, sandy legs. For December heat. Needs
   the ugc.html stickers and evergreen copy.
2. **13 days, landed** (job `mb-back-13days`): "The last 300 went in 13 days. The next 400 just landed." Paused on
   26 Nov to protect the plinth after $17 and no sale; it deserves a clean run in its own slot.

## Ideas (from sweeps and our own data)

- **"Summer is hard on your seats"** (2 Dec sweep: Tuff Towel took this video from 6 to 21 copies in a day, its
  biggest overnight scale-up; body: sunscreen, salt water, sandy feet, "six weeks of school holidays"). A
  school-holidays hook for the slot after Christmas (from about 16 Dec, when the "15 Dec" ads stop), on a real
  photo or the Beach POV picture in "Ready". One advertiser so far: watch for a second before building it.

- **"Before you buy a seat cover" checklist** (29 Nov sweep: Sharkskin started "Don't buy car accessories without seeing this!" on 28 Nov). Ours, in the brand layout: three checks a buyer can make on any cover (does it go in the washing machine, does it stay put, is the backing waterproof), then the offer. No competitor named.
- **Per-seat price as the headline**: "Under $40 a seat." (Seat Hoodie runs "just $45 a seat"; ours is the Full Car.)
- **Bundle price box**, brand serif, no was/now: "Two singles $138 · Twin Set $89 · you keep $49".
- **Premium studio flat-lay or folded stack** with the embroidery in close-up: the gift picture for December.
- **Grip base and magnets macro** (real photo `social/assets/detail-grip.jpg`): the mechanism nobody else shows;
  it converted warm traffic at 4.92 in October.
- **Women 45 to 64** bought at $21 a sale against $59 for men 45 to 64 (two weeks to 16 Nov): a test ad set
  aimed at them with the plinth words, to see whether the gap is the audience or the ad.
- **9:16 with the headline in the top third**, for Reels and Stories (they out-convert feed; our text sits under
  the Reels caption).
- **Real video** (needs the owner's phone): pull the old towel off the seat, fit the cover, show the magnets,
  into the wash. The competitor's most scaled format. Real footage only.
- **Review card**: a real, verified buyer's words over the premium in-car photo (8 verified reviews exist).

## Log (newest first)

- 9 Dec (daily pass, 8.30am): Tue 8 Dec 6 real orders, $604 on $154 = $25.60 an order; 3 days 6 to 8 Dec
  $462 / 23 = $20.09, over $20: **total stepped back to $130**. **Test L PAUSED** ($47, no sale, kill line $45) and not
  replaced. The weak days are a checkout problem, not an ad problem: visits and add-to-carts normal, but only half the
  shoppers who reached Stripe paid (iPhone, inside the Facebook and Instagram apps); every checkout test passes; cause
  not found; owner asked to test on an iPhone. Black 25 sets, white 7. Sweep: Companion&Co 50% off sale from 7 Dec.
- 8 Dec (daily pass, 8.00am): Mon 7 Dec 7 real orders, $623 on $151 = $21.60 an order (one day); 3 days 5 to 7 Dec
  $452 / 28 = $16.10. No budget step, **no ad changes**. D's watch ended (3 sales on $22): stays $20. Plinth $66 with
  no credited sale for the first time: frequency 1.22 a day, CPM $31, six real black orders that day, so no fatigue
  and no action. Test L $26 in all, 3 add-to-carts, no sale: verdict at $45. Black 31 sets (gone about 11 Dec), white
  8 sets. Found: the $145 stop ends the day's ads between 3pm and 9pm most days (5pm on 7 Dec). Sweep OK, no new hook.
- 7 Dec (daily pass, 7.45am): Sun 6 Dec 10 real orders, $950 on $157 = $15.70 an order; 3 days 4 to 6 Dec
  $450 / 30 = $15.00. No budget step. **Set ads PAUSED** (7 days $114, one sale). **White ads back ON**: no white
  order on the one day they were off. Test L day one: $13, 3 add-to-carts, no sale. D on watch at $20 ($54, 1 sale
  in 3 days). Black 36 sets: under the 40-set warning, gone about 10 to 11 Dec. Sweep: Tuff Towel went to three
  Christmas gift videos at 19 to 21 copies each on 4 Dec.

- 6 Dec (daily pass, 8.10am): **Sat 5 Dec: 11 real orders, $1,369 on $144 = $13.00 an order: record revenue.**
  3 days 3 to 5 Dec $447 / 30 = $14.90. No budget step. **Test L launched** (plinth winner + "Christmas sale ·
  back in stock"), funded by pausing the white ads at 9 sets. Four Front & Back Sets sold on 5 Dec, none credited
  to the set ads (two to J): the set ad set has $38 since its last add-to-cart and is paused at the 7 Dec pass if
  that passes $45; its $20 then goes to `mb-last60`. Competitor sweep blocked today.

- 5 Dec, midday (owner: store off Black Friday, "christmas sale perhaps?"; variations of the back in stock winner):
  the store had carried no Black Friday words since 1 Dec; a Christmas panel went live on the collection and both
  front cover pages (commit 3ad7de7, to 15 Dec). `plinth-xmas` built as Test L and put first in "Ready"; the panel's
  pick `incar-mess` moved behind the plinth variations. Not launched today: budget changes belong to the morning pass.

- 5 Dec, 10am to 11am (owner: "make sure to make variations of ad winners"): four one-change variations built and
  rendered (`mb-last60`, `plinth-mess`, `incar-proof`, `incar-mess`), shown to the four-shopper panel: D's photo
  with J's hook first for 4 of 4. Plan ready as Test L; nothing launched (no $20 free inside the cap, and the
  morning pass had run). Meta key renewed the same morning: data access to 4 Mar 2027.

- 5 Dec (daily pass, 7.45am): Fri 4 Dec 9 real orders, $1,040 on $149 = $16.60 an order; 3 days 2 to 4 Dec
  $459 / 30 = $15.30. No change, no budget step. D's first day at $20: $18, no sale (one day, no verdict).
  J $17, 1 sale. Set ad set $20, nothing credited, but a fifth set order came in (Jessie OHalloran, white, $169).
  White 12 sets left: its ads pause at about 5 sets.

- 4 Dec (daily pass, 7.45am): Thu 3 Dec 10 real orders, $970 on $154 = $15.40 an order; 3 days 1 to 3 Dec
  $467 / 30 = $15.60. No budget step (cap and black stock: 64 sets, about 12 Dec). **C gym PAUSED** ($30 since
  its 1 Dec swap, no sale), its $10 to **D, now $20** (7 days 7 sales on $68). J 3 Dec $23, 1 sale. Set ad set
  3 Dec $20 (SET 2 $19, 1 Meta-credited sale; SET 1 still almost no delivery); no new set order on 3 Dec.
  White short ad 1 sale on 3 Dec: white keeps its $20 (15 sets, about 11 to 12 Dec).

- 3 Dec (daily pass, 7.45am): **Wed 2 Dec was the record day: 11 real orders, $1,119** on $155 = $14.10 an order
  (old records 9 orders and $1,031). 3 days 30 Nov to 2 Dec: $467 / 27 = $17.30. No budget step: the rule
  would allow +20% on black, but it would pass the $150 cap and black is down to 70 sets (28 covers went in the
  last 24 hours: gone between about 8 and 12 Dec); the owner has been told a reorder is what unlocks it.
  **J PASSED**: $57, 44 visits, 5 add-to-carts, 2 sales ($178), ROAS 3.1. Rule: the mess list hook, proven at
  competitors, also sells for us when it sits on the owner's real car photo with our price block. It costs
  more a sale (about $28) than the plinth ($20) or D ($12), so it keeps $20 and gets no more.
  **Set ads: first credited sale** (SET 2, 3 Dec 1.33am, $169) at $51 spent, 7 add-to-carts. Four Front & Back
  Set orders so far ($765). SET 1 still gets no delivery.
  **White ad set**: a $159 sale on 2 Dec through the short ad, the day after the towel ad was paused.
  **C (gym photo) on watch**: $23 and no sale since its artwork was swapped on 1 Dec; pause at $30 (4 Dec).
  No ad change today. The challenger slot is empty and stays empty: no $20 is free inside the cap.
  The offers pushed on 2 Dec 7.35pm: two orders have gone through the new order step since, both saved, no new
  server error. Claims scan 0 hits.
  Competitor sweep blocked today: the Ad Library run passed its 9-minute limit twice and saved nothing (it took 46 seconds on 2 Dec); look at the tool if it fails again on 4 Dec.

- 2 Dec (daily pass, 7.45am): **Tue 1 Dec was the best revenue day on record: 9 real orders, $1,031** on $157
  = $17.40 an order (9 orders equals the record of 13, 27 and 29 Nov; the old best revenue was $871). 3 days
  29 Nov to 1 Dec: $462 / 25 = $18.50. No budget step (first allowed 3 Dec, and it would pass the $150 cap).
  **One change** (`plans/2026-12-02-white-focus.mjs`): the towel ad inside the white ad set PAUSED. Meta had
  moved the white money onto it on 30 Nov ($29 in three days, 22 visits, 1 add-to-cart, no sale) and left the
  proven "fewer than 60 sets" ad $12; the white ad set has had no sale credited since 29 Nov. Rule: a
  winner's ad set is checked each morning for which ad gets the money, not only the ad set's total.
  **J**: $38, 29 visits, 2 add-to-carts, 1 sale ($89 on 1 Dec, ROAS 2.3): no verdict (a second sale passes
  it; still one sale past about $59 pauses it, the 4 Dec pass).
  **Set ad set**: $33, 29 visits, 5 add-to-carts, 2 checkouts started, no sale credited to it. But three
  Front & Back Set orders have arrived (30 Nov $258, 1 Dec 11.38am $169, 1 Dec 4.18pm $169 = $596), credited
  by Meta to the gym ad and the plinth: shoppers who arrive for the $89 pair are choosing the set on the page.
  SET 1 (back seat photo) still gets no delivery, so the 2x add-to-cart comparison cannot be made.
  The $145 stop switched the ads off about 7pm again ($157 on the day). On today's stock (black 84 sets, gone
  about 11 to 15 Dec; white 19 sets) a higher stop would only sell the same stock sooner, so the request to
  lift it to $200 is withdrawn; test K launches when J's slot or white's $20 frees.
  Competitor sweep: Tuff Towel scaled "Summer Is Hard On Your Seats" 6 to 21 copies and the gift line
  "Better Than Another Pair Of Socks" 11 to 16 (supports test K's gift hook); Marlo&Co started four dog
  videos; nobody new on price. Claims scan 0 hits.

- 1 Dec (daily pass, 7.45am): no verdict due and no budget step allowed before 3 Dec, so no ad change.
  Mon 30 Nov: 7 real orders, $792 on $155 = $22 an order (one day; 3 days 28 to 30 Nov: $380 / 22 = $17.30).
  **The $145 stop switched every ad off at 6.16pm on 30 Nov and about 7pm on 29 Nov** (the configured total is
  $150, above the line, and Meta spends the morning hard): put to the owner, who has not answered the ceiling
  question of 30 Nov. J: $20, 11 visits, 1 add-to-cart, no sale (line $45, about 3 Dec). Set ads: SET 2 $6,
  7 clicks, 2 visits, no add-to-cart; SET 1 one impression (Meta feeds SET 2; watch a second day at $20).
  The clicks that did not become visits were single taps from Instagram feed, Reels and Stories; the page
  and pixel test clean (`node tools/site/pixel-check.mjs <url>`).
  Competitor sweep: Tuff Towel went to Christmas on 30 Nov (sale line x114; gift lines "Better Than Another
  Pair Of Socks" x11, "the one present he won't shove in a drawer" x11; also the mess list as "Things that end
  up on your car seat after a beach day" x25 and "Why are there towels in a Porsche 911?" x16). Actv8 71 to
  27 ads, Seat Hoodie 56 to 36 (Black Friday sets off); Seat Hoodie retired "You don't need seat covers."
  after 82 days.
  **Christmas challenger chosen by panel** (`ad-src/research/2026-12-01-christmas-panel.md`): three candidates
  to four simulated shoppers. In-car gift version `xmas-gift2` first for 3 of 4; the studio card E second or
  last; the folded cover on a seat lost on "covers of what?". Ready as test K, `plans/ready-xmas-gift2.mjs`.
  The same four all stopped on the product page at: no ordinary car or ute in any photo (and airbags), the
  unlabelled crossed-out $138, and towelling in the ads against microfibre on the page.

- 1 Dec (7.20am): **Black Friday closed** (plans/2026-12-01-christmas.mjs applied; nothing live says Black
  Friday: ad text scanned, site line and offer panel gone, site leads with "Christmas gifts: order by 15 Dec").
  Verdicts, Meta's count, 26 Nov to 1 Dec morning:
  | Ad | Spend | Visits | Add-to-carts | Sales | Outcome |
  |---|---|---|---|---|---|
  | C gym phone photo | $55 | 24 | 15 | 3 ($436) | KEPT: same photo and caption without the Black Friday words |
  | A2 black studio, "Two covers. $89." | $43 | 41 | 5 | 2 ($178), both on Cyber Monday | paused 1 Dec; layout carries on in Christmas test E |
  | B beach towel question | $35 | 18 | 0 | 0 | paused 29 Nov |
  | Black studio beside the plinth | $16 | 11 | 2 | 1 | moved out 26 Nov to protect the plinth |
  | A1 "Four covers. $159." | $13 | 2 | 0 | 0 | paused 27 Nov |
  | White plinth, Black Friday words | $3 | 0 | 0 | 0 | Meta never delivered it; paused 1 Dec |
  All six: $165, 6 sales, $27 a sale. The ads without the label on the same five days: $494, 21 sales, $23.50 a
  sale. Rule: at an unchanged $89 the Black Friday label bought nothing; the picture and hook decided each ad
  (the gym scene sold, the towel question and the $159 headline did not). A sale-day label needs a real
  discount (the owner's call) and three days' lead, or it is not worth an ad.
  The five days themselves: 37 real orders, $3,602, on $656 = $17.70 an order.
  **First Front & Back Set order**: 30 Nov 8.33pm, $258 (a set plus a second Twin Set), credited by Meta to the
  gym ad, not the set ads. Set ads day one: SET 2 $5, 99 impressions, 5 clicks, 1 visit, no add-to-cart; SET 1
  one impression (Meta is feeding SET 2 first). The ad set is $20 from this morning. Watch clicks against
  visits on SET 2 (5 to 1 is thin, the page itself tests clean).
  Internal labels tidied: C's ad set is "Test C · phone photo, gym hook", the set ad set "Front & Back Set $169".

- 30 Nov (3pm): owner keeps $89 and asked for a few ads for the $169 Front & Back Set, fully simulated.
  Study: `ad-src/research/2026-11-30-set-ads.md` (competitor prices checked: we are the cheapest pair and
  whole car; 4 simulated shoppers; funnel simulation). LAUNCHED in ad set 120254025328290730
  (plans/2026-11-30-set.mjs): SET 1 back seat photo and SET 2 studio card; rear-only ad H paused. A third
  card with the price in small print lost 4 of 4 and was not launched. Landing view `?v=set` pushed
  (9d28113) with a front-only $89 choice. The 1 Dec plan gives this ad set test A's $10.

- 30 Nov (11am): owner asked for fewer, funded, studied ads, and whether a Cyber Monday ad had run (no: see
  the study's last section). Full sweep written up in `ad-src/research/2026-11-30-winning-hooks.md`: seven
  hooks proven across advertisers, the pictures behind the top ads viewed. APPLIED (plans/2026-11-30-focus.mjs):
  G and I paused unread; **J launched at $20** (ad set 120254032936070730, ad 120254032940120730, creative
  1132655949686791): the mess list hook ("Sweat. Sand. Wet dog. Not your seats' problem.") across the top of
  the owner's real Temerario photo, our price block below; maker's sticker and sill plate softened
  (`ad-src/batch3/temerario-ad.jpg`). photo.html gained `hk` (top hook), `pos` and `sq` params. Total $150.
  A2 made its first sale this morning ($35, 1 sale) and still pauses 1 Dec.

- 30 Nov: no verdict due, no change. Sun 29 Nov: 9 real orders on $150 ($16.6 an order, equal record). D
  $38, 4 sales, ROAS 9.4; C $44, 2 sales; A2 $32, 2 add-to-carts, no sale (pauses 1 Dec); G $13, no
  add-to-cart yet; H (rear, now $109 and the $169 set) and I (ugly Notes) began delivering this morning.
  Competitor sweep: Cyber Monday 24-hour sales everywhere; Companion&Co runs "We owe you an apology." (an
  apology hook, idea only: ours would need a true reason); Tuff Towel retired its back-seat cover ad after 87 days.

- 29 Nov (evening): owner: "give me high conversion ads" and test formats (statics, video/UGC, ugly ads,
  partnership ads). LAUNCHED (plans/2026-11-29-formats.mjs): H `rear-launch` (first Rear Seat Cover ad, pre-order
  $99, premium photo layout on the realistic studio shot; ad set 120254025328290730, ad 120254025332190730) and
  I `ugly-notes` (first ugly ad: Notes-app list "Things I wish I bought sooner"; ad set 120254025332950730, ad
  120254025340570730). Configured $150 with the $145 Meta stop. Judge H on add-to-carts and pre-orders, I on
  sales; kill line $45 with no sale. READY: `rear-ugly` (phone photo, "the dog is allowed in the back seat now")
  and `mb-super` (owner's supercar photo, "Two covers. $89."). Partnership ads wait on the owner naming a
  partner account that approves Altara under Branded content.

- 29 Nov: **D (premium in-car photo, the plinth's words) PASSED**: $29, 29 site visits, 6 add-to-carts, 5
  checkouts, 2 sales (27 and 28 Nov), ROAS 6.0. It keeps its own ad set. Rule: the winning words carry to a
  second photo, so the black cover now has a successor ready if the plinth tires.
  **B (phone-style photo, beach towel question) PAUSED** at $34: 17 site visits, no add-to-cart, no sale (the
  owner's $30 rule; it would have stopped on 1 Dec anyway). Rule: a question hook borrowed from the category
  brings clicks from the curious, not buyers; the gym scene on the same style of photo sold twice.
  **G (story ad, `story-dog`) LAUNCHED** in B's slot (plans/2026-11-29-story.mjs, ad set 120254020013370730,
  ad 120254020016910730), the owner's request of 28 Nov for ads that build tension.
  Running: C gym $34, 2 sales (passed 28 Nov); A2 Black Friday studio $21, 15 visits, 1 add-to-cart, no sale.
  Sat 28 Nov: 6 real orders, $534 on $75 (Meta pulled back after two heavy days; the week closed at $771,
  $110 a day). Competitor sweep: one new hook (Sharkskin, see Ideas); Black Friday discounts everywhere.

- 28 Nov (10.30am): owner asked whether the tests have "drama" ads: a hook that puts the reader in a heightened
  emotional state (their example: a cheating story that turns into the product) and noted that $50 a day
  across five videos never finishes learning. Honest answer given: no, every ad so far is calm (offer, stock,
  a quiet scene). Built test G `story-dog` as the first story ad. Line held: fiction told in the third person
  as a joke is fine; a made-up first-person customer story is a fake testimonial and stays banned. On test
  size: four tests at $10 make about one sale each in three days, so none can finish Meta's learning; we
  read them on clicks, add-to-carts and the first sales. Idea for after 1 Dec: two or three tests at a
  time instead of four, so each gets its read sooner. Free organic testing as Reels needs video: the
  owner's phone clip.

- 28 Nov: **C (phone-style gym photo) PASSED**: $25, 12 site visits, 4 add-to-carts, 2 sales (one on 26 Nov, one
  on 27 Nov), ROAS 7.5. It says Black Friday, so it is left alone for the weekend and keeps its own ad set;
  the 1 Dec plan swaps in the same photo and caption without those words (`ugc-gym`, rendered and viewed in
  all three sizes). It is not moved beside the plinth: a winner's ad set takes no neighbours. Rule: a
  generated phone-style photo sells when the scene is an everyday one the buyer knows (gym bag, car park at
  dusk) and the product is plainly ours.
  Running reads: D premium in-car $21, 17 visits, 4 add-to-carts, 1 sale (one more passes it); B beach towel
  hook $28, 15 visits, no add-to-cart, no sale (line is $45, about Monday); A2 Black Friday studio $14, 8
  visits, no sale. No slot freed, so nothing launched (and no new ad sets at the weekend: new sets are what
  pushed 26 Nov to $145). Yesterday 27 Nov: 9 real orders, $871 on $130, equal to the best day on record
  (13 Nov, also 9). Competitor sweep: nothing new, only last-day wording ("24 hours only", "almost over").

- 27 Nov: "Four covers. $159." paused at $13: 2 link clicks from about 350 impressions (link CTR 0.57%, $6.47 a
  click; every other ad sits at 2.2 to 3.0% and $1.10 to $2.00). A call on click-through, $2 under the usual
  line. Rule: a $159 price as the headline stops the scroll-past shopper clicking, even with "save $117"; sell
  the bigger basket after the click (cart and product page), not in the headline. A2 has slot A alone.
  Running reads: B $17 no sale, C $14 with 1 sale and 3 add-to-carts, D $11 no sale (1 checkout started).
  Competitor sweep: no new hooks; everyone is on 20 to 50% off sitewide for Black Friday.

- 26 Nov (evening): owner asked for Christmas gifting. All ten ads delivering, no review problems; the site
  took 5 orders ($445) on $128 that day. The cap is fully used through the Black Friday weekend, so Christmas
  takes the Black Friday slots on 1 Dec rather than a test being cut short. The earlier gift ad ("the gift he
  won't buy himself", white, women 25 to 65+) made no sale on $47: the new two change colour, audience and hook.
  Site announcement bar says "Christmas gifts: order by 15 Dec" from tonight.

- 26 Nov: winners' ad sets are for proven ads only. Two new ads beside the plinth took $29 of the black set's
  first $37 of the day and left the plinth $8. Moved out the same morning.
- 16 Nov: a true, specific number as the headline beat the same photo without it (5.63 against 2.06).
- 19 Oct: studio product shot + serif price line is the format that sells; AI lifestyle scenes had 0 sales on $120.

## 10 Dec 2026 pass
- Christmas test E (ready-xmas-mb.mjs): EXPIRED unused, its window closed 9 Dec. Not launching.
- No challenger slot while the owner says lay low (total $60). J ($10) is now a winner: 7-day 9 sales on $142, ROAS 7.3.
- Next challenger only once the grey batch lands mid-January (grey launch ad, from the owner's photos).

- 10 Dec 2026 afternoon: owner set total $100: plinth $60, J $30, white $10.

## 11 Dec 2026 pass
- Read-only (owner: no ad changes). J: 5 sales on 10 Dec, 7-day 13 sales at $11. No challenger.

- 11 Dec 2026 evening: black flipped to pre-order and white sold out; plinth and white ad sets PAUSED. J alone at $30.

## 12 Dec 2026 pass
- Read-only. Only J live ($30). Owner to decide on the freed $70 (J, a pre-order ad, or hold).

## 13 Dec 2026 pass
- Read-only. J day one on pre-order: $22, 29 visits, 2 ATC, 0 sales (2 real pre-orders came in). Watch 2 more days before judging.

- 13 Dec 2026 1.20pm: owner asked for pre-order ads. Plinth and J swapped to pre-order artwork (same ad ids), plinth back on $40, J $20, total $60. Swap back to in-stock the day the batch lands.

- 14 Dec pass: pre-order swaps live on plinth + J since 13 Dec 1.20pm; 13 Dec $61, 1 order ($318), 1 add-to-cart from 64 visits. Judge the pre-order artwork on 16 Dec with 3 days of data.
- 14 Dec 9am: owner asked for low-budget, highest-converting pre-order ads. Plinth -> black-only picture + refund line, J refund line, total $40 (plinth $20, J $20). Verdict 17 Dec at $30 an order (pre-order standard).
- 14 Dec 5.45pm: preorder-tight APPLIED after Meta outage (try 9): plinth creative 29745013421794143 (black-only photo), J creative 1902407387437802 (refund line), both $20, total $40, in review; copy clean. Verdict 17 Dec: under $30 an order keeps both, no sale on $45 moves that $20.
- 15 Dec pass: no verdicts due (plinth and J judged 17 Dec on the pre-order $30 standard); 12-14 Dec $29.3 an order.
- 16 Dec 2026: post-15 Dec check: no live ad says '15 Dec' (2 active, both undated pre-order creatives); E never launched; Test L already paused 9 Dec. No challenger launched, no budget moved (owner's low-budget pre-order instruction, $40 total). Site: Christmas bar and panel gone on /, both front pages, collection and rear page (tools/site/xmas-check.mjs); a review mentioning Christmas presents stays (real review).
- 16 Dec pass: VERDICT J (pre-order) PAUSED: about $106, 0 credited sales, 0 atc on 15 Dec; plinth kept alone at $20. Restore J with in-stock artwork mid-January.
- 17 Dec pass: no verdict due; plinth alone judged 19 Dec on 16-18 Dec (under $30 an order keeps it).
- 18 Dec pass: no verdict due; plinth alone 16-17 Dec $42 / 1 order; judged tomorrow on 16-18 Dec.
- 19 Dec 2026: plinth alone 16 to 18 Dec $56 / 1 order, over the $30 pre-order line; owner asked whether to pause until stock lands. Adlib sweep blocked (timeout).
- 20 Dec pass: no verdict due; plinth alone 17-19 Dec about $40 / 1 order (that order likely from email, not the ad); held at $10, owner's pause decision still open.
- 22 Dec pass: no verdict due; plinth alone 19-21 Dec $32 / 2 orders = $16, under $30; held at $10.
- 23 Dec pass: no verdict due; plinth alone 20-22 Dec $31 / 1 order, just over $30; held at $10 floor, owner told.
- 24 Dec pass: no verdict due; plinth alone 21-23 Dec $27 / 2 orders = $13.70, under $30; held at $10.
- 26 Dec: Boxing Day sale tests built (BD-A winners reworked $79, BD-B Higgsfield beach house), $20 each, paused until the $79 site deploys; panel ranked B mess > D second-cover-$10 > C beach > A plinth (A kept: proven seller).
- 27 Dec: BD day 1: BD-A1 (plinth $79) 1 sale on $19, BD-B beach ads $20 0 ATC (watch, kill at $30 no ATC), BD-A2 not delivering. Hold $50.
- 28 Dec 2.40am: owner wants the big true anchor. All BD ads rebuilt on $138 struck (two covers bought one at a time), basis in every picture ('One cover alone is $69'), end date top line. Panel of six: 'One $69 / Two $79' 6.8, $138 struck 5.8, $89 struck 5.0, four covers 3.5 (not launched). VERDICT: BD-B1 beach house PAUSED at $45 no sale. BD-A1 ($89 struck, 7 sales on $47) kept untouched. New BD-C ($138 twin of the winner) alone at $20. BD-A doubled to $40. Old plinth paused to 5 Jan. Total $100. Read 30 Dec. Study: ad-src/research/2026-12-28-price-anchor.md
- 28 Dec 7.45am pass: no verdict due (the $138 ads are five hours old). BD-A2 (mess, $138) PAUSED: inside the winner's ad set it was out-spending BD-A1 ($6.16 against $4.71); parked for the next free test slot (creative 1757105625977760). Queue idea from the sweep: price per seat. Tuff Towel runs '4 Tuff Towels. $180. That's $45 a seat.' in 11 copies since 26 Dec; ours would be 'Two covers $79. That's $39.50 a seat.' on the plinth photo (true, check against the panel first). 3-day 25 to 27 Dec $142.35 / 9 orders = $15.82. Total held at $100.
