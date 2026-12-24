// A tachymeter: time a car over a kilometer and read its speed off the scale.
import { S, f, put, tick, num } from './kit.js';
import { stopwatch } from './chrono.js';

export default function tachymeter(k) {
  const { scene, steps, button, kick, me } = k;
  // A car covers the kilometre between two posts at a speed the reader doesn't know.
  const sc = scene(92, 'A road with two posts one kilometer apart');
  S('line', { x1: 0, y1: 72, x2: 472, y2: 72, class: 'l-t2' }, sc);
  [[120, 'start'], [360, '1 km']].forEach(([x, t]) => { S('line', { x1: x, y1: 30, x2: x, y2: 72, class: 'l-t2' }, sc); S('text', { x, y: 20, class: 'l-n' }, sc, t); });
  const car = S('g', { class: 'l-car', visibility: 'hidden' }, sc);
  S('path', { d: 'M-17 -6h7l5 -8h13l6 8h4v9h-35z', class: 'l-redf' }, car); S('circle', { cx: -8, cy: 4, r: 4, class: 'l-inkf' }, car); S('circle', { cx: 10, cy: 4, r: 4, class: 'l-inkf' }, car);

  const w = stopwatch(k, 'A chronograph with a tachymeter scale around the dial', what => { if (what === 'reset' && go && go.done) { go = null; car.setAttribute('visibility', 'hidden'); } tell(); });
  [500, 400, 350, 300, 275, 250, 225, 200, 190, 180, 170, 160, 150, 140, 130, 120, 110, 100, 90, 85, 80, 75, 70, 65, 60].forEach(v => { tick(w.ring, 3600 / v * 6, 160, 168, 'l-t'); num(w.ring, 3600 / v * 6, 185, v); });

  steps(['Press Send a car.', 'Start the chronograph as the car passes the first post.', 'Stop it as the car passes the second post, one kilometer on.', 'Read the speed where the long hand points.']);
  const row = k.row();
  let go = null;                                                          // the car on the road: its speed, when it set off and where
  button(row, 'Send a car', () => {
    const v = 110 + Math.round(Math.random() * 180), pps = 240 / (3600 / v);
    if (!w.c.run) { w.c.acc = 0; w.paint(performance.now()); }           // a fresh car starts from zero
    go = { v, t0: performance.now(), x0: 120 - 2.5 * pps, pps, done: false }; car.setAttribute('visibility', 'visible'); tell(); kick();
  });
  const out = k.readout();
  function tell() {
    const s = w.c.ms(performance.now()) / 1000;
    let say;
    if (w.c.run) say = 'Timing. Stop it at the second post.';
    else if (!s) say = go && go.done ? 'It went by. Send another car and start the chronograph as it passes the first post.' : go ? 'Here it comes. Start the chronograph at the first post.' : 'Send a car, or just start and stop the chronograph anywhere to see what the scale reads.';
    else if (s < 7.2 || s > 60) say = `Stopped at ${s.toFixed(1)} seconds, which is off the scale. It only reads times between about 7 seconds and a minute.`;
    else say = `Stopped at ${s.toFixed(1)} seconds. The long hand points at about ${Math.round(3600 / s)} on the scale: ${Math.round(3600 / s)} km/h.` + (go && go.done ? ` The car was doing ${go.v}.` : '');
    put(out, say);
  }
  tell();
  me.frame = now => {
    w.paint(now);
    if (go) { const x = go.x0 + go.pps * (now - go.t0) / 1000; car.setAttribute('transform', `translate(${f(Math.min(x, 500))} 66)`); if (!go.done && x >= 360) { go.done = true; if (!w.c.run) tell(); } }
  };
  kick();
}
