// The service worker. It makes the guide work offline once it has been visited, and it makes sure a reader never gets
// the page from one deploy with the scripts of another.
//
// VERSION is the commit the site was deployed from. The deploy writes it here and into index.html's
// <meta name="version">, and every other page's (tools/stamp.mjs); in the repository they say 'dev'. Each version keeps its own cache,
// 'wbm-shell-<version>': the files data/shell.json lists (the pages, the styles, the fonts, the icons and every script the
// page starts with or loads later), data/index.json, and each data file at the fingerprint that index names
// (data/picks.json?v=…). The worker fetches all of it when it installs, and what the first visit loaded before the
// worker was there (the 3D watch, its still, the photos seen) is added when the page reports in, so after one visit the
// guide works offline.
//
// - The page itself always comes from the server, checked against the browser's cache, so it is never out of date
//   while there is a connection. Offline, this version's copy is used.
// - Each open page is remembered with the version it was loaded at, and its scripts and data come from that version's
//   cache. A page open across a deploy keeps loading its own version's sections and data; a page newer than this worker
//   (the server had the next deploy before the browser had its worker) gets everything from the server.
// - Photos come from the cache at once and are refreshed from the server behind it (stale-while-revalidate).
// - With VERSION 'dev' (a local preview) everything comes from the server first, so an edit shows on the next load.
const VERSION = 'dev';
// The guide shares its origin (sporaktu.github.io) with the owner's other Pages sites, and so the browser's store of
// caches: every name here starts with NS, and the worker only ever deletes names that do.
const NS = 'wbm-', shellOf = v => NS + 'shell-' + v;
const SHELL = shellOf(VERSION), PHOTOS = NS + 'photos', META = NS + 'meta';
const ROOT = new URL('./', self.location).href, PAGES = ROOT + 'sw-pages';
const at = path => new URL(path, ROOT).href;
const MAX_PHOTOS = 600;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(precache());
});

async function precache(){
  // 'no-cache' asks the server, which answers "not modified" for what the browser already holds from the page.
  const get = async f => { const r = await fetch(at(f), {cache: 'no-cache'}); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  const [list, index] = await Promise.all([get('data/shell.json'), get('data/index.json')]);
  const {shell} = await list.json(), {files} = await index.clone().json();
  const data = Object.entries(files).map(([name, v]) => `data/${name}.json?v=${encodeURIComponent(v)}`);
  const c = await caches.open(SHELL);
  try {
    await c.addAll([...shell, ...data].map(f => new Request(at(f), {cache: 'no-cache'})));
    await c.put(at('data/index.json'), index);
    // Mid-deploy the server can still have the last version's page; then this install fails and the next visit retries.
    // The page is asked for again once everything is in: still this version means nothing came from the next deploy.
    const held = await Promise.all(OWN.map(async p => versionIn(await (await c.match(at(p + 'index.html'))).text())));
    const wrong = [...held, versionIn(await (await get('index.html')).text())].find(v => v !== VERSION);
    if (wrong !== undefined) throw new Error(`a page is version ${wrong}, not ${VERSION}`);
  } catch (err) {
    await caches.delete(SHELL);
    throw err;
  }
}

self.addEventListener('activate', e => e.waitUntil((async () => {
  await self.clients.claim();
  await sweep();
})()));

// The site's own pages, as js/pages.js lists them (tools/data.mjs checks that the two agree). A watch's page is the home page
// opened on that watch, and a brand's page is the brand list with the map over it: offline, each is made from its page here.
const OWN = ['', 'how-to-buy/', 'picks/', 'try-them-out/', 'brands/', 'map/', 'benchmarks/'];
const folder = path => path.replace(/index\.html$/, '').replace(/([^/])$/, '$1/');
const isAppPage = path => OWN.includes(folder(path)) || /^(?:watch|brand)\/[a-z0-9-]+\/$/.test(folder(path));
// The same page two folders down, from the home page (no folder) or from one a folder down.
const asWatch = html => html.replace(/data-root="[^"]*"/, 'data-root="../../"')
  .replace(/(<(?:script|link|img|a)\b[^>]*?\b(?:src|href)=")(?!https?:|\/\/|data:|mailto:|#|\/|\.\.\/)([^"]+)"/g, '$1../../$2"');
const asBrand = html => html.replace(/data-root="[^"]*"/, 'data-root="../../"').replace('data-page="brands"', 'data-page="brand"')
  .replace(/(\b(?:src|href)=")\.\.\//g, '$1../../');

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(ROOT)) return;
  if (req.cache === 'no-store') return;   // asked past every cache: which version the site has now (watch3d/kit/load.js)
  const url = new URL(req.url), path = url.pathname.slice(new URL(ROOT).pathname.length);
  if (req.mode === 'navigate') {
    // Handle the site's pages and every watch's and brand's (watch/<id>/, brand/<slug>/); photos opened in a tab go past.
    if (isAppPage(path)) e.respondWith(page(e, path));
    return;
  }
  e.respondWith(path.startsWith('img/') ? photo(e) : code(e));
});

