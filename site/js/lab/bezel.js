// Bezels that turn: a dive bezel, a countdown bezel, one with a single mark, and a compass bezel.
import { mod } from './logic.js';
import { S, put, tick, num, band, hand, arrow, turn, at, clock } from './kit.js';

const KINDS = [['dive', 'Dive (counts up)'], ['countdown', 'Countdown'], ['marker', 'Single mark'], ['compass', 'Compass']];
const WONT = 'It won\'t go that way. A dive bezel only turns counterclockwise, so a knock can only make it show more time gone, never less.';
const STEPS = {
  dive: ['Turn the bezel so the red triangle meets the minute hand, or press Set it for me.', 'Let some time pass.', 'The number at the minute hand is the minutes gone. Then try turning the bezel clockwise.'],
  countdown: ['Turn the bezel so the minutes you have (try 25) sit at the minute hand, or press Set it for me.', 'Let some time pass.', 'The number at the minute hand is the minutes left. When the hand reaches the red triangle, time\'s up.'],
  marker: ['You\'ve paid for 40 minutes of parking. Turn the bezel so the red mark is 40 minutes ahead of the minute hand, or press Set it for me.', 'Let some time pass.', 'When the minute hand reaches the mark, you\'re due back.'],
  compass: ['Hold the watch flat and turn yourself until the hour hand points at the sun.', 'South is halfway between the hour hand and 12 (or 1 during daylight saving time). That\'s the dashed line.', 'Turn the bezel so S sits there. The other letters now show north, east and west.'],
};

