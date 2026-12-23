// Pictures a watch draws for itself in code, kept in this browser between visits, so that a second visit does not draw
// them again. On a slow processor the drawing of a bezel or a strap takes seconds; reading it back takes a fraction,
// and none of it on the page's own thread (kept-worker.js does it).
//
// A picture is found by its watch's print: a hash of every file the watch is built from, which tools/stamp.mjs puts
// here at each deploy. A deploy that leaves those files alone leaves the pictures in use; one that changes any of them
// has them drawn afresh. A copy of the site that has not been stamped (a local server) has no prints and keeps nothing.

const PRINTS = {};   // watch: print. Written by tools/stamp.mjs
const ANSWER = 2500, READ = 15000;   // ms for the store to show that it is at work, and to hand a picture over, before it is drawn after all

const late = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('the store did not answer')), ms); })]).finally(() => clearTimeout(t)); };

let worker = null, asked = 0;
const waiting = new Map();
/** Asks the worker for something: { first, last }, promises of its two answers: that it is at work, and what came of it. */
function ask(what, move = []) {
  if (!worker) {
    worker = new Worker(new URL(`./kept-worker.js${new URL(import.meta.url).search}`, import.meta.url));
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
const able = (watch) => PRINTS[watch] && globalThis.indexedDB && globalThis.Worker;

function asPicture({ canvas, w, h, data }) {
  if (!canvas) return { data, width: w, height: h };
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(data, w, h), 0, 0);
  return c;
}

let ahead = null;   // what expect() is reading: { watch, reads: promise of a map from key to that picture's two answers }
/**
 * Starts reading the pictures of a watch that is about to be built, while its files are still on their way. kept() then
 * finds them ready, or waits for the rest.
 */
export function expect(watch) {
  if (!able(watch) || (ahead && ahead.watch === watch)) return;
  try {
    const keys = ask({ do: 'latest', watch, print: PRINTS[watch] });
    const mine = ahead = { watch, reads: late(keys.first, ANSWER).then(() => keys.last).then((keys) => new Map(keys.map((key) => [key, ask({ do: 'read', key })]))) };
    mine.reads.catch(() => {});
    setTimeout(() => { if (ahead === mine) ahead = null; }, 30000);   // what the watch did not ask for is let go
  } catch { ahead = null; }
}

let writing = Promise.resolve();
const idle = () => new Promise((yes) => (globalThis.requestIdleCallback ? requestIdleCallback(yes, { timeout: 8000 }) : setTimeout(yes, 3000)));

/**
 * The pictures draw() makes, from the last visit if they are still good. watch: its id; name: which of its pictures; given:
 * whatever else decides how they come out (their size, the color of the strap), as plain values. draw returns, or
 * promises, a list of canvases and { data, width, height } (bytes, or numbers of any typed array), and a list like it
 * comes back. Draw nothing else in it: on a later visit it does not run. Any fault in the store ends in drawing.
 */
export async function kept(watch, name, given, draw) {
  if (!able(watch)) return draw();
  const id = `${watch}/${name}/${JSON.stringify(given)}`, key = `${id}/${PRINTS[watch]}`;
  try {
    const early = ahead && ahead.watch === watch ? await late(ahead.reads, READ) : null, read = (early && early.get(key)) || ask({ do: 'read', key });
    if (early) early.delete(key);   // given out once: the watch may change or free what it gets
    await late(read.first, ANSWER);
    const list = await late(read.last, READ);
    if (list) return list.map(asPicture);
  } catch (err) { console.warn(`${id}: not read back, so drawn again.`, err); }
  const list = await draw();
  // Packed and written once the page is at rest, one at a time, each let go as soon as it is packed.
  const todo = [...list];
  writing = writing.then(idle).then(async () => {
    const packed = [];
    while (todo.length) {
      const p = todo.shift(), canvas = !p.data, w = p.width, h = p.height, data = canvas ? p.getContext('2d').getImageData(0, 0, w, h).data : p.data.slice();
      packed.push({ canvas, w, h, type: data.constructor.name, ...await ask({ do: 'pack', data }, [data.buffer]).last });
    }
    await ask({ do: 'write', key, name: id, list: packed }).last;
  }).catch((err) => console.warn(`${id}: not kept for the next visit.`, err));
  return list;
}
