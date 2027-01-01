// The Scene and Camera menus of the 3D view: a panel at the left edge (over the foot line on an upright phone), with a name, a
// cross and sections under each other. The single watch (room.js) and the comparison (watch3d/kit/compare.js) both use it; each
// says where it stands and sees to it that only one menu is open at a time. Its look is under .side-menu in style.css.

const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null)); return e; };
const drawing = (inside, size, box) => `<svg viewBox="0 0 ${box} ${box}" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="round" aria-hidden="true">${inside}</svg>`;

/** The marks of the foot line's own buttons, in a 24 by 24 box as the stage's are (kit/stage.js, ICONS). */
const MARKS = {
  configure: 'M5 7.700V2.500h6v5.200M5 16.300v5.200h6v-5.200M8 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM16.500 8h6M16.500 16h6M20.500 5.700v4.600M18.300 13.700v4.600',   // a watch, and two sliders beside it
  menu: 'M4 6h16M4 12h16M4 18h16',
  scene: 'M12 2v5M4.500 15a7.500 7.500 0 0 1 15 0zM9.800 18.200a2.300 2.300 0 0 0 4.400 0',   // a lamp over a table
  camera: 'M3 7.500h4.500l1.700-2.700h5.600l1.700 2.700H21v11.500H3zM12 9.700a3.500 3.500 0 1 0 0 7a3.500 3.500 0 1 0 0-7z',
  apart: 'M5 5a7 2.700 0 1 0 14 0a7 2.700 0 1 0-14 0zM5 12a7 2.700 0 1 0 14 0a7 2.700 0 1 0-14 0zM5 19a7 2.700 0 1 0 14 0a7 2.700 0 1 0-14 0z',   // a watch drawn off along its axis
  strap: 'M9 2.500h6V9H9zM9 15h6v6.500H9zM8 9h8v6H8z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  sun: 'M12 7.500a4.500 4.500 0 1 0 0 9a4.500 4.500 0 1 0 0-9zM12 1.500v2.500M12 20v2.500M1.500 12H4M20 12h2.500M4.600 4.600l1.700 1.700M17.700 17.700l1.700 1.700M4.600 19.400l1.700-1.700M17.700 6.300l1.700-1.700',
  gem: 'M7 4h10l4 5.500L12 21 3 9.500zM3 9.500h18M8.500 9.500L12 21l3.500-11.500L12 4z',
  window: 'M5 3h14v18H5zM12 3v18M5 11h14',
  moon: 'M14.500 3A9.500 9.500 0 1 0 21 16.500A8.200 8.200 0 0 1 14.500 3z',
};
export const mark = (name, size = 20) => drawing(`<path d="${MARKS[name]}"${name === 'more' ? ' stroke-width="3" stroke-linecap="round"' : name === 'moon' ? ' fill="currentColor"' : ''}/>`, size, 24);

