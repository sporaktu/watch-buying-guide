#!/usr/bin/env node
// Takes a watch, or a brand's photos, or one photo, off the site in one go.
//
//   node tools/takedown.mjs --watch <id> [--dry-run]
//   node tools/takedown.mjs --brand-photos <brand name> [--dry-run]
//   node tools/takedown.mjs --photo <path or name, such as site/img/formex.webp> [--dry-run]
//
// --dry-run prints every file and line that would change, and changes nothing. Without it the same is printed and then done:
// the files and rows are removed, tools/data.mjs and tools/embeds.mjs make the generated files again, and both checks run.
// That needs what embeds.mjs needs (Chromium, Pillow) and a clean checkout, so that the result is the only change in it.
// Before anything is written the whole change is tried on a throwaway copy (in TMPDIR), which is also where the printed
// changes to generated files come from.
//
// A watch that other things lean on, or that the guide's own sentences name, is refused with the reasons and what to change by hand.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, rmSync, mkdirSync, mkdtempSync, copyFileSync, realpathSync, constants } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.join(import.meta.dirname, '..');
const USAGE = 'usage: node tools/takedown.mjs (--watch <id> | --brand-photos <brand> | --photo <path>) [--dry-run]';
class Stop extends Error {}

const at = (rel, root = ROOT) => path.join(root, rel);
const posix = (p) => p.split(path.sep).join('/');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const walk = (rel, root = ROOT) => !existsSync(at(rel, root)) ? [] : statSync(at(rel, root)).isFile() ? [rel]
  : readdirSync(at(rel, root)).flatMap((f) => walk(`${rel}/${f}`, root));

// ---- The change, worked out in memory ----

const plan = { text: new Map(), gone: new Set(), dirs: new Set(), notes: [], refusals: [] };
const read = (rel) => plan.text.get(rel) ?? readFileSync(at(rel), 'utf8');
const edit = (rel, change) => { const before = read(rel), after = change(before); if (after !== before) plan.text.set(rel, after); };
const remove = (rel) => {
  if (!existsSync(at(rel))) return;
  if (statSync(at(rel)).isDirectory()) plan.dirs.add(rel);
  for (const f of walk(rel)) plan.gone.add(f);
};

// A small JSON reader that keeps where each value lies, so that one can be cut out and the file's hand formatting stays.
function spans(text) {
  let i = 0;
  const ws = () => { while (/\s/.test(text[i])) i++; };
  const string = () => { const s = i++; while (text[i] !== '"') i += text[i] === '\\' ? 2 : 1; i++; return JSON.parse(text.slice(s, i)); };
  const value = () => {
    ws();
    const node = { start: i, members: null };
    if (text[i] === '{' || text[i] === '[') {
      const object = text[i] === '{', close = object ? '}' : ']';
      node.members = [];
      i++; ws();
      while (text[i] !== close) {
        const start = i;
        let key = node.members.length;
        if (object) { key = string(); ws(); i++; }   // the colon
        const v = value();
        node.members.push({ key, start, end: v.end, value: v });
        ws();
        if (text[i] === ',') { i++; ws(); }
      }
      i++;
    } else if (text[i] === '"') string();
    else while (i < text.length && !/[,\]}\s]/.test(text[i])) i++;
    node.end = i;
    return node;
  };
  return value();
}
/** `text` without the member at `keys` (object keys and array indexes); unchanged when there is none. */
function cut(text, keys) {
  let node = spans(text), n = -1;
  for (const [depth, key] of keys.entries()) {
    n = node.members ? node.members.findIndex((m) => m.key === key) : -1;
    if (n < 0) return text;
    if (depth < keys.length - 1) node = node.members[n].value;
  }
  const m = node.members;
  const [a, b] = m.length === 1 ? [node.start + 1, node.end - 1] : n < m.length - 1 ? [m[n].start, m[n + 1].start] : [m[n - 1].end, m[n].end];
  return text.slice(0, a) + text.slice(b);
}
const json = (rel) => JSON.parse(read(rel));
const cutJson = (rel, ...keys) => edit(rel, (t) => cut(t, keys));

