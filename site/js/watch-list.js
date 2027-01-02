// The list of watches, wherever one is chosen: the Watch list under the viewer, the same in full screen, the flat dials' list
// and Add a watch in the compare view. The watches stand under their brands, A to Z, with a rail of letters down the side: a
// press on a letter, or a finger drawn down the rail, takes the list to the first brand with that letter.
//
//   makeList(owner)          the panel by itself, opened from any button
//   dressSelect(select, o)   puts a button and the panel in place of a <select>, which stays in the page, not shown, and still
//                            holds the entries and the value: scripts go on setting select.value (then call sync()) and get
//                            its change event. Until this file has loaded, or if it cannot be had, the select works as it is.
//
// An entry (a row) is { value, brand, name, price, choices, cool, steel, note, more }: name without the brand, which its heading says;
// price and choices as js/watch-prices.js words them; cool, { word, why }, marks a cool movement (js/cool.js), and steel, { word, why },
// marks 904L steel (js/steel.js) — a list that has either gets filter buttons under the search box that work together; note for a
// lower-quality render; more for a line of anything else.
// window.WBMRow (watches.js) makes one from a watch's id. Its look is .wl in style.css.

import { keyboard, watchKeyboard } from './keyboard.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[“”"'’]/g, '').toLowerCase();
const byName = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare;
const letterOf = (row) => plain(row.brand).charAt(0).toUpperCase();
const fullName = (row) => [row.brand, row.name].filter(Boolean).join(' ');

/** The rows in the order the list shows them: brands A to Z, and each brand's watches A to Z. A new array. */
export const arrange = (rows) => [...rows].sort((a, b) => byName(plain(a.brand), plain(b.brand)) || byName(plain(a.name), plain(b.name)));

const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const button = (cls, name, ...kids) => { const b = make('button', cls, ...kids); b.type = 'button'; b.setAttribute('aria-label', name); return b; };
let made = 0;   // for ids no other list on the page has

/**
 * @param {{ anchor: HTMLElement, host(): HTMLElement, title: string, rows(): object[], current?(): string, count?(): string, find?: boolean,
 *           frame?(): Element, beside?(): Element | null, hold?(): boolean, onPick(value: string): void, onClose?(why: string): void }} owner
 *        anchor: the button that opens it, which gets the focus back; frame: what it opens at, the button if left out
 *        host: where the panel goes: the body, or whatever covers it (the full-screen stage, the compare view)
 *        beside: something to keep in sight; where there is room to its left the list stands there, level with its top
 *        fixed: where it stands, as CSS, or '' to find its own place
 *        random: { mark, act } for a button beside it that opens any watch; mark: its picture, as SVG
 *        find: with a field to search in; hold: true keeps it open when the reader presses elsewhere
 *        onClose: it was closed without a choice; why is 'escape', 'button' or 'away'
 * @returns {{ el: HTMLElement, open(): void, close(): void, refresh(): void, readonly shown: boolean, readonly typing: boolean, dispose(): void }}
 */
