#!/usr/bin/env node
// Prints the price of every 3D watch and every version of it as a Markdown table, with its source and date, then its grey
// market and used figures, and how many are not known:  node tools/watch-prices.mjs > prices.md
// It reads what the page reads (site/data/watch-list.json), so run node tools/data.mjs first.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const site = path.resolve(import.meta.dirname, '..', 'site');
const { makePrices } = await import(path.join(site, 'js', 'watch-prices.js'));
const list = JSON.parse(readFileSync(path.join(site, 'data', 'watch-list.json'), 'utf8')), P = makePrices(list);
const w = { window: {} };
vm.runInNewContext(readFileSync(path.join(site, 'watches.js'), 'utf8'), w);

const link = (source, url) => (url ? `[${source}](${url})` : '');
const cell = (text) => String(text || '').replace(/\|/g, '\\|');
const count = { versions: 0, unknown: 0, by: {} }, unknown = [], prices = [], market = [];
for (const { id, name } of w.window.WBMWatches) {
  const x = list[id];
  for (const [key, e] of Object.entries(x.prices || { [x.choices ? 'every version' : '']: x.price })) {
    count.versions++;
    const kind = e.state || e.by;
    count.by[kind] = (count.by[kind] || 0) + 1;
    if (e.state === 'unknown') { count.unknown++; unknown.push(`${name}${key ? `, ${key}` : ''}`); }
    prices.push(`| ${cell(name)} | ${key} | ${P.short(id, { ref: key })} | ${kind} | ${link(e.source, e.url)} | ${e.date} | ${cell(e.note || e.every)} |`);
  }
  for (const g of x.market || [{}]) {
    const say = (m) => (!m ? ['not looked up', '', ''] : m.state ? [m.state === 'thin' ? 'not enough sales to say' : 'no figure found', '', m.date]
      : [`${m.currency || '$'}${m.currency ? ' ' : ''}${m.low.toLocaleString('en-US')}${m.high === m.low ? '' : ` to ${m.high.toLocaleString('en-US')}`} ${m.basis}${m.count ? ` (${m.count})` : ''}`, link(m.source, m.url), m.date]);
    market.push(`| ${cell(name)} | ${cell(g.for)} | ${[...say(g.grey), ...say(g.used)].join(' | ')} |`);
  }
}
console.log(`# What the 3D watches cost

${w.window.WBMWatches.length} watches, ${count.versions} versions with an entry of their own: ${Object.entries(count.by).map(([k, n]) => `${n} ${k}`).join(', ')}.
Not known: ${count.unknown}${unknown.length ? ` (${unknown.join('; ')})` : ''}.

## List prices

| Watch | Version | Price | Whose figure | Source | Date | Note |
|---|---|---|---|---|---|---|
${prices.join('\n')}

## Grey market and used

The number in brackets is how many listings or sales the figure stands on, where that was counted.

| Watch | Versions it is for | Grey market | Source | Date | Used | Source | Date |
|---|---|---|---|---|---|---|---|
${market.join('\n')}`);
