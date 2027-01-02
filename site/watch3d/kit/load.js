// Brings in a 3D file with everything it imports, and imports it only once all of that has arrived and is of one deploy.
//
// Why not import() alone (docs/watch3d-phones.md, "Downloads", has the measurements):
// - When one file of an import does not arrive, the browser keeps that failure for as long as the page is open. Asked again,
//   it fails without asking the server. So the files are fetched first, and import() finds them in the browser's cache.
// - While a deploy lands, GitHub's servers do not change over together, and the cache in front of them can keep an old file,
//   or the answer that a new one is not there, for ten minutes. It takes no notice of ?v= or of 'no-cache'. It does take
//   another spelling of the same address (site//watch3d/ for site/watch3d/) for another file, and asks the servers. So a bad answer is
//   asked for again under another spelling, for all the files together: at two addresses three.js would be loaded twice.
// - The deploy ends every script with its version (tools/stamp.mjs), so a file of another deploy is known. When the site has
//   moved on, the page has to be loaded again: the error's code is W8, and detail3d.now is the version the site has.
const FILE_WAITS = [1000, 2000, 4000, 8000];   // per-file retries (15 s, 5 tries) so one bad file does not discard the rest
const WAITS = [2000, 4000, 8000, 8000];        // ms before each new spelling (15 + 22 = 37 s total, spanning the ~35 s rollout)
const TRIES = WAITS.length + 1;                // spellings: this one, then with one more slash each time. Not %77atch3d: some browsers write that out again
const here = new URL(import.meta.url), SITE = new URL('../../', here).href.replace(/\/+$/, '/');
const mine = here.searchParams.get('v');   // none in a local preview
const IMPORTS = /\b(?:from|import)\s*(['"])(\.\.?\/[^'"]+\.js(?:\?[^'"]*)?)\1/g;
const LATER = /\bimport\(\s*(['"])(\.\.?\/[^'"]+\.js(?:\?[^'"]*)?)\1\s*\)/g;   // a watch's own files; the kit's wait until they are wanted
const known = new Map();   // address -> the addresses it imports, as a promise
const SILENT = [20000, 30000];   // ms, the first time and after. A request without an answer is given up and made again once nothing at all has arrived for so long.
                           // Not sooner: the worker asks for 12 s by itself before it passes on a 404 (site/sw.js), and on a slow line files arrive one after another
const open = new Set(), asleep = new Set();   // the requests without an answer, and the waits before the next ones
let heard = 0;             // when something last arrived
const pause = ms => new Promise(done => { const wake = () => { clearTimeout(timer); asleep.delete(wake); done(); }, timer = setTimeout(wake, ms); asleep.add(wake); });
/** How many files are still being waited for. */
export const unanswered = () => open.size + asleep.size;
/** Gives up every request that has no answer, and makes it again at once: the reader has asked for it. */
export function hurry() { for (const stop of [...open]) stop.abort(); for (const wake of [...asleep]) wake(); }
/** One request and the text it brings. A browser waits for ever for a server that takes a request and then says nothing. */
async function ask(url, how, n = 0) {
  const stop = new AbortController(), since = performance.now();
  const clock = setInterval(() => { if (performance.now() - Math.max(heard, since) > SILENT[n ? 1 : 0]) stop.abort(); }, 1000);
  open.add(stop);
  try {
    const r = await fetch(url, { ...how, signal: stop.signal }); heard = performance.now();
    const text = await r.text(); heard = performance.now();
    return [r, text];
  } catch (e) { throw stop.signal.aborted ? new Error('no answer') : e; } finally { clearInterval(clock); open.delete(stop); }
}
let bust = false;          // retries ask past the browser's HTTP cache (which can hold a 404 after a 307 redirect back to the single-slash URL)

/** The version the site has now, past every cache; '' when it does not say. */
export async function served() {
  try {
    const r = await fetch(`${SITE}${'/'.repeat(1 + Math.random() * 12)}index.html`, { cache: 'no-store' });
    return r.ok ? (/<meta name="version" content="([^"]*)">/.exec(await r.text()) || [])[1] || '' : '';
  } catch { return ''; }
}

function told(why) {
  console.warn(`${why}. Asking for it again.`);
  document.dispatchEvent(new CustomEvent('wbm-3d-again'));
}

