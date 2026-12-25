#!/usr/bin/env node
// Checks the Headquarters page (site/headquarters/, js/hq.js): its pins, marks, list, cards and search.
//
//   node tools/hq-check.mjs [--site DIR] [--only sums,desktop,phone,webkit,time] [--shots DIR]
//
//   sums     no browser: every office in data/brands.json is in the country it says, on the outlines the page draws, and two
//            places on the drawn map are as far apart as they are on the Earth
//   desktop  headless Chromium with a mouse and keys: pins where the data puts them, marks that split and never overlap, a mark's
//            list, a brand's card and its links, the search, the list by country, and a site with no offices at all
//   phone    the same page under a finger: the card in the list's place, a drag, a pinch
//   webkit   Playwright's WebKit with an iPhone 15 profile (set WK to its launcher and, if need be, WKPW to a folder with
//            playwright, as for tools/webkit-options-check.mjs). It is not a real iPhone. Left out, with a line saying so, without WK.
//            All three open a dot of brands at one address as near as the map goes, and close it again every way there is
//   time     prints how long a frame takes to draw and how often one comes while the map is dragged with every pin on it
//
// The browser parts use offices made up here for real brands, in real towns, so they don't change with the data; the site itself
// is served as it is, with only data/brands.json changed. It runs its own server.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { withPage, run, sleep, UsageError } from './watch3d-browser.mjs';
import { flat, matrix, readMap, readStreets, pinsOf, clusterer, WORLD, NEAREST } from '../site/js/hq-geo.js';

let SITE = path.join(import.meta.dirname, '..', 'site');
const J = JSON.stringify;
const offices = () => JSON.parse(readFileSync(path.join(SITE, 'data', 'brands.json'), 'utf8'));
let real = offices();

// ---------- Offices made up for the check ----------
const TOWNS = [
  ['Geneva', 'Switzerland', 46.2044, 6.1432, 24], ['Le Locle', 'Switzerland', 47.0563, 6.7491, 14], ['La Chaux-de-Fonds', 'Switzerland', 47.1035, 6.8328, 22],
  ['Biel/Bienne', 'Switzerland', 47.1368, 7.2468, 18], ['Zurich', 'Switzerland', 47.3769, 8.5417, 9], ['Schaffhausen', 'Switzerland', 47.6959, 8.638, 3],
  ['Glashütte', 'Germany', 50.8519, 13.7797, 12], ['Pforzheim', 'Germany', 48.8922, 8.6946, 14], ['Berlin', 'Germany', 52.52, 13.405, 6], ['Paris', 'France', 48.8566, 2.3522, 20],
  ['Besançon', 'France', 47.2378, 6.0241, 7], ['London', 'UK', 51.5074, -.1278, 22], ['Tokyo', 'Japan', 35.6762, 139.6503, 20], ['Osaka', 'Japan', 34.6937, 135.5023, 2],
  ['Shenzhen', 'China', 22.5431, 114.0579, 9], ['Hong Kong', 'Hong Kong', 22.3193, 114.1694, 9], ['Singapore', 'Singapore', 1.3521, 103.8198, 5], ['New York', 'USA', 40.7128, -74.006, 16],
  ['Los Angeles', 'USA', 34.0522, -118.2437, 9], ['Auckland', 'New Zealand', -36.8509, 174.7645, 2], ['Melbourne', 'Australia', -37.8136, 144.9631, 3], ['Copenhagen', 'Denmark', 55.6761, 12.5683, 8],
  ['Milan', 'Italy', 45.4642, 9.19, 7], ['Amsterdam', 'Netherlands', 52.3676, 4.9041, 7], ['Helsinki', 'Finland', 60.1699, 24.9384, 3], ['Reykjavik', 'Iceland', 64.1466, -21.9426, 1],
];
const SHARED = 'San Martin, Addiesdive, Phoibos', LEFT_OUT = 'Rolex', NOTED = 'Tudor', UNRATED = 'Zenith';
function madeUp(all) {
  const hq = {}, names = real.tiers.flatMap((t) => t.rows.map((r) => r[0])).filter((n) => ![SHARED, LEFT_OUT, NOTED, UNRATED].includes(n));
  const put = (t, i, more) => {
    const spread = i % 3 ? 0 : .012, turn = i * 2.4;      // a third of them at an address of their own, about a kilometre out
    return { city: t[0], country: t[1], lat: +(t[2] + spread * Math.sin(turn)).toFixed(5), lon: +(t[3] + spread * Math.cos(turn)).toFixed(5), precise: spread ? 'address' : 'city', source: 'https://example.com/', checked: '2026-12-24', ...more };
  };
  const slots = TOWNS.flatMap((t) => Array.from({ length: t[4] }, (_, i) => [t, i]));
  for (let k = 0; k < (all || slots.length); k++) {
    const [t, i] = slots[k % slots.length], n = names[k % names.length], again = k >= names.length;      // more offices than brands: some have a second
    hq[again ? n + ' (2)' : n] = put(t, i + Math.floor(k / slots.length) * 40, again ? { row: n } : undefined);
  }
  hq[NOTED] = put(TOWNS[0], 1, { note: 'A note made up for the check.' });
  hq[UNRATED] = put(TOWNS[3], 1);
  hq[SHARED] = put(TOWNS[14], 1); hq.Phoibos = put(TOWNS[15], 1, { row: SHARED });
  // Bergen: two offices 20 m apart, and three brands at one address 90 m from them.
  const bergen = (name, north) => { hq[name] = put(['Bergen', 'Norway', 60.3913 + north / 111200, 5.3221], 1, { row: names[0], precise: 'address' }); };
  bergen('Near one', 0); bergen('Near two', 20); for (const n of ['one', 'two', 'three']) bergen('Same ' + n, 110);
  // Lisbon: 26 brands on one pin for the town, as Hong Kong has.
  for (let i = 0; i < 26; i++) hq['Many ' + String.fromCharCode(97 + i)] = put(['Lisbon', 'Portugal', 38.7223, -9.1393], 1, { row: names[0], precise: 'city' });
  hq['Nobody in the list'] = put(TOWNS[0], 1); hq[names.at(-1)] = { city: 'Nowhere', country: 'USA' };      // both to be left out quietly
  return { ...real, hq, ratings: { ...real.ratings, [UNRATED]: [3, 0, 0, 0, 12, 0] } };
}
const data = madeUp(), pins = pinsOf(data);

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
let served = data; const asked = [];
const server = createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); asked.push(rel);
  let file = path.join(SITE, rel); if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!file.startsWith(SITE) || !existsSync(file)) { res.writeHead(404).end(); return; }
  // WebKit follows upgrade-insecure-requests on this address too, and there is no https here.
  const body = rel === '/data/brands.json' ? J(served) : file.endsWith('.html') ? readFileSync(file, 'utf8').replace('; upgrade-insecure-requests', '') : readFileSync(file);
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
});

