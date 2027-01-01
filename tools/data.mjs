#!/usr/bin/env node
// Checks the guide's data in site/data/ and writes the four files made from it:
//
//   site/data/search.json  what the floating bar's search looks through: the guide's headings, every pick, working model, brand and main model
//                          line, with the words each is found by. Small, so the search can open without the picks' and
//                          brands' full data.
//   site/data/watch-list.json  what each 3D watch costs and what can be changed on it, for the watch lists: the prices of
//                          watch-prices.json put with the options and straps each watch's own index.js gives. A watch is
//                          never marked customizable by hand (site/watch3d/kit/options.js, choicesOf).
//   site/data/index.json   a short fingerprint of each data file, which the page adds to the file's address so a page
//                          never pairs a new file with an old one, the counts, and the newest release's id (the bell's dot).
//   site/data/shell.json   the files the service worker (site/sw.js) keeps for each deploy, so the guide opens offline:
//                          the pages, their styles, fonts and icons, and every script they start with or load.
//                          Made from what is in site/, so a new script is listed without anyone having to remember it.
//
// The hand-edited files are picks.json, brands.json, models.json, releases.json, benchmarks.json, movements.json, steel.json, projects.json and watch-prices.json;
// photos.json is made by tools/photos.mjs.
// Run this after changing any of them:
//
//   node tools/data.mjs            check, then write search.json, watch-list.json, index.json and shell.json
//   node tools/data.mjs --check    check, and fail if any of the four is out of date (pull requests and the deploy run this)
//
// It fails, naming each problem, when the data doesn't hang together: a pick whose brand isn't in the brand list, a photo
// that doesn't exist, a how-to that isn't described, a brand without ratings, a benchmark run of a watch that isn't there or
// a score out of range, a benchmark's brief changed without a new version, sizes of a family whose options don't fit
// together, a 3D watch or a version of one without a price entry, a cool movement that isn't built, and so on.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkBakes } from './bake/check.mjs';
import { checkTruck } from './bake/truck-check.mjs';

import { checkFrozen } from './benchmark.mjs';
import { checkSuperlatives } from './superlatives-check.mjs';
import { checkPrices } from './prices-check.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(repo, 'site', 'data');
const SOURCES = ['picks', 'brands', 'models', 'photos', 'releases', 'benchmarks', 'movements', 'steel', 'duties'];
const SEP = ' · ';

const read = (name) => readFileSync(path.join(dir, name + '.json'), 'utf8');
const uniq = (list) => { const seen = new Set(); return list.filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())); };
const fingerprint = (text) => createHash('sha256').update(text).digest('hex').slice(0, 10);

// Compact JSON for the files the page only reads: one record to a line, so a change shows as a readable diff.
const lines = (v) => Array.isArray(v) ? '[\n' + v.map((x) => JSON.stringify(x)).join(',\n') + '\n]' : JSON.stringify(v);
const record = (o) => '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ': ' + lines(v)).join(',\n') + '\n}\n';

// ---- The files the service worker keeps for each deploy (see site/sw.js). Photos, the 3D watches and the stills are
// left out: they are kept as they are used.
function shellFiles(PAGES, MOVED, bad) {
  const site = path.join(repo, 'site');
  const under = (d, test) => readdirSync(path.join(site, d), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && test(e.name))
    .map((e) => path.relative(site, path.join(e.parentPath, e.name)).split(path.sep).join('/'));
  const pages = PAGES.map((p) => p.path + 'index.html');
  const pageUrls = PAGES.map((p) => p.path || './');
  const files = [
    ...pageUrls, 'manifest.webmanifest', 'favicon.ico', 'favicon.svg', 'style.css', 'room.css', 'hq.css', 'lab.css', 'benchmarks.css', 'side-projects.css',
    'world/world.json',   // the Headquarters page's outline of the world; its map library (site/maplibre/) is large and is kept once used
    'watch3d/flat.js', 'watch3d/stills/data.js', 'watch3d/stills/still.js',
    ...under('fonts', () => true), ...under('icons', () => true), ...under('js', (n) => n.endsWith('.js')),
    ...readdirSync(site).filter((n) => n.endsWith('.js') && n !== 'sw.js'),
  ].sort();
  for (const f of files) if (!existsSync(path.join(site, f.endsWith('/') ? f + 'index.html' : f))) bad(`shell: ${f} is missing`);
  for (const p of PAGES) {
    const title = (/<title>([^<]*)<\/title>/.exec(readFileSync(path.join(site, p.path, 'index.html'), 'utf8')) || [])[1] || '';
    if (p.title && !title.startsWith(p.title + ' — ')) bad(`${p.path}index.html: its title is "${title}", and js/pages.js says "${p.title}"`);
  }
  // The worker is an ordinary script and can't read js/pages.js, so its own list is checked against it here.
  const [, own] = /^const OWN = \[([^\]]*)\];/m.exec(readFileSync(path.join(site, 'sw.js'), 'utf8')) || [];
  const want = PAGES.map((p) => `'${p.path}'`).join(', ');
  if (own !== want) bad(`sw.js: OWN should be [${want}], the pages of js/pages.js`);
  const [, gone] = /^const MOVED = \{([^}]*)\};/m.exec(readFileSync(path.join(site, 'sw.js'), 'utf8')) || [];
  const wantGone = Object.entries(MOVED).map(([from, id]) => `'${from}': '${PAGES.find((p) => p.id === id).path}'`).join(', ');
  if (gone !== wantGone) bad(`sw.js: MOVED should be {${wantGone}}, as js/pages.js has it`);
  // Everything the pages themselves ask for must be in the list, or a page would open offline without it.
  for (const page of pages) {
    const html = readFileSync(path.join(site, page), 'utf8');
    for (const [tag, url] of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"#?]+)"[^>]*>/g)) {
      if (/^<link\b[^>]*\brel="canonical"/i.test(tag)) continue;
      if (!files.includes(path.posix.join(path.posix.dirname(page), url))) bad(`shell: ${page} loads ${url}, which shell.json doesn't list`);
    }
  }
  return files;
}

