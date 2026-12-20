// The page's one module script. It starts the floating bar, draws each section as it comes near the screen, and follows
// the address: links into the page, Back and Forward, and a reload part-way down.
//
// Where the reader was on each step of the history is kept with that step (history.state.y), because the browser's own
// memory of it is no use here: the sections below the first screen aren't drawn yet when it would scroll. Coming back
// to a step draws what is above that point, shows what its address says, and goes back to the same place.
import { $, quietFocus, SITE_BASE, parseSharePath } from './util.js';
import { ORDER, ensure, drawn, labOn, mod, parse, setHash, step } from './sections.js';
import { start } from './nav.js';

// Decided up front so the section list and the cards know about the models before lab.js loads.
labOn();
const mapLink = document.querySelector('.jump a[href="#map"]'); if (mapLink) mapLink.hidden = false;
start();

// The bell's code (and the index it reads for its dot) waits until the page has loaded, or the reader reaches the bell,
// so none of it is on the way to the first paint. A press that comes first opens the notes once they're there.
const bell = $('newsBtn');
let news = null;
const loadNews = () => news || (news = import('./news.js').then(n => n.start(), e => { news = null; console.error(e); }));
if (document.readyState === 'complete') loadNews(); else addEventListener('load', loadNews, {once: true});
if (bell) {
  for (const ev of ['pointerenter', 'focus']) bell.addEventListener(ev, loadNews, {once: true});
  bell.addEventListener('click', () => { if (!news) loadNews().then(open => open && open()); }, {once: true});
}

// ---- Draw a section when it comes within one and a half screens of view. ensure() draws the ones above it first.
if ('IntersectionObserver' in window) {
  // A section stops being watched once drawn; one that failed to load is tried again when it next comes near.
  const io = new IntersectionObserver(seen => seen.forEach(e => {
    if (e.isIntersecting) ensure(e.target.id).then(() => { if (drawn(e.target.id)) io.unobserve(e.target); });
  }), {rootMargin: '0px 0px 150% 0px'});
  ORDER.forEach(id => { if ($(id)) io.observe($(id)); });
} else ensure(ORDER[ORDER.length - 1]);

// ---- The address.
// The section a part of the page is in: 'lab-tachymeter' is in 'lab', 'map' and 'rows' in 'index'. #brands is another
// name for the brand list's address.
function sectionOf(id){
  if (/^lab(-|$)/.test(id)) return 'lab';
  if (id === 'brands') return 'index';
  if (ORDER.includes(id)) return id;
  const n = $(id);
  return n ? ORDER.find(s => n.closest('#' + s)) || '' : '';
}
// Where an address goes once its section is drawn: the top of the list when it names a page or a filter, else its own part.
const targetOf = (id, sec, params) => params && sec === 'picks' ? $('pfilter') : (params || id === 'brands') && sec === 'index' ? $('rows') : $(id);

// Follow a share pathname (/map/, /brand/<slug>/, or /) or hash address.
async function routePath(opts = {}){
  const sp = parseSharePath();
  if (sp.kind === 'map') {
    await ensure('index');
    document.dispatchEvent(new Event('wbm-map-open'));
    document.dispatchEvent(new CustomEvent('wbm-brand-select', {detail: null}));
    const t = $('map');
    if (opts.y != null) return restore(opts.y);
    if (t) t.scrollIntoView({block: 'start'});
    return true;
  }
  if (sp.kind === 'brand') {
    await ensure('index');
    if (mod.brands && mod.brands.BRAND_INDEX) {
      mod.brands.BRAND_INDEX.revealBySlug(sp.slug, { url: false, quiet: !!opts.quiet });
    }
    if (opts.y != null) return restore(opts.y);
    return true;
  }
  return false;
}
function pushMapPath(replace){
  const target = `${SITE_BASE}map/`;
  if (location.pathname === target && !location.hash) return;
  try {
    if (replace) history.replaceState(history.state, '', target);
    else history.pushState({ wbmMap: true }, '', target);
  } catch (e) {}
}

