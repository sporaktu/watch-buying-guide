// A second time zone, four ways: a jumping hour hand with a 24-hour hand (true or flyer GMT), a 24-hour hand set on its own
// (caller GMT), a jumping hour hand alone, and a 12-hour bezel.
import { mod } from './logic.js';
import { S, put, tick, num, band, hand, arrow, turn, nth, DAYS } from './kit.js';

const KINDS = [['jump', 'True (flyer) GMT'], ['caller', 'Caller GMT'], ['local', 'Jumping hour only'], ['hours', '12-hour bezel']];
const STEPS = {
  jump: ['The watch starts on your own time, on both hands.', 'You\'ve landed somewhere else. Jump the hour hand forward or back to local time. The minutes don\'t stop, and the date follows.', 'Read home time off the yellow hand and the 24-hour bezel.', 'For a third time zone, turn the bezel by the hours it is from home.'],
  caller: ['The crown\'s middle position moves the yellow hand on its own, an hour at a time.', 'Set it to the place you want to keep an eye on.', 'Now try traveling. The hour hand won\'t jump, so you have to pull the crown all the way out and set every hand forward. The yellow one goes along and has to be put back.'],
  local: ['There\'s no fourth hand here, only an hour hand that jumps.', 'Jump it when you land or when the clocks change. The minutes and seconds keep running, so the watch stays exact.', 'Take it past midnight and the date changes, in either direction.'],
  hours: ['It\'s about 3 o\'clock at home and 8 o\'clock in London. Turn the bezel until its 8 is at the hour hand, or press Set it for London.', 'Leave the bezel alone and let time pass.', 'The hour hand now gives your time on the dial and London\'s on the bezel. You have to remember which is morning and which is evening.'],
};
const HOUR = 3600000;

