// The stopwatch as numbers: what the two pushers do, and where the chronograph's three hands stand.
// Pure maths (no three.js), so it runs in node. index.js owns one of these and tells hands.js the angles each frame.
// Taken from the Black Bay Chrono's (watches/black-bay-chrono/chrono.js), with the calibre 9900's beat and counters.
//
//   pusher at 2 o'clock   starts it, stops it, starts it again from where it stopped
//   pusher at 4 o'clock   zeroes it, only while it is stopped; while it runs the pusher does nothing
// The calibre 9900 is a column-wheel chronograph [P]; Omega names no fly-back, so none is built. The central seconds hand
// moves in the movement's steps (7 a second: 25,200 beats an hour [P]); the two counters at 3 o'clock creep with it, the
// minutes once round in 60 minutes and the hours in 12 hours, on one pivot [R].

export const BEAT = 7;            // steps a second
const HOME = 0.24;                // seconds the hands take to fly home when zeroed

/** running: whether it is already going when the watch appears. */
export function makeChrono({ running = false } = {}) {
  let  elapsed = 0, back = null;
  const angles = (e) => [((e % 60) / 60) * 360, (((e / 60) % 60) / 60) * 360, (((e / 3600) % 12) / 12) * 360];
  return {
    get running() { return running; },
    get elapsed() { return elapsed; },
    get busy() { return running || elapsed > 0 || back !== null; },
    /** The start and stop pusher. Returns true when it did something. */
    startStop() {
      if (back) return false;
      running = !running;
      return true;
    },
    /** The reset pusher. Returns false when it is blocked (the chronograph is running). */
    reset() {
      if (running) return false;
      if (elapsed > 0) { back = { from: angles(elapsed), t: 0 }; elapsed = 0; }
      return true;
    },
    advance(dt) {
      if (running) elapsed += dt;
      if (back) { back.t += dt / HOME; if (back.t >= 1) back = null; }
    },
    idle(seconds) { if (running) elapsed += seconds; },
    /** Where the hands stand: { seconds, minutes, hours } in degrees clockwise from the top of each scale. */
    read() {
      if (back) {
        const k = 1 - Math.pow(1 - Math.min(1, back.t), 3);
        const home = (deg) => { const d = deg > 180 ? deg - 360 : deg; return d * (1 - k); };
        return { seconds: home(back.from[0]), minutes: home(back.from[1]), hours: home(back.from[2]) };
      }
      const e = Math.floor(elapsed * BEAT + 1e-6) / BEAT;
      const [s, m, h] = angles(e);
      return { seconds: s, minutes: m, hours: h };
    },
  };
}
