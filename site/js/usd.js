// Live US dollar equivalents beside every non-dollar price on the site.
//
// Reads site/data/rates.json (refreshed daily from the European Central Bank; no external browser requests).
// Pure helpers (CURRENCIES, isFreshRates, roundUsd, toUsd, formatApprox, parseProsePrices, parseDataPrice) have
// no DOM dependency so Node tools (tools/prices-check.mjs, tools/data.mjs) share the exact same parser and rules.
//
// Rounding rule:
//   under $1,000         nearest $1
//   $1,000 to $19,999    nearest $10
//   $20,000 to $99,999   nearest $100
//   $100,000 to $999,999 nearest $1,000
//   $1,000,000 and up    3 significant digits, shown as "$X million" / "$X billion"
//
// Staleness rule:
//   Rates older than MAX_AGE_DAYS (14 calendar days after the ECB rate date) are ignored so the page falls back
//   to the original price alone rather than showing a stale conversion.

export const MAX_AGE_DAYS = 14;
const DAY_MS = 86400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Every supported currency: display sign (for structured watch-prices.json) and plain-English name.
export const CURRENCIES = {
  USD: { sign: '$', name: 'US dollars' },
  EUR: { sign: '€', name: 'euros' },
  GBP: { sign: '£', name: 'pounds' },
  CHF: { sign: 'CHF ', name: 'Swiss francs' },
  AUD: { sign: 'A$', name: 'Australian dollars' },
  CAD: { sign: 'CA$', name: 'Canadian dollars' },
  HKD: { sign: 'HK$', name: 'Hong Kong dollars' },
  SGD: { sign: 'S$', name: 'Singapore dollars' },
  JPY: { sign: '¥', name: 'yen' },
  NZD: { sign: 'NZ$', name: 'New Zealand dollars' },
  SEK: { sign: 'SEK ', name: 'Swedish kronor' },
  NOK: { sign: 'NOK ', name: 'Norwegian kroner' },
  DKK: { sign: 'DKK ', name: 'Danish kroner' },
  CNY: { sign: 'CNY ', name: 'Chinese yuan' },
  CZK: { sign: 'CZK ', name: 'Czech koruna' },
  PLN: { sign: 'PLN ', name: 'Polish zloty' },
  HUF: { sign: 'HUF ', name: 'Hungarian forints' },
  RON: { sign: 'RON ', name: 'Romanian lei' },
  ISK: { sign: 'ISK ', name: 'Icelandic kronur' },
  TRY: { sign: 'TRY ', name: 'Turkish lira' },
  BRL: { sign: 'R$', name: 'Brazilian reais' },
  IDR: { sign: 'IDR ', name: 'Indonesian rupiah' },
  ILS: { sign: '₪', name: 'Israeli shekels' },
  INR: { sign: '₹', name: 'Indian rupees' },
  KRW: { sign: '₩', name: 'South Korean won' },
  MXN: { sign: 'MX$', name: 'Mexican pesos' },
  MYR: { sign: 'MYR ', name: 'Malaysian ringgit' },
  PHP: { sign: '₱', name: 'Philippine pesos' },
  THB: { sign: '฿', name: 'Thai baht' },
  ZAR: { sign: 'ZAR ', name: 'South African rand' },
};

// Unambiguous symbol prefixes -> ISO-4217 code (used by parseProsePrices).
const PREFIX_TO_CODE = {
  '€': 'EUR',
  '£': 'GBP',
  '¥': 'JPY',
  '￥': 'JPY',
  '₪': 'ILS',
  '₹': 'INR',
  '₩': 'KRW',
  '₱': 'PHP',
  '฿': 'THB',
  'A$': 'AUD',
  'AU$': 'AUD',
  'CA$': 'CAD',
  'C$': 'CAD',
  'HK$': 'HKD',
  'S$': 'SGD',
  'SG$': 'SGD',
  'NZ$': 'NZD',
  'MX$': 'MXN',
  'R$': 'BRL',
};