// ---------- What the parts share ----------
const bad = [], ok = (what, cond, more = '') => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${what}${cond || !more ? '' : `: ${typeof more === 'string' ? more : J(more)}`}`); if (!cond) bad.push(what); };
const inside = (rings, x, y) => { let hit = false; for (const r of rings) for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit; return hit; };
const LANDS = { USA: 'United States of America', UK: 'United Kingdom', 'Czech Republic': 'Czechia' };
const km = (p, q) => { const R = Math.PI / 180, a = Math.sin((q.lat - p.lat) * R / 2) ** 2 + Math.cos(p.lat * R) * Math.cos(q.lat * R) * Math.sin((q.lon - p.lon) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };
const HQ = `document.getElementById('hqMap').hq`, READY = `document.getElementById('hqMap') && ${HQ} && ${HQ}.marks().length && document.querySelector('#hqList h2')`;
// The positions' licenses ask for this line.
const CREDIT = `(() => { const c = document.querySelector('.hq-credit'), r = c.getBoundingClientRect(), z = document.querySelector('.hq-zoom').getBoundingClientRect(), m = document.getElementById('hqMap').getBoundingClientRect(), a = [...c.querySelectorAll('a')];
  return c.textContent === '\u00a9 OpenStreetMap contributors, ODbL \u00b7 GeoNames' && a.map(l => l.href).join() === 'https://www.openstreetmap.org/copyright,https://creativecommons.org/licenses/by/4.0/' && r.left >= m.left && r.bottom <= m.bottom && (r.left >= z.right || r.top >= z.bottom)
    && a.every(l => { const b = l.getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === l; }); })()`;
const overlaps = (m) => { const out = []; for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) if (Math.hypot(m[i].x - m[j].x, m[i].y - m[j].y) < m[i].r + m[j].r) out.push([m[i].names[0], m[j].names[0]]); return out; };
const slug = (n) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[\u2019']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const people = (list) => list.map((p) => p.name).sort().join();

const PARTS = {
  sums() {
    const near = readMap(JSON.parse(readFileSync(path.join(SITE, 'world', 'near.json'), 'utf8'))), mine = pinsOf(real);
    for (const [name, list] of [['the towns made up here', pins], ['data/brands.json', mine]]) {
      if (!list.length) { console.log(`  --   ${name} has no offices yet`); continue; }
      const off = [];
      for (const p of list) {
        const land = near.land.find((c) => c.name === (LANDS[p.country] || p.country));
        if (!land) { off.push(`${p.name}: no outline is called ${p.country}`); continue; }
        // On the shore the outline, which is simplified, may pass on the wrong side: a few kilometres are allowed.
        const step = .0008, around = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
        if (!around.some(([a, b]) => inside(land.rings, p.x + a * step, p.y + b * step))) off.push(`${p.name}: ${p.city} is not in ${p.country}`);
      }
      ok(`${name}: ${list.length} offices, each in its country`, !off.length, off.slice(0, 12).join('; '));
    }
    const at = (n) => pins.find((p) => p.city === n), s = 6000;
    for (const [a, b] of [['Geneva', 'Zurich'], ['Tokyo', 'Osaka'], ['Glashütte', 'Berlin'], ['Shenzhen', 'Hong Kong']]) {
      const p = at(a), q = at(b), m = matrix((p.x + q.x) / 2, (p.y + q.y) / 2, s), dx = q.x - p.x, dy = q.y - p.y;
      const drawn = Math.hypot(m[0] * dx + m[1] * dy, m[2] * dy) * 6371 / s, is = km(p, q);
      ok(`${a} to ${b}: ${drawn.toFixed(0)} km as drawn, ${is.toFixed(0)} km on the Earth`, Math.abs(drawn / is - 1) < .02);
    }
    const marks = clusterer(pins);
    const all = (land) => pins.filter((p) => p.country === land).length;
    const wide = [60, 226, 900, 5000, 42000, 300000, NEAREST].flatMap((s) => marks(s)).filter((m) => m.label !== m.town && m.list.filter((p) => p.country === m.land).length * 2 <= all(m.land));
    ok('a mark has a country\'s name only when it holds most of that country', !wide.length, wide.map((m) => [m.label, m.list.length]));
    const twice = pins.filter((p) => p.city === p.country && p.where !== p.city);
    ok('a town that is its own country is named once', !twice.length, twice.map((p) => p.where));
    for (const s of [60, 226, 900, 5000, 42000, 300000, NEAREST]) ok(`at scale ${s} every brand is under one mark`, people(marks(s).flatMap((m) => m.list)) === people(pins));
    for (const [name, list] of [['the towns made up here', pins], ['data/brands.json', mine]]) {
      const at = clusterer(list), stuck = at(NEAREST).filter((m) => m.spots.length > 1), one = at(NEAREST).filter((m) => m.list.length > 1);
      ok(`${name}: as near as the map goes, only brands at one position share a dot (${one.length} dots)`, !stuck.length && one.every((m) => at.whole(m.list)), stuck.map((m) => people(m.list)));
    }
    // At street scale the shores and borders come from another file: there no office may stand in the water. The
    // middle of a town, where only the town is known, can be in its river, but no farther than 40 m from the bank.
    const cells = readStreets(JSON.parse(readFileSync(path.join(SITE, 'world', 'openstreetmap.json'), 'utf8'))), wet = [], bare = [];
    const bank = (rings, x, y) => Math.min(...rings.flatMap((r) => r.map((_, i) => { if (i % 2) return Infinity; const j = (i + 2) % r.length, dx = r[j] - r[i], dy = r[j + 1] - r[i + 1], t = Math.max(0, Math.min(1, ((x - r[i]) * dx + (y - r[i + 1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(r[i] + t * dx - x, r[i + 1] + t * dy - y) * 6371000; })));
    for (const p of mine) {
      const cell = cells.find((c) => p.x >= c.box[0] && p.x <= c.box[2] && p.y >= c.box[1] && p.y <= c.box[3] && inside([c.edge], p.x, p.y));
      if (!cell) bare.push(p.name); else if (cell.parts.sea.some((r) => inside([r], p.x, p.y)) && inside(cell.parts.sea, p.x, p.y) || inside(cell.parts.water, p.x, p.y)) { const m = bank([...cell.parts.sea, ...cell.parts.water], p.x, p.y); if (p.exact || m > 40) wet.push(`${p.name}, ${Math.round(m)} m from the bank`); }
    }
    ok('data/brands.json: every office has the street-scale map round it (if not, run node tools/world-shores.mjs)', !bare.length, bare.join(', '));
    ok('and none of them stands in water there', !wet.length, wet.join(', '));
    ok('the whole world fits the edges it is kept to', pins.every((p) => p.x > WORLD.x0 && p.x < WORLD.x1 && p.y > WORLD.y0 && p.y < WORLD.y1));
  },

  desktop: (o) => withPage({ width: 1440, height: 900 }, async (page) => {
    const t = await tools(page, o);
    asked.length = 0; await t.open();
    await sleep(500); const world = () => [...new Set(asked.filter((f) => f.startsWith('/world/')))].sort().join(' ');
    ok('the coarse outlines and the largest cities alone come with the page', world() === '/world/cities.json /world/world.json', world());
    const got = await t.ev(`${HQ}.pins.map(p => [p.name, p.lat, p.lon])`), want = pins.map((p) => [p.name, p.lat, p.lon]);
    ok('the credit is in sight, clear of the buttons, with its two links', await t.ev(CREDIT));
    ok(`${want.length} pins, each where the data says`, J(got) === J(want));
    ok('a brand without an office, or with half of one, is left out', !got.some(([n]) => n === LEFT_OUT || n === 'Nobody in the list'));
    let m = await t.marks();
    ok('the page opens with every pin on the map', people(m.flatMap((k) => k.names.map((name) => ({ name })))) === people(pins), m.length);
    await t.shot('world');
    // The canvas has the mark's own colour at the place the sums give.
    const blue = await t.ev(`(() => { const c = document.querySelector('#hqMap canvas'), g = c.getContext('2d'), k = c.width / c.clientWidth; return ${HQ}.marks().every(m => { const d = g.getImageData(Math.round((m.x - m.r * .75) * k), Math.round(m.y * k), 1, 1).data; return d[2] > 100 && d[2] > d[0] + 40; }); })()`);
    ok('each mark is drawn at its place', blue);

    // Zoom in on Switzerland with the wheel: marks split, none overlap, and the place under the pointer stays.
    const swiss = () => t.ev(`${HQ}.spot(${HQ}.pins.find(p => p.city === 'Biel/Bienne'))`);
    const laps = overlaps(m), r = await t.box('#hqMap canvas'), to = await swiss(), [x, y] = [Math.round(r.x + to[0]) - r.x, Math.round(r.y + to[1]) - r.y], held = await t.ev(`${HQ}.place([${x}, ${y}])`);
    for (let i = 0; i < 20; i++) { await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: r.x + x, y: r.y + y, deltaX: 0, deltaY: -120 }); await sleep(30); await t.settle(); m = await t.marks(); laps.push(...overlaps(m)); }
    const now = await t.ev(`[...${HQ}.place([${x}, ${y}]), ${HQ}.view.s]`);
    ok('the place under the pointer stays there as the wheel turns', Math.hypot(now[0] - held[0], now[1] - held[1]) * now[2] < 3, [held, now]);
    ok('marks never overlap', !laps.length, laps.slice(0, 5));
    const cityOf = Object.fromEntries(pins.map((p) => [p.name, p.city])), towns = (k) => new Set(k.names.map((n) => cityOf[n]));
    ok('close in, Biel, La Chaux-de-Fonds and Le Locle each have a mark', ['Biel/Bienne', 'La Chaux-de-Fonds', 'Le Locle'].every((c) => m.some((k) => towns(k).has(c) && towns(k).size === 1)), m.map((k) => [...towns(k)].join('+') + ' ' + k.names.length));
    ok('the fine outlines came when they were wanted', await t.until(`${HQ}.fine`) && asked.includes('/world/near.json'));
    await t.shot('switzerland-by-wheel');

    // A mark for several towns goes closer and lists its brands; one for a single town lists the town.
    await t.open(); m = await t.marks();
    const big = m.reduce((a, b) => (b.names.length > a.names.length ? b : a)), s0 = await t.ev(`${HQ}.view.s`);
    await t.click(big.x, big.y); await t.settle(1300);
    ok(`the mark for ${big.names.length} brands goes closer and lists them`, await t.ev(`${HQ}.view.s`) > s0 * 1.5 && J((await t.listed()).sort()) === J([...big.names].sort()), await t.ev(`document.querySelector('#hqList h2').textContent`));
    await t.shot('mark-open');
    await t.open('?town=geneva'); await t.until(`${HQ}.fine`);
    ok('a town lists its brands', people((await t.listed()).map((name) => ({ name }))) === people(pins.filter((p) => p.city === 'Geneva')));
    ok('and its mark is lit', (await t.marks()).some((k) => k.lit && towns(k).has('Geneva')));

    const buried = [];
    for (const c of ['Le Locle', 'La Chaux-de-Fonds', 'Biel/Bienne', 'Shenzhen', 'Hong Kong']) {
      await t.open('?town=' + c.toLowerCase().replace(/[^a-z]+/g, '-')); const lit = (await t.marks()).filter((k) => k.lit);
      if (!lit.length || lit.some((k) => [...towns(k)].join() !== c)) buried.push([c, lit.map((k) => [...towns(k)].join('+'))]);
    }
    ok("a town's own mark stands clear of its neighbors'", !buried.length, buried);

    // What is opened closes again: a second press, Escape, the empty map and the list's cross each bring back the list that was there.
    const title = () => t.ev(`document.querySelector('#hqList h2').textContent`), lit = async () => (await t.marks()).filter((k) => k.lit).length;
    const holding = async (n) => (await t.marks()).find((k) => !k.leg && k.names.includes(n));
    const goTo = async (n, s) => { await t.ev(`(${HQ}.look({ ...${HQ}.pins.find(p => p.name === ${J(n)}), s: ${s} }), true)`); await t.settle(300); };
    const press = async (n) => { const k = await holding(n); await t.click(k.x, k.y); await t.settle(900); };
    const empty = async () => { const all = await t.marks(), b = await t.box('#hqMap canvas'); for (let x = 60; x < b.width - 60; x += 30) for (let y = 30; y < b.height - 80; y += 30) if (all.every((k) => Math.hypot(k.x - x, k.y - y) > k.r + 30)) { await t.click(x, y); return t.settle(); } throw new Error('no empty place on the map'); };
    const same = pins.filter((p) => p.city === 'Bergen' && p.name.startsWith('Same')).map((p) => p.name);
    asked.length = 0; await t.open(); await goTo(same[0], 1e9);
    ok('the map goes as near as 1.2 m a pixel', Math.abs(await t.ev(`${HQ}.view.s`) / NEAREST - 1) < .001);
    ok('the street-scale shores came when they were wanted', await t.until(`${HQ}.streets`) && asked.includes('/world/openstreetmap.json'));
    m = await t.marks();
    ok('two offices 20 m apart have a pin each there', ['Near one', 'Near two'].every((n) => m.some((k) => J(k.names) === J([n]))) && !overlaps(m).length, m);
    for (const [how, shut] of [['a second press on it', () => press(same[0])], ['Escape', () => t.key('Escape')], ['a press on the empty map', empty], ["the list's cross", () => t.ev(`(document.querySelector('.hq-head .hq-x').click(), true)`)]]) {
      await press(same[0]); const on = await title(), list = await t.listed(), legs = (await t.marks()).filter((k) => k.leg);
      ok('as near as the map goes, a dot for three brands opens: its list, and a pin for each round it', list.length === 3 && J(legs.map((k) => k.names[0]).sort()) === J([...same].sort()) && await lit() === 1 && !overlaps((await t.marks())).length, [on, list, legs]);
      if (how === 'a second press on it') await t.shot('fan');
      await shut(); await t.settle();
      ok(`${how} closes it and brings back the list by country`, await title() === 'Brands by country' && !await lit() && !(await t.marks()).some((k) => k.leg) && await t.ev(`location.search === ''`), await title());
    }
    await press(same[0]); let leg = (await t.marks()).find((k) => k.leg); await t.click(leg.x, leg.y); await t.settle();
    ok('a pin of an opened dot opens its card', (await t.card()).name === leg.names[0]); await t.shot('fan-card');
    const clear = () => t.ev(`(() => { const c = document.getElementById('hqCard').getBoundingClientRect(), b = document.getElementById('hqMap').getBoundingClientRect(), of = ${HQ}.marks().filter(k => k.leg || k.hub); return of.length === 4 && of.every(k => b.x + k.x + k.r < c.left || b.x + k.x - k.r > c.right || b.y + k.y + k.r < c.top || b.y + k.y - k.r > c.bottom); })()`);
    ok('which hides none of the others', await clear());
    leg = (await t.marks()).find((k) => k.leg && k.names[0] === leg.names[0]); await t.click(leg.x, leg.y); await t.settle();
    ok('and pressed again closes it, with the dot still open', !(await t.card()).name && (await t.marks()).filter((k) => k.leg).length === 3);
    leg = (await t.marks()).find((k) => k.leg); await t.click(leg.x, leg.y); await t.settle(); await t.key('Escape'); const first = !(await t.card()).name && (await t.listed()).length === 3; await t.key('Escape');
    ok('Escape closes the card first, then the dot', first && await title() === 'Brands by country');
    let k2 = await holding(same[0]); await t.click(k2.x, k2.y); await t.click(k2.x, k2.y); await t.settle(900);
    ok('a double press opens it and leaves it open', (await t.listed()).length === 3 && await title() !== 'Brands by country'); await t.key('Escape');
    await t.open('?brand=same-one'); await sleep(500); ok('a brand at a shared address opens with the dot fanned out, its card clear of all of it', await clear());
    await t.open('?town=lisbon'); m = await t.marks(); { const b = await t.box('#hqMap canvas'), legs = m.filter((k) => k.leg);
      ok('a dot for 26 brands fans out too, all of it on the map', legs.length === 26 && !overlaps(m).length && legs.every((k) => k.x > 8 && k.x < b.width - 8 && k.y > 8 && k.y < b.height - 8) && await t.ev(`${HQ}.texts().filter(t => /^Many .$/.test(t.text)).length`) === 26, legs.length); await t.shot('fan-26'); }
    for (const n of ['a', 'm', 'z']) { await t.open('?brand=many-' + n); await sleep(500);
      ok(`and the card for one of them (Many ${n}) hides no pin of it`, await t.ev(`(() => { const c = document.getElementById('hqCard').getBoundingClientRect(), b = document.getElementById('hqMap').getBoundingClientRect(), of = ${HQ}.marks().filter(k => k.leg || k.hub); return of.length === 27 && of.every(k => b.x + k.x + k.r < c.left || b.x + k.x - k.r > c.right || b.y + k.y + k.r < c.top || b.y + k.y - k.r > c.bottom); })()`)); }
    await t.shot('fan-26-card');
    await t.open('?country=Norway'); k2 = await holding(same[0]); await t.click(k2.x, k2.y); await t.settle(1800); const wasOn = await title(); await t.key('Escape');
    ok("closed, a dot opened from a country's list brings that list back", wasOn === 'Bergen' && await title() === 'Norway', [wasOn, await title()]);
    await t.ev(`([...document.querySelectorAll('.hq-towns button,#hqList button')].find(b => b.textContent === 'Bergen').focus(), true)`); await t.key('Enter'); await t.settle(1800); await t.key('Escape');
    ok('with the keys, closing goes back to the town in the list', await title() === 'Norway' && await t.ev(`document.activeElement.textContent`) === 'Bergen', await t.ev(`document.activeElement.textContent`));

    // The names on the map: cities from the start, regions further in, none on another name or on a mark.
    const clash = [], seen = {};
    for (const [q, s] of [['', 0], ['?country=USA', 0], ['?country=Switzerland', 0], ['?country=Japan', 0], ['?country=Germany', 0], ['?town=geneva', 0], ['?town=tokyo', 0]]) {
      await t.open(q); if (q) { await t.until(`${HQ}.fine`); await sleep(400); await t.settle(); }
      const [names, dots] = await t.ev(`[${HQ}.texts(), ${HQ}.marks()]`); seen[q] = names;
      names.forEach((a, i) => { for (const b of names.slice(i + 1)) if (a.box[0] < b.box[2] && a.box[2] > b.box[0] && a.box[1] < b.box[3] && a.box[3] > b.box[1]) clash.push([a.text, b.text]); for (const d of dots) if (a.box[0] < d.x + d.r && a.box[2] > d.x - d.r && a.box[1] < d.y + d.r && a.box[3] > d.y - d.r) clash.push([a.text, 'the mark for ' + d.names[0]]); });
    }
    ok('no name on the map covers another or a mark', !clash.length, clash.slice(0, 6));
    ok('the world has cities on it', seen[''].filter((n) => n.of === 'city').length >= 6 && seen[''].every((n) => n.of === 'city'), seen[''].map((n) => n.text));
    ok('the USA has its states', seen['?country=USA'].filter((n) => n.of === 'place').length >= 8, seen['?country=USA'].map((n) => n.text));

    // A card never hides its own pin.
    const under = [];
    for (const p of pins.filter((_, i) => i % 9 === 0)) {
      await t.open('?brand=' + slug(p.name));
      const hid = await t.ev(`(() => { const h = document.getElementById('hqCard'); if (h.hidden) return null; const c = h.getBoundingClientRect(), b = document.getElementById('hqMap').getBoundingClientRect(), n = h.querySelector('h2').textContent, k = ${HQ}.marks().find(k => k.names.includes(n) && !k.hub), { x, y } = k; return b.x + x > c.left && b.x + x < c.right && b.y + y > c.top && b.y + y < c.bottom; })()`);
      if (hid) under.push(p.name);
    }
    ok('a card is never over its own pin', !under.length, under);

    // One brand's pin.
    await t.open('?country=Iceland'); m = (await t.marks()).find((k) => k.names.length === 1);
    await t.click(m.x, m.y); await t.settle();
    const card = await t.card(); ok("a pin opens its brand's card", card.name === m.names[0] && /Reykjavik, Iceland/.test(card.text), card);
    ok('the card is on the map and beside its pin', card.on === 'hqMap' && await t.ev(`(() => { const c = document.getElementById('hqCard').getBoundingClientRect(), b = document.getElementById('hqMap').getBoundingClientRect(); return c.top >= b.top && c.bottom <= b.bottom && c.left >= b.left && c.right <= b.right; })()`));
    m = (await t.marks()).find((k) => J(k.names) === J(m.names)); await t.click(m.x, m.y); await t.settle(); ok('a second press on the pin closes it', !(await t.card()).name);
    await t.click(m.x, m.y); await t.settle();
    await t.key('Escape'); ok('Escape in the card closes it', !(await t.card()).name || await t.ev(`document.getElementById('hqCard').hidden`) || await t.close());
    await t.open(`?brand=${NOTED.toLowerCase()}`); await t.until(`${HQ}.fine`); await t.settle();
    const noted = await t.card(); ok('its address opens a brand, with its note and price', noted.name === NOTED && /A note made up/.test(noted.text) && /\$/.test(noted.text), noted);
    await t.shot('brand-card');
    for (const [label, end] of [['Brand page', 'brand/tudor/'], ['Brand map', 'map/?brand=tudor']]) ok(`"${label}" goes to /${end}`, noted.links[label] === t.base + end, noted.links);
    await page.goto(t.base + 'map/?brand=tudor'); ok('and the Brand map opens with that brand chosen', await t.until(`/Tudor/.test((document.getElementById('mapDetail') || {}).textContent || '')`));
    await t.open(`?brand=${UNRATED.toLowerCase()}`); const plain = await t.card();
    ok('a brand not rated yet has its pin, its place in the list and its card', plain.name === UNRATED && /Biel\/Bienne, Switzerland/.test(plain.text) && !/NaN|undefined|null|Recommended/.test(plain.text) && (await t.marks()).some((k) => k.names.includes(UNRATED)), plain);
    ok("and no link to the Brand map, where it has no dot", plain.links['Brand page'] === t.base + 'brand/zenith/' && !('Brand map' in plain.links), plain.links);
    await t.open('?brand=phoibos'); const shared = await t.card();
    ok('a brand that shares a row has a pin of its own and the row\'s page', shared.name === 'Phoibos' && shared.links['Brand page'].endsWith('brand/san-martin-addiesdive-phoibos/') && (await t.ev(`${HQ}.pins.some(p => p.name === 'San Martin')`)), shared);

    // The search.
    await t.open();
    for (const [q, first, then] of [['tudor', 'Tudor', async () => (await t.card()).name === 'Tudor'], ['le locle', 'Le Locle', async () => await t.ev(`document.querySelector('#hqList h2').textContent`) === 'Le Locle'], ['glashutte', 'Glashütte', async () => await t.ev(`document.querySelector('#hqList h2').textContent`) === 'Glashütte'], ['bienne', 'Biel/Bienne', async () => (await t.listed()).length === pins.filter((p) => p.city === 'Biel/Bienne').length]]) {
      await t.type(q); const hit = await t.ev(`((document.querySelector('.hq-hit.on b') || {}).textContent)`);
      if (q === 'le locle') await t.shot('search');
      await t.key('Enter'); await t.settle(1200);
      ok(`searching "${q}" finds ${first} and goes there`, hit === first && await then(), hit);
    }
    await t.type('zzzz'); ok('a search that finds nothing says so', /No brand or town/.test(await t.ev(`document.getElementById('hqFound').textContent`)));

    // The list by country, with keys alone.
    await t.open();
    const lands = await t.ev(`[...document.querySelectorAll('.hq-lands button')].map(b => [b.firstChild.textContent, +b.lastChild.textContent])`);
    ok('the list has every country and its count', J(Object.fromEntries(lands.sort())) === J(Object.fromEntries([...new Set(pins.map((p) => p.country))].sort().map((c) => [c, pins.filter((p) => p.country === c).length]))), lands);
    await t.ev(`([...document.querySelectorAll('.hq-lands button')].find(b => b.dataset.to === 'Japan').focus(), true)`); await t.key('Enter'); await t.settle(1300);
    const tokyo = await t.ev(`${HQ}.spot(${HQ}.pins.find(p => p.city === 'Tokyo'))`), size = await t.box('#hqMap');
    ok('a country moves the map to it and the keyboard to its list', tokyo[0] > 0 && tokyo[0] < size.width && tokyo[1] > 0 && tokyo[1] < size.height && await t.ev(`document.activeElement === document.querySelector('#hqList h2') && document.activeElement.textContent === 'Japan' && location.search === '?country=Japan'`));
    await t.ev(`(document.querySelector('.hq-b').focus(), true)`); const chosen = await t.ev('document.activeElement.textContent'); await t.key('Enter'); await t.settle(1300);
    ok('a brand in the list opens its card and the keyboard goes there', (await t.card()).name === chosen && await t.ev(`document.getElementById('hqCard').contains(document.activeElement)`));
    await t.key('Escape'); ok('and Escape goes back to it', await t.ev(`document.getElementById('hqCard').hidden && document.activeElement.textContent === ${J(chosen)}`));
    await t.ev(`([...document.querySelectorAll('.hq-acts button')].at(-1).click(), true)`); await t.settle(1300);
    ok('"All countries" goes back to the whole list and map', await t.ev(`document.querySelectorAll('.hq-lands button').length`) === lands.length && (await t.marks()).flatMap((k) => k.names).length === pins.length);

    await t.ev(`([...document.querySelectorAll('.hq-lands button')].at(-1).focus(), true)`); let hidden = 0;
    for (let i = 0; i < lands.length - 1; i++) {
      for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: 8 });
      hidden += await t.ev(`document.activeElement.matches('.hq-lands button') && document.activeElement.getBoundingClientRect().top < document.querySelector('.hq-head').getBoundingClientRect().bottom - 1 ? 1 : 0`);
    }
    ok('going back through the list with Tab, no row stops under the heading', !hidden, hidden);

    // No office in the data at all, and outlines that don't come.
    served = real.hq ? { ...real, hq: undefined } : real;
    await page.goto(t.base + 'headquarters/'); ok('without any office the page still opens', await t.until(`document.querySelector('#hqList h2') && ${HQ}`));
    await t.settle(); await t.shot('no-offices'); served = data;
    ok('nothing in the console', !t.said().length, t.said());
    ok('nothing asked of another host', !(await t.ev(`performance.getEntriesByType('resource').some(r => !r.name.startsWith(location.origin))`)));
  }),

  phone: (o) => withPage({ width: 390, height: 844, scale: 2 }, async (page) => {
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    const t = await tools(page, o, 'phone-');
    await t.open(); await t.shot('world');
    ok('the map and the list share the screen', await t.ev(`(() => { const a = document.getElementById('hqMap').getBoundingClientRect(), b = document.getElementById('hqList').getBoundingClientRect(); return a.height > 240 && b.height > 240 && b.top >= a.bottom - 1 && b.bottom <= document.querySelector('.dock').getBoundingClientRect().top + 1; })()`));
    ok('the credit is in sight, clear of the buttons, with its two links', await t.ev(CREDIT));
    ok('nothing is wider than the screen, and the page itself does not scroll', await t.ev(`document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight`));
    const r = await t.box('#hqMap canvas'), touch = (type, ...pts) => page.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x: r.x + x, y: r.y + y, id })) });
    const where = () => t.ev(`${HQ}.spot(${HQ}.pins.find(p => p.city === 'Paris'))`), mid = [195, 120];
    const s0 = await t.ev(`${HQ}.view.s`), far = 40;
    await touch('touchStart', [mid[0] - far, mid[1]], [mid[0] + far, mid[1]]);
    for (let i = 1; i <= 12; i++) { await touch('touchMove', [mid[0] - far - i * 10, mid[1]], [mid[0] + far + i * 10, mid[1]]); await sleep(16); }
    await touch('touchEnd'); await t.settle();
    const s1 = await t.ev(`${HQ}.view.s`); ok(`two fingers zoom the map (${(s1 / s0).toFixed(1)} times)`, Math.abs(s1 / s0 - 4) < .5);
    await t.ev(`(${HQ}.look({ ...${HQ}.pins.find(p => p.city === 'Paris'), s: 1500 }), true)`); await t.settle();
    const a = await where(); await touch('touchStart', mid); for (let i = 1; i <= 10; i++) { await touch('touchMove', [mid[0] + i * 6, mid[1] + i * 4]); await sleep(30); } await sleep(120); await touch('touchEnd'); await t.settle();
    const b = await where(); ok('one finger moves it, and the place stays under the finger', Math.hypot(b[0] - a[0] - 60, b[1] - a[1] - 40) < 14, [a, b]);
    await t.open('?country=Iceland'); const m = (await t.marks()).find((k) => k.names.length === 1); await touch('touchStart', [m.x + 9, m.y - 9]); await touch('touchEnd'); await t.settle();
    const card = await t.card(); ok("a tap by a pin opens the card, in the list's place", card.name === m.names[0] && card.on !== 'hqMap' && await t.ev(`!document.getElementById('hqList').offsetHeight`), card);
    await touch('touchStart', [m.x, m.y]); await touch('touchEnd'); await t.settle(); ok('a second tap on it closes the card', !(await t.card()).name);
    await t.open(); await t.ev(`(${HQ}.look({ ...${HQ}.pins.find(p => p.name === 'Same one'), s: 1e9 }), true)`); await t.settle();
    const tap = async () => { const k = (await t.marks()).find((k) => !k.leg && k.names.includes('Same one')); await touch('touchStart', [k.x, k.y]); await touch('touchEnd'); await t.settle(900); };
    await tap(); const legs = (await t.marks()).filter((k) => k.leg), wide = await t.box('#hqMap canvas');
    ok('a tap opens a dot at the nearest zoom, its pins all on the screen and a finger apart', legs.length === 3 && legs.every((k) => k.x > 8 && k.x < wide.width - 8 && k.y > 8 && k.y < wide.height - 8) && legs.every((a, i) => legs.slice(i + 1).every((b) => Math.hypot(a.x - b.x, a.y - b.y) >= 30)), legs); await t.shot('fan');
    await tap(); ok('and a second tap closes it', !(await t.marks()).some((k) => k.leg || k.lit) && await t.ev(`document.querySelector('#hqList h2').textContent`) === 'Brands by country');
    await tap(); const cross = await t.box('.hq-head .hq-x'); ok("the list's cross is big enough for a finger", cross.width >= 40 && cross.height >= 40, cross);
    await t.ev(`(document.querySelector('.hq-head .hq-x').click(), true)`); ok('and closes it too', await t.ev(`document.querySelector('#hqList h2').textContent`) === 'Brands by country');
    await t.open(); await t.ev(`(${HQ}.look({ ...${HQ}.pins.find(p => p.name === 'Many a'), s: 9000 }), true)`); await t.settle();
    const many = async () => (await t.marks()).find((k) => k.names.includes('Many a')), poke = async () => { const k = await many(); await touch('touchStart', [k.x, k.y]); await touch('touchEnd'); await t.settle(1200); };
    await poke(); const big = await many(); ok('a dot for more brands than a phone has room to fan out stays one dot, lit, with all of them in the list', big.lit && big.names.length === 26 && !(await t.marks()).some((k) => k.leg) && (await t.listed()).length === 26, big); await t.shot('dot-26');
    const row = await t.box('.hq-head h2'), x26 = await t.box('.hq-head .hq-x'); ok("the list's cross stands in the corner, by the title", Math.abs(x26.y + x26.height / 2 - row.y - row.height / 2) < 14 && x26.x > wide.width - 70, [row, x26]);
    await poke(); ok('and a second tap closes that one too', !(await many()).lit && await t.ev(`document.querySelector('#hqList h2').textContent`) === 'Brands by country');
    await t.open('?brand=tudor'); await t.until(`${HQ}.fine`); await t.settle(); await t.shot('brand-card');
    await t.ev(`(document.querySelector('#hqCard .hq-x').click(), true)`); ok('closing it brings the list back', await t.ev(`document.getElementById('hqList').offsetHeight > 200`));
    await t.open('?country=Switzerland'); await t.until(`${HQ}.fine`); await t.settle(); await t.shot('switzerland');
    const under = await t.ev(`(() => { const z = document.querySelector('.hq-zoom').getBoundingClientRect(), b = document.getElementById('hqMap').getBoundingClientRect(); return ${HQ}.marks().filter(m => ${HQ}.pins.some(p => p.country === 'Switzerland' && m.names.includes(p.name)) && b.x + m.x > z.left - m.r && b.x + m.x < z.right + m.r && b.y + m.y > z.top - m.r && b.y + m.y < z.bottom + m.r).map(m => m.names[0]); })()`);
    ok("a country's pins are clear of the buttons", !under.length, under);
    await t.type('geneva'); await t.shot('search'); await t.key('Enter'); await t.settle(1200); ok('the search finds a town', await t.ev(`document.querySelector('#hqList h2').textContent`) === 'Geneva');
    ok('nothing in the console', !t.said().length, t.said());
  }),

  async webkit(o) {
    if (!process.env.WK) { console.log('  --   left out: WK does not name a WebKit to start'); return; }
    let pw; for (const r of [process.env.WKPW, '/home/gray/.npm/_npx/9833c18b2d85bc59', import.meta.dirname].filter(Boolean)) try { pw = createRequire(path.join(r, 'x.js'))('playwright'); break; } catch { /* the next */ }
    if (!pw) throw new Error('playwright not found; set WKPW to a folder with playwright installed');
    const browser = await pw.webkit.launch({ headless: true, executablePath: process.env.WK });
    try {
      const context = await browser.newContext({ ...pw.devices['iPhone 15'], serviceWorkers: 'block' }), page = await context.newPage(), said = [];
      page.on('pageerror', (e) => said.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') said.push(m.text()); });
      const base = `http://127.0.0.1:${server.address().port}/headquarters/`, shot = (n) => o.shots && page.screenshot({ path: path.join(o.shots, `webkit-${n}.png`) });
      // The page's own rules refuse an expression made from text, so what is waited for is asked for again and again instead.
      const until = async (x) => { for (let i = 0; i < 200; i++) { if (await page.evaluate(x)) return; await page.waitForTimeout(100); } throw new Error(`never came: ${x}`); };
      const open = async (q = '') => { await page.goto(base + q); await until(READY); await page.waitForTimeout(400); };
      const marks = () => page.evaluate(`${HQ}.marks()`), box = () => page.locator('#hqMap canvas').boundingBox(), tap = async (m) => { const b = await box(); await page.touchscreen.tap(b.x + m.x, b.y + m.y); await page.waitForTimeout(1500); };
      await open(); await shot('world');
      let m = await marks(); ok('every pin is on the map', m.flatMap((k) => k.names).length === pins.length, m.length);
      const s = page.viewportSize(); ok('it fits the screen', await page.evaluate('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), s);
      await tap(m.reduce((a, b) => (b.names.length > a.names.length ? b : a))); const n = (await marks()).length;
      ok('a tap on a mark goes closer and lists its brands', await page.evaluate(`document.querySelectorAll('.hq-b').length > 20 && ${HQ}.view.s > 200`), n); await shot('mark-open');
      await open('?country=Switzerland'); await until(`${HQ}.fine`); await page.waitForTimeout(500); await shot('switzerland');
      ok('marks never overlap', !overlaps(await marks()).length);
      await open('?country=Iceland'); m = (await marks()).find((k) => k.names.length === 1); await tap(m);
      ok("a tap on a pin opens its brand's card", await page.evaluate(`!document.getElementById('hqCard').hidden && document.querySelector('#hqCard h2').textContent`) === m.names[0]);
      await tap(m); ok('and a second tap closes it', await page.evaluate(`document.getElementById('hqCard').hidden`));
      await open(); await page.evaluate(`(${HQ}.look({ ...${HQ}.pins.find(p => p.name === 'Same one'), s: 1e9 }), true)`); await until(`${HQ}.streets`); await page.waitForTimeout(400);
      const dot = async () => (await marks()).find((k) => !k.leg && k.names.includes('Same one'));
      await tap(await dot()); ok('at the nearest zoom a tap fans a dot out', (await marks()).filter((k) => k.leg).length === 3); await shot('fan');
      await tap(await dot()); ok('and a second tap closes it', !(await marks()).some((k) => k.leg || k.lit) && await page.evaluate(`document.querySelector('#hqList h2').textContent`) === 'Brands by country');
      await open('?brand=tudor'); await until(`${HQ}.fine`); await page.waitForTimeout(500); await shot('brand-card');
      for (const [q, want, find] of [['tudor', 'Tudor', '#hqCard h2'], ['le locle', 'Le Locle', '#hqList h2']]) {
        await open(); await page.locator('#hqQ').tap(); await page.locator('#hqQ').fill(q); await page.waitForTimeout(150); if (q !== 'tudor') await shot('search');
        await page.locator('.hq-hit').first().tap(); await page.waitForTimeout(1400);
        ok(`searching "${q}" finds it`, await page.evaluate(`document.querySelector(${J(find)}).textContent`) === want);
      }
      ok('nothing in the console', !said.length, said);
    } finally { await browser.close(); }
  },

  async time(o) {
    served = madeUp(800);
    for (const [name, w, h, scale, slow] of [['desktop, 1440 x 900', 1440, 900, 1, 1], ['phone, 390 x 844 at 3, a processor slowed 4 times', 390, 844, 3, 4]]) await withPage({ width: w, height: h, scale }, async (page) => {
      if (w < 500) { await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile: true }); }
      const t = await tools(page, o); await t.open(); const n = await t.ev(`${HQ}.pins.length`);
      await t.ev(`(${HQ}.look({ ...${HQ}.view, s: 70000 }), true)`); await t.until(`${HQ}.fine && ${HQ}.streets`); await sleep(800); if (slow > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: slow });
      for (const [what, view] of [['the world', `{ x: 0, y: -.2, s: ${w < 500 ? 72 : 226} }`], ['Europe', `{ ...${HQ}.pins.find(p => p.city === 'Pforzheim'), s: 1300 }`], ['Switzerland', `{ ...${HQ}.pins.find(p => p.city === 'Biel/Bienne'), s: 9000 }`], ['Geneva, at street scale', `{ ...${HQ}.pins.find(p => p.city === 'Geneva'), s: 200000 }`]]) {
        const got = await t.ev(`(async () => { const q = ${HQ}, v0 = ${view}, gaps = []; q.look(v0); await new Promise(r => setTimeout(r, 300)); let last = 0;
          for (let i = 0; i < 90; i++) await new Promise(r => requestAnimationFrame(now => { if (last) gaps.push(now - last); last = now; q.look({ ...v0, x: v0.x + 120 * Math.sin(i / 14) / v0.s, y: v0.y + 60 * Math.sin(i / 9) / v0.s }); r(); }));
          const cost = q.cost.slice(-90).sort((a, b) => a - b); gaps.sort((a, b) => a - b); return { draw: cost[45], slow: cost[85], gap: gaps[44], late: gaps[84] }; })()`);
        console.log(`  ${name}, ${n} pins, ${what}: ${got.draw.toFixed(1)} ms to draw a frame (19 of 20 under ${got.slow.toFixed(1)}), a frame every ${got.gap.toFixed(1)} ms (19 of 20 within ${got.late.toFixed(1)})`);
      }
    });
    served = data;
  },
};