export default function gmt(k, mode) {
  const { dial, button, draggable } = k;
  const svg = dial('A watch that shows a second time zone');
  S('circle', { r: 208, class: 'l-case' }, svg);
  const ringG = S('g', { class: 'l-turn' }, svg);
  S('circle', { r: 160, class: 'l-face' }, svg);
  for (let h = 0; h < 12; h++) if (h !== 3) tick(svg, h * 30, h % 3 ? 132 : 122, 152, 'l-t3');
  S('rect', { x: 100, y: -16, width: 40, height: 32, class: 'l-sub' }, svg);
  const dateEl = S('text', { x: 120, y: 0, class: 'l-n l-date' }, svg);
  const far = S('g', {}, svg); S('line', { x1: 0, y1: 0, x2: 0, y2: -128, class: 'l-gmt' }, far); S('path', { d: 'M0 -156L-11 -128L11 -128Z', class: 'l-gmtf' }, far);
  const hr = hand(svg, 14, 92, 'l-hour'), mn = hand(svg, 16, 140, 'l-min'); S('circle', { r: 7, class: 'l-inkf' }, svg);

  const pick = k.kinds(KINDS, 'Kind of second time zone', set), list = k.steps([]);
  const row = k.row(), row2 = k.row(), out = k.readout();
  // The time on the wall when the model opens, held as UTC so that a clock change at home can't bend the arithmetic.
  const d0 = new Date(), start = Date.UTC(d0.getFullYear(), d0.getMonth(), d0.getDate(), d0.getHours(), d0.getMinutes());
  // base: the time at home. shift: how many hours the main hands are from it. away: the same for the yellow hand. b: the bezel, in clicks
  let kind = 'jump', base = start, shift = 0, away = 0, b = 0, days = 0, kept = 0;                // kept: where the yellow hand was before the trip
  const clock = d => `${d.getUTCHours() % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${d.getUTCHours() < 12 ? 'am' : 'pm'}`;
  const gap = n => n ? `${Math.abs(n)} hour${Math.abs(n) === 1 ? '' : 's'} ${n > 0 ? 'ahead of' : 'behind'}` : '';
  const signed = n => mod(n + 11, 24) - 11;                                 // the short way round the clock
  const does = (parent, text, fn) => button(parent, text, () => { if (k.busy()) return; fn(); draw(); });
  const pass = parent => does(parent, 'Let 6 hours pass', () => { const from = base; k.glide(900, x => { base = from + 6 * HOUR * x; draw(); }, draw); });
  const bezelBtns = click => { does(row2, 'Bezel counterclockwise', () => { b -= click; }); does(row2, 'Bezel clockwise', () => { b += click; }); };

  function set(want) {
    k.halt();
    kind = STEPS[want] ? want : 'jump'; pick(kind); k.say(list, STEPS[kind]);
    base = kind === 'hours' ? Date.UTC(2026, 5, 10, 15, 10) : start; shift = away = b = days = 0; row.textContent = row2.textContent = '';
    ringG.textContent = ''; band(ringG, 160, 206, 'l-ring');
    const day = kind === 'jump' || kind === 'caller';
    if (day) for (let h = 1; h <= 24; h++) { if (h === 24) arrow(ringG, 0, 198, 22, 'l-inkf'); else if (h % 2) tick(ringG, h * 15, 176, 190, 'l-t2'); else num(ringG, h * 15, 184, h); }
    else if (kind === 'hours') for (let h = 1; h <= 12; h++) { if (h === 12) arrow(ringG, 0, 198, 22, 'l-redf'); else num(ringG, h * 30, 184, h, 'l-point'); }
    else for (let m = 5; m <= 60; m += 5) num(ringG, m * 6, 184, m);
    ringG.classList.toggle('l-turn', kind !== 'local');
    far.setAttribute('visibility', day ? 'visible' : 'hidden');
    if (kind === 'jump' || kind === 'local') {
      does(row, 'Hour hand back 1 hour', () => { shift--; }); does(row, 'Hour hand forward 1 hour', () => { shift++; }); does(row, 'Back to home time', () => { shift = 0; b = 0; });
      if (kind === 'jump') { bezelBtns(1); pass(row2); }
    } else if (kind === 'caller') {
      does(row, 'Yellow hand forward 1 hour', () => { away++; }); does(row, 'Date forward 1 day', () => { days++; });
      does(row, 'Set every hand forward 1 hour', () => { if (!shift) kept = away; shift++; away++; }); does(row, 'Start over', () => { shift = away = days = 0; b = 0; });
      bezelBtns(1); pass(row2);
    } else {
      does(row, 'Set it for London', () => { b = -5; }); bezelBtns(1); pass(row2);
    }
    draw();
  }
  function draw() {
    const day = kind === 'jump' || kind === 'caller';
    const home = new Date(base), here = new Date(base + shift * HOUR), there = new Date(base + away * HOUR), m = home.getUTCMinutes(), part = m / 60;
    turn(mn, m * 6); turn(hr, (here.getUTCHours() % 12 + part) * 30); turn(far, (there.getUTCHours() + part) * 15); turn(ringG, b * (day ? 15 : 30));
    const shown = new Date(base + shift * HOUR + days * 24 * HOUR);
    dateEl.textContent = shown.getUTCDate();
    if (k.busy()) return;
    const at24 = `${there.getUTCHours()}:${String(m).padStart(2, '0')}`, third = signed(Math.round(-b));
    let say;
    if (kind === 'jump' || kind === 'local') {
      say = `You are ${shift ? gap(shift) + ' home' : 'at home'}. The regular hands say ${clock(here)} on ${DAYS[here.getUTCDay()]} the ${nth(here.getUTCDate())}`;
      say += here.getUTCDate() !== home.getUTCDate() ? ', and the date changed with the hour hand.' : '.';
      if (kind === 'jump') say += third ? ` The bezel is turned, so the yellow hand now reads ${clock(new Date(base + third * HOUR))} on it, for somewhere ${gap(third)} home.` : ` The yellow hand points at ${at24} on the bezel, which is ${clock(home)} at home.`;
    } else if (kind === 'caller') {
      const d = signed(away - shift);
      say = `The regular hands say ${clock(here)}. The yellow hand points at ${at24}, `;
      say += d ? `so it's ${clock(there)} somewhere ${gap(d)} you.` : 'the same as the regular hands.';
      if (shift) say += ` You've moved every hand on ${shift} hour${shift === 1 ? '' : 's'}, ${mod(away - kept, 24) ? 'so the yellow one needs putting back' : 'and put the yellow one back'}.`;
      if (third) say += ` The bezel is turned too, so the yellow hand reads ${clock(new Date(base + (away + third) * HOUR))} on it, ${gap(third).replace(/ (ahead|behind).*/, '')} ${third > 0 ? 'later' : 'earlier'}.`;
      if (days) say += ` The date reads ${shown.getUTCDate()}.`;
    } else {
      const n = mod(Math.round(-b), 12);
      say = `Your time is ${clock(home)}. ` + (n ? `The hour hand is ${m ? 'just past' : 'at'} ${mod(home.getUTCHours() + n - 1, 12) + 1} on the bezel, ${n} hour${n === 1 ? '' : 's'} further on` + (n === 5 ? ', which is London from New York.' : '.') : 'The bezel is lined up with the dial, so it reads the same.');
    }
    put(out, say);
  }
  draggable(ringG, svg, d => { if (kind === 'local') return; b += d / (kind === 'hours' ? 30 : 15); draw(); }, () => { b = Math.round(b); draw(); });
  set(mode);
  return { mode: set };
}
