// The store behind kept.js, on a thread of its own: opens the database, and packs and unpacks the pictures (gzip, where the browser has it).
// Each message has a number, n, and what to do; it is answered twice under that number: at once, and when it is done.
// kept.js also imports it on the page's own thread, for when the worker does not answer.

// LIST has a line for each entry (key, name, size, when last used), BYTES its pictures, so that looking for one reads no pictures.
// The pictures are kept as plain bytes, not as Blobs: Safari's engine can lose a stored Blob ("The object can not be found here").
const DB = 'watch3d-pictures', FORMAT = 1, LIST = 'list', BYTES = 'bytes';
const MOST = 160 * 1024 * 1024;   // bytes over all watches; the longest unused go first
const TYPES = { Uint8Array, Uint8ClampedArray, Uint16Array, Int16Array, Float32Array, Float64Array };

const done = (r) => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
const ended = (t) => new Promise((yes, no) => { t.oncomplete = () => yes(); t.onerror = t.onabort = () => no(t.error); });

let opened = null;
const open = () => (opened ||= new Promise((yes, no) => {
  const r = indexedDB.open(DB, FORMAT);
  r.onupgradeneeded = () => { for (const n of [...r.result.objectStoreNames]) r.result.deleteObjectStore(n); r.result.createObjectStore(LIST, { keyPath: 'key' }); r.result.createObjectStore(BYTES); };
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opened = null; }; yes(r.result); };
  r.onerror = () => { opened = null; no(r.error); };
}));

const through = (data, stream) => new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer();
const unpack = async ({ zip, plain, type, ...p }) => ({ ...p, data: new TYPES[type](plain ? zip : await through(zip, new DecompressionStream('gzip'))) });

const packed = new Map();   // key: what is packed so far of an entry that is still to be written

export const DO = {
  /** The keys of a watch's pictures with this print: `latest` (one per part, used last) and `all` (every matching key, so misses need no read). */
  async latest({ watch, print }) {
    const db = await open(), last = new Map(), all = [];
    for (const e of await done(db.transaction(LIST).objectStore(LIST).getAll(IDBKeyRange.bound(`${watch}/`, `${watch}0`)))) {   // '0' comes right after '/'
      if (e.key !== `${e.name}/${print}`) continue;
      all.push(e.key);
      const part = e.name.split('/')[1];
      if (!(last.has(part) && last.get(part).used > e.used)) last.set(part, e);
    }
    return { latest: [...last.values()].map((e) => e.key), all };
  },
  /** The pictures under this key, or null. */
  async read({ key }) {
    const db = await open(), t = db.transaction([LIST, BYTES]), line = done(t.objectStore(LIST).get(key)), bytes = done(t.objectStore(BYTES).get(key));
    const [e, found] = await Promise.all([line, bytes]);
    if (!e || !found) return null;
    const list = []; for (const p of found) list.push(await unpack(p));
    const u = db.transaction(LIST, 'readwrite'); u.objectStore(LIST).put({ ...e, used: Date.now() }); ended(u).catch(() => {});
    return list;
  },
  /** One more picture of an entry: { canvas, w, h, data }. */
  async pack({ key, picture: { data, ...p } }) {
    const zip = self.CompressionStream ? await through(data, new CompressionStream('gzip')) : data.slice().buffer;
    if (!packed.has(key)) packed.set(key, []);
    packed.get(key).push({ ...p, type: data.constructor.name, plain: !self.CompressionStream, zip });
  },
  /** Writes what was packed for this key, in place of the same picture's other prints and, if there is no room, of what has gone unused longest. */
  async write({ key, name }) {
    const list = packed.get(key) || [], size = list.reduce((q, p) => q + p.zip.byteLength, 0);
    packed.delete(key);
    if (!list.length || size > MOST / 2) return false;
    const db = await open(), t = db.transaction([LIST, BYTES], 'readwrite'), lines = t.objectStore(LIST), bytes = t.objectStore(BYTES), end = ended(t);
    const others = (await done(lines.getAll())).filter((e) => e.key !== key).sort((a, b) => a.used - b.used);
    let sum = others.reduce((q, e) => q + e.size, size);
    for (const e of others) if (e.name === name || sum > MOST) { lines.delete(e.key); bytes.delete(e.key); sum -= e.size; }
    bytes.put(list, key); lines.put({ key, name, size, used: Date.now() });
    await end;
    return true;
  },
};

if (!self.document) onmessage = async ({ data: m }) => {
  try {
    postMessage({ n: m.n, first: true });   // it is at work: a big picture can take a while
    const r = await DO[m.do](m);
    postMessage({ n: m.n, last: r }, Array.isArray(r) ? r.filter((p) => p && p.data).map((p) => p.data.buffer) : []);
  } catch (err) { packed.delete(m.key); postMessage({ n: m.n, fault: String(err) }); }
};