// ---- Brands that have stopped or are stopping: brands.json "status", keyed by the brand's name. Each is { state, label, note?,
// source, checked }. state is "closed", "closing" (still selling what is left) or "discontinued" (its owner stopped the name),
// and label is what the pages show. A year in "Closed 2024" is the year it stopped trading or making watches. Such a brand is
// never Worth a look or Recommended, so it can have no pick.
// "was" is the name a brand went by before, keyed by the name it has now; the old name's address still opens it.
const STATUS_LABEL = { closed: /^Closed \d{4}$/, closing: /^Winding down, closing by \S.*\d{4}$/, discontinued: /^Discontinued$/ };
const STATUS_KEYS = new Set(['state', 'label', 'note', 'source', 'checked']);
const addressOf = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');   // as brandSlug (site/js/util.js)
function checkStatus(B, P, names, bad) {
  const picked = new Set(P.picks.map((p) => P.rows[p.brandKey] || p.brandKey));
  for (const [name, st] of Object.entries(B.status || {})) {
    const at = `brands.json: status "${name}"`;
    if (!names.has(name)) bad(`${at} isn't a brand`);
    if (!st || typeof st !== 'object') { bad(`${at} should be { state, label, source, checked }`); continue; }
    for (const k of Object.keys(st)) if (!STATUS_KEYS.has(k)) bad(`${at} has "${k}", which isn't a field`);
    if (!STATUS_LABEL[st.state]) bad(`${at}: state is "closed", "closing" or "discontinued"`);
    else if (typeof st.label !== 'string' || !STATUS_LABEL[st.state].test(st.label)) bad(`${at}: a "${st.state}" label reads like ${{ closed: '"Closed 2024"', closing: '"Winding down, closing by July 2027"', discontinued: '"Discontinued"' }[st.state]}`);
    if (st.note !== undefined && (typeof st.note !== 'string' || !st.note)) bad(`${at}: note is one short line, or left out`);
    if (typeof st.source !== 'string' || !/^https:\/\/\S+$/.test(st.source)) bad(`${at}: source is an https address`);
    if (!/^\d{4}-\d\d-\d\d$/.test(st.checked || '')) bad(`${at}: checked is the date it was last looked at, as 2026-12-24`);
    if (picked.has(name)) bad(`${at}: it has a pick in picks.json, and a brand that has stopped can't be recommended`);
  }
  const taken = new Set([...names].map(addressOf));
  for (const [name, was] of Object.entries(B.was || {})) {
    const at = `brands.json: was "${name}"`;
    if (!names.has(name)) bad(`${at} isn't a brand`);
    if (typeof was !== 'string' || !was) { bad(`${at} should be the old name`); continue; }
    if (taken.has(addressOf(was))) bad(`${at}: the old name "${was}" has the same address as another brand or old name`);
    taken.add(addressOf(was));
  }
}

// ---- Where each brand is run from: brands.json "hq", keyed by the brand's name, for the map of head offices.
// { city, region?, country, lat, lon, precise: "address" | "city", source, checked, note?, row? }. A row that names more
// than one company keeps its own entry for the first, and each other company has one under its own name whose "row" says
// which row it belongs to. country is where the office is, so it may differ from the row's; then the note says why.
// Boxes are [south, north, west, east], rough on purpose: they catch a swapped or mistyped coordinate, not a wrong street.
const HQ_BOXES = {
  'Andorra': [[42.4, 42.7, 1.4, 1.8]], 'Isle of Man': [[54, 54.45, -4.85, -4.25]],
  'Australia': [[-43.7, -10, 112.9, 153.7]], 'Austria': [[46.3, 49.1, 9.5, 17.2]], 'Belarus': [[51.2, 56.2, 23.1, 32.8]],
  'Belgium': [[49.4, 51.6, 2.5, 6.4]], 'Canada': [[41.6, 83.2, -141.1, -52.6]], 'China': [[18, 53.6, 73.5, 135]],
  'Czech Republic': [[48.5, 51.1, 12, 18.9]], 'Denmark': [[54.5, 57.8, 8, 15.2]], 'Estonia': [[57.5, 59.7, 21.7, 28.2]],
  'Finland': [[59.7, 70.1, 20.5, 31.6]], 'France': [[41.3, 51.2, -5.2, 9.6]], 'Germany': [[47.2, 55.1, 5.8, 15.1]],
  'Hong Kong': [[22.1, 22.6, 113.8, 114.5]], 'Greece': [[34.8, 41.8, 19.3, 28.3]], 'Iceland': [[63.2, 66.6, -24.6, -13.4]], 'Indonesia': [[-11, 6, 95, 141]], 'India': [[6.7, 35.7, 68, 97.5]],
  'Ireland': [[51.4, 55.4, -10.5, -6]], 'Israel': [[29.4, 33.4, 34.2, 35.9]], 'Italy': [[35.4, 47.1, 6.6, 18.6]],
  'Japan': [[24, 45.6, 122.9, 146]], 'Liechtenstein': [[47, 47.3, 9.45, 9.65]], 'Lithuania': [[53.8, 56.5, 20.9, 26.9]], 'Luxembourg': [[49.4, 50.2, 5.7, 6.55]],
  'Malaysia': [[0.8, 7.5, 99.6, 119.3]], 'Monaco': [[43.72, 43.76, 7.4, 7.45]], 'Netherlands': [[50.7, 53.6, 3.3, 7.3]],
  'New Zealand': [[-47.4, -34.3, 166.3, 178.7]], 'Norway': [[57.9, 71.2, 4.5, 31.2]], 'Philippines': [[4.5, 21.2, 116.9, 126.7]], 'Poland': [[49, 54.9, 14.1, 24.2]], 'Qatar': [[24.4, 26.2, 50.7, 51.7]],
  'Portugal': [[36.9, 42.2, -9.6, -6.1]], 'Puerto Rico': [[17.9, 18.6, -67.3, -65.2]], 'Russia': [[41, 82, 19.6, 180]], 'Singapore': [[1.15, 1.48, 103.6, 104.1]],
  'Slovenia': [[45.4, 46.9, 13.3, 16.6]], 'South Korea': [[33, 38.7, 124.5, 131]], 'Spain': [[36, 43.8, -9.4, 4.4], [27.6, 29.5, -18.2, -13.3]],
  'Sweden': [[55.3, 69.1, 10.9, 24.2]], 'Switzerland': [[45.8, 47.9, 5.9, 10.6]], 'Taiwan': [[21.8, 25.4, 119.9, 122.1]],
  'Thailand': [[5.6, 20.5, 97.3, 105.7]], 'Turkey': [[35.8, 42.2, 25.6, 44.9]], 'UK': [[49.8, 60.9, -8.7, 1.8]],
  'United Arab Emirates': [[22.6, 26.1, 51.5, 56.4]], 'USA': [[24.4, 49.4, -125, -66.9], [18.9, 22.3, -160.3, -154.8], [51, 71.5, -180, -129.9]],
};
const HQ_KEYS = new Set(['city', 'region', 'country', 'lat', 'lon', 'precise', 'source', 'checked', 'note', 'row']);
function checkHeadOffices(B, rows, names, bad) {
  const HQ = B.hq || {}, country = new Map(rows.map((r) => [r[0], r[1].split('/')]));
  for (const n of names) if (!HQ[n]) bad(`brands.json: "${n}" has no hq`);
  for (const [k, h] of Object.entries(HQ)) {
    const at = `brands.json: hq "${k}"`;
    for (const f of Object.keys(h)) if (!HQ_KEYS.has(f)) bad(`${at} has "${f}", which isn't a field (a typo?)`);
    if (names.has(k)) { if ('row' in h) bad(`${at} is a brand of its own, so it takes no "row"`); }
    else if (!names.has(h.row)) bad(`${at} isn't a brand, and has no "row" naming the row it belongs to`);
    else if (!h.row.includes(k)) bad(`${at}: the row "${h.row}" doesn't name it`);
    for (const f of ['city', 'country', 'source', 'checked']) if (typeof h[f] !== 'string' || !h[f]) bad(`${at} has no ${f}`);
    for (const f of ['region', 'note']) if (f in h && (typeof h[f] !== 'string' || !h[f])) bad(`${at}: ${f} is empty; leave it out instead`);
    if (!['address', 'city'].includes(h.precise)) bad(`${at}: precise is "address" or "city"`);
    if (h.source && !/^https?:\/\/\S+$/.test(h.source)) bad(`${at}: source is not a web address`);
    if (h.checked && !/^\d{4}-\d{2}-\d{2}$/.test(h.checked)) bad(`${at}: checked is a date, YYYY-MM-DD`);
    if (!(Number.isFinite(h.lat) && Math.abs(h.lat) <= 90 && Number.isFinite(h.lon) && Math.abs(h.lon) <= 180)) { bad(`${at}: lat or lon is missing or out of range`); continue; }
    const boxes = HQ_BOXES[h.country];
    if (h.country && !boxes) bad(`${at}: there's no box for "${h.country}" in tools/data.mjs; add one`);
    if (boxes && !boxes.some(([s, n, w, e]) => h.lat >= s && h.lat <= n && h.lon >= w && h.lon <= e)) bad(`${at}: ${h.lat}, ${h.lon} isn't in ${h.country}`);
    const said = country.get(names.has(k) ? k : h.row);
    if (said && h.country && !said.includes(h.country) && !h.note) bad(`${at}: the list says ${said.join('/')}, the head office is in ${h.country}; say why in "note"`);
  }
}

