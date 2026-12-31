// The compare view: up to four 3D watches on one screen, all drawn at the same true scale, side by side or laid over each
// other. It fills the window over the page. This file is what is round the picture: the tiles and their labels, the list to
// add from, the controls, the pointer and the keys, and the address. The picture itself is kit/bench.js.
//
// The address (the page writes it; docs/watch3d-compare-view.md has the whole table):
//   ?compare=<watch>,<watch>...   a watch is its id, or id~choice: the reference or the strap it wears, when not its first
//   &mode=overlay  &turn=free  &view=<name>  &align=middle  &bracelets=off  &night=1
import { loadingDial, painted } from '../../js/loading-dial.js';
import { makeList } from '../../js/watch-list.js';
import { makeBench, VIEWS, ZOOM } from './bench.js';
import { makePicker, modelLine } from './picker.js';
import { SIZES } from '../sizes.js';
import { pickQuality, stepDown } from './quality.js';

const TINTS = ['#ffa62b', '#4fb4ff', '#43dd8f', '#ee7fd0'];
const TINT_NAMES = ['orange', 'blue', 'green', 'pink'];
const VIEW_NAMES = { hero: 'Three-quarter', front: 'Front', side9: 'Side, from 9', side3: 'Side, from 3', from12: 'From 12', from6: 'From 6', back: 'Back' };
const WRIST_VIEW_NAMES = { wearer: 'Wearer', far: 'Room', above: 'Above', side: 'Side', cuff: 'Cuff' };
const STYLES = [['solid', 'Solid'], ['clear', 'See-through'], ['outline', 'Outline']];
const WRIST_OVERLAY_HOW = [['layers', 'Layers'], ['wipe', 'Wipe'], ['flip', 'Flip']];
const WRIST_BAND_MODES = [['one', 'One band'], ['all', 'All bands']];
const STEP = 1.35;

/** The most watches at once: two on a screen the size of a phone. */
export const mostWatches = () => (Math.min(innerWidth, innerHeight) <= 500 ? 2 : 4);

/** Parses optional compact pose list (`up,az,el,zoom[,x,y,z];...`) for returning to a custom angle/zoom. */
function parsePoses(raw, bands) {
  if (!raw) return null;
  const homeZ = bands ? -17 : 4, out = [];
  for (const part of raw.split(';')) {
    const f = part.split(','), up = f[0];
    if (up !== 'y' && up !== 'z') return null;
    const az = Number(f[1]), el = Number(f[2]), zoom = Number(f[3]);
    if (![az, el, zoom].every(Number.isFinite)) return null;
    let at = [0, 0, homeZ];
    if (f.length >= 7) {
      const a = [Number(f[4]), Number(f[5]), Number(f[6])];
      if (!a.every(Number.isFinite)) return null;
      at = a;
    }
    out.push({ up, az, el: Math.max(-89.5, Math.min(89.5, el)), zoom: Math.max(ZOOM.min, Math.min(ZOOM.max, zoom)), at });
  }
  return out.length ? out : null;
}