const ISO_NON_USD = Object.keys(CURRENCIES).filter((c) => c !== 'USD');
const NUM = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?`;
const SCALE = String.raw`[Mm][Ii][Ll][Ll][Ii][Oo][Nn]|[Bb][Ii][Ll][Ll][Ii][Oo][Nn]|[Bb][Nn]|[MmKk]`;
const SYM_PRE = String.raw`[€£¥￥₪₹₩₱฿]`;
const DOL_PRE = String.raw`(?:AU|CA|HK|SG|NZ|MX|[ACSR])\$`;
const ISO_PRE = `(?:${ISO_NON_USD.join('|')})`;

// Strict prose money pattern: only unambiguous symbols, prefixed dollar signs (not US$), or explicit uppercase
// ISO-4217 codes followed by whitespace and digits, with optional scale words (million, billion, bn, m, k).
// Kept case-sensitive ('g') so ISO codes never match English words ("try 25"); scale words match case-insensitively.
const PROSE_RE = new RegExp(
  `(?:(?<![A-Za-z0-9])(${DOL_PRE})[ \\u00a0]?|(${SYM_PRE})[ \\u00a0]?|\\b(${ISO_PRE})[ \\u00a0]+)(${NUM})(?:[ \\u00a0]?(${SCALE})(?![A-Za-z0-9]))?(?:([–-])(?:(${DOL_PRE}|${SYM_PRE})[ \\u00a0]?|(${ISO_PRE})[ \\u00a0]+)?(${NUM})(?:[ \\u00a0]?(${SCALE})(?![A-Za-z0-9]))?)?(?![\\dA-Za-z])`,
  'g',
);

// Immediately following static parenthetical USD estimate, e.g. " (about $1,300)" or " (roughly $1.3 million)".
// Only matches strict parenthetical conversions with no extra commentary so prices like "or about $13,290 at a US retailer" stay intact.
const STATIC_SCALE = String.raw`(?:[ \u00a0]?(?:million|billion|bn|m|k)(?![A-Za-z0-9]))?`;
const STATIC_USD_AFTER = new RegExp(
  `^[ \\u00a0]*\\((?:about|roughly|approx\\.?)[ \\u00a0]+\\$[\\d,]+(?:\\.\\d{1,2})?${STATIC_SCALE}(?:[–-]\\$?[\\d,]+(?:\\.\\d{1,2})?${STATIC_SCALE})?\\)`,
  'i',
);
const LEADING_STATIC_USD = new RegExp(
  `^([ \\u00a0]*\\((?:about|roughly|approx\\.?)[ \\u00a0]+\\$[\\d,]+(?:\\.\\d{1,2})?${STATIC_SCALE}(?:[–-]\\$?[\\d,]+(?:\\.\\d{1,2})?${STATIC_SCALE})?\\)[ \\u00a0]*)`,
  'i',
);
const APPROX_SPLIT = /( \(≈[\s\u00a0]\$[\d,.]+(?: (?:million|billion))?(?:–\$?[\d,.]+(?: (?:million|billion))?)?\))/g;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const parseNum = (s) => Number(String(s).replace(/,/g, ''));
const scaleMult = (s) => {
  if (!s) return 1;
  const lc = s.toLowerCase();
  if (lc === 'k') return 1e3;
  if (lc === 'm' || lc === 'million') return 1e6;
  if (lc === 'bn' || lc === 'billion') return 1e9;
  return 1;
};
const cleanNum = (n) => Math.round(n * 100) / 100;

function parseDateUtc(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || '');
  if (!m) return NaN;
  const y = +m[1], mo = +m[2], d = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, d, 23, 59, 59));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return NaN;
  return dt.getTime();
}

/** True when ratesData is structurally valid and within MAX_AGE_DAYS of its ECB date. */
export function isFreshRates(data, now = Date.now()) {
  if (!data || typeof data !== 'object' || data.to !== 'USD' || !data.rates || typeof data.rates !== 'object') return false;
  const ts = parseDateUtc(data.date);
  if (!Number.isFinite(ts)) return false;
  if (now - ts > MAX_AGE_DAYS * DAY_MS) return false;
  return true;
}

/** Rounds a US dollar amount sensibly for display: $1 under $1,000; $10 up to $20,000; $100 up to $100,000; $1,000 up to $1,000,000; 3 sig figs above. */
export function roundUsd(n) {
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n < 1000) return Math.max(1, Math.round(n));
  if (n < 20000) return Math.round(n / 10) * 10;
  if (n < 100000) return Math.round(n / 100) * 100;
  if (n < 1e6) return Math.round(n / 1000) * 1000;
  const mag = 10 ** (Math.floor(Math.log10(n)) - 2);
  return Math.round(n / mag) * mag;
}

/** Converts an amount in `currency` to a rounded USD integer, or null if USD, unknown, invalid, or stale. */
export function toUsd(amount, currency, ratesData = active) {
  if (!currency || currency === 'USD') return null;
  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (!ratesData || !ratesData.rates) return null;
  const rate = ratesData.rates[currency];
  if (!Number.isFinite(rate) || rate <= 0) return null;
  return roundUsd(amount * rate);
}

function scaledParts(usd) {
  if (usd >= 1e9) return { num: (usd / 1e9).toLocaleString('en-US', { maximumFractionDigits: 2 }), unit: 'billion' };
  if (usd >= 1e6) return { num: (usd / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2 }), unit: 'million' };
  return { num: usd.toLocaleString('en-US'), unit: '' };
}

/** Formats an approximate USD conversion ("≈ $8,090", "≈ $2,450–6,720", or "≈ $1.28 million"), or '' if unavailable. */
export function formatApprox(low, high, currency, ratesData = active) {
  const a = toUsd(low, currency, ratesData);
  if (a == null) return '';
  const b = high != null && high !== low ? toUsd(high, currency, ratesData) : a;
  if (b == null) return '';
  const pa = scaledParts(a);
  if (a === b) return `≈\u00a0$${pa.num}${pa.unit ? ` ${pa.unit}` : ''}`;
  const pb = scaledParts(b);
  if (pa.unit === pb.unit) return `≈\u00a0$${pa.num}–${pb.num}${pa.unit ? ` ${pa.unit}` : ''}`;
  return `≈\u00a0$${pa.num}${pa.unit ? ` ${pa.unit}` : ''}–$${pb.num}${pb.unit ? ` ${pb.unit}` : ''}`;
}

/** Formats "2026-12-24" as "Dec 24, 2026". */
export function rateDateLabel(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || '');
  if (!m) return '';
  return `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}`;
}

/** Hover tooltip text for a live dollar figure. */
export function rateTitle(ratesData = active) {
  const d = ratesData && rateDateLabel(ratesData.date);
  return d ? `Calculated from ECB euro rates, ${d}` : '';
}

/** Quiet single-line disclosure for pages with prose/list prices. */
export function rateNote(ratesData = active) {
  const d = ratesData && rateDateLabel(ratesData.date);
  return d ? `Dollar figures in parentheses are approximate, calculated from ECB euro rates of ${d}.` : '';
}

/** Quiet single-line disclosure for 3D watch price details. */
export function rateNoteShort(ratesData = active) {
  const d = ratesData && rateDateLabel(ratesData.date);
  return d ? `Dollar figures are calculated from ECB euro rates of ${d}.` : '';
}

/** Finds every unambiguous non-USD money amount (or range, including million/billion/m/bn/k scales) in plain text. */
export function parseProsePrices(text) {
  if (typeof text !== 'string' || !text) return [];
  const out = [];
  PROSE_RE.lastIndex = 0;
  let m;
  while ((m = PROSE_RE.exec(text)) !== null) {
    const [, dolPre, symPre, isoPre, loStr, loScale, dash, hiPreSym, hiPreIso, hiStr, hiScale] = m;
    const currency = isoPre || PREFIX_TO_CODE[dolPre || symPre];
    if (!currency || currency === 'USD') continue;
    const loBase = parseNum(loStr);
    if (!Number.isFinite(loBase) || loBase <= 0) continue;

    const loMult = scaleMult(loScale);
    let low = cleanNum(loBase * loMult);
    let end = m.index + m[0].length;
    let high = low;

    if (dash && hiStr) {
      const hiCur = hiPreIso || (hiPreSym ? PREFIX_TO_CODE[hiPreSym] : currency);
      const hiBase = parseNum(hiStr);
      const hiMult = scaleMult(hiScale);
      let candLow = low;
      let candHigh = NaN;
      if (hiCur === currency && Number.isFinite(hiBase) && hiBase > 0) {
        if (!loScale && hiScale) {
          // Shared trailing scale word: "€1.2–1.5 million" or "£500–800k"; also handle "€800–1.2k".
          candLow = loBase <= hiBase ? cleanNum(loBase * hiMult) : loBase;
          candHigh = cleanNum(hiBase * hiMult);
        } else {
          candHigh = cleanNum(hiBase * hiMult);
        }
      }
      if (Number.isFinite(candHigh) && candHigh >= candLow) {
        low = candLow;
        high = candHigh;
      } else {
        // Not a valid same-currency ascending range: keep only the first figure.
        end = m.index + m[0].indexOf(dash);
      }
    }

    let oldStart = null, oldEnd = null;
    const after = text.slice(end);
    const oldMatch = STATIC_USD_AFTER.exec(after);
    if (oldMatch) {
      oldStart = end;
      oldEnd = end + oldMatch[0].length;
      PROSE_RE.lastIndex = oldEnd;
    } else if (end < m.index + m[0].length) {
      PROSE_RE.lastIndex = end;
    }

    out.push({ start: m.index, end, raw: text.slice(m.index, end), currency, low, high, oldStart, oldEnd });
  }
  return out;
}

/** Parses a static HTML data-price attribute such as "EUR 1200", "EUR 1.2 million", or "JPY 396000-1089000". */
export function parseDataPrice(attr) {
  const m = new RegExp(
    `^([A-Z]{3})\\s+(\\d+(?:\\.\\d{1,2})?)(?:\\s?(${SCALE}))?(?:[–-](\\d+(?:\\.\\d{1,2})?)(?:\\s?(${SCALE}))?)?$`,
  ).exec(String(attr || '').trim());
  if (!m) return null;
  const currency = m[1];
  if (!CURRENCIES[currency] || currency === 'USD') return null;
  const loBase = Number(m[2]), loScale = m[3] || '';
  if (!(Number.isFinite(loBase) && loBase > 0)) return null;
  let low = cleanNum(loBase * scaleMult(loScale)), high = low;
  if (m[4]) {
    const hiBase = Number(m[4]), hiScale = m[5] || '';
    if (!(Number.isFinite(hiBase) && hiBase > 0)) return null;
    const hiMult = scaleMult(hiScale);
    low = !loScale && hiScale && loBase <= hiBase ? cleanNum(loBase * hiMult) : low;
    high = cleanNum(hiBase * hiMult);
  }
  if (!(Number.isFinite(high) && high >= low)) return null;
  return { currency, low, high };
}

// ---- Runtime state (browser only; never runs in Node unless startRates() is called).
let active = null;
let asked = null;

export const getRates = () => active;

function siteBase() {
  if (typeof window === 'undefined') return '/';
  return window.WBM_BASE || new URL((document.documentElement.dataset.root || '') || './', location.href).pathname;
}

function spanText(low, high, currency) {
  const a = formatApprox(low, high, currency, active);
  return a ? ` (${a})` : '';
}

function makeUsdSpan(low, high, currency) {
  const s = document.createElement('span');
  s.className = 'usd';
  s.dataset.cur = currency;
  s.dataset.lo = String(low);
  if (high !== low) s.dataset.hi = String(high);
  const txt = spanText(low, high, currency);
  if (txt) {
    s.textContent = txt;
    s.title = rateTitle(active);
  }
  return s;
}

function spanHtml(low, high, currency) {
  const txt = spanText(low, high, currency);
  const hiAttr = high !== low ? ` data-hi="${high}"` : '';
  const titleAttr = txt ? ` title="${esc(rateTitle(active))}"` : '';
  return `<span class="usd" data-cur="${currency}" data-lo="${low}"${hiAttr}${titleAttr}>${esc(txt)}</span>`;
}

/** Escapes plain text to HTML and inserts live USD spans beside every non-USD price. */
export function usdHtml(text) {
  const s = String(text ?? '');
  const hits = parseProsePrices(s);
  if (!hits.length) return esc(s);
  let out = '', at = 0;
  for (const h of hits) {
    out += esc(s.slice(at, h.end)) + spanHtml(h.low, h.high, h.currency);
    if (h.oldStart != null) {
      out += `<span class="usd-old">${esc(s.slice(h.oldStart, h.oldEnd))}</span>`;
      at = h.oldEnd;
    } else {
      at = h.end;
    }
  }
  return out + esc(s.slice(at));
}

/** Formats a pick's priceNote HTML, hiding a leading static "(about $...)" when the paired price is non-USD and live rates are active. */
export function usdPriceNoteHtml(note, priceHasForeign) {
  const s = String(note ?? '').trim();
  if (!s) return '';
  if (priceHasForeign) {
    const m = LEADING_STATIC_USD.exec(s);
    if (m) return `<span class="usd-old">${esc(m[1])}</span>${usdHtml(s.slice(m[1].length))}`;
  }
  return usdHtml(s);
}

/** Turns plain text into an array of Text and <span class="usd"> DOM nodes. */
export function usdNodes(text) {
  const s = String(text ?? '');
  const hits = parseProsePrices(s);
  if (!hits.length) return [document.createTextNode(s)];
  const nodes = [];
  let at = 0;
  for (const h of hits) {
    if (h.end > at) nodes.push(document.createTextNode(s.slice(at, h.end)));
    nodes.push(makeUsdSpan(h.low, h.high, h.currency));
    if (h.oldStart != null) {
      const old = document.createElement('span');
      old.className = 'usd-old';
      old.textContent = s.slice(h.oldStart, h.oldEnd);
      nodes.push(old);
      at = h.oldEnd;
    } else {
      at = h.end;
    }
  }
  if (at < s.length) nodes.push(document.createTextNode(s.slice(at)));
  return nodes;
}

/** Splits a formatted price string into DOM nodes, wrapping any " (≈ $...)" suffix in <span class="usd"> with hover tooltip. */
export function decorateNodes(text) {
  const s = String(text ?? '');
  if (!APPROX_SPLIT.test(s)) {
    APPROX_SPLIT.lastIndex = 0;
    return [document.createTextNode(s)];
  }
  APPROX_SPLIT.lastIndex = 0;
  const parts = s.split(APPROX_SPLIT);
  const t = rateTitle(active);
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (!p) continue;
    if (i % 2 === 1) {
      const sp = document.createElement('span');
      sp.className = 'usd';
      sp.textContent = p;
      if (t) sp.title = t;
      out.push(sp);
    } else {
      out.push(document.createTextNode(p));
    }
  }
  return out;
}

/** Sets `el`'s content from a formatted price string, wrapping any " (≈ $...)" suffix in <span class="usd"> with hover tooltip. */
export function decorateText(el, text) {
  const s = String(text ?? '');
  if (!APPROX_SPLIT.test(s)) {
    APPROX_SPLIT.lastIndex = 0;
    if (el.childNodes.length !== 1 || el.firstChild.nodeType !== 3 || el.textContent !== s) el.textContent = s;
    return;
  }
  APPROX_SPLIT.lastIndex = 0;
  el.replaceChildren(...decorateNodes(s));
}

/** Updates every .usd[data-cur], static [data-price], and .rates-note element under root. */
export function refreshDom(root = document) {
  if (typeof document === 'undefined') return;
  const t = rateTitle(active);
  for (const el of root.querySelectorAll('[data-price]')) {
    const parsed = parseDataPrice(el.dataset.price);
    if (!parsed) continue;
    let sp = el.querySelector(':scope > .usd[data-cur]');
    if (!sp) {
      sp = makeUsdSpan(parsed.low, parsed.high, parsed.currency);
      el.append(sp);
    }
  }
  for (const sp of root.querySelectorAll('.usd[data-cur]')) {
    const lo = Number(sp.dataset.lo);
    const hi = sp.dataset.hi != null ? Number(sp.dataset.hi) : lo;
    const txt = spanText(lo, hi, sp.dataset.cur);
    if (sp.textContent !== txt) sp.textContent = txt;
    if (txt && t) sp.title = t;
    else sp.removeAttribute('title');
  }
  const note = rateNote(active);
  for (const el of root.querySelectorAll('.rates-note')) {
    el.textContent = note;
    el.hidden = !note;
  }
}

/** Ensures one quiet rate-date line exists after `anchor`, visible only when live rates are loaded. */
export function showRateNote(anchor) {
  if (!anchor || typeof document === 'undefined') return null;
  let el = anchor.parentNode && anchor.parentNode.querySelector('.rates-note');
  if (!el) {
    el = document.createElement('p');
    el.className = 'rates-note';
    anchor.after(el);
  }
  const note = rateNote(active);
  el.textContent = note;
  el.hidden = !note;
  return el;
}

function expose() {
  if (typeof window === 'undefined') return;
  window.WBMUsd = {
    get rates() { return active; },
    get date() { return active ? active.date : ''; },
    get title() { return rateTitle(active); },
    get note() { return rateNote(active); },
    get shortNote() { return rateNoteShort(active); },
    format: (low, high, cur) => formatApprox(low, high, cur, active),
    html: usdHtml,
    nodes: usdNodes,
    decorate: decorateText,
    decorateNodes,
    refresh: refreshDom,
  };
}

/** Fetches data/rates.json once, validates freshness, updates the page, and resolves to the active rates or null. Never rejects. */
export function startRates() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  expose();
  if (asked) return asked;
  asked = fetch(`${siteBase()}data/rates.json`, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      active = isFreshRates(data) ? data : null;
      document.documentElement.classList.toggle('has-usd', !!active);
      expose();
      refreshDom();
      document.dispatchEvent(new Event('wbm-rates'));
      return active;
    })
    .catch(() => {
      active = null;
      document.documentElement.classList.remove('has-usd');
      expose();
      refreshDom();
      return null;
    });
  return asked;
}
