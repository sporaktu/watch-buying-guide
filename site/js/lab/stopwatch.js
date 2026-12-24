// A chronograph, regular or flyback.
import { H, num } from './kit.js';
import { stopwatch } from './chrono.js';

export default function chronograph(k, mode) {
  let presses = 0, legs = [], note = '';
  const w = stopwatch(k, 'A chronograph with two pushers', (what, lap) => {
    presses++;
    if (what === 'lap') legs.push(lap);
    if (what === 'reset') legs = [], presses = 0;
    note = what === 'blocked' ? 'Nothing happens. You have to stop a regular chronograph before you can reset it, so timing the next thing takes three presses: stop, reset, start.'
      : what === 'lap' ? 'One press. The hand flew back to zero and started again when you let go.' : '';
    tell(); k.kick();
  });
  for (let s = 5; s <= 60; s += 5) num(w.ring, s * 6, 184, s);

  const pick = k.kinds([['plain', 'Regular chronograph'], ['flyback', 'Flyback']], 'Kind of chronograph', set);
  const list = k.steps([]);
  const out = H('div', 'lab-out', k.side); out.setAttribute('aria-live', 'polite');
  const line = H('p', '', out), laps = H('ol', 'lab-legs', out);
  function set(kind) {
    w.c.flyback = kind === 'flyback'; pick(w.c.flyback ? 'flyback' : 'plain');
    k.say(list, w.c.flyback ? ['Press the top pusher to start the long hand.', 'While it\'s running, press the bottom pusher. The hand goes back to zero and waits there until you let go.', 'Press it again for each new leg.']
      : ['Press the top pusher to start the long hand, and again to stop it. The right subdial counts the minutes.', 'Press the bottom pusher to reset it.', 'Now start it again and try the bottom pusher while it\'s running.']);
    note = ''; tell();
  }
  function tell() {
    line.textContent = note || (presses ? `Presses so far: ${presses}.` : 'Press the top pusher to start. The left subdial is the watch\'s own seconds, which never stop.');
    laps.textContent = ''; legs.forEach((ms, i) => H('li', '', laps, `Leg ${i + 1}: ${(ms / 1000).toFixed(1)} seconds`));
  }
  set(mode);
  k.me.frame = w.paint; k.kick();
  return { mode: set };
}
