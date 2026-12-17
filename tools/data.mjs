#!/usr/bin/env node
// Checks the guide's data in site/data/ and writes the three files made from it:
//
//   site/data/search.json  what the floating bar's search looks through: every pick, working model, brand and main model
//                          line, with the words each is found by. Small, so the search can open without the picks' and
//                          brands' full data.
//   site/data/index.json   a short fingerprint of each data file, which the page adds to the file's address so a page
//                          never pairs a new file with an old one, the counts, and the newest release's id (the bell's dot).
//   site/data/shell.json   the files the service worker (site/sw.js) keeps for each deploy, so the guide opens offline:
//                          the page, its styles, fonts and icons, and every script it starts with or loads for a section.
//                          Made from what is in site/, so a new script is listed without anyone having to remember it.
//
// The hand-edited files are picks.json, brands.json, models.json and releases.json; photos.json is made by tools/photos.mjs.
// Run this after changing any of them:
//
//   node tools/data.mjs            check, then write search.json, index.json and shell.json
//   node tools/data.mjs --check    check, and fail if any of the three is out of date (pull requests and the deploy run this)
//
// It fails, naming each problem, when the data doesn't hang together: a pick whose brand isn't in the brand list, a photo
// that doesn't exist, a how-to that isn't described, a brand without ratings, and so on.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(repo, 'site', 'data');
const SOURCES = ['picks', 'brands', 'models', 'photos', 'releases'];
const SEP = ' · ';

const read = (name) => readFileSync(path.join(dir, name + '.json'), 'utf8');
const uniq = (list) => { const seen = new Set(); return list.filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())); };
const fingerprint = (text) => createHash('sha256').update(text).digest('hex').slice(0, 10);

// Compact JSON for the files the page only reads: one record to a line, so a change shows as a readable diff.
const lines = (v) => Array.isArray(v) ? '[\n' + v.map((x) => JSON.stringify(x)).join(',\n') + '\n]' : JSON.stringify(v);
const record = (o) => '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ': ' + lines(v)).join(',\n') + '\n}\n';

// ---- The files the service worker keeps for each deploy (see site/sw.js). Photos, the 3D watches and the stills are
// left out: they are kept as they are used.
function shellFiles(bad) {
  const site = path.join(repo, 'site');
  const under = (d, test) => readdirSync(path.join(site, d), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && test(e.name))
    .map((e) => path.relative(site, path.join(e.parentPath, e.name)).split(path.sep).join('/'));
  const files = [
    'index.html', 'manifest.webmanifest', 'favicon.ico', 'favicon.svg', 'style.css',
    'watch3d/flat.js', 'watch3d/stills/data.js', 'watch3d/stills/still.js',
    ...under('fonts', () => true), ...under('icons', () => true), ...under('js', (n) => n.endsWith('.js')),
    ...readdirSync(site).filter((n) => n.endsWith('.js') && n !== 'sw.js'),
  ].sort();
  for (const f of files) if (!existsSync(path.join(site, f))) bad(`shell: ${f} is missing`);
  // Everything index.html itself asks for must be in the list, or the page would open offline without it.
  const html = readFileSync(path.join(site, 'index.html'), 'utf8');
  for (const [, url] of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"#?]+)"/g)) {
    if (!files.includes(url)) bad(`shell: index.html loads ${url}, which shell.json doesn't list`);
  }
  return files;
}

