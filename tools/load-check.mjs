#!/usr/bin/env node
// Checks how the 3D files are brought in when the server does not do its part (site/watch3d/kit/load.js), in plain node: no browser, no network. The clock and
// the server are made up, so the minutes of waiting take no time. It fails unless
//   1. a request that is never answered is given up after 20 s and made again, also when its answer begins and then stops;
//   2. none is given up while other files go on arriving, as on a slow line;
//   3. hurry(), behind the page's Try again, makes every waiting request again at once, and a wait between two tries ends with it;
//   4. when nothing ever answers it ends in an error that can be told, within 3 minutes, and asking once more then works;
//   5. a refused file (404) is asked for five times, and one of another deploy is not taken.
//
//   node tools/load-check.mjs [<another load.js, in a folder kit/ with a carve.js beside it>]
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FILE = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../site/watch3d/kit/load.js')), V = 'b-check', FIRST = './carve.js';
const turn = () => new Promise((done) => setImmediate(done)), settle = async () => { for (let i = 0; i < 6; i++) await turn(); };

// ---- the clock: timers run only when it is moved on
let now = 0, last = 0; const timers = new Map();
globalThis.setTimeout = (f, ms = 0) => { timers.set(++last, { f, at: now + ms }); return last; };
globalThis.setInterval = (f, ms) => { timers.set(++last, { f, at: now + ms, every: ms }); return last; };
globalThis.clearTimeout = globalThis.clearInterval = (id) => { timers.delete(id); };
Object.defineProperty(globalThis, 'performance', { value: { now: () => now }, configurable: true });
async function pass(seconds) {
  for (const end = now + seconds * 1000; ;) {
    await settle(); const next = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
    if (!next) { now = end; await settle(); return; }
    const [id, t] = next; now = t.at; if (t.every) t.at += t.every; else timers.delete(id); t.f();
  }
}
// ---- the page and the server. serve(name, try) says what a request gets: { after: s, status, text, body: false for one that stops after its first line }, or null for nothing, ever
let serve, asked; const says = new EventTarget(); globalThis.document = says; console.warn = () => {};
globalThis.fetch = (url, { signal } = {}) => new Promise((done, fail) => {
  const name = new URL(url).pathname.split('/').pop(), n = asked.filter((a) => a.name === name).length, got = serve(name, n); asked.push({ name, at: now / 1000 });
  const stopped = () => Object.assign(new Error('This operation was aborted'), { name: 'AbortError' }); if (signal) signal.addEventListener('abort', () => fail(stopped()));
  if (!got) return;
  setTimeout(() => done({ ok: (got.status || 200) < 400, status: got.status || 200, text: () => (got.body === false ? new Promise((_, no) => { if (signal) signal.addEventListener('abort', () => no(stopped())); }) : Promise.resolve(got.text ?? `export {};\n//v=${V}`)) }), (got.after || 0) * 1000);
});

let bad = 0; const check = (ok, words, why = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}${ok || !why ? '' : ` (${why})`}`); if (!ok) bad++; };
const at = (file) => `${pathToFileURL(file).href}?v=${V}`; await import(at(path.join(path.dirname(FILE), FIRST)));      // a real import, which takes real time: once, before the clock counts
const load = await import(at(FILE)), tries = (name = 'carve.js') => asked.filter((a) => a.name === name).map((a) => a.at).join(', ');
/** Begins to bring the file; what becomes of it is in the returned object. The loader keeps what has come, so each case asks for it in its own words. */
let round = 0; const begin = (rule) => { asked = []; serve = rule; now = 0; timers.clear(); const r = { done: false }; load.bring(FIRST, `./case-${++round}.js`).then(() => { r.done = true; r.at = now / 1000; }, (err) => { r.error = err; r.at = now / 1000; }); return r; };
const mine = () => `case-${round}.js`, here = {};

{ const r = begin((name, n) => (name === mine() && n === 0 ? null : here)); await pass(19); check(!r.done && asked.filter((a) => a.name === mine()).length === 1, 'a request without an answer is left alone for 19 s', tries(mine())); await pass(4); check(r.done, 'then it is made again, and the file comes', `asked at ${tries(mine())} s`); }
{ const r = begin((name, n) => (name === mine() && n === 0 ? { body: false } : here)); await pass(25); check(r.done, 'also when the answer begins and then stops', `asked at ${tries(mine())} s`); }
{ const r = begin((name) => (name === mine() ? { text: `${[1, 2, 3].map((i) => `import './part-${round}-${i}.js';`).join('\n')}\n//v=${V}` } : name.startsWith('part-') ? { after: +name.at(-4) * 16 } : here)); await pass(50);
  check(r.done && [1, 2, 3].every((i) => asked.filter((a) => a.name === `part-${round}-${i}.js`).length === 1), 'on a slow line, with a file every 16 s, none is asked for twice', [1, 2, 3].map((i) => tries(`part-${round}-${i}.js`)).join(' | ')); }
{ const r = begin((name, n) => (name === mine() && n === 0 ? null : here)); await pass(3); const was = load.unanswered?.(); load.hurry?.(); await pass(1.5); check(was === 1 && r.done && load.unanswered() === 0, 'hurry() makes it again at once', `waiting for ${was}, asked at ${tries(mine())} s`); }
{ const r = begin((name, n) => (name === mine() && n < 3 ? { status: 404 } : here)); await pass(3.5); const n = asked.filter((a) => a.name === mine()).length; load.hurry?.(); await pass(0.1); check(n === 3 && r.done === true, 'and ends the wait between two tries', `asked at ${tries(mine())} s`); }
{ const r = begin((name) => (name === mine() ? null : here)); await pass(180); check(r.error && r.error.code3d === 'W5' && /no answer/.test(r.error.message), 'when nothing ever answers it ends in an error within 3 minutes', r.error ? r.error.message : `asked at ${tries(mine())} s`);
  serve = () => here; let came = false; load.bring(FIRST, `./${mine()}`).then(() => { came = true; }, () => {}); await pass(1); check(came, 'and asking once more then works'); }
{ const r = begin((name) => (name === mine() ? { status: 404 } : here)); await pass(20); check(r.error && /answered 404/.test(r.error.message) && asked.filter((a) => a.name === mine()).length === 5, 'a refused file is asked for five times', `${r.error && r.error.message}, asked at ${tries(mine())} s`); }
{ const r = begin((name) => (name === mine() ? { text: 'export {};\n//v=b-other' } : here)); await pass(20); check(r.error && r.error.other === true, 'and one of another deploy is not taken', r.error && r.error.message); }
console.log(bad ? `\nload check: ${bad} failed` : '\nload check: good'); process.exit(bad ? 1 : 0);
