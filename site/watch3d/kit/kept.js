// Pictures a watch draws for itself in code, kept in this browser between visits, so that a second visit does not draw
// them again. On a slow processor the drawing of a bezel or a strap takes seconds; reading it back takes a fraction.
//
// A picture is found by its watch's print: a hash of every file the watch is built from, which tools/stamp.mjs puts
// here at each deploy. A deploy that leaves those files alone leaves the pictures in use; one that changes any of them
// has them drawn afresh. A copy of the site that has not been stamped (a local server) has no prints and keeps nothing.

const PRINTS = {};   // watch: print. Written by tools/stamp.mjs
const FORMAT = 1, DB = 'watch3d-pictures', STORE = 'pictures';
const MOST = 160 * 1024 * 1024;   // bytes over all watches; the longest unused go first
const WAIT = 1500;                // ms for the store to answer before the picture is drawn after all

const done = (r) => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
const ended = (t) => new Promise((yes, no) => { t.oncomplete = () => yes(); t.onerror = t.onabort = () => no(t.error); });
const soon = (p) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('the store did not answer')), WAIT); })]).finally(() => clearTimeout(t)); };

let opened = null;
const open = () => (opened ||= new Promise((yes, no) => {
  const r = indexedDB.open(DB, FORMAT);
  r.onupgradeneeded = () => { for (const n of [...r.result.objectStoreNames]) r.result.deleteObjectStore(n); r.result.createObjectStore(STORE, { keyPath: 'key' }).createIndex('used', 'used'); };
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opened = null; }; yes(r.result); };
  r.onerror = () => no(r.error);
}));

const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const opaque = (d) => { for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) return false; return true; };

const through = async (blob, stream) => new Response(blob.stream().pipeThrough(stream)).arrayBuffer();
/** Plain numbers, made small where the browser can (Safari from 16.4). */
async function small(d) {
  const type = d.constructor.name;
  if (!globalThis.CompressionStream) return { type, plain: d.slice(), size: d.byteLength };
  const zip = new Blob([await through(new Blob([d]), new CompressionStream('gzip'))]);
  return { type, zip, size: zip.size };
}
const TYPES = { Uint8Array, Uint8ClampedArray, Float32Array, Uint16Array, Int16Array, Float64Array };
const full = async ({ type, plain, zip }) => plain || new TYPES[type](await through(zip, new DecompressionStream('gzip')));

/** A picture as it is stored: a PNG if nothing in it is see-through (a canvas would change the colours under those), else its bytes. */
async function pack(p) {
  const canvas = !p.data, w = p.width, h = p.height;
  const d = canvas ? p.getContext('2d').getImageData(0, 0, w, h).data : p.data;
  if (d.length !== w * h * 4 || !(d instanceof Uint8Array || d instanceof Uint8ClampedArray) || !opaque(d)) { const raw = await small(d); return { canvas, w, h, raw, size: raw.size }; }
  let c = p;
  if (!canvas) { const [k, x] = canvasOf(w, h); x.putImageData(new ImageData(new Uint8ClampedArray(d.buffer, d.byteOffset, d.length), w, h), 0, 0); c = k; }
  const png = await new Promise((yes) => c.toBlob(yes, 'image/png'));
  if (!png) throw new Error('a picture could not be packed');
  return { canvas, w, h, png, clamped: d instanceof Uint8ClampedArray, size: png.size };
}

async function unpack({ canvas, w, h, png, raw, clamped }) {
  if (raw && !canvas) return { data: await full(raw), width: w, height: h };
  const [c, x] = canvasOf(w, h);
  if (raw) x.putImageData(new ImageData(await full(raw), w, h), 0, 0);
  else { const m = await createImageBitmap(png, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); x.drawImage(m, 0, 0); m.close(); }
  if (canvas) return c;
  const d = x.getImageData(0, 0, w, h).data;
  return { data: clamped ? d : new Uint8Array(d.buffer), width: w, height: h };
}

