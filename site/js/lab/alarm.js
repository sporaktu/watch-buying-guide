// A mechanical alarm: its own crown at 2 o'clock, its own spring, and a marker the hour hand has to reach.
import { mod, untilRing } from './logic.js';
import { S, put, tick, num, arrow, turn } from './kit.js';

const RINGS = 15000;                                                        // how long a full alarm spring rings
export default function alarm(k) {
  const svg = k.dial('A watch with an alarm marker on an inner disc and a second crown', true);
  const crown = k.crown(svg, { deg: 60, positions: 2, small: true, onPull: p => pull(p), onTurn: n => { if (out) shift(n * 10); else if (n > 0) wind(); else if (!k.busy()) { note = 'Nothing happens that way. The spring only winds in one direction.'; draw(); } } });
  S('rect', { x: 202, y: -13, width: 22, height: 26, rx: 3, class: 'l-crownf' }, svg);   // the regular crown, which this model leaves alone
  let disc;
  const w = k.watch(svg, { skip: [], hours: 78, minutes: 140, over: g => { disc = S('g', { class: 'l-turn' }, g); S('circle', { r: 118, class: 'l-ring' }, disc); arrow(disc, 0, 114, 26, 'l-redf'); for (let h = 1; h <= 12; h++) { tick(g, h * 30, 118, 126, 'l-t2'); num(g, h * 30, 152, h); } } });
  for (const e of [w.hr, w.mn, w.cap]) e.setAttribute('pointer-events', 'none');
  const bell = S('g', { visibility: 'hidden' }, svg); for (const r of [214, 224]) for (const a of [20, 200, 290]) S('path', { d: `M${-r * .13} ${-r}A${r} ${r} 0 0 1 ${r * .13} ${-r}`, class: 'l-wave', transform: `rotate(${a})` }, bell);

  const list = k.steps(['Pull the alarm crown, the one at 2 o\'clock, and turn it until the red marker points at the time you want.', 'Push it back in. That arms the alarm.', 'Wind the alarm. It has a spring of its own.', 'Let the time come around. Pull the crown to shut it up.']);
  k.head('Alarm crown');
  const pulls = k.kinds([[0, 'Pushed in (on)'], [1, 'Pulled out (off)']], 'Where the alarm crown is', p => pull(p));
  const row = k.row(), later = k.held(row, 'Marker 10 minutes later', () => shift(10)), sooner = k.held(row, 'Marker 10 minutes earlier', () => shift(-10)), windB = k.held(row, 'Wind the alarm', () => wind());
  const row2 = k.row(); k.button(row2, 'Let time pass', () => pass()); const snd = k.button(row2, 'Sound', () => { sound = !sound; snd.setAttribute('aria-pressed', sound); if (sound) wake(); }); snd.setAttribute('aria-pressed', false);
  const say = k.readout();
  let t = 14 * 60 + 20, mark = 7 * 60, out = false, wound = 0, ringing = 0, sound = false, note = '', ctx = null, last = 0;
  const hm = m => { const x = mod(Math.round(m), 720); return `${Math.floor(x / 60) || 12}:${String(x % 60).padStart(2, '0')}`; };
  function wake() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch (x) { ctx = null; } }
  function buzz() { if (!sound || !ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime; o.type = 'triangle'; o.frequency.value = 2300; g.gain.setValueAtTime(.12, n); g.gain.exponentialRampToValueAtTime(.001, n + .05); o.connect(g); g.connect(ctx.destination); o.start(n); o.stop(n + .06); }
  function pull(p) { if (k.busy()) return; out = !!+p; crown.set(+p); const was = ringing; if (out) hush(); note = was && out ? 'Quiet. The alarm is off while the crown is out.' : ''; draw(); }
  function shift(n) { if (k.busy()) return; if (!out) { note = 'Pull the alarm crown first. Pushed in, it only winds.'; return draw(); } mark = mod(Math.round((mark + n) / 10) * 10, 720); note = ''; crown.spin(-Math.sign(n)); draw(); }
  function wind() { if (k.busy()) return; if (out) { note = 'Push the alarm crown in first. Pulled out, it moves the marker.'; return draw(); } crown.spin(-1); note = wound >= 1 ? 'The alarm spring is full.' : ''; wound = Math.min(1, wound + .125); draw(); }
  function hush() { ringing = 0; k.me.frame = null; bell.setAttribute('visibility', 'hidden'); svg.style.transform = ''; }
  function ring() {
    if (out) { note = 'It got to the time you set, and nothing happened. The alarm crown is out, so the alarm is off.'; return draw(); }
    if (!wound) { note = 'It got to the time you set, and nothing happened. The alarm spring isn\'t wound.'; return draw(); }
    ringing = RINGS * wound; last = 0; note = ''; bell.setAttribute('visibility', 'visible'); let beat = 0;
    k.me.frame = now => {
      const d = last ? now - last : 0; last = now; ringing -= d; beat += d; wound = Math.max(0, ringing / RINGS);
      if (beat > 55) { beat = 0; buzz(); bell.setAttribute('visibility', bell.getAttribute('visibility') === 'visible' ? 'hidden' : 'visible'); }
      if (ringing <= 0) { hush(); wound = 0; note = 'The alarm spring ran down. Wind it again for next time.'; }
      draw();
    };
    draw(); k.kick();
  }
  function pass() { if (k.busy()) return; hush(); note = ''; const a = t, left = untilRing(t, mark); k.glide(1800, x => { t = a + left * x; draw(); }, () => { t = mod(a + left, 1440); ring(); }); }
  function draw() {
    w.time(t); turn(disc, mark / 2);
    pulls(out ? 1 : 0); later.disabled = sooner.disabled = !out; windB.disabled = out;
    if (k.busy()) return;
    const left = untilRing(t, mark), n = Math.round(left), count = (x, what) => x ? `${x} ${what}${x === 1 ? '' : 's'}` : '', away = [count(Math.floor(n / 60), 'hour'), count(n % 60, 'minute')].filter(Boolean).join(' and ');
    put(say, ringing ? 'It\'s ringing. The case buzzes against your wrist. Pull the alarm crown to stop it.' : note || (out ? `The alarm is off. The marker points at ${hm(mark)}, give or take.` : `The marker points at ${hm(mark)}, ${away} from now. ${wound ? `It's armed and would ring for about ${Math.round(RINGS / 1000 * wound)} seconds.` : 'It\'s on, but the alarm spring isn\'t wound.'}`));
  }
  k.draggable(disc, svg, d => { if (!out) { if (!note) { note = 'Pull the alarm crown first.'; draw(); } return; } mark = mod(mark + d * 2, 720); note = ''; draw(); }, () => { mark = mod(Math.round(mark / 5) * 5, 720); draw(); });
  pull(0);
  return {};
}
