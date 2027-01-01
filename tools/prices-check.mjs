#!/usr/bin/env node
// Checks that site/data/rates.json is valid and that every non-USD money amount in site data and static pages
// will be picked up by site/js/usd.js. Wired into tools/data.mjs (--check and default runs).
//
// Standalone usage:
//   node tools/prices-check.mjs             check and exit 1 on any problem
//   node tools/prices-check.mjs --inventory print the count table of non-USD prices by source and currency
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURRENCIES, formatApprox, parseDataPrice, parseProsePrices, usdHtml } from '../site/js/usd.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'site');

// Broad detector for ANY non-USD currency amount in text (symbols, prefixed $, uppercase ISO codes next to digits,
// lowercase common codes, suffix symbols/codes, spelled-out currency words next to digits). Deliberately broader than
// parseProsePrices so unusual or unsupported formats fail the check rather than slipping silently past.
const D = String.raw`\d+(?:,\d{3})*(?:\.\d+)?`;
const ISO_ANY = 'CHF|EUR|GBP|JPY|AUD|CAD|SGD|HKD|NZD|SEK|NOK|DKK|CNY|RMB|KRW|INR|PLN|CZK|HUF|BRL|MXN|ZAR|TRY|AED|SAR|QAR|THB|TWD|MYR|IDR|PHP|ILS|ISK|RON|BGN|RUB|UAH';
const ISO_LOWER_SAFE = 'chf|eur|gbp|jpy|aud|cad|sgd|hkd|nzd|sek|nok|dkk|cny|rmb|krw|inr|pln|czk|huf|brl|mxn|zar|aed|sar|qar|thb|twd|myr|idr|php|ils|isk|bgn|rub|uah';
const SUSPECT_MONEY = new RegExp([
  String.raw`(?<![A-Za-z0-9])(?:AU|CA|HK|SG|NZ|NT|MX|TW|CN|[ACSHRN])\$\s?${D}`,
  String.raw`[£€¥￥₹₩₽₺₴₪฿₫₱₦]\s?${D}`,
  String.raw`\b(?:${ISO_ANY}|SFr\.?|Fr\.)\s+${D}`,
  String.raw`\b(?:${ISO_LOWER_SAFE})\s+${D}`,
  String.raw`\b${D}\s*(?:[£€¥￥₹₩₽₺₴₪฿₫₱₦]|(?:${ISO_ANY}|kr\.?|zł|Kč)\b)`,
  String.raw`\b${D}(?:\s*(?:million|billion|bn|m|k))?\s+(?:[Ee]uros?|[Pp]ounds?|[Ff]rancs?|[Yy]en|[Kk]ronor|[Kk]roner|[Ww]on|[Yy]uan|[Rr]upees?|[Rr]inggit|[Bb]aht|[Dd]irhams?|[Pp]esos?|[Rr]eais|[Zz]loty|[Kk]oruna|[Ff]orints?|[Ss]hekels?|[Ll]ira|[Rr]and)\b`,
].join('|'), 'g');

// Exact non-price phrases that look like money to SUSPECT_MONEY but are NOT prices (slide-rule math tutorial
// examples at a fixed 1.10 rate, and the English past-tense verb "won" after a model number).
const NOT_PRICES = [
  { where: 'picks.json:functions.sliderule.how', match: '10 euros' },
  { where: 'picks.json:functions.sliderule.eg', match: '50 euros' },
  { where: 'brands.json:why.Kudoke', match: '2 won' },
  { where: 'js/lab/sliderule.js', match: '50 euros' },
  { where: 'js/lab/sliderule.js', match: '10 euros' },
];

const isAllowed = (where, match) => NOT_PRICES.some((a) => where === a.where && match.toLowerCase() === a.match.toLowerCase());

function validDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

function checkText(text, where, rateSet, bad, inventory) {
  const parsed = parseProsePrices(text);
  for (const h of parsed) {
    if (!rateSet.has(h.currency)) bad(`${where}: currency ${h.currency} (${h.raw}) is missing from site/data/rates.json`);
    inventory.push({ where, currency: h.currency, raw: h.raw, kind: 'prose' });
  }
  SUSPECT_MONEY.lastIndex = 0;
  let m;
  while ((m = SUSPECT_MONEY.exec(text)) !== null) {
    const start = m.index, end = start + m[0].length;
    if (isAllowed(where, m[0])) continue;
    const covered = parsed.some((h) => start >= h.start && end <= h.end);
    if (!covered) {
      bad(`${where}: non-USD amount "${m[0]}" will not be converted by site/js/usd.js (write as an unambiguous symbol or ISO code, e.g. EUR/GBP/CHF/JPY/HK$/S$/A$/CA$, or add the currency)`);
    }
  }
}

function walkJson(val, file, at, rateSet, bad, inventory) {
  if (typeof val === 'string') {
    checkText(val, `${file}:${at}`, rateSet, bad, inventory);
  } else if (Array.isArray(val)) {
    val.forEach((x, i) => walkJson(x, file, `${at}[${i}]`, rateSet, bad, inventory));
  } else if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      if (['url', 'site', 'model_url', 'pic', 'img', 'source'].includes(k)) continue;
      walkJson(v, file, at ? `${at}.${k}` : k, rateSet, bad, inventory);
    }
  }
}

