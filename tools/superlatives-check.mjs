#!/usr/bin/env node
// Recomputes site-relative superlatives in site/data/picks.json from the picks' own specs and prices,
// and fails when a new or edited pick breaks a claim. Called by tools/data.mjs, and runnable directly:
//
//   node tools/superlatives-check.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function usdOf(p) {
  let m = (p.price || '').match(/\$([\d,]+)/);
  if (m) return Number(m[1].replace(/,/g, ''));
  m = (p.priceNote || '').match(/about\s*\$([\d,]+)/i);
  return m ? Number(m[1].replace(/,/g, '')) : null;
}

function thickOf(p) {
  const m = (p.specs?.case || '').match(/([\d.]+)\s*mm\s*thick/i);
  return m ? Number(m[1]) : null;
}

function wrOf(p) {
  const m = (p.specs?.water || '').match(/(\d+)\s*m/i);
  return m ? Number(m[1]) : null;
}

function factsOf(p, whyText) {
  const moveNote = p.specs?.movementNote || '';
  const chips = (p.chips || []).join(' ');
  const text = `${p.why || ''} ${whyText || ''}`;
  const wr = wrOf(p);
  return {
    key: p.key,
    name: `${p.brand} ${p.model}`,
    usd: usdOf(p),
    thick: thickOf(p),
    wr,
    handWound: /^hand-wound/i.test(moveNote),
    auto: /^automatic/i.test(moveNote),
    chrono: /chronograph/i.test(chips) || /chronograph/i.test(moveNote),
    flyback: /flyback/i.test(`${p.model || ''} ${moveNote}`),
    cosc: /cosc|chronometer|metas/i.test(`${moveNote} ${chips}`),
    diver: /\bdive\b|\bdiver\b/i.test(chips) || /\bdive(?:r|\s+watch)\b/i.test(text),
    swiss: /^switzerland\b/i.test(p.origin || ''),
    bronze: /\bbronze\b/i.test(`${p.model || ''} ${p.specs?.case || ''} ${chips}`),
    tough: (p.tags || []).includes('tough'),
    square: /\bsquare\b/i.test(`${chips} ${p.specs?.case || ''}`),
    text,
  };
}

const fmt = (list) => list.map((r) => r.key).join(', ');