const versionIn = html => (html.match(/<meta name="version" content="([^"]*)">/) || [])[1] || '';

// ---- Which version each open page was loaded at, kept in a cache so a worker that was stopped and started again (or
// the next version's worker) still knows.
let pages = null;
const known = () => pages || (pages = caches.match(PAGES, {cacheName: META}).then(r => (r ? r.json() : {})).catch(() => ({})));
async function save(p){
  await (await caches.open(META)).put(PAGES, new Response(JSON.stringify(p), {headers: {'content-type': 'application/json'}}));
}
async function remember(id, v, only){
  if (!id || !v) return;
  const p = await known();
  if (only && p[id]) return;
  p[id] = v;
  await save(p);
}

// A page tells the worker its version once the worker has it, with the addresses of what it has loaded. That covers
// the first visit, which loaded before there was a worker to see it, and a page the worker forgot.
self.addEventListener('message', e => {
  const d = e.data;
  if (!d || typeof d.version !== 'string' || !e.source) return;
  // The page has loaded, so the page it replaced in its tab is gone: a good time to drop caches no open page needs.
  const id = e.source.id, seen = [...(Array.isArray(d.seen) ? d.seen : []), ...(early.get(id) || [])];
  early.delete(id);
  e.waitUntil(remember(id, d.version, true).then(() => sweep(id))
    .then(() => d.version === VERSION && keepSeen(seen)).catch(() => {}));
});
// What pages the worker doesn't know the version of yet asked it for: on the first visit, what the page fetches between
// the worker taking it over and its report arriving, which the report's list can miss.
const early = new Map();

