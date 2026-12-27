// Boxing Day sale (owner approved 26 Dec 2026). Live from deploy until midnight at the end of Thu 31 Dec 2026
// (Sydney), then off by itself: every request checks the clock, so nothing has to be switched back.
//
// During the window:
//   - every pair of front covers (a Twin Set, or two singles priced as one) is $10 cheaper: $79, not $89
//   - four front covers (the Full Car) are $149, not $159: the Full Car only gets $10 more off, not $20
//   - the Front & Back Set is $159, not $169
//   - a single cover ($69), the Rear Seat Cover ($109) and the after-purchase $80 add-on are unchanged
//   - promotion codes do not stack with the Boxing Day saving (owner's floor is about $79 a Twin Set)
// The same window and figures are written into alpine.js, cart.html and the product pages for display.
export const BOXING_END = Date.parse('2027-01-01T00:00:00+11:00');
export const BOXING_PAIR_SAVING = 10;
export const BOXING_FRONTBACK_PRICE = 159;
export const BOXING_NO_CODES = 'Codes can’t be combined with the Boxing Day price.';

export function boxingOn(now = Date.now()) { return now < BOXING_END; }

const isSingle = id => /^(midnight-black|contrast-white)$/.test(String(id));
const isTwin = id => /^(midnight-black|contrast-white)-twin$/.test(String(id));

// pairs = the pair count the bundle rule already uses; each pair saves $10, except that a Full Car (two pairs)
// saves $10 in all, not $20.
export function boxingSaving(items, now = Date.now()) {
  if (!boxingOn(now) || !Array.isArray(items)) return 0;
  const n = test => items.filter(i => i && test(i.id)).reduce((s, i) => s + Math.max(1, Number(i.qty) || 1), 0);
  const pairs = Math.floor(n(isSingle) / 2) + n(isTwin);
  const fullCars = Math.floor(pairs / 2);
  return (pairs - fullCars) * BOXING_PAIR_SAVING;
}