// Each place to look from, drawn as the watch looks from there, in a 48 by 48 box. ARM is the wrist under it.
const BAND = 'M17 11.500V3h14v8.500M17 36.500V45h14v-8.500', CASE = '<circle cx="24" cy="24" r="13"/>', HANDS = '<path d="M24 16v8l5.500 3"/>';
const EDGE = '<path d="M9 21h30l-3 7H12zM14 21q10-5.500 20 0"/>', DROP = 'M10 24q-6 8-3 19M38 24q6 8 3 19';
const ARM = '<path d="M2 14.500q10 2 20 1.500t24-4M2 34q10-1 20-.5t24 4"/>', WORN = '<circle cx="24" cy="24.500" r="6.500" fill="var(--sm-under,none)"/><path d="M20.500 18.500v-3M27.500 18.500v-3.500M20.500 30.500v3M27.500 30.500v3.500M24 21v3.500l2.500 1.500"/>';
const PALM = 'M3 28q3 13 17 13h12q11 0 13-13M11 33q2 3 6 3M37 33q-2 3-6 3';
const VIEWS = {
  hero: '<g transform="rotate(16 24 24)"><path d="M17.500 13V4h13v9M17.500 34.500V44h13v-9.500"/><ellipse cx="24" cy="23" rx="12.500" ry="11"/><path d="M11.500 23v3.500a12.500 11 0 0 0 25 0V23M24 16.500V23l4.500 2.500"/></g>',
  front: `<path d="${BAND}"/>${CASE}${HANDS}`,
  side: `${EDGE}<path d="${DROP}"/><circle cx="24" cy="24.500" r="2.200"/>`,
  back: `<path d="${BAND}"/>${CASE}<circle cx="24" cy="24" r="8"/><path d="M24 11v3M24 34v3M11 24h3M34 24h3"/>`,
  clasp: '<path d="M17 3v11h14V3M17 45V34h14v11M14.500 14h19v20h-19zM14.500 24h19M22 28.500h4"/>',
  bracelet: '<path d="M14 3h20v10H14zM14 13h20v11H14zM14 24h20v11H14zM14 35h20v10H14zM20.500 3v42M27.500 3v42"/>',
  side9: `${EDGE}<path d="${DROP}"/>`,
  side3: `${EDGE}<path d="${DROP}"/><circle cx="24" cy="24.500" r="2.200"/>`,
  from12: '<path d="M9 21h30l-3 7H12zM14 21q10-5.500 20 0M17 28v15h14V28M39 23h3v3h-4"/>',
  from6: '<path d="M9 21h30l-3 7H12zM14 21q10-5.500 20 0M17 28v15h14V28M9 23H6v3h4M20 33h8v6h-8z"/>',
  wearer: `${ARM}${WORN}`,
  far: '<path d="M3 5h42v38H3zM3 5l9 8h24l9-8M12 13v14M36 13v14"/><path d="M3 31q12-1 21 1t21 1M3 39q12-1.500 21 0t21 1"/><circle cx="24" cy="35.500" r="3.800" fill="var(--sm-under,none)"/>',
  above: `<path d="M2 15.500h44M2 33.500h44M24 2v7M21 6.500L24 9.500l3-3"/><circle cx="24" cy="24.500" r="6.500" fill="var(--sm-under,none)"/><path d="M24 21v3.500l2.500 1.500"/>`,
  lift: '<path d="M2 24h44M2 42h44"/><path d="M15 17.500h18l-1.500 5h-15zM18 17.500q6-3.500 12 0M15.500 21q-3 1.500-3.500 3M32.500 21q3 1.500 3.500 3"/>',
  cuff: `${ARM}<path d="M2 10.500q9 2 17 2v23.500q-8 0-17 2M14.500 12.500v23.500"/><path d="M19 18.500a6.500 6.500 0 0 1 0 12"/>`,
  hand: `<path d="${PALM}"/><circle cx="24" cy="21" r="9"/><path d="M19.500 13V7.500h9V13M24 16v5l3.500 2"/>`,
  handback: `<path d="${PALM}"/><circle cx="24" cy="21" r="9"/><circle cx="24" cy="21" r="5"/><path d="M19.500 13V7.500h9V13"/>`,
};

