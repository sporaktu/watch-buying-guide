// The stopwatch as numbers: what the two pushers do and where its two hands stand. Pure maths (no three.js), so it runs in
// node. index.js owns one of these; hands.js reads it each frame.
//
// As Seiko's sheet for the VK68 has it (research/watch3d/brew-metric.md):
//   button A, at 2 o'clock   starts it, stops it, starts it again from where it stopped
//   button B, at 4 o'clock   sets it back to zero, also while it runs: this movement's reset is a hammer on heart cams, and the
//                            sheet lists "reset" straight from "measuring". It then stands still at zero. No split.
// The centre hand goes in fifths of a second. The counter at 10 runs with it, creeping, once round in 60 minutes; both stop
// when an hour is up.
export const BEAT = 5;            // steps a second [P] Seiko's sheet: "1/5 second"
export const FULL = 3600;         // it measures up to 60 minutes, then stops at zero by itself
const HOME = 0.12;                // [E] seconds the hammers take

export function makeChrono() {
  let running = false, elapsed = 0, back = null;
  const angles = (e) => ({ seconds: (e % 60) * 6, minutes: (e / 60 % 60) * 6 });
  const cap = () => { if (elapsed >= FULL) { elapsed = 0; running = false; } };
  return {
    get running() { return running; },
    get elapsed() { return elapsed; },
    /** Button A. */
    startStop() { back = null; running = !running; return true; },
    /** Button B. */
    reset() {
      if (elapsed > 0) back = { from: angles(Math.floor(elapsed * BEAT + 1e-6) / BEAT), t: 0 };
      elapsed = 0; running = false;
      return true;
    },
    /** Move on by dt seconds of real time. */
    advance(dt) {
      if (running) { elapsed += dt; cap(); }
      if (back) { back.t += dt / HOME; if (back.t >= 1) back = null; }
    },
    /** Time that passed while no frames were drawn (the tab was hidden): a running stopwatch kept counting. */
    idle(seconds) { if (running) { elapsed += seconds; cap(); } back = null; },
    /** Where the hands stand: { seconds, minutes }, degrees clockwise from the top. */
    read() {
      if (!back) return angles(Math.floor(elapsed * BEAT + 1e-6) / BEAT);
      const k = (1 - Math.min(1, back.t)) ** 3, out = {};       // home the short way round
      for (const [name, deg] of Object.entries(back.from)) out[name] = (deg > 180 ? deg - 360 : deg) * k;
      return out;
    },
  };
}
