// The chronograph dial, shared by the stopwatch, the tachymeter and the telemeter.
import { S, H, tick, num, band, hand, turn } from './kit.js';

// A chronograph dial with working buttons. The model using it draws its own scale on the ring around the dial and is told
// about each press: 'top', 'reset', 'blocked' (reset pressed while an ordinary stopwatch is running) or 'lap' with a time.
export function stopwatch(k, label, onPress) {
  const { stage, dial, button, pusher } = k;
  const svg = dial(label, true);
  S('rect', { x: -15, y: -228, width: 30, height: 22, class: 'l-case', transform: 'rotate(90)' }, svg);
  const pTop = pusher(svg, 60), pBot = pusher(svg, 120);
  S('circle', { r: 208, class: 'l-case' }, svg);
  const ringG = S('g', {}, svg); band(ringG, 160, 206, 'l-ring');
  S('circle', { r: 160, class: 'l-face' }, svg);
  for (let s = 0; s < 60; s++) tick(svg, s * 6, s % 5 ? 153 : 147, 159, s % 5 ? 'l-t' : 'l-t2');
  const sub = (cx, n, marks) => {
    const g = S('g', { transform: `translate(${cx} 0)` }, svg); S('circle', { r: 42, class: 'l-sub' }, g);
    for (let i = 0; i < n; i++) tick(g, i * 360 / n, i % (n / 6) ? 37 : 33, 41, 'l-t');
    marks.forEach((m, i) => num(g, (i + 1) * 120, 23, m, 'l-s'));
    const h = hand(g, 6, 34, 'l-thin'); S('circle', { r: 3, class: 'l-inkf' }, g); return h;
  };
  const secs = sub(-82, 60, [20, 40, 60]), mins = sub(82, 30, [10, 20, 30]);
  S('text', { x: -82, y: 58, class: 'l-n l-small' }, svg, 'seconds'); S('text', { x: 82, y: 58, class: 'l-n l-small' }, svg, 'minutes');
  const sweep = hand(svg, 34, 150, 'l-sec'); S('circle', { r: 6, class: 'l-redf' }, svg);

  const time = H('p', 'lab-time', stage, '0.0 s');
  const row = H('div', 'lab-btns lab-pushers', stage);
  const c = { run: false, acc: 0, t0: 0, flyback: false, ms: now => c.acc + (c.run ? now - c.t0 : 0) };
  function top() { const now = performance.now(); if (c.run) { c.acc += now - c.t0; c.run = false; } else { c.t0 = now; c.run = true; } pTop.dip(); paint(now); onPress('top'); }
  function bottom() {
    const now = performance.now(); pBot.dip();
    if (!c.run) { c.acc = 0; paint(now); onPress('reset'); }
    else if (c.flyback) { press(); release(); }
    else onPress('blocked');
  }
  // A flyback goes to zero when its pusher is pressed and waits there until it is let go (IWC's manual; Breguet's cal. 728 too).
  let lap = null, done = false;
  function press() { const now = performance.now(); lap = c.ms(now); c.acc = 0; c.run = false; pBot.el.classList.add('in'); paint(now); }
  function release() { if (lap == null) return; c.t0 = performance.now(); c.run = true; pBot.el.classList.remove('in'); const l = lap; lap = null; onPress('lap', l); }
  const grab = el => {
    el.addEventListener('pointerdown', e => { done = false; if (e.button || !c.flyback || !c.run) return; done = true; press(); });
    el.addEventListener('click', e => { if (done && e.detail) { done = false; return; } bottom(); });
  };
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, release);
  button(row, 'Top pusher: start / stop', top); grab(button(row, 'Bottom pusher: reset', () => {}));
  pTop.el.addEventListener('click', top); grab(pBot.el);
  function paint(now) {
    const ms = c.ms(now);
    turn(sweep, ms / 1000 * 6 % 360); turn(mins, ms / 60000 * 12 % 360); turn(secs, Date.now() / 1000 * 6 % 360);
    time.textContent = ms < 60000 ? (ms / 1000).toFixed(1) + ' s' : Math.floor(ms / 60000) + ' min ' + (ms / 1000 % 60).toFixed(1) + ' s';
  }
  paint(performance.now());
  return { svg, ring: ringG, c, paint, top, bottom };
}