/** Room for `size` more: drops this picture's older prints, then whatever has gone unused longest. */
async function makeRoom(db, name, key, size) {
  const t = db.transaction(STORE, 'readwrite'), s = t.objectStore(STORE), all = [];
  await new Promise((yes, no) => { const r = s.index('used').openCursor(); r.onerror = () => no(r.error); r.onsuccess = () => { const c = r.result; if (!c) return yes(); all.push({ key: c.value.key, name: c.value.name, size: c.value.size }); c.continue(); }; });
  let sum = size + all.reduce((q, e) => q + e.size, 0);
  for (const e of all) if (e.key !== key && (e.name === name || sum > MOST)) { s.delete(e.key); sum -= e.size; }
  await ended(t);
}

// What expect() is reading ahead: { watch, lists: promise of a map from key to the promise of its pictures }.
let ahead = null;
/**
 * Starts reading the pictures of a watch that is about to be built, while its files are still on their way: of each
 * picture the one used last (a strap has one for every color). kept() then finds them ready, or waits for the rest.
 */
export function expect(watch) {
  const print = PRINTS[watch];
  if (!print || !globalThis.indexedDB || !globalThis.createImageBitmap || (ahead && ahead.watch === watch)) return;
  const mine = ahead = { watch, lists: (async () => {
    const db = await open(), last = new Map(), lists = new Map();
    for (const e of await done(db.transaction(STORE).objectStore(STORE).getAll(IDBKeyRange.bound(`${watch}/`, `${watch}0`)))) {   // '0' comes right after '/'
      const part = e.name.split('/')[1];
      if (e.key === `${e.name}/${print}` && !(last.has(part) && last.get(part).used > e.used)) last.set(part, e);
    }
    for (const e of last.values()) { const p = Promise.all(e.list.map(unpack)).then((list) => ({ found: e, list })); p.catch(() => {}); lists.set(e.key, p); }
    return lists;
  })() };
  mine.lists.catch(() => {});
  setTimeout(() => { if (ahead === mine) ahead = null; }, 30000);   // what the watch did not ask for is let go
}

let writing = Promise.resolve();
const idle = () => new Promise((yes) => (globalThis.requestIdleCallback ? requestIdleCallback(yes, { timeout: 8000 }) : setTimeout(yes, 3000)));

/**
 * The pictures draw() makes, from the last visit if they are still good. watch: its id; name: which of its pictures; with:
 * whatever else decides how they come out (their size, the color of the strap), as plain values. draw returns, or
 * promises, a list of canvases and { data, width, height } (bytes, or numbers of any typed array), and a list like it
 * comes back. Draw nothing else in it: on a later visit it does not run. Any fault in the store ends in drawing.
 */
export async function kept(watch, name, given, draw) {
  const print = PRINTS[watch];
  if (!print || !globalThis.indexedDB || !globalThis.createImageBitmap) return draw();
  const id = `${watch}/${name}/${JSON.stringify(given)}`, key = `${id}/${print}`;
  try {
    const early = ahead && ahead.watch === watch ? await soon(ahead.lists) : null, ready = early && early.get(key);
    if (early) early.delete(key);   // given out once: the watch may change or free what it gets
    const found = ready ? (await ready).found : await soon((async () => { const db = await open(); return done(db.transaction(STORE).objectStore(STORE).get(key)); })());
    if (found) {
      const list = ready ? (await ready).list : await Promise.all(found.list.map(unpack));
      writing = writing.then(idle).then(async () => { const db = await open(), t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put({ ...found, used: Date.now() }); await ended(t); }).catch(() => {});
      return list;
    }
  } catch (err) { console.warn(`${id}: not read back, so drawn again.`, err); }
  const list = await draw();
  // Packed and written once the page is at rest, one at a time, so that this visit does not wait for it.
  const todo = [...list];
  writing = writing.then(idle).then(async () => {
    const packed = []; while (todo.length) packed.push(await pack(todo.shift()));   // each let go as soon as it is packed
    const size = packed.reduce((q, p) => q + p.size, 0);
    if (size > MOST / 2) return;
    const db = await open(); await makeRoom(db, id, key, size);
    const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put({ key, name: id, list: packed, size, used: Date.now() }); await ended(t);
  }).catch((err) => console.warn(`${id}: not kept for the next visit.`, err));
  return list;
}