function checkScaleWords(bad) {
  const sample = { to: 'USD', date: '2026-12-24', rates: { EUR: 1.0688, GBP: 1.2782, CHF: 1.1566, JPY: 0.0061717 } };
  const cases = [
    ['€1.2 million', '€1.2 million', 1_200_000, 1_200_000, '≈\u00a0$1.28 million'],
    ['£2 billion', '£2 billion', 2_000_000_000, 2_000_000_000, '≈\u00a0$2.56 billion'],
    ['CHF 1.5m', 'CHF 1.5m', 1_500_000, 1_500_000, '≈\u00a0$1.73 million'],
    ['€2.5bn', '€2.5bn', 2_500_000_000, 2_500_000_000, '≈\u00a0$2.67 billion'],
    ['£50k', '£50k', 50_000, 50_000, '≈\u00a0$63,900'],
    ['€500k', '€500k', 500_000, 500_000, '≈\u00a0$534,000'],
    ['€1.2–1.5 million', '€1.2–1.5 million', 1_200_000, 1_500_000, '≈\u00a0$1.28–1.6 million'],
    ['€500k–1.2m', '€500k–1.2m', 500_000, 1_200_000, '≈\u00a0$534,000–$1.28 million'],
    ['CHF 2,300 more than the DecaFlux', 'CHF 2,300', 2_300, 2_300, '≈\u00a0$2,660'],
  ];
  for (const [text, raw, low, high, want] of cases) {
    const hits = parseProsePrices(text);
    if (hits.length !== 1 || hits[0].raw !== raw || hits[0].low !== low || hits[0].high !== high) {
      bad(`usd.js scale-word self-test failed on ${JSON.stringify(text)}: got ${JSON.stringify(hits)}`);
      continue;
    }
    const got = formatApprox(hits[0].low, hits[0].high, hits[0].currency, sample);
    if (got !== want) bad(`usd.js scale-word format failed on ${JSON.stringify(text)}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
    const html = usdHtml(text);
    if (!html.includes(`${raw}<span class="usd"`)) {
      bad(`usd.js usdHtml placed span in wrong position for ${JSON.stringify(text)}: ${html}`);
    }
  }
}

export function checkPrices(bad = (msg) => { throw new Error(msg); }) {
  const inventory = [];
  checkScaleWords(bad);

  // 1. Validate site/data/rates.json
  const ratesPath = path.join(SITE, 'data', 'rates.json');
  const rateSet = new Set();
  if (!existsSync(ratesPath)) {
    bad('site/data/rates.json is missing: run node tools/fetch-rates.mjs');
  } else {
    let ratesData;
    try {
      ratesData = JSON.parse(readFileSync(ratesPath, 'utf8'));
    } catch (err) {
      bad(`site/data/rates.json is not valid JSON: ${err.message}`);
    }
    if (ratesData) {
      if (ratesData.to !== 'USD') bad('site/data/rates.json: "to" must be "USD"');
      if (!validDate(ratesData.date)) bad(`site/data/rates.json: invalid date ${JSON.stringify(ratesData.date)}`);
      if (!ratesData.source || !/^https:\/\//.test(ratesData.url || '')) bad('site/data/rates.json: needs source and https url');
      if (!ratesData.rates || typeof ratesData.rates !== 'object' || !Object.keys(ratesData.rates).length) {
        bad('site/data/rates.json: rates table is missing or empty');
      } else {
        for (const [code, val] of Object.entries(ratesData.rates)) {
          if (!/^[A-Z]{3}$/.test(code) || code === 'USD') bad(`site/data/rates.json: unexpected currency key "${code}"`);
          else if (!(typeof val === 'number' && Number.isFinite(val) && val > 0)) bad(`site/data/rates.json: invalid rate for ${code}`);
          else rateSet.add(code);
        }
      }
    }
  }

  // 2. Structured watch-prices.json entries + free-text notes
  const wp = JSON.parse(readFileSync(path.join(SITE, 'data', 'watch-prices.json'), 'utf8'));
  for (const [id, entry] of Object.entries(wp)) {
    if (entry.same) continue;
    const list = entry.versions ? Object.entries(entry.versions) : [['', entry]];
    for (const [k, e] of list) {
      const at = `watch-prices.json:${id}${k ? `.${k}` : ''}`;
      if (e.currency && e.currency !== 'USD') {
        if (!CURRENCIES[e.currency]) bad(`${at}: currency "${e.currency}" is not in CURRENCIES in site/js/usd.js`);
        if (!rateSet.has(e.currency)) bad(`${at}: currency "${e.currency}" is missing from site/data/rates.json`);
        if (e.amount) inventory.push({ where: at, currency: e.currency, raw: `${e.currency} ${e.amount}`, kind: 'structured' });
      }
      if (e.note) checkText(e.note, `${at}.note`, rateSet, bad, inventory);
      if (e.every) checkText(e.every, `${at}.every`, rateSet, bad, inventory);
    }
    for (const [mi, g] of (entry.market || []).entries()) {
      if (g.for) checkText(g.for, `watch-prices.json:${id}.market[${mi}].for`, rateSet, bad, inventory);
      for (const side of ['grey', 'used']) {
        const m = g[side];
        if (!m) continue;
        const at = `watch-prices.json:${id}.market[${mi}].${side}`;
        if (m.currency && m.currency !== 'USD') {
          if (!CURRENCIES[m.currency]) bad(`${at}: currency "${m.currency}" is not in CURRENCIES in site/js/usd.js`);
          if (!rateSet.has(m.currency)) bad(`${at}: currency "${m.currency}" is missing from site/data/rates.json`);
          if (m.low) inventory.push({ where: at, currency: m.currency, raw: `${m.currency} ${m.low}-${m.high}`, kind: 'market' });
        }
      }
    }
  }

  // 3. Prose across all other hand-edited JSON data files
  for (const file of ['brands.json', 'picks.json', 'models.json', 'releases.json', 'benchmarks.json', 'movements.json', 'steel.json', 'projects.json']) {
    const obj = JSON.parse(readFileSync(path.join(SITE, 'data', file), 'utf8'));
    walkJson(obj, file, '', rateSet, bad, inventory);
  }

  // 4. Static HTML pages: every non-USD amount must carry data-price="CUR AMOUNT"
  const htmlPages = [
    'index.html', '404.html', 'how-to-buy/index.html', 'picks/index.html',
    'common-complications/index.html', 'brands/index.html', 'map/index.html',
    'headquarters/index.html', 'benchmarks/index.html', 'side-projects/index.html', 'legal/index.html',
  ];
  for (const rel of htmlPages) {
    const full = path.join(SITE, rel);
    if (!existsSync(full)) continue;
    const html = readFileSync(full, 'utf8');
    const bodyIdx = html.indexOf('<body');
    const body = bodyIdx >= 0 ? html.slice(bodyIdx) : html;
    // Validate every [data-price] element first, then strip them before checking remaining prose.
    for (const m of body.matchAll(/\bdata-price="([^"]*)"/g)) {
      const parsed = parseDataPrice(m[1]);
      if (!parsed) bad(`site/${rel}: invalid data-price="${m[1]}" (expected e.g. "EUR 1200" or "JPY 396000-1089000")`);
      else if (!rateSet.has(parsed.currency)) bad(`site/${rel}: data-price currency ${parsed.currency} is missing from site/data/rates.json`);
      else inventory.push({ where: `site/${rel}`, currency: parsed.currency, raw: m[1], kind: 'html' });
    }
    const stripped = body
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<([a-z0-9]+)\b[^>]*\bdata-price="[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
    SUSPECT_MONEY.lastIndex = 0;
    let m;
    while ((m = SUSPECT_MONEY.exec(stripped)) !== null) {
      if (isAllowed(`site/${rel}`, m[0])) continue;
      bad(`site/${rel}: unmarked non-USD amount "${m[0]}" in HTML (wrap it in <span data-price="CUR AMOUNT">...</span>)`);
    }
  }

  // 5. Lab interactive modules (js/lab/*.js): catch non-USD prices written into working-model copy
  const labDir = path.join(SITE, 'js', 'lab');
  if (existsSync(labDir)) {
    for (const f of readdirSync(labDir).sort()) {
      if (!f.endsWith('.js')) continue;
      const src = readFileSync(path.join(labDir, f), 'utf8');
      for (const s of src.matchAll(/(?:'([^'\\\n]*(?:\\.[^'\\\n]*)*)'|"([^"\\\n]*(?:\\.[^"\\\n]*)*)")/g)) {
        const text = s[1] ?? s[2] ?? '';
        SUSPECT_MONEY.lastIndex = 0;
        let m;
        while ((m = SUSPECT_MONEY.exec(text)) !== null) {
          if (isAllowed(`js/lab/${f}`, m[0])) continue;
          bad(`site/js/lab/${f}: non-USD amount "${m[0]}" in string literal (not wired through site/js/usd.js)`);
        }
      }
    }
  }

  return inventory;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = [];
  const inventory = checkPrices((msg) => problems.push(msg));
  if (process.argv.includes('--inventory')) {
    const byCur = {};
    const bySrc = {};
    for (const x of inventory) {
      const src = x.where.split(':')[0] + (x.kind === 'structured' ? ' (structured)' : x.kind === 'prose' ? ' (prose)' : ` (${x.kind})`);
      byCur[x.currency] = (byCur[x.currency] || 0) + 1;
      bySrc[src] ||= {};
      bySrc[src][x.currency] = (bySrc[src][x.currency] || 0) + 1;
    }
    console.log(`Total non-USD prices: ${inventory.length}`);
    console.log('By currency:', byCur);
    console.log('By source:', JSON.stringify(bySrc, null, 2));
  }
  if (problems.length) {
    for (const p of problems) console.error(p);
    process.exit(1);
  }
  console.log(`prices check ok: ${inventory.length} non-USD prices across ${new Set(inventory.map((x) => x.currency)).size} currencies`);
}