export async function build({ check = false } = {}) {
  const text = Object.fromEntries(SOURCES.map((n) => [n, read(n)]));
  const D = Object.fromEntries(SOURCES.map((n) => [n, JSON.parse(text[n])]));
  const mod = (f) => import(pathToFileURL(path.join(repo, 'site', 'js', ...f.split('/'))).href);
  const [{ LAB }, { tagPick }] = await Promise.all([mod('data/labs.js'), mod('tags.js')]);
  const problems = [];
  const bad = (msg) => problems.push(msg);

  // ---- The brands
  const B = D.brands, rows = B.tiers.flatMap((t) => t.rows), names = new Set();
  for (const r of rows) {
    if (names.has(r[0])) bad(`brands.json: "${r[0]}" is listed twice`);
    names.add(r[0]);
    if (!B.ratings[r[0]]) bad(`brands.json: "${r[0]}" has no ratings`);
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

  // ---- The photos every record names
  const photo = (name, where) => { if (name && !D.photos.photos[name]) bad(`${where}: no photo "${name}" (photos.json; add it with tools/photos.mjs)`); };
  for (const [k, l] of Object.entries(B.links)) photo(l.img, `brands.json: links "${k}"`);
  for (const [k, list] of Object.entries(D.models)) list.forEach((m) => photo(m.pic, `models.json: "${k}" ${m.name}`));

  // ---- The picks
  const P = D.picks, keys = new Set(), tags = new Map(P.filters);
  // The tags the page adds from what a pick says (tags.js), so the search finds a pick by every filter it is under.
  const tagged = P.picks.map((p) => { const q = structuredClone(p); tagPick(q); return q; });
  for (const p of P.picks) {
    if (keys.has(p.key)) bad(`picks.json: the key "${p.key}" is used twice`);
    keys.add(p.key);
    photo(p.img, `picks.json: ${p.key}`);
    const row = P.rows[p.brandKey] || p.brandKey;
    if (!names.has(row)) bad(`picks.json: ${p.key} belongs to the brand "${row}", which isn't in brands.json (rows maps a pick's brandKey to its row)`);
    for (const t of p.tags || []) if (!tags.has(t)) bad(`picks.json: ${p.key} has the tag "${t}", which no filter has`);
    for (const [h] of P.how[p.key] || []) if (!P.functions[h]) bad(`picks.json: how.${p.key} names "${h}", which functions doesn't describe`);
  }
  for (const k of Object.keys(P.how)) if (!keys.has(k)) bad(`picks.json: how has "${k}", which isn't a pick`);
  for (const k of Object.keys(P.why)) if (!keys.has(k)) bad(`picks.json: why has "${k}", which isn't a pick`);

  // ---- The releases: newest merge first, each id (the pull request's number) once
  const ids = new Set();
  D.releases.forEach((r, i) => {
    if (!r.id || !r.date || !r.title) bad(`releases.json: entry ${i} needs an id, a date and a title`);
    if (ids.has(r.id)) bad(`releases.json: the id ${r.id} is used twice`);
    if (i && r.date > D.releases[i - 1].date) bad(`releases.json: ${r.id} is dated after the entry above it (newest first)`);
    ids.add(r.id);
  });

  const shell = shellFiles(bad);

  if (problems.length) {
    for (const p of problems) console.error(p);
    throw new Error(`${problems.length} problem${problems.length > 1 ? 's' : ''} in site/data/`);
  }

  // ---- search.json. The words each entry is found by are the ones the page shows beside it (nav.js reads these).
  // picks:  [name, the chips and the names of the filters it belongs to, key]
  // lab:    {id: other names the cards use for what that working model shows}
  // brands: [name, country and standout watch, how many of those always show]
  // models: [name, the brand's place in brands, the line's place under its brand]
  const label = Object.fromEntries(P.filters);
  const search = {
    picks: tagged.map((p) => [p.brand + ' ' + p.model, uniq([...(p.chips || []), ...(p.tags || []).map((t) => label[t])]).join(SEP), p.key]),
    lab: Object.fromEntries(LAB.map(([id, name]) => [id, uniq([name, ...Object.values(P.functions).filter((h) => h.demo && h.demo.split('-')[0] === id).map((h) => h.n)]).slice(1)])),
    brands: rows.map((r) => [r[0], [r[1], r[4]].filter(Boolean).join(SEP), r[1] ? 1 : 0]),
    models: rows.flatMap((r, b) => (D.models[r[0]] || []).map((m, i) => [m.name, b, i])),
  };
  const searchText = record(search);
  const index = {
    files: { ...Object.fromEntries(SOURCES.map((n) => [n, fingerprint(text[n])])), search: fingerprint(searchText) },
    counts: { picks: P.picks.length, brands: rows.length, models: search.models.length, photos: Object.keys(D.photos.photos).length },
    latest: D.releases.length ? D.releases[0].id : 0,
  };
  const indexText = JSON.stringify(index, null, 1) + '\n';

  const shellText = JSON.stringify({ shell }, null, 1) + '\n';
  const out = [['search', searchText], ['index', indexText], ['shell', shellText]];
  if (check) {
    const stale = out.filter(([n, t]) => !existsSync(path.join(dir, n + '.json')) || read(n) !== t).map(([n]) => `site/data/${n}.json`);
    if (stale.length) throw new Error(`${stale.join(', ')} out of date: run node tools/data.mjs and commit the result`);
    console.log(`site/data/ checks out: ${index.counts.picks} picks, ${index.counts.brands} brands, ${index.counts.models} model lines, ${index.counts.photos} photos`);
  } else {
    for (const [n, t] of out) writeFileSync(path.join(dir, n + '.json'), t);
    console.log(`wrote site/data/search.json (${searchText.length} bytes), index.json and shell.json: ${index.counts.picks} picks, ${index.counts.brands} brands, ${index.counts.models} model lines`);
  }
  return index;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build({ check: process.argv.includes('--check') }).catch((e) => { console.error(e.message); process.exit(1); });
}
