// The home page on a wide window, as one dark room: the 3D picture is the whole window, the watch stands to the right of its name,
// and everything there is to press is on two lines, the site's along the top and the watch's along the foot. room.css has its
// look, and the size from which the page is one (ROOM, below, is the same query). A browser that
// can't say whether scripts run (ROOM) shows none of this.
//
// This file owns the watch's name, its reference and prices, the line along the foot with the menus over it, the watch's own
// line along the top (while it is worn), and where in the window the watch is framed (frame(), which the stage asks for).
// It holds nothing itself: watch3d.js says how things stand (info()), is told what the reader pressed, and calls sync() when
// anything has changed. The stage's buttons are drawn from its own table of controls (handle.controls).
import { makeList } from './watch-list.js';

export const ROOM = '(scripting:enabled)';   // a browser too old to know the last part (Safari before 17) keeps the page of style.css, in both files
const STOPS = [['wearer', 'Wearer'], ['far', 'Room'], ['above', 'Above'], ['side', 'Side'], ['cuff', 'Cuff'], ['hand', 'In hand'], ['handback', 'Case back']];
// The room's three shapes, as in room.css. wide: what opens stands at the edges. low, a phone lying down: the same, smaller.
// upright, a phone or a small tablet: the watch over its name, Configure in the page between the name and the foot line (the
// dock), and what else opens is a sheet from the lower edge.
const UPRIGHT = '(max-width:859.98px) and (min-height:440.02px)', LOW = '(max-height:440.01px)';
const LEAST = 280;   // px: with less than this beside the watch, an open Configure takes the name's place

const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null)); return e; };
const button = (cls, ...kids) => { const b = make('button', cls, ...kids); b.type = 'button'; return b; };
const put = (e, text) => { if (e.textContent !== text) e.textContent = text; };
const svg = (d, size = 16) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true"><path d="${d}"/></svg>`;
const LEFT = 'M15 5l-7 7 7 7', RIGHT = 'M9 5l7 7-7 7', UP = 'M5 15l7-7 7 7', DOWN = 'M5 9l7 7 7-7', BACK = 'M19 12H5M11 6l-6 6 6 6';
const SHUFFLE = 'M3 7h4l10 10h4M18 14l3 3-3 3M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3';

/**
 * @param {{ stage: HTMLElement, view: HTMLSelectElement, info(): object, rows(): object[], current(): string, count(): string, filters?: object, act: object }} o
 *        info(): { handle (null while a watch is being built, and then waiting is true), waiting, flat, worn, brand, name, said, hint, ref, made, price: { kind, price } | null,
 *                market: [{ name, range }], sources(): Node[], fail: { words, buttons: [{ label, act }] } | null, configure: true, false or null (none), soon (Configure will be open once the watch is built),
 *                straps: [{ id, name }], strap, pinned, share, cool: { word, why, seen } | null (js/cool.js; seen: the watch is turned to its movement), steel: { word, detail } | null (js/steel.js) }
 *        act: { pick(id), step(by), flat(), solid(), share(button), view(name), strap(id), configure(open), pin(), random(), cool() }
 * @returns {{ on: boolean, sync(): void, frame(): object | null, near(yes: boolean): void, home(): void, refreshList(): void }}
 */