export function makeList(owner) {
  const { anchor } = owner, id = `watch-list-${++made}`;
  const count = make('span', 'wl-count'), close = button('wl-x', 'Close the list', '×');
  const list = make('div', 'wl-rows'), rail = make('div', 'wl-rail'), bubble = make('p', 'wl-letter');
  const none = make('p', 'wl-none', 'No watch by that name');
  const find = owner.find ? make('input', 'wl-find') : null;
  if (find) { find.type = 'search'; find.placeholder = 'Find a watch'; find.autocomplete = 'off'; find.setAttribute('aria-label', 'Find a watch'); }
  const any = owner.random ? button('wl-any', 'Random watch', make('span', '', 'Random')) : null;
  if (any) { any.insertAdjacentHTML('afterbegin', owner.random.mark); any.addEventListener('click', () => { shut(); owner.random.act(); }); }
  let cools = false, steels = false;   // filter toggles; optionally synced with the page address via owner.filters
  const readFilters = () => { if (!owner.filters) return; const f = owner.filters.get(); cools = !!f.cool; steels = !!f.steel; };
  const writeFilters = () => { if (owner.filters) owner.filters.set({ cool: cools, steel: steels }); };
  const howMany = make('span', 'wl-cools-n'), coolB = button('wl-cools', '', make('i', 'jewel'), make('span', ''), howMany);
  const howManySteel = make('span', 'wl-cools-n'), steelB = button('wl-steel-f', '', make('i', 'steel-pip'), make('span', ''), howManySteel);
  const filters = make('div', 'wl-filters', coolB, steelB);
  coolB.addEventListener('click', () => { cools = !cools; writeFilters(); build(); list.scrollTop = 0; });
  steelB.addEventListener('click', () => { steels = !steels; writeFilters(); build(); list.scrollTop = 0; });
  const paying = make('div', 'wl-pay');
  const el = make('div', 'wl', make('div', 'wl-head', make('p', '', owner.title), count, close), paying, ...(any ? [make('div', 'wl-top', ...(find ? [find] : []), any)] : find ? [find] : []), filters, make('div', 'wl-body', list, none, rail, bubble));
  el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', owner.title);
  list.id = id; list.tabIndex = 0;
  list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', owner.title);
  rail.setAttribute('role', 'group'); rail.setAttribute('aria-label', 'Go to a letter');
  bubble.hidden = none.hidden = true; bubble.setAttribute('aria-hidden', 'true');
  anchor.setAttribute('aria-haspopup', 'dialog'); anchor.setAttribute('aria-expanded', 'false');
  const letters = LETTERS.map((l) => { const b = button('', l, l); b.tabIndex = -1; rail.append(b); return b; });

  let items = [], groups = [], active = null;   // items: { row, el, text }; groups: { el, letter, items }
  const inSight = () => items.filter((x) => !x.el.hidden);

  function build() {
    readFilters();
    const at = owner.current ? owner.current() : '', was = active && active.row.value;
    const note = window.WBMPay && window.WBMPay.taxNote();
    paying.replaceChildren(...(note ? [note] : []));
    items = []; groups = [];
    const rows = owner.rows(), markedCool = rows.filter((r) => r.cool), markedSteel = rows.filter((r) => r.steel);
    coolB.hidden = !markedCool.length || markedCool.length === rows.length; cools = cools && !coolB.hidden;
    steelB.hidden = !markedSteel.length || markedSteel.length === rows.length; steels = steels && !steelB.hidden;
    filters.hidden = coolB.hidden && steelB.hidden;
    if (!coolB.hidden) {
      const words = window.WBMCool.words, n = steels ? markedCool.filter((r) => r.steel).length : markedCool.length;
      coolB.children[1].textContent = words; howMany.textContent = String(n);
      coolB.setAttribute('aria-pressed', String(cools)); coolB.setAttribute('aria-label', `${words} only, ${n} watches`);
    }
    if (!steelB.hidden) {
      const words = window.WBMSteel.word, n = cools ? markedSteel.filter((r) => r.cool).length : markedSteel.length;
      steelB.children[1].textContent = words; howManySteel.textContent = String(n);
      steelB.setAttribute('aria-pressed', String(steels)); steelB.setAttribute('aria-label', `${words} only, ${n} watches`);
    }
    const kept = rows.filter((r) => (!cools || r.cool) && (!steels || r.steel));
    for (const row of arrange(kept)) {
      let g = groups[groups.length - 1];
      if (!g || g.brand !== row.brand) {
        const head = make('p', 'wl-brand', row.brand); head.setAttribute('aria-hidden', 'true');
        g = { brand: row.brand, letter: letterOf(row), items: [], el: make('div', 'wl-group', head) };
        g.el.setAttribute('role', 'group'); g.el.setAttribute('aria-label', row.brand);
        groups.push(g);
      }
      const priceSpan = (text) => {
        const s = make('span', 'wl-price'); if (window.WBMUsd) window.WBMUsd.decorate(s, text); else s.textContent = text;
        if (row.total) s.append(' · ', make('b', 'wl-total', row.total));
        return s;
      };
      const name = make('span', 'wl-name', row.name); name.dataset.brand = row.brand || '';   // shown where the brands' headings aren't
      const words = make('span', 'wl-words', name);
      if (row.cool || row.steel) {
        const line = [];
        if (row.price) line.push(priceSpan(row.price));
        if (row.cool) line.push(make('span', 'wl-cool', make('i', 'jewel'), row.cool.word));
        if (row.steel) line.push(make('span', 'wl-steel', make('i', 'steel-pip'), row.steel.word));
        words.append(make('span', 'wl-line', ...line));
        if (cools && row.cool) words.append(make('span', 'wl-why', row.cool.why));
        if (steels && row.steel) words.append(make('span', 'wl-steel-why', row.steel.why));
      } else if (row.price) {
        words.append(priceSpan(row.price));
      }
      for (const [cls, text] of [['wl-more', row.more], ['wl-note', row.note]]) if (text) words.append(make('span', cls, text));
      const o = make('div', 'wl-row', words);
      if (row.choices) o.append(make('span', 'wl-choices', row.choices));
      o.id = `${id}-${items.length}`;
      o.setAttribute('role', 'option'); o.setAttribute('aria-selected', String(row.value === at));
      o.setAttribute('aria-label', [fullName(row), row.price, row.total, row.choices, row.cool && (cools ? `${row.cool.word}: ${row.cool.why}` : row.cool.word), row.steel && (steels ? `${row.steel.word}: ${row.steel.why}` : row.steel.word), row.more, row.note].filter(Boolean).join(', '));
      const item = { row, el: o, text: plain(`${fullName(row)} ${row.more || ''} ${row.note || ''} ${row.cool ? row.cool.word : ''} ${row.steel ? `${row.steel.word} ${row.steel.why}` : ''}`), short: plain(row.name) };
      items.push(item); g.items.push(item); g.el.append(o);
    }
    list.replaceChildren(...groups.map((g) => g.el));
    count.textContent = owner.count ? owner.count() : '';
    sift();
    const seen = inSight();
    point(seen.find((x) => x.row.value === was) || seen.find((x) => x.row.value === at) || seen[0]);
  }
  /** Leaves the entries that have every word looked for, and the letters that have a brand among them. */
  function sift() {
    const words = find ? plain(find.value).split(/\s+/) : [];
    for (const x of items) x.el.hidden = !words.every((w) => x.text.includes(w));
    for (const g of groups) g.el.hidden = g.items.every((x) => x.el.hidden);
    for (const b of letters) b.disabled = !groups.some((g) => !g.el.hidden && g.letter === b.textContent);
    none.textContent = cools && steels ? 'No watch with both a cool movement and 904L steel by that name.'
      : cools ? 'No cool movement by that name. Turn off the filter to look through every watch.'
      : steels ? 'No 904L steel watch by that name. Turn off the filter to look through every watch.'
      : 'No watch by that name';
    none.hidden = inSight().length > 0;
  }
  /** Makes an entry the one the keys act on. */
  function point(item) {
    if (active) active.el.classList.remove('on');
    active = item || null;
    if (!active) { list.removeAttribute('aria-activedescendant'); return; }
    active.el.classList.add('on'); list.setAttribute('aria-activedescendant', active.el.id);
  }
  /** Brings an entry into sight, clear of the brand's name, which stays at the top while its watches pass under it. */
  function reveal(item, middle) {
    if (!item) return;
    const box = list.getBoundingClientRect(), r = item.el.getBoundingClientRect(), head = list.querySelector('.wl-brand').offsetHeight;
    if (middle) list.scrollTop += r.top - box.top - (box.height - r.height) / 2;
    else if (r.top < box.top + head) list.scrollTop += r.top - box.top - head;
    else if (r.bottom > box.bottom) list.scrollTop += r.bottom - box.bottom;
  }
  function jump(letter) {
    const g = groups.find((x) => !x.el.hidden && x.letter === letter);
    if (!g) return;
    list.scrollTop += g.el.getBoundingClientRect().top - list.getBoundingClientRect().top;
    point(g.items.find((x) => !x.el.hidden));
    for (const b of letters) b.classList.toggle('on', b.textContent === letter);
  }

  // The rail: a press goes to the letter, and moving on without letting go goes on through the others.
  let last = '';
  const scrub = (ev) => {
    const b = letters.find((x) => ev.clientY < x.getBoundingClientRect().bottom) || letters[letters.length - 1];
    if (b.disabled || b.textContent === last) return;
    last = b.textContent; jump(last);
    bubble.textContent = last; bubble.hidden = false;
  };
  const letGo = () => { last = ''; bubble.hidden = true; for (const b of letters) b.classList.remove('on'); };
  rail.addEventListener('pointerdown', (ev) => { if (ev.button) return; ev.preventDefault(); rail.setPointerCapture(ev.pointerId); scrub(ev); });
  rail.addEventListener('pointermove', (ev) => { if (rail.hasPointerCapture(ev.pointerId)) scrub(ev); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) rail.addEventListener(type, letGo);
  // A screen reader's press has no pointer.
  rail.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b && !ev.detail) { jump(b.textContent); letGo(); list.focus({ preventScroll: true }); } });
  // A press on the rail or a brand's name leaves the focus where it is.
  el.addEventListener('mousedown', (ev) => { if (!ev.target.closest('input,.wl-x,.wl-any,.wl-cools,.wl-steel-f')) ev.preventDefault(); });

  function choose(item) {
    if (!item) return;
    shut(); owner.onPick(item.row.value);
  }
  list.addEventListener('click', (ev) => { const o = ev.target.closest('.wl-row'); if (o) choose(items.find((x) => x.el === o)); });
  close.addEventListener('click', () => dismiss('button'));

  // Typing goes to the next watch whose name, with or without its brand, starts with the letters typed in quick succession.
  let typed = '', typedAt = 0;
  function type(k) {
    const now = performance.now();
    typed = now - typedAt < 900 ? typed + plain(k) : plain(k); typedAt = now;
    const all = inSight(), same = [...typed].every((c) => c === typed[0]), want = same ? typed[0] : typed;
    const from = all.indexOf(active) + (same ? 1 : 0), turn = [...all.slice(from), ...all.slice(0, from)];
    const hit = turn.find((x) => x.text.startsWith(want)) || turn.find((x) => x.short.startsWith(want));
    if (hit) { point(hit); reveal(hit); }
  }
  el.addEventListener('keydown', (ev) => {
    ev.stopPropagation();   // the viewer's own keys (arrows, W, N, F) are not for here
    if (ev.key === 'Escape') { ev.preventDefault(); dismiss('escape'); return; }
    if (ev.key === 'Tab') { if (!ev.shiftKey && ev.target === list) { dismiss('away'); } return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.target === close || ev.target === any || ev.target === coolB || ev.target === steelB) return;
    const all = inSight(), at = all.indexOf(active), page = Math.max(1, Math.floor(list.clientHeight / (active ? active.el.offsetHeight : 48)) - 1);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, PageDown: at + page, PageUp: at - page, ...(ev.target === find ? {} : { Home: 0, End: all.length - 1 }) }[ev.key];
    if (to !== undefined) { ev.preventDefault(); point(all[Math.max(0, Math.min(all.length - 1, to))]); reveal(active); return; }
    if (ev.key === 'Enter' || (ev.key === ' ' && ev.target === list && performance.now() - typedAt > 900)) { ev.preventDefault(); if (active && !active.el.hidden) choose(active); return; }
    if (ev.target === list && ev.key.length === 1) { ev.preventDefault(); type(ev.key); }
  });
  if (find) find.addEventListener('input', () => { sift(); list.scrollTop = 0; point(inSight()[0]); });

  // Where it stands. On a narrow screen: along the bottom, over everything. Else beside what is to stay in sight, or under or
  // over the button, wherever there is more room; with little of either, from the top of the screen to its foot.
  const WIDE = 420, TALL = 660, LEAST = 360, GAP = 8;
  function stand() {
    const own = owner.fixed ? owner.fixed() : '';
    if (own) { el.classList.remove('sheet'); el.style.cssText = own; return; }
    const w = innerWidth, h = innerHeight, sheet = w <= 600;
    el.classList.toggle('sheet', sheet);
    if (sheet) { el.style.cssText = ''; return; }
    const at = (owner.frame ? owner.frame() : anchor).getBoundingClientRect(), keep = owner.beside && owner.beside(), k = keep && keep.getBoundingClientRect();
    const left = Math.max(GAP, parseFloat(getComputedStyle(document.body).paddingLeft) || 0);
    let width = Math.min(WIDE, Math.max(find ? 390 : 320, at.width)), x = Math.max(GAP, Math.min(w - width - GAP, at.left)), top, height;
    const under = h - at.bottom - 2 * GAP, over = at.top - 2 * GAP;
    if (k && k.left - 16 - left >= 340) {
      width = Math.min(WIDE, k.left - 16 - left); x = k.left - 16 - width;
      height = Math.min(TALL, h - 2 * GAP); top = Math.max(GAP, Math.min(k.top, h - GAP - height));
    } else if (Math.max(under, over) < LEAST) { top = GAP; height = h - 2 * GAP; }
    else if (under >= LEAST) { top = at.bottom + GAP; height = Math.min(TALL, under); }
    else { height = Math.min(TALL, over); top = at.top - GAP - height; }
    el.style.cssText = `left:${x}px;top:${top}px;width:${width}px;height:${height}px`;
  }
  // With a phone's keyboard up for the search field, the panel fills what is left above it; with little left it takes the
  // window's whole width too, and the entries stand in columns (.wl.kb in style.css). What was scrolled to comes back.
  let held = null, downAt = -1e9;
  function place() {
    // Only while the field has the focus: iOS can go on reporting the short window after its keyboard has gone.
    const room = find && keyboard(), up = !!room && document.activeElement === find, low = up && room.height < 400;
    if (up && !held) held = { top: list.scrollTop, text: find.value };
    stand();
    el.classList.toggle('kb', up); el.classList.toggle('kb-low', low);
    if (up) {
      Object.assign(el.style, { top: `${room.top}px`, bottom: 'auto', height: `${room.height}px` });
      if (low || innerWidth < 600) Object.assign(el.style, { left: '0', right: '0', width: 'auto' });
    } else if (held) {
      if (find.value === held.text) list.scrollTop = held.top;
      held = null; downAt = performance.now();
    }
  }
  let unwatch = null;
  // A moment after the field is left, so that what was being pressed doesn't move from under the finger.
  el.addEventListener('focusout', () => setTimeout(() => { if (!el.hidden) place(); }, 250));
  const away = (ev) => {
    if (el.contains(ev.target) || anchor.contains(ev.target) || (owner.hold && owner.hold())) return;
    shut(false); if (owner.onClose) owner.onClose('away');
  };
  const onScroll = (ev) => { if (!el.contains(ev.target)) place(); };

  function open() {
    if (!el.hidden) return;
    if (find) find.value = '';
    active = null; owner.host().append(el); el.hidden = false; anchor.setAttribute('aria-expanded', 'true');
    build(); place(); reveal(active, true);
    // On a touch screen the search field would bring the keyboard up over the list.
    (find && !matchMedia('(pointer:coarse)').matches ? find : list).focus({ preventScroll: true });
    document.addEventListener('pointerdown', away, true); addEventListener('resize', place); addEventListener('scroll', onScroll, true);
    if (find) unwatch = watchKeyboard(place);
  }
  /** Puts it away. back: the focus goes to the button, unless the reader has gone elsewhere. */
  function shut(back = true) {
    if (el.hidden) return;
    el.hidden = true; el.remove(); letGo(); anchor.setAttribute('aria-expanded', 'false');
    if (unwatch) unwatch();
    unwatch = held = null; el.classList.remove('kb', 'kb-low');
    document.removeEventListener('pointerdown', away, true); removeEventListener('resize', place); removeEventListener('scroll', onScroll, true);
    if (back) anchor.focus({ preventScroll: true });
  }
  function dismiss(why) { shut(); if (owner.onClose) owner.onClose(why); }

  return {
    el, open, close: () => shut(false),
    refresh() { if (!el.hidden) build(); },
    get shown() { return !el.hidden; },
    // The keyboard is up for the search, or has only just gone: a change of the window's shape is its doing.
    get typing() { return !!held || performance.now() - downAt < 1000; },
    dispose() { shut(false); },
  };
}

