#!/usr/bin/env node
// Refreshes site/data/rates.json from the European Central Bank's daily reference rates (no key, no account).
//
// Usage:
//   node tools/fetch-rates.mjs [--out site/data/rates.json] [--fallback site/data/rates.json] [--url URL] [--strict]
//
// Fail-safe by default: if the ECB feed cannot be fetched or does not parse cleanly, the existing file stays intact
// (or --fallback is copied if --out does not exist yet) and the command exits 0 so deploys never break.
// Pass --strict to exit 1 on failure.
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ECB_URL = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';
export const SOURCE_NAME = 'European Central Bank';
const REQUIRED = ['AUD', 'CAD', 'CHF', 'EUR', 'GBP', 'HKD', 'JPY', 'SGD'];
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = path.join(ROOT, 'site', 'data', 'rates.json');

const sig = (n) => Number(n.toPrecision(7));

function validDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

/** Parses the ECB eurofxref-daily.xml feed into { source, url, date, fetched, to: 'USD', rates }.
 *  Each entry in rates is the value of 1 unit of that currency in US dollars (usd = amount * rates[code]). */
export function parseEcbXml(xml, url = ECB_URL, now = new Date()) {
  if (typeof xml !== 'string' || !xml.includes('<Cube')) throw new Error('response is not ECB XML');
  const timeMatch = /<Cube\b[^>]*\btime=['"](\d{4}-\d{2}-\d{2})['"]/.exec(xml);
  if (!timeMatch || !validDate(timeMatch[1])) throw new Error('missing or invalid ECB date');
  const date = timeMatch[1];

  const perEur = {};
  for (const m of xml.matchAll(/<Cube\b([^>]+?)\/?>/g)) {
    const attrs = m[1];
    const c = /\bcurrency=['"]([A-Z]{3})['"]/.exec(attrs);
    const r = /\brate=['"]([0-9]+(?:\.[0-9]+)?)['"]/.exec(attrs);
    if (!c || !r) continue;
    const val = Number(r[1]);
    if (!Number.isFinite(val) || val <= 0) throw new Error(`invalid rate for ${c[1]}: ${r[1]}`);
    perEur[c[1]] = val;
  }

  const usdPerEur = perEur.USD;
  if (!Number.isFinite(usdPerEur) || usdPerEur <= 0) throw new Error('ECB feed is missing USD rate');

  const raw = { EUR: sig(usdPerEur) };
  for (const [code, rate] of Object.entries(perEur)) {
    if (code === 'USD') continue;
    raw[code] = sig(usdPerEur / rate);
  }
  for (const code of REQUIRED) {
    if (!(Number.isFinite(raw[code]) && raw[code] > 0)) throw new Error(`ECB feed is missing required currency ${code}`);
  }

  const rates = Object.fromEntries(Object.entries(raw).sort(([a], [b]) => a.localeCompare(b)));
  return {
    source: SOURCE_NAME,
    url,
    date,
    fetched: now.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    to: 'USD',
    rates,
  };
}

function readExisting(p) {
  if (!existsSync(p)) return null;
  try {
    const o = JSON.parse(readFileSync(p, 'utf8'));
    if (o && o.to === 'USD' && validDate(o.date) && o.rates && typeof o.rates === 'object') return o;
  } catch { /* unreadable */ }
  return null;
}

function writeAtomic(outPath, payload) {
  mkdirSync(path.dirname(outPath), { recursive: true });
  const tmp = `${outPath}.tmp.${process.pid}.${Date.now()}`;
  try {
    writeFileSync(tmp, `${JSON.stringify(payload, null, 1)}\n`);
    renameSync(tmp, outPath);
  } catch (err) {
    try { rmSync(tmp, { force: true }); } catch { /* ignore */ }
    throw err;
  }
}

export async function fetchRates({
  url = ECB_URL,
  outPath = DEFAULT_OUT,
  fallbackPath = null,
  timeoutMs = 10000,
  quiet = false,
} = {}) {
  const existing = readExisting(outPath) || (fallbackPath ? readExisting(fallbackPath) : null);
  try {
    const res = await fetch(url, {
      headers: { accept: 'application/xml, text/xml;q=0.9, */*;q=0.1' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    const xml = await res.text();
    const data = parseEcbXml(xml, url);

    if (existing && existing.date > data.date) {
      if (!quiet) console.warn(`rates: ECB feed date ${data.date} is older than existing ${existing.date}; keeping existing file`);
      if (!existsSync(outPath) && fallbackPath && existsSync(fallbackPath)) {
        mkdirSync(path.dirname(outPath), { recursive: true });
        copyFileSync(fallbackPath, outPath);
      }
      return { ok: true, kept: true, date: existing.date, count: Object.keys(existing.rates).length };
    }

    writeAtomic(outPath, data);
    if (!quiet) console.log(`wrote ${path.relative(ROOT, outPath) || outPath}: ${Object.keys(data.rates).length} currencies, ECB date ${data.date}`);
    return { ok: true, kept: false, date: data.date, count: Object.keys(data.rates).length };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    if (!existsSync(outPath) && fallbackPath && existsSync(fallbackPath)) {
      mkdirSync(path.dirname(outPath), { recursive: true });
      copyFileSync(fallbackPath, outPath);
    }
    if (!quiet) console.warn(`rates: could not refresh from ${url} (${reason}); keeping last good file`);
    return { ok: false, kept: existsSync(outPath), reason };
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let url = ECB_URL, outPath = DEFAULT_OUT, fallbackPath = null, strict = false, timeoutMs = 10000;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--url') url = args[++i] || '';
    else if (a === '--out') outPath = path.resolve(args[++i] || '');
    else if (a === '--fallback') fallbackPath = path.resolve(args[++i] || '');
    else if (a === '--timeout') timeoutMs = Number(args[++i]) || 10000;
    else if (a === '--strict') strict = true;
    else if (a === '--help' || a === '-h') {
      console.log('usage: node tools/fetch-rates.mjs [--out FILE] [--fallback FILE] [--url URL] [--timeout MS] [--strict]');
      process.exit(0);
    } else {
      console.error(`unknown option: ${a}`);
      process.exit(2);
    }
  }
  const result = await fetchRates({ url, outPath, fallbackPath, timeoutMs });
  if (!result.ok && strict) process.exit(1);
}
