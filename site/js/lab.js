// The Common complications page: one working model after another, each in its own file (lab/). A model's code loads when its
// section comes near the window, and its dial is drawn then.
//
// Models are drawn in the page's order: before one is drawn, every one above it has been. So once a reader has reached a
// model, nothing above it changes size any more, and a jump to it, or going Back to it, lands in the right place.
import { LAB } from './data/labs.js';
import { kit } from './lab/kit.js';

const LOAD = {
  date: () => import('./lab/date.js'), bezel: () => import('./lab/bezel.js'), stopwatch: () => import('./lab/stopwatch.js'),
  seconds: () => import('./lab/seconds.js'), gmt: () => import('./lab/gmt.js'), daydate: () => import('./lab/daydate.js'),
  tachymeter: () => import('./lab/tachymeter.js'), reserve: () => import('./lab/reserve.js'), moon: () => import('./lab/moon.js'),
  calendar: () => import('./lab/calendar.js'), sliderule: () => import('./lab/sliderule.js'), telemeter: () => import('./lab/telemeter.js'),
  worldtime: () => import('./lab/worldtime.js'), alarm: () => import('./lab/alarm.js'),
};

let ones = [];

// Draw one model in its section. want is the kind an address asked for before the model was there.
function draw(one, m) {
  const plate = one.el.querySelector('.lab-plate'), part = c => { const d = document.createElement('div'); d.className = c; return d; };
  const stage = part('lab-stage'), side = part('lab-side');
  plate.replaceChildren(stage, side);
  one.model = m.default(kit(stage, side), one.want) || {};
  plate.classList.add('on');
}
// Something above the reader changed size: keep what they are looking at where it is.
function steady(change) {
  const at = ones.find(o => o.el.getBoundingClientRect().bottom > 0), y = at && at.el.getBoundingClientRect().top;
  change();
  const by = at ? at.el.getBoundingClientRect().top - y : 0;
  if (y < 0 && Math.abs(by) >= 1) scrollBy({ top: by, behavior: 'instant' });
}
function failed(one, e) {
  console.error(e);
  const p = document.createElement('p'), b = document.createElement('button');
  p.className = 'lab-failed'; p.textContent = 'This one didn’t load. ';
  b.type = 'button'; b.textContent = 'Try again'; b.addEventListener('click', () => mount(ones.indexOf(one)));
  p.append(b); one.el.querySelector('.lab-plate').replaceChildren(p);
}
// Draw every model down to number i. One that fails says so and leaves the others alone; asking again tries it again.
let turn = Promise.resolve();
function mount(i) {
  const want = ones.slice(0, i + 1);
  for (const o of want) if (!o.model && !o.code) { o.code = LOAD[o.id](); o.code.catch(() => {}); }
  return (turn = turn.then(async () => {
    for (const o of want) {
      if (o.model) continue;
      try { const m = await (o.code || (o.code = LOAD[o.id]())); steady(() => draw(o, m)); }
      catch (e) { o.code = null; steady(() => failed(o, e)); }
    }
  }));
}
export const all = () => mount(ones.length - 1);

// Open a model, in one of its kinds if one is named. quiet leaves the scrolling to the caller.
export async function open(id, kind, { quiet, focus } = {}) {
  const i = ones.findIndex(o => o.id === id), o = ones[i];
  if (!o) return null;
  if (!o.model) o.want = kind;
  await mount(i);
  if (kind && o.model && o.model.mode && o.want !== kind) o.model.mode(kind);
  o.want = null;
  if (!quiet) o.el.scrollIntoView({ block: 'start', behavior: 'instant' });
  if (focus) { const h = o.el.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); }   // so Tab carries on from the model
  return o.el;
}

const asked = () => { const m = /^#lab-([a-z]+)(?:-([a-z0-9]+))?$/.exec(location.hash); return m && LOAD[m[1]] ? m : null; };

// y is where the reader was, when this is a page they are coming back to: main.js scrolls there once this is done.
export async function init(y) {
  ones = LAB.map(([id]) => ({ id, el: document.getElementById('lab-' + id) })).filter(o => o.el);
  // A browser can pair this page with an older style sheet for a few minutes after an update. Without its styles the
  // dials would be solid black shapes, so the models stay away until they arrive.
  if (getComputedStyle(ones[0].el.querySelector('.lab-plate')).display !== 'grid') return;

  // Back and Forward announce themselves first (popstate, with where the reader was), then the address changes. main.js
  // scrolls on those; here the model only goes to the kind the address names.
  let popped = false;
  addEventListener('popstate', e => { popped = !!e.state && e.state.y != null; });
  addEventListener('hashchange', () => { const m = asked(); if (m) open(m[1], m[2], { quiet: popped, focus: !popped }); popped = false; });
  // Following the same link twice doesn't change the address, so it needs opening by hand.
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#lab-"]'), m = asked(); if (a && m && a.getAttribute('href') === location.hash) open(m[1], m[2], { focus: true }); });

  const m = asked();
  if (m) await open(m[1], m[2], { quiet: y != null });
  if (y != null) await all();
  // One window's height ahead of the reader.
  const near = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { near.unobserve(e.target); mount(ones.findIndex(o => o.el === e.target)); } }, { rootMargin: '100% 0px' });
  ones.forEach(o => near.observe(o.el));
  if (!m && y == null) await mount(0);
}
