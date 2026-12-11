// The stopwatch as numbers: what the two pushers do, and where the chronograph's two hands stand.
// Pure maths (no three.js), so it runs in node and is checked there. index.js owns one of these and tells hands.js
// the angles each frame.
//
// As on the real watch (a column-wheel chronograph with no fly-back):
//   upper pusher   starts it, stops it, starts it again from where it stopped
//   lower pusher   zeroes it, only while it is stopped; while it runs the pusher is blocked and does nothing
// The centre seconds hand moves in the movement's steps (8 a second). The 45-minute counter's hand creeps with the
// seconds: the research file says why it is not made to jump.

export const BEAT = 8;            // steps a second: 28,800 beats an hour
export const COUNTER = 45;        // minutes once round the counter at 3 o'clock
const HOME = 0.24;                // seconds the hands take to fly home when zeroed

export function makeChrono() {
  let running = false, elapsed = 0, back = null;
  const angles = (e) => [((e % 60) / 60) * 360, (((e / 60) % COUNTER) / COUNTER) * 360];
  return {
    get running() { return running; },
    get elapsed() { return elapsed; },
    /** True while the hands hold a time or are still flying home: the pushers then stay unscrewed. */
    get busy() { return running || elapsed > 0 || back !== null; },
    /** Upper pusher. Returns true when it did something. */
    startStop() {
      if (back) return false;
      running = !running;
      return true;
    },
    /** Lower pusher. Returns false when it is blocked (the chronograph is running). */
    reset() {
      if (running) return false;
      if (elapsed > 0) { back = { from: angles(elapsed), t: 0 }; elapsed = 0; }
      return true;
    },
    /** Move on by dt seconds of real time. */
    advance(dt) {
      if (running) elapsed += dt;
      if (back) { back.t += dt / HOME; if (back.t >= 1) back = null; }
    },
    /** Time that passed while no frames were drawn (the tab was hidden): a running stopwatch kept counting. */
    idle(seconds) { if (running) elapsed += seconds; },
    /** Where the hands stand: { seconds, minutes } in degrees clockwise from the top of each scale. */
    read() {
      if (back) {
        // Each hand goes home the short way round, fast at first.
        const k = 1 - Math.pow(1 - Math.min(1, back.t), 3);
        const home = (deg) => { const d = deg > 180 ? deg - 360 : deg; return d * (1 - k); };
        return { seconds: home(back.from[0]), minutes: home(back.from[1]) };
      }
      const e = Math.floor(elapsed * BEAT + 1e-6) / BEAT;
      const [s, m] = angles(e);
      return { seconds: s, minutes: m };
    },
  };
}
