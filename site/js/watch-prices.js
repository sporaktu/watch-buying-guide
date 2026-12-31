// What each 3D watch costs and what can be changed on it, in words, for every list and label that names a watch: the Watch
// lists (the page's, full screen's and the flat dials'), the line under the viewer, the Configure panel and the compare view.
//
// It reads data/watch-list.json, which tools/data.mjs makes from data/watch-prices.json (the prices, edited by hand) and from
// each watch's own about (its options and straps), so no file here names a watch: a new one gets its price from the data and
// its mark from its choices. main.js calls start() once the page has loaded; until then, and if the file cannot be had, the
// lists show plain names. When the words are ready they are in window.WBMPrices and the document gets a wbm-prices event,
// for the scripts that are not modules (watch3d.js, dials.js) and the kit, which is handed them by the page.

import { OFF, money as dollars, openWords, payFor, totalWords } from './pay.js';
import { CURRENCIES, formatApprox, getRates, parseProsePrices, rateNoteShort, startRates } from './usd.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Where a price was read: [in the details, in a label, in a label with very little room].
const BY = {
  maker: ['checked', 'list price', 'list'],
  archive: ['from a saved copy of the maker’s page,', 'list price', 'list'],
  dealer: ['at an authorized dealer, checked', 'dealer’s price', 'at a dealer'],
  press: ['as reported in the press,', 'press report', 'in the press'],
};

// A market figure: what kind of price it is.
const BASIS = { asking: 'asking', sold: 'sold for' };

const month = (date) => `${MONTHS[+date.slice(5, 7) - 1]} ${date.slice(0, 4)}`;
const signOf = (currency) => (CURRENCIES[currency || 'USD'] ? CURRENCIES[currency || 'USD'].sign : `${currency} `);
const coinOf = (currency) => (currency && currency !== 'USD' ? (CURRENCIES[currency] ? CURRENCIES[currency].name : currency) : '');
const coins = (n, currency) => signOf(currency) + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const moneyWith = (e, rates) => {
  const base = coins(e.amount, e.currency);
  const approx = formatApprox(e.amount, e.amount, e.currency, rates);
  return approx ? `${base} (${approx})` : base;
};

/** An entry in as few words as say it: "$8,950", "€2,700 (≈ $2,890)", "Price on request", "Discontinued, was $6,450 (2025)". */
export function shortWords(e, rates = null) {
  if (e.state === 'request') return 'Price on request';
  if (e.state === 'discontinued') return e.amount ? `Discontinued, was ${moneyWith(e, rates)} (${e.year})` : 'Discontinued';
  if (e.state === 'unknown') return 'Price not known';
  return moneyWith(e, rates);
}

