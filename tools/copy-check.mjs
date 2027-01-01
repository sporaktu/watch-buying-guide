#!/usr/bin/env node
// Checks that an edit to the site's wording changed words only. It compares the files as they are now with an earlier commit
// and fails when code, a key, an id, a link or a tag changed, or when a number, reference or name was lost or added.
//
//   node tools/copy-check.mjs [base]              base: a commit or branch, origin/main if left out
//   node tools/copy-check.mjs --allow FILE [base]   FILE: accepted differences, one "file#record | fact" a line
//
// Facts are compared a record at a time (a pick, a brand, a model line, a release, a watch, a page), so a figure may move from
// one sentence of a card to another but not leave the card. "39 mm" and "39mm", and "five" and "5", count as the same. Names are
// words with a capital that don't start a sentence. It can't tell whether a sentence still means the same: read those.
// The JavaScript is read with the parser inside node, so nothing is installed.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(import.meta.dirname, '..');
const JSON_FILES = ['picks', 'brands', 'models', 'releases', 'watch-prices', 'benchmarks', 'projects'].map(n => `site/data/${n}.json`);
const HTML_FILES = ['', 'brands/', 'how-to-buy/', 'picks/', 'common-complications/', 'benchmarks/', 'side-projects/', 'legal/'].map(d => `site/${d}index.html`);
const isJs = (f) => /^site\/(js\/.*|watch3d\/(kit|watches|families)\/.*|watch3d|watches)\.js$/.test(f) || f === 'tools/embeds.mjs';

/* ---------- Reading ---------- */

/** Every string value in a JSON text, with where its literal stands: [{ path: ['picks', 3, 'why'], text, start, end }]. Keys come back too, as key: true. */
export function jsonStrings(src) {
  const out = []; let i = 0;
  const ws = () => { while (/\s/.test(src[i])) i++; };
  const str = () => { const s = i++; while (src[i] !== '"') i += src[i] === '\\' ? 2 : 1; i++; return { start: s, end: i, text: JSON.parse(src.slice(s, i)) }; };
  const value = (at) => {
    ws();
    if (src[i] === '"') out.push({ path: at, ...str() });
    else if (src[i] === '{') {
      i++; ws();
      while (src[i] !== '}') { const k = str(); out.push({ path: at, key: true, ...k }); ws(); i++; value([...at, k.text]); ws(); if (src[i] === ',') { i++; ws(); } }
      i++;
    } else if (src[i] === '[') {
      i++; ws(); let n = 0;
      while (src[i] !== ']') { value([...at, n++]); ws(); if (src[i] === ',') { i++; ws(); } }
      i++;
    } else { const s = i; while (i < src.length && !/[\s,\]}]/.test(src[i])) i++; out.push({ path: at, raw: src.slice(s, i), start: s, end: i }); }
  };
  value([]);
  return out;
}

/** Every string and template piece in a JavaScript text, and the program with those blanked. Needs node --expose-internals. */
export function jsStrings(src) {
  const { parse } = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');
  const tree = parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true }), out = [];
  const walk = (n, at) => {
    if (Array.isArray(n)) return n.forEach((x, k) => walk(x, [...at, k]));
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration') return;
    if (n.type === 'Literal' && typeof n.value === 'string') out.push({ path: at, text: n.value, start: n.start, end: n.end });
    else if (n.type === 'TemplateElement') out.push({ path: at, text: n.value.cooked, start: n.start, end: n.end, template: true });
    else for (const k of Object.keys(n)) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k], [...at, n.type === 'Property' && k === 'value' ? `.${n.key.name ?? n.key.value}` : n.type === 'VariableDeclarator' && k === 'init' ? `=${n.id.name}` : k]);
  };
  walk(tree.body, []);
  out.sort((a, b) => a.start - b.start);
  let code = '', at = 0;
  for (const s of out) { code += src.slice(at, s.start) + '\u0000'; at = s.end; }
  code += src.slice(at);
  return { strings: out, code: code.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/[^\n]*/g, '$1') };
}

/* ---------- Facts ---------- */

const WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90, half: 0.5 };
const MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday';

