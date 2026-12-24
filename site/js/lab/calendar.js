// Calendars that show the day, date and month: complete, annual and perpetual, which differ in how long they think a month is.
import { monthDays, watchDays, watchNext, realNext, behind, same } from './logic.js';
import { S, put, num, hand, arrow, turn, DAYS, MONTHS } from './kit.js';

const KNOWS = {
  complete: 'A complete (or triple) calendar shows the day, date and month but gives every month 31 days. You put it right after each short month, five times a year.',
  annual: 'An annual calendar knows which months have 30 days. It gives February more days than it has, so you put it right once a year, on March 1.',
  perpetual: 'A perpetual calendar knows February and leap years too. If you keep it running, it needs nothing from you until March 1, 2100, because 2100 skips its leap year.',
};
const name = at => `${MONTHS[at.m]} ${at.d}`;
export default function calendar(k, mode) {
  const svg = k.dial('A watch that shows the day, date and month', true), push = k.pusher(svg, 300, () => fix());
  let dayT, monT, dateH;
  const w = k.watch(svg, { hours: 80, minutes: 120, over: g => {
    [[-58, 'day'], [6, 'mon']].forEach(([x, key]) => { S('rect', { x, y: -82, width: 52, height: 30, class: 'l-sub' }, g); const t = S('text', { x: x + 26, y: -66, class: 'l-n l-date' }, g); if (key === 'day') dayT = t; else monT = t; });
    for (let d = 1; d <= 31; d++) num(g, (d - 1) * 360 / 31, 167, d, 'l-s');
    dateH = S('g', {}, g); hand(dateH, 24, 132, 'l-sec'); arrow(dateH, 0, 153, 22, 'l-redf');
  } });
  w.marks.setAttribute('transform', 'scale(.72)'); w.time(610);

  // A year at a glance: how long each month is, how long the watch thinks it is, and a mark where you had to step in.
  const sc = k.scene(112, 'The twelve months, with a mark where the watch needed correcting');
  const cols = MONTHS.map((m, i) => { const x = 8 + i * 38; const box = S('rect', { x, y: 24, width: 38, height: 58, class: 'l-ring' }, sc); S('text', { x: x + 19, y: 40, class: 'l-n l-strong' }, sc, m.slice(0, 3)); const n = S('text', { x: x + 19, y: 64, class: 'l-n' }, sc), dot = S('circle', { cx: x + 19, cy: 96, r: 7, class: 'l-redf', visibility: 'hidden' }, sc); return { box, n, dot }; });
  const title = S('text', { x: 236, y: 10, class: 'l-n' }, sc);

  const pick = k.kinds([['complete', 'Complete'], ['annual', 'Annual'], ['perpetual', 'Perpetual']], 'Kind of calendar', set);
  const list = k.steps(['Press Next day and go from February into March.', 'If the watch is wrong, press the corrector until it agrees.', 'Run a whole year and count the red dots. I do the correcting for you.', 'Skip to February 2100.']);
  const row = k.row(); k.button(row, 'Next day', () => { if (!k.busy()) { next(); draw(); } }); const fixB = k.button(row, 'Press the corrector', () => fix());
  const row2 = k.row(); k.button(row2, 'Run a year', year); k.button(row2, 'Skip to February 2100', () => { if (k.busy()) return; begin({ y: 2100, m: 1, d: 27 }); draw(); }); k.button(row2, 'Start over', () => { if (!k.busy()) set(kind); });
  const out = k.readout(), about = k.para('');
  let kind = 'complete', real, shown, fixes, ran, late;
  function begin(at) { real = { ...at }; shown = { ...at }; fixes = []; ran = false; late = 0; }
  function set(want) { k.halt(); kind = KNOWS[want] ? want : 'complete'; pick(kind); put(about, KNOWS[kind]); begin({ y: 2027, m: 1, d: 27 }); draw(); }
  // A month gets its dot when it puts the watch further out than it was.
  function next() { const was = behind(kind, shown, real); real = realNext(real); shown = watchNext(kind, shown); if (real.d === 1 && behind(kind, shown, real) > was) note(); }
  const note = () => { const m = (real.m + 11) % 12; if (!fixes.includes(m)) fixes.push(m); };
  function fix() {
    if (k.busy()) return; push.dip();
    if (same(real, shown)) { put(out, 'It\'s already right. Leave it alone.'); return; }
    shown = watchNext(kind, shown); draw();
  }
  function year() {
    if (k.busy()) return;
    if (!same(real, shown)) shown = { ...real };
    fixes = []; let i = 0;
    k.glide(3200, x => { while (i < Math.round(365 * x)) { i++; next(); if (!same(real, shown)) shown = { ...real }; } draw(); }, () => { ran = true; draw(); ran = false; });
  }
  function draw() {
    const wd = new Date(Date.UTC(real.y, real.m, real.d)).getUTCDay();
    put(dayT, DAYS[wd].slice(0, 3).toUpperCase()); put(monT, MONTHS[shown.m].slice(0, 3).toUpperCase()); turn(dateH, (shown.d - 1) * 360 / 31);
    put(title, `${real.y}: the days this watch gives each month`);
    cols.forEach((c, m) => { put(c.n, String(watchDays(kind, real.y, m))); c.n.classList.toggle('l-redt', watchDays(kind, real.y, m) !== monthDays(real.y, m)); c.box.classList.toggle('l-now', m === real.m); c.dot.setAttribute('visibility', fixes.includes(m) ? 'visible' : 'hidden'); });
    const n = behind(kind, shown, real); fixB.classList.toggle('l-due', n > 0 && !k.busy());
    if (k.busy()) return;
    put(out, ran ? `That's a year, up to ${name(real)}, ${real.y}. The watch needed correcting ${fixes.length === 0 ? 'zero times' : fixes.length === 1 ? 'once, after February' : fixes.length + ' times, after ' + fixes.sort((a, b) => a - b).map(m => MONTHS[m]).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`
      : n ? `It's ${name(real)}, ${real.y}. The watch says ${name(shown)}, so it needs ${n} press${n === 1 ? '' : 'es'} of the corrector.` : `It's ${name(real)}, ${real.y}, and the watch agrees.`);
  }
  set(mode);
  return { mode: set };
}
