// The parts of a page drawn from data, and the page's address.
//
// The picks, the working models, the brand list or map and the head offices are each on a page of their own (pages.js), and a page draws the
// one it has. Its code and data load only there; the floating bar's search has a small file of its own (nav.js).
//
// The address says what a page is showing once the reader has changed it: /picks/?f=chrono&page=2 is the second page of
// chronographs, /brands/?show=all&sort=az&page=3 the third page of every brand from A to Z, and /map/?tier=... the map with
// the same filters. Anything the address leaves out is as the page opens. Addresses from when the guide was one page
// (#picks?f=chrono) are sent on by go.js.
import { $, PAGE, SITE_BASE, parseSharePath } from './util.js';
import { pathOf } from './pages.js';
import { data } from './data.js';

export const ORDER = ['picks', 'lab', 'index', 'hq'].filter(id => $(id));

// The code for the picks and the brand list, with their data. Loading one doesn't draw it.
export const mod = {};
// Each module's data is fetched first (data.js), so a failed fetch leaves nothing half loaded and is tried again; the
// modules then read it at once.
const NEEDS = {picks: ['picks', 'photos'], brands: ['picks', 'photos', 'brands', 'models']};
const FILES = {picks: () => import('./picks.js'), brands: () => import('./brands.js')};
const fetched = name => Promise.all(NEEDS[name].map(data));
export const load = name => fetched(name).then(FILES[name]).then(m => (mod[name] = m));

const LOAD = {
  picks: () => load('picks').then(m => m.init()),
  lab: () => import('./lab.js').then(m => { mod.lab = m; return m.init(history.state ? history.state.y : null); }),
  hq: () => import('./hq.js').then(m => m.init()),
  // The brand list, the map, or on a brand's own page both. The map page draws only the list's filters. If the map fails on a
  // brand's page the list carries on without it.
  index: () => load('brands').then(m => (PAGE === 'map' ? m.controls() : m.init()))
    .then(() => PAGE === 'brands' ? null : import('./map.js').then(m => m.init()).catch(e => { console.error(e); document.documentElement.classList.add('no-map'); })),
};
const done = {};
// Draw a part of the page. One that fails to load (offline, or mid-deploy) is tried again the next time it is wanted.
export const ensure = id => done[id] || (done[id] = Promise.resolve().then(LOAD[id])
  .catch(e => { console.error(e); delete done[id]; })
  .then(() => { document.dispatchEvent(new CustomEvent('wbm-section', {detail: id})); }));
export const drawn = id => !!done[id];

// The address of a page showing what params say. Empty values are left out.
export function urlOf(page, params){
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) if (v !== '' && v != null) q.set(k, v);
  const s = q.toString();
  return SITE_BASE + pathOf(page) + (s ? '?' + s : '');
}
// Put what the page shows into its address, without a new step in the history (Back still goes to where the reader was
// before). The page links make a step (main.js). On a brand's page a change to the filters makes it the list's address.
export function setAddress(page, params){
  const to = urlOf(page, params);
  if (to === location.pathname + location.search) return;
  try { history.replaceState(history.state, '', to); } catch (e) {}
  window.WBMTitle();
}
// Which page's address the brand list's filters write.
export const listPage = () => PAGE === 'map' || PAGE === 'brand' && parseSharePath().kind === 'map' ? 'map' : 'brands';