// Keeps what a page of this version loaded that isn't cached yet: on the first visit, everything the page fetched before
// the worker took it over (the 3D watch's files, the dial's still, the photos in view). It comes from the browser's own
// cache, where the page just put it.
async function keepSeen(urls){
  const shell = await caches.open(SHELL), photos = await caches.open(PHOTOS);
  let added = 0;
  for (const u of urls) {
    if (typeof u !== 'string' || !u.startsWith(ROOT)) continue;
    const path = u.slice(ROOT.length).split(/[?#]/)[0];
    if (!path || path === 'index.html' || path === 'sw.js' || path.endsWith('/') || path.endsWith('/index.html')) continue;
    const c = path.startsWith('img/') ? photos : shell;
    if (await c.match(u, {ignoreVary: true})) continue;
    try {
      const r = await fetch(u, {cache: 'force-cache'});
      if (r.status === 200 && await ours(r)) { await c.put(u, r); if (c === photos) added++; }
    } catch { /* gone offline: the rest waits for the next visit */ }
  }
  if (added) await trim(photos);
}
async function versionOf(id){
  return id ? (await known())[id] : undefined;
}

// Keeps this version's cache and those of the pages still open, drops the rest, and forgets closed pages.
// current is a page being loaded, which isn't among the open pages yet.
async function sweep(current){
  const open = new Set((await self.clients.matchAll({type: 'window', includeUncontrolled: true})).map(c => c.id));
  if (current) open.add(current);
  const p = await known();
  for (const id of Object.keys(p)) if (!open.has(id)) delete p[id];
  await save(p);
  const keep = new Set([SHELL, ...Object.values(p).map(shellOf)]);
  const names = await caches.keys();
  for (const n of names) if (n.startsWith(shellOf('')) && !keep.has(n)) await caches.delete(n);
}

// ---- The page: from the server, checked against the browser's cache; offline, this version's copy (for a watch's
// or a brand's page, made from the page it is a copy of).
async function page(e, path = ''){
  const id = e.resultingClientId;
  try {
    const r = await fetch(e.request.url, {cache: 'no-cache', credentials: 'same-origin'});
    if (r.redirected) return fetch(e.request);
    if (r.ok) {
      const v = versionIn(await r.clone().text());
      // A newer page than this worker means a deploy: fetch the new worker. Closed pages' caches go now too.
      e.waitUntil(remember(id, v).then(() => sweep(id)).then(() => v !== VERSION && VERSION !== 'dev' && self.registration.update()).catch(() => {}));
      return r;
    }
    return r;
  } catch (err) {
    const to = folder(path), kind = OWN.includes(to) ? '' : to.split('/')[0];
    const hit = await caches.match(at((kind === 'brand' ? 'brands/' : kind ? '' : to) + 'index.html'), {cacheName: SHELL, ignoreVary: true});
    if (!hit) throw err;
    e.waitUntil(remember(id, VERSION));
    if (!kind) return hit;
    const html = (kind === 'brand' ? asBrand : asWatch)(await hit.text());
    return new Response(html, {status: hit.status, statusText: hit.statusText, headers: hit.headers});
  }
}

// An address with ?v= is of one deploy, so what the browser holds for it needs no checking with the server: the 3D watch's
// files are fetched and then imported (watch3d/kit/load.js), and both must get the same.
const fresh = url => /[?&]v=/.test(url) ? 'default' : 'no-cache';
// The deploy ends the 3D watch's scripts with their version. One of another deploy (while a deploy lands the server can still
// have the old file) is not kept: it would stay wrong until the next version.
async function ours(r){
  if (!/\/watch3d\/.*\.js$/.test(decodeURIComponent(new URL(r.url).pathname)) || VERSION === 'dev') return true;
  return (await r.clone().text()).trimEnd().endsWith(`\n//v=${VERSION}`);
}

// ---- The page's code and data: from the cache of the version the page was loaded at.
async function code(e){
  const v = await versionOf(e.clientId);
  if (VERSION !== 'dev' && v && await caches.has(shellOf(v))) {
    const c = await caches.open(shellOf(v));
    // ignoreSearch: the deploy adds ?v=<version> to the scripts' addresses (tools/stamp.mjs), and this cache is that
    // version's anyway.
    const hit = await c.match(e.request, {ignoreVary: true, ignoreSearch: true});
    if (hit) return hit;
    // Not part of the shell (the 3D watch's files, the stills): kept once used, for this version only.
    const r = await fetch(e.request, {cache: fresh(e.request.url)});
    if (r.status === 200 && v === VERSION) { const copy = r.clone(); e.waitUntil(ours(copy).then(ok => ok && c.put(e.request, copy))); }
    return r;
  }
  // A page this worker doesn't know the version of, or a preview: the server, then any cached copy.
  if (!v && e.clientId && VERSION !== 'dev') {
    if (!early.has(e.clientId)) early.set(e.clientId, new Set());
    early.get(e.clientId).add(e.request.url);
  }
  try {
    const r = await fetch(e.request, {cache: fresh(e.request.url)});
    if (r.status === 200 && VERSION === 'dev') e.waitUntil(caches.open(SHELL).then(c => c.put(e.request, r.clone())));
    return r;
  } catch (err) {
    const hit = await caches.match(e.request, {cacheName: SHELL, ignoreVary: true, ignoreSearch: true});
    if (hit) return hit;
    throw err;
  }
}

// ---- Photos: the cached copy at once, refreshed behind it. The oldest are dropped past MAX_PHOTOS.
async function photo(e){
  const c = await caches.open(PHOTOS);
  const hit = await c.match(e.request);
  const fresh = fetch(e.request).then(r => {
    if (r.status === 200) e.waitUntil(c.put(e.request, r.clone()).then(() => hit || trim(c)));
    return r;
  });
  if (!hit) return fresh;
  e.waitUntil(fresh.catch(() => {}));
  return hit;
}
async function trim(c){
  const keys = await c.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_PHOTOS))) await c.delete(k);
}
