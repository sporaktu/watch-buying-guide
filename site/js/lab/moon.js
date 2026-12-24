// The moonphase: a disc with two moons that turns behind a shaped window, and the real moon beside it.
import { LUNATION, GEAR, drift, daysToDrift, moonAge, phaseName, mod } from './logic.js';
import { S, f, put, tick, num, turn, MONTHS } from './kit.js';

const R = 95, M = 50;                                                       // how far the moons are from the middle of the disc, and their size
export default function moon(k, mode) {
  const svg = k.dial('A watch with a moonphase', true);
  const push = k.pusher(svg, 300, () => correct(1));
  S('circle', { r: 208, class: 'l-case' }, svg);
  const g = S('g', { transform: 'translate(0 36)' }, svg);
  const disc = S('g', {}, g); S('circle', { r: 152, class: 'l-night' }, disc);
  for (let i = 0; i < 46; i++) { const a = i * 137.5, r = 24 + (i * 53) % 122; if (Math.min(mod(a, 180), 180 - mod(a, 180)) * r / 57 > 56 || r < 34) S('circle', { cx: f(r * Math.cos(a * Math.PI / 180)), cy: f(r * Math.sin(a * Math.PI / 180)), r: i % 4 ? 1.3 : 2.2, class: 'l-star' }, disc); }
  for (const s of [-1, 1]) { const m = S('g', { transform: `translate(${s * R} 0)` }, disc); S('circle', { r: M, class: 'l-moon' }, m); [[-14, -12, 9], [12, 6, 12], [-8, 20, 6], [18, -18, 5]].forEach(([cx, cy, r]) => S('circle', { cx, cy, r, class: 'l-crater' }, m)); }
  // The dial, with a window cut in it: half a disc, less the two bumps the moons hide behind.
  S('path', { 'fill-rule': 'evenodd', class: 'l-face', d: `M0 -236A200 200 0 1 1 0 164A200 200 0 1 1 0 -236ZM-150 0A150 150 0 0 1 150 0L${R + M} 0A${M} ${M} 0 0 0 ${R - M} 0L${M - R} 0A${M} ${M} 0 0 0 ${-R - M} 0Z` }, g);
  for (let d = 0; d <= 29; d++) { const a = -90 + d / 29.5 * 180; tick(g, a, 154, d % 5 ? 160 : 165, 'l-t'); if (d % 5 === 0 && d) num(g, a, 175, d); }
  const dateT = S('text', { y: 74, class: 'l-n l-clock' }, svg), yearT = S('text', { y: 104, class: 'l-n' }, svg);

  const sc = k.scene(118, 'The real moon tonight'); S('rect', { x: 0, y: 0, width: 472, height: 118, class: 'l-night' }, sc);
  const sky = S('g', { transform: 'translate(120 59)' }, sc); S('circle', { r: 44, class: 'l-dark' }, sky); const lit = S('path', { class: 'l-moon' }, sky);
  const skyT = [0, 1].map(i => S('text', { x: 196, y: 48 + i * 24, class: 'l-n l-left l-onnight' }, sc));

  const pick = k.kinds([['59', '59 teeth'], ['135', '135 teeth']], 'How finely it\'s geared', want => { set(want); });
  const list = k.steps([]);
  const row = k.row(); k.held(row, 'Press the corrector', () => correct(1)); k.button(row, 'Press it to full moon', toFull); k.button(row, 'Set it for me', solve);
  const row2 = k.row(); [['Let a day pass', 1], ['A month', 30], ['A year', 365], ['10 years', 3652]].forEach(([t, n]) => k.button(row2, t, () => pass(n)));
  const out = k.readout();
  const d0 = new Date(), start = Date.UTC(d0.getFullYear(), d0.getMonth(), d0.getDate(), 22);
  let gear = 59, day, pos, setOn = null;                                         // day: days since the model opened. pos: where the disc is, in lunations. setOn: the day it was last put right
  const sinceFull = () => Math.floor(mod(moonAge(start + day * 864e5) - LUNATION / 2, LUNATION));
  function set(want) {
    k.halt(); gear = want === '135' ? 135 : 59; pick(String(gear)); day = 0; setOn = null; pos = mod(moonAge(start) - 11, LUNATION) / LUNATION;
    draw();
  }
  function tell() {
    const n = sinceFull();
    k.say(list, ['The watch has been lying around and its moon is out of step with the real one below.', 'Press the corrector until the moon is full, in the middle of the window.', n ? `The last full moon was ${n} day${n === 1 ? '' : 's'} ago, so press it ${n === 1 ? 'once' : n + ' times'} more, once for each day since.` : 'It\'s full moon today, so that\'s all there is to do.', 'Let some years pass and see how well it keeps up.']);
  }
  const off = () => (mod(pos - moonAge(start + day * 864e5) / LUNATION + .5, 1) - .5) * LUNATION;
  const step = n => { pos += n / GEAR[gear]; };
  const settle = () => { setOn = Math.abs(off()) <= 1.3 ? day : null; draw(); };
  function correct(n) { if (k.busy()) return; push.dip(); step(n); settle(); }
  function run(n, ms, end) { let i = 0; k.glide(ms, x => { while (i < Math.round(n * x)) { i++; step(1); } draw(); }, end || settle); }
  const toFullN = () => Math.round(mod(.5 - pos, 1) * GEAR[gear]) % 30;
  function toFull() { if (k.busy()) return; run(toFullN(), 900); }
  function solve() { if (k.busy()) return; run(toFullN(), 900, () => { pos = Math.floor(pos) + .5; const n = sinceFull(); if (n) run(n, 1100); else settle(); }); }
  function pass(n) { if (k.busy()) return; let i = 0; k.glide(n > 1 ? 1600 : 500, x => { const go = Math.round(n * x) - i; i += go; day += go; step(go); draw(); }, draw); }
  function draw() {
    turn(disc, (mod(pos, 2) * 180) + 0);
    const now = new Date(start + day * 864e5), age = moonAge(+now), ph = age / LUNATION, wax = ph < .5, c = Math.cos(ph * 2 * Math.PI) * 44;
    put(dateT, `${MONTHS[now.getUTCMonth()].slice(0, 3)} ${now.getUTCDate()}`); put(yearT, String(now.getUTCFullYear()));
    // The lit part grows from the right, as you see it north of the equator.
    lit.setAttribute('d', `M0 -44A44 44 0 0 ${wax ? 1 : 0} 0 44A${f(Math.abs(c))} 44 0 0 ${(c > 0) === wax ? 0 : 1} 0 -44Z`);
    put(skyT[0], 'The real moon'); put(skyT[1], `${phaseName(age)}, ${Math.round(age)} days old`);
    if (k.busy()) return;
    tell();
    const o = off(), a = Math.abs(o), ran = setOn == null ? 0 : day - setOn, y = Math.round(ran / 365.25) || 1, years = daysToDrift(gear) / 365.25;
    const how = gear === 59 ? 'With 59 teeth for two moons, the watch takes 29½ days a moon. The real one takes 44 minutes longer, so the watch is a day out after about two years and eight months.' : `With 135 teeth it takes about ${Math.round(years)} years to be a day out.`;
    put(out, setOn == null && a > 1.3 ? `The watch's moon is about ${Math.round(a)} days ${o < 0 ? 'behind' : 'ahead of'} the real one.` : ran > 300 ? `After ${y} year${y === 1 ? '' : 's'} the gearing has drifted by ${Math.abs(drift(gear, ran)).toFixed(gear === 59 ? 1 : 2)} days. ${how}` : 'The watch and the real moon agree. ' + how);
  }
  set(mode);
  return { mode: set };
}
