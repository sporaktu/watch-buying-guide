// Pictures a watch draws for itself in code, kept in this browser between visits, so that a second visit does not draw
// them again. On a slow processor the drawing of a bezel or a strap takes seconds; reading it back takes a fraction,
// and none of it on the page's own thread (kept-worker.js does it).
//
// A picture is found by its watch's print: a hash of every file the watch is built from, which tools/stamp.mjs puts
// here at each deploy. A deploy that leaves those files alone leaves the pictures in use; one that changes any of them
// has them drawn afresh. A copy of the site that has not been stamped (a local server) has no prints and keeps nothing.

const PRINTS = {};   // watch: print. Written by tools/stamp.mjs
const ANSWER = 400, READ = 15000;   // ms for the worker to show that it is at work, and for a picture to be handed over

/** p, or a fault after ms. The second timer lets an answer that came while the page was busy go first. */
const late = (p, ms) => {
  let t;
  const fault = new Promise((_, no) => { t = setTimeout(() => { t = setTimeout(() => no(new Error('the store did not answer')), 0); }, ms); });
  return Promise.race([p, fault]).finally(() => clearTimeout(t));
};

const STORE = new URL(`./kept-worker.js${new URL(import.meta.url).search}`, import.meta.url).href;
let worker = null, asked = 0;
const waiting = new Map();
/** Asks the worker for something: { first, last }, promises of its two answers: that it is at work, and what came of it. */
function ask(what, move = []) {
  if (!worker) {
    worker = new Worker(STORE, { type: 'module' });
    worker.onmessage = ({ data: m }) => {
      const w = waiting.get(m.n);
      if (!w) return;
      if ('first' in m) return w.first[0](m.first);
      waiting.delete(m.n);
      if ('fault' in m) { w.first[1](new Error(m.fault)); w.last[1](new Error(m.fault)); } else { w.last[0](m.last); }
    };
    worker.onerror = (e) => { e.preventDefault?.(); for (const w of waiting.values()) { w.first[1](new Error('the store failed')); w.last[1](new Error('the store failed')); } waiting.clear(); };
  }
  const n = ++asked, w = {}, first = new Promise((...f) => { w.first = f; }), last = new Promise((...f) => { w.last = f; });
  first.catch(() => {}); last.catch(() => {});
  waiting.set(n, w);
  worker.postMessage({ n, ...what }, move);
  return { first, last };
}
/**
 * What the worker finds, or, when it does not answer, what the page finds by itself. A worker started just as a new service
 * worker takes over (the first visit after a deploy) hangs in Chrome for a second or more, and drawing takes longer than reading.
 */
async function look(what) {
  try { const a = ask(what); await late(a.first, ANSWER); return await late(a.last, READ); } catch { /* here, then */ }
  return late(import(STORE).then(({ DO }) => DO[what.do](what)), READ);
}
const able = (watch) => PRINTS[watch] && globalThis.indexedDB;

function asPicture({ canvas, w, h, data }) {
  if (!canvas) return { data, width: w, height: h };
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(data, w, h), 0, 0);
  return c;
}

let ahead = null;   // what expect() is reading: { watch, reads: promise of { map, all } }
/**
 * Starts reading the pictures of a watch that is about to be built, while its files are still on their way. kept() then
 * finds them ready, or waits for the rest.
 */
export function expect(watch) {
  if (!able(watch) || (ahead && ahead.watch === watch)) return;
  try {
    const read = (key) => { const p = look({ do: 'read', key }); p.catch(() => {}); return [key, p]; };
    const mine = ahead = { watch, reads: look({ do: 'latest', watch, print: PRINTS[watch] }).then(({ latest, all }) => ({ map: new Map(latest.map(read)), all: new Set(all) })) };
    mine.reads.catch(() => {});
    setTimeout(() => { if (ahead === mine) ahead = null; }, 30000);   // what the watch did not ask for is let go
  } catch { ahead = null; }
}

let writing = Promise.resolve(), active = 0;
const QUIET = 300;   // wait for a watch with several kept() calls to finish building before reading canvases back
const idle = () => new Promise((yes) => (globalThis.requestIdleCallback ? requestIdleCallback(yes, { timeout: 8000 }) : setTimeout(yes, 3000)));
async function calm() {
  for (;;) {
    const left = QUIET - (performance.now() - active);
    if (left > 0) await new Promise((yes) => setTimeout(yes, left));
    await idle();
    if (performance.now() - active >= QUIET) return;
  }
}

/**
 * The pictures draw() makes, from the last visit if they are still good. watch: its id; name: which of its pictures; given:
 * whatever else decides how they come out (their size, the color of the strap), as plain values. draw returns, or
 * promises, a list of canvases and { data, width, height } (bytes, or numbers of any typed array), and a list like it
 * comes back. Draw nothing else in it: on a later visit it does not run. Any fault in the store ends in drawing.
 */
export async function kept(watch, name, given, draw) {
  if (!able(watch)) return draw();
  active = performance.now();
  const id = `${watch}/${name}/${JSON.stringify(given)}`, key = `${id}/${PRINTS[watch]}`;
  try {
    const early = ahead && ahead.watch === watch ? await ahead.reads : null;
    const read = early ? (early.map.get(key) || (early.all.has(key) ? look({ do: 'read', key }) : null)) : look({ do: 'read', key });
    if (early) early.map.delete(key);   // given out once: the watch may change or free what it gets
    const list = read ? await read : null;
    if (list) return list.map(asPicture);
  } catch (err) { console.warn(`${id}: not read back, so drawn again.`, err); }
  const list = await draw();
  active = performance.now();
  // Packed and written once the build has settled and the page is at rest, one at a time, each let go as soon as it is packed.
  const todo = [...list];
  writing = writing.then(calm).then(async () => {
    while (todo.length) {
      const p = todo.shift(), canvas = !p.data, w = p.width, h = p.height, data = canvas ? p.getContext('2d').getImageData(0, 0, w, h).data : p.data.slice();
      await ask({ do: 'pack', key, picture: { canvas, w, h, data } }, [data.buffer]).last;
    }
    await ask({ do: 'write', key, name: id }).last;
  }).catch((err) => console.warn(`${id}: not kept for the next visit.`, err));
  return list;
}