/** The words for a list as tools/data.mjs writes it. Pure, so node can run it too. */
export function makePrices(list, rates = null) {
  const money = (e) => moneyWith(e, rates);
  /** The entry of what the watch wears: its reference where it has options, its strap where it has straps; the first without. */
  const entry = (id, worn = {}) => {
    const w = list[id];
    if (!w || /^reimagined-/i.test(worn.ref || '')) return null;   // a made-up version (kit/options.js) has no price
    if (w.price) return w.price;
    const key = [worn.ref, worn.strap].filter(Boolean).join('+');
    return w.prices[key] || Object.values(w.prices)[0];
  };
  // A family of watches that is one entry in a list (one model in several sizes, each a watch of its own here) is asked for
  // by all its ids at once, wherever a list asks: choices, price and listName. What is worn is always one watch's.
  const known = (ids) => [].concat(ids).filter((id) => list[id]);
  const entries = (id) => (list[id].price ? [list[id].price] : Object.values(list[id].prices));
  /** What can be changed: "114 versions", "2 straps", or '' for a watch sold one way. */
  function choices(ids) {
    const own = known(ids);
    if (own.length < 2) return (own.length && list[own[0]].choices) || '';
    return `${own.reduce((n, id) => n + (list[id].versions || 1), 0)} versions`;
  }
  /** How many there are to look at, for the page: "61 watches · 262 versions". watches is window.WBMWatches (watches.js): a watch
   *  counts once for each line the watch lists give it (a line may stand for several, a family's sizes), and its versions are
   *  those its mark counts, one for a watch sold one way. tools/data.mjs checks both against the watches' own files. */
  function count(watches) {
    const lines = watches.filter((w) => w.listed), own = known(watches.filter((w) => lines.some((l) => l.id === (w.line || w.id))).map((w) => w.id));
    return own.length ? `${lines.length} watches · ${own.reduce((n, id) => n + (list[id].versions || 1), 0)} versions` : '';
  }
  /** The entry a list shows the price of, and whether it says "from": the cheapest version of a watch with choices. */
  function listed(ids) {
    const own = known(ids);
    if (!own.length) return null;
    const sold = own.flatMap(entries).filter((e) => !e.state);
    if (!choices(ids) || !sold.length) return { e: entry(own[0]), from: false };
    const inUsd = (e) => {
      const cur = e.currency || 'USD';
      if (cur === 'USD') return e.amount;
      const rate = rates && rates.rates && rates.rates[cur];
      return Number.isFinite(rate) && rate > 0 ? e.amount * rate : null;
    };
    const byUsd = sold.every((e) => inUsd(e) != null);
    const key = byUsd ? inUsd : (e) => e.amount;
    return { e: sold.reduce((a, b) => (key(b) < key(a) ? b : a)), from: true };
  }
  /** The price in a list: "from $8,950" for a watch with choices (its cheapest version), else its own. */
  function price(ids) {
    const at = listed(ids);
    if (!at) return '';
    return at.from ? `from ${money(at.e)}` : shortWords(at.e, rates);
  }
  /** What that comes to, to stand after it: "$9,308 with tax" (js/pay.js; the list says whose tax). '' where no total is shown. */
  function priceTotal(ids) {
    const at = !OFF && listed(ids), sum = at && payFor(at.e);
    return !sum ? '' : sum.total == null ? openWords(sum) : `${dollars(sum.total)} with tax`;
  }
  /** The market figures for what it wears: { for, grey, used } of its group of versions, or null where none was looked up. */
  function group(id, worn = {}) {
    const w = list[id], at = w && w.market && w.at ? w.at[[worn.ref, worn.strap].filter(Boolean).join('+') || Object.keys(w.at)[0]] : 0;
    return (w && w.market && w.market[at]) || null;
  }
  /** One market line in words: { name, range, text, source, url, end, foreign }. range is the figures alone, '' where there are none. text stops where the source's name follows, end closes the sentence. */
  function marketLine(name, m, e) {
    if (!m || m.state === 'unread') return { name, range: '', text: 'no figure found', source: '', url: '', end: '.', foreign: false };
    if (m.state === 'thin') return { name, range: '', text: 'not enough sales to say', source: '', url: '', end: '.', foreign: false };
    const baseRange = m.low === m.high ? coins(m.low, m.currency) : `${coins(m.low, m.currency)} to ${coins(m.high, m.currency)}`;
    const approx = formatApprox(m.low, m.high, m.currency, rates);
    const range = approx ? `${baseRange} (${approx})` : baseRange;
    // Beside the list price of the version showing, where both are in one currency: all of the range over it, or all under it.
    const base = e && e.amount && (e.currency || 'USD') === (m.currency || 'USD') ? e.amount : 0, was = e && e.state === 'discontinued' ? 'its last list price' : 'list price';
    const side = !base ? '' : m.low > base ? `, over ${was}` : m.high < base ? `, under ${was}` : '';
    // Few listings are said to be few: a figure from one or two is a price asked, not yet a going rate.
    const few = m.count === 1 ? ' in one listing' : m.count > 1 ? ` in ${m.count} ${m.basis === 'sold' ? 'sales' : 'listings'}` : '';
    return { name, range, text: `${BASIS[m.basis]} ${m.count === 1 ? '' : 'about '}${range}${few}`, source: m.source, url: m.url, end: `, ${month(m.date)}${side}.`, foreign: !!approx };
  }
  return {
    entry, choices, price, priceTotal, count,
    /** What the price of what it wears comes to, in a few words, to stand after it; '' where no total is shown. */
    total: (id, worn) => (OFF ? '' : totalWords(entry(id, worn))),
    /** A watch's entry in a native list, where only text fits: "Rolex Datejust 41 · from $8,950 · 114 versions". */
    listName: (ids, name) => [name, price(ids), choices(ids)].filter(Boolean).join(' · '),
    /** The price of what it wears, with whose price it is and when: "$8,950 list price, Dec 2026"; tight, "$8,950 list, Dec 2026". */
    label(id, worn, tight = false) {
      const e = entry(id, worn);
      if (!e) return '';
      if (e.state) return tight && e.amount ? `Was ${money(e)} (${e.year})` : shortWords(e, rates);
      return `${shortWords(e, rates)} ${BY[e.by][tight ? 2 : 1]}, ${month(e.date)}`;
    },
    /** The price of what it wears by itself: "$8,950". */
    short: (id, worn) => { const e = entry(id, worn); return e ? shortWords(e, rates) : ''; },
    /** The details: { price, kind, about, source, url, more, rateNote }, or null. kind says in two or three words what price it is. about ends where the source's name follows. ids: a family's
     *  watches, as for price: what can be changed is then counted over all of them. */
    details(id, worn, ids = id) {
      const e = entry(id, worn);
      if (!e) return null;
      const coin = coinOf(e.currency);
      const how = e.by && `${BY[e.by][0]} ${month(e.date)}`;
      const about = !e.state ? `${coin ? `List price in ${coin}, no dollar price found,` : 'US list price,'} ${how}`
        : e.state === 'unknown' ? `Last checked ${month(e.date)}` : e.state === 'request' ? `The maker shows no price, ${how}` : e.amount ? `${coin ? `Last list price in ${coin},` : 'Last US list price,'} ${how}` : `No longer made, ${how}`;
      const can = choices(ids), from = can && price(ids);
      const kind = e.state ? 'List price' : e.by === 'dealer' ? 'Dealer’s price' : e.by === 'press' ? 'Press report' : coin ? 'List price' : 'US list price';
      const m = group(id, worn);
      const hasForeign = !!(
        (e.amount && formatApprox(e.amount, e.amount, e.currency, rates))
        || (from && from.includes('≈'))
        || (e.note && rates && parseProsePrices(e.note).some((h) => formatApprox(h.low, h.high, h.currency, rates)))
        || (m && [m.grey, m.used].some((x) => x && x.low && formatApprox(x.low, x.high, x.currency, rates)))
      );
      return {
        entry: e, price: shortWords(e, rates), kind, about, source: e.source || '', url: e.url || '', note: e.note || '',
        more: can ? `Customizable: ${can}${/^from/.test(from) ? `, ${from}` : ''}.` : '',
        rateNote: hasForeign ? rateNoteShort(rates) : '',
      };
    },
    /** The market prices, for the details only: { for, lines }, or null for a watch with none in the data. for names the versions they cover. */
    market(id, worn) {
      const w = list[id], m = group(id, worn), e = entry(id, worn);
      if (!w || !w.market) return null;
      return { for: m ? m.for || '' : 'no figure for this version', lines: m ? [marketLine('Grey market', m.grey, e), marketLine('Used', m.used, e)] : [] };
    },
  };
}

