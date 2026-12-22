// The stopwatch as numbers: what the two pushers do, and where the chronograph's three hands stand. Pure maths (no
// three.js), so it runs in node and is checked there. index.js owns one of these; hands.js reads it each frame.
//
// As on the real watch (La Joux-Perret L112, a column-wheel chronograph without fly-back):
//   upper pusher   starts it, stops it, starts it again from where it stopped
//   lower pusher   sets it back to zero, only while it is stopped; while it runs it does nothing
// The centre seconds hand goes in the movement's steps, 8 a second. The 30-minute counter at 3 jumps a minute at a time,
// as this movement's family does [E]; the 12-hour counter at 6 creeps.

export const BEAT = 8;            // steps a second: 28,800 beats an hour [M]
const HOME = 0.22;                // seconds the hands take to fly home when set to zero

export function makeChrono() {
  let running = false, elapsed = 0, back = null;
  const angles = (e) => ({
    seconds: (e % 60) * 6,
    minutes: (Math.floor(e / 60 + 1e-9) % 30) * 12,
    hours: ((e / 3600) % 12) * 30,
  });
  return {
    get running() { return running; },
    get elapsed() { return elapsed; },
    /** Upper pusher. Returns true when it did something. */
    startStop() { if (back) return false; running = !running; return true; },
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
    idle(seconds) { if (running) elapsed += seconds; back = null; },
    /** Where the hands stand: { seconds, minutes, hours }, degrees clockwise from the top of each scale. */
    read() {
      if (!back) return angles(Math.floor(elapsed * BEAT + 1e-6) / BEAT);
      // Each hand flies home the short way round, fast at first.
      const k = Math.pow(1 - Math.min(1, back.t), 3), out = {};
      for (const [name, deg] of Object.entries(back.from)) out[name] = (deg > 180 ? deg - 360 : deg) * k;
      return out;
    },
  };
}
