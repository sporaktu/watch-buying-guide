// A slide rule: a times table set by turning the outer ring, with six sums each worked in three steps (what you know, set it,
// read it).
import { mod } from './logic.js';
import { S, H, f, put, still, tick, num, band, arrow, turn } from './kit.js';

// Both rings carry the same scale: one turn for each factor of ten, so 10 and 100 share a mark. The fixed inner ring has
// its 60 at the top, where the speed arrow is.
const L60 = Math.log10(60);
const where = v => 360 * (Math.log10(v) - L60);                          // the angle of a number on the inner ring
const reading = deg => Math.pow(10, mod(deg / 360 + L60, 1) + 1);        // the number at an angle on the inner ring, 10 up to 100
const show = v => { const s = +v.toPrecision(3); return String(s >= 100 ? 10 : s); };
// The distance marks on the inner ring, spaced as 1 nautical mile : 1.1508 miles : 1.852 km.
const NAUT = 33, STAT = 33 * 1.15078, KM = 33 * 1.852;

function scale(g, r, out, labelR, cls, red10) {
  for (let i = 20; i < 200; i++) {                                        // half units up to 20, whole units after that
    const v = i / 2; if (v >= 20 && i % 2) continue;
    const whole = !(i % 2), named = whole && (v <= 20 || v % 5 === 0);
    tick(g, where(v), r, r + out * (named ? 12 : whole ? 8 : 5), 'l-t');
    if (named) { const t = num(g, where(v), labelR, v, cls + (red10 && v === 10 ? ' l-redt' : '')); t.setAttribute('transform', `rotate(${f(where(v))} ${t.getAttribute('x')} ${t.getAttribute('y')})`); }   // numbers stand on the scale, feet towards the centre
  }
}