// ---- The benchmark runs (docs/watch3d-benchmark.md). A run says what is known: a measure left out, or null, is unknown.
function checkBenchmarks(B, bad) {
  const w = { window: {} };
  vm.runInNewContext(readFileSync(path.join(repo, 'site', 'watches.js'), 'utf8'), w);
  const watches = new Map(w.window.WBMWatches.map((x) => [x.id, x])), groups = new Map(B.benchmarks.map((b) => [b.id, b]));
  const parts = new Set(B.parts.map((p) => p.id)), seen = new Set(), own = new Set();
  const KEYS = new Set(['id', 'benchmark', 'watch', 'model', 'agent', 'effort', 'brief', 'date', 'pr', 'commits', 'firstPrMinutes', 'fixRounds', 'totalMinutes', 'approx', 'triangles', 'drawCalls', 'warnings', 'loadSeconds', 'stalls', 'restarts', 'scores', 'scoredBy', 'notes', 'faults']);
  const NUMBERS = ['firstPrMinutes', 'fixRounds', 'totalMinutes', 'triangles', 'drawCalls', 'warnings', 'loadSeconds', 'stalls', 'restarts', 'pr'];
  for (const r of B.runs) {
    const at = `benchmarks.json: run "${r.id}"`;
    for (const k of ['id', 'benchmark', 'watch', 'model']) if (!r[k]) bad(`${at} has no ${k}`);
    for (const k of Object.keys(r)) if (!KEYS.has(k)) bad(`${at} has "${k}", which isn't a field (a typo?)`);
    if (seen.has(r.id)) bad(`${at} is listed twice`);
    seen.add(r.id);
    if (own.has(r.watch)) bad(`${at}: another run already has the watch ${r.watch}`);
    own.add(r.watch);
    const x = watches.get(r.watch);
    if ((groups.get(r.benchmark) || {}).version && !B.versions[r.brief]) bad(`${at}: brief is "${r.brief}", which isn't one of the versions`);
    if (!groups.has(r.benchmark)) bad(`${at} is of "${r.benchmark}", which isn't in benchmarks`);
    if (!x) bad(`${at} points at the watch "${r.watch}", which isn't in site/watches.js`);
    else {
      if (x.benchmark !== r.benchmark) bad(`${at}: its row in site/watches.js needs benchmark: '${r.benchmark}'`);
      if (x.builtBy !== r.model) bad(`${at} says ${r.model} built it, and site/watches.js says ${x.builtBy}`);
      for (const f of [`watch3d/watches/${r.watch}/index.js`, `watch/${r.watch}/index.html`, `og/watch/${r.watch}.webp`]) if (!existsSync(path.join(repo, 'site', f))) bad(`${at}: site/${f} is missing`);
    }
    for (const k of NUMBERS) if (r[k] != null && !(typeof r[k] === 'number' && r[k] >= 0)) bad(`${at}: ${k} should be a number, or null when it isn't known`);
    for (const k of r.approx || []) if (!NUMBERS.includes(k) || r[k] == null) bad(`${at}: approx names "${k}", which isn't one of its measures`);
    if (r.date != null && !/^\d{4}-\d\d-\d\d$/.test(r.date)) bad(`${at}: date should look like 2026-12-20`);
    for (const when of Object.keys(r.scores || {})) {
      if (!['first', 'final'].includes(when)) bad(`${at}: scores has "${when}"; it takes first and final`);
      for (const [p, n] of Object.entries(r.scores[when] || {})) {
        if (!parts.has(p)) bad(`${at}: scores.${when} has "${p}", which isn't a part`);
        if (n !== null && !(Number.isInteger(n) && n >= 0 && n <= 5)) bad(`${at}: scores.${when}.${p} should be a whole number from 0 to 5, or null`);
      }
    }
    if (Object.values(r.scores || {}).some((s) => Object.values(s || {}).some((n) => n != null)) && !r.scoredBy) bad(`${at} has scores and no scoredBy`);
  }
  for (const [id, x] of watches) if (x.benchmark && !own.has(id)) bad(`benchmarks.json: ${id} is a benchmark build in site/watches.js and has no run, so no page lists it`);
  for (const [g, id] of Object.entries(w.window.WBMFeatured)) if (!groups.has(g) || (watches.get(id) || {}).benchmark !== g) bad(`watches.js: WBMFeatured names "${id}" for ${g}, which isn't one of that benchmark's builds`);
  for (const b of B.benchmarks) if (b.version) {
    const { version, problems } = checkFrozen(b.id);
    problems.forEach(bad);
    if (version && version !== b.version) bad(`benchmarks.json: ${b.id} says ${b.version}, and the latest frozen version is ${version}`);
  }
}

// ---- The families (window.WBMFamilies in site/watches.js): one model in several sizes, each a watch of its own. Their
// options must join into one table (kit/family.js), and the size each is called by must be the watch's own (sizes.js).
async function checkFamilies(bad) {
  const w = { window: {} }, kit = (f) => import(pathToFileURL(path.join(repo, 'site', 'watch3d', ...f.split('/'))).href);
  vm.runInNewContext(readFileSync(path.join(repo, 'site', 'watches.js'), 'utf8'), w);
  const [{ joinSizes }, { SIZES }] = await Promise.all([kit('kit/family.js'), kit('sizes.js')]);
  const ids = new Set(w.window.WBMWatches.map((x) => x.id)), seen = new Set(), names = new Set();
  // A watch whose face isn't drawn can't be chosen: its own address silently opens another watch.
  const drawn = readFileSync(path.join(repo, 'site', 'dials.js'), 'utf8');
  for (const x of w.window.WBMWatches) if (!drawn.includes(`{ n: '${x.face.replace(/'/g, "\\'")}'`)) bad(`watches.js: ${x.id} has the face "${x.face}", which isn't in the list D of site/dials.js, so its page would open another watch`);
  for (const f of w.window.WBMFamilies) {
    const at = `watches.js: family "${f.id}"`;
    if (names.has(f.id) || ids.has(f.id)) bad(`${at}: another family or watch has that id`);
    names.add(f.id);
    if (!f.name || f.sizes.length < 2) { bad(`${at} needs a name and two sizes or more`); continue; }
    const given = {};
    for (const s of f.sizes) {
      if (!ids.has(s.watch)) { bad(`${at}: ${s.watch} isn't in WBMWatches`); continue; }
      if (seen.has(s.watch)) bad(`${at}: ${s.watch} is already a size`);
      seen.add(s.watch);
      const size = SIZES[s.watch] || {}, mm = size.called ?? size.diameter;   // called: the size the maker sells it as, where that isn't the width
      if (s.name !== `${mm} mm`) bad(`${at}: ${s.watch} is called "${s.name}", and sizes.js says ${mm} mm`);
      given[s.watch] = (await kit(`watches/${s.watch}/index.js`)).about.options;
    }
    if (f.sizes.every((s) => ids.has(s.watch))) try { joinSizes(f, given); } catch (err) { bad(`${at}: ${err.message}`); }
  }
}