/** What an address asks for, or null when it names no watch of `ids`. */
export function readCompare(search, ids) {
  const q = new URLSearchParams(search), asked = q.get('compare');
  if (asked === null) return null;
  const items = asked.split(',').map((t) => { const [id, choice] = t.trim().split('~'); return { id, choice: choice || null }; }).filter(x => ids.includes(x.id));
  if (!items.length) return null;
  const bands = q.get('bracelets') !== 'off';
  const wristRaw = Number(q.get('wrist')), wrist = wristRaw === 1 ? true : wristRaw > 1 ? wristRaw : false;
  const from = q.get('from'), wristStop = wrist && Object.hasOwn(WRIST_VIEW_NAMES, from || '') ? from : 'wearer';
  const wristLook = {};
  if (wrist) {
    for (const k of ['scene', 'arm', 'skin', 'hair', 'ring', 'shirt', 'sleeve', 'cloth', 'cuff']) if (q.get(k)) wristLook[k] = q.get(k);
    if (wrist > 1 && !wristLook.arm) wristLook.arm = 'm';
    if (wrist > 1 && !wristLook.shirt) wristLook.shirt = 'tee';
    if (wristLook.shirt) { wristLook.usual = 'usual'; if (!wristLook.cuff) wristLook.cuff = 'back'; }
    if (wrist > 1 && !wristLook.hair) wristLook.hair = 'usual';
  }
  const howRaw = q.get('how'), overlayHow = ['layers', 'wipe', 'flip'].includes(howRaw) ? howRaw : 'layers';
  const splitRaw = Number(q.get('split')), wipeCustom = q.has('split') && Number.isFinite(splitRaw) && splitRaw >= 5 && splitRaw <= 95;
  const wipeAt = wipeCustom ? splitRaw / 100 : 0.5;
  const wristBands = q.get('bands') === 'all' ? 'all' : 'one';
  const wristOutlines = q.get('outlines') === '0' ? false : true;
  return {
    items, mode: q.get('mode') === 'overlay' ? 'overlay' : 'side', linked: q.get('turn') !== 'free',
    view: Object.hasOwn(VIEWS, q.get('view') || '') ? q.get('view') : null,
    align: q.get('align') === 'middle' ? 'middle' : 'back', bands, night: q.get('night') === '1',
    poses: parsePoses(q.get('pose'), bands),
    wrist, wristStop, wristLook, overlayHow, wipeAt, wipeCustom, wristBands, wristOutlines,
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

/** A watch's sizes in words, or '' when they are not known. ref: the version it wears, for a watch whose references differ in size. */
function sizeWords(id, ref) {
  const s = SIZES[id] && { ...SIZES[id], ...SIZES[id].of?.[String(ref).split('-')[0]] };
  if (!s) return '';
  return [s.diameter && `${s.diameter} mm`, s.thickness && `${s.thickness} thick`, s.lugToLug && `${s.lugToLug} lug to lug`].filter(Boolean).join(' · ');
}

/**
 * Opens the view over the page.
 * @param {{ watches: { id: string, name: string, sizes?: { watch: string, name: string }[] }[], families: object[],
 *           nameOf(id): string, prices(): object | null, ask: object, adding?: boolean, classic: boolean,
 *           glare: boolean, time?: string, date?: string, reducedMotion: boolean,
 *           onAddress(first: string, query: string): void, onLeave(): void, share(button, host): void }} page
 *        watches: the ones the list offers, a family (families, as the stage's) once, with its sizes; row(id): one as an entry of
 *                it (js/watch-list.js); count(): how many there are, in words
 *        ask: as readCompare gives it; adding: open the list at once
 *        prices: the words of js/watch-prices.js, or null until they are there (the document then gets a wbm-prices event)
 *        onAddress: something the address holds has changed; onLeave: the reader has left (the view is gone by then)
 * @returns {Promise<{ close(): void, report(): object }>}
 */
export async function openCompare(page) {
  const { ask } = page, most = mostWatches();
  const canvas = el('canvas', 'cmp-canvas'), tiles = el('div', 'cmp-tiles'), stage = el('div', 'cmp-stage', canvas, tiles);
  const live = el('p', 'cmp-live'); live.setAttribute('role', 'status');
  const say = (text) => { live.textContent = text; };
  let bench = null, closed = false, begun = false, openPicker = null, wristMenuOpen = false, wristPanel = null, wristReady = false, suppressAddress = false, wipeCustom = !!ask.wipeCustom, first = ask.items[0]?.id;
  let panelAnim = null;   // smooth ease of the Configure / Wrist settings panel: { raf, el, vertical, end() }
  const portraitOpts = matchMedia('(max-width: 900px) and (orientation: portrait)');
  const compactOverlay = matchMedia('(max-width: 1050px), (max-height: 500px)');
  const PANEL_MS = 240;
  const ui = new Map();   // seat -> its tile, its row in the overlay's panel, and their parts

  // ---- The bars ------------------------------------------------------------------------------------------------------
  const wornSeg = choice('Watch only or on wrist', [['watch', 'Watch only'], ['wrist', 'On wrist']], (v) => toggleWrist(v === 'wrist', { push: true }));
  wornSeg.el.classList.add('cmp-worn');
  wornSeg.el.title = 'Compare the watches by themselves, or worn on the same wrist (W)';
  const modes = choice('How the watches are shown', [['side', 'Side by side'], ['overlay', 'Overlay']], setMode);
  modes.el.classList.add('cmp-modes');
  const link = choice('How they turn', [['on', 'Linked'], ['off', 'Free']], (l) => setLinked(l === 'on'));
  link.el.classList.add('cmp-link');
  link.el.title = 'Linked moves them all together. Free moves each one on its own (L)';
  const add = button('cmp-add', 'Add a watch', () => openList(!list.shown));
  const bandBtn = button('cmp-band', 'Hide bracelets', () => { bench.bands = !bench.bands; sync(); });
  const wristSetBtn = button('cmp-wrist-set', 'Wrist settings', () => openWristSettings(!wristMenuOpen));
  wristSetBtn.title = 'Arm, wrist size, sleeve, cuff, skin tone, hair and wedding band';
  wristSetBtn.setAttribute('aria-expanded', 'false');
  wristSetBtn.hidden = true;
  const nightBtn = button('cmp-lb', 'Night view (N)', () => setNight(!bench.night), icon(MOON, SOLID), 'Night');
  const fullBtn = button('cmp-lb', 'Full screen (F)', toggleFull, icon('M1 4V1h3M8 1h3v3M11 8v3H8M4 11H1V8'), 'Full screen');
  fullBtn.hidden = !document.fullscreenEnabled;
  const shareBox = el('span', 'cmp-share'), shareBtn = button('share-btn', 'Copy link to this comparison', () => page.share(shareBtn, shareBox), el('span', 'share-lbl', 'Copy link'));
  shareBox.append(shareBtn);
  const leaveBtn = button('cmp-lb cmp-x', 'Close the comparison (C or Esc)', leave, '×', 'Close');
  const bar = el('div', 'cmp-bar', el('h2', '', 'Compare'), wornSeg.el, modes.el, link.el, bandBtn, wristSetBtn, add, el('span', 'cmp-gap'), nightBtn, fullBtn, shareBox, leaveBtn);

  const views = choice('View', Object.entries(VIEW_NAMES), (n) => setView(n)); views.el.classList.add('cmp-views');
  const wristViews = choice('Where you look from', Object.entries(WRIST_VIEW_NAMES), (n) => setWristStop(n)); wristViews.el.classList.add('cmp-views'); wristViews.el.hidden = true;
  const turnBtn = button('cmp-lb', 'Turn slowly (space)', () => turn(!bench.touched?.turning), icon(PLAY, SOLID), 'Turn');
  const zoomers = el('div', 'cmp-seg', button('cmp-lb', 'Zoom out (−)', () => zoom(1 / STEP), '−', 'Zoom out'), button('cmp-lb', 'Zoom in (+)', () => zoom(STEP), '+', 'Zoom in'), button('cmp-lb', 'Reset the view (0)', () => resetView(), '↺', 'Reset'), turnBtn);
  const match = button('cmp-match', 'Match the zoom', matchZoom);
  const foot = el('div', 'cmp-foot', views.el, wristViews.el, zoomers, match);

  // The overlay's panel: what holds for all, then a row for each watch.
  const aligns = choice('Line the watches up by', [['back', 'Case backs'], ['middle', 'Case middles']], (a) => { bench.align = a; sync(); });
  const alignBox = el('div', 'cmp-all-watch', el('p', 'cmp-h', 'Line them up by'), aligns.el);
  const howSeg = choice('How to tell overlaid watches apart', WRIST_OVERLAY_HOW, (h) => setOverlayHow(h));
  const wristBandSeg = choice('Bands on the wrist', WRIST_BAND_MODES, (b) => { bench.wristBands = b; sync(); });
  const wristBandRow = el('div', 'cmp-wov-sub', el('p', 'cmp-h', 'Bracelets & straps'), wristBandSeg.el);
  const wipeRange = el('input'); wipeRange.type = 'range'; wipeRange.min = 5; wipeRange.max = 95; wipeRange.value = 50; wipeRange.setAttribute('aria-label', 'Split position');
  const wipePct = el('output', '', '50%');
  wipeRange.addEventListener('input', () => { wipeCustom = true; bench.wipeAt = wipeRange.value / 100; syncWipeUI(); bench.poke(); address(); });
  const wipeOutBtn = button('cmp-wov-toggle', 'Show outlines', () => { bench.wristOutlines = !bench.wristOutlines; sync(); });
  const wipeRow = el('div', 'cmp-wov-sub', el('label', 'cmp-range', 'Split', wipeRange, wipePct), wipeOutBtn);
  const flipBtn = button('cmp-flip-btn', 'Flip to next watch (X)', () => flipNext(), 'Flip watch (X)');
  const flipOutBtn = button('cmp-wov-toggle', 'Show other outlines', () => { bench.wristOutlines = !bench.wristOutlines; sync(); });
  const flipRow = el('div', 'cmp-wov-sub cmp-flip-row', flipBtn, flipOutBtn);
  const wristOvBox = el('div', 'cmp-all-wrist', el('p', 'cmp-h', 'Compare on skin by'), howSeg.el, wristBandRow, wipeRow, flipRow);
  wristOvBox.hidden = true;
  const legend = el('div', 'cmp-legend'), side = el('div', 'cmp-side', el('div', 'cmp-all', alignBox, wristOvBox), legend);

  // On-canvas draggable split curtain for Wrist Overlay Wipe mode.
  const wipeLeftLbl = el('span', 'cmp-wipe-tag cmp-wipe-l'), wipeRightLbl = el('span', 'cmp-wipe-tag cmp-wipe-r');
  const wipeGrip = el('div', 'cmp-wipe-grip', '◀ ▶');
  const wipeHandle = el('div', 'cmp-wipe', el('div', 'cmp-wipe-line'), wipeGrip, wipeLeftLbl, wipeRightLbl);
  wipeHandle.hidden = true;
  stage.append(wipeHandle);
  let wipeDrag = null;
  wipeHandle.addEventListener('pointerdown', (ev) => {
    ev.stopPropagation(); ev.preventDefault();
    wipeDrag = ev.pointerId;
    try { wipeHandle.setPointerCapture(ev.pointerId); } catch {}
    moveWipe(ev.clientX);
  });
  wipeHandle.addEventListener('pointermove', (ev) => { if (wipeDrag === ev.pointerId) moveWipe(ev.clientX); });
  const endWipe = (ev) => { if (wipeDrag === ev.pointerId) { wipeDrag = null; address(); } };
  wipeHandle.addEventListener('pointerup', endWipe);
  wipeHandle.addEventListener('pointercancel', endWipe);
  function moveWipe(clientX) {
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    wipeCustom = true;
    bench.wipeAt = Math.max(0.05, Math.min(0.95, (clientX - r.left) / r.width));
    syncWipeUI(); bench.poke();
  }
  function syncWipeUI() {
    if (!bench) return;
    const on = bench.wrist && bench.mode === 'overlay' && bench.overlayHow === 'wipe' && bench.seats.length >= 2;
    wipeHandle.hidden = !on;
    const pct = Math.round(bench.wipeAt * 100);
    wipeRange.value = pct; wipePct.textContent = `${pct}%`;
    if (!on) return;
    wipeHandle.style.left = `${(bench.wipeAt * 100).toFixed(2)}%`;
    const p = bench.wipePair, sA = bench.seats[Math.min(p[0], bench.seats.length - 1)], sB = bench.seats[Math.min(p[1], bench.seats.length - 1)];
    if (sA) { wipeLeftLbl.textContent = page.nameOf(sA.id); wipeLeftLbl.style.borderColor = sA.tint; }
    if (sB) { wipeRightLbl.textContent = page.nameOf(sB.id); wipeRightLbl.style.borderColor = sB.tint; }
  }

  // The list to add from: the page's own (js/watch-list.js), with a field to search in and each watch's size. A family is one
  // entry, which adds its first size; the others are the first choice in Configure.
  const list = makeList({
    anchor: add, host: () => root, title: 'Add a watch', find: true, count: page.count,
    rows: () => page.watches.map((w) => ({ ...page.row(w.id), value: w.id, more: w.sizes && w.sizes.length > 1 ? `${w.sizes.map((s) => s.name).join(' or ')}, in Configure` : sizeWords(w.id) })),
    onPick: (id) => addWatch(id),
    hold: () => !bench.seats.length,   // with nothing to compare yet there is nothing else to do
    onClose: (why) => { if (why === 'escape' && !bench.seats.length) leave(); },
  });
  const onPrices = () => { list.refresh(); for (const s of ui.keys()) { cost(s); ui.get(s).picker?.priced(); } layout(); };
  document.addEventListener('wbm-prices', onPrices);

  const root = el('div', 'cmp', bar, stage, side, foot, live);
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
    stopPanelAnim();
    watcher.disconnect(); document.removeEventListener('keydown', onKey); document.removeEventListener('wbm-prices', onPrices);
    document.removeEventListener('visibilitychange', run); document.removeEventListener('fullscreenchange', syncFull);
    window.removeEventListener('resize', onWinResize);
    if (document.fullscreenElement === root) document.exitFullscreen().catch(() => {});
    bench?.dispose(); list.dispose();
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
    if (seat.sold) {
      const b = button('cmp-opt', 'Configure', () => openOptions(seat));
      b.setAttribute('aria-expanded', openPicker?.seat === seat ? 'true' : 'false');
      return b;
    }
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
    const onWrist = () => openWrist(seat), wristT = button('cmp-lb cmp-wrist', 'View on wrist', onWrist, 'View on wrist'), wristR = button('cmp-lb cmp-wrist', 'View on wrist', onWrist, 'View on wrist');
    const head = () => ({ title: el('b'), what: el('span', 'cmp-what'), cost: el('span', 'cmp-price'), size: el('span', 'cmp-size'), wear: el('span', 'cmp-wear') });
    const t = head(), r = head();
    const turnOne = button('cmp-lb', 'Turn slowly', () => { touch(seat); turn(!seat.turning); }, icon(PLAY, SOLID), 'Turn');
    const ring = el('div', 'cmp-ring'), bar = el('div', 'cmp-mm', el('span'));
    const tile = el('div', 'cmp-tile', el('div', 'cmp-label', el('div', 'cmp-words', t.title, t.what, t.cost, t.size), el('div', 'cmp-acts', wristT, t.wear, turnOne, dropT)), ring, bar), dial = loadingDial(tile);
    tile.tabIndex = 0; tile.setAttribute('role', 'group');
    const eye = button('cmp-eye', 'Show', () => { seat.shown = !seat.shown; bench.poke(); sync(); }, 'Hide');
    const flipShow = button('cmp-flip-pick', 'Show on wrist', () => { const i = bench.seats.indexOf(seat); if (i >= 0) { bench.flipIndex = i; bench.poke(); sync(); } }, 'Show');
    const wipeL = button('cmp-wipe-side', 'Put on left of split', () => { const i = bench.seats.indexOf(seat); if (i >= 0) { const r = bench.wipePair[1] === i ? bench.wipePair[0] : bench.wipePair[1]; bench.wipePair = [i, r]; bench.poke(); sync(); } }, 'Left');
    const wipeR = button('cmp-wipe-side', 'Put on right of split', () => { const i = bench.seats.indexOf(seat); if (i >= 0) { const l = bench.wipePair[0] === i ? bench.wipePair[1] : bench.wipePair[0]; bench.wipePair = [l, i]; bench.poke(); sync(); } }, 'Right');
    const style = choice('How it’s drawn', STYLES, (s) => { seat.style = s; seat.opacity = s === 'clear' ? 0.5 : 1; bench.poke(); sync(); });
    const range = el('input'); range.type = 'range'; range.min = 5; range.max = 100;
    const pct = el('output');
    range.addEventListener('input', () => { seat.opacity = range.value / 100; pct.textContent = `${range.value}%`; bench.poke(); });
    const rangeRow = el('label', 'cmp-range', 'Opacity', range, pct);
    const dot = el('i', 'cmp-dot');
    const row = el('div', 'cmp-row', el('div', 'cmp-label', dot, el('div', 'cmp-words', r.title, r.what, r.cost, r.size)),
      el('div', 'cmp-ctl', eye, flipShow, wipeL, wipeR, wristR, r.wear, dropR), style.el, rangeRow);
    return { tile, row, t, r, turnOne, wrists: [wristT, wristR], drops: [dropT, dropR], ring, dial, bar, eye, flipShow, wipeL, wipeR, style, range, rangeRow, pct, dot, picker: null };
  }
  /** Names the seat's watch, also when it has become another size of its family. */
  function called(seat) {
    const p = ui.get(seat), name = page.nameOf(seat.id);
    if (!p) return;
    for (const h of [p.t, p.r]) { h.title.textContent = name; h.size.textContent = sizeWords(seat.id); }
    const label = (node, text) => { node.setAttribute('aria-label', text); if (node.title) node.title = text; };
    label(p.tile, `${name}. Drag or use the arrow keys to rotate it.`); label(p.turnOne, `Turn the ${name} slowly`);
    for (const w of p.wrists) label(w, `View on wrist: ${name}`);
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
    for (const h of [p.t, p.r]) { if (window.WBMUsd) window.WBMUsd.decorate(h.cost, text); else h.cost.textContent = text; }
  }
  /** Under the name: the reference or strap the watch wears, or is about to, and its price. */
  function told(seat) {
    const p = ui.get(seat), worn = { ref: seat.ref, strap: seat.strap, ...seat.want };
    const model = seat.sold && seat.sold.model(worn.ref), strap = seat.straps && seat.straps.find(s => s.id === worn.strap);
    for (const h of [p.t, p.r]) h.size.textContent = sizeWords(seat.id, model && model.ref);
    for (const h of [p.t, p.r]) h.what.textContent = model ? modelLine(seat.sold, model, 'size') : strap ? strap.name : '';
    cost(seat);
  }
  /** Another model or strap for a watch: its label follows at once, before the new parts are built. */
  function change(seat, worn) {
    seat.want = worn; told(seat);
    const p = ui.get(seat);
    if (seat.group) p.dial.start('Changing the watch', { small: true });
    return painted().then(() => (closed || !ui.has(seat) ? false : bench.change(seat, worn))).finally(() => { if (seat.want === worn && seat.group) p.dial.stop(); if (seat.want === worn) { seat.want = null; if (ui.has(seat)) told(seat); } });
  }
  /** The watch has been built, or wears something else: its label says what. */
  function dressed(seat) {
    const p = ui.get(seat);
    if (!p) return;
    wears(seat, p);
    p.dial.stop(); p.ring.hidden = true;
    p.tile.classList.add('up');
  }
  function addWatch(id, choiceAsked) {
    if (bench.seats.length >= most) { say(`This screen fits ${most} watches.`); return null; }
    const again = bench.seats.some(s => s.id === id);
    const seat = bench.addSeat({ id, ref: choiceAsked, strap: choiceAsked });
    seat.asked = choiceAsked || null;
    seat.tint = TINTS.find(c => !bench.seats.some(s => s !== seat && s.tint === c));
    seat.style = 'clear'; seat.opacity = 0.5; seat.view = bench.seats[0].view ?? (begun ? 'hero' : ask.view || 'hero');
    const p = makeParts(seat);
    p.dot.style.background = seat.tint; p.dot.title = TINT_NAMES[TINTS.indexOf(seat.tint)];
    ui.set(seat, p); called(seat);
    tiles.append(p.tile); legend.append(p.row);
    p.dial.start('Waiting', { still: true });
    cost(seat);
    openList(false);
    layout(); sync(); refocus(add);
    say(`Loading the ${page.nameOf(id)}`);
    // After the frame that shows the empty tile: a build can hold the page up for a second.
    const ready = new Promise(r => setTimeout(r, 60)).then(() => bench.build(seat));
    ready.then((ok) => {
      if (!ok || closed) return;
      dressed(seat); sync();
      say(`${page.nameOf(id)} added.`);
      if (again && seat.sold && !choiceAsked) openOptions(seat);   // the same watch twice is there to be made another version
    }, (err) => { console.warn(`The ${id} could not be shown.`, err); lost(seat); });
    return seat;
  }
  /** A watch that did not build, or stopped: its tile goes, and the reader is told. */
  function lost(seat) { bench.remove(seat); gone(seat); say(`The ${page.nameOf(seat.id)} couldn’t be shown.`); note(`The ${page.nameOf(seat.id)} couldn’t be shown.`); }
  function gone(seat) {
    const p = ui.get(seat);
    if (!p) return;
    if (openPicker && openPicker.seat === seat) openOptions(null, true);
    if (held === seat) { held = null; down.clear(); }
    p.dial.stop(); p.tile.remove(); p.row.remove(); p.picker?.el.remove();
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
    p.dial.start('Waiting', { still: true }); p.ring.hidden = false; p.tile.classList.remove('up');
    wears(seat, p); sync();
  }
  function clearPanelStyle(panel) {
    if (!panel) return;
    panel.classList.remove('cmp-opts-sliding');
    panel.style.width = panel.style.height = '';
    panel.style.removeProperty('--opts-inner');
    panel.inert = false;
  }
  function stopPanelAnim(finish) {
    if (!panelAnim) return;
    const a = panelAnim;
    panelAnim = null;
    cancelAnimationFrame(a.raf);
    clearPanelStyle(a.el);
    canvas.style.width = canvas.style.height = '';
    if (finish && a.done) a.done();
  }
  const onWinResize = () => { if (panelAnim) stopPanelAnim(true); };
  /** Slides the Configure panel open or closed in lock-step with the 3D tiles, keeping the canvas at its larger size
   *  for the ease (no stretch, no WebGL buffer reallocation per frame) and resizing it once cleanly. */
  function slidePanel(panel, opening, startPx = null) {
    const vertical = portraitOpts.matches, dim = vertical ? 'height' : 'width';
    const ease = (t) => 1 - (1 - t) ** 3;
    let fromPx = 0, toPx = 0, fullW = 0, fullH = 0, innerW = 0;
    if (opening) {
      fullW = Math.floor(stage.clientWidth); fullH = Math.floor(stage.clientHeight);
      root.classList.add('configuring');
      panel.hidden = false;
      clearPanelStyle(panel);
      const r = panel.getBoundingClientRect();
      toPx = Math.round(vertical ? r.height : r.width);
      fromPx = startPx == null ? 0 : Math.min(toPx, Math.max(0, startPx));
      innerW = Math.round(r.width);
      if (!toPx || !fullW || !fullH || (bench.mode === 'overlay' && compactOverlay.matches)) {
        layout(); sync(); return;
      }
      canvas.style.width = `${fullW}px`; canvas.style.height = `${fullH}px`;
      panel.classList.add('cmp-opts-sliding');
      if (!vertical) panel.style.setProperty('--opts-inner', `${innerW}px`);
      panel.style[dim] = `${fromPx}px`;
    } else {
      const r = panel.getBoundingClientRect();
      fromPx = startPx == null ? Math.round(vertical ? r.height : r.width) : Math.max(0, startPx);
      innerW = Math.round(r.width);
      const wasHidden = panel.hidden;
      panel.hidden = true; root.classList.remove('configuring');
      fullW = Math.floor(stage.clientWidth); fullH = Math.floor(stage.clientHeight);
      panel.hidden = wasHidden; root.classList.add('configuring');
      if (!fromPx || !fullW || !fullH || (bench.mode === 'overlay' && compactOverlay.matches)) {
        panel.hidden = true; root.classList.remove('configuring'); clearPanelStyle(panel);
        layout(); sync(); return;
      }
      bench.resize(fullW, fullH);
      canvas.style.width = `${fullW}px`; canvas.style.height = `${fullH}px`;
      panel.inert = true;
      panel.classList.add('cmp-opts-sliding');
      if (!vertical) panel.style.setProperty('--opts-inner', `${innerW}px`);
      panel.style[dim] = `${fromPx}px`;
    }
    const done = () => {
      if (!opening) { panel.hidden = true; root.classList.remove('configuring'); }
      clearPanelStyle(panel);
      canvas.style.width = canvas.style.height = '';
      layout(); sync();
    };
    const t0 = performance.now();
    const step = (now) => {
      if (closed || !panelAnim) return;
      const k = Math.min(1, Math.max(0, (now - t0) / PANEL_MS)), v = fromPx + (toPx - fromPx) * ease(k);
      panel.style[dim] = `${Math.round(v)}px`;
      const w = Math.floor(stage.clientWidth), h = Math.floor(stage.clientHeight);
      layoutTiles(w, h);
      bench.drawNow();
      if (k < 1) panelAnim.raf = requestAnimationFrame(step);
      else { panelAnim = null; done(); }
    };
    panelAnim = { raf: 0, el: panel, vertical, done };
    // Position first frame immediately so there is no flash at full size before the first rAF paints.
    layoutTiles(Math.floor(stage.clientWidth), Math.floor(stage.clientHeight));
    bench.drawNow();
    panelAnim.raf = requestAnimationFrame(step);
  }
  function openWristSettings(open, immediate = false) {
    if (!bench || !bench.wrist) open = false;
    if (open === wristMenuOpen) return;
    if (open) {
      openList(false);
      openOptions(null, true);
      if (!wristPanel && bench.wristChoices) {
        const closeX = button('wo-x', 'Close Wrist settings', () => { openWristSettings(false); refocus(wristSetBtn); }, '×');
        const body = el('div', 'wo-body', bench.wristChoices);
        wristPanel = el('div', 'cmp-wrist-opts', el('div', 'wo-head', el('p', '', 'Wrist settings'), closeX), body);
        wristPanel.hidden = true;
        foot.before(wristPanel);
      }
      if (!wristPanel) return;
      wristMenuOpen = true;
      root.classList.add('wrist-configuring');
      wristPanel.hidden = false;
      layout(); sync();
      wristPanel.querySelector('button')?.focus({ preventScroll: true });
      return;
    }
    wristMenuOpen = false;
    root.classList.remove('wrist-configuring');
    if (wristPanel) wristPanel.hidden = true;
    layout(); sync();
  }
  function openOptions(seat, immediate = false) {
    if (seat && openPicker && openPicker.seat === seat) {
      const p = openPicker.p;
      openOptions(null, immediate);
      refocus((bench.mode === 'side' ? p.t : p.r).wear.firstElementChild);
      return;
    }
    const prev = openPicker;
    const p = seat && ui.get(seat);
    const animate = !immediate && !page.reducedMotion && !document.hidden && !!bench && bench.seats.length > 0;
    if (!p) {
      if (!prev) { stopPanelAnim(true); return; }
      openPicker = null;
      sync();
      const panel = prev.p.picker.el;
      const midPx = panelAnim ? Math.round(portraitOpts.matches ? panel.getBoundingClientRect().height : panel.getBoundingClientRect().width) : null;
      if (panelAnim) stopPanelAnim(false);
      if (animate && !panel.hidden) { slidePanel(panel, false, midPx); return; }
      panel.hidden = true; clearPanelStyle(panel); root.classList.remove('configuring');
      layout(); sync();
      return;
    }
    openList(false);
    openWristSettings(false, true);
    p.picker ||= makePicker({
      onPick: (ref, words) => change(seat, { ref }).then((done) => { if (done) { dressed(seat); sync(); say(words); } return done; }),
      priceOf: (ref) => (page.prices() ? page.prices().short(soldBy(seat, ref), { ref }) : ''),
      worn: () => seat.ref,
      onClose: () => {
        const from = openPicker?.seat, fp = from && ui.get(from);
        openOptions(null);
        if (fp) refocus((bench.mode === 'side' ? fp.t : fp.r).wear.firstElementChild);
      },
    });
    if (p.picker.el.parentElement !== root) foot.before(p.picker.el);
    p.picker.show(seat.sold, seat.ref);
    openPicker = { seat, p };
    if (prev) {
      // Switching directly from one watch's Configure to another: keep the panel's room steady.
      if (panelAnim) stopPanelAnim(true);
      prev.p.picker.el.hidden = true; clearPanelStyle(prev.p.picker.el);
      p.picker.el.hidden = false; root.classList.add('configuring');
      layout(); sync();
      p.picker.focus();
      return;
    }
    if (panelAnim) stopPanelAnim(true);
    if (animate) {
      slidePanel(p.picker.el, true);
      sync();
      p.picker.focus();
      return;
    }
    root.classList.add('configuring');
    p.picker.el.hidden = false;
    layout(); sync();
    p.picker.focus();
  }
  function openList(open) {
    if (open && bench.seats.length >= most) return;
    if (open) { openOptions(null, true); openWristSettings(false, true); }
    if (open) list.open(); else list.close();
  }
  let noted = 0;
  const noteEl = el('p', 'cmp-note'); noteEl.hidden = true; stage.append(noteEl);
  function note(text) { noteEl.textContent = text; noteEl.hidden = false; clearTimeout(noted); noted = setTimeout(() => { noteEl.hidden = true; }, 6000); }

  // ---- Settings ------------------------------------------------------------------------------------------------------
  function touch(seat) { bench.touch(seat); if (!bench.linked) sync(); }
  function promoteWristOverlayDefaults() {
    // On skin, having the first watch Solid (natural colour) and the rest See-through reads far better than all washes.
    if (bench.seats.length >= 2 && bench.seats.every(s => s.style === 'clear' && Math.abs(s.opacity - 0.5) < 0.01)) {
      bench.seats[0].style = 'solid'; bench.seats[0].opacity = 1;
    }
  }
  async function toggleWrist(on, { push = false, stop, mm, look, keepPoses = false } = {}) {
    if (!bench || closed) return;
    if (on === bench.wrist && !stop && !mm && !look) return;
    if (!on) openWristSettings(false, true);
    if (on && !wristReady) {
      wornSeg.set('wrist');
      say('Putting the watches on the wrist');
      await painted();
    }
    const ok = await bench.setWrist(on, { stop, mm, look, keepPoses });
    if (!ok || closed) return;
    if (on) {
      wristReady = true;
      if (bench.mode === 'overlay') promoteWristOverlayDefaults();
    }
    layout();
    sync({ push });
    say(on ? 'On wrist' : 'Watch only');
  }
  function setMode(m) {
    if (m === bench.mode) return;
    bench.mode = m;
    if (m === 'overlay' && bench.wrist) promoteWristOverlayDefaults();
    openOptions(null, true); openWristSettings(false, true);
    layout(); sync();
    if (!document.activeElement?.offsetWidth || document.activeElement === document.body) refocus();
    say(m === 'overlay' ? 'Overlay' : 'Side by side');
  }
  function setOverlayHow(h) {
    if (h === bench.overlayHow) return;
    bench.overlayHow = h;
    if (h === 'layers') promoteWristOverlayDefaults();
    if (h === 'wipe' && !wipeCustom) bench.wipeAt = bench.dialScreenX();
    bench.poke(); sync();
    say(h === 'wipe' ? 'Wipe split' : h === 'flip' ? 'Quick flip' : 'Layers');
  }
  function flipNext() {
    if (!bench.wrist || !bench.seats.length) return;
    if (bench.mode !== 'overlay') { setMode('overlay'); }
    if (bench.overlayHow !== 'flip') { bench.overlayHow = 'flip'; bench.flipIndex = 0; }
    bench.flipIndex = (bench.flipIndex + 1) % bench.seats.length;
    bench.poke(); sync();
    const s = bench.seats[bench.flipIndex];
    if (s) say(`Showing ${page.nameOf(s.id)}`);
  }
  const moving = () => (bench.linked || bench.mode === 'overlay' ? bench.seats : [bench.touched]).filter(Boolean);
  const viewed = (name) => { for (const s of moving()) s.view = name; };
  const viewNow = () => bench.touched?.view ?? 'hero';
  const wristStopNow = () => bench.touched?.wristPose?.stop || bench.wristStop || 'wearer';
  function setLinked(on) { const v = viewNow(); bench.link(on); if (on && !bench.wrist) viewed(v); sync(); say(on ? 'Linked. They turn together.' : 'Free. Each turns on its own.'); }
  function setNight(on) { bench.setNight(on); sync(); }
  function setView(name) { const s = bench.touched; if (s) { viewed(name); bench.setTurning(s, false); bench.fly(s, name); } sync(); }
  function setWristStop(name) { const s = bench.touched; if (s) { bench.setTurning(s, false); bench.fly(s, name); } if (bench.overlayHow === 'wipe' && !wipeCustom) bench.wipeAt = bench.dialScreenX(); sync(); }
  function resetView() { if (bench.wrist) setWristStop(wristStopNow()); else setView(viewNow() || 'hero'); }
  function turn(on) { if (bench.touched) bench.setTurning(bench.touched, on); if (on && !bench.wrist) viewed(''); sync(); }
  function zoom(f, seat = bench.touched, x, y) { if (seat) bench.zoomBy(seat, f, x, y); }
  function matchZoom() {
    if (bench.wrist) { const z = bench.touched.wristPose.zoom; for (const s of bench.seats) s.wristPose.zoom = z; }
    else { const z = bench.touched.pose.zoom; for (const s of bench.seats) s.pose.zoom = z; }
    bench.poke(); sync();
  }
  function byHand() { if (!bench.wrist && viewNow()) { viewed(''); sync(); } }
  // The page may have been in full screen already, with this over it.
  function toggleFull() { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(() => {}); }
  function syncFull() { press(fullBtn, !!document.fullscreenElement); }

  // ---- Where things go -----------------------------------------------------------------------------------------------
  function layoutTiles(w, h) {
    if (!bench || closed || !w || !h) return;
    root.dataset.mode = bench.mode;
    const n = bench.seats.length;
    if (bench.mode === 'overlay') {
      tiles.style.height = `${h}px`;
      bench.seats.forEach((s, i) => { s.rect = { x: 0, y: 0, w, h }; Object.assign(ui.get(s).tile.style, { left: 0, top: 0, width: `${w}px`, height: `${h}px`, zIndex: i ? 0 : 1 }); });
    } else {
      const upright = h > w, cols = n < 2 ? 1 : n === 2 ? (upright ? 1 : 2) : n === 3 ? (upright ? 1 : 3) : 2, down = Math.ceil(n / cols);
      const tw = Math.floor(w / cols), th = Math.floor(h / down);
      // every label has the room of the tallest one, or the watches would be drawn at two scales
      for (const s of bench.seats) {
        const t = ui.get(s).tile;
        t.style.removeProperty('--top');
        Object.assign(t.style, { width: `${tw}px`, height: `${th}px`, zIndex: '' });
      }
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
  function layout() {
    if (!bench || closed || panelAnim) return;
    const w = Math.floor(stage.clientWidth), h = Math.floor(stage.clientHeight);
    if (!w || !h) return;
    layoutTiles(w, h);
    bench.resize(w, h);
  }
  /** The millimetre bars, and the ring where a watch is still to come: as wide as its case. */
  function measures() {
    for (const s of bench.seats) {
      const p = ui.get(s), k = bench.headScale(s);
      if (!p || !k) continue;
      const mm = [20, 10, 5, 2, 1].find(m => m * k < 130) || 1;
      p.bar.style.width = `${(mm * k).toFixed(1)}px`; p.bar.firstChild.textContent = `${mm} mm`;
      if (!p.ring.hidden) p.tile.style.setProperty('--ring', `${(SIZES[s.id]?.diameter || 40) * k}px`);
      if (!p.ring.hidden) p.ring.style.width = p.ring.style.height = `${(SIZES[s.id]?.diameter || 40) * k}px`;
    }
    const zooms = bench.seats.map(s => (bench.wrist ? s.wristPose.zoom : s.pose.zoom)), apart = zooms.length > 1 && Math.max(...zooms) / Math.min(...zooms) > 1.005;
    match.hidden = !(apart && bench.mode === 'side');
  }
  function sync(opts = {}) {
    if (closed) return;
    const w = bench.wrist, m = bench.mode, over = m === 'overlay', free = !over && !bench.linked, n = bench.seats.length;
    const wHow = bench.overlayHow;
    wornSeg.set(w ? 'wrist' : 'watch');
    modes.set(m); aligns.set(bench.align); views.set(viewNow()); wristViews.set(wristStopNow());
    root.classList.toggle('free', free);
    root.classList.toggle('lit', !w && page.classic && !bench.night);
    root.classList.toggle('on-wrist', w);
    side.hidden = !over; link.el.hidden = over; link.set(bench.linked ? 'on' : 'off');
    bandBtn.hidden = w;
    bandBtn.textContent = bench.bands ? 'Hide bracelets' : 'Show bracelets';
    wristSetBtn.hidden = !w;
    wristSetBtn.setAttribute('aria-expanded', wristMenuOpen ? 'true' : 'false');
    views.el.hidden = w; wristViews.el.hidden = !w;
    alignBox.hidden = w; wristOvBox.hidden = !w;
    howSeg.set(wHow);
    wristBandSeg.set(bench.wristBands);
    wristBandRow.hidden = wHow !== 'layers';
    wipeRow.hidden = wHow !== 'wipe';
    flipRow.hidden = wHow !== 'flip';
    wipeOutBtn.textContent = bench.wristOutlines ? 'Hide outlines' : 'Show outlines';
    press(wipeOutBtn, bench.wristOutlines);
    flipOutBtn.textContent = bench.wristOutlines ? 'Hide outlines' : 'Show outlines';
    press(flipOutBtn, bench.wristOutlines);
    flipBtn.disabled = n < 2;
    press(nightBtn, bench.night);
    add.disabled = n >= most; add.title = n >= most ? `This screen fits ${most} watches` : '';
    const going = !!bench.touched?.turning;
    turnFace(turnBtn, going);
    const cfgSeat = openPicker ? openPicker.seat : null;
    if (bench.flipIndex >= n && n > 0) bench.flipIndex = 0;
    if (n >= 2 && (bench.wipePair[0] >= n || bench.wipePair[1] >= n || bench.wipePair[0] === bench.wipePair[1])) bench.wipePair = [0, 1];
    bench.seats.forEach((s, idx) => {
      const p = ui.get(s);
      if (!p) return;
      const cfg = s === cfgSeat;
      p.tile.classList.toggle('on', free && s === bench.touched);
      p.tile.classList.toggle('configuring', cfg);
      p.row.classList.toggle('configuring', cfg);
      for (const h of [p.t, p.r]) {
        const b = h.wear.querySelector('button.cmp-opt');
        if (b) b.setAttribute('aria-expanded', cfg ? 'true' : 'false');
      }
      p.turnOne.hidden = !free; turnFace(p.turnOne, !!s.turning);
      const showLayerCtl = !w || wHow === 'layers';
      p.eye.hidden = !showLayerCtl;
      p.style.el.hidden = !showLayerCtl;
      p.rangeRow.hidden = !showLayerCtl;
      p.flipShow.hidden = !(w && wHow === 'flip');
      const isFlip = w && wHow === 'flip' && idx === bench.flipIndex;
      p.flipShow.textContent = isFlip ? 'Showing' : 'Show';
      press(p.flipShow, isFlip);
      const showWipePick = w && wHow === 'wipe' && n > 2;
      p.wipeL.hidden = p.wipeR.hidden = !showWipePick;
      press(p.wipeL, bench.wipePair[0] === idx);
      press(p.wipeR, bench.wipePair[1] === idx);
      p.eye.textContent = s.shown ? 'Hide' : 'Show'; p.eye.setAttribute('aria-label', `${s.shown ? 'Hide' : 'Show'} the ${page.nameOf(s.id)}`); p.eye.title = '';
      p.row.classList.toggle('off', showLayerCtl ? !s.shown : (w && wHow === 'flip' && !isFlip));
      p.style.set(s.style); p.range.value = Math.round(s.opacity * 100); p.pct.textContent = `${p.range.value}%`;
    });
    syncWipeUI();
    layoutSoon();
    if (!suppressAddress) address(opts);
  }
  let soon = 0;
  const layoutSoon = () => { cancelAnimationFrame(soon); soon = requestAnimationFrame(layout); };   // a label may have grown
  function itemOf(s) {
    const worn = s.sold ? (s.ref !== s.sold.firstOf(s.id).ref ? s.ref : null) : !s.group ? s.asked : s.straps && s.strap !== s.straps[0].id ? s.strap : null;
    return s.id + (worn ? `~${encodeURIComponent(worn)}` : '');
  }
  function queryString() {
    if (!bench.seats.length) return '';
    const over = bench.mode === 'overlay', q = [`compare=${bench.seats.map(itemOf).join(',')}`];
    if (bench.wrist) {
      const ws = bench.wristState;
      q.push(`wrist=${ws ? ws.mm : 1}`);
      if (ws) {
        if (ws.stop && ws.stop !== 'wearer') q.push(`from=${ws.stop}`);
        if (ws.arm && ws.arm !== 'm') q.push(`arm=${ws.arm}`);
        q.push(`skin=${ws.skin}`, `ring=${ws.ring}`, `scene=${ws.scene}`, `shirt=${ws.shirt}`);
        if (ws.shirt !== 'none') q.push(`cloth=${ws.cloth}`);
        if (ws.cuffed) q.push(`cuff=${ws.cuff}`);
        if (!ws.plainHair) q.push(`hair=${ws.hair}`);
      }
    }
    if (over) q.push('mode=overlay');
    if (bench.wrist && over) {
      if (bench.overlayHow !== 'layers') q.push(`how=${bench.overlayHow}`);
      if (bench.overlayHow === 'wipe' && wipeCustom) q.push(`split=${Math.round(bench.wipeAt * 100)}`);
      if (bench.overlayHow === 'layers' && bench.wristBands === 'all') q.push('bands=all');
      if (bench.overlayHow !== 'layers' && !bench.wristOutlines) q.push('outlines=0');
    }
    if (!bench.linked) q.push('turn=free');
    if (!bench.wrist) {
      const v = viewNow();
      if (v && v !== 'hero' && bench.seats.every(s => s.view === v)) q.push(`view=${v}`);
      if (bench.align === 'middle') q.push('align=middle');
      if (!bench.bands) q.push('bracelets=off');
    }
    if (bench.night) q.push('night=1');
    return q.join('&');
  }
  function address(opts) {
    if (!bench.seats.length) { if (first) page.onAddress(first, '', opts); return; }
    first = bench.seats[0].id;
    page.onAddress(bench.seats[0].id, queryString(), opts);
  }
  function snapshot() {
    if (!bench || !bench.seats.length) return null;
    return {
      mode: bench.mode, wrist: bench.wrist, wristState: bench.wrist ? bench.wristState : null,
      overlayHow: bench.overlayHow, wipeAt: bench.wipeAt, wipePair: [...bench.wipePair], flipIndex: bench.flipIndex,
      wristOutlines: bench.wristOutlines, wristBands: bench.wristBands,
      linked: bench.linked, bands: bench.bands,
      touched: Math.max(0, bench.seats.indexOf(bench.touched)),
      seats: bench.seats.map((s) => ({
        view: s.view,
        pose: { up: s.pose.up, az: s.pose.az, el: s.pose.el, zoom: s.flight ? s.flight.zoom[1] : s.pose.zoom, at: [...(s.flight ? s.flight.at[1] : s.pose.at)] },
        wristPose: s.wristPose ? { ...s.wristPose, at: [...s.wristPose.at] } : null,
        turning: !!s.turning, shown: !!s.shown, style: s.style, opacity: s.opacity, tint: s.tint,
      })),
    };
  }
  function openWrist(seat) {
    if (closed || !page.onWrist) return;
    const index = bench.seats.indexOf(seat);
    if (index < 0) return;
    const snap = snapshot(), query = queryString();
    const cell = {
      index, id: seat.id,
      ref: seat.want?.ref ?? (seat.sold ? seat.ref : (!seat.group ? seat.asked : null)),
      strap: seat.want?.strap ?? (seat.straps ? seat.strap : (!seat.group ? seat.asked : null)),
      night: bench.night, bands: bench.bands,
      wrist: bench.wrist ? bench.wristState : null,
      full: document.fullscreenElement === root || document.fullscreenElement === document.documentElement,
      query, snap,
    };
    close();
    page.onWrist(cell);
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
  tiles.addEventListener('dblclick', (ev) => { if (!ev.target.closest('button,select')) { touch(seatOf(ev.target)); resetView(); } });
  tiles.addEventListener('focusin', (ev) => { const s = seatOf(ev.target); if (s && s !== bench.touched) touch(s); });

  const onKey = (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Escape') {
      if (ev.defaultPrevented) return;
      if (list.shown && bench.seats.length) { openList(false); add.focus(); } else if (openPicker) openOptions(null); else if (wristMenuOpen) { openWristSettings(false); refocus(wristSetBtn); } else leave();
      ev.preventDefault(); return;
    }
    if (ev.target.closest('input,select,.watch-opts,.cmp-wrist-opts,.share-pop')) return;
    const s = bench.touched, k = ev.key.toLowerCase(), onTile = !ev.target.closest('button');
    const arrow = { arrowleft: [-10, 0], arrowright: [10, 0], arrowup: [0, 10], arrowdown: [0, -10] }[k];
    if (k === 'c') leave();
    else if (k === 'w') toggleWrist(!bench.wrist, { push: true });
    else if (k === 'n') setNight(!bench.night);
    else if (k === 'f' && !fullBtn.hidden) toggleFull();
    else if (k === 'o') setMode(bench.mode === 'side' ? 'overlay' : 'side');
    else if (k === 'l' && bench.mode === 'side') setLinked(!bench.linked);
    else if (k === 'x' && bench.wrist && bench.seats.length >= 2) flipNext();
    else if (bench.wrist && bench.mode === 'overlay' && /^[1-4]$/.test(k) && +k <= bench.seats.length) {
      const idx = +k - 1;
      if (bench.overlayHow === 'flip') { bench.flipIndex = idx; bench.poke(); sync(); say(`Showing ${page.nameOf(bench.seats[idx].id)}`); }
      else if (bench.overlayHow === 'wipe') { const l = bench.wipePair[0] === idx ? bench.wipePair[1] : bench.wipePair[0]; bench.wipePair = [l, idx]; bench.poke(); sync(); }
      else { bench.seats.forEach((o, j) => { o.style = j === idx ? 'solid' : 'clear'; o.opacity = j === idx ? 1 : 0.5; }); bench.poke(); sync(); }
    }
    else if (k === '+' || k === '=') zoom(STEP);
    else if (k === '-' || k === '_') zoom(1 / STEP);
    else if (k === '0') resetView();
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
      onBuild: (seat) => { const p = ui.get(seat); if (p) p.dial.start('Loading the watch', { small: bench.mode === 'overlay' && bench.seats.some((x) => x.group) }); return painted(); },   // small over the watches already there
      onStep: (seat, ...step) => { const p = ui.get(seat); if (p) p.dial.at(...step); },
      onError: (seat, err) => { console.error('A watch stopped: its code threw.', err); gone(seat); note(`The ${page.nameOf(seat.id)} stopped.`); },
      onLost: () => { stepDown(pickQuality().id); note('The device shut down the 3D graphics, most likely because it ran out of memory (W4). Close the comparison and open it again.'); },
      onFrame: measures,
      onWristSetting: (what) => {
        if (!bench || closed) return;
        if (what.type === 'size') { if (bench.setWristSize(what.mm)) sync(); }
        else if (what.type === 'stop') { setWristStop(what.stop); }
        else if (what.type === 'look') {
          bench.setWristLook(what.look, what.passing).then((ok) => { if (ok && !closed && !what.passing) sync(); });
        }
      },
    });
  } catch (err) { close(); throw err; }
  if (closed) { bench.dispose(); return { close, report: () => null }; }
  bench.mode = ask.mode; bench.link(ask.linked); bench.align = ask.align; bench.bands = ask.bands;
  bench.overlayHow = ask.overlayHow || 'layers';
  bench.wipeAt = ask.wipeAt ?? 0.5;
  bench.wristBands = ask.wristBands || 'one';
  bench.wristOutlines = ask.wristOutlines !== false;
  watcher.observe(stage);
  document.addEventListener('visibilitychange', run); document.addEventListener('fullscreenchange', syncFull);
  window.addEventListener('resize', onWinResize);
  syncFull(); run();
  if (ask.wrist) suppressAddress = true;
  for (const x of ask.items.slice(0, most)) addWatch(x.id, x.choice);
  if (ask.items.length > most) note(`This screen fits ${most} watches, so you’re seeing the first ${most}.`);
  begun = true;
  const snap = page.snap, poses = ask.poses;
  if (snap && snap.wrist) {
    if (snap.overlayHow) bench.overlayHow = snap.overlayHow;
    if (typeof snap.wipeAt === 'number') bench.wipeAt = snap.wipeAt;
    if (Array.isArray(snap.wipePair)) bench.wipePair = snap.wipePair;
    if (Number.isInteger(snap.flipIndex)) bench.flipIndex = snap.flipIndex;
    if (typeof snap.wristOutlines === 'boolean') bench.wristOutlines = snap.wristOutlines;
    if (snap.wristBands) bench.wristBands = snap.wristBands;
  }
  bench.seats.forEach((x, i) => {
    const st = snap?.seats?.[i];
    if (st) {
      if (typeof st.view === 'string') x.view = st.view;
      if (typeof st.shown === 'boolean') x.shown = st.shown;
      if (st.style && STYLES.some(([k]) => k === st.style)) x.style = st.style;
      if (typeof st.opacity === 'number' && Number.isFinite(st.opacity)) x.opacity = Math.max(0.05, Math.min(1, st.opacity));
      if (st.wristPose) x.wristPose = { ...st.wristPose, at: [...(st.wristPose.at || [0, 0, 0])] };
      if (st.pose) bench.fly(x, st.pose, true); else bench.fly(x, x.view || 'hero', true);
      if (st.turning) bench.setTurning(x, true);
    } else if (poses && (poses[i] || poses[0])) {
      if (!ask.view) x.view = '';
      bench.fly(x, poses[i] || poses[0], true);
    } else {
      bench.fly(x, x.view, true);   // each, as they may be free
    }
  });
  if (snap && Number.isInteger(snap.touched) && bench.seats[snap.touched]) bench.touch(bench.seats[snap.touched]);
  if (ask.wrist) {
    suppressAddress = true;
    await toggleWrist(true, { mm: typeof ask.wrist === 'number' ? ask.wrist : undefined, stop: ask.wristStop, look: ask.wristLook, keepPoses: !!(snap && snap.wrist) });
    if (bench.mode === 'overlay' && bench.overlayHow === 'wipe' && !wipeCustom) bench.wipeAt = bench.dialScreenX();
    suppressAddress = false;
    sync();
  } else if (snap || poses) sync();
  if (page.adding) openList(true); else root.focus({ preventScroll: true });

  /** Updates the open comparison in-place on Back/Forward when the watches match (no watch reloads). */
  function apply(search) {
    if (closed || !bench) return false;
    const next = readCompare(search, page.ids || page.watches.map(w => w.id));
    if (!next) return false;
    const list = next.items.slice(0, most);
    if (list.length !== bench.seats.length) return false;
    for (let i = 0; i < list.length; i++) {
      const s = bench.seats[i], curChoice = s.sold ? (s.ref !== s.sold.firstOf(s.id).ref ? s.ref : null) : !s.group ? s.asked : s.straps && s.strap !== s.straps[0].id ? s.strap : null;
      if (s.id !== list[i].id || (curChoice || null) !== (list[i].choice || null)) return false;
    }
    suppressAddress = true;
    bench.mode = next.mode;
    bench.link(next.linked);
    bench.align = next.align;
    bench.bands = next.bands;
    bench.setNight(next.night, true);
    bench.overlayHow = next.overlayHow;
    bench.wipeAt = next.wipeAt;
    bench.wristBands = next.wristBands;
    bench.wristOutlines = next.wristOutlines;
    const finish = () => {
      if (closed) return;
      if (!next.wrist && next.view) for (const s of bench.seats) { s.view = next.view; bench.fly(s, next.view, true); }
      layout(); sync();
      suppressAddress = false;
    };
    if (!!next.wrist !== bench.wrist || next.wrist) {
      toggleWrist(!!next.wrist, { mm: typeof next.wrist === 'number' ? next.wrist : undefined, stop: next.wristStop, look: next.wristLook }).then(finish);
    } else finish();
    return true;
  }

  return { close, apply, report: () => bench.report(), snapshot, say, el: root };
}
