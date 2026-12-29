// Every page's one module script (the Benchmarks page has its own). It starts the floating bar, draws the part of the page
// that comes from data, and follows the address: filters and page numbers, Back and Forward, and a reload part-way down.
//
// Where the reader was on each step of the history is kept with that step (history.state.y, and .run for the pages a brand's
// own page shows, which its address doesn't say), because the browser's own
// memory of it is no use here: the lists aren't drawn yet when it would scroll. Coming back to a step shows what its address
// says and goes back to the same place.
import { $, PAGE, quietFocus, parseSharePath } from './util.js';
import { ORDER, ensure, mod, setAddress, listPage } from './sections.js';
import { start } from './nav.js';
import { keepOffline } from './offline.js';
import { startRates } from './usd.js';

const bar = start();
window.__wbmMain = 1;
startRates();

// watch3d.js has run by now and has said whether the 3D watch opens: the stage no longer keeps its room for it (style.css).
if ($('dialStage')) $('dialStage').classList.remove('soon');

// Only the home page has What's new and the 3D watch. The What's new link's code (and the index it reads for its dot) waits until the page has loaded, or the reader reaches the bell,
// so none of it is on the way to the first paint. A press that comes first opens the notes once they're there.
const bell = $('newsBtn'), loaded = f => { if (document.readyState === 'complete') f(); else addEventListener('load', f, {once: true}); };
if (bell) {
  let news = null;
  const loadNews = () => news || (news = import('./news.js').then(n => n.start(), e => { news = null; console.error(e); }));
  loaded(loadNews);
  for (const ev of ['pointerenter', 'focus']) bell.addEventListener(ev, loadNews, {once: true});
  bell.addEventListener('click', () => { if (!news) loadNews().then(open => open && open()); }, {once: true});
}
// What each 3D watch costs, for the watch lists and the line under the viewer (watch-prices.js), once the page has loaded.
if ($('dialStage')) loaded(() => import('./watch-prices.js').then(p => p.start(), e => { console.error(e); }));

// ---- The address.
const PART = ORDER[0];
// Show what the address says. y, when known, is where the reader was on this step of the history. back: this is a step taken
// before, not a new one. paged: the reader followed a page link.
let step = 0;
async function follow({y = null, back = y != null, paged} = {}){
  const mine = ++step;
  if (PART) await ensure(PART);
  window.WBMTitle();   // Back and Forward change the path too
  const q = new URLSearchParams(location.search), at = parseSharePath(), part = location.hash.slice(1);
  // On a step taken before, the address is the whole of what the list showed (left out means as the page opens). On a new
  // one, a bare address keeps the filter the reader last used, and the address is made to say it.
  const said = [...q.keys()].some(k => !['pick', 'model'].includes(k));
  let to = null;
  if (PART === 'picks' && mod.picks) {
    if (said || back) { await mod.picks.apply(q); if (mine !== step) return; }
    const key = q.get('pick');
    setAddress('picks', mod.picks.params());
    if (key && !back) return bar.toPick(key);
    to = said ? $('pfilter') : null;
  }
  if (PART === 'index' && mod.brands) {
    if (said || back) { await mod.brands.apply(q); if (mine !== step) return; }
    if (at.kind === 'brand') {
      const model = q.get('model');
      if (model != null) { try { history.replaceState(history.state, '', location.pathname); } catch (e) {} }
      mod.brands.BRAND_INDEX.revealBySlug(at.slug, {url: false, quiet: back, now: true});
      const kept = back && history.state && history.state.run;
      if (kept) { await mod.brands.run(kept); if (mine !== step) return; }
      if (y != null) scrollTo(0, y); else if (!back && model != null) bar.toModel(at.slug, +model);
      return;
    }
    setAddress(listPage(), mod.brands.params());
    if (at.kind === 'map') {
      document.dispatchEvent(new Event('wbm-map-open'));
      // map/?brand=tudor, as the Headquarters page links to it, opens the map with that brand's dot chosen.
      const one = q.get('brand') && mod.brands.BRAND_INDEX.bySlug(q.get('brand'));
      document.dispatchEvent(new CustomEvent('wbm-brand-select', {detail: one || null}));
      if (one && !back) { $('mapPlot').scrollIntoView({block: 'center'}); return; }
      to = PAGE === 'map' ? null : $('map');
    } else to = said ? $('rows') : null;
  }
  if (PART === 'lab' && back && mod.lab) await mod.lab.all();   // every model drawn, so the page is as long as it was
  if (back) { if (y != null) scrollTo(0, y); return; }
  if (part && PART !== 'lab') to = document.getElementById(part) || to;   // lab.js follows #lab-<model>
  if (to) to.scrollIntoView({block: 'start'});
  // After a page link the keyboard moves to the first card or row of the page, as after "Load more".
  if (paged) { const f = document.querySelector(PART === 'picks' ? '#picks .card' : '#rows .row:not(.head)'); if (f) quietFocus(f); }
}

try { history.scrollRestoration = 'manual'; } catch (e) {}
let saveT = 0;
const save = () => { clearTimeout(saveT); try { history.replaceState({...(history.state || {}), y: Math.round(scrollY), run: mod.brands ? mod.brands.params().page : ''}, ''); } catch (e) {} };
addEventListener('scroll', () => { clearTimeout(saveT); saveT = setTimeout(save, 250); }, {passive: true});
addEventListener('pagehide', save);
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  // Before a link to somewhere on the page makes a new step, the step being left keeps where the reader was.
  if (a.getAttribute('href').startsWith('#')) { save(); return; }
  // A page link is an ordinary link to the list's address, followed here without loading the page again.
  if (!a.closest('.pager')) return;
  e.preventDefault(); save();
  try { history.pushState({}, '', a.href); } catch (err) { location.href = a.href; return; }
  follow({paged: true});
});
// Back and Forward between steps made on this page. The 3D watch follows its own (watch3d.js).
addEventListener('popstate', e => {
  const y = e.state ? e.state.y : null;
  if (!e.state && location.hash) return;      // a link just followed to a part of the page: the browser goes there
  if (PART) follow({y, back: true});
  else if (y != null) scrollTo(0, y);
});

// Opening the page: a reload, or coming back to it, goes back to where the reader was.
follow({y: history.state ? history.state.y : null});

// ---- The service worker, for reading the guide offline.
keepOffline();