/** The picks that are also built in 3D: watch3d is a watch in site/watches.js, watch3dRef a version of it or of another size of its family. */
async function checkPicks3d(picks, bad) {
  const w = { window: {} };
  vm.runInNewContext(readFileSync(path.join(repo, 'site', 'watches.js'), 'utf8'), w);
  const ids = new Set(w.window.WBMWatches.map((x) => x.id));
  for (const p of picks) {
    const at = `picks.json: ${p.key}`;
    if (p.watch3d === undefined) { if (p.watch3dRef !== undefined) bad(`${at} has a watch3dRef and no watch3d`); continue; }
    if (!ids.has(p.watch3d)) { bad(`${at}: watch3d is "${p.watch3d}", which isn't in site/watches.js`); continue; }
    if (p.watch3dRef === undefined) continue;
    const f = w.window.WBMFamilies.find((x) => x.sizes.some((s) => s.watch === p.watch3d)), refs = [];
    for (const id of f ? f.sizes.map((s) => s.watch) : [p.watch3d]) {
      const { about } = await import(pathToFileURL(path.join(repo, 'site', 'watch3d', 'watches', id, 'index.js')).href);
      if (about.options) refs.push(...about.options.models.map((m) => m.ref));
    }
    if (!refs.includes(p.watch3dRef)) bad(`${at}: watch3dRef is "${p.watch3dRef}", which isn't a version of ${p.watch3d}`);
  }
}

// ---- The cool movements (site/data/movements.json; site/js/cool.js; docs/watch3d-playbook.md, section 2.4): { why, view?, only?, with? }
// by the watch's id. Whether a movement is worth it is a person's call. What can be checked here: that a movement shown through the
// case back is really built (its watch loads a movement*.js or works.js), and that versions and views are ones the watch has.
const COOL_VIEWS = ['back', 'front', 'hero', 'side'], COOL_KEYS = new Set(['why', 'view', 'only', 'with']);
/** Every file a watch's index.js brings in, itself included. */
function filesOf(id) {
  const seen = new Set(), todo = [path.join(repo, 'site', 'watch3d', 'watches', id, 'index.js')];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f) || !existsSync(f)) continue;
    seen.add(f);
    for (const [, from] of readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) todo.push(path.resolve(path.dirname(f), from));
  }
  return [...seen];
}
async function checkMovements(M, bad) {
  const w = { window: {} };
  vm.runInNewContext(readFileSync(path.join(repo, 'site', 'watches.js'), 'utf8'), w);
  const ids = new Set(w.window.WBMWatches.map((x) => x.id)), order = Object.keys(M);
  if (order.join() !== [...order].sort().join()) bad('movements.json: keep the ids in alphabetical order');
  for (const [id, m] of Object.entries(M)) {
    const at = `movements.json: ${id}`;
    if (!ids.has(id)) { bad(`${at} isn't a watch in site/watches.js`); continue; }
    for (const k of Object.keys(m)) if (!COOL_KEYS.has(k)) bad(`${at} has "${k}", which isn't a field (a typo?)`);
    if (typeof m.why !== 'string' || m.why.length < 20 || m.why.length > 90 || /[.\s]$/.test(m.why)) bad(`${at}: why is one line of 20 to 90 letters saying what there is to see, with no full stop`);
    if (m.view !== undefined && (m.view === 'back' || !COOL_VIEWS.includes(m.view))) bad(`${at}: view is ${COOL_VIEWS.slice(1).join(', ')}, or left out for the case back`);
    if (!m.view && !filesOf(id).some((f) => /^(movement[^/]*|works)\.js$/.test(path.basename(f)))) bad(`${at} shows its movement through the case back, and its files have no movement.js: only a movement built in 3D can have the mark`);
    if ((m.only === undefined) !== (m.with === undefined)) bad(`${at}: only (the references) and with (what they have, in words: "the display back") go together`);
    if (m.only === undefined) continue;
    const { about } = await import(pathToFileURL(path.join(repo, 'site', 'watch3d', 'watches', id, 'index.js')).href), refs = about.options ? about.options.models.map((x) => x.ref) : [];
    if (!Array.isArray(m.only) || !m.only.length) { bad(`${at}: only is a list of references`); continue; }
    for (const r of m.only) if (!refs.includes(r)) bad(`${at}: only has "${r}", which isn't one of its versions${refs.length ? ` (${refs.slice(0, 6).join(', ')})` : ': it has none'}`);
    if (refs.length && refs.every((r) => m.only.includes(r))) bad(`${at}: only names every version, so leave it out`);
  }
}