export default function slideRule(k) {
  const { side, dial, slider, button, draggable, kick, me } = k;
  const svg = dial('A slide rule: a turning outer ring of numbers around a fixed inner ring');
  S('circle', { r: 208, class: 'l-case' }, svg);
  const outer = S('g', { class: 'l-turn' }, svg);
  band(outer, 150, 206, 'l-ring');
  for (let d = 0; d < 360; d += 5) tick(outer, d, 200, 206, 'l-t');     // the grip, so the turning shows
  scale(outer, 150, 1, 176, '');
  S('circle', { r: 150, class: 'l-face' }, svg);
  scale(svg, 150, -1, 124, 'l-s', true);
  S('circle', { r: 104, class: 'l-well' }, svg);
  // The marks on the fixed ring: the speed arrow at 60, the unit mark at 10 and the three distance marks.
  arrow(svg, 0, 150, 11, 'l-inkf'); num(svg, -7, 111, 'MPH', 'l-tag');
  arrow(svg, where(10), 150, 11, 'l-redf');
  [[NAUT, 'NAUT', 0], [STAT, 'STAT', 0], [KM, 'KM', 6]].forEach(([v, t, nudge]) => { arrow(svg, where(v), 150, 9, 'l-redf'); num(svg, where(v) + nudge, 111, t, 'l-tag l-redt'); });
  // Two lines across the rings: dashed blue where a sum's known pair was set, and red where the answer is read. Each
  // has a gap at both rows of numbers, so it frames the pair it is on and doesn't cross them out.
  const across = 'M0-104V-114M0-134V-166M0-186V-206';
  const setLine = S('path', { d: across, fill: 'none', class: 'l-cursor l-set', visibility: 'hidden' }, svg);
  const line = S('path', { d: across, fill: 'none', class: 'l-cursor' }, svg);
  const capEl = S('text', { x: 0, y: -22, class: 'l-n l-small' }, svg);
  const ratioEl = S('text', { x: 0, y: 14, class: 'l-n l-big' }, svg);

  H('h3', '', side, 'See it do the math');
  const sums = H('div', 'lab-btns', side);
  const out = H('div', 'lab-out', side); out.setAttribute('aria-live', 'polite');
  const pair = H('p', 'lab-read', out), tale = H('div', '', out);
  H('h3', '', side, 'Now try it yourself');
  const rotIn = slider(side, 'Turn the outer ring', 360, 0.1, v => { rot = v; loose(); });
  const curIn = slider(side, 'Move the red line', 360, 0.1, v => { cur = v; roam(); });
  const { note } = k;
  note('Why does this work?', 'On a regular ruler, equal steps add the same amount, so 1 to 2 is as far as 2 to 3. On these rings, equal steps multiply by the same amount, so 10 to 20 is as far as 20 to 40, or 40 to 80. That\'s why the numbers bunch up as they climb. Turn the ring and you multiply every number on it by the same amount, which is how one setting gives you the whole table.');
  note('Where does the decimal point go?', 'The rings only run from 10 up to 100 and then start again, so each number also stands for itself with the decimal point moved. A 12 can be 1.2, 12, 120 or 1,200. The dial gives you the digits and you supply the size, which is nearly always obvious. In 45 minutes on the highway you cover 90 km, not 9 or 900.');
  note('What are the marks for?', 'The small ticks fill in between the printed numbers, like on a ruler. The tick between 12 and 13 is 12.5, and the four ticks between 25 and 30 are 26 to 29. The red 10 on the inner ring is the "one." Put 11 beside it and you\'ve said 11 for every 10, or 1.1 for every 1. Percentages go there too. With 15 beside the red 10, the outer ring is 15% of the inner ring, so 80 is beside 12. The arrow marked MPH is the inner ring\'s 60. A speed is a distance every 60 minutes, so put a speed beside it and the inner ring becomes minutes. NAUT, STAT and KM are nautical miles, regular miles and kilometers. Put a distance at one of them and read it in the other units at the other two.');

  const HINT = 'Drag the outer ring, or use the sliders, to set your own pair. Click the dial to move the red line.';
  // Each sum puts a number on the outer ring (a) beside one on the inner ring (b), then moves the red line (to c). Its
  // three steps are what you know, how to set it and where to read the answer. A sum the "times" reading says nothing
  // useful about has its own words for the middle of the dial, and names the mark its answer is read at.
  const SUMS = [
    { name: 'Double it', a: 20, b: 10, c: where(25), steps: [
      'Double 10 is 20.',
      'The 20 on the outer ring goes beside the red 10 on the inner ring, at the dashed blue line. That one move doubles every number on the dial.',
      'Find any number on the inner ring and its double is beside it on the outer ring. The red line is on 25, and the outer ring reads 50 there. Move the red line to try others.'] },
    { name: '50 euros in dollars', a: 11, b: 10, c: where(50), steps: [
      '10 euros is 11 dollars, at a rate of 1.10 dollars to the euro.',
      'The 11 on the outer ring goes beside the red 10 on the inner ring. The inner ring is now euros and the outer ring is dollars, all the way around.',
      'Find 50 euros on the inner ring. The outer ring reads 55 beside it, so 55 dollars.'] },
    { name: '7 × 8', a: 70, b: 10, c: where(80), steps: [
      'One 7 is 7. The rings start at 10, so the red 10 stands for 1, 70 stands for 7 and 80 stands for 8.',
      'The 70 on the outer ring goes beside the red 10 on the inner ring. The dial is now the 7 times table.',
      'Find 8 on the inner ring, printed as 80. The outer ring reads 56 beside it, and 7 × 8 is 56.'] },
    { name: '45 minutes at 120 km/h', a: 12, b: 60, c: where(45), steps: [
      '120 km/h means 120 km every 60 minutes.',
      'The rings have no 120, so 12 stands for it. The 12 on the outer ring goes beside the 60 on the inner ring, which is marked with the MPH arrow because 60 minutes is an hour. The inner ring is now minutes and the outer ring is distance.',
      'Find 45 minutes on the inner ring. The outer ring reads 90 beside it, so 90 km.'] },
    { name: 'How long for 200 km?', a: 12, b: 60, c: where(10), steps: [
      'Still 120 km every 60 minutes.',
      'Same setting as before, with the 12 on the outer ring beside the 60 on the inner ring.',
      'This time start from the outer ring, which is distance. Find 20, standing for 200 km. The inner ring reads 10 beside it, standing for 100 minutes, or 1 hour 40. Going from the inner ring to the outer one multiplies, so coming back the other way divides.'] },
    { name: '100 miles in km', a: 10, b: STAT, c: where(KM), centre: ['100 miles is', '161 km'], mark: 'KM', steps: [
      'This one works differently. The red STAT and KM marks on the inner ring are printed the right distance apart to turn miles into kilometers.',
      'The 10 on the outer ring, standing for 100 miles, goes at the STAT mark.',
      'Look at the KM mark. The outer ring reads about 16.1 there, so 161 km. The NAUT mark shows the same distance in nautical miles.'] }
  ];
  SUMS.forEach(s => button(sums, s.name, () => glide(s)));

  // sum: the sum on show, until the ring is turned by hand. asked: the red line is still where the sum put it.
  let rot = 0, cur = where(25), sum = null, asked = false, told, endRot = 0;
  function draw() {
    turn(outer, rot); turn(line, cur);
    rotIn.value = f(mod(rot, 360)); curIn.value = f(mod(cur, 360));
    let m = +Math.pow(10, mod(-rot / 360, 1)).toPrecision(3); if (m >= 10) m = 1;   // every outer number is this many times the inner one beside it
    const own = sum && !me.frame && sum.centre;
    capEl.textContent = own ? own[0] : 'outer = inner'; ratioEl.textContent = own ? own[1] : '× ' + m;
    setLine.setAttribute('visibility', sum ? 'visible' : 'hidden'); if (sum) turn(setLine, where(sum.b));
    if (told !== sum) {                                                   // the steps change only with the sum, so they are announced once
      told = sum; tale.textContent = '';
      if (sum) { const ol = H('ol', 'lab-steps', tale); sum.steps.forEach((t, n) => { const li = H('li', '', ol); H('b', '', li, ['You know: ', 'Set it: ', 'Read it: '][n]); li.appendChild(document.createTextNode(t)); }); }
      else H('p', '', tale, HINT);
    }
    if (me.frame) return;                                                 // mid-glide: the reading waits for the last frame
    const i = +show(reading(cur)), o = +show(reading(cur - rot));
    if (sum && asked) return put(pair, sum.mark ? `At the red line, on the ${sum.mark} mark: outer ${o}` : `At the red line: inner ${i}, outer ${o}`);
    // Away from a sum's own answer, the reading says the sum it is doing. Part of the outer ring has always started
    // again from 10, and there its number stands for ten times what is printed. The answer given is the ring's own.
    const p = +(i * m).toPrecision(3), again = Math.abs(Math.log10(p / o)) > .5, full = again ? +(o * 10).toPrecision(3) : o;
    put(pair, `At the red line: inner ${i} is beside outer ${o}. ${i} × ${m} ${Math.abs(p - full) < 1e-6 ? '=' : 'is about'} ${full}${again ? `, which the ring shows as ${o}` : ''}.`);
  }
  const loose = () => { sum = null; me.frame = null; draw(); };           // the ring was turned by hand, so the sum's setting is gone
  const roam = () => { if (me.frame && sum) rot = endRot; asked = false; me.frame = null; draw(); };   // the red line was moved by hand: the setting still holds
  // Work a sum: turn the ring to its setting by the shorter way round, then move the red line to the answer.
  function glide(s, now) {
    const r0 = rot, c0 = cur, dr = mod(where(s.b) - where(s.a) - r0 + 180, 360) - 180, dc = mod(s.c - c0 + 180, 360) - 180;
    sum = s; asked = true; endRot = r0 + dr;
    if (still || now) { rot = endRot; cur = c0 + dc; me.frame = null; draw(); return; }
    const T1 = Math.abs(dr) < .05 ? 0 : 700, T2 = Math.abs(dc) < .05 ? 0 : 600, ease = k => k * k * (3 - 2 * k);
    let t0 = 0;
    me.frame = now => {
      t0 = t0 || now; const t = now - t0;
      rot = r0 + dr * (T1 ? ease(Math.min(1, t / T1)) : 1); cur = c0 + dc * (T2 ? ease(Math.min(1, Math.max(0, (t - T1) / T2))) : 1);
      if (t >= T1 + T2) me.frame = null;
      draw();
    };
    kick();
  }
  draggable(outer, svg, d => { rot += d; loose(); });
  // A tap on the face moves the red line there.
  svg.addEventListener('click', e => { if (outer.contains(e.target)) return; const b = svg.getBoundingClientRect(); cur = Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)) * 180 / Math.PI + 90; roam(); });
  glide(SUMS[0], true);
}