/** Check every guarded site-relative superlative in picks.json. Calls bad(msg) for each broken claim. */
export function checkSuperlatives(P, bad) {
  const rows = P.picks.map((p) => factsOf(p, P.why[p.key] || ''));
  const byKey = new Map(rows.map((r) => [r.key, r]));

  const rules = [
    {
      key: 'tissot-seastar-1000-pm80-43-blue',
      claim: 'cheapest Swiss diver here',
      pattern: /cheapest Swiss diver here/i,
      check(me) {
        const cheaper = rows.filter((r) => r.key !== me.key && r.swiss && r.diver && r.usd !== null && r.usd <= me.usd);
        if (cheaper.length) return `is $${me.usd}, not strictly cheaper than Swiss diver(s): ${fmt(cheaper)}`;
      },
    },
    {
      key: 'longines-spirit-flyback-black',
      claim: 'only automatic flyback here',
      pattern: /only automatic flyback here/i,
      check(me) {
        const others = rows.filter((r) => r.key !== me.key && r.auto && r.flyback);
        if (!me.auto || !me.flyback) return 'is not parsed as an automatic flyback';
        if (others.length) return `is no longer the only automatic flyback; also: ${fmt(others)}`;
      },
    },
    {
      key: 'longines-spirit-flyback-black',
      claim: 'only chronometer-certified chronograph under $6,000',
      pattern: /only chronometer-certified chronograph under \$6,000/i,
      check(me) {
        if (!me.cosc || !me.chrono || me.usd === null || me.usd >= 6000) return `is $${me.usd} (must be COSC/METAS chronograph under $6,000)`;
        const others = rows.filter((r) => r.key !== me.key && r.cosc && r.chrono && r.usd !== null && r.usd < 6000);
        if (others.length) return `is no longer alone under $6,000; also: ${fmt(others)}`;
      },
    },
    {
      key: 'laco-bremerhaven-42-5',
      claim: '100m water resistance ties for best of the hand-wound picks',
      pattern: /ties for the best of the hand-wound picks/i,
      check(me) {
        const hw = rows.filter((r) => r.handWound && r.wr !== null);
        const higher = hw.filter((r) => r.wr > me.wr);
        const tied = hw.filter((r) => r.key !== me.key && r.wr === me.wr);
        if (higher.length) return `is ${me.wr}m, beaten by hand-wound pick(s): ${fmt(higher)}`;
        if (!tied.length) return `is ${me.wr}m with no tie remaining among hand-wound picks`;
      },
    },
    {
      key: 'sinn-103-st-sa',
      claim: 'ties for thickest watch in the guide',
      pattern: /ties for the thickest watch in the guide/i,
      check(me) {
        const withThick = rows.filter((r) => r.thick !== null);
        const thicker = withThick.filter((r) => r.thick > me.thick);
        const tied = withThick.filter((r) => r.key !== me.key && r.thick === me.thick);
        if (thicker.length) return `is ${me.thick}mm, beaten by: ${fmt(thicker)}`;
        if (!tied.length) return `is ${me.thick}mm with no tie remaining`;
      },
    },
    {
      key: 'mido-ocean-star-39-champagne',
      claim: 'slimmest real dive watch here',
      pattern: /slimmest real dive watch here/i,
      check(me) {
        const slimmer = rows.filter((r) => r.key !== me.key && r.diver && r.wr >= 200 && r.thick !== null && r.thick <= me.thick);
        if (slimmer.length) return `is ${me.thick}mm, not strictly slimmer than 200m+ diver(s): ${fmt(slimmer)}`;
      },
    },
    {
      key: 'baltic-aquascaphe-bronze-brown',
      claim: 'cheapest way into a bronze diver',
      pattern: /cheapest way into a bronze diver/i,
      check(me) {
        const cheaper = rows.filter((r) => r.key !== me.key && r.bronze && r.diver && r.usd !== null && r.usd <= me.usd);
        if (cheaper.length) return `is $${me.usd}, not strictly cheaper than bronze diver(s): ${fmt(cheaper)}`;
      },
    },
    {
      key: 'traska-freediver-arctic-white',
      claim: 'cheapest way into a hard-coated watch',
      pattern: /cheapest way into a hard-coated watch/i,
      check(me) {
        const cheaper = rows.filter((r) => r.key !== me.key && r.tough && r.usd !== null && r.usd <= me.usd);
        if (cheaper.length) return `is $${me.usd}, not strictly cheaper than tough pick(s): ${fmt(cheaper)}`;
      },
    },
    {
      key: 'damasko-dc57-white',
      claim: 'thickest of the tough picks',
      pattern: /thickest of the tough picks/i,
      check(me) {
        const thicker = rows.filter((r) => r.key !== me.key && r.tough && r.thick !== null && r.thick >= me.thick);
        if (thicker.length) return `is ${me.thick}mm, not strictly thicker than tough pick(s): ${fmt(thicker)}`;
      },
    },
    {
      key: 'trafford-crossroads-s-40-fern',
      claim: 'only square watch in the list',
      pattern: /only square watch in the list/i,
      check(me) {
        const others = rows.filter((r) => r.key !== me.key && r.square);
        if (!me.square) return 'is not parsed as square';
        if (others.length) return `is no longer the only square watch; also: ${fmt(others)}`;
      },
    },
  ];

  for (const rule of rules) {
    const me = byKey.get(rule.key);
    if (!me) {
      bad(`superlatives: ${rule.key} is missing from picks.json (update tools/superlatives-check.mjs)`);
      continue;
    }
    if (!rule.pattern.test(me.text)) continue;
    const err = rule.check(me);
    if (err) bad(`superlatives: ${rule.key} claims "${rule.claim}", but ${err}`);
  }
  return rules.length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const P = JSON.parse(readFileSync(path.join(repo, 'site', 'data', 'picks.json'), 'utf8'));
  const problems = [];
  const count = checkSuperlatives(P, (msg) => problems.push(msg));
  if (problems.length) {
    for (const p of problems) console.error(p);
    process.exit(1);
  }
  console.log(`superlatives check passed (${count} claims verified against ${P.picks.length} picks)`);
}
