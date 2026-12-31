// What a watch costs a buyer in the United States: the price the site shows, what is added to it, and the total. Numbers only:
// js/pay-view.js draws them, and tools/price-check.mjs does the same sums in node, so the two can't disagree.
//
// The sales tax is one percentage with an optional name, kept in this browser (localStorage) and nowhere else. Where storage is
// blocked it lasts for the visit. It opens at Georgia's state rate.
//
// A price here is { amount, currency?, state?, by?, duty?, about? }, as data/watch-prices.json holds one. A US dollar price is
// a US price with no import duty to add, unless it says duty: 'extra'. A price in another currency is the maker's price
// abroad: import duty comes on top, and until that is worked out here no total is given for one.
//
// ?tax=off in the address draws no totals at all, so that pictures of the pages stay as they were (docs/sales-tax.md).

export const TAX_KEY = 'wbm-tax';
export const STATE_TAX = Object.freeze({ rate: 4, name: 'Georgia' });
export const DEFAULT_TAX = STATE_TAX;   // what a visitor starts with: change this line for a county's combined rate
export const MAX_RATE = 25;
// Read from the address the page came by: the 3D view rewrites the address it shows and drops words it doesn't know.
const came = () => (typeof performance !== 'undefined' && performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).name || (typeof location !== 'undefined' ? location.href : '');
export const OFF = typeof location !== 'undefined' && /[?&]tax=off(?:&|#|$)/.test(came());

/** { rate, name } as it may be kept, or null for anything else. 0 is a rate. */
export function cleanTax(t) {
  const rate = t && typeof t.rate === 'number' ? t.rate : NaN;
  if (!(rate >= 0 && rate <= MAX_RATE)) return null;
  return { rate: Math.round(rate * 1000) / 1000, name: String(t.name == null ? '' : t.name).replace(/\s+/g, ' ').trim().slice(0, 32) };
}

let held = null;   // the setting in use, read once; all there is where storage is blocked
function kept() {
  try { return cleanTax(JSON.parse(localStorage.getItem(TAX_KEY))); } catch (e) { return null; }
}
export const getTax = () => held || (held = kept() || DEFAULT_TAX);
function told() {
  if (typeof document !== 'undefined') document.dispatchEvent(new Event('wbm-tax'));
}
/** Sets the rate for this browser and tells the page (wbm-tax). False for a rate that can't be one. */
export function setTax(t) {
  const next = cleanTax(t);
  if (!next) return false;
  held = next;
  try { localStorage.setItem(TAX_KEY, JSON.stringify(next)); } catch (e) {}
  told();
  return true;
}
// Another tab of the site changed it.
if (typeof addEventListener === 'function') addEventListener('storage', (e) => { if (e.key === TAX_KEY || e.key === null) { held = null; told(); } });

/** A total's own words for the rate in it: "with 4% Georgia tax", "with 7.5% tax". */
export const withTax = (tax) => `with ${tax.rate}% ${tax.name && tax.rate ? `${tax.name} ` : ''}tax`;
/** The few words for a price with no total: the maker's own "duty included", or what is still to be added. */
export const openWords = (sum) => (sum.why === 'paid' ? 'import duty included, says the maker' : 'plus import duty and tax');
/** A price's total in a few words, for a list or a label: "$3,822 with 4% Georgia tax", "plus import duty and tax", or ''. */
export function totalWords(price, tax = getTax()) {
  const sum = payFor(price, tax);
  return !sum ? '' : sum.total == null ? openWords(sum) : `${money(sum.total)} ${withTax(tax)}`;
}

/** "$3,822", "$3,822.40". */
export const money = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
/** "Georgia sales tax, 4%", "Sales tax, 7.5%" for a rate with no name. */
export const taxWords = (tax) => `${tax.name ? `${tax.name} sales` : 'Sales'} tax, ${tax.rate}%`;

/**
 * The line items for one price, or null where there is nothing to pay it on (no price, or none shown by the maker).
 * { base, lines: [{ id, label, amount }], total, notes: [] } in US dollars, or { total: null, why: 'abroad' | 'duty' }.
 */
export function payFor(price, tax = getTax()) {
  if (!price || !(price.amount > 0) || price.state === 'unknown' || price.state === 'request') return null;
  if (price.duty === 'paid') return { total: null, why: 'paid' };   // the maker says its price includes US tax and duty
  if (price.currency && price.currency !== 'USD') return { total: null, why: 'abroad', currency: price.currency };
  if (price.duty === 'extra') return { total: null, why: 'duty' };
  const base = Math.round(price.amount * 100), added = Math.round(base * tax.rate / 100);
  const notes = [];
  if (price.state === 'discontinued') notes.push('No longer sold new: this is on its last list price.');
  else if (price.by === 'dealer') notes.push('On the dealer’s price.');
  else if (price.by === 'press') notes.push('On a price from a press report.');
  if (price.about) notes.push('The price is approximate.');
  notes.push('US price. No import duty to add.');
  return { base: base / 100, lines: [{ id: 'tax', label: taxWords(tax), amount: added / 100 }], total: (base + added) / 100, notes };
}

/** A price written out in words, as the picks have it: "$1,980", "CHF 5,490", "about $1,700". null where there is no figure. */
export function priceFromWords(words) {
  const m = /^(about )?(\$|CHF |€|£)([\d,]+(?:\.\d{1,2})?)$/.exec(String(words || '').trim());
  if (!m) return null;
  const currency = { $: 'USD', 'CHF ': 'CHF', '€': 'EUR', '£': 'GBP' }[m[2]];
  return { amount: Number(m[3].replace(/,/g, '')), ...(currency === 'USD' ? {} : { currency }), ...(m[1] ? { about: true } : {}) };
}