/** What a part does with its page. */
async function tools(page, o, prefix = '') {
  const base = `http://127.0.0.1:${server.address().port}/`, ev = (x) => page.evaluate(x);
  await page.send('Network.setBypassServiceWorker', { bypass: true });
  const until = async (x, ms = 12000) => { for (const end = Date.now() + ms; Date.now() < end;) { try { const v = await ev(x); if (v) return v; } catch { /* on its way */ } await sleep(50); } return false; };
  const settle = async (ms = 250) => { await sleep(ms); await until(`${HQ}.still`, 2000); };
  const key = async (k) => { const code = { Enter: 13, Escape: 27 }[k]; for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: code, ...(k === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}) }); await sleep(60); };
  const box = (sel) => ev(`(() => { const b = document.querySelector(${J(sel)}).getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; })()`);
  return {
    base, ev, until, settle, key, box,
    open: async (q = '') => { await page.goto(base + 'headquarters/' + q); if (!await until(READY)) throw new Error(`/headquarters/${q} never drew`); await settle(); },
    marks: () => ev(`${HQ}.marks()`),
    listed: () => ev(`[...document.querySelectorAll('#hqList .hq-b')].map(b => b.textContent)`),
    card: () => ev(`(() => { const c = document.getElementById('hqCard'); return c.hidden ? {} : { name: c.querySelector('h2').textContent, text: c.textContent, on: c.parentNode.id, links: Object.fromEntries([...c.querySelectorAll('a')].map(a => [a.textContent, a.href])) }; })()`),
    close: () => ev(`(document.querySelector('#hqCard .hq-x').click(), document.getElementById('hqCard').hidden)`),
    type: async (q) => { await ev(`(() => { const i = document.getElementById('hqQ'); i.focus(); i.value = ${J(q)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await sleep(120); },
    click: async (x, y) => { const b = await box('#hqMap canvas'); for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: b.x + x, y: b.y + y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); },
    shot: async (n) => { if (o.shots) writeFileSync(path.join(o.shots, `${prefix}${n}.png`), await page.screenshot()); },
    said: () => page.messages.filter((m) => m.kind !== 'warning').map((m) => `${m.kind}: ${m.text}`),
  };
}

await run(async () => {
  const o = {}, args = process.argv.slice(2);
  while (args.length) { const k = args.shift(); if (!['--only', '--shots', '--site'].includes(k) || !args.length) throw new UsageError('usage: node tools/hq-check.mjs [--site DIR] [--only sums,desktop,phone,webkit,time] [--shots DIR]'); o[k.slice(2)] = args.shift(); }
  if (o.site) { SITE = path.resolve(o.site); real = offices(); }
  const parts = o.only ? o.only.split(',') : ['sums', 'desktop', 'phone', 'webkit'];
  if (parts.some((p) => !PARTS[p])) throw new UsageError(`the parts are ${Object.keys(PARTS).join(', ')}`);
  if (o.shots) mkdirSync(o.shots, { recursive: true });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try { for (const p of parts) { console.log(p); await PARTS[p](o); } } finally { server.close(); server.closeAllConnections(); }
  console.log(bad.length ? `FAIL\n  ${bad.join('\n  ')}` : 'ok');
  return bad.length ? 1 : 0;
});