// Follow an address. y, when given, is where the reader was on this step of the history; without it this is a new step.
async function route(hash, y, fromInit){
  const {id, params} = parse(hash);
  const sec = id ? sectionOf(id) : '';
  if (sec) await ensure(sec);
  const m = sec === 'picks' ? mod.picks : sec === 'index' ? mod.brands : null;
  if (id === 'map' && !params) {
    document.dispatchEvent(new Event('wbm-map-open'));
    pushMapPath(true);
    if (y != null) return restore(y);
    const t = $('map');
    if (t) t.scrollIntoView({block: 'start'});
    return;
  }
  if (m) {
    // On a step taken before, the address is the whole of what the list showed (left out means as the page opens). On a
    // new one, plain #picks or #index keeps what the list shows now, and the address is made to say it, so coming back
    // to this step later shows the same.
    if (params || y != null) m.apply(params || new URLSearchParams());
    if (sec === 'index' && params && params.get('brand')) {
      if (y != null) return restore(y);
      return;
    }
    // The address is then written the way the list writes it (#brands becomes #index, a page past the end the last page).
    setHash(sec, m.params());
  }
  if (y != null) return restore(y);
  // The working models follow their own addresses (#lab-tachymeter) once loaded: lab.js picks the model and scrolls.
  if (sec === 'lab' && id !== 'lab') return;
  const t = targetOf(id, sec, params);
  if (t) t.scrollIntoView({block: 'start'});
  // After a page link the keyboard moves to the first card or row of the page, as after "Show more".
  if (paged) { paged = false; const f = sec === 'picks' ? document.querySelector('#picks .card') : sec === 'index' ? document.querySelector('#rows .row:not(.head)') : null; if (f) quietFocus(f); }
}
let paged = false;
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.pager a')) paged = true; }, true);
// Go back to a point on the page, drawing the sections above it first.
async function restore(y){
  for (const s of ORDER) { const n = $(s); if (n && !n.hidden && n.offsetTop > y + innerHeight) break; await ensure(s); }
  scrollTo(0, y);
}

try { history.scrollRestoration = 'manual'; } catch (e) {}
let saveT = 0;
const save = () => { clearTimeout(saveT); try { history.replaceState({...(history.state || {}), y: Math.round(scrollY)}, ''); } catch (e) {} };
addEventListener('scroll', () => { clearTimeout(saveT); saveT = setTimeout(save, 250); }, {passive: true});
addEventListener('pagehide', save);
// Before a link to somewhere on the page makes a new step, the step being left keeps where the reader was.
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) save(); }, true);
// Following a link to the address already shown makes no new step and no hashchange, so it is followed by hand.
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (a && !e.defaultPrevented && a.getAttribute('href') === location.hash) route(location.hash);
});

// Back and Forward: popstate comes first, with the step's state; hashchange follows when the address differs.
// step.back is the address of a step being gone back (or forward) to; lab.js reads it too, so it picks the model the
// address names without scrolling away from where the reader was. It is cleared after every hashchange listener has run.
addEventListener('popstate', e => {
  const y = e.state && e.state.y;
  const sp = parseSharePath();
  if (sp.kind === 'map' || sp.kind === 'brand') { routePath({ y, quiet: true }); return; }
  if (sp.kind === 'watch') return;
  if (y == null) return;      // a link just followed: the hashchange after it does the work
  step.back = location.hash;
  route(location.hash, y);
});
addEventListener('hashchange', () => {
  const was = step.back === location.hash;
  setTimeout(() => { step.back = null; });
  if (!was) route(location.hash);
});

// Opening the page: a share pathname (/map/, /brand/<slug>/) goes straight there; a reload goes back to where the
// reader was; a hash address goes where it says.
{
  const y = history.state && history.state.y;
  const sp = parseSharePath();
  if (sp.kind === 'map' || sp.kind === 'brand') routePath({ y });
  else if (y) route(location.hash, y, true);
  else if (location.hash) route(location.hash, undefined, true);
}

// ---- The service worker (sw.js): the guide offline after one visit, and each page kept on its own deploy's files.
// Registered once the page has loaded, so it doesn't compete with it. The page then tells the worker its version, which
// the worker can't know for a page it didn't load (the first visit). The guide works the same without it.
if ('serviceWorker' in navigator) addEventListener('load', () => {
  const version = (document.querySelector('meta[name="version"]') || {}).content || '';
  navigator.serviceWorker.register(SITE_BASE + 'sw.js', {scope: SITE_BASE, updateViaCache: 'none'}).catch(() => {});
  // With what the page loaded without the worker (on the first visit it wasn't there yet), so the worker can keep it for
  // offline: what has loaded so far, then whatever was already on its way and finishes later.
  const mine = e => !e.workerStart && e.name.startsWith(location.origin);
  navigator.serviceWorker.ready.then(r => {
    if (!r.active) return;
    r.active.postMessage({version, seen: performance.getEntriesByType('resource').filter(mine).map(e => e.name)});
    if (!('PerformanceObserver' in window)) return;
    let later = [], timer = 0;
    new PerformanceObserver(list => {
      later.push(...list.getEntries().filter(mine).map(e => e.name));
      if (later.length && !timer) timer = setTimeout(() => {
        const to = navigator.serviceWorker.controller || r.active;
        if (to) to.postMessage({version, seen: later});
        later = []; timer = 0;
      }, 1000);
    }).observe({type: 'resource'});
  }).catch(() => {});
});