export function makeRoom({ stage, view, info, rows, current, count, filters, act }) {
  const root = document.documentElement, wide = matchMedia(ROOM), upright = matchMedia(UPRIGHT), lying = matchMedia(LOW), short = matchMedia('(max-width:599.98px) and (min-height:440.02px) and (max-height:760px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const title = document.getElementById('roomTitle'), low = document.getElementById('roomLow'), bar = document.getElementById('roomBar');
  let filled = false;   // the page fills the screen: the site's own line, the sections and the count are away
  let now = {}, close = false, told = false;   // told: the prices' sources are open

  // ---- The name
  const steps = () => {
    const one = (by, d, name) => { const b = button('r-t r-ic'); b.innerHTML = svg(d, 20); b.title = name; b.setAttribute('aria-label', name); b.addEventListener('click', () => act.step(by)); return b; };
    return [one(-1, LEFT, 'Previous watch'), one(1, RIGHT, 'Next watch')];
  };
  /** The watch picker, one box in four parts: Previous, the button that opens the list, Next, Random (its word under its mark where the line is short: data-small). Beside the large name it says what it
   *  does; where the name is small, the name itself stands in it (label()). Its two copies are never in sight together. */
  const picker = () => {
    const word = make('span', 'r-pick-w'), note = make('span', 'r-pick-n'), b = button('r-t r-pick-b', make('span', 'r-pick-t', word, note)), [before, after] = steps();
    b.insertAdjacentHTML('beforeend', svg(DOWN)); b.addEventListener('click', () => openList());
    const any = button('r-t r-any'); any.innerHTML = svg(SHUFFLE, 18); any.append(make('span', '', 'Random')); any.title = 'Random watch (R)'; any.setAttribute('aria-label', 'Random watch'); any.setAttribute('aria-keyshortcuts', 'R');
    any.addEventListener('click', () => act.random());
    const el = make('div', 'r-pick', before, b, after, any); el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Switch watch');
    return { el, b, word, note, small(yes) { el.dataset.small = yes ? 'yes' : 'no'; }, label(big, little, said = `${big}. ${little}`) { put(word, big); put(note, little); b.setAttribute('aria-label', said); } };
  };
  const pick = picker(), barPick = picker(), tally = make('p', 'r-count');   // tally: how many there are, to know, not to press
  const brand = make('span', 'r-brand'), model = make('span', 'r-model'), name = make('h2', 'r-name', brand, ' ', model);
  const stepper = make('div', 'r-step', pick.el, tally);
  const said = make('span'), hint = make('span', 'r-hint'), made = make('p', 'r-made', said, ' ', hint);
  const figures = make('dl', 'r-figures'), sources = make('div', 'r-sources'), more = button('r-t r-link');
  sources.id = 'roomSources'; more.setAttribute('aria-controls', sources.id);
  const trouble = make('div', 'r-trouble');
  // A cool movement: the mark is a button that turns the watch to it, with why beside it. In the watch's own line along the top the why
  // comes only once it is pressed, over the watch.
  const coolMark = () => { const word = make('span'), b = button('r-t r-cool', make('i', 'jewel'), word); b.setAttribute('aria-describedby', 'roomWhy'); b.addEventListener('click', () => act.cool()); return { b, word }; };
  const cool = coolMark(), barCool = coolMark(), why = make('p', 'r-why'), coolRow = make('div', 'r-cools', cool.b, why), barWhy = make('p', 'r-bar-why');
  const steelTag = make('span', 'tag st'), steelWords = make('span', 'r-steel-w'), steelRow = make('p', 'r-steel', steelTag, ' ', steelWords);
  steelRow.hidden = true;
  why.id = 'roomWhy'; barWhy.setAttribute('aria-hidden', 'true'); document.body.append(barWhy);
  title.append(stepper, name, coolRow, made, steelRow, trouble, figures, sources, more);
  more.addEventListener('click', () => { told = !told; sync(); });

  // ---- The watch's own line along the top, while it is worn
  const barRef = make('p', 'r-bar-ref'), barSteel = make('span', 'tag st r-bar-steel'), barCost = make('p', 'r-bar-cost'), pages = button('r-t', 'Pages');
  barSteel.hidden = true;
  pages.dataset.nav = 'secs'; pages.setAttribute('aria-haspopup', 'dialog');
  const exit = button('r-t r-exit'), exitIcon = make('span'), exitWord = make('span', 'r-exit-w', 'Exit full screen');   // in full screen, at the line's right end
  exit.append(exitIcon, exitWord); exit.addEventListener('click', () => press('full'));
  bar.append(pages, barPick.el, barRef, barSteel, barCool.b, barCost, exit);

  // ---- The list of watches, at the left edge from line to line
  const list = makeList({
    // Both pickers are its button: the one in sight gets the focus back, and as the list hides the name on a wide window, once that is back.
    anchor: {
      contains: (n) => pick.b.contains(n) || barPick.b.contains(n), setAttribute: (k, v) => { pick.b.setAttribute(k, v); barPick.b.setAttribute(k, v); },
      focus: (o) => { settle(); (barPick.b.offsetWidth ? barPick : pick).b.focus(o); },
    },
    host: () => document.body, title: 'Choose a watch', rows, current, count, find: true, filters,
    fixed: () => (upright.matches ? 'left:0;right:0;top:auto;bottom:0;width:auto;height:max(60%,400px)' : lying.matches ? 'left:0;top:0;bottom:0;width:var(--r-side);height:auto' : 'left:0;top:var(--r-top);bottom:var(--r-low);width:var(--r-side);height:auto'),
    onPick: (id) => { settle(); act.pick(id); }, random: { mark: svg(SHUFFLE, 18), act: () => { settle(); act.random(); } }, onClose: () => settle(),
  });
  const settle = () => layout();
  function openList() {
    if (list.shown) { list.close(); settle(); return; }
    shut();
    if (upright.matches) { const arm = control('wrist-set'); if (arm && arm.open) arm.act(); }   // one sheet at a time
    list.open(); settle();
  }
  model.addEventListener('click', openList);

  // ---- The line along the foot
  const parts = {}, line = (id, cls = 'r-t') => { const b = parts[id] = button(cls); low.append(b); return b; };
  const backCmp = line('back-compare', 'r-main r-back-cmp'), backCmpIcon = make('span', 'r-main-i');
  backCmpIcon.innerHTML = svg(BACK, 18); backCmp.append(backCmpIcon, make('span', '', 'Back to comparison'));
  backCmp.title = 'Back to comparison'; backCmp.setAttribute('aria-label', 'Back to comparison'); backCmp.hidden = true;
  backCmp.addEventListener('click', () => { shut(); if (act.backCompare) act.backCompare(); });
  const main = line('wrist', 'r-main'), mainIcon = make('span', 'r-main-i'), mainWord = make('span'); main.append(mainIcon, mainWord);
  main.addEventListener('click', () => (now.flat ? act.solid() : press('wrist')));
  const viewB = line('view'), viewNow = make('b'); viewB.append(make('span', 'r-lbl', 'View'), ' ', viewNow); viewB.insertAdjacentHTML('beforeend', svg(UP, 14));
  const stops = make('div', 'r-stops'); stops.setAttribute('role', 'group'); stops.setAttribute('aria-label', 'Where you look from'); low.append(stops);
  for (const [id, words] of STOPS) { const b = button('r-t', words); b.dataset.stop = id; b.addEventListener('click', (ev) => { ev.stopPropagation(); stopAt(id); }); stops.append(b); }
  line('configure').addEventListener('click', () => { shut(); act.configure(!now.configure); });
  // The stage closes Wrist settings at a click outside them: these are not outside.
  line('wrist-set').addEventListener('click', (ev) => { ev.stopPropagation(); press('wrist-set'); });
  const strapB = line('strap'); strapB.append('Strap'); strapB.insertAdjacentHTML('beforeend', svg(UP, 14));
  line('pin').addEventListener('click', () => act.pin());
  parts.configure.textContent = 'Configure';
  low.append(make('span', 'r-gap'));
  const QUIET = ['turn', 'night', 'compare', 'full'];
  // What gives way when the line is short, in this order: a control goes into More, the places to look from become a menu, the gaps close.
  const GO = ['turn', 'compare', 'night', 'full', 'stops', 'gaps', 'wrist', 'strap', 'wrist-set', 'configure'];   // Configure is the last to go
  for (const id of QUIET) line(id).addEventListener('click', (ev) => { if (id === 'night' && now.worn) ev.stopPropagation(); press(id); });      // on the wrist it opens the light, as Wrist settings
  const moreB = line('more'); moreB.append('More'); moreB.insertAdjacentHTML('beforeend', svg(UP, 14));
  const stopNow = () => (now.handle && now.handle.wrist ? now.handle.wrist.stop : '');
  const control = (id) => (now.controls || []).find((c) => c.id === id);
  const stopAt = (id) => now.handle && now.handle.setWrist(true, id);
  const press = (id) => { const c = control(id); if (id !== 'zoom-in' && id !== 'zoom-out') shut(); if (c && now.handle) c.act(); };

  // ---- The menus over it
  const gone = new Set();   // what the line had no room for
  let menu = null;   // { el, by } while one is open
  function shut(back) {
    if (!menu) return;
    const { el, by } = menu; menu = null;
    el.remove(); by.setAttribute('aria-expanded', 'false');
    if (upright.matches) layout();
    if (back) (by.offsetWidth ? by : moreB).focus({ preventScroll: true });
  }
  function open(by, label, entries) {
    if (menu && menu.by === by) { shut(true); return; }
    shut(); if (list.shown) { list.close(); settle(); }
    const x = button('r-x', '\u00d7'); x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => shut(true));
    const el = make('div', 'r-menu', make('div', 'r-head', make('b', '', label), x)); el.setAttribute('role', 'group'); el.setAttribute('aria-label', label);
    for (const { words, on, key, act: go, stay, mark } of entries()) {
      const b = button('r-opt', make('span', mark || '', words), key ? make('kbd', '', key) : null);
      if (on !== undefined) b.setAttribute('aria-pressed', String(on));
      b.addEventListener('click', () => { if (!stay) shut(true); go(b); });
      el.append(b);
    }
    document.body.append(el); by.setAttribute('aria-expanded', 'true'); menu = { el, by };
    const at = (by.offsetWidth ? by : moreB).getBoundingClientRect();
    if (!upright.matches) el.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, at.left - 12)))}px`;
    (el.querySelector('[aria-pressed="true"]') || el.querySelector('.r-opt')).focus({ preventScroll: true });
    if (upright.matches) layout();
    el.addEventListener('keydown', (ev) => {
      const all = [...el.querySelectorAll('.r-opt')], n = all.indexOf(document.activeElement), to = { ArrowDown: n + 1, ArrowUp: n - 1, Home: 0, End: all.length - 1 }[ev.key];
      if (to !== undefined) { ev.preventDefault(); ev.stopPropagation(); all[(to + all.length) % all.length].focus(); }
      if (ev.key === 'Tab') shut(true);
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); shut(true); }   // only the menu, not full screen with it
    });
  }
  for (const b of [viewB, strapB, moreB]) { b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false'); }
  viewB.addEventListener('click', () => open(viewB, now.worn ? 'Where you look from' : 'View of the watch', () => (now.worn ? STOPS.map(([id, words]) => ({ words, on: id === stopNow(), act: () => stopAt(id) }))
    : [...view.options].filter((x) => x.value).map((x) => ({ words: x.textContent, on: x.value === view.value, act: () => act.view(x.value) })))));
  const straps = () => open(strapB, 'Strap of the watch', () => now.straps.map((s) => ({ words: s.name, on: s.id === now.strap, act: () => act.strap(s.id) })));
  strapB.addEventListener('click', straps);
  moreB.addEventListener('click', () => open(moreB, 'More', () => {
    const all = [];
    if (now.cool && !cool.b.offsetWidth && !barCool.b.offsetWidth) all.push({ words: now.cool.word, on: now.cool.seen, act: () => act.cool() });
    if (gone.has('wrist')) { const c = control('wrist'); if (c) all.push({ words: c.label, key: c.hint, act: () => press('wrist') }); }
    if (gone.has('strap')) all.push({ words: 'Strap', act: straps });
    if (gone.has('configure')) all.push({ words: now.configure ? 'Close Configure' : 'Configure', act: () => act.configure(!now.configure) });
    if (now.worn && gone.has('wrist-set')) all.push({ words: 'Wrist settings', act: () => setTimeout(() => press('wrist-set')) });   // after this click has passed the stage
    for (const id of ['zoom-in', 'zoom-out', 'reset', ...QUIET.filter((q) => gone.has(q))]) { const c = control(id); if (c && !(c.id === 'turn' && now.worn)) all.push({ words: c.label, key: c.hint, stay: /^zoom/.test(id), act: () => id === 'night' && now.worn ? setTimeout(() => press(id)) : press(id) }); }
    all.push({ words: now.share, stay: true, mark: 'share-lbl', act: (b) => act.share(b) });
    if (!now.flat) all.push({ words: 'Flat dials', act: () => act.flat() });
    return all;
  }));
  document.addEventListener('click', (ev) => { if (list.shown && ev.target.closest && ev.target.closest('[data-nav]')) { list.close(); settle(); } }, true);   // the search or the pages open in its place
  document.addEventListener('pointerdown', (ev) => { if (menu && !menu.el.contains(ev.target) && !menu.by.contains(ev.target)) shut(); }, true);

  // ---- Keys: the watch's own, wherever on this page the focus is, as nothing else here takes letters
  document.addEventListener('keydown', (ev) => {
    if (!wide.matches || ev.defaultPrevented || document.querySelector('dialog[open],.cmp,.rail.open')) return;
    if (filled && ev.key === 'Escape' && !menu) return;   // the browser's, or the stage's: it leaves full screen
    if (ev.key === 'Escape') { const arm = control('wrist-set'); if (menu) { ev.preventDefault(); shut(true); } else if (now.worn && arm && arm.open && !stage.contains(ev.target)) { ev.preventDefault(); arm.act(); } return; }
    if (ev.key === '/' && list.shown && !ev.target.closest('.wl')) list.close();
    const t = ev.target, sideways = ev.key === 'ArrowLeft' || ev.key === 'ArrowRight';
    if (ev.ctrlKey || ev.metaKey || ev.altKey || t.closest('input,textarea,select,.wl,.watch-opts,.r-menu')) return;
    if (ev.key.toLowerCase() === 'r') { if (!ev.repeat) { ev.preventDefault(); act.random(); } return; }   // on the watch too, which has no such key of its own
    if (stage.contains(t) && !(filled && sideways)) return;
    if (sideways && !ev.shiftKey && !ev.repeat) { ev.preventDefault(); act.step(ev.key === 'ArrowLeft' ? -1 : 1); return; }
    if (now.handle && !(ev.key === ' ' && t.closest('button,a'))) now.handle.key(ev);
  });

  // ---- Where the watch stands. All in CSS pixels of the window, which the stage fills.
  // The distances room.css sets, some with the phone's own edges in them: read off an unseen box that has them as its sides.
  const rule = make('i', 'r-rule'); document.body.append(rule);
  const SIDES = { '--r-top': 'height', '--r-low': 'bottom', '--r-side': 'width', '--r-m': 'paddingLeft' };
  const px = (name) => parseFloat(getComputedStyle(rule)[SIDES[name]]) || 0;
  let at = null, goal = null, moving = 0;   // the frame as it is, where it is going, and the animation between them
  /** The part of the window the watch has, and what the name gets beside it. */
  const GAP = 24;   // kept twice between the watch and Configure: the bracelet swings wider than the frame as it turns
  /** A frame with room above and below for the bracelet, which swings past it by up to 7 in 100 of its height as the watch turns:
   *  otherwise the clasp goes behind the words of the foot line. Nor is it taller than it is wide, as the bracelet swings as far
   *  sideways and would go under Configure or the list. */
  const HANG = 0.07;
  const hung = (f) => { const h = Math.round(Math.min(f.h * (1 - 2 * HANG), f.w)); return { ...f, y: Math.round(f.y + (f.h - h) / 2), h }; };
  function plan(narrow) {
    const W = innerWidth, H = innerHeight, top = px('--r-top'), foot = px('--r-low'), side = px('--r-side'), m = px('--r-m');
    if (upright.matches) {
      const s = sheet(), d = !s && (now.configure || (now.waiting && now.soon)), name = !s && !now.worn && !filled;
      return { bar: !name, name, sheet: s, dock: !!d, column: (d && name && W >= 600 ? Math.round(W * 0.46) : W) - 2 * m };
    }
    const h = H - top - foot, right = now.configure && !(list.shown && W < 1240) ? W - side : W;
    if (now.worn) {   // on a low window Wrist settings has a side of its own, as it would lie over the watch
      const arm = control('wrist-set'), left = list.shown ? side : 0, end = lying.matches && right === W && arm && arm.open ? W - side : right;
      return { bar: true, frame: { x: left, y: top, w: end - left, h } };
    }
    if (list.shown) return { bar: filled, name: false, frame: hung({ x: side + GAP, y: top, w: right - side - 2 * GAP, h }) };
    if (filled) return { bar: true, frame: hung({ x: GAP, y: top, w: right - 2 * GAP, h }) };
    if (right === W && W < H) return { bar: false, name: true, over: true, frame: { x: 0, y: top, w: W, h }, column: W - 2 * m };   // a tall window: the watch over its name
    if (right === W) return { bar: false, name: true, frame: hung({ x: Math.round(W * 0.45), y: top, w: W - Math.round(W * 0.45), h }), column: Math.round(W * 0.47) - m };
    const watch = Math.round(Math.max(h * 0.8, (right - m) * 0.52)), column = right - watch - m;
    if (narrow || column < LEAST) return { bar: true, frame: hung({ x: GAP, y: top, w: right - 2 * GAP, h }) };
    return { bar: false, name: true, frame: { x: right - watch, y: top, w: watch - 2 * GAP, h }, column };
  }
  /** The sheet that is open on an upright window, or null. */
  function sheet() {
    const arm = control('wrist-set');
    return menu ? menu.el : list.shown ? list.el : now.worn && arm && arm.open ? stage.querySelector('.w3-wrist') : null;
  }
  const panel = () => document.getElementById('dialOptsPanel');
  /** On an upright window the picture is only as high as the watch's own part, so a phone draws no more than it did: from the top
   *  line to the name, and on the wrist to the foot. A sheet moves the watch up in it and leaves its size. */
  let band = 0, docked = 0;   // docked: Configure's height
  const SWING = 1.14;
  function above(p) {
    const top = px('--r-top'), foot = innerHeight - px('--r-low') - (p.dock ? docked : 0);
    if (now.worn || filled) band = foot - top; else if (p.name) band = Math.min(foot, title.getBoundingClientRect().top - 8) - top; else if (!band) band = Math.round((foot - top) * 0.7);
    band = Math.round(band); stage.style.setProperty('--band', `${band}px`);
    const y = p.bar ? Math.max(0, Math.round(bar.parentElement.getBoundingClientRect().bottom - top)) : 0;
    const end = p.sheet ? Math.min(band, p.sheet.getBoundingClientRect().top - top) : band;
    const h = Math.max(80, end - y), most = now.worn ? h : Math.min(h * (1 - 2 * HANG), innerWidth / SWING);   // no taller than leaves the turning bracelet inside the window
    return { x: 0, y: y + Math.round((h - most) / 2), w: innerWidth, h: Math.round(most) };
  }
  /** The name as large as its column and the height allow; a long one goes on to a second and a third line. */
  let fitted = '';
  function fitName(column) {
    const key = [name.textContent, column, innerWidth, innerHeight, document.fonts.status].join('|');
    if (key === fitted) return;
    fitted = key;
    const words = model.textContent.split(' '), up = upright.matches;
    const most = up ? (innerWidth < 600 ? (innerHeight < 760 ? 42 : 56) : Math.min(innerWidth * 0.12, 96)) : Math.min(innerWidth * 0.096, innerHeight * 0.16), tall = innerHeight * (up ? 0.2 : 0.34);
    const probe = make('span', 'r-name r-probe'); title.append(probe);
    const w = (text) => { probe.textContent = text; return probe.getBoundingClientRect().width / 100; };   // set at 100 px
    const space = w('a a') - 2 * w('a'), each = words.map(w), own = w(brand.textContent);
    let size = most;
    for (; size > 30; size -= 1) {
      let lines = 1, x = 0;
      for (const e of each) { if (x && x + space + e > column / size) { lines++; x = e; } else x += (x ? space : 0) + e; }
      if (own * size <= column && Math.max(...each) * size <= column && (lines + 1) * size * 0.96 <= tall) break;
    }
    probe.remove(); title.style.setProperty('--size', `${size}px`);
  }
  /** What the pickers say. A phone lying down, one with Configure docked, or too low a window (low) has no room for the large name, so the name stands in the
   *  picker, on one line, or a long one on two smaller ones, so that all of it is there to read. */
  function label(p, low) {
    const many = count().split(' \u00b7 ')[0], from = many ? `Choose from ${many}` : 'Choose a watch', inside = p.name && (low || lying.matches || (p.dock && innerWidth < 600));
    title.dataset.long = bar.dataset.long = 'no'; title.dataset.inside = inside ? 'yes' : 'no';
    if (now.worn || filled) barPick.label(now.name, '', `${now.name}. Choose a watch`); else barPick.label(now.name, from);
    const tiny = lying.matches || (upright.matches && innerWidth < 600), cut = (w) => w.scrollWidth > w.clientWidth || w.scrollHeight > w.clientHeight + 8;   // 8: letters reach a little out of their line
    barPick.small(tiny || upright.matches); pick.small(tiny);
    if (!p.name && upright.matches && innerWidth < 600) for (const as of ['no', 'small', 'yes', 'bare', 'three']) { bar.dataset.long = as; if (!cut(barPick.word)) break; }   // the same, on the wrist and in full screen
    if (bar.dataset.long === 'three' && cut(barPick.word) && now.brand && now.name.startsWith(`${now.brand} `)) put(barPick.word, now.name.slice(now.brand.length + 1));   // the smallest phones: without the maker, who is still in what a screen reader hears
    if (!p.name && !now.worn && !filled && many && cut(barPick.note)) barPick.label(now.name, many, `${now.name}. ${from}`);
    if (inside) {
      pick.label(now.name, from);
      for (const as of ['no', 'small', 'yes', 'three']) { title.dataset.long = as; if (!cut(pick.word)) break; }   // smaller, then on two lines, the longest on three
      if (cut(pick.note)) pick.label(now.name, many, `${now.name}. ${from}`);
      if (!now.ref && now.said.startsWith(now.name)) made.hidden = true;   // a caption that would only say the name again
      return;
    }
    pick.label('Choose a watch', '', 'Choose a watch');
    for (const words of [count(), many, '']) { put(tally, words); if (stepper.scrollWidth <= stepper.clientWidth) break; }   // the versions go first
    if (many && !tally.textContent) pick.label('Choose a watch', many);   // no room beside the box: in it, under the words
    if (cut(pick.word)) pick.small(true);
  }
  /** On a low window with a message or prices on two lines, the name gives way until the whole stands under the top line. */
  function lower(from) {
    for (let n = 0; n < 40 && title.getBoundingClientRect().top < from; n++) {
      const size = parseFloat(title.style.getPropertyValue('--size')); if (size <= 30) break;
      title.style.setProperty('--size', `${size - 2}px`); fitted = '';
    }
  }
  function layout() {
    if (!wide.matches) { at = goal = null; return; }
    const held = document.activeElement;
    let p = plan();
    title.hidden = !p.name;
    root.dataset.bar = p.bar ? 'yes' : 'no'; root.dataset.sheet = p.sheet ? 'yes' : 'no'; root.dataset.dock = !p.dock ? '' : p.name ? 'name' : 'line';   // before anything is measured
    if (p.dock) {   // while a watch is being built its panel is away, and its place stays
      const el = panel(); docked = (el && el.offsetHeight) || docked;
      root.style.setProperty('--r-dock', `${docked}px`);
    }
    if (p.name) {
      title.style.width = `${Math.round(p.column)}px`; label(p); fitName(p.column); lower(upright.matches || p.over ? innerHeight * 0.45 : px('--r-top') + 8);
      if (p.over) p.frame = hung({ ...p.frame, h: title.getBoundingClientRect().top - p.frame.y });
      if (now.configure && !upright.matches && title.getBoundingClientRect().top < px('--r-top')) { p = plan(true); title.hidden = true; }   // too low a window for the name beside Configure
      else if (!upright.matches && title.getBoundingClientRect().top < px('--r-top')) label(p, true);   // nor on its own: it goes into the picker
    }
    root.dataset.bar = p.bar ? 'yes' : 'no';
    if (!p.name) label(p);
    // Where the watch's own line is too long for one row, the price goes without its words, and then the name is cut short.
    // The mark of a cool movement goes before the name is cut (it is in More then); a reference with no room left beside it goes first.
    bar.dataset.tight = ''; bar.dataset.ref = '';
    if (p.bar && (now.cool || now.steel)) { const r = barRef.getBoundingClientRect(); if (r.width < 130 && (barRef.scrollWidth > barRef.clientWidth + 2 || barRef.scrollHeight > barRef.clientHeight + 2)) bar.dataset.ref = 'no'; }
    if (p.bar) for (const t of ['price', 'steel', 'cool', 'name']) { if ((filled ? exit : barCost).getBoundingClientRect().right <= bar.getBoundingClientRect().right + (filled ? 13 : 1)) break; bar.dataset.tight = t; }
    if (upright.matches) p.frame = above(p);
    barWhy.hidden = !(p.bar && now.cool && now.cool.seen);
    if (!barWhy.hidden) { const b = bar.parentElement.getBoundingClientRect().bottom; Object.assign(barWhy.style, { left: `${p.frame.x}px`, width: `${p.frame.w}px`, top: `${Math.round(b)}px` }); const h = Math.max(0, Math.ceil(b + barWhy.offsetHeight - p.frame.y)); p.frame = { ...p.frame, y: p.frame.y + h, h: p.frame.h - h }; }
    gone.clear();
    const seen = () => {
      for (const id of QUIET) { const c = control(id); parts[id].hidden = !c || gone.has(id) || (id === 'turn' && now.worn) || (id === 'full' && filled); }
      const w = control('wrist');
      main.hidden = (!w && !now.flat) || (now.backCompare && gone.has('wrist'));
      strapB.hidden = !(!now.flat && now.controls.length) || now.straps.length < 2 || gone.has('strap');
      parts.configure.hidden = now.configure === null || gone.has('configure');
      parts['wrist-set'].hidden = !now.worn || !control('wrist-set') || gone.has('wrist-set');
      const up = !now.flat && now.controls.length > 0;
      stops.hidden = !up || !now.worn || gone.has('stops'); viewB.hidden = !up || (now.worn && !gone.has('stops'));
      low.dataset.gaps = gone.has('gaps') ? 'small' : '';
    };
    seen();
    for (const id of GO) { if (low.scrollWidth <= low.clientWidth) break; if (id === 'wrist' && !now.backCompare) continue; if (id === 'gaps' || id === 'stops' || !parts[id].hidden) { gone.add(id); seen(); } }
    if (gone.delete('gaps')) { seen(); if (low.scrollWidth > low.clientWidth) { gone.add('gaps'); seen(); } }   // what went after them may have left room for them
    // The next watch may have its picker in the other place: the part that was pressed keeps the focus there.
    for (const [one, other] of [[pick, barPick], [barPick, pick]]) if (one.el.contains(held) && !held.offsetWidth && other.el.offsetWidth) other.el.children[[...one.el.children].indexOf(held)].focus({ preventScroll: true });
    if ((held === cool.b || held === barCool.b) && !held.offsetWidth) [cool.b, barCool.b].find((b) => b.offsetWidth)?.focus({ preventScroll: true });
    reveal();
    goTo(p.frame);
  }
  /** Docked, a choice's row runs sideways: what is chosen is brought into it when another watch or version is on. */
  let shownAs = '';
  function reveal() {
    const p = panel(), key = root.dataset.dock && p ? `${now.name}|${now.ref}|${now.made}|${root.dataset.dock}|${innerWidth}` : '';
    if (key === shownAs) return;
    shownAs = key;
    if (key) for (const set of p.querySelectorAll('.wo-set')) {
      const on = set.querySelector('[aria-checked="true"]'); if (!on || set.scrollWidth <= set.clientWidth) continue;
      const a = on.getBoundingClientRect(), b = set.getBoundingClientRect();
      if (a.left < b.left + 4 || a.right > b.right - 24) set.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
    }
  }
  const same = (a, b) => a && b && ['x', 'y', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) < 0.5);
  function goTo(to) {
    if (same(goal, to)) return;
    const from = at; goal = to;
    cancelAnimationFrame(moving);
    const set = (f) => { at = f; for (const k of ['x', 'y', 'w', 'h']) stage.style.setProperty(`--f${k}`, `${Math.round(f[k])}px`); if (now.handle) now.handle.reframe(); };
    if (!from || !now.handle || calm.matches || document.hidden || resizing) { set(to); return; }
    const t0 = performance.now(), go = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 320)), e = 1 - (1 - k) ** 3;
      set(k === 1 ? to : { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e });
      if (k < 1) moving = requestAnimationFrame(go);
    };
    moving = requestAnimationFrame(go);
  }

  // ---- What it all says
  const hue = document.querySelector('meta[name="theme-color"]');
  function draw() {
    const before = now;
    now = info();
    // Between two watches there is no stage: the line and Configure's place stay as they were, so nothing jumps.
    if (now.waiting && before.controls) Object.assign(now, { controls: before.controls, configure: before.configure, straps: before.straps });
    else now.controls = now.handle ? now.handle.controls : [];
    // The browser's own bars take the room's colour on a phone. The pages' tags keep theirs: link cards in chats are tinted by it.
    const tint = getComputedStyle(root).getPropertyValue('--r-bg').trim(); if (hue && tint && !tint.startsWith('var')) hue.content = tint;
    const { handle } = now, up = !now.flat && now.controls.length > 0, c = Object.fromEntries(now.controls.map((x) => [x.id, x]));
    if (handle || !now.waiting) filled = !!handle && handle.fullscreen;   // between two watches it stays as it was
    root.dataset.full = filled ? 'yes' : 'no';
    if (filled && c.full && !exitIcon.firstChild) exitIcon.innerHTML = c.full.icon;
    exit.title = 'Exit full screen (F or Esc)'; exit.setAttribute('aria-label', 'Exit full screen');
    root.dataset.worn = now.worn ? 'yes' : 'no'; root.dataset.flat = now.flat ? 'yes' : 'no'; root.dataset.config = now.configure ? 'yes' : 'no'; root.dataset.near = close && !now.worn && !upright.matches ? 'yes' : 'no';
    const own = now.name.startsWith(now.brand) ? now.name.slice(now.brand.length).trim() || now.name : now.name;
    put(brand, now.brand);
    if (model.textContent !== own) model.replaceChildren(...own.split(' ').flatMap((w, i) => [i ? ' ' : null, make('span', '', w)]).filter(Boolean));   // a word keeps its hyphen's two halves together
    const madeCap = now.made ? now.made.charAt(0).toUpperCase() + now.made.slice(1) : '';
    const brief = upright.matches && innerWidth < 600 && now.configure && (now.ref || madeCap);   // the choices right under it say the rest
    put(said, brief || now.said); put(hint, now.hint);
    // The name is on this line already, so a caption gives only its reference and what follows; one with nothing but the name, nothing.
    const [, one, rest] = /\bref\. (.+?)(?=, | \(|\. |\.?$)(.*)$/.exec(now.said) || [];
    barRef.replaceChildren(...(now.ref ? [make('b', '', now.ref), brief ? '' : ` ${now.made}`] : madeCap ? [make('b', '', madeCap)] : one ? [make('b', '', `Reference ${one}`), rest.replace(/^\.\s*$/, '')] : [now.said.startsWith(now.name) ? '' : now.said]));
    const dec = (tag, text) => { const e = make(tag); if (window.WBMUsd) window.WBMUsd.decorate(e, text); else e.textContent = text; return e; };
    barCost.replaceChildren(...(now.price ? [dec('b', now.price.price), make('span', 'r-bar-cost-k', ` ${now.price.kind}`)] : []));
    coolRow.hidden = barCool.b.hidden = !now.cool;
    if (now.cool) {
      put(why, now.cool.why); put(barWhy, now.cool.why);
      for (const m of [cool, barCool]) { put(m.word, now.cool.word); m.b.setAttribute('aria-pressed', String(now.cool.seen)); m.b.title = now.cool.seen ? 'Turn the watch back' : 'Turn the watch to its movement'; }
    }
    steelRow.hidden = barSteel.hidden = !now.steel || !!now.fail;
    if (now.steel) {
      put(steelTag, now.steel.word); put(steelWords, now.steel.detail);
      put(barSteel, now.steel.word); barSteel.title = now.steel.detail;
    }
    trouble.hidden = !now.fail; made.hidden = !!now.fail;
    trouble.replaceChildren(...(now.fail ? [make('p', '', now.fail.words), make('div', 'r-again', ...now.fail.buttons.map((b) => { const e = button('r-t', b.label); e.addEventListener('click', b.act); return e; }))] : []));
    figures.hidden = told || !now.price; sources.hidden = !told || !now.price; more.hidden = !now.price;
    figures.replaceChildren(...(now.price ? [[now.price.kind, now.price.price], ...now.market.filter((m) => m.range).map((m) => [`${m.name}, about`, m.range])] : []).map(([a, b]) => make('div', '', make('dt', '', a), dec('dd', b))));
    if (told) sources.replaceChildren(...now.sources());
    put(more, told ? 'Just the prices' : short.matches || (now.configure && upright.matches && innerWidth < 600) ? 'All prices' : 'Where these prices come from'); more.setAttribute('aria-expanded', String(told));
    // the foot
    const w = c.wrist, backOn = !!now.backCompare;
    backCmp.hidden = !backOn;
    main.className = backOn ? 'r-t' : 'r-main';
    main.hidden = !w && !now.flat;
    if (w || now.flat) { const want = now.flat ? 'watch' : w.label; if (mainIcon.dataset.is !== want) { mainIcon.dataset.is = want; mainIcon.innerHTML = w && !now.flat ? w.icon : ''; } mainIcon.hidden = backOn || !mainIcon.innerHTML; put(mainWord, now.flat ? '3D watch' : w.label); main.title = w ? `${w.title} (${w.hint})` : 'Show a whole watch in 3D'; }
    const stop = stopNow(); put(viewNow, now.worn ? (STOPS.find((x) => x[0] === stop) || STOPS[0])[1] : view.selectedOptions[0] ? view.selectedOptions[0].textContent : '');
    for (const b of stops.children) b.setAttribute('aria-pressed', String(b.dataset.stop === stop));
    const arm = c['wrist-set']; if (arm) { put(parts['wrist-set'], arm.label); parts['wrist-set'].title = arm.title; parts['wrist-set'].setAttribute('aria-expanded', String(arm.open)); }
    parts.configure.setAttribute('aria-expanded', String(!!now.configure));
    parts.pin.hidden = !now.flat; put(parts.pin, now.pinned ? 'Pinned' : 'Pin'); parts.pin.setAttribute('aria-pressed', String(!!now.pinned));
    const rows = stage.querySelector('.w3-wrist'), tall = arm && arm.open && !arm.hidden && rows ? rows.offsetHeight : 0;   // Wrist settings, under Configure when both are open
    // On a window too low for both, Wrist settings takes the edge alone, and Configure is back when it closes.
    const over = tall > 0 && innerHeight - px('--r-top') - tall < 280;
    root.dataset.arm = over ? 'alone' : ''; root.style.setProperty('--r-arm', `${over ? 0 : tall}px`);
    if (rows && !rows.querySelector('.r-head')) {   // as a sheet, Wrist settings has a name and a cross of its own
      const x = button('r-x', '\u00d7'); x.setAttribute('aria-label', 'Close'); x.addEventListener('click', (ev) => { ev.stopPropagation(); press('wrist-set'); });
      rows.prepend(make('div', 'r-head', make('b', '', 'Wrist settings'), x));
    }
    for (const id of QUIET) if (c[id]) { put(parts[id], c[id].label); parts[id].title = c[id].hint ? `${c[id].title} (${c[id].hint})` : c[id].title; parts[id].setAttribute('aria-label', c[id].name); }
    layout();
    if (now.handle && now.handle !== before.handle) now.handle.reframe();   // a new stage: the frame may have moved while it was being made
  }
  let due = false, resizing = false;
  /** Draws it anew, once for all that changed in this turn. */
  function sync() { if (due) return; due = true; queueMicrotask(() => { due = false; if (wide.matches) draw(); }); }
  addEventListener('resize', () => { if (!wide.matches) { shut(); return; } shut(); resizing = true; draw(); resizing = false; });
  wide.addEventListener('change', () => { list.close(); shut(); at = goal = null; if (wide.matches) draw(); else if (now.handle) now.handle.reframe(); });
  short.addEventListener('change', () => draw());   // it shows the list price alone (room.css), and the rest under All prices
  for (const m of [upright, lying]) m.addEventListener('change', () => { list.close(); shut(); at = goal = null; fitted = ''; stage.style.removeProperty('--band'); if (wide.matches) draw(); });
  document.fonts.ready.then(sync);
  document.addEventListener('wbm-prices', () => list.refresh());
  sync();
  return {
    get on() { return wide.matches; },
    sync,
    frame: () => (wide.matches ? at : null),
    near(yes) { close = yes; sync(); },
    /** The focus to Configure's button, once its panel has closed. */
    home() { parts.configure.focus({ preventScroll: true }); },
    refreshList() { list.refresh(); },
  };
}