let asked = null, savedList = null;
function publish() {
  if (!savedList) return;
  window.WBMPrices = makePrices(savedList, getRates());
  document.dispatchEvent(new Event('wbm-prices'));
}
/** Fetches the list, once, and tells the page. A failure is forgotten, so the next call tries again. */
export function start() {
  // The cool movements (cool.js), 904L steel list (steel.js) and exchange rates (usd.js) come with them, so that a list or the page is laid out once.
  const cool = (m) => Promise.all([import('./cool.js'), m.data('movements')]).then(([c, list]) => { window.WBMCool = c.makeCool(list); }, (e) => { console.warn('No marks for cool movements.', e); });
  const steel = (m) => Promise.all([import('./steel.js'), m.data('steel')]).then(([s, list]) => { window.WBMSteel = s.makeSteel(list); }, (e) => { console.warn('No marks for 904L steel.', e); });
  // The totals are drawn by pay-view.js, for this file's own scripts and for those that are not modules (window.WBMPay).
  const pay = () => import('./pay-view.js').then((p) => { window.WBMPay = p; }, (e) => { console.warn('No totals with tax.', e); });
  return asked || (asked = import('./data.js').then((m) => Promise.all([m.data('watch-list'), cool(m), steel(m), startRates(), pay()])).then(([list]) => {
    savedList = list;
    publish();
    document.addEventListener('wbm-rates', publish);
    document.addEventListener('wbm-tax', publish);
  }).catch(() => { asked = null; }));
}