/**
 * @param {HTMLSelectElement} select
 * @param {{ row(value: string): object, name?: string, title?: string, host?(): HTMLElement, frame?(): Element, beside?(): Element | null, count?(): string }} o
 *        row: the entry for one of the select's values; name: what the button is called before the watch's name ("Watch")
 * @returns {{ button: HTMLButtonElement, sync(): void, close(): void, dispose(): void }}  sync: the select's value or its
 *        entries' words have changed
 */
export function dressSelect(select, { row, name = 'Watch', title = 'Choose a watch', host = () => document.body, frame, beside, count, filters }) {
  const words = make('span', 'wl-now'), cost = make('span', 'wl-cost'), b = button('wl-btn', name, words, cost);
  const rowOf = (value) => ({ ...row(value), value });
  const list = makeList({
    anchor: b, host, title, frame, beside, count, filters,
    rows: () => [...select.options].map((x) => rowOf(x.value)), current: () => select.value,
    onPick(value) {
      if (value === select.value) return;
      select.value = value; sync();
      select.dispatchEvent(new Event('change', { bubbles: true }));
    },
  });
  /** The select's entries in the list's own order, so that what steps through them goes as the reader sees them. */
  function order() {
    const now = [...select.options], byValue = new Map(now.map((x) => [x.value, x])), to = arrange(now.map((x) => rowOf(x.value))).map((r) => byValue.get(r.value));
    if (to.every((x, i) => x === now[i])) return;
    const value = select.value;
    select.append(...to); select.value = value;
  }
  function sync() {
    if (select.selectedIndex < 0) return;
    order();
    const r = rowOf(select.value), more = [r.price, r.choices].filter(Boolean).join(' · ');
    words.textContent = fullName(r);
    if (window.WBMUsd) window.WBMUsd.decorate(cost, more); else cost.textContent = more;
    b.setAttribute('aria-label', [`${name}: ${fullName(r)}`, r.price, r.choices, r.note].filter(Boolean).join(', '));
    b.title = fullName(r);
    list.refresh();
  }
  b.addEventListener('click', (ev) => { ev.preventDefault(); if (list.shown) list.close(); else list.open(); });
  b.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); ev.stopPropagation(); list.open(); } });
  select.classList.add('wl-held'); select.after(b);
  sync();
  return { button: b, sync, close: list.close, dispose() { list.dispose(); b.remove(); select.classList.remove('wl-held'); } };
}
