// The compare view: up to four 3D watches on one screen, all drawn at the same true scale, side by side or laid over each
// other. It fills the window over the page. This file is what is round the picture: the tiles and their labels, the list to
// add from, the controls, the pointer and the keys, and the address. The picture itself is kit/bench.js.
//
// The address (the page writes it; docs/watch3d-compare-view.md has the whole table):
//   ?compare=<watch>,<watch>...   a watch is its id, or id~choice: the reference or the strap it wears, when not its first
//   &mode=overlay  &turn=free  &view=<name>  &align=middle  &bracelets=off  &night=1
import { makeBench, VIEWS, ZOOM } from './bench.js';
import { fullName, makePicker } from './picker.js';
import { SIZES } from '../sizes.js';
import { pickQuality, stepDown } from './quality.js';

const TINTS = ['#ffa62b', '#4fb4ff', '#43dd8f', '#ee7fd0'];
const TINT_NAMES = ['orange', 'blue', 'green', 'pink'];
const VIEW_NAMES = { hero: 'Three-quarter', front: 'Front', side9: 'Side, from 9', side3: 'Side, from 3', from12: 'From 12', from6: 'From 6', back: 'Back' };
const STYLES = [['solid', 'Solid'], ['clear', 'See-through'], ['outline', 'Outline']];
const STEP = 1.35;

/** The most watches at once: two on a screen the size of a phone. */
export const mostWatches = () => (Math.min(innerWidth, innerHeight) <= 500 ? 2 : 4);

/** What an address asks for, or null when it names no watch of `ids`. */
export function readCompare(search, ids) {
  const q = new URLSearchParams(search), asked = q.get('compare');
  if (asked === null) return null;
  const items = asked.split(',').map((t) => { const [id, choice] = t.trim().split('~'); return { id, choice: choice || null }; }).filter(x => ids.includes(x.id));
  if (!items.length) return null;
  return {
    items, mode: q.get('mode') === 'overlay' ? 'overlay' : 'side', linked: q.get('turn') !== 'free',
    view: Object.hasOwn(VIEWS, q.get('view') || '') ? q.get('view') : null,
    align: q.get('align') === 'middle' ? 'middle' : 'back', bands: q.get('bracelets') !== 'off', night: q.get('night') === '1',
  };
}

const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
/** A button. label is what it says; or, with `kids` in its place (a mark, words), its full name for a screen reader. */
function button(cls, label, act, ...kids) {
  const b = el('button', cls, ...(kids.length > 1 ? kids.map(k => (typeof k === 'string' ? el('span', '', k) : k)) : kids.length ? kids : [label]));
  b.type = 'button';
  if (kids.length) { b.setAttribute('aria-label', label); b.title = label; }
  b.addEventListener('click', act);
  return b;
}
const press = (b, on) => b.setAttribute('aria-pressed', on ? 'true' : 'false');
/** A Turn button's mark and word. Only on a change: a press focuses the tile first, and new contents under the pointer would lose the click. */
function turnFace(b, going) {
  if (b.dataset.going === String(going)) return;
  b.dataset.going = going;
  b.replaceChildren(icon(going ? PAUSE : PLAY, SOLID), el('span', '', going ? 'Stop' : 'Turn')); press(b, going);
}
/** A row of buttons of which one is on. */
function choice(label, list, act) {
  const box = el('div', 'cmp-seg'), all = list.map(([id, name]) => button('', name, () => act(id)));
  box.setAttribute('role', 'group'); box.setAttribute('aria-label', label);
  box.append(...all);
  return { el: box, set(id) { all.forEach((b, i) => press(b, list[i][0] === id)); } };
}
const icon = (d, more = '') => {
  const s = el('span');
  s.innerHTML = `<svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" ${more}><path d="${d}"/></svg>`;
  return s.firstChild;
};
const PLAY = 'M3 1l8 5-8 5z', PAUSE = 'M2 1h3v10H2zM7 1h3v10H7z', SOLID = 'fill="currentColor" stroke="none" style="fill:currentColor;stroke:none"';
const MOON = 'M7.6 1.1A5 5 0 1 0 10.9 8.4A4.1 4.1 0 0 1 7.6 1.1z';

/** A watch's sizes in words, or '' when they are not known. */
function sizeWords(id) {
  const s = SIZES[id];
  if (!s) return '';
  return [s.diameter && `${s.diameter} mm`, s.thickness && `${s.thickness} thick`, s.lugToLug && `${s.lugToLug} lug to lug`].filter(Boolean).join(' · ');
}