async function read(url) {
  const file = new URL(url).pathname.split('/').slice(-2).join('/');
  const fault = (why, more) => Object.assign(new Error(`${file}: ${why}`), { code3d: 'W5', detail3d: { file } }, more);
  const bad = (r, text) => {
    if (!r.ok) return fault(`answered ${r.status}`, { stale: true });
    const of = mine ? (/\n\/\/v=(\S+)\s*$/.exec(text.slice(-100)) || [])[1] || 'unknown' : null;
    return of !== mine ? fault(`of version ${of}, not ${mine}`, { stale: true, other: true }) : null;
  };
  if (bust) {
    // On outer retries (fresh() n >= 1), accept an already-cached good copy from an earlier try so a file that
    // already succeeded never regresses to 404 during a flip-flop rollout; only bypass cache on a bad answer.
    let r, text, err;
    try { [r, text] = await ask(url); err = bad(r, text); } catch (e) { err = fault(String(e && e.message || e), { stale: true }); }
    if (!err) return text;
    try { [r, text] = await ask(url, { cache: 'reload' }); } catch (e) { throw fault(String(e && e.message || e), { stale: true }); }
    err = bad(r, text);
    if (err) throw err;
    return text;
  }
  for (let n = 0; ; n++) {
    let r, text, err;
    try { [r, text] = await ask(url, n ? { cache: 'reload' } : undefined, n); } catch (e) {
      const why = String(e && e.message || e);
      if (n === FILE_WAITS.length) throw fault(why);
      told(`${file}: ${why}`);
      await pause(FILE_WAITS[n]);
      continue;
    }
    err = bad(r, text);
    if (!err) return text;
    if (n === FILE_WAITS.length) throw err;
    told(err.message);
    await pause(FILE_WAITS[n]);
  }
}

function importsOf(url) {
  if (!known.has(url)) {
    const own = /\/(?:watches|families)\//.test(url);
    const job = read(url).then(text => [...text.matchAll(IMPORTS), ...(own ? text.matchAll(LATER) : [])].map(m => new URL(m[2], url).href)
      .filter(u => u.includes('/watch3d/')));   // the page's own modules, which it holds already
    known.set(url, job);
    job.catch(() => known.delete(url));   // asked for again, it is fetched again
  }
  return known.get(url);
}
async function all(url, seen, arrived) {
  if (seen.has(url)) return;
  seen.add(url);
  const more = (await importsOf(url)).map(u => all(u, seen, arrived));   // known of before this one is counted
  arrived();
  await Promise.all(more);
}

/** That bring() takes a function to count with: an older deploy's copy would take it for a path. */
export const counts = true;
/** Tells this retry's loader to fetch past the browser's HTTP cache (overwriting any cached 404). */
export function reload() { bust = true; }
/** The module at a path from kit/, like './stage.js', once it and the paths after it are all here. An error with stale: true
 *  is a bad answer, which only another spelling can mend: see fresh(). A function after the paths is called as each file arrives,
 *  with how many are here and how many are known of so far, which grows as they are read. */
export async function bring(...paths) {
  const counted = typeof paths[paths.length - 1] === 'function' ? paths.pop() : null;
  const urls = paths.map(p => { const u = new URL(p, here); u.search = mine ? `?v=${encodeURIComponent(mine)}` : ''; return u.href; });
  const seen = new Set();
  let count = 0;
  await Promise.all(urls.map(u => all(u, seen, () => { count++; if (counted) counted(count, seen.size); })));
  // A browser that keeps nothing between the two asks the server a second time here, and can get a bad answer then.
  return import(urls[0]).catch(err => {
    if (!(err instanceof SyntaxError) && /import|fetch|load failed/i.test(err.message)) err.stale = true;
    throw err;
  });
}

/** As bring(), for what joins a stage that is already up (the wrist, a watch in the compare view). A page left open while the
 *  site was updated gets the next deploy's files for it, which nearly always fit, so here they will do. */
export const join = (...paths) => bring(...paths).catch(err => {
  if (!err.other) throw err;
  console.warn(err.message);
  const u = new URL(paths[0], here); u.search = here.search;
  return import(u.href);
});

/** As bring(), and after a bad answer again under another spelling, a few times. version: the deploy to take the files from, if
 *  not this one's. Each spelling's kit is a kit of its own, so this is for what starts something new, not for adding to it.
 *  counted: called as bring()'s function is, by a copy of this file that knows of it. */
export async function fresh(paths, version = mine, counted = null) {
  for (let n = version === mine ? 0 : 1; ; n++) {
    try {
      const q = version ? `?v=${encodeURIComponent(version)}${n ? `&r=${n}` : ''}` : (n ? `?r=${n}` : '');
      const kit = n ? await import(`${SITE}${'/'.repeat(n)}watch3d/kit/load.js${q}`) : { bring, counts };
      if (n && kit.reload) kit.reload();
      return await kit.bring(...paths, ...(counted && kit.counts ? [counted] : []));
    } catch (err) {
      if (n && !err.code3d && !(err instanceof SyntaxError)) err.stale = true;   // that spelling's load.js did not arrive
      if (!err.stale) throw err;
      // During a rollout, index.html can flip-flop back to the prior version for ~35 s; only treat a differing
      // served() version as W8 once retries are done or on an older tab open across a deploy.
      if (n === TRIES - 1 || (typeof performance !== 'undefined' && performance.now() > 60000)) {
        const now = version ? await served() : '';
        if (now && now !== version) throw Object.assign(err, { code3d: 'W8', detail3d: { ...err.detail3d, now } });
      }
      if (n === TRIES - 1) throw Object.assign(err, { code3d: 'W5', detail3d: { ...err.detail3d, tries: n + 1 } });
      told(err.message);
      await pause(WAITS[n]);
    }
  }
}
