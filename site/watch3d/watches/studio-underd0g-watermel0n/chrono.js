// The stopwatch as numbers: what the two pushers do, and where the chronograph's two hands stand. Pure maths (no three.js), so node can check
// it. index.js owns one; hands.js shows it each frame. As on the real calibre (ST-1901, a column wheel, no fly-back):
//   the pusher at 2   starts it, stops it, starts it again from where it stopped
//   the pusher at 4   sets it back to zero, only while it is stopped; while it runs it does nothing
// The seconds hand goes in the movement's steps, 6 a second. The minute counter at 3 is moved on once a minute by a finger on the seconds'
// wheel: it turns over during the last second or so of each minute [E], and counts to 30.

export const BEAT = 6;            // steps a second: 21,600 beats an hour [P]
const HOME = 0.2;                 // seconds the hands take to fly home when set to zero
const TURNOVER = 1.2;             // seconds the counter takes to move on, ending on the full minute [E]

const smooth = (t) => t * t * (3 - 2 * t);
/** Where the hands stand after e seconds, degrees clockwise from the top of each scale. */
export function anglesAt(e) {
  const m = Math.floor(e / 60 + 1e-9), over = Math.max(0, (e - m * 60 - (60 - TURNOVER)) / TURNOVER);
  return { seconds: (e % 60) * 6, minutes: ((m + smooth(Math.min(1, over))) % 30) * 12 };
}

export function makeChrono() {
  let running = false, elapsed = 0, back = null;
  return {
    get running() { return running; },
    get elapsed() { return elapsed; },
    /** The pusher at 2. Returns true when it did something. */
    startStop() { if (back) return false; running = !running; return true; },
    /** The pusher at 4. Returns false when it is blocked, the chronograph running. */
    reset() {
      if (running) return false;
      if (elapsed > 0) { back = { from: anglesAt(elapsed), t: 0 }; elapsed = 0; }
      return true;
    },
    /** Move on by dt seconds of real time. */
    advance(dt) {
      if (running) elapsed += dt;
      if (back) { back.t += dt / HOME; if (back.t >= 1) back = null; }
    },
    /** Time that passed while no frames were drawn (the tab was hidden): a running stopwatch kept counting. */
    idle(seconds) { if (running) elapsed += seconds; back = null; },
    /** Where the hands stand now: { seconds, minutes }, degrees. */
    read() {
      if (!back) return anglesAt(Math.floor(elapsed * BEAT + 1e-6) / BEAT);
      const k = Math.pow(1 - Math.min(1, back.t), 3), out = {};      // home the short way round, fast at first: the hammers fall on hearts
      for (const [name, deg] of Object.entries(back.from)) out[name] = (deg > 180 ? deg - 360 : deg) * k;
      return out;
    },
  };
}
