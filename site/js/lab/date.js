// The date, three ways (a window, a hand and a ring), and the day and date (daydate.js), which works the same way and adds a day.
//
// The puzzle: the watch stopped in a drawer at 10:10 and it is 10:10 now, so the hands look right. But it stopped at night, and
// that is the one time you mustn't touch the date.
import { DAY, DANGER, inDanger, nextDate, monthDays, mod } from './logic.js';
import { S, put, num, hand, arrow, turn, clock, nth, band, DAYS, MONTHS } from './kit.js';

const START = Date.UTC(2027, 3, 28) / 60000;                               // Wednesday, April 28, in minutes
const real = min => new Date(min * 60000);
let clips = 0;

export default (k, mode) => dated(k, mode, [['window', 'Window'], ['pointer', 'Pointer date'], ['ring', 'Ring date']]);

export function dated(k, mode, kinds) {
  const withDay = !kinds, id = 'l-clip' + clips++;
  const svg = k.dial(withDay ? 'A watch with a day and date window' : 'A watch that shows the date', true);
  const crown = k.crown(svg, { onPull: pull, onTurn: roll });
  const face = S('g', {}, svg);
  const sc = k.scene(86, 'The 24 hours from noon to noon, with the hours when the date mustn\'t be set in red');
  let kind = withDay ? 'day' : 'window', pos = 0, now, at, date, day, note, days, w, els;
  const zone = () => DANGER[kind === 'day' ? 'day' : kind === 'ring' ? 'ring' : 'date'];

  // The strip: what time of day the watch thinks it is, which its own dial can't tell you.
  const strip = S('g', {}, sc), px = min => 16 + mod(min - DAY / 2, DAY) / DAY * 440;
  function drawStrip() {
    strip.textContent = '';
    S('rect', { x: 16, y: 34, width: 440, height: 16, class: 'l-ring' }, strip);
    const [a, b] = zone(); S('rect', { x: px(a), y: 34, width: px(b) - px(a), height: 16, class: 'l-redf' }, strip);
    [[720, 'noon', 'start'], [1080, '6 pm', 'middle'], [0, 'midnight', 'middle'], [360, '6 am', 'middle'], [719.9, 'noon', 'end']].forEach(([m, t, side]) => { S('line', { x1: px(m), x2: px(m), y1: 34, y2: 56, class: 'l-t' }, strip); S('text', { x: px(m), y: 68, class: 'l-n', style: `text-anchor:${side}` }, strip, t); });
  }
  const ptr = S('path', { d: 'M0 32L-8 18L8 18Z', class: 'l-inkf' }, sc), says = S('text', { y: 9, class: 'l-n l-strong' }, sc);

  let pick = null;
  if (kinds) pick = k.kinds(kinds, 'Kind of date', set);
  const list = k.steps([]);
  k.head('Crown');
  const pulls = k.kinds([[0, 'Pushed in'], [1, 'Middle'], [2, 'All the way out']], 'Where the crown is', p => pull(p));
  const row = k.row(), row2 = k.row(), out = k.readout();
  k.button(row2, 'Do it for me', solve); k.button(row2, 'Start over', () => { if (!k.busy()) set(kind); });

  function set(want) {
    k.halt();
    if (!withDay) { kind = kinds.some(x => x[0] === want) ? want : 'window'; pick(kind); }
    k.say(list, ['The watch stopped in a drawer on the 25th at 10:10. It\'s now 10:10 in the morning on Wednesday the 28th. The hands look right, but are they?',
      'Pull the crown all the way out and turn the hands forward until the date changes. That\'s midnight. Carry on to 10:10 in the morning.',
      withDay ? 'Push the crown to the middle. One way sets the date, the other way sets the day.' : kind === 'ring' ? 'Push the crown to the middle and turn it either way to set the date.' : 'Push the crown to the middle and set the date.',
      'Push the crown in. Then let a few days pass, into May.']);
    now = START + 610; at = START - 3 * DAY + 1330; date = 25; day = 0; note = ''; days = 0;
    face.textContent = ''; els = {};
    w = k.watch(face, { skip: kind === 'window' || kind === 'day' ? [3] : [], over: g => {
      if (kind === 'window' || kind === 'day') {
        const box = (key, x, wide) => {
          S('rect', { x, y: -17, width: wide, height: 34, class: 'l-sub' }, g);
          const clip = S('clipPath', { id: id + key }, g); S('rect', { x, y: -16, width: wide, height: 32 }, clip);
          const inner = S('g', { 'clip-path': `url(#${id}${key})` }, g), roll = S('g', {}, inner);
          els[key] = { roll, a: S('text', { x: x + wide / 2, y: 1, class: 'l-n l-date' }, roll), b: S('text', { x: x + wide / 2, y: -33, class: 'l-n l-date' }, roll) };
        };
        box('date', 134, 38); if (kind === 'day') box('day', 82, 52);
      } else {
        const ring = kind === 'ring'; if (ring) band(g, 150, 184, 'l-ring');
        for (let d = 1; d <= 31; d++) { const a = (d - 1) * 360 / 31; if (ring || d % 2) num(g, a, 167, d, ring ? 'l-s' : ''); else S('circle', { cx: 0, cy: -167, r: 1.6, class: 'l-inkf', transform: `rotate(${a})` }, g); }
        els.hand = S('g', {}, g);
        if (ring) for (const s of [-1, 1]) S('rect', { x: -4, y: -182, width: 5, height: 30, class: 'l-redf', transform: `rotate(${s * 6.2})` }, els.hand);
        else { hand(els.hand, 24, 132, 'l-sec'); arrow(els.hand, 0, 154, 24, 'l-redf'); }
      }
    } });
    if (kind === 'pointer' || kind === 'ring') w.marks.setAttribute('transform', kind === 'ring' ? 'scale(.74)' : 'scale(.74)');
    drawStrip(); go(0);
  }
  function pull(p) { if (k.busy()) return; note = ''; go(+p); }
  function go(p) {
    pos = p; crown.set(p); pulls(p); row.textContent = '';
    const b = (t, fn, h) => (h ? k.held : k.button)(row, t, () => { if (!k.busy()) { note = ''; fn(); draw(); } });
    if (p === 0) { b('Let a day pass', () => pass(DAY)); b('Let 6 hours pass', () => pass(360)); }
    if (p === 1) { b('Date forward 1', () => quick('date', 1), true); if (kind === 'ring') b('Date back 1', () => quick('date', -1), true); if (withDay) b('Day forward 1', () => quick('day', 1), true); }
    if (p === 2) { b('Hands forward 1 hour', () => advance(60), true); b('Hands forward 10 minutes', () => advance(10), true); }
    draw();
  }
  // Turns the crown by one click: up is forward.
  function roll(n) {
    if (k.busy()) return; note = '';
    if (pos === 0) note = 'Pushed in, the crown only winds the watch.';
    else if (pos === 2) { if (n > 0) advance(10); else if (passes(at - 10, at, 0) || (withDay && passes(at - 10, at, 240))) note = `This model won't turn back past the time the ${withDay ? 'day or the date' : 'date'} changes.`; else at -= 10; }
    else if (n > 0) quick('date', 1); else if (withDay) quick('day', 1); else if (kind === 'ring') quick('date', -1); else note = 'Nothing happens that way. Only one direction sets the date, and which one depends on the watch.';
    draw();
  }
  // How many times the hands pass h minutes after midnight on the way from a to b.
  const passes = (a, b, h) => Math.floor((b - h) / DAY) - Math.floor((a - h) / DAY);
  function advance(min) {
    date = nextDate(date, passes(at, at + min, 0)); day = mod(day + passes(at, at + min, 240), 7); at += min;
  }
  function pass(min) { let done = 0; k.glide(min > 400 ? 1100 : 600, x => { const go = Math.round(min * x) - done; done += go; now += go; advance(go); draw(); }, () => { if (min === DAY) days++; draw(); }); }
  function quick(what, n) {
    if (inDanger(at, zone())) {
      note = `Stop. The hands say ${clock(at).replace(/ .*/, '')}, but the watch thinks it's ${clock(at)}, and it's already moving the ${withDay ? 'day and date' : 'date'} on by itself. Forcing it now can damage it.` + (kind === 'ring' ? '' : ' Move the hands out of the red first.');
      return;
    }
    if (what === 'date') date = nextDate(date, n); else day = mod(day + n, 7);
  }
  function solve() {
    if (k.busy()) return;
    note = ''; go(2);
    // If the time to set is itself in the red, the date is set first, from a safe hour, and the hands go on to the time after.
    const red = inDanger(now, zone()), move = (min, end) => { let done = 0; k.glide(min ? 2200 : 0, x => { const n = Math.round(min * x) - done; done += n; advance(n); draw(); }, end); };
    move(red ? inDanger(at, zone()) ? mod(360 - at, DAY) : 0 : mod(now - at, DAY), () => {
      go(1);
      const r = real(now), rest = mod(now - at, DAY), left = mod(r.getUTCDate() - passes(at, at + rest, 0) - date, 31), dl = withDay ? mod(r.getUTCDay() - passes(at, at + rest, 240) - day, 7) : 0, n = left + dl; let i = 0;
      k.glide(n * 260, x => { while (i < Math.round(n * x)) { i++; if (i <= left) date = nextDate(date); else day = mod(day + 1, 7); } draw(); }, () => { if (!rest) return go(0); go(2); move(rest, () => go(0)); });
    });
  }
  function draw() {
    w.time(at);
    const m = mod(at, DAY), slide = (o, a, b, x) => { put(o.a, a); put(o.b, b); o.roll.setAttribute('transform', `translate(0 ${(x * 34).toFixed(1)})`); };
    if (els.date) slide(els.date, String(date), String(nextDate(date)), Math.max(0, (m - (DAY - 40)) / 40));
    if (els.day) slide(els.day, DAYS[day].slice(0, 3).toUpperCase(), DAYS[mod(day + 1, 7)].slice(0, 3).toUpperCase(), Math.max(0, Math.min(1, m < 240 ? (m - 150) / 90 : 0)));
    if (els.hand) turn(els.hand, (date - 1) * 360 / 31);
    ptr.setAttribute('transform', `translate(${px(at).toFixed(1)} 0)`); says.setAttribute('x', Math.max(100, Math.min(372, px(at)))); put(says, `The watch thinks it's ${clock(at)}`);
    if (k.busy()) return;
    const r = real(now), okHands = mod(at - now, DAY) === 0, okDate = date === r.getUTCDate(), okDay = !withDay || day === r.getUTCDay();
    const today = `It's ${clock(now)} on ${DAYS[r.getUTCDay()]}, ${MONTHS[r.getUTCMonth()]} ${r.getUTCDate()}.`;
    let say = note;
    if (!say && okHands && okDate && okDay) say = `${today} The watch agrees.` + (pos ? ' Push the crown in.' : days ? '' : ' Now let a few days pass.');
    else if (!say && okHands && !okDate && date === r.getUTCDate() + monthDays(r.getUTCFullYear(), mod(r.getUTCMonth() - 1, 12))) say = `${today} The watch says ${date}, because ${MONTHS[mod(r.getUTCMonth() - 1, 12)]} doesn't have 31 days and a plain date always counts to 31. It needs setting by hand after every short month, five times a year.`;
    else if (!say) {
      const off = [okHands ? '' : 'the hands are 12 hours off', okDate ? '' : `the date says ${date}`, okDay ? '' : `the day says ${DAYS[day]}`].filter(Boolean);
      const hands = mod(at - now, DAY / 2) === 0 ? off : [`the hands say ${clock(at).replace(/ .*/, '')}`, ...off.slice(okHands ? 0 : 1)];
      say = `${today} On the watch, ${hands.join(' and ')}.` + (inDanger(at, zone()) ? ' It\'s in the red, so leave the date alone.' : ' It\'s out of the red, so the date is safe to set.');
    }
    put(out, say);
  }
  set(mode);
  return { mode: withDay ? () => {} : set };
}
