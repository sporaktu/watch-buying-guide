// Small seconds or a center seconds hand, and setting either one to the second by stopping it with the crown (hacking).
import { mod } from './logic.js';
import { S, put, tick, num, hand, turn } from './kit.js';

export default function seconds(k, mode) {
  const svg = k.dial('A watch with a running seconds hand', true), crown = k.crown(svg, { positions: 2, onPull: p => pull(p), onTurn: n => { if (out) { watch += n * 60000; draw(); } } });
  const face = S('g', {}, svg);
  const sc = k.scene(58, 'A time signal to set the watch by');
  S('text', { x: 236, y: 12, class: 'l-n' }, sc, 'Time signal'); const sig = S('text', { x: 236, y: 38, class: 'l-n l-clock' }, sc);
  const pick = k.kinds([['small', 'Small seconds'], ['center', 'Center seconds']], 'Kind of seconds hand', set);
  k.steps(['Wait for the seconds hand to reach 60, then pull the crown. The hand stops.', 'Set the minute hand to the next minute on the time signal.', 'Push the crown in when the signal gets there. The hand starts again, on the second.']);
  const row = k.row();
  const pullB = k.button(row, '', () => pull(out ? 0 : 1));
  const at60 = k.button(row, 'Pull it at 60', () => { if (!out) wait = true; });
  const row2 = k.row();
  const mins = [k.button(row2, 'Minute hand back 1', () => { watch -= 60000; draw(); }), k.button(row2, 'Minute hand forward 1', () => { watch += 60000; draw(); })];
  const say = k.readout();

  // signal and watch are both times of day in ms. The watch starts 1 minute and 23 seconds slow.
  let out = false, wait = false, last = performance.now(), signal = (10 * 60 + 8) * 60000 + 31000, watch = signal - 83000, sec, w, tried = false;
  function set(want) {
    const small = want !== 'center'; pick(small ? 'small' : 'center'); face.textContent = '';
    w = k.watch(face, { skip: small ? [6] : [], over: g => {
      if (!small) return;
      const sub = S('g', { transform: 'translate(0 96)' }, g); S('circle', { r: 56, class: 'l-sub' }, sub);
      for (let i = 0; i < 60; i += 5) tick(sub, i * 6, i % 15 ? 48 : 44, 54, 'l-t'); [60, 15, 30, 45].forEach((n, i) => num(sub, i * 90, 34, n));
      sec = hand(sub, 10, 46, 'l-sec'); S('circle', { r: 4, class: 'l-redf' }, sub);
    } });
    if (!small) { sec = hand(face, 40, 176, 'l-sec'); S('circle', { r: 5, class: 'l-redf' }, face); }
    draw();
  }
  function pull(p) {
    out = !!p; wait = false; crown.set(p);
    // Nobody wants to wait a whole minute for the signal, so it skips ahead to 15 seconds before one.
    if (out) signal += mod(45000 - mod(signal, 60000), 60000); else tried = true;
    draw();
  }
  function draw() {
    const s = mod(watch, 60000) / 1000, t = Math.floor(signal / 1000), two = n => String(n).padStart(2, '0');
    w.time(watch / 60000); turn(sec, (out ? s : Math.floor(s * 6) / 6) * 6);   // six beats a second
    put(sig, `${Math.floor(t / 3600)}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`);
    put(pullB, out ? 'Push the crown in' : 'Pull the crown'); if ((out || wait) && document.activeElement === at60) pullB.focus({ preventScroll: true });   // a disabled button would drop the keyboard's place
    at60.disabled = out || wait; mins.forEach(b => { b.disabled = !out; });
    const next = Math.ceil(signal / 60000), nextIs = `${Math.floor(next / 60) % 12 || 12}:${two(next % 60)}`, off = Math.round((watch - signal) / 1000), a = Math.abs(off);
    const amount = [a >= 60 ? `${Math.floor(a / 60)} minute${a < 120 ? '' : 's'}` : '', a % 60 ? `${a % 60} second${a % 60 === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ');
    put(say, wait ? 'Waiting for the seconds hand to reach 60.'
      : out ? `The seconds hand stopped at ${Math.round(s) % 60 || 60}. ` + (Math.round(s) % 60 ? 'It works best stopped at 60. ' : '') + (Math.round((watch - next * 60000) / 60000) === 0 ? `The minute hand is on ${nextIs}. Push the crown in when the signal gets there.` : `Set the minute hand to ${nextIs}, the next minute on the signal. I skipped the signal ahead so you don't have long to wait.`)
        : a < 1 ? 'The watch is right to the second.' : `The watch is ${amount} ${off < 0 ? 'slow' : 'fast'}.` + (tried && a < 5 ? ' Close. Try again to get it exact.' : ''));
  }
  set(mode);
  k.me.frame = now => {
    const d = Math.min(1000, now - last); last = now; signal += d;
    if (!out) { const before = Math.floor(watch / 60000); watch += d; if (wait && Math.floor(watch / 60000) > before) { watch = Math.floor(watch / 60000) * 60000; pull(1); } }
    draw();
  };
  k.kick();
  return { mode: set };
}