// ---- 904L steel (site/data/steel.json; site/js/steel.js; docs/watch3d-playbook.md, section 2.4): per watch id (and per version
// group where a watch comes in several materials), words (the maker's own words), url (https address of the maker's page),
// date (YYYY-MM-DD), and for two-tone or precious-metal-bezel models parts (steel parts only) and tag (e.g. "904L steel and gold").
const STEEL_FLAT_KEYS = new Set(['words', 'url', 'date', 'parts', 'tag']);
const STEEL_VER_KEYS = new Set(['versions', 'some']);
const STEEL_GROUP_KEYS = new Set(['refs', 'default', 'words', 'url', 'date', 'parts', 'tag']);
/** Top-level object keys directly from JSON text, so a duplicate watch id cannot hide behind JSON.parse. */
function topLevelKeys(raw) {
  const keys = [];
  let depth = 0, inStr = false, esc = false, buf = '', expectKey = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (inStr) {
      if (esc) { buf += c; esc = false; }
      else if (c === '\\') { buf += c; esc = true; }
      else if (c === '"') { inStr = false; if (expectKey) { keys.push(JSON.parse(`"${buf}"`)); expectKey = false; } }
      else buf += c;
      continue;
    }
    if (c === '"') { inStr = true; buf = ''; expectKey = depth === 1 && expectKey; continue; }
    if (c === '{' || c === '[') { depth++; if (depth === 1 && c === '{') expectKey = true; }
    else if (c === '}' || c === ']') { depth--; expectKey = false; }
    else if (c === ',' && depth === 1) expectKey = true;
    else if (c === ':' && depth === 1) expectKey = false;
  }
  return keys;
}
function validDate(s) {
  const m = /^(\d{4})-(0[1-9]|1[0-2])-(\d\d)$/.exec(s || '');
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
async function checkSteel(rawText, S, bad) {
  const w = { window: {} };
  vm.runInNewContext(readFileSync(path.join(repo, 'site', 'watches.js'), 'utf8'), w);
  const ids = new Set(w.window.WBMWatches.map((x) => x.id));
  const seenIds = new Set();
  for (const k of topLevelKeys(rawText)) {
    if (seenIds.has(k)) bad(`steel.json: "${k}" is tagged twice`);
    seenIds.add(k);
  }
  const order = Object.keys(S);
  if (order.join() !== [...order].sort().join()) bad('steel.json: keep the ids in alphabetical order');
  const checkClaim = (g, at) => {
    if (typeof g.words !== 'string' || !g.words.trim()) bad(`${at}: words should be the maker's own words for the steel`);
    if (typeof g.url !== 'string' || !/^https:\/\/\S+$/.test(g.url)) bad(`${at}: url should be an https address`);
    if (!validDate(g.date)) bad(`${at}: date is the day it was read, as 2026-12-30`);
    if (g.parts !== undefined && (typeof g.parts !== 'string' || !g.parts.trim())) bad(`${at}: parts is a short line naming the steel parts, or left out`);
    if (g.tag !== undefined && (typeof g.tag !== 'string' || !/^904L steel\b/.test(g.tag))) bad(`${at}: tag should start with "904L steel" (e.g. "904L steel and gold")`);
    if (g.tag !== undefined && !g.parts) bad(`${at}: tag is for partial 904L watches and goes with parts`);
  };
  for (const [id, e] of Object.entries(S)) {
    const at = `steel.json: ${id}`;
    if (!ids.has(id)) { bad(`${at} isn't a watch in site/watches.js`); continue; }
    if (!e || typeof e !== 'object' || Array.isArray(e)) { bad(`${at} should be an object`); continue; }
    if (e.versions === undefined) {
      for (const k of Object.keys(e)) if (!STEEL_FLAT_KEYS.has(k)) bad(`${at} has "${k}", which isn't a field (a typo?)`);
      checkClaim(e, at);
      continue;
    }
    for (const k of Object.keys(e)) if (!STEEL_VER_KEYS.has(k)) bad(`${at} has "${k}", which isn't a field (a typo?)`);
    if (!Array.isArray(e.versions) || !e.versions.length) { bad(`${at}: versions should be a non-empty list`); continue; }
    const { about } = await import(pathToFileURL(path.join(repo, 'site', 'watch3d', 'watches', id, 'index.js')).href);
    const refs = about.options ? about.options.models.map((x) => x.ref) : [];
    const seenRefs = new Set();
    e.versions.forEach((g, i) => {
      const gat = `${at}, version group ${i + 1}`;
      if (!g || typeof g !== 'object' || Array.isArray(g)) { bad(`${gat} should be an object`); return; }
      for (const k of Object.keys(g)) if (!STEEL_GROUP_KEYS.has(k)) bad(`${gat} has "${k}", which isn't a field (a typo?)`);
      checkClaim(g, gat);
      if (!Array.isArray(g.refs) || !g.refs.length) { bad(`${gat}: refs should be a non-empty list of references`); return; }
      for (const r of g.refs) {
        if (!refs.includes(r)) bad(`${gat}: "${r}" isn't one of ${id}'s versions${refs.length ? ` (${refs.slice(0, 6).join(', ')})` : ': it has none'}`);
        if (seenRefs.has(r)) bad(`${gat}: reference "${r}" is tagged twice`);
        seenRefs.add(r);
      }
      const isFirst = refs.length > 0 && g.refs.includes(refs[0]);
      if (Boolean(g.default) !== isFirst) bad(`${gat}: default should be ${isFirst ? 'true (contains the default reference ' + refs[0] + ')' : 'left out'}`);
    });
    const isSome = seenRefs.size < refs.length;
    if (Boolean(e.some) !== isSome) bad(`${at}: some should be ${isSome ? 'true (not every version is 904L)' : 'left out (every version is covered)'}`);
    if (e.versions.length === 1 && !isSome) bad(`${at}: a single version group covering every version should use the flat form`);
  }
}

// ---- The 3D watches' prices (site/data/watch-prices.json; docs/watch3d-playbook.md, section 2.4, has the form). Every version
// of every watch in site/watches.js has an entry, even if it says that no price was found.
const STATES = ['request', 'discontinued', 'unknown'], READ = ['maker', 'archive', 'dealer', 'press'];
async function watchList(prices, bad) {
  const { sellers } = JSON.parse(read('duties'));
  const w = { window: {} }, out = {};
  vm.runInNewContext(readFileSync(path.join(repo, 'site', 'watches.js'), 'utf8'), w);
  const from = (...p) => import(pathToFileURL(path.join(repo, 'site', 'watch3d', ...p)).href);
  const sold = {};   // how many versions each watch's own file gives it
  const { choicesOf, readOptions } = await from('kit', 'options.js'), ids = w.window.WBMWatches.map((x) => x.id);
  // The versions we make up (docs/watch3d-reimagined.md): readOptions wants a name that is no maker's reference, the real version each is a
  // take on, and the line that says what the idea is, and refuses one among the real versions, so a watch always opens on a real one. A
  // price or a market figure for one is refused below, as for any key that is not a version sold.
  const checkReimagined = (options, watch, bad) => {
    if (!options) return;
    const at = `watches/${watch.id}`;
    let sold = null;
    try { sold = readOptions(options); } catch (err) { bad(`${at}: ${err.message}`); return; }
    for (const m of sold.reimagined) {
      if (m.brand !== watch.brand) bad(`${at}: ${m.ref} says it is not made by "${m.brand}", and the watch's brand is "${watch.brand}"`);
      if (m.idea.length > 80 || /[.!]$/.test(m.idea)) bad(`${at}: the idea of ${m.ref} should be one short line without a full stop, 80 letters at most`);
      if (/\$|£|€|\b(?:ref|reference|buy|price)\b/i.test(m.idea) || sold.models.some((x) => m.idea.toUpperCase().includes(x.ref.toUpperCase()))) bad(`${at}: the idea of ${m.ref} has a price or a reference in it`);
    }
  };
  for (const id of Object.keys(prices)) if (!ids.includes(id)) bad(`watch-prices.json: "${id}" isn't a watch in site/watches.js`);
  const entry = (e, at) => {
    const FIELDS = ['state', 'amount', 'currency', 'by', 'source', 'url', 'date', 'year', 'note', 'every', 'direct', 'offer', 'vat'];
    for (const k of Object.keys(e)) if (!FIELDS.includes(k)) bad(`${at} has "${k}", which isn't a field (a typo?)`);
    // What a total is worked from (js/pay.js, docs/sales-tax.md).
    if (e.direct !== undefined && !sellers[e.direct]) bad(`${at}: direct names a seller in data/duties.json`);
    if (e.offer !== undefined && !(e.offer > 0 && e.offer < e.amount)) bad(`${at}: offer is a lower amount in the same currency`);
    if (e.vat !== undefined && !(e.vat > 0 && e.vat < 30)) bad(`${at}: vat is the percentage in the amount that a US order doesn't pay`);
    if (e.state !== undefined && !STATES.includes(e.state)) bad(`${at}: state is ${STATES.join(', ')}, or left out for a watch with a price`);
    if (!/^\d{4}-(0[1-9]|1[0-2])-\d\d$/.test(e.date || '')) bad(`${at}: date is the day it was checked, like 2026-12-22`);
    if (e.amount !== undefined ? !(typeof e.amount === 'number' && e.amount > 0) : !e.state) bad(`${at}: amount should be the price as a number`);
    if (e.amount !== undefined && ['request', 'unknown'].includes(e.state)) bad(`${at} is "${e.state}" and has an amount`);
    if (e.state === 'unknown') { if (!e.note) bad(`${at} is unknown and has no note saying why`); return; }
    if (!READ.includes(e.by)) bad(`${at}: by says who gives it: ${READ.join(', ')}`);
    if (!e.source || !/^https:\/\//.test(e.url || '')) bad(`${at} needs the source's name and its https address`);
    if (e.state === 'discontinued' && e.amount && !(e.year > 1900)) bad(`${at}: year is the year of the last list price`);
  };
  // What it trades for: new from a dealer outside the maker's network (grey), and pre-owned (used). In the details only.
  const market = (g, at) => {
    for (const k of Object.keys(g)) if (!['for', 'match', 'grey', 'used'].includes(k)) bad(`${at} has "${k}", which isn't a field (a typo?)`);
    for (const k of ['grey', 'used']) {
      const m = g[k], here = `${at}: ${k}`;
      if (!m) { bad(`${here} is missing. With no market yet it is {"state": "thin", "date": "..."}; where no site could be read, {"state": "unread", "note": "...", "date": "..."}`); continue; }
      for (const f of Object.keys(m)) if (!['state', 'low', 'high', 'currency', 'basis', 'count', 'source', 'url', 'date', 'note'].includes(f)) bad(`${here} has "${f}", which isn't a field (a typo?)`);
      if (!/^\d{4}-(0[1-9]|1[0-2])-\d\d$/.test(m.date || '')) bad(`${here}: date is the day it was checked, like 2026-12-22`);
      if (m.state) { if (!['thin', 'unread'].includes(m.state) || m.low || m.high) bad(`${here}: state is thin or unread, with no figures`); if (m.state === 'unread' && !m.note) bad(`${here} is unread and has no note saying why`); continue; }
      if (!(m.low > 0 && m.high >= m.low)) bad(`${here}: low and high should be a range (the same number twice for one figure)`);
      if (!['asking', 'sold'].includes(m.basis)) bad(`${here}: basis is asking or sold`);
      if (!m.source || !/^https:\/\//.test(m.url || '')) bad(`${here} needs the source's name and its https address`);
    }
  };
  /** The groups of versions a watch's market figures are for, and which group each version is in (left out where one covers all). */
  const groups = (list, about, keys, at) => {
    if (!list) return {};
    list.forEach((g, i) => { market(g, `${at}, market ${i + 1}`); if ((list.length > 1 || g.match) && !g.for) bad(`${at}, market ${i + 1} covers some versions: "for" should say which`); });
    if (list.length === 1 && !list[0].match) return { market: list };
    const models = new Map((about.options ? about.options.models : (about.straps || []).map((s) => ({ ref: s.id, strap: s.id }))).map((m) => [m.ref, m]));
    const fits = (m, match) => Object.entries(match || {}).every(([k, v]) => [].concat(v).includes(m[k]));
    const where = {};
    for (const k of keys) {
      const hits = list.map((g, i) => (fits(models.get(k.split('+')[0]) || {}, g.match) ? i : -1)).filter((i) => i >= 0);
      if (hits.length > 1) bad(`${at}: "${k}" is in more than one market group`);
      if (hits.length) where[k] = hits[0]; else where[k] = -1;
    }
    list.forEach((g, i) => { if (!Object.values(where).includes(i)) bad(`${at}, market ${i + 1} matches no version`); });
    return { market: list.map(({ match, ...g }) => g), at: where };
  };
  for (const id of ids) {
    const { about } = await from('watches', id, 'index.js'), { keys, words } = choicesOf(about), at = `watch-prices.json: ${id}`;
    checkReimagined(about.options, w.window.WBMWatches.find((x) => x.id === id), bad);
    sold[id] = keys.length;
    let p = prices[id];
    if (p && p.same) { if (!prices[p.same] || prices[p.same].same) bad(`${at} is the same as "${p.same}", which has no entry of its own`); p = prices[p.same]; }
    if (!p) { bad(`${at} has no entry. Add its US list price${keys.length ? `, one for each of ${keys.slice(0, 4).join(', ')}${keys.length > 4 ? ` and ${keys.length - 4} more` : ''}` : ''}, or {"state": "unknown", "note": "...", "date": "..."}`); continue; }
    const more = { ...(words ? { choices: words, versions: keys.length } : {}), ...groups(p.market, about, keys, at) }, { market: _, ...one } = p;
    if (!p.versions) {
      entry(one, at);
      if (keys.length && !p.every) bad(`${at} comes in ${words}: give "versions" an entry for each, or say in "every" why one price holds for all`);
      out[id] = { ...more, price: one };
      continue;
    }
    for (const k of keys) if (!p.versions[k]) bad(`${at} has no entry for "${k}"`);
    for (const [k, e] of Object.entries(p.versions)) { if (keys.includes(k)) entry(e, `${at} "${k}"`); else bad(`${at} has "${k}", which isn't one of its versions`); }
    out[id] = { ...more, prices: Object.fromEntries(keys.filter((k) => p.versions[k]).map((k) => [k, p.versions[k]])) };
  }
  // The page's line of how many there are ("61 watches · 262 versions", count in js/watch-prices.js), worked out again here from
  // the watches' own files; and every watch in it must have its count of versions.
  const { makePrices } = await import(pathToFileURL(path.join(repo, 'site', 'js', 'watch-prices.js')).href);
  const all = w.window.WBMWatches, lines = new Set(all.filter((x) => x.listed).map((x) => x.id));
  // Each watch's brand in the lists (WBMBrands in site/watches.js): the longest of the guide's brands its name starts with.
  const guide = [...JSON.parse(read('brands')).tiers.flatMap((t) => t.rows.map((r) => r[0])), ...Object.keys(JSON.parse(read('picks')).rows)].sort((a, b) => b.length - a.length);
  for (const x of all) {
    const b = guide.find((n) => x.name.toLowerCase().startsWith(`${n.toLowerCase()} `));
    if (!b) bad(`watches.js: "${x.name}" doesn't start with the name of a brand in brands.json`);
    else if (b.toLowerCase() !== x.brand.toLowerCase()) bad(`watches.js: the lists put "${x.name}" under "${x.brand}", but the guide calls the brand "${b}". Correct WBMBrands`);
  }
  let versions = 0;
  for (const x of all) if (lines.has(x.line || x.id)) versions += Math.max(1, sold[x.id]);
  const says = makePrices(out).count(all), should = `${lines.size} watches · ${versions} versions`;
  if (says !== should) bad(`the page's count says "${says}", but the watches' own files make it "${should}"`);
  return out;
}

// ---- The side projects (docs/side-projects.md): what tools/embeds.mjs makes the Side projects page's cards from.
// Every page, hand-written or made, links to the Legal page at its foot (tools/embeds.mjs writes the link; a side project's
// page, such as the garage, has it written in by hand).
function checkLegalFoot(bad) {
  const site = path.join(repo, 'site'), legal = path.join(site, 'legal', 'index.html');
  const pages = readdirSync(site, { recursive: true }).filter((f) => f.endsWith('.html'));
  const without = pages.filter((f) => {
    const href = (/<p class="legal-foot"><a href="([^"]*)">Legal<\/a><\/p>/.exec(readFileSync(path.join(site, f), 'utf8')) || [])[1];
    if (!href) return true;
    // 404.html is shown at any address, so its link starts at the site's root.
    const to = href.startsWith('/') ? path.join(site, href) : path.join(site, path.dirname(f), href);
    return path.join(to, 'index.html') !== legal;
  });
  if (without.length) bad(`no "Legal" link at the foot of ${without.length} of ${pages.length} pages: ${without.slice(0, 5).join(', ')}`);
}

function checkProjects(bad) {
  const { projects } = JSON.parse(read('projects')), KEYS = ['title', 'line', 'picture', 'alt', 'address'], seen = new Set();
  if (!Array.isArray(projects) || !projects.length) return bad('projects.json: projects should list at least one project');
  projects.forEach((p, i) => {
    const at = `projects.json: ${p.title ? `"${p.title}"` : `entry ${i}`}`;
    for (const k of KEYS) if (typeof p[k] !== 'string' || !p[k].trim()) bad(`${at} has no ${k}`);
    for (const k of Object.keys(p)) if (!KEYS.includes(k)) bad(`${at} has "${k}", which isn't a field (a typo?)`);
    for (const f of [`${p.picture}.webp`, `${p.picture}-800w.webp`]) if (!existsSync(path.join(repo, 'site', 'img', f))) bad(`${at}: site/img/${f} is missing (tools/project-picture.mjs makes it)`);
    if (!/^(?:[a-z0-9-]+\/)+$/.test(p.address) || !existsSync(path.join(repo, 'site', p.address, 'index.html'))) bad(`${at}: address is a page's folder under site/, such as "garage/", not "${p.address}"`);
    if (seen.has(p.address)) bad(`${at}: another project has the address ${p.address}`);
    seen.add(p.address);
  });
}

export async function build({ check = false } = {}) {
  const text = Object.fromEntries(SOURCES.map((n) => [n, read(n)]));
  const D = Object.fromEntries(SOURCES.map((n) => [n, JSON.parse(text[n])]));
  const mod = (f) => import(pathToFileURL(path.join(repo, 'site', 'js', ...f.split('/'))).href);
  const [{ LAB }, { tagPick }, { makeSteel }, { PAGES, MOVED, pathOf }, { SITE_URL, SITE_NAME }] = await Promise.all([mod('data/labs.js'), mod('tags.js'), mod('steel.js'), mod('pages.js'), mod('site.js')]);
  const problems = [];
  const bad = (msg) => problems.push(msg);

  // ---- The site's address (site/js/site.js)
  if (!/^https:\/\/[^?#]+\/$/.test(SITE_URL || '')) bad(`site/js/site.js: SITE_URL must be an https URL ending in "/", got ${JSON.stringify(SITE_URL)}`);
  if (!SITE_NAME || typeof SITE_NAME !== 'string') bad('site/js/site.js: SITE_NAME is missing');

  // ---- The brands
  const B = D.brands, rows = B.tiers.flatMap((t) => t.rows), names = new Set();
  for (const r of rows) {
    if (names.has(r[0])) bad(`brands.json: "${r[0]}" is listed twice`);
    names.add(r[0]);
    const rating = B.ratings[r[0]];
    if (!rating) { bad(`brands.json: "${r[0]}" has no ratings`); continue; }
    const marks = rating.slice(0, 4);   // known, value, cred, cool: 1 to 5 each, or all 0 for a brand not rated yet
    if (!(marks.every((n) => n === 0) || marks.every((n) => Number.isInteger(n) && n >= 1 && n <= 5))) bad(`brands.json: "${r[0]}" ratings must be 1 to 5, or all 0 for not rated yet`);
  }
  for (const k of Object.keys(B.links)) if (!names.has(k)) bad(`brands.json: links has "${k}", which isn't a brand`);
  for (const k of Object.keys(B.ratings)) if (!names.has(k)) bad(`brands.json: ratings has "${k}", which isn't a brand`);
  for (const k of Object.keys(B.why)) if (!names.has(k)) bad(`brands.json: why has "${k}", which isn't a brand`);
  for (const k of B.micro) if (!names.has(k)) bad(`brands.json: micro has "${k}", which isn't a brand`);
  for (const k of Object.keys(D.models)) if (!names.has(k)) bad(`models.json: "${k}" isn't a brand`);
  // A brand's case steel: [level, one line saying which steel and on which models]. 904L is the grade itself; own is a maker's
  // own high-grade alloy whose make-up isn't published as 904L.
  for (const [k, s] of Object.entries(B.steel || {})) {
    if (!names.has(k)) bad(`brands.json: steel has "${k}", which isn't a brand`);
    if (!Array.isArray(s) || !['904L', 'own'].includes(s[0]) || typeof s[1] !== 'string' || !s[1]) bad(`brands.json: steel "${k}" should be ["904L" or "own", "which steel, on which models"]`);
  }
  checkHeadOffices(B, rows, names, bad);
  checkStatus(B, D.picks, names, bad);

  // ---- The photos every record names
  const photo = (name, where) => { if (name && !D.photos.photos[name]) bad(`${where}: no photo "${name}" (photos.json; add it with tools/photos.mjs)`); };
  for (const [k, l] of Object.entries(B.links)) photo(l.img, `brands.json: links "${k}"`);
  for (const [k, list] of Object.entries(D.models)) list.forEach((m) => photo(m.pic, `models.json: "${k}" ${m.name}`));

  // ---- The picks
  const P = D.picks, keys = new Set(), tags = new Map(P.filters);
  for (const p of P.picks) if (!['core', 'step-up', 'nolimit'].includes(p.tier)) bad(`picks.json: ${p.key || p.img} has the tier "${p.tier}"; use core, step-up or nolimit`);
  // The tags the page adds from what a pick says (tags.js) and from data/steel.json, so the search finds a pick by every filter it is under.
  const steel = makeSteel(D.steel);
  const tagged = P.picks.map((p) => { const q = structuredClone(p); tagPick(q, steel); return q; });
  for (const p of P.picks) {
    if (keys.has(p.key)) bad(`picks.json: the key "${p.key}" is used twice`);
    if (p.state !== undefined && p.state !== 'discontinued') bad(`picks.json: ${p.key}: state is "discontinued" (no total on an old list price), or left out`);
    keys.add(p.key);
    photo(p.img, `picks.json: ${p.key}`);
    const row = P.rows[p.brandKey] || p.brandKey;
    if (!names.has(row)) bad(`picks.json: ${p.key} belongs to the brand "${row}", which isn't in brands.json (rows maps a pick's brandKey to its row)`);
    for (const t of p.tags || []) {
      if (!tags.has(t)) bad(`picks.json: ${p.key} has the tag "${t}", which no filter has`);
      if (t === '904l') bad(`picks.json: ${p.key} should not set "904l" by hand; it comes from site/data/steel.json`);
    }
    if (p.reserveH !== undefined && !(typeof p.reserveH === 'number' && p.reserveH > 0)) bad(`picks.json: ${p.key}: reserveH is the power reserve in hours, or left out for a quartz watch`);
    if (!p.reserveH && (p.tags || []).includes('long')) bad(`picks.json: ${p.key} has the tag "long" and no reserveH`);
    for (const [h] of P.how[p.key] || []) if (!P.functions[h]) bad(`picks.json: how.${p.key} names "${h}", which functions doesn't describe`);
  }
  for (const k of Object.keys(P.how)) if (!keys.has(k)) bad(`picks.json: how has "${k}", which isn't a pick`);
  for (const k of Object.keys(P.why)) if (!keys.has(k)) bad(`picks.json: why has "${k}", which isn't a pick`);
  checkSuperlatives(P, bad);

  // ---- The releases: newest merge first, each id (the pull request's number) once
  const ids = new Set();
  D.releases.forEach((r, i) => {
    if (!r.id || !r.date || !r.title) bad(`releases.json: entry ${i} needs an id, a date and a title`);
    if (ids.has(r.id)) bad(`releases.json: the id ${r.id} is used twice`);
    if (i && r.date > D.releases[i - 1].date) bad(`releases.json: ${r.id} is dated after the entry above it (newest first)`);
    ids.add(r.id);
  });

  checkBenchmarks(D.benchmarks, bad);
  checkProjects(bad);
  checkLegalFoot(bad);
  await checkFamilies(bad);
  await checkPicks3d(P.picks, bad);
  await checkMovements(D.movements, bad);
  await checkSteel(text.steel, D.steel, bad);
  await checkBakes(bad);      // baked shading is of the shapes the watches have now (tools/bake/check.mjs)
  await checkTruck(bad);      // and the garage truck's light of the shapes it has (tools/bake/truck-check.mjs)
  checkPrices(bad);           // rates.json and every non-USD price in site data and HTML (tools/prices-check.mjs)
  const watchText = record(await watchList(JSON.parse(read('watch-prices')), bad));

  const shell = shellFiles(PAGES, MOVED, bad);

  // The one other site a page may ask: the Headquarters page's tile server. Its address and the policies that allow it go together.
  const tiles = new URL((await import('../site/js/map-source.js')).TILES, 'https://self.invalid/').origin, may = tiles === 'https://self.invalid' ? "connect-src 'self';" : `connect-src 'self' ${tiles};`;
  const rules = readFileSync(path.join(repo, 'cloudflare', '_headers'), 'utf8').split(/\n(?=\/)/);
  if (!readFileSync(path.join(repo, 'site', 'headquarters', 'index.html'), 'utf8').includes(may)) bad(`site/headquarters/index.html: the policy should have "${may}", for TILES in site/js/map-source.js`);
  for (const at of ['/headquarters/*', '/maplibre/*']) if (!rules.some((r) => r.startsWith(at + '\n') && r.includes('! Content-Security-Policy') && r.includes(may))) bad(`cloudflare/_headers: ${at} should have "${may}", for TILES in site/js/map-source.js`);

  if (problems.length) {
    for (const p of problems) console.error(p);
    throw new Error(`${problems.length} problem${problems.length > 1 ? 's' : ''} in site/data/`);
  }

  // ---- search.json. The words each entry is found by are the ones the page shows beside it (nav.js reads these).
  // guide:  [heading, its id] on the How to buy page
  // picks:  [name, the chips and the names of the filters it belongs to, key]
  // lab:    {id: other names the cards use for what that working model shows}
  // brands: [name, country and standout watch, how many of those always show]
  // models: [name, the brand's place in brands, the line's place under its brand]
  const label = Object.fromEntries(P.filters);
  const plain = (h) => h.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&');
  const guide = [...readFileSync(path.join(repo, 'site', pathOf('guide'), 'index.html'), 'utf8').matchAll(/<h3(?: id="([^"]+)")?>([\s\S]*?)<\/h3>/g)].map(([, id, h]) => {
    if (!id) throw new Error(`site/${pathOf('guide')}index.html: the heading "${plain(h)}" needs an id, for the search to go to`);
    return [plain(h), id];
  });
  const search = {
    guide,
    picks: tagged.map((p) => [p.brand + ' ' + p.model, uniq([...(p.chips || []), ...(p.tags || []).map((t) => label[t])]).join(SEP), p.key]),
    lab: Object.fromEntries(LAB.map(([id, name]) => [id, uniq([name, ...Object.values(P.functions).filter((h) => h.demo && h.demo.split('-')[0] === id).map((h) => h.n)]).slice(1)])),
    brands: rows.map((r) => [r[0], [r[1], r[4], (D.brands.was || {})[r[0]]].filter(Boolean).join(SEP), r[1] ? 1 : 0]),
    models: rows.flatMap((r, b) => (D.models[r[0]] || []).map((m, i) => [m.name, b, i])),
  };
  const searchText = record(search);
  const index = {
    files: { ...Object.fromEntries(SOURCES.map((n) => [n, fingerprint(text[n])])), search: fingerprint(searchText), 'watch-list': fingerprint(watchText) },
    counts: { picks: P.picks.length, brands: rows.length, models: search.models.length, photos: Object.keys(D.photos.photos).length },
    latest: D.releases.length ? D.releases[0].id : 0,
  };
  const indexText = JSON.stringify(index, null, 1) + '\n';

  const shellText = JSON.stringify({ shell }, null, 1) + '\n';
  const out = [['search', searchText], ['watch-list', watchText], ['index', indexText], ['shell', shellText]];
  if (check) {
    const stale = out.filter(([n, t]) => !existsSync(path.join(dir, n + '.json')) || read(n) !== t).map(([n]) => `site/data/${n}.json`);
    if (stale.length) throw new Error(`${stale.join(', ')} out of date: run node tools/data.mjs and commit the result`);
    console.log(`site/data/ checks out: ${index.counts.picks} picks, ${index.counts.brands} brands, ${index.counts.models} model lines, ${index.counts.photos} photos`);
  } else {
    for (const [n, t] of out) writeFileSync(path.join(dir, n + '.json'), t);
    console.log(`wrote site/data/search.json (${searchText.length} bytes), watch-list.json, index.json and shell.json: ${index.counts.picks} picks, ${index.counts.brands} brands, ${index.counts.models} model lines`);
  }
  return index;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build({ check: process.argv.includes('--check') }).catch((e) => { console.error(e.message); process.exit(1); });
}
