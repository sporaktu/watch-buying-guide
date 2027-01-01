// What a watch costs a buyer in the United States: the price the site shows, what is added to it, and the total. Numbers only:
// js/pay-view.js draws them, and tools/price-check.mjs does the same sums in node, so the two can't disagree.
//
// The sales tax is one percentage with an optional name, kept in this browser (localStorage) and nowhere else. Where storage is
// blocked it lasts for the visit. It opens at Georgia's state rate.
//
// A price here is { amount, currency?, state?, by?, about?, direct?, offer?, vat? }, as data/watch-prices.json holds one.
// direct names a seller abroad in data/duties.json, whose own pages say what a US buyer pays on top. Without it a US dollar
// price is a US price with no import duty to add, and a price in another currency is not what a US buyer pays: no total.
// offer is a lower amount the maker showed that may end; vat a percentage inside the amount that a US order doesn't pay.
// Sales tax is in a total only where it is charged at the till: on a US price, and from a seller whose own pages say it
// collects it (tax: 'checkout'). For any other seller the total has none, and `use` says what the buyer would report.
// The duty rates, the fees and the exchange rates are "the books": setBooks() hands them in (pay-view.js fetches them).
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

let books = null;   // { duties, rates }: data/duties.json and data/rates.json (null where the rates are stale)
export function setBooks(next) {
  books = next;
  told();
}

/** "24 December 2026" from "2026-12-24". */
export const dayWords = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
/** "$3,822", "$3,822.40". */
export const money = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
/** A total as it is read out: whole dollars, "$6,602". The cents are in "How it adds up". */
export const whole = (n) => money(Math.round(n + 1e-6));
/**
 * A sum's price and lines in whole dollars, for a card, adding up to the total as it is read out. Each is rounded down, then
 * the dollars still missing go to those with the most cents, so none is a dollar or more from its own figure.
 */
