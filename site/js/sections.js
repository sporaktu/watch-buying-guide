// The sections drawn from data, and the page's address.
//
// The picks, the working models and the brand list (with its map) are each drawn the first time they come near the
// screen (main.js watches for that), or sooner when something needs them: a link into them, a search result, the
// floating bar's filters. Their code and data load only then. A section is never drawn before the ones above it, so
// one arriving doesn't move what the reader is looking at.
//
// The address says what a section is showing once the reader has changed it: #picks?f=chrono&page=2 is the second
// page of chronographs, #index?show=all&sort=az&page=3 the third page of every brand from A to Z. Anything the
// address leaves out is as the page opens. Plain #picks, #lab-<model>, #index and #map work as they always have, and
// any ?dial= or ?full= before the # is kept as it is.
import { $, SITE_BASE, parseSharePath } from './util.js';
import { data } from './data.js';

export const ORDER = ['picks', 'lab', 'index'];

// The working models need their styles to look right: a browser can pair this page with an older style sheet for a
// few minutes after an update, and without its styles the dials would be solid black shapes, so the section stays
// away. Decided once, up front, so the cards can draw their "Try it" links and the bar can list the models before
// lab.js has loaded.
let lab;
export function labOn(){
  if (lab !== undefined) return lab;
  const root = $('lab'), stage = $('labStage');
  lab = false;
  if (!root || !stage) return lab;
  root.hidden = false;
  lab = getComputedStyle(stage).display === 'grid';
  root.hidden = !lab;
  if (lab) {
    const nav = document.querySelector('.jump a[href="#lab"]'); if (nav) nav.hidden = false;
    document.documentElement.classList.add('has-lab');
  }
  return lab;
}

// The code for the picks and the brand list, with their data. Loading one doesn't draw it: the floating bar's search
// loads both to look through them, and draws a section only when the reader goes to something in it.
export const mod = {};
// Set by main.js while Back or Forward returns to a step whose place on the page it restores (see main.js).
export const step = {back: null};
// Each module's data is fetched first (data.js), so a failed fetch leaves nothing half loaded and is tried again; the
// modules then read it at once.
const NEEDS = {picks: ['picks', 'photos'], brands: ['picks', 'photos', 'brands', 'models']};
const FILES = {picks: () => import('./picks.js'), brands: () => import('./brands.js')};
const fetched = name => Promise.all(NEEDS[name].map(data));
export const load = name => fetched(name).then(FILES[name]).then(m => (mod[name] = m));

const LOAD = {
  picks: () => load('picks').then(m => m.init()),
  lab: () => labOn() ? import('./lab.js').then(m => m.init()) : null,
  // The map is part of the brand list's section. If it fails the list carries on without it, as it always has.
  index: () => load('brands').then(m => m.init()).then(() => import('./map.js').then(m => m.init()).catch(e => console.error(e))),
};
const done = {};
// A section that fails to load (offline, or mid-deploy) is tried again the next time it is wanted.
const one = id => done[id] || (done[id] = Promise.resolve().then(LOAD[id])
  .catch(e => { console.error(e); delete done[id]; })
  .then(() => { document.dispatchEvent(new CustomEvent('wbm-section', {detail: id})); }));
// Draw a section, and every section above it first. Resolves once they are on the page.
export function ensure(id){
  let p = Promise.resolve();
  for (const s of ORDER) { p = p.then(() => one(s)); if (s === id) break; }
  return p;
}
export const drawn = id => !!done[id];

// The section an address is about, and what it says: '#index?page=3' is {id: 'index', params: {page: '3'}}.
// params is null when there is nothing after the name.
export function parse(hash){
  const m = /^#([\w-]+)(?:\?(.*))?$/.exec(hash || '');
  if (!m) return {id: '', params: null};
  return {id: m[1], params: m[2] != null ? new URLSearchParams(m[2]) : null};
}
// The address for a section showing what params say. Empty values are left out.
export function hashOf(id, params){
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) if (v !== '' && v != null) q.set(k, v);
  const s = q.toString();
  return '#' + id + (s ? '?' + s : '');
}
// Put what a section shows into the address, without a new step in the history (Back still goes to where the reader
// was before). The page links are ordinary links, so moving to another page does make a step.
export function setHash(id, params){
  const h = hashOf(id, params);
  const sp = parseSharePath();
  // On /brand/<slug>/ or /map/, changing brand list filters leaves the share path back to the index hash URL.
  if (sp.kind === 'brand' || sp.kind === 'map') {
    if (id === 'index' && params && params.brand) return;
    try { history.replaceState(history.state, '', SITE_BASE + (h === '#index' ? '' : h)); } catch (e) {}
    window.WBMTitle();
    return;
  }
  if (h === location.hash) return;
  try { history.replaceState(history.state, '', location.pathname + location.search + h); } catch (e) {}
}