/**
 * Opens the view over the page.
 * @param {{ watches: { id: string, name: string, sizes?: { watch: string, name: string }[] }[], families: object[],
 *           nameOf(id): string, prices(): object | null, ask: object, adding?: boolean, classic: boolean,
 *           glare: boolean, time?: string, date?: string, reducedMotion: boolean,
 *           onAddress(first: string, query: string): void, onLeave(): void, share(button, host): void }} page
 *        watches: the ones the list offers, a family (families, as the stage's) once, with its sizes; ask: as readCompare gives it; adding: open the list at once
 *        prices: the words of js/watch-prices.js, or null until they are there (the document then gets a wbm-prices event)
 *        onAddress: something the address holds has changed; onLeave: the reader has left (the view is gone by then)
 * @returns {Promise<{ close(): void, report(): object }>}
 */
export async function openCompare(page) {
  const { ask } = page, most = mostWatches();
  const canvas = el('canvas', 'cmp-canvas'), tiles = el('div', 'cmp-tiles'), stage = el('div', 'cmp-stage', canvas, tiles);
  const live = el('p', 'cmp-live'); live.setAttribute('role', 'status');
  const say = (text) => { live.textContent = text; };
  let bench = null, closed = false, begun = false, openPicker = null, first = ask.items[0]?.id;
  const ui = new Map();   // seat -> its tile, its row in the overlay's panel, and their parts

  // ---- The bars ------------------------------------------------------------------------------------------------------
  const modes = choice('How the watches are shown', [['side', 'Side by side'], ['overlay', 'Overlay']], setMode);
  const link = choice('How they turn', [['on', 'Linked'], ['off', 'Free']], (l) => setLinked(l === 'on'));
  link.el.title = 'Linked: turning or zooming one moves them all. Free: each by itself (L)';
  const add = button('cmp-add', 'Add a watch', () => openList(list.hidden));
  const bandBtn = button('cmp-band', 'Hide bracelets', () => { bench.bands = !bench.bands; sync(); });
  const nightBtn = button('cmp-lb', 'Night view (N)', () => setNight(!bench.night), icon(MOON, SOLID), 'Night');
  const fullBtn = button('cmp-lb', 'Full screen (F)', toggleFull, icon('M1 4V1h3M8 1h3v3M11 8v3H8M4 11H1V8'), 'Full screen');
  fullBtn.hidden = !document.fullscreenEnabled;
  const shareBox = el('span', 'cmp-share'), shareBtn = button('share-btn', 'Copy link to this comparison', () => page.share(shareBtn, shareBox), el('span', 'share-lbl', 'Copy link'));
  shareBox.append(shareBtn);
  const leaveBtn = button('cmp-lb cmp-x', 'Close the comparison (C or Esc)', leave, '×', 'Close');
  const bar = el('div', 'cmp-bar', el('h2', '', 'Compare'), modes.el, link.el, bandBtn, add, el('span', 'cmp-gap'), nightBtn, fullBtn, shareBox, leaveBtn);

  const views = choice('View', Object.entries(VIEW_NAMES), (n) => setView(n)); views.el.classList.add('cmp-views');
  const turnBtn = button('cmp-lb', 'Turn slowly (space)', () => turn(!bench.touched?.turning), icon(PLAY, SOLID), 'Turn');
  const zoomers = el('div', 'cmp-seg', button('cmp-lb', 'Zoom out (−)', () => zoom(1 / STEP), '−', 'Zoom out'), button('cmp-lb', 'Zoom in (+)', () => zoom(STEP), '+', 'Zoom in'), button('cmp-lb', 'Reset the view (0)', () => setView(viewNow() || 'hero'), '↺', 'Reset'), turnBtn);
  const match = button('cmp-match', 'Zoomed differently. Match', matchZoom);
  const foot = el('div', 'cmp-foot', views.el, zoomers, match);

  // The overlay's panel: what holds for all, then a row for each watch.
  const aligns = choice('Line the watches up by', [['back', 'Case backs'], ['middle', 'Case middles']], (a) => { bench.align = a; sync(); });
  const legend = el('div', 'cmp-legend'), side = el('div', 'cmp-side', el('div', 'cmp-all', el('p', 'cmp-h', 'Line them up by'), aligns.el), legend);

  // The list to add from.
  const find = el('input'); find.type = 'search'; find.placeholder = 'Find a watch'; find.setAttribute('aria-label', 'Find a watch');
  const found = el('div', 'cmp-found'), list = el('div', 'cmp-list', el('div', 'cmp-list-h', el('p', '', 'Add a watch'), button('cmp-lb', 'Close the list', () => { openList(false); refocus(add); }, 'Close')), find, found);
  list.hidden = true; list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Add a watch');
  // A family is one line with a button for each size; any other watch is one button.
  const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), lines = [], rows = [];
  for (const w of page.watches) {
    const sizes = w.sizes && w.sizes.length > 1 ? w.sizes : null, line = sizes && el('div', 'cmp-fam', el('span', '', w.name));
    for (const s of sizes || [{ watch: w.id, name: w.name }]) {
      const b = button('', `${w.name}, ${s.name}`, () => addWatch(s.watch), el('span', '', s.name));
      const cost = el('small', 'cmp-cost');
      b.append(cost, el('small', '', sizes ? sizeWords(s.watch).replace(/^[\d.]+ mm · /, '') : sizeWords(s.watch))); b.removeAttribute('title');
      if (sizes) line.append(b); else b.removeAttribute('aria-label');
      rows.push({ b, line, id: s.watch, cost, text: plain(sizes ? `${w.name} ${s.name}` : w.name) });
    }
    lines.push(line || rows[rows.length - 1].b);
  }
  found.append(...lines);
  /** What each watch in the list costs, and whether it can be changed. */
  function priceList() {
    const P = page.prices();
    if (P) for (const r of rows) r.cost.textContent = [P.price(r.id), P.choices(r.id) && `Customizable: ${P.choices(r.id)}`].filter(Boolean).join(' · ');
  }
  priceList();
  const onPrices = () => { priceList(); for (const s of ui.keys()) { cost(s); ui.get(s).picker?.priced(); } layout(); };
  document.addEventListener('wbm-prices', onPrices);
  const filter = () => {
    const words = plain(find.value).split(/\s+/);
    for (const r of rows) r.b.hidden = !words.every(x => r.text.includes(x));
    for (const r of rows) if (r.line) r.line.hidden = rows.every(x => x.line !== r.line || x.b.hidden);
  };
  find.addEventListener('input', filter);
  find.addEventListener('keydown', (ev) => { const first = rows.find(r => !r.b.hidden); if (ev.key === 'Enter' && first) first.b.click(); });

  const root = el('div', 'cmp', bar, stage, side, foot, list, live);
  root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Compare watches');
  // Over the whole page, which is out of reach meanwhile.
  const behind = [...document.body.children].filter(e => !e.inert);
  const styles = el('link'); styles.rel = 'stylesheet'; styles.href = new URL('../compare.css', import.meta.url).href;
  const styled = new Promise((done) => { styles.onload = styles.onerror = done; });
  document.head.append(styles);
  await styled;
  for (const e of behind) e.inert = true;
  document.documentElement.classList.add('comparing');
  document.body.append(root);

  function close() {
    if (closed) return;
    closed = true;
    watcher.disconnect(); document.removeEventListener('keydown', onKey); document.removeEventListener('wbm-prices', onPrices);
    document.removeEventListener('visibilitychange', run); document.removeEventListener('fullscreenchange', syncFull);
    if (document.fullscreenElement === root) document.exitFullscreen().catch(() => {});
    bench?.dispose();
    root.remove(); styles.remove();
    for (const e of behind) e.inert = false;
    document.documentElement.classList.remove('comparing');
  }
  function leave() { const s = bench?.seats[0]; const was = s && { id: s.id, ref: s.sold ? s.ref : null, strap: s.straps ? s.strap : null }; close(); page.onLeave(was); }
  /** Where the keys go on when what had them has gone: to `to`, or to the view as a whole. */
  const refocus = (to) => (to && !to.disabled && to.offsetWidth ? to : root).focus({ preventScroll: true });

  // ---- The watches ---------------------------------------------------------------------------------------------------
  /** Buttons for the choices a watch has: the picker for its options, or the list of its straps. */
  function wear(seat) {
    if (seat.sold) return button('cmp-opt', 'Configure', () => openOptions(seat));
    if (!seat.straps) return '';
    const s = el('select', 'cmp-opt'); s.setAttribute('aria-label', `Strap of the ${page.nameOf(seat.id)}`);
    for (const t of seat.straps) { const o = el('option', '', t.name); o.value = t.id; s.append(o); }
    s.value = seat.strap;
    s.addEventListener('change', () => change(seat, { strap: s.value }).then(() => {
      const had = document.activeElement === s, mine = s.parentElement;
      dressed(seat); sync();
      if (had && !closed) refocus(mine?.querySelector('select'));
    }));
    return s;
  }
  function makeParts(seat) {
    const drop = () => removeWatch(seat), dropT = button('cmp-lb', 'Remove', drop, 'Remove'), dropR = button('cmp-lb', 'Remove', drop, 'Remove');
    const head = () => ({ title: el('b'), what: el('span', 'cmp-what'), cost: el('span', 'cmp-price'), size: el('span', 'cmp-size'), wear: el('span', 'cmp-wear') });
    const t = head(), r = head();
    const turnOne = button('cmp-lb', 'Turn slowly', () => { touch(seat); turn(!seat.turning); }, icon(PLAY, SOLID), 'Turn');
    const ring = el('div', 'cmp-ring'), wait = el('p', 'cmp-wait', 'Waiting'), bar = el('div', 'cmp-mm', el('span'));
    const tile = el('div', 'cmp-tile', el('div', 'cmp-label', el('div', 'cmp-words', t.title, t.what, t.cost, t.size), t.wear, turnOne, dropT), ring, wait, bar);
    tile.tabIndex = 0; tile.setAttribute('role', 'group');
    const eye = button('cmp-eye', 'Show', () => { seat.shown = !seat.shown; bench.poke(); sync(); }, 'Hide');
    const style = choice('How it is drawn', STYLES, (s) => { seat.style = s; seat.opacity = s === 'clear' ? 0.5 : 1; bench.poke(); sync(); });
    const range = el('input'); range.type = 'range'; range.min = 5; range.max = 100;
    const pct = el('output');
    range.addEventListener('input', () => { seat.opacity = range.value / 100; pct.textContent = `${range.value}%`; bench.poke(); });
    const dot = el('i', 'cmp-dot');
    const row = el('div', 'cmp-row', el('div', 'cmp-label', dot, el('div', 'cmp-words', r.title, r.what, r.cost, r.size)),
      el('div', 'cmp-ctl', eye, r.wear, dropR), style.el, el('label', 'cmp-range', 'Opacity', range, pct));
    return { tile, row, t, r, turnOne, drops: [dropT, dropR], ring, wait, bar, eye, style, range, pct, dot, picker: null };
  }
  /** Names the seat's watch, also when it has become another size of its family. */
  function called(seat) {
    const p = ui.get(seat), name = page.nameOf(seat.id);
    if (!p) return;
    for (const h of [p.t, p.r]) { h.title.textContent = name; h.size.textContent = sizeWords(seat.id); }
    const label = (node, text) => { node.setAttribute('aria-label', text); if (node.title) node.title = text; };
    label(p.tile, `${name}. Drag or use the arrow keys to turn it.`); label(p.turnOne, `Turn the ${name} slowly`);
    for (const d of p.drops) label(d, `Remove the ${name}`);
    label(p.style.el, `How the ${name} is drawn`); label(p.range, `Opacity of the ${name}`);
  }
  /** The label's lines and its choices, for what the watch wears. */
  function wears(seat, p) {
    called(seat); told(seat);
    for (const h of [p.t, p.r]) h.wear.replaceChildren(wear(seat));
  }
  /** The watch a reference is one of: the seat's own, or another size of its family. */
  const soldBy = (seat, ref) => { const m = seat.sold && seat.sold.model(ref); return (m && m.watch) || seat.id; };
  /** What the watch costs as it is worn, under its name. Before it is built, as it was asked for. */
  function cost(seat) {
    const p = ui.get(seat), P = page.prices(), worn = seat.group ? { ref: seat.sold && seat.ref, strap: seat.straps && seat.strap, ...seat.want } : { ref: seat.asked, ...seat.want };
    const text = P ? P.label(soldBy(seat, worn.ref), worn, most < 3) : '';   // fewer words on a phone
    for (const h of [p.t, p.r]) h.cost.textContent = text;
  }
  /** Under the name: the reference or strap the watch wears, or is about to, and its price. */
  function told(seat) {
    const p = ui.get(seat), worn = { ref: seat.ref, strap: seat.strap, ...seat.want };
    const model = seat.sold && seat.sold.model(worn.ref), strap = seat.straps && seat.straps.find(s => s.id === worn.strap);
    for (const h of [p.t, p.r]) h.what.textContent = model ? `Reference ${model.ref}: ${fullName(seat.sold, model, 'size')}` : strap ? strap.name : '';
    cost(seat);
  }
  /** Another model or strap for a watch: its label follows at once, before the new parts are built. */
  function change(seat, worn) {
    seat.want = worn; told(seat);
    return bench.change(seat, worn).finally(() => { if (seat.want === worn) { seat.want = null; if (ui.has(seat)) told(seat); } });
  }
  /** The watch has been built, or wears something else: its label says what. */
  function dressed(seat) {
    const p = ui.get(seat);
    if (!p) return;
    wears(seat, p);
    p.wait.hidden = p.ring.hidden = true;
    p.tile.classList.add('up');
  }
  function addWatch(id, choiceAsked) {
    if (bench.seats.length >= most) { say(`This screen holds ${most} watches.`); return null; }
    const again = bench.seats.some(s => s.id === id);
    const seat = bench.addSeat({ id, ref: choiceAsked, strap: choiceAsked });
    seat.asked = choiceAsked || null;
    seat.tint = TINTS.find(c => !bench.seats.some(s => s !== seat && s.tint === c));
    seat.style = 'clear'; seat.opacity = 0.5; seat.view = bench.seats[0].view ?? (begun ? 'hero' : ask.view || 'hero');
    const p = makeParts(seat);
    p.dot.style.background = seat.tint; p.dot.title = TINT_NAMES[TINTS.indexOf(seat.tint)];
    ui.set(seat, p); called(seat);
    tiles.append(p.tile); legend.append(p.row);
    cost(seat);
    openList(false);
    layout(); sync(); refocus(add);
    say(`Building the ${page.nameOf(id)}`);
    // After the frame that shows the empty tile: a build can hold the page up for a second.
    const ready = new Promise(r => setTimeout(r, 60)).then(() => { p.wait.textContent = 'Building the watch'; return bench.build(seat); });
    ready.then((ok) => {
      if (!ok || closed) return;
      dressed(seat); sync();
      say(`${page.nameOf(id)} added.`);
      if (again && seat.sold && !choiceAsked) openOptions(seat);   // the same watch twice is there to be made another version
    }, (err) => { console.warn(`The ${id} could not be shown.`, err); lost(seat); });
    return seat;
  }
  /** A watch that did not build, or stopped: its tile goes, and the reader is told. */
  function lost(seat) { bench.remove(seat); gone(seat); say(`The ${page.nameOf(seat.id)} could not be shown.`); note(`The ${page.nameOf(seat.id)} could not be shown.`); }
  function gone(seat) {
    const p = ui.get(seat);
    if (!p) return;
    if (openPicker && openPicker.seat === seat) openOptions(null);
    if (held === seat) { held = null; down.clear(); }
    p.tile.remove(); p.row.remove(); p.picker?.el.remove();
    ui.delete(seat);
    layout(); sync();
  }
  function removeWatch(seat) {
    bench.remove(seat); gone(seat);
    say(`${page.nameOf(seat.id)} removed.`);
    if (!bench.seats.length) openList(true); else refocus(add);
  }
  /** Another size is being built in the seat: its label is already the new size's. */
  function sizing(seat) {
    const p = ui.get(seat);
    if (!p) return;
    p.wait.hidden = p.ring.hidden = false; p.tile.classList.remove('up');
    wears(seat, p); sync();
  }
  function openOptions(seat) {
    if (openPicker) { openPicker.p.picker.el.hidden = true; openPicker = null; }
    const p = seat && ui.get(seat);
    if (!p) return;
    openList(false);
    p.picker ||= makePicker({
      onPick: (ref, words) => change(seat, { ref }).then((done) => { if (done) { dressed(seat); sync(); say(words); } return done; }),
      priceOf: (ref) => (page.prices() ? page.prices().short(soldBy(seat, ref), { ref }) : ''),
      worn: () => seat.ref, onClose: () => { openOptions(null); refocus((bench.mode === 'side' ? p.t : p.r).wear.firstElementChild); },
    });
    root.append(p.picker.el);
    p.picker.show(seat.sold, seat.ref);
    p.picker.el.hidden = false;
    openPicker = { seat, p };
    p.picker.focus();
  }
  function openList(open) {
    if (open && bench.seats.length >= most) return;
    if (open) openOptions(null);
    list.hidden = !open; add.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { find.value = ''; filter(); find.focus({ preventScroll: true }); }
  }
  let noted = 0;
  const noteEl = el('p', 'cmp-note'); noteEl.hidden = true; stage.append(noteEl);
  function note(text) { noteEl.textContent = text; noteEl.hidden = false; clearTimeout(noted); noted = setTimeout(() => { noteEl.hidden = true; }, 6000); }

  // ---- Settings ------------------------------------------------------------------------------------------------------
  function touch(seat) { bench.touch(seat); if (!bench.linked) sync(); }
  function setMode(m) { if (m === bench.mode) return; bench.mode = m; openOptions(null); layout(); sync(); if (!document.activeElement?.offsetWidth || document.activeElement === document.body) refocus(); say(m === 'overlay' ? 'Overlay' : 'Side by side'); }
  const moving = () => (bench.linked || bench.mode === 'overlay' ? bench.seats : [bench.touched]).filter(Boolean);
  const viewed = (name) => { for (const s of moving()) s.view = name; };
  const viewNow = () => bench.touched?.view ?? 'hero';
  function setLinked(on) { const v = viewNow(); bench.link(on); if (on) viewed(v); sync(); say(on ? 'Linked: they turn together.' : 'Free: each turns by itself.'); }
  function setNight(on) { bench.setNight(on); sync(); }
  function setView(name) { const s = bench.touched; if (s) { viewed(name); bench.setTurning(s, false); bench.fly(s, name); } sync(); }
  function turn(on) { if (bench.touched) bench.setTurning(bench.touched, on); if (on) viewed(''); sync(); }
  function zoom(f, seat = bench.touched, x, y) { if (seat) bench.zoomBy(seat, f, x, y); }
  function matchZoom() { const z = bench.touched.pose.zoom; for (const s of bench.seats) s.pose.zoom = z; bench.poke(); sync(); }
  function byHand() { if (viewNow()) { viewed(''); sync(); } }
  function toggleFull() { if (document.fullscreenElement === root) document.exitFullscreen(); else root.requestFullscreen().catch(() => {}); }
  function syncFull() { press(fullBtn, document.fullscreenElement === root); }

  // ---- Where things go -----------------------------------------------------------------------------------------------
  function layout() {
    if (!bench || closed) return;
    root.dataset.mode = bench.mode;
    const w = Math.floor(stage.clientWidth), h = Math.floor(stage.clientHeight), n = bench.seats.length;
    if (!w || !h) return;
    bench.resize(w, h);
    if (bench.mode === 'overlay') {
      tiles.style.height = `${h}px`;
      bench.seats.forEach((s, i) => { s.rect = { x: 0, y: 0, w, h }; Object.assign(ui.get(s).tile.style, { left: 0, top: 0, width: `${w}px`, height: `${h}px`, zIndex: i ? 0 : 1 }); });
    } else {
      const upright = h > w, cols = n < 2 ? 1 : n === 2 ? (upright ? 1 : 2) : n === 3 ? (upright ? 1 : 3) : 2, down = Math.ceil(n / cols);
      const tw = Math.floor(w / cols), th = Math.floor(h / down);
      // every label has the room of the tallest one, or the watches would be drawn at two scales
      for (const s of bench.seats) Object.assign(ui.get(s).tile.style, { width: `${tw}px`, height: `${th}px`, zIndex: '' });
      const top = Math.ceil(Math.max(0, ...bench.seats.map(s => ui.get(s).tile.firstChild.offsetHeight)));
      bench.seats.forEach((s, i) => {
        const x = (i % cols) * tw, y = Math.floor(i / cols) * th;
        Object.assign(ui.get(s).tile.style, { left: `${x}px`, top: `${y}px` });
        ui.get(s).tile.style.setProperty('--top', `${top}px`);
        s.rect = { x, y: y + top, w: tw, h: Math.max(1, th - top) };
      });
    }
    bench.poke();
  }
  /** The millimetre bars, and the ring where a watch is still to come: as wide as its case. */
  function measures() {
    for (const s of bench.seats) {
      const p = ui.get(s), k = bench.headScale(s);
      if (!p || !k) continue;
      const mm = [20, 10, 5, 2, 1].find(m => m * k < 130) || 1;
      p.bar.style.width = `${(mm * k).toFixed(1)}px`; p.bar.firstChild.textContent = `${mm} mm`;
      if (!p.ring.hidden) p.ring.style.width = p.ring.style.height = `${(SIZES[s.id]?.diameter || 40) * k}px`;
    }
    const zooms = bench.seats.map(s => s.pose.zoom), apart = Math.max(...zooms) / Math.min(...zooms) > 1.005;
    match.hidden = !(apart && bench.mode === 'side');
  }
  function sync() {
    if (closed) return;
    const m = bench.mode, over = m === 'overlay', free = !over && !bench.linked, n = bench.seats.length;
    modes.set(m); aligns.set(bench.align); views.set(viewNow());
    root.classList.toggle('free', free); root.classList.toggle('lit', page.classic && !bench.night);
    side.hidden = !over; link.el.hidden = over; link.set(bench.linked ? 'on' : 'off');
    bandBtn.textContent = bench.bands ? 'Hide bracelets' : 'Show bracelets';
    press(nightBtn, bench.night);
    add.disabled = n >= most; add.title = n >= most ? `This screen holds ${most} watches` : '';
    const going = !!bench.touched?.turning;
    turnFace(turnBtn, going);
    for (const s of bench.seats) {
      const p = ui.get(s);
      if (!p) continue;
      p.tile.classList.toggle('on', free && s === bench.touched);
      p.turnOne.hidden = !free; turnFace(p.turnOne, !!s.turning);
      p.eye.textContent = s.shown ? 'Hide' : 'Show'; p.eye.setAttribute('aria-label', `${s.shown ? 'Hide' : 'Show'} the ${page.nameOf(s.id)}`); p.eye.title = ''; p.row.classList.toggle('off', !s.shown);
      p.style.set(s.style); p.range.value = Math.round(s.opacity * 100); p.pct.textContent = `${p.range.value}%`;
    }
    layoutSoon();
    address();
  }
  let soon = 0;
  const layoutSoon = () => { cancelAnimationFrame(soon); soon = requestAnimationFrame(layout); };   // a label may have grown
  function itemOf(s) {
    const worn = s.sold ? (s.ref !== s.sold.firstOf(s.id).ref ? s.ref : null) : !s.group ? s.asked : s.straps && s.strap !== s.straps[0].id ? s.strap : null;
    return s.id + (worn ? `~${encodeURIComponent(worn)}` : '');
  }
  function address() {
    if (!bench.seats.length) { if (first) page.onAddress(first, ''); return; }
    first = bench.seats[0].id;
    const over = bench.mode === 'overlay', q = [`compare=${bench.seats.map(itemOf).join(',')}`];
    if (over) q.push('mode=overlay');
    if (!bench.linked) q.push('turn=free');
    const v = viewNow();
    if (v && v !== 'hero' && bench.seats.every(s => s.view === v)) q.push(`view=${v}`);
    if (bench.align === 'middle') q.push('align=middle');
    if (!bench.bands) q.push('bracelets=off');
    if (bench.night) q.push('night=1');
    page.onAddress(bench.seats[0].id, q.join('&'));
  }

  // ---- The pointer and the keys --------------------------------------------------------------------------------------
  const seatOf = (node) => { const t = node.closest && node.closest('.cmp-tile'); for (const [s, p] of ui) if (p.tile === t) return s; return null; };
  const down = new Map();   // the pointers on a tile now: id -> { x, y }
  let held = null, speed = { az: 0, el: 0, at: 0 };
  const perPx = (s) => 260 / Math.min(s.rect.w, s.rect.h);
  tiles.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('button,select')) return;
    const seat = seatOf(ev.target);
    if (!seat || (held && held !== seat)) return;
    openList(false);
    held = seat; seat.held = true; touch(seat);
    down.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    speed = { az: 0, el: 0, at: ev.timeStamp };
    try { ui.get(seat).tile.setPointerCapture(ev.pointerId); } catch (e) { /* the pointer has gone already */ }
    ui.get(seat).tile.focus({ preventScroll: true });
    ev.preventDefault();
  });
  tiles.addEventListener('pointermove', (ev) => {
    const was = down.get(ev.pointerId);
    if (!was || !held) return;
    const dx = ev.clientX - was.x, dy = ev.clientY - was.y;
    if (!dx && !dy) return;
    if (down.size === 2) {
      // two fingers: the distance between them zooms, and moving both moves the watch
      const other = [...down].find(([id]) => id !== ev.pointerId)[1], r = middle(held);
      const before = Math.hypot(was.x - other.x, was.y - other.y), now = Math.hypot(ev.clientX - other.x, ev.clientY - other.y);
      if (before > 0) bench.zoomBy(held, now / before, (ev.clientX + other.x) / 2 - r.x, (ev.clientY + other.y) / 2 - r.y);
      bench.panBy(held, dx / 2, dy / 2);
    } else if (ev.shiftKey || ev.buttons & 6) bench.panBy(held, dx, dy);
    else {
      const k = perPx(held), dt = Math.max(1, ev.timeStamp - speed.at) / 1000;
      bench.turnBy(held, -dx * k, dy * k);
      speed = { az: 0.6 * speed.az - 0.4 * dx * k / dt, el: 0.6 * speed.el + 0.4 * dy * k / dt, at: ev.timeStamp };
      byHand();
    }
    was.x = ev.clientX; was.y = ev.clientY;
  });
  const up = (ev) => {
    if (!down.delete(ev.pointerId) || down.size || !held) return;
    const seat = held;
    held = null; seat.held = false;
    if (ev.type === 'pointerup' && ev.timeStamp - speed.at < 60 && !page.reducedMotion) bench.turnBy(seat, 0, 0, { az: speed.az, el: speed.el });
  };
  tiles.addEventListener('pointerup', up); tiles.addEventListener('pointercancel', up);
  tiles.addEventListener('contextmenu', (ev) => ev.preventDefault());
  const middle = (s) => { const b = stage.getBoundingClientRect(); return { x: b.left + s.rect.x + s.rect.w / 2, y: b.top + s.rect.y + s.rect.h / 2 }; };
  tiles.addEventListener('wheel', (ev) => {
    const seat = seatOf(ev.target);
    ev.preventDefault();
    if (!seat || !ev.deltaY) return;
    const dy = ev.deltaY * (ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? 400 : 1), rate = ev.ctrlKey && !Number.isInteger(ev.deltaY) ? 0.01 : 0.0015, r = middle(seat);
    if (bench.touched !== seat) touch(seat);
    zoom(Math.exp(-Math.max(-0.7, Math.min(0.7, dy * rate))), seat, ev.clientX - r.x, ev.clientY - r.y);
  }, { passive: false });
  tiles.addEventListener('dblclick', (ev) => { if (!ev.target.closest('button,select')) { touch(seatOf(ev.target)); setView('hero'); } });
  tiles.addEventListener('focusin', (ev) => { const s = seatOf(ev.target); if (s && s !== bench.touched) touch(s); });

  const onKey = (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Escape') {
      if (ev.defaultPrevented) return;
      if (!list.hidden && bench.seats.length) { openList(false); add.focus(); } else if (openPicker) openOptions(null); else leave();
      ev.preventDefault(); return;
    }
    if (ev.target.closest('input,select,.watch-opts,.share-pop')) return;
    const s = bench.touched, k = ev.key.toLowerCase(), onTile = !ev.target.closest('button');
    const arrow = { arrowleft: [-10, 0], arrowright: [10, 0], arrowup: [0, 10], arrowdown: [0, -10] }[k];
    if (k === 'c') leave();
    else if (k === 'n') setNight(!bench.night);
    else if (k === 'f' && !fullBtn.hidden) toggleFull();
    else if (k === 'o') setMode(bench.mode === 'side' ? 'overlay' : 'side');
    else if (k === 'l' && bench.mode === 'side') setLinked(!bench.linked);
    else if (k === '+' || k === '=') zoom(STEP);
    else if (k === '-' || k === '_') zoom(1 / STEP);
    else if (k === '0') setView(viewNow() || 'hero');
    else if (k === ' ' && onTile) turn(!s?.turning);
    else if (arrow && onTile && s) { bench.turnBy(s, ...arrow); byHand(); }
    else return;
    ev.preventDefault();
  };
  document.addEventListener('keydown', onKey);

  // ---- Begin ---------------------------------------------------------------------------------------------------------
  const run = () => { if (!closed && !document.hidden) bench.start(); else bench.stop(); };
  const watcher = new ResizeObserver(() => layout());
  try {
    bench = await makeBench(canvas, {
      classic: page.classic, glare: page.glare, night: ask.night, time: page.time, date: page.date, reducedMotion: page.reducedMotion,
      families: page.families, onSizing: sizing,
      onError: (seat, err) => { console.error('A watch stopped: its code threw.', err); gone(seat); note(`The ${page.nameOf(seat.id)} stopped.`); },
      onLost: () => { stepDown(pickQuality().id); note('The device took the 3D graphics away, most likely for lack of memory (W4). Leave the comparison and open it again.'); },
      onFrame: measures,
    });
  } catch (err) { close(); throw err; }
  if (closed) { bench.dispose(); return { close, report: () => null }; }
  bench.mode = ask.mode; bench.link(ask.linked); bench.align = ask.align; bench.bands = ask.bands;
  watcher.observe(stage);
  document.addEventListener('visibilitychange', run); document.addEventListener('fullscreenchange', syncFull);
  syncFull(); run();
  for (const x of ask.items.slice(0, most)) addWatch(x.id, x.choice);
  if (ask.items.length > most) note(`This screen holds ${most} watches: the first ${most} are shown.`);
  begun = true;
  for (const x of bench.seats) bench.fly(x, x.view, true);   // each, as they may be free
  if (page.adding) openList(true); else root.focus({ preventScroll: true });
  return { close, report: () => bench.report(), say, el: root };
}