export function wholeLines(sum) {
  const cents = [sum.base, ...sum.lines.map((l) => l.amount)].map((n) => Math.round(n * 100));
  const dollars = cents.map((c) => Math.floor(c / 100));
  const short = Math.round(sum.total + 1e-6) - dollars.reduce((a, b) => a + b, 0);
  cents.map((c, i) => [c - dollars[i] * 100, i]).sort((a, b) => b[0] - a[0]).slice(0, short).forEach(([, i]) => dollars[i]++);
  return { base: dollars[0], lines: sum.lines.map((l, i) => ({ ...l, amount: dollars[i + 1] })) };
}
/** A price as its maker writes it: "CHF 5,490", "€665". */
export const coins = (amount, currency = 'USD') => `${{ USD: '$', CHF: 'CHF ', EUR: '€', GBP: '£' }[currency] || `${currency} `}${amount.toLocaleString('en-US', { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
/** "Georgia sales tax, 4%", "Sales tax, 7.5%" for a rate with no name. */
export const taxWords = (tax, kind = 'sales tax') => `${tax.name ? `${tax.name} ${kind}` : kind.replace(/^s/, 'S')}, ${tax.rate}%`;
/** A total's own words for the rate in it: "with 4% Georgia tax", "with 7.5% tax". */
export const withTax = (tax) => `with ${tax.rate}% ${tax.name && tax.rate ? `${tax.name} ` : ''}tax`;

const round = (cents) => Math.round(cents + 1e-6);   // the one rounding rule: each line to the cent, halves up

/**
 * The line items for one price, or null where there is nothing to pay it on: no price, none shown by the maker, or a watch
 * no longer sold new, whose last list price is not what anyone pays now.
 * In US dollars: { base, lines: [{ id: 'vat' | 'duty' | 'fees' | 'charge' | 'tax', label, amount }], total, from, notes,
 * estimate, seller, use, offer }, where base and the lines add up to total; or { total: null, why: 'abroad' | 'norate' | 'loading' }.
 * use is null where the tax is in the total, else { amount, may }: the use tax left out of it; may, that the seller may add it.
 */
export function payFor(price, tax = getTax(), book = books) {
  if (!price || !(price.amount > 0) || ['unknown', 'request', 'discontinued'].includes(price.state)) return null;
  const currency = price.currency || 'USD';
  if (price.direct && !book) return { total: null, why: 'loading' };
  const seller = price.direct ? book.duties.sellers[price.direct] : null;
  if (currency !== 'USD' && (!seller || price.by === 'dealer')) return { total: null, why: 'abroad', currency };
  const rate = currency === 'USD' ? 1 : book.rates && book.rates.rates[currency];
  if (!rate) return { total: null, why: 'norate', currency };

  const base = round(price.amount * rate * 100);
  const lines = [], notes = [];
  const add = (id, label, cents) => lines.push({ id, label, amount: cents / 100 });
  const read = seller ? `read ${dayWords(book.duties.asOf)}` : '';
  let goods = base, duty = 0, charge = 0;
  if (price.vat && currency !== 'USD') {
    goods = round(base / (1 + price.vat / 100));
    add('vat', `VAT, ${price.vat}%, not charged on a US order`, goods - base);
  }
  if (price.by === 'dealer') notes.push('On the dealer’s price.');
  else if (price.by === 'press') notes.push('On a price from a press report.');
  if (price.about) notes.push('The price is approximate.');
  if (!seller) notes.push('US price. No import duty to add.');
  else if (seller.duty === 'included') notes.push(`Duty included, says ${seller.name}.`);
  else if (seller.duty === 'unknown') notes.push('Duty not known.');
  else if (seller.duty === 'flat') {
    charge = seller.flat * 100;
    add('charge', `${seller.name}’s charge for shipping and import duty (${read})`, charge);
  } else {
    const percent = book.duties.rates[seller.origin], f = book.duties.fees;
    duty = round(goods * percent / 100);
    add('duty', `import duty, estimate at ${percent}% (rate ${read}; origin not confirmed)`, duty);
    const processing = goods <= f.formalOver * 100 ? round(f.courier * 100) : Math.min(Math.max(round(goods * f.mpfPercent / 100), round(f.mpfMin * 100)), round(f.mpfMax * 100));
    // A seller that ships duty paid and says no other import charge follows has no fee line, up to the value it says so for;
    // one that collects them at its own checkout, amount not stated, keeps the estimate, marked.
    if (seller.fees === 'included' && goods <= f.formalOver * 100) notes.push(`Customs fees included, says ${seller.name}.`);
    else {
      const may = seller.feesMay ? ` (may not apply: ${seller.feesMay})` : '';
      add('fees', `customs and carrier fees, about${may}`, processing + Math.max(round((duty + processing) * f.carrierPercent / 100), round(f.carrierMin * 100)));
    }
  }
  // Georgia taxes what the seller charges; duty and fees billed on their own are left out of it (docs/sales-tax.md).
  const added = round((goods + charge) * tax.rate / 100), taxed = !seller || seller.tax === 'checkout';
  if (taxed) add('tax', taxWords(tax), added);
  const estimate = lines.some((l) => l.id === 'duty' || l.id === 'fees' || l.id === 'charge');
  if (seller) {
    if (seller.vat && currency !== 'USD') notes.push(seller.vat);
    // A flat charge is the seller’s own for shipping and duty together, so shipping is counted there.
    notes.push(seller.duty === 'flat' ? 'Your card’s exchange fee is not counted.' : 'Shipping the seller may charge and your card’s exchange fee are not counted.');
  }
  const offer = price.offer > 0 ? payFor({ ...price, amount: price.offer, offer: undefined }, tax, book) : null;
  return {
    base: base / 100, lines, total: (base + lines.reduce((n, l) => n + round(l.amount * 100), 0)) / 100, notes, estimate,
    from: currency === 'USD' ? null : { amount: price.amount, currency, rate, date: book.rates.date },
    seller: seller || null,
    use: taxed ? null : { amount: added / 100, may: seller.tax === 'may' },
    offer: offer && { ...offer, words: `on ${seller ? `${seller.name}’s` : 'the'} offer of ${coins(price.offer, currency)}, which may end` },
  };
}

/** The few words for a price with no total. */
export const openWords = (sum) => ({ abroad: 'no US total: not a US buyer’s price', norate: 'no total: no fresh exchange rate' }[sum.why] || '');
/** The line under a total the tax is not in: what the state would ask of the buyer. '' where the tax is in the total. */
export function useWords(sum, tax = getTax()) {
  if (!sum.use) return '';
  if (!tax.rate) return 'Not added: use tax (your rate is 0%).';
  const who = sum.use.may ? `${sum.seller.name} may add sales tax at checkout; if not,` : 'Where the seller collects no sales tax,';
  return `Not added: ${tax.name ? `${tax.name} ` : ''}use tax of about ${whole(sum.use.amount)} (${tax.rate}%). ${who} the state asks buyers to report it themselves.`;
}
/** A total in a few words: "$3,822 with 4% Georgia tax", "$4,476.32 with duty and tax, estimate". */
export function sumWords(sum, tax = getTax(), short = false) {
  if (sum.total == null) return openWords(sum);
  const unknown = sum.seller && sum.seller.duty === 'unknown';
  const after = sum.use
    ? sum.estimate ? short ? 'with duty, no tax' : 'with duty, estimate, no sales tax added'
      : unknown ? 'before tax, duty not known' : short ? 'no tax added' : 'duty included, no sales tax added'
    : sum.estimate ? 'with duty and tax, estimate' : `${short ? 'with tax' : withTax(tax)}${unknown ? ', duty not known' : ''}`;
  return `${whole(sum.total)} ${after}`;
}
/** A price's total in a few words, for a list or a label, or ''. offer adds what the maker's offer would come to. */
export function totalWords(price, tax = getTax(), offer = false) {
  const sum = payFor(price, tax);
  if (!sum) return '';
  return [sumWords(sum, tax), offer && sum.offer ? `or ${whole(sum.offer.total)} ${offer === 'short' ? 'on offer, may end' : sum.offer.words}` : ''].filter(Boolean).join(', ');
}

/** A price written out in words, as the picks have it: "$1,980", "CHF 5,490", "about $1,700". null where there is no figure. */
export function priceFromWords(words) {
  const m = /^(about )?(\$|CHF |€|£)([\d,]+(?:\.\d{1,2})?)$/.exec(String(words || '').trim());
  if (!m) return null;
  const currency = { $: 'USD', 'CHF ': 'CHF', '€': 'EUR', '£': 'GBP' }[m[2]];
  return { amount: Number(m[3].replace(/,/g, '')), ...(currency === 'USD' ? {} : { currency }), ...(m[1] ? { about: true } : {}) };
}