/** A button with a drawing over its name. name: what a screen reader hears, when the words alone are too short. */
export function tile(inside, words, act, name) {
  const b = make('button', 'sm-tile'); b.type = 'button';
  b.innerHTML = inside; b.append(make('span', '', words));
  if (name && name !== words) { b.setAttribute('aria-label', name); b.title = name; }
  b.addEventListener('click', () => act(b));
  return b;
}
/** The tiles for places to look from: list is [[id, words, picture]] (picture: a name in VIEWS, the id's own without it), act is called with the id of the one pressed. set(id) marks the one in use. */
export function viewTiles(list, act) {
  const el = make('div', 'sm-grid'), all = list.map(([id, words, picture = id]) => [id, tile(drawing(VIEWS[picture] || VIEWS.front, 40, 48), words, () => act(id))]);
  el.style.setProperty('--cols', list.length > 6 ? 4 : 3); el.append(...all.map(([, b]) => b));
  return { el, set(now) { for (const [id, b] of all) b.setAttribute('aria-pressed', String(id === now)); } };
}
// A movement from behind with its rotor: hanging by its weight; turned up, so that the balance shows; and gone.
const BALANCE = '<circle cx="24" cy="31.500" r="6"/><path d="M18 31.500h12M24 30.500v2"/>', HALF = 'M8.500 24a15.500 15.500 0 0 1 31 0h-10a5.500 5.500 0 0 0-11 0z';
const ROTORS = {
  free: `<circle cx="24" cy="24" r="19.500"/><g transform="rotate(200 24 24)"><path d="${HALF}" fill="currentColor"/></g><circle cx="24" cy="24" r="2"/>`,
  clear: `<circle cx="24" cy="24" r="19.500"/><path d="${HALF}" fill="currentColor"/><circle cx="24" cy="24" r="2"/>${BALANCE}`,
  hidden: `<circle cx="24" cy="24" r="19.500"/>${BALANCE}<circle cx="17" cy="16.500" r="4.500"/><circle cx="31.500" cy="17.500" r="3"/>`,
};
/** How the rotor of an automatic movement stands. act('free' | 'clear' | 'hidden'). set(rotor) marks it from the stage's own words for it (kit/stage.js, `rotor`): none of them for one turned by hand. */
export function rotorTiles(act) {
  const all = [['free', 'Free', 'Rotor free'], ['clear', 'Out of the way', 'Rotor out of the way of the balance'], ['hidden', 'Hidden', 'Rotor hidden']].map(([id, words, name]) => [id, tile(drawing(ROTORS[id], 40, 48), words, () => act(id), name)]);
  const el = make('div', 'sm-grid', ...all.map(([, b]) => b)); el.dataset.rotor = '';
  return { el, set({ way, hides }) {
    el.style.setProperty('--cols', hides ? 3 : 2);
    for (const [id, b] of all) { b.hidden = id === 'hidden' && !hides; b.setAttribute('aria-pressed', String(id === way)); }
  } };
}
/** The two lights by day. act('case') for the jewel box, act('real') for the real room. set(light) marks it, or hides both for any other light. */
export function lightTiles(act) {
  const box = tile(mark('gem', 22), 'Jewel box', () => act('case')), room = tile(mark('window', 22), 'Real room', () => act('real')), el = make('div', 'sm-grid sm-wide', box, room);
  box.title = 'Many small bright lamps in the dark'; room.title = 'Windows and lamps, as at home';
  el.dataset.light = '';
  return { el, set(light) { el.hidden = light !== 'case' && light !== 'real'; box.setAttribute('aria-pressed', String(light === 'case')); room.setAttribute('aria-pressed', String(light === 'real')); } };
}
/** Day and night. act(true) for night. set(true) marks it. */
export function hourTiles(act) {
  const day = tile(mark('sun', 22), 'Day', () => act(false)), night = tile(mark('moon', 22), 'Night', () => act(true));
  night.append(make('kbd', '', 'N')); night.title = 'Night (N)'; night.setAttribute('aria-keyshortcuts', 'N');
  const el = make('div', 'sm-grid sm-wide', day, night); el.dataset.hour = '';
  return { el, set(on) { day.setAttribute('aria-pressed', String(!on)); night.setAttribute('aria-pressed', String(on)); } };
}

/**
 * @param {{ id: string, title: string, button(): HTMLElement, told(): void }} o   button(): what opened it, which has the focus back and says whether it is open; told: it has opened or closed
 * @returns {{ el, title: string, shown: boolean, open(): void, close(back?: boolean): void, section(id: string, name: string, ...kids): object }}
 *        section(): a part of the menu under a heading, after those there are, or in the place of the one with the same id. { el, name(words), now(words), hidden }
 */
export function makeSideMenu({ id, title, button, told }) {
  const x = make('button', 'sm-x', '\u00d7'), body = make('div', 'sm-body'), el = make('div', 'side-menu', make('div', 'sm-head', make('b', '', title), x), body);
  x.type = 'button'; x.setAttribute('aria-label', `Close ${title}`);
  el.id = id; el.hidden = true; el.setAttribute('role', 'group'); el.setAttribute('aria-label', title);
  const api = {
    el, title,
    get shown() { return !el.hidden; },
    open() {
      if (!el.hidden) return;
      el.hidden = false; body.scrollTop = 0; told();
      const to = [...el.querySelectorAll('[aria-pressed="true"]')].find((b) => b.offsetWidth) || [...body.querySelectorAll('button')].find((b) => b.offsetWidth) || x;
      to.focus({ preventScroll: true });
    },
    /** back: the focus goes to the button that opened it. */
    close(back) {
      if (el.hidden) return;
      const held = el.contains(document.activeElement);
      el.hidden = true; told();
      if (back || held) button().focus({ preventScroll: true });
    },
    section(part, name, ...kids) {
      const words = make('b', '', name), now = make('span'), head = make('p', 'sm-h', words, ' ', now), sec = make('div', 'sm-sec', head, ...kids), was = body.querySelector(`:scope>[data-section="${CSS.escape(part)}"]`);
      sec.dataset.section = part; sec.setAttribute('role', 'group'); sec.setAttribute('aria-label', name);
      if (was) was.replaceWith(sec); else body.append(sec);
      return {
        el: sec,
        name(text) { if (words.textContent !== text) { words.textContent = text; sec.setAttribute('aria-label', text); } },
        now(text) { if (now.textContent !== text) now.textContent = text; },
        get hidden() { return sec.hidden; }, set hidden(yes) { if (sec.hidden !== yes) sec.hidden = yes; },
      };
    },
  };
  x.addEventListener('click', () => api.close(true));
  return api;
}