/** The figures, references and links in a text, normalised. Small numbers as words are given apart: they are often not figures. */
export function figures(text) {
  const t = text.replace(/[−–—]/g, '-').replace(/(\d)[ \u00a0](?=mm|m\b|bar|HV|hours?|days?|gauss|%)/g, '$1').replace(/(\d),(?=\d{3})/g, '$1');
  const hard = new Set(), soft = new Set();
  for (const m of t.matchAll(/https?:\/\/[^\s"'<>)]+/g)) hard.add(m[0]);
  const bare = t.replace(/https?:\/\/[^\s"'<>)]+/g, ' ');
  for (const m of bare.matchAll(/[A-Za-z]*\d+(?:[.:/]\d+)*/g)) {
    const w = m[0];
    if (/^[A-Za-z]/.test(w)) hard.add(w.toUpperCase()); else hard.add(String(/[:/]|\..*\./.test(w) ? w : +w));
  }
  for (const m of bare.toLowerCase().matchAll(/\b[a-z]+\b/g)) if (m[0] in WORDS) soft.add(String(WORDS[m[0]]));
  return { hard, soft };
}

/** Words with a capital that don't start a sentence. */
export function names(text) {
  const out = new Set();
  for (const s of text.replace(/<[^>]+>/g, ' ').split(/(?<=[.!?:…])["”’)]*\s+|\n|\s[—–·]\s/)) {
    const words = s.trim().split(/[\s/]+/).slice(1);
    for (const w of words) { const c = w.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, '').replace(/['’]s?$/, ''); if (/^\p{Lu}/u.test(c) && c.length > 1 && !new RegExp(`^(${MONTH}|I['’].*)$`).test(c)) out.add(c); }
  }
  return out;
}

/** What `after` lost and gained against `before`: lists of facts. */
export function compare(before, after) {
  const a = figures(before), b = figures(after), lost = [], added = [];
  for (const x of a.hard) if (!b.hard.has(x) && !b.soft.has(x)) lost.push(x);
  for (const x of b.hard) if (!a.hard.has(x) && !a.soft.has(x)) added.push(x);
  const low = (t) => t.toLowerCase();
  for (const x of names(before)) if (!low(after).includes(low(x))) lost.push(x);
  for (const x of names(after)) if (!low(before).includes(low(x))) added.push(x);
  return { lost, added };
}

/* ---------- Comparing files ---------- */

/** The record a JSON string belongs to, by the name a reader would know it by. */
export function recordOf(file, at, data) {
  const f = path.basename(file, '.json');
  if (f === 'picks') return at[0] === 'picks' ? data.picks[at[1]].key : at[0] === 'why' || at[0] === 'how' ? String(at[1]) : at.slice(0, 2).join('.');
  if (f === 'brands') return at[0] === 'tiers' ? (at[2] === 'rows' ? data.tiers[at[1]].rows[at[3]][0] : 'tiers') : String(at[1]);
  if (f === 'models') return `${at[0]}: ${data[at[0]][at[1]].name}`;
  if (f === 'releases') return `release ${data[at[0]].id}`;
  if (f === 'projects') return data.projects[at[1]].title;
  if (f === 'benchmarks') return at[0] === 'runs' ? data.runs[at[1]].id : at.slice(0, 2).join('.');
  return String(at[0]);
}

const PROSE_JSON = {   // the fields that hold wording; any other string must stay as it is
  picks: /^(picks\/\d+\/(why|priceNote|chips\/\d+|grey|used|buy\/\d+\/note|site\/note|specs\/(movementNote|case|hard|water|crystal|lug|band|adjust|strap))|why\/[^/]+|how\/[^/]+\/\d+\/1|functions\/[^/]+\/(n|how|eg)|notes\/\w+|foot|filters\/\d+\/1)$/,
  brands: /^(tiers\/\d+\/rows\/\d+\/(2|5)|why\/.+|steel\/.+\/1)$/,
  models: /^.+\/\d+\/(type|sizes|movement|desc)$/,
  releases: /^\d+\/(title|notes\/\d+)$/,
  'watch-prices': /(^|\/)(note|for)$/,
  benchmarks: /^(runs\/\d+\/(notes|faults\/\d+)|benchmarks\/.*(intro|name)|versions\/.*|parts\/\d+\/name)$/,
  projects: /^projects\/\d+\/(title|line|alt)$/,
};
export const isProse = (file, at) => PROSE_JSON[path.basename(file, '.json')].test(at.join('/'));

const ATTR_WORDS = /^(title|aria-label|aria-description|placeholder|alt|label|content|data-tip)$/;
/** The tags of an HTML text without its words: names, and the attributes a reader never sees. */
const frame = (html) => [...html.matchAll(/<(\/?[a-z][\w-]*)((?:\s+[\w:-]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/gi)]
  .filter(m => !/^\/?(b|i|em|strong|br|span)$/i.test(m[1]) || /\s(id|class|data-)/.test(m[2]))
  .map(m => m[1].toLowerCase() + [...m[2].matchAll(/([\w:-]+)(?:=("[^"]*"|'[^']*'|[^\s>]+))?/g)].filter(a => !ATTR_WORDS.test(a[1])).map(a => ` ${a[1]}=${a[2] ?? ''}`).join(''));

function main() {
  const args = process.argv.slice(2), allowed = new Set();
  if (args[0] === '--allow') { for (const l of readFileSync(args[1], 'utf8').split('\n')) if (l.trim() && !l.startsWith('//')) allowed.add(l.trim()); args.splice(0, 2); }
  const base = args[0] || 'origin/main', git = (...a) => execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const faults = [], say = (file, what) => faults.push(`${file}: ${what}`);
  const facts = (file, record, before, after) => {
    const d = compare(before, after);
    for (const [word, list] of [['lost', d.lost], ['added', d.added]]) for (const x of list) if (!allowed.has(`${file}#${record} | ${x}`)) say(file, `${record}: ${word} ${JSON.stringify(x)}`);
  };
  const old = (f) => { try { return git('show', `${base}:${f}`); } catch { return null; } };
  const now = (f) => existsSync(path.join(ROOT, f)) ? readFileSync(path.join(ROOT, f), 'utf8') : null;
  let count = 0;

  for (const f of JSON_FILES) {
    const a = old(f), b = now(f); if (a === b) continue; if (a === null || b === null) { say(f, 'file added or removed'); continue; } count++;
    const A = jsonStrings(a), B = jsonStrings(b), da = JSON.parse(a), db = JSON.parse(b);
    const key = (x) => (x.key ? 'key ' : '') + x.path.join('/') + (x.key ? '/' + x.text : '');
    let ka = new Map(A.map(x => [key(x), x])); const kb = new Map(B.map(x => [key(x), x]));
    if (f.endsWith('releases.json')) {   // a new entry at the top moves the rest down
      const add = db.length - da.length; if (add > 0) ka = new Map(A.map(x => { const p = [x.path[0] + add, ...x.path.slice(1)]; return [key({ ...x, path: p }), { ...x, path: p }]; }));
      for (const k of [...kb.keys()]) if (+k.replace(/^key /, '').split('/')[0] < add) kb.delete(k);
    }
    const rec = new Map();
    for (const [k, x] of ka) if (!kb.has(k)) say(f, `gone: ${k}`);
    for (const [k, y] of kb) {
      const x = ka.get(k); if (!x) { say(f, `new: ${k}`); continue; }
      if (y.key) continue;
      if (y.raw !== undefined || x.raw !== undefined) { if (x.raw !== y.raw) say(f, `value changed: ${k}`); continue; }
      if (!isProse(f, y.path)) { if (x.text !== y.text) say(f, `not wording, but changed: ${k}: ${x.text} -> ${y.text}`); }
      const r = recordOf(f, y.path, db), e = rec.get(r) || rec.set(r, [[], []]).get(r); e[0].push(x.text); e[1].push(y.text);
    }
    for (const [r, [x, y]] of rec) if (x.join() !== y.join()) facts(f, r, x.join('\n'), y.join('\n'));
  }

  for (const f of HTML_FILES) {
    const a = old(f), b = now(f); if (a === b) continue; if (a === null || b === null) { say(f, 'file added or removed'); continue; } count++;
    const x = frame(a), y = frame(b), cut = x.filter(t => !y.includes(t)), more = y.filter(t => !x.includes(t));
    for (const t of cut) say(f, `tag gone: <${t}>`); for (const t of more) say(f, `tag new: <${t}>`);
    facts(f, 'page', a.replace(/<!--[\s\S]*?-->/g, ' '), b.replace(/<!--[\s\S]*?-->/g, ' '));
  }

  for (const f of git('diff', '--name-only', base, '--', 'site', 'tools/embeds.mjs').split('\n').filter(isJs)) {
    const a = old(f), b = now(f); if (a === null || b === null) { say(f, 'file added or removed'); continue; }
    count++;
    const A = jsStrings(a), B = jsStrings(b);
    if (A.code !== B.code) { const la = A.code.split('\n'), lb = B.code.split('\n'), n = la.findIndex((l, i) => l !== lb[i]); say(f, `code changed near: ${(lb[n] || '').trim().slice(0, 120)}`); }
    facts(f, 'file', A.strings.map(s => s.text).join('\n'), B.strings.map(s => s.text).join('\n'));
  }

  for (const l of faults) console.log(l);
  console.log(faults.length ? `${faults.length} difference(s) to look at in ${count} files` : `copy check ok: ${count} files differ from ${base} in wording only`);
  process.exit(faults.length ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (!process.execArgv.includes('--expose-internals')) process.exit(spawnSync(process.execPath, ['--expose-internals', '--no-warnings', ...process.argv.slice(1)], { stdio: 'inherit' }).status ?? 1);
  main();
}