/** Where the bracket opened at `open` closes, in JavaScript: strings and comments are stepped over. */
function closeOf(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === "'" || c === '"' || c === '`') { for (i++; text[i] !== c; i++) if (text[i] === '\\') i++; }
    else if (c === '/' && text[i + 1] === '/') i = text.indexOf('\n', i);
    else if (c === '/' && text[i + 1] === '*') i = text.indexOf('*/', i) + 1;
    else if ('{[('.includes(c)) depth++;
    else if ('}])'.includes(c) && !--depth) return i + 1;
  }
  throw new Stop('unclosed bracket');
}
const lines = (text, from, to) => [text.lastIndexOf('\n', from) + 1, (text.indexOf('\n', to - 1) + 1) || text.length];
/** Cuts the whole lines of the entry that starts where `re` matches: to the close of its first bracket, or that one line. */
function cutEntry(rel, re, { must = true } = {}) {
  edit(rel, (text) => {
    const m = re.exec(text);
    if (!m) { if (must) throw new Stop(`${rel}: no line matches ${re}; the file has changed shape, take this one out by hand`); return text; }
    const open = text.slice(m.index, text.indexOf('\n', m.index + m[0].length)).search(/[{[]/);
    const [a, b] = lines(text, m.index, open < 0 ? m.index + m[0].length : closeOf(text, m.index + open));
    return text.slice(0, a) + text.slice(b);
  });
}

function siteData() {
  const win = {};
  vm.runInNewContext(readFileSync(at('site/watches.js'), 'utf8'), { window: win });
  const brandsData = JSON.parse(readFileSync(at('site/data/brands.json'), 'utf8'));
  const picks = JSON.parse(readFileSync(at('site/data/picks.json'), 'utf8'));
  const brands = brandsData.tiers.flatMap((t) => t.rows.map((r) => r[0]));
  // A watch's brand row, as tools/embeds.mjs finds it.
  const byLength = [...brands].sort((a, b) => b.length - a.length);
  const brandOf = (w) => {
    const starts = (b) => (w.name.toLowerCase() + ' ').startsWith(b.toLowerCase() + ' ');
    return byLength.find(starts) || picks.rows[Object.keys(picks.rows).find(starts)];
  };
  // The name without its brand, as the guide's own sentences have it ("the Resolute III").
  const shortOf = (w) => {
    const row = brandOf(w), spelt = [row, ...Object.keys(picks.rows).filter((k) => picks.rows[k] === row)];
    const pre = spelt.find((b) => b && w.name.toLowerCase().startsWith(b.toLowerCase() + ' '));
    return pre ? w.name.slice(pre.length + 1) : w.name;
  };
  return { watches: win.WBMWatches, families: win.WBMFamilies, featured: win.WBMFeatured, brands, brandsData, picks, brandOf, shortOf };
}

// ---- Which module loads which ----

function imports() {
  const graph = new Map();
  for (const file of walk('site').filter((f) => f.endsWith('.js') && !f.startsWith('site/watch3d/vendor/') && !f.startsWith('site/maplibre/'))) {
    const found = [...readFileSync(at(file), 'utf8').matchAll(/\b(?:from|import)\s*\(?\s*(['"`])(\.\.?\/[^'"`]+?\.js)\1/g)];
    graph.set(file, found.map((m) => posix(path.join(path.dirname(file), m[2]))));
  }
  const closure = (file, seen = new Set()) => {
    if (!seen.has(file)) { seen.add(file); for (const f of graph.get(file) || []) closure(f, seen); }
    return seen;
  };
  return { graph, closure };
}

// ---- A watch ----

function takeWatch(id) {
  const d = siteData();
  const w = d.watches.find((x) => x.id === id);
  if (!w) throw new Stop(`there is no watch "${id}" (the ids are in site/watches.js)`);
  const others = d.watches.filter((x) => x.id !== id);
  const folder = `site/watch3d/watches/${id}`, brand = d.brandOf(w);
  const { graph, closure } = imports();

  // Refusals: what this tool does not sort out by itself.
  const inside = (f) => f.startsWith(folder + '/');
  const need = others.filter((o) => [...closure(`site/watch3d/watches/${o.id}/index.js`)].some(inside)).map((o) => o.id);
  if (need.length) plan.refusals.push(`${need.join(', ')} import${need.length > 1 ? '' : 's'} code from ${folder}/. Take ${need.length > 1 ? 'them' : 'it'} down first, or move the shared files into site/watch3d/families/ and repoint the imports.`);
  const embeds = readFileSync(at('tools/embeds.mjs'), 'utf8');
  for (const [name, what] of [['HOME_WATCH', 'the home page\'s share picture'], ['BENCH_WATCH', 'the Benchmarks page\'s share picture']]) {
    if (new RegExp(`${name} = '${escapeRe(id)}'`).test(embeds)) plan.refusals.push(`it is on ${what}: give ${name} in tools/embeds.mjs (and that card's alt text) another watch, and run node tools/embeds.mjs.`);
  }
  if (Object.values(d.featured).includes(id)) plan.refusals.push('it is the benchmark build the watch lists show: point WBMFeatured in site/watches.js at another build of that benchmark.');
  if (w.benchmark && !others.some((o) => o.benchmark === w.benchmark)) plan.refusals.push(`it is the last build of the "${w.benchmark}" benchmark: the Benchmarks page needs a decision (site/data/benchmarks.json, benchmarks/).`);
  const leans = Object.entries(json('site/data/watch-prices.json')).filter(([, v]) => v.same === id).map(([k]) => k);
  if (leans.length) plan.refusals.push(`${leans.join(', ')} take${leans.length > 1 ? '' : 's'} its price ("same" in site/data/watch-prices.json): move the price to one of them first.`);
  if (!others.some((o) => d.brandOf(o) === brand)) plan.refusals.push(`it is the only watch of ${brand}, so the brand's page and share picture change kind: make the changes below, then run node tools/data.mjs and node tools/embeds.mjs, and look at site/og/brand/.`);
  const hard = ['.circleci/config.yml', 'tools/build.mjs'].filter((f) => readFileSync(at(f), 'utf8').includes(`watch/${id}/index.html`));
  if (hard.length) plan.refusals.push(`${hard.join(' and ')} check its page by name: put another watch's page there first.`);

  // Its own files, and family code that nothing else loads.
  for (const rel of [folder, `site/watch3d/baked/${id}`, `site/watch3d/baked/${id}.json`, `tools/bake/shapes/${id}.json`, `site/watch/${id}`]) remove(rel);
  const cards = walk('site/og/watch').filter((f) => { const k = path.basename(f, '.webp'); return k === id || k.startsWith(id + '--'); });
  cards.forEach(remove);
  const orphans = new Set();
  const loaded = [...closure(`${folder}/index.js`)].filter((f) => f.startsWith('site/watch3d/families/'));
  for (let found = true; found;) {
    found = false;
    for (const f of loaded) {
      if (orphans.has(f) || [...graph].some(([from, to]) => to.includes(f) && !inside(from) && !orphans.has(from))) continue;
      if (walk('tools').some((t) => t.endsWith('.mjs') && readFileSync(at(t), 'utf8').includes(f.replace('site/', '')))) continue;
      orphans.add(f); found = true;
    }
  }
  orphans.forEach(remove);

  // The lists.
  cutEntry('site/watches.js', new RegExp(`^ *\\{ face: .*\\bid: '${escapeRe(id)}'.*$`, 'm'));
  const family = d.families.find((f) => f.sizes.some((s) => s.watch === id));
  if (family) {
    if (family.sizes.length > 2) cutEntry('site/watches.js', new RegExp(`^ *\\{ watch: '${escapeRe(id)}',.*$`, 'm'));
    else {
      cutEntry('site/watches.js', new RegExp(`^ *\\{ id: '${escapeRe(family.id)}', name: .*$`, 'm'));
      plan.notes.push(`The family "${family.name}" is left with one size, so it is dissolved.`);
    }
  }
  const idKey = new RegExp(`^ *'${escapeRe(id)}':.*$`, 'm');
  cutEntry('site/watch3d/sizes.js', idKey, { must: false });
  cutEntry('site/watch3d/kit/later-kept.js', idKey, { must: false });
  cutEntry('tools/apart-check.mjs', new RegExp(`^ *'${escapeRe(id)}': \\{$`, 'm'), { must: false });

  // The drawn dial and the still picture, unless another watch wears the same face.
  if (!others.some((o) => o.face === w.face)) {
    const dials = read('site/dials.js');
    const design = [...dials.matchAll(/^ *\{ n: ('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/gm)].find((m) => vm.runInNewContext(m[1]) === w.face);
    if (!design) throw new Stop(`site/dials.js has no design "${w.face}"`);
    cutEntry('site/dials.js', new RegExp(`^${escapeRe(design[0])}`, 'm'));
    const stills = 'site/watch3d/stills/data.js';
    edit(stills, (t) => { const a = t.indexOf('{'), b = t.lastIndexOf('}') + 1; return t.slice(0, a) + cut(t.slice(a, b), [w.face]) + t.slice(b); });
    remove(`site/watch3d/stills/${id}.webp`);
  }

  // The data files.
  for (const rel of ['site/data/steel.json', 'site/data/movements.json', 'site/data/watch-prices.json']) cutJson(rel, id);
  const mine = (v) => typeof v === 'string' && (v === id || v.startsWith(id + '@'));
  for (const [key, ids] of Object.entries(json('tools/complications.json').watches)) {
    for (let i = ids.length - 1; i >= 0; i--) if (mine(ids[i])) cutJson('tools/complications.json', 'watches', key, i);
  }
  for (const key of Object.keys(json('tools/movement-heights.json').movements).filter(mine)) cutJson('tools/movement-heights.json', 'movements', key);
  for (let i = json('site/data/benchmarks.json').runs.length - 1; i >= 0; i--) {
    if (json('site/data/benchmarks.json').runs[i].watch === id) cutJson('site/data/benchmarks.json', 'runs', i);
  }
  // A pick that links to this watch is a pick of this watch: it goes, with its words and its photo.
  const photos = [];
  for (let i = json('site/data/picks.json').picks.length - 1; i >= 0; i--) {
    const p = json('site/data/picks.json').picks[i];
    if (p.watch3d !== id && p.watch3dRef !== id) continue;
    cutJson('site/data/picks.json', 'picks', i);
    for (const part of ['how', 'why']) cutJson('site/data/picks.json', part, p.key);
    if (p.img) photos.push(p.img);
    plan.notes.push(`The pick "${p.brand} ${p.model}" goes too, with its photo.`);
  }
  const photoPatterns = photos.length ? takePhotos(photos).patterns : [];
  const manifest = JSON.parse(read('site/og/manifest.json'));
  for (const key of Object.keys(manifest.watches)) if (key === id || key.startsWith(id + '--')) cutJson('site/og/manifest.json', 'watches', key);

  // Names: the full one anywhere; without the brand, in the brand's own entries, and in the release notes when it is two words or more.
  const full = naming(w.name, others.map((o) => o.name)), short = naming(d.shortOf(w), others.map((o) => d.shortOf(o)));
  const inNotes = (s) => full(s) || (d.shortOf(w).includes(' ') && short(s));

  // The release notes that name it: the line goes, and an entry with nothing else in it goes whole.
  if (others.some((o) => o.name === w.name)) plan.notes.push(`Another watch is also called "${w.name}", so the release notes are left as they are: read the lines listed at the end.`);
  else {
    const releases = json('site/data/releases.json');
    for (let i = releases.length - 1; i >= 0; i--) {
      const r = releases[i], hit = (r.notes || []).map(inNotes);
      if (inNotes(r.title) || (hit.length && hit.every(Boolean))) cutJson('site/data/releases.json', i);
      else for (let j = hit.length - 1; j >= 0; j--) if (hit[j]) cutJson('site/data/releases.json', i, 'notes', j);
    }
  }

  // Sentences of the guide that name it are for a person to word again, so the watch is refused until they are.
  const named = sentences(d, brand, full, short);
  if (named.length) plan.refusals.push(`the guide still names it. Reword these, commit, and run this again:\n${named.join('\n')}`);
  return { patterns: [...photoPatterns, new RegExp(`(?<![\\w-])${escapeRe(id)}(?![\\w-])`), ...(others.some((o) => o.face === w.face) ? [] : [new RegExp(`['"]${escapeRe(w.face)}['"]`)])], says: full };
}

/** The lines of picks.json and brands.json, as they will be, that name the watch: fully anywhere, or without its brand in that brand's entries. */
function sentences(d, brand, full, short) {
  const strings = (v) => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];
  const picks = json('site/data/picks.json'), brands = json('site/data/brands.json');
  const own = picks.picks.filter((p) => (picks.rows[p.brandKey] || p.brandKey) === brand);
  const ours = {
    'site/data/picks.json': strings([own, own.map((p) => [picks.why[p.key], picks.how[p.key]])]),
    'site/data/brands.json': strings([brands.why[brand], (brands.steel || {})[brand], brands.tiers.flatMap((t) => t.rows).find((r) => r[0] === brand)]),
  };
  return Object.entries(ours).flatMap(([rel, mine]) => {
    const text = read(rel);
    const hits = [...new Set([...mine.filter(short), ...strings(JSON.parse(text)).filter(full)])];
    return hits.map((s) => {
      const i = text.indexOf(JSON.stringify(s));
      return `      ${rel}:${i < 0 ? '?' : text.slice(0, i).split('\n').length}  ${s.slice(0, 150)}`;
    });
  });
}

/** Whether a sentence names `name` itself, and not only a longer name that holds it ("Rolex Explorer II"). */
function naming(name, others) {
  const longer = others.filter((o) => o !== name && o.includes(name));
  return (s) => {
    const masked = longer.reduce((t, o) => t.split(o).join('\0'), s);
    return new RegExp(`(?<![\\w-])${escapeRe(name)}(?![\\w-])`).test(masked);
  };
}

// ---- Photos ----

function photoName(arg) {
  const photos = JSON.parse(readFileSync(at('site/data/photos.json'), 'utf8')).photos;
  const base = path.basename(arg).replace(/\.(webp|jpe?g|png)$/i, '');
  const name = [base, base.replace(/-\d+w$/, '')].find((n) => Object.hasOwn(photos, n));
  if (!name) throw new Stop(`"${arg}" is not one of the photos in site/data/photos.json. Pictures made some other way (share pictures, watch stills, project pictures) are not handled here.`);
  return name;
}

function brandPhotos(arg) {
  const d = siteData();
  const brand = d.brands.find((b) => b.toLowerCase() === arg.toLowerCase());
  if (!brand) {
    const near = d.brands.filter((b) => b.toLowerCase().includes(arg.toLowerCase()));
    throw new Stop(`there is no brand "${arg}" in site/data/brands.json${near.length ? `; did you mean ${near.join(', ')}?` : ''}`);
  }
  const models = JSON.parse(readFileSync(at('site/data/models.json'), 'utf8'));
  const names = [d.brandsData.links[brand]?.img, ...(models[brand] || []).map((m) => m.pic),
    ...d.picks.picks.filter((p) => (d.picks.rows[p.brandKey] || p.brandKey) === brand).map((p) => p.img)].filter(Boolean);
  if (!names.length) throw new Stop(`there are no photos of ${brand} on the site`);
  return [...new Set(names)];
}

function takePhotos(names) {
  const d = siteData(), photos = JSON.parse(read('site/data/photos.json'));
  const wanted = new Set(names);
  // Every record that names one of them.
  for (const [brand, l] of Object.entries(json('site/data/brands.json').links)) if (wanted.has(l.img)) cutJson('site/data/brands.json', 'links', brand, 'img');
  for (const [brand, list] of Object.entries(json('site/data/models.json'))) list.forEach((m, i) => { if (wanted.has(m.pic)) cutJson('site/data/models.json', brand, i, 'pic'); });
  json('site/data/picks.json').picks.forEach((p, i) => { if (wanted.has(p.img)) cutJson('site/data/picks.json', 'picks', i, 'img'); });
  // The copies the site serves and the originals they are made from.
  for (const n of names) {
    cutJson('site/data/photos.json', 'photos', n);
    cutJson('site/data/photos.json', 'full', n);
    for (const rel of [`photos/${n}.jpg`, `photos/full/${n}.jpg`, `site/img/${n}.webp`, `site/img/full/${n}.webp`, ...(photos.photos[n] || []).map((width) => `site/img/${n}-${width}w.webp`)]) remove(rel);
  }
  // The share pictures that show photos are made again only when their list changes, so the names leave the lists.
  const drop = (list, gone, alt, words) => edit('tools/embeds.mjs', (text) => {
    const m = new RegExp(`${list} = \\[([^\\]]*)\\]`).exec(text);
    if (!m) throw new Stop(`tools/embeds.mjs has no list ${list}`);
    const have = m[1].split(',').map((s) => s.trim().slice(1, -1)), left = have.filter((n) => !gone(n));
    if (left.length === have.length) return text;
    if (!alt.test(text)) throw new Stop(`tools/embeds.mjs: the alt text that goes with ${list} has changed shape`);
    plan.notes.push(`${have.filter(gone).join(', ')} leaves ${list} in tools/embeds.mjs, so that card has an empty cell: put another name in when there is time.`);
    return text.replace(m[0], () => `${list} = [${left.map((n) => `'${n}'`).join(', ')}]`).replace(alt, () => words);
  });
  drop('PICK_PHOTOS', (n) => wanted.has(n), /'Photos of [^'\n]*picks[^'\n]*'/, "'Photos of some of the picks'");
  drop('BRAND_NAMES', (n) => wanted.has(d.brandsData.links[n]?.img), /'Watches from [^'\n]* of the brands in the list'/, "'Watches from some of the brands in the list'");

  return {
    patterns: names.flatMap((n) => {
      const e = escapeRe(n);
      return [new RegExp(`img/(full/)?${e}(-\\d+w)?\\.webp`), new RegExp(`(data-photo=|"img": ?|"pic": ?)"${e}"`), ...(n.includes('-') ? [new RegExp(`(?<![\\w-])${e}(?![\\w-])`)] : [])];
    }),
  };
}

// ---- Doing it ----

function apply(root) {
  for (const [rel, text] of plan.text) if (!plan.gone.has(rel)) writeFileSync(at(rel, root), text);
  for (const rel of plan.gone) rmSync(at(rel, root), { force: true });
  for (const rel of plan.dirs) rmSync(at(rel, root), { recursive: true, force: true });
}
function node(root, tool, args = [], { show = false } = {}) {
  const r = spawnSync(process.execPath, [at(`tools/${tool}`, root), ...args], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26, stdio: show ? 'inherit' : 'pipe' });
  return { ok: r.status === 0, out: `${r.stdout || ''}${r.stderr || ''}` };
}
function must(root, tool, args, options) {
  const r = node(root, tool, args, options);
  if (!r.ok) throw new Stop(`node tools/${tool} ${(args || []).join(' ')} failed:\n${r.out}`);
  return r.out;
}

const clip = (line, other) => {
  if (line.length <= 180) return line;
  let i = 0;
  while (other !== undefined && i < line.length && line[i] === other[i]) i++;
  const from = other === undefined ? 0 : Math.max(0, i - 60);
  return `${from ? '...' : ''}${line.slice(from, from + 180)}${from + 180 < line.length ? '...' : ''}`;
};
/** The changed lines of one file, as "rel:line - old" and "rel:line + new". */
function diffLines(rel, before, after) {
  const r = spawnSync('git', ['diff', '--no-index', '--no-color', '--text', '-U0', before, after], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const out = [];
  let a = 0, b = 0, old = [], neu = [];
  const flush = () => {
    old.forEach((l, i) => out.push(`  ${rel}:${a + i} - ${clip(l, neu[i])}`));
    neu.forEach((l, i) => out.push(`  ${rel}:${b + i} + ${clip(l, old[i])}`));
    old = []; neu = [];
  };
  let body = false;
  for (const line of r.stdout.split('\n')) {
    const h = /^@@ -(\d+)\S* \+(\d+)/.exec(line);
    if (h) { flush(); [a, b] = [+h[1], +h[2]]; body = true; } else if (body && line[0] === '-') old.push(line.slice(1)); else if (body && line[0] === '+') neu.push(line.slice(1));
  }
  flush();
  return out;
}
function mentions(root, { patterns, says }) {
  const found = [];
  for (const rel of walk('site', root)) {
    if (!/\.(html|js|json|css|txt|webmanifest|svg)$/.test(rel) || /^site\/(watch3d\/vendor|maplibre|world)\//.test(rel)) continue;
    readFileSync(at(rel, root), 'utf8').split('\n').forEach((line, i) => {
      const hit = patterns.map((p) => p.exec(line)).find(Boolean);
      if (hit || (says && says(line))) found.push(`  ${rel}:${i + 1}  ${line.slice(Math.max(0, (hit ? hit.index : 0) - 60)).slice(0, 140).trim()}`);
    });
  }
  return found;
}

/** Tries the change on a copy of the checkout, and says what it changed there. */
function rehearse(names) {
  // The real path: data.mjs does nothing when run through a link.
  const copy = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'takedown-')));
  try {
    const git = spawnSync('git', ['ls-files', '-z', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
    if (git.status !== 0) throw new Stop(`git ls-files failed: ${git.stderr}`);
    const files = git.stdout.split('\0').filter((f) => f && existsSync(at(f)) && statSync(at(f)).isFile());
    for (const f of files) {
      mkdirSync(path.dirname(at(f, copy)), { recursive: true });
      copyFileSync(at(f), at(f, copy), constants.COPYFILE_FICLONE);
    }
    apply(copy);
    must(copy, 'data.mjs');
    must(copy, 'embeds.mjs', ['--pages']);
    must(copy, 'data.mjs');
    // What is left for the browser to do is what embeds.mjs --check still finds.
    const check = node(copy, 'embeds.mjs', ['--check']);
    const problems = check.ok ? [] : check.out.split('\n').filter((l) => l.startsWith('  '));
    const pictures = problems.map((l) => /^ {2}(?:stale image inputs|missing image|image checksum mismatch): (\S+)$/.exec(l)?.[1]);
    if (pictures.includes(undefined) || (!check.ok && !problems.length)) throw new Stop(`the change does not pass embeds.mjs --check:\n${check.out}`);
    // Every difference between the checkout and the copy.
    const now = new Set([...files, ...['site', 'tools', 'photos'].flatMap((d) => walk(d, copy))]);
    const deleted = [], changed = [];
    for (const f of [...now].sort()) {
      const was = existsSync(at(f)), is = existsSync(at(f, copy));
      if (was && !is) deleted.push(f);
      else if (is && (!was || !readFileSync(at(f)).equals(readFileSync(at(f, copy))))) changed.push({ f, lines: diffLines(f, was ? at(f) : os.devNull, at(f, copy)) });
    }
    return { deleted, changed, pictures, mentions: mentions(copy, names) };
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

function report({ deleted, changed, pictures }) {
  console.log(`\nDelete (${deleted.length} files):`);
  for (const f of deleted) console.log(`  ${f}`);
  console.log(`\nChange (${changed.length} files):`);
  for (const c of changed) console.log(c.lines.join('\n'));
  console.log(`\nShare pictures to draw again in a browser (${pictures.length}):`);
  for (const p of pictures) console.log(`  ${p}`);
  if (plan.notes.length) console.log(`\nNotes:\n${plan.notes.map((n) => `  ${n}`).join('\n')}`);
}
const reportMentions = (found) => {
  console.log(found.length ? `\nLines in site/ that still seem to name it (${found.length}; read them):\n${found.slice(0, 40).join('\n')}` : '\nNothing left in site/ names it.');
};

function preflight() {
  const git = spawnSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' });
  if (git.status !== 0 || git.stdout.trim()) throw new Stop('the checkout has uncommitted changes. Commit them or use a clean worktree, so that the takedown is the only change.');
  if (spawnSync('python3', ['-c', 'import PIL']).status !== 0) throw new Stop('python3 with Pillow is needed to write the share pictures');
  const browsers = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'chrome'];
  if (!(process.env.CHROME && existsSync(process.env.CHROME)) && !browsers.some((b) => spawnSync('which', [b]).status === 0)) {
    throw new Stop('Chromium is needed to draw the share pictures (set CHROME to it)');
  }
}

function carryOut(pictures) {
  const MAP = 'site/og/map.webp', MANIFEST = 'site/og/manifest.json';
  apply(ROOT);
  must(ROOT, 'data.mjs');
  const map = readFileSync(at(MAP)), entry = JSON.parse(readFileSync(at(MANIFEST), 'utf8')).map;
  // embeds.mjs draws only missing watch pictures unless they are named.
  const watches = pictures.map((p) => /^site\/og\/watch\/(.+)\.webp$/.exec(p)?.[1]).filter(Boolean);
  console.log('\nRunning node tools/embeds.mjs');
  must(ROOT, 'embeds.mjs', watches.length ? ['--watches', ...watches] : [], { show: true });
  // A full run always draws the map again, and another machine's drawing differs in a few bytes: keep the committed one.
  const manifest = JSON.parse(readFileSync(at(MANIFEST), 'utf8'));
  if (manifest.map.input === entry.input) {
    manifest.map = entry;
    writeFileSync(at(MAP), map);
    writeFileSync(at(MANIFEST), JSON.stringify(manifest, null, 1) + '\n');
  }
  must(ROOT, 'data.mjs');
  for (const tool of ['data.mjs', 'embeds.mjs']) console.log(must(ROOT, tool, ['--check']).trim());
}

function main(argv) {
  const dry = argv.includes('--dry-run');
  const [flag, value, ...more] = argv.filter((a) => a !== '--dry-run');
  if (!['--watch', '--brand-photos', '--photo'].includes(flag) || !value || value.startsWith('--') || more.length) throw new Stop(USAGE);
  const names = flag === '--watch' ? takeWatch(value) : takePhotos(flag === '--photo' ? [photoName(value)] : brandPhotos(value));

  if (plan.refusals.length) {
    console.log(`Refused, nothing changed. ${value}:\n${plan.refusals.map((r) => `  - ${r}`).join('\n')}`);
    console.log('\nBy hand: after dealing with the above, these are the files and rows (generated files follow from node tools/data.mjs and node tools/embeds.mjs).');
    for (const f of [...plan.gone].sort()) console.log(`  delete ${f}`);
    for (const [rel, text] of plan.text) {
      const tmp = mkdtempSync(path.join(os.tmpdir(), 'takedown-'));
      writeFileSync(path.join(tmp, 'new'), text);
      console.log(diffLines(rel, at(rel), path.join(tmp, 'new')).join('\n'));
      rmSync(tmp, { recursive: true, force: true });
    }
    return 1;
  }

  if (!dry) preflight();
  const result = rehearse(names);
  report(result);
  if (dry) {
    reportMentions(result.mentions);
    console.log('\nDry run: nothing changed.');
    return 0;
  }
  try {
    carryOut(result.pictures);
  } catch (e) {
    throw new Stop(`${e.message}\n\nThe takedown is HALF DONE in this checkout. To undo it all: git restore . && git clean -fd site photos tools`);
  }
  reportMentions(mentions(ROOT, names));
  console.log(`\nDone, not committed. Look at ${result.pictures.join(', ') || 'git status'}, then commit, push and merge: the site changes when main deploys.`);
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (e) {
  if (!(e instanceof Stop)) throw e;
  console.error(e.message);
  process.exitCode = 1;
}
