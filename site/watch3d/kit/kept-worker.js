// The store behind kept.js, on a thread of its own: opens the database, and packs and unpacks the pictures (gzip, where the browser has it).
// Each message has a number, n, and what to do; it is answered twice under that number: at once, and when it is done.

const DB = 'watch3d-pictures', FORMAT = 2, STORE = 'pictures';
const MOST = 160 * 1024 * 1024;   // bytes over all watches; the longest unused go first
const TYPES = { Uint8Array, Uint8ClampedArray, Uint16Array, Int16Array, Float32Array, Float64Array };

const done = (r) => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
const ended = (t) => new Promise((yes, no) => { t.oncomplete = () => yes(); t.onerror = t.onabort = () => no(t.error); });

let opened = null;
const open = () => (opened ||= new Promise((yes, no) => {
  const r = indexedDB.open(DB, FORMAT);
  r.onupgradeneeded = () => { for (const n of [...r.result.objectStoreNames]) r.result.deleteObjectStore(n); r.result.createObjectStore(STORE, { keyPath: 'key' }).createIndex('used', 'used'); };
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opened = null; }; yes(r.result); };
  r.onerror = () => { opened = null; no(r.error); };
}));

const through = (blob, stream) => new Response(blob.stream().pipeThrough(stream)).arrayBuffer();
const pack = async (data) => (self.CompressionStream ? { zip: new Blob([await through(new Blob([data]), new CompressionStream('gzip'))]) } : { zip: new Blob([data]), plain: true });
const unpack = async (p) => ({ ...p, zip: null, data: new TYPES[p.type](p.plain ? await p.zip.arrayBuffer() : await through(p.zip, new DecompressionStream('gzip'))) });

/** Room for `size` more: drops the picture's other prints, then whatever has gone unused longest. */
async function makeRoom(db, name, key, size) {
  const t = db.transaction(STORE, 'readwrite'), s = t.objectStore(STORE), all = [], r = s.index('used').openCursor();
  await new Promise((yes, no) => { r.onerror = () => no(r.error); r.onsuccess = () => { const c = r.result; if (!c) return yes(); all.push({ key: c.value.key, name: c.value.name, size: c.value.size }); c.continue(); }; });
  let sum = size;
  for (const e of all) if (e.key !== key) sum += e.size;
  for (const e of all) if (e.key !== key && (e.name === name || sum > MOST)) { s.delete(e.key); sum -= e.size; }
  await ended(t);
}

const DO = {
  /** The keys of a watch's pictures with this print, of each picture the one used last (a strap has one for every color). */
  async latest({ watch, print }) {
    const db = await open(), last = new Map();
    for (const e of await done(db.transaction(STORE).objectStore(STORE).getAll(IDBKeyRange.bound(`${watch}/`, `${watch}0`)))) {   // '0' comes right after '/'
      const part = e.name.split('/')[1];
      if (e.key === `${e.name}/${print}` && !(last.has(part) && last.get(part).used > e.used)) last.set(part, e);
    }
    return [...last.values()].map((e) => e.key);
  },
  /** The pictures under this key, or null. */
  async read({ key }) {
    const db = await open(), found = await done(db.transaction(STORE).objectStore(STORE).get(key));
    if (!found) return null;
    const list = []; for (const p of found.list) list.push(await unpack(p));
    const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put({ ...found, used: Date.now() }); ended(t).catch(() => {});
    return list;
  },
  async pack({ data }) { return pack(data); },
  async write({ key, name, list }) {
    const size = list.reduce((q, p) => q + p.zip.size, 0);
    if (size > MOST / 2) return false;
    const db = await open(); await makeRoom(db, name, key, size);
    const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put({ key, name, list, size, used: Date.now() }); await ended(t);
    return true;
  },
};

onmessage = async ({ data: m }) => {
  try {
    postMessage({ n: m.n, first: true });   // it is at work: a big picture can take a while
    const r = await DO[m.do](m);
    postMessage({ n: m.n, last: r }, Array.isArray(r) ? r.filter((p) => p && p.data).map((p) => p.data.buffer) : []);
  } catch (err) { postMessage({ n: m.n, fault: String(err) }); }
};