export default function bezel(k, mode) {
  const { dial, button, draggable, me } = k;
  const svg = dial('A watch with a rotating bezel');
  S('circle', { r: 208, class: 'l-case' }, svg);
  const ringG = S('g', { class: 'l-turn' }, svg);
  S('circle', { r: 160, class: 'l-face' }, svg);
  for (let m = 0; m < 60; m++) tick(svg, m * 6, m % 5 ? 150 : 138, 157, m % 5 ? 'l-t' : 'l-t3');
  const south = S('g', { visibility: 'hidden' }, svg); S('line', { x1: 0, y1: 0, x2: 0, y2: -158, class: 'l-cursor l-set' }, south);
  const sun = S('g', { visibility: 'hidden' }, svg); S('circle', { cy: -116, r: 12, class: 'l-sun' }, sun);
  for (let i = 0; i < 8; i++) { const [x, y] = at(i * 45, 1); S('line', { x1: x * 15, y1: -116 + y * 15, x2: x * 20, y2: -116 + y * 20, class: 'l-t2' }, sun); }
  const hr = hand(svg, 14, 92, 'l-hour'), mn = hand(svg, 16, 142, 'l-min'); S('circle', { r: 7, class: 'l-inkf' }, svg);

  const pick = k.kinds(KINDS, 'Kind of bezel', set), list = k.steps([]);
  // b: how far the bezel is turned, in degrees. t: minutes since midnight. due: when a countdown runs out
  let kind = 'dive', b = 0, t = 610, note = '', fresh = true, due = null, dst = false, since = 610;
  k.head('Turn the bezel');
  const row = k.row(), turns = [['Counterclockwise 5 min', -30], ['Counterclockwise 1 min', -6], ['Clockwise 1 min', 6], ['Clockwise 5 min', 30]].map(([w, d]) => button(row, w, () => nudge(d)));
  const row2 = k.row();
  button(row2, 'Set it for me', () => { if (k.busy()) return; b = ({ dive: 0, countdown: 150, marker: 240, compass: 0 })[kind] + (kind === 'compass' ? southAt() + 180 : handAt()); note = ''; fresh = false; mark(); draw(); });
  const passB = button(row2, '', () => pass(kind === 'compass' ? 60 : kind === 'marker' ? 10 : 5));
  const dstB = button(row2, 'Daylight saving time', () => { dst = !dst; dstB.setAttribute('aria-pressed', dst); draw(); });
  const out = k.readout();

  const handAt = () => mod(t, 60) * 6, hourAt = () => mod(t, 720) / 2;
  // Halfway between the hour hand and 12, taken the short way round between 6 am and 6 pm.
  const southAt = () => { const noon = dst ? 13 * 60 : 720; return (dst ? 30 : 0) + (mod(t, 1440) - noon) / 4; };
  const off = () => mod(b - (southAt() + 180) + 180, 360) - 180;
  const mark = () => { since = t; due = kind === 'countdown' || kind === 'marker' ? t + mod(b - handAt(), 360) / 6 : null; };
  function nudge(d) { if (d > 0 && kind === 'dive') { note = WONT; draw(); return; } b = Math.round((b + d) / 6) * 6; note = ''; fresh = false; mark(); draw(); }
  function set(want) {
    k.halt();
    kind = STEPS[want] ? want : 'dive'; pick(kind); k.say(list, STEPS[kind]);
    ringG.textContent = ''; band(ringG, 160, 206, 'l-ring');
    if (kind === 'compass') {
      for (let a = 0; a < 360; a += 15) if (a % 90) tick(ringG, a, a % 45 ? 176 : 170, 192, 'l-t2');
      ['N', 'E', 'S', 'W'].forEach((c, i) => num(ringG, i * 90, 184, c, c === 'N' ? 'l-point l-redt' : 'l-point').setAttribute('transform', `rotate(${i * 90} ${at(i * 90, 184).join(' ')})`));
    } else if (kind === 'marker') {
      for (let a = 0; a < 360; a += 5) tick(ringG, a, 196, 206, 'l-t'); arrow(ringG, 0, 200, 34, 'l-redf');
    } else {
      const down = kind === 'countdown'; arrow(ringG, 0, 200, 24, 'l-redf');
      for (let m = 1; m < 60; m++) { const a = down ? -m * 6 : m * 6; if (m % 10 === 0) num(ringG, a, 184, m); else if (m % 5 === 0 || (!down && m < 15)) tick(ringG, a, m % 5 ? 172 : 176, m % 5 ? 196 : 192, m % 5 ? 'l-t' : 'l-t2'); }
    }
    const com = kind === 'compass';
    sun.setAttribute('visibility', com ? 'visible' : 'hidden'); south.setAttribute('visibility', com ? 'visible' : 'hidden');
    dstB.hidden = !com; dstB.setAttribute('aria-pressed', dst);
    turns.forEach((x, i) => put(x, (i < 2 ? 'Counterclockwise ' : 'Clockwise ') + (com ? ['30°', '6°', '6°', '30°'] : ['5 min', '1 min', '1 min', '5 min'])[i]));
    put(passB, com ? 'Let an hour pass' : kind === 'marker' ? 'Let 10 minutes pass' : 'Let 5 minutes pass');
    b = 0; t = since = com ? 16 * 60 : 610; note = ''; fresh = true; due = null; draw();
  }
  const mins = n => `${n} minute${n === 1 ? '' : 's'}`;
  function draw() {
    turn(ringG, b); turn(mn, handAt()); turn(hr, hourAt()); turn(sun, hourAt()); turn(south, southAt());
    if (k.busy()) return;                                                   // while time is passing, the words wait for the last frame
    const n = Math.round(mod(kind === 'dive' ? handAt() - b : b - handAt(), 360) / 6) % 60, late = due == null ? 0 : Math.round(t - due);
    let say;
    if (note) say = note;
    else if (kind === 'compass') say = Math.abs(off()) < 4 ? `It's ${clock(t)} and S is on the dashed line. North is the other way, at the N.` : `It's ${clock(t)}. The dashed line is south. ${fresh ? 'Turn the bezel until S is on it.' : `S is ${Math.round(Math.abs(off()))}° off it.`}`;
    else if (late > 0) say = kind === 'marker' ? `You were due back ${mins(late)} ago.` : `Time was up ${mins(late)} ago. The minute hand has gone past the red triangle.`;
    else if (kind === 'marker') say = fresh ? 'Start by turning the red mark to where the minute hand will be in 40 minutes.' : n ? `The minute hand has ${mins(n)} to go before it reaches the mark.` : 'The minute hand is at the mark. You\'re due back.';
    else if (kind === 'countdown') say = fresh ? 'Start by turning the bezel until 25 sits at the minute hand.' : n ? `The minute hand points at ${n} on the bezel: ${mins(n)} left.` : 'The minute hand is at the red triangle. Time\'s up.';
    else say = fresh ? 'Start by turning the bezel until the red triangle meets the minute hand.' : t - since >= 60 ? 'You set the bezel more than an hour ago. It only counts to 60 minutes and then starts again.' : n ? `The minute hand points at ${n} on the bezel: ${mins(n)} since you set it.` : 'The red triangle is at the minute hand. Now let some time pass.';
    put(out, say);
  }
  function pass(m) {
    if (k.busy()) return;                                                   // one stretch of time at a time
    const from = t; note = '';
    if (kind === 'compass' && from >= 18 * 60) { t = 7 * 60; draw(); return; }   // the sun is down, so on to the next morning
    k.glide(900, x => { t = from + m * x; draw(); }, draw);
  }
  let push = 0;                                                             // how far a drag has leaned on a dive bezel the wrong way; a wobble doesn't count
  draggable(ringG, svg, d => {
    if (kind === 'dive') { push = Math.max(-4, Math.min(8, push + d)); if (d > 0) { if (push > 4 && note !== WONT) { note = WONT; draw(); } return; } }
    b += d; fresh = false; if (kind !== 'dive' || push < 0) note = ''; mark(); draw();
  }, () => { push = 0; if (kind !== 'compass') b = Math.round(b / 6) * 6; mark(); draw(); });
  set(mode);
  return { mode: set };
}
