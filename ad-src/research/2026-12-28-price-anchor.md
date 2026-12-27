# Price anchor study and the Boxing Day ad rebuild (28 Dec 2026)

Owner, 28 Dec: "The strike-through price should be $139 or whatever, how much it costs, not strike-through $89
and just deduct $10. Make it seem like an actual good deal ... study consumer behaviors and redo all the ads."

## 1. What our own sales say (the strongest evidence we have)

| Ad, 26 and 27 Dec | Spend | Sales | Reading |
|---|---|---|---|
| Plinth photo, "Two covers. $89 struck, $79" | $47 | 7 | Clean product photo with the price in the picture sells |
| Beach house photo, same offer | $45 | 0 (2 add-to-carts) | Good click rate (5.2%), no buyers: the picture, not the offer |
| Old plinth ad at $89, no sale wording | $20 | 0 | Same photo, no deal: the deal is doing the work |
| Both colours on the plinth (from midday 27 Dec) | $10 | 0 | Too early |

27 Dec: 7 real orders, $633, on $84.58 = $12.08 an order. Six took one Twin Set at $79, one took the Front &
Back Set at $159. Nobody took four covers. Pre-order did not stop them at $79.

So: a deal shown in the picture, on the plain product photo, is what moves this audience. A $10 saving already
did it. The question the owner raised is how much more a bigger, true saving does.

## 2. What the research on shoppers says, and how each point is used

1. **Anchoring and "deal value".** Shoppers judge a price against the first number they see beside it. The
   pleasure of the saving itself (Thaler's transaction utility) is separate from wanting the product. A struck
   $138 beside $79 makes the saving $59; a struck $89 makes it $10. Same price, very different deal.
   Used: every ad strikes $138 (two covers) or $276 (four).
2. **The anchor must be believable.** Reference prices only work while the shopper thinks they are real;
   an anchor that looks invented lowers trust in the whole ad. Ours is real: one cover is $69 on the site
   today, so two bought singly are $138. Used: the picture says what the $138 is ("two singles").
3. **Rule of 100.** Above $100, a saving reads bigger in dollars than in per cent; below $100 the reverse.
   The anchor is $138, so the ads say "$59", not "43%".
4. **Left digit.** $138 to $79 drops a whole digit place (three figures to two). It reads as "under half
   of what I expected", more than the arithmetic says.
5. **Decoy.** One cover at $69 next to two at $79 makes the pair the obvious choice ("the second is $10").
   Used: one ad leads with it; the text of every ad names the $69 single.
6. **Deadlines work when they are true and specific.** "Ends Sunday 4 January" is true (the site and
   checkout switch back by themselves). Used in the picture and the text. No countdown tricks.
7. **Waiting is a cost.** People discount anything they cannot have now, and a pre-order from a brand they
   do not know is a risk. What offsets it: a firm date, a full refund any time before it ships, and a
   reason to act now (the sale price is held for them). Used: "Reserve yours at the sale price", date and
   refund in every ad.
8. **Proof from others.** 300+ orders and 5 stars from verified buyers, in the text of every ad.

## 3. What competitors do (their own sites and the Ad Library, 27 and 28 Dec)

- Dryva: single $64; 2 Pack **$109, struck $138**; 4 Pack $189, struck $276. The same anchor we now use.
  Our pair is $30 under theirs and our four $40 under.
- Tuff Towel: $75 a cover; ad "Grab 4 for $180, save $120 and get free shipping".
- Seat Hoodie: $65 to $75 a cover. Towel Society: $59. ACTV8: $75.
- Longest-running sale ads in the category name the saving first: "50% OFF + FREE gift", "40% OFF + extra $50
  off bundles", "save $120".

Every competitor that discounts shows a big struck price or a named saving. Our ads showed the smallest
saving in the category ($10) on the lowest price in the category. That was the gap.

## 4. Where the line is, and why it is $138 and not $149

A struck price that no one has ever charged is a misleading "was" price under Australian Consumer Law (the
ACCC fines for exactly this). $138 is safe because it is true today and the ad says what it is. $149 has
never been a price on the site, so it is not used. The text of every ad also names the everyday $89 Twin
Set, so nobody is told the Twin Set itself used to cost $138.

## 5. Panel and result

See the end of this file (added after the panel) and ad-src/batch3/QUEUE.md.

### Panel, 28 Dec (six simulated shoppers: ute owner 52 with a kelpie, gym-goer 31, mother 39 with a seven-seater, surfer 27, grandmother 58, OzBargain regular 44)

Stop-and-tap out of 10, average of six:

| Ad | Score | First choice of |
|---|---|---|
| "One cover $69. Two covers $79." (plinth) | 6.8 | 4 |
| $138 struck, $79, end date in the top line (plinth) | 5.8 | 2 |
| $138 struck, "save $59 on two singles" in the top line | 5.3 | 0 |
| $89 struck, $79 (the ad that sold 7 in two days) | 5.0 | 0 |
| Four covers, $276 struck, $149 | 3.5 | 0 |

- $138 beat $89 for four of six ("$10 off isn't a sale"; "nearly half price").
- Three of six read $138 as what the pair used to cost. One (the bargain hunter) called it a trick and marked the
  brand down for it; he noted Dryva does the same. This is the risk in the big anchor, and the reason the basis
  is said in the picture and the $89 Twin Set is named in the text.
- "Two singles" was not understood by two of six. Changed to "One cover alone is $69".
- The end date moved two shoppers. It is now the top line of every picture.
- Refund line moved to the first lines of the text.
- Four covers: "don't need four", "$276, nobody pays that". Not launched.
- White ad: "is on pre-order" led with the drawback, and "Contrast White" over two black covers read as the wrong
  photo. Hook is now "Black towelling. White piping."

### What went live (plan ad-src/batch3/plans/2026-12-28-anchor-138.mjs), total $100 a day

| Ad set | A day | Ads |
|---|---|---|
| BD-A | $40 (doubled) | BD-A1, the $89-struck winner, untouched · BD-A2 mess hook, now $138 struck |
| BD-B | $20 | "One cover $69. Two covers $79." on the plinth (beach house ad paused: $45, no sale) |
| BD-C (new) | $20 | The winner's picture with one change: $138 struck in place of $89 |
| BD-W | $20 | Both colours, $138 struck · Contrast White, $138 struck |

Old $89 plinth ad set paused for the sale. Resume it on 5 Jan.

Read after two full days (30 Dec): BD-C against BD-A1 is the clean test of the $138 anchor; BD-B is the test of
the "second cover $10" line. Move money to whichever sells for less.
