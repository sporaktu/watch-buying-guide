// The power reserve: a gauge on the dial and the mainspring it measures, in a hand-wound watch and an automatic.
import { RESERVE } from './logic.js';
import { S, f, put, tick, num, hand, turn, still } from './kit.js';

const FULL = RESERVE.hours, A = 14 * 14, B = 62 * 62, COIL = (B - A) / 2;   // the spring fills half the barrel, wound or not
export default function reserve(k, mode) {
  const svg = k.dial('A watch with a power reserve gauge', true), crown = k.crown(svg, { positions: 1, onPull: () => {}, onTurn: n => n > 0 ? wind() : back() });
  let gauge;
  const w = k.watch(svg, { skip: [9], over: g => {
    const s = S('g', { transform: 'translate(-88 40)' }, g);
    const a = h => -120 + h / FULL * 240;
    S('path', { d: arc(a(0), a(12), 56), class: 'l-low' }, s); S('path', { d: arc(a(12), a(72), 56), class: 'l-arc' }, s);
    for (let h = 0; h <= FULL; h += 12) { tick(s, a(h), 48, 60, 'l-t2'); if (h % 24 === 0) num(s, a(h), 34, h); }
    gauge = hand(s, 10, 46, 'l-thin'); S('circle', { r: 4, class: 'l-inkf' }, s); num(s, 180, 30, 'hours left', 'l-small');
  } });
  function arc(a0, a1, r) { const p = d => { const x = (d - 90) * Math.PI / 180; return `${f(r * Math.cos(x))} ${f(r * Math.sin(x))}`; }; return `M${p(a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`; }
  const sc = k.scene(150, 'The barrel, with the mainspring coiled inside it');
  const bar = S('g', { transform: 'translate(120 75)' }, sc); S('circle', { r: 66, class: 'l-case' }, bar); S('circle', { r: 63, class: 'l-face' }, bar);
  const spring = S('path', { class: 'l-spring' }, bar); S('circle', { r: 11, class: 'l-inkf' }, bar);
  const lines = [0, 1, 2].map(i => S('text', { x: 212, y: 50 + i * 24, class: 'l-n l-left' }, sc));

  const pick = k.kinds([['hand', 'Hand-wound'], ['auto', 'Automatic']], 'Kind of winding', set), list = k.steps([]);
  const row = k.row(); k.held(row, 'Turn the crown', () => wind());
  const wear = k.button(row, 'Wear it for 10 hours', () => run(10, true)); k.button(row, 'Leave it for 10 hours', () => run(10, false));
  const out = k.readout();
  let kind = 'hand', left = 0, time = 608, note = '', turns = 0;
  function set(want) {
    k.halt();
    kind = want === 'auto' ? 'auto' : 'hand'; pick(kind);
    k.say(list, kind === 'hand' ? ['Turn the crown and watch the gauge. The spring winds tight around the middle of the barrel.', 'Stop when the crown stops. That\'s full.', 'Leave the watch alone and see how long it lasts.']
      : ['Turn the crown a few times to get it going.', 'Wear it. As your arm moves, a weight inside swings around and winds the spring.', 'Take it off and see how long it lasts.', 'Try turning the crown past full.']);
    left = kind === 'hand' ? 0 : 20; time = 608; note = ''; turns = 0; draw();
  }
  function wind() {
    if (k.busy()) return; crown.spin(-1);
    if (left >= FULL) note = kind === 'hand' ? 'The crown has stopped. That\'s a full wind. Don\'t force it.' : 'It\'s full, but the crown still turns. The end of an automatic\'s spring slips around the barrel wall, so you can\'t overwind it.';
    else { left = Math.min(FULL, Math.round((left + RESERVE.perTurn) * 10) / 10); turns++; note = ''; }
    draw();
  }
  function back() { if (k.busy()) return; note = 'That way the crown turns freely and winds nothing. Turn it the other way.'; draw(); }
  function run(h, worn) {
    if (k.busy()) return;
    const a = left, t = time, gain = worn && kind === 'auto' ? Math.min(FULL, a + 14) - a : -h, ran = worn && kind === 'auto' ? h : Math.min(h, a);
    note = ''; k.glide(900, x => { left = Math.max(0, a + gain * x); time = t + ran * 60 * x; draw(); }, () => { if (worn && kind === 'auto') note = left >= FULL ? 'Ten hours on the wrist and it\'s full.' : 'Ten hours on the wrist put in more than the watch used.'; draw(); });
  }
  const hours = n => n < 1 ? 'less than an hour' : `${n} hour${n === 1 ? '' : 's'}`, about = n => n < 1 ? 'less than an hour' : 'about ' + hours(n);
  const inDays = h => { const near = Math.round(h / 24), d = h - near * 24, days = n => n === 1 ? 'a day' : `${n} days`; return h < 22 ? 'less than a day' : Math.abs(d) <= 2 ? (d < 0 ? 'nearly ' : '') + days(near) : days(Math.floor(h / 24)) + ' and a bit'; };
  function draw() {
    w.time(time); turn(gauge, -120 + left / FULL * 240);
    // The coils leave the barrel wall one by one and pack around the arbor as it winds.
    const x = left / FULL, r1 = Math.sqrt(A + COIL * x), r2 = Math.sqrt(B - COIL * (1 - x)), pitch = 4.4, pts = [];
    let ang = 0; const spiral = (from, to, rounds) => { const n = Math.max(2, Math.ceil(rounds * 28)); for (let i = 0; i <= n; i++) { const r = from + (to - from) * i / n, a = ang + rounds * 2 * Math.PI * i / n; pts.push(`${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`); } ang += rounds * 2 * Math.PI; };
    spiral(62, r2, (62 - r2) / pitch); spiral(r2, r1, 1.1); spiral(r1, 12, Math.max(.1, (r1 - 12) / pitch));
    spring.setAttribute('d', 'M' + pts.join('L'));
    put(lines[0], left >= FULL ? 'Fully wound' : left > 0 ? hours(Math.round(left)).replace('less', 'Less') + ' left' : 'Run down'); put(lines[1], left <= 0 ? 'The watch has stopped.' : 'The watch is running.'); put(lines[2], `${turns} turn${turns === 1 ? '' : 's'} of the crown`);
    wear.hidden = kind !== 'auto';
    if (k.busy()) return;
    put(out, note || (left <= 0 ? 'The spring is run down and the watch has stopped. Turn the crown. It takes about 30 turns to fill this one.' : left < 12 ? `The gauge is in the red: ${about(Math.round(left))} left. Time to ${kind === 'hand' ? 'wind it' : 'wear it or wind it'}.` : `About ${Math.round(left)} hours left, which is ${inDays(Math.round(left))}.`));
  }
  set(mode);
  return { mode: set };
}
