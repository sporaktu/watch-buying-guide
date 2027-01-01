// A small pool of workers for drawing procedural textures off the page's own thread, so the page stays responsive
// while a watch is built and several strips can be painted at once.
//
// Each job names an ES module (at the page's own ?v= deploy version, via moduleAt) and a pure function it exports.
// A worker announces itself once on load; if it does not answer in ANSWER ms (Chromium can stall a fresh worker while
// a new service worker takes over), or if Workers are absent (Node checks), the job runs on the page's own thread
// before any input buffer is transferred, so nothing is lost. Idle workers are closed after IDLE ms.

const WORKER = new URL(`./work-worker.js${new URL(import.meta.url).search}`, import.meta.url).href;
const ANSWER = 400, RUN = 60000, IDLE = 5000;
const LIMIT = (() => {
  if (typeof navigator === 'undefined') return 0;
  const lowMem = navigator.deviceMemory && navigator.deviceMemory <= 2;
  const cores = navigator.hardwareConcurrency || 2;
  return Math.max(1, Math.min(lowMem ? 2 : 4, cores));
})();

/** Tiny deterministic random source (same mulberry32 as kit/geo.js, without pulling three.js into workers). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// What cannot leave the page's own thread, because it needs the watch itself, can be done a little at a time: it is then a generator that
// yields wherever it can be left for a while.
/** Such a job done at once, to its end. Returns what it returns. */
export function atOnce(job) { for (;;) { const { done, value } = job.next(); if (done) return value; } }
/** Such a job done in what the frames leave over, at most `ms` of each, after the frame has been drawn. each(go): called for every one of those
 *  turns, go() does the work (to set things up for it and put them back). Returns { stop() }, which leaves the job where it is. then: called with what it returned. */
export function between(job, ms, each, then) {
  let on = true;
  const turn = () => requestAnimationFrame(() => setTimeout(() => {
    if (!on) return; let end = null;
    each(() => { const t = performance.now(); do { const r = job.next(); if (r.done) { end = r; break; } } while (performance.now() - t < ms); });
    if (end) { on = false; then(end.value); } else if (on) turn();
  }));
  turn(); return { stop() { on = false; } };
}

/** The address of a sibling module at the same deploy version (?v=...) and path spelling as base (import.meta.url). */
export const moduleAt = (rel, base) => new URL(`${rel}${new URL(base).search}`, base).href;

/** p, or a fault after ms. The second timer lets an answer that arrived while the page was busy go first. */
const late = (p, ms) => {
  let t;
  const fault = new Promise((_, no) => { t = setTimeout(() => { t = setTimeout(() => no(new Error('worker timed out')), 0); }, ms); });
  return Promise.race([p, fault]).finally(() => clearTimeout(t));
};

const pool = [];     // { w, ready, busy, job, timer }
const queue = [];    // pending jobs waiting for a free worker
let asked = 0, stalledUntil = 0, localTail = Promise.resolve();

function drop(slot) {
  clearTimeout(slot.timer);
  const i = pool.indexOf(slot);
  if (i >= 0) pool.splice(i, 1);
  try { slot.w.terminate(); } catch { /* already gone */ }
}

function scheduleIdle(slot) {
  clearTimeout(slot.timer);
  slot.timer = setTimeout(() => { if (!slot.busy && !queue.length) drop(slot); }, IDLE);
}

function spawn() {
  let resolveReady, rejectReady;
  const ready = new Promise((y, n) => { resolveReady = y; rejectReady = n; });
  ready.catch(() => {});
  const w = new Worker(WORKER, { type: 'module' });
  const slot = { w, ready, awake: false, busy: false, job: null, timer: 0 };
  w.onmessage = ({ data: m }) => {
    if (m && m.ready) { slot.awake = true; resolveReady(); return; }
    const j = slot.job;
    if (!j || m.n !== j.n) return;
    if ('first' in m) return j.first[0](m.first);
    slot.job = null;
    if ('fault' in m) { j.first[1](new Error(m.fault)); j.last[1](new Error(m.fault)); }
    else j.last[0](m.last);
  };
  w.onerror = (e) => {
    e.preventDefault?.();
    const err = new Error(e && e.message || 'worker failed');
    if (!slot.awake) rejectReady(err);
    const j = slot.job;
    slot.job = null;
    if (j) { j.first[1](err); j.last[1](err); }
    drop(slot);
    pump();
  };
  pool.push(slot);
  return slot;
}

function acquire() {
  for (const s of pool) if (!s.busy) { s.busy = true; clearTimeout(s.timer); return Promise.resolve(s); }
  if (pool.length < LIMIT) { const s = spawn(); s.busy = true; return Promise.resolve(s); }
  return new Promise((yes) => queue.push(yes));
}

function release(slot) {
  if (!pool.includes(slot)) { pump(); return; }
  const next = queue.shift();
  if (next) next(slot);
  else { slot.busy = false; scheduleIdle(slot); }
}

function pump() {
  while (queue.length && pool.length < LIMIT) {
    const s = spawn(); s.busy = true;
    queue.shift()(s);
  }
}

async function runLocal(mod, fn, args, fallback, yieldBrowser) {
  const run = async () => {
    if (fallback) return fallback();
    const m = await import(mod);
    const out = await m[fn](...args);
    return out && Array.isArray(out.transfer) ? out.value : out;
  };
  if (!yieldBrowser) return run();
  // When a browser falls back to the main thread for several strips, let the page breathe between them.
  const job = localTail.then(async () => {
    const res = await run();
    await new Promise((y) => setTimeout(y, 0));
    return res;
  });
  localTail = job.catch(() => {});
  return job;
}

/**
 * Runs mod[fn](...args) in a worker, or on the main thread if Workers are unavailable or unresponsive.
 * transfer: ArrayBuffers to move to the worker (only moved once the worker has proven awake, so a startup
 *           stall never detaches buffers needed by fallback).
 * fallback: optional () => value to run locally without a dynamic import.
 */
export async function work(mod, fn, args, { transfer = [], fallback = null } = {}) {
  const canWorker = typeof Worker === 'function' && LIMIT > 0;
  if (!canWorker) return runLocal(mod, fn, args, fallback, false);
  if (performance.now() < stalledUntil) return runLocal(mod, fn, args, fallback, true);

  let slot = null, sent = false;
  try {
    slot = await acquire();
    if (!slot.awake) await late(slot.ready, ANSWER);
    const n = ++asked;
    let first, last;
    const j = { n, first: null, last: null };
    first = new Promise((...f) => { j.first = f; });
    last = new Promise((...f) => { j.last = f; });
    first.catch(() => {}); last.catch(() => {});
    slot.job = j;
    sent = true;
    slot.w.postMessage({ n, mod, fn, args }, transfer);
    await late(first, ANSWER);
    const res = await late(last, RUN);
    release(slot);
    return res;
  } catch (err) {
    if (slot) {
      slot.job = null;
      if (!slot.awake) stalledUntil = performance.now() + 3000;
      drop(slot);
      pump();
    }
    if (sent && transfer.length) throw err;   // inputs were already detached by postMessage
    return runLocal(mod, fn, args, fallback, true);
  }
}
