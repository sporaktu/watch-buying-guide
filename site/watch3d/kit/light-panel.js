// The Light control: which light the wrist is seen in, where it stands, how bright and how warm (docs/watch3d-wrist-view.md, "The light").
// One block that knows nothing of the panel round it: put `el` where it is wanted, and call `tell` when what it shows has changed.
import { LIGHTS, NIGHT, RANGE } from './wrist-light.js';

const WAYS = ['Ahead', 'Ahead, right', 'Right', 'Behind, right', 'Behind', 'Behind, left', 'Left', 'Ahead, left'], WHAT = { sun: 'Sun', moon: 'Moon', lamp: 'Lamp', way: 'Window' };
const wayOf = (w) => WAYS[Math.round(((w % 360) + 360) % 360 / 45) % 8], hours = (m) => (m < 1 ? 'Just now' : m < 60 ? `${m} min` : `${+(m / 60).toFixed(1)} h`);
const word = (n, more, less) => (!n ? 'As it is' : `${Math.abs(n) > 50 ? 'Much' : 'A little'} ${n > 0 ? more : less}`);

/**
 * read() -> { lit: a name in LIGHTS, lights: [the names offered here], stands: [how high, which way], moves, since: minutes in the dark, bright, warm }
 * ask(look, passing): the reader asks for { lit }, { sun: [high, way] or [minutes, 0] }, { bright } or { warm }; passing while a slider is still moving.
 * name: its heading; '' where what it stands in writes one. Returns { el, tell }.
 */
export function makeLightPanel({ read, ask, name = 'Light' }) {
  const make = (tag, cls, ...inside) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
  const el = make('div', 'w3-lights'), now = make('span', 'w3-lights-now'), keys = make('div', 'w3-lights-keys'), buttons = {}, slides = {};
  el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Light');
  el.append(make('div', 'w3-lights-name', ...(name ? [make('b', '', name)] : []), now), keys);
  for (const [id, l] of Object.entries(LIGHTS)) {
    const b = buttons[id] = make('button', '', l.word); b.type = 'button'; b.title = l.said; b.setAttribute('aria-label', `Light: ${l.said}`);
    if (id === NIGHT) { b.title = `${l.said} (N)`; b.setAttribute('aria-keyshortcuts', 'N'); b.append(make('kbd', '', 'N')); }
    b.addEventListener('click', () => ask({ lit: id }, false)); keys.append(b);
  }
  const slide = (id, [min, max], step, put) => {
    const s = make('input', 'w3-slide'), title_ = make('b'), said = make('span'), row = make('label', 'w3-lights-row', make('span', 'w3-lights-name', title_, said), s); let due = 0;
    s.type = 'range'; s.min = min; s.max = max; s.step = step; el.append(row);
    s.addEventListener('input', () => { if (!due) due = requestAnimationFrame(() => { due = 0; ask(put(Number(s.value)), true); }); });      // once a frame at most
    s.addEventListener('change', () => { cancelAnimationFrame(due); due = 0; ask(put(Number(s.value)), false); });
    slides[id] = { row, say(title, value, words) { title_.textContent = title; said.textContent = words; s.setAttribute('aria-label', title); s.setAttribute('aria-valuetext', words); s.value = value; s.style.setProperty('--at', `${(value - min) / (max - min) * 100}%`); } };
  };
  slide('high', RANGE.high, 1, (n) => ({ sun: [n, read().stands[1]] })); slide('way', RANGE.way, 2, (n) => ({ sun: [read().stands[0], n] })); slide('since', RANGE.since, 5, (n) => ({ sun: [n, 0] }));
  slide('bright', RANGE.bright, 5, (n) => ({ bright: n })); slide('warm', RANGE.warm, 5, (n) => ({ warm: n }));
  function tell() {
    const s = read(), what = WHAT[s.moves];
    now.textContent = LIGHTS[s.lit].said;
    for (const id in buttons) { buttons[id].hidden = !s.lights.includes(id); buttons[id].setAttribute('aria-pressed', String(id === s.lit)); }
    slides.high.row.hidden = !what || s.moves === 'way'; slides.way.row.hidden = !what; slides.since.row.hidden = s.moves !== 'since';
    if (what) { slides.high.say(`${what}, how high`, s.stands[0], `${s.stands[0]}\u00b0`); slides.way.say(`${what}, which way`, s.stands[1], wayOf(s.stands[1])); }
    if (s.moves === 'since') slides.since.say('In the dark for', s.since, hours(s.since));
    slides.bright.say('Brightness', s.bright, word(s.bright, 'brighter', 'darker')); slides.warm.say('Warmth', s.warm, word(s.warm, 'warmer', 'cooler'));
  }
  return { el, tell };
}
