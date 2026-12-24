// The stopwatch as numbers: what the two pushers do, where its two hands stand and where every lever behind the glass stands. Pure maths, checked in
// node. The dial's hands (hands.js) and the calibre's levers (chronoworks.js) both read this one object, so they cannot disagree.
//
// The CH 29-535 PS is a column-wheel chronograph with a horizontal clutch. How its levers move is told by Patek's own patents:
//   EP 2 241 945 (the hammers). Three states: at zero, both hammers lie on their hearts (its figure 3). Started, a column lifts the hammers' beak and
//     carries them a little past their catch (figure 2). Stopped, the beak drops off the column and the hammers fall back as far as the catch, where a
//     bolt holds them off the hearts (figure 1). The lower pusher draws the bolt and they fall: zero.
//   EP 2 251 747 (the clutch). With the clutch lever's beak on a column the wheel it carries stands clear of the stopwatch wheel; between two columns it
//     drops in and the two mesh. The blocking lever is worked by the clutch lever and not by the columns: its shoe holds the stopwatch wheel while the
//     clutch is out. At zero the hammers' own horn keeps it off, so that the heart can turn the wheel home.
//   EP 1 953 612 (the minutes). A snail turns with the stopwatch wheel; a feeler climbs it for a minute, drops off, and the counter jumps one tooth.
// So: upper pusher starts, stops and starts again from where it stopped; lower pusher zeroes it, only while it is stopped.
export const BEAT = 8;            // steps a second: 28,800 beats an hour [M]
export const COUNTER = 30;        // minutes once round the counter at 3 o'clock [M]
export const COLUMNS = 6;         // pillars on the column wheel; its ratchet has two teeth for each, one a press [R] EP 2 241 945 fig. 1 and 8: see movement-data.js
const HOME = 0.09, FALL = 0.05, TURN = 0.07;   // [E] seconds: the hammers fall and the hands fly home; a lever falls; the column wheel turns a tooth

const ease = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

export function makeChrono() {
  let running = false, elapsed = 0, back = null, presses = 0;
  // every lever as { from, to, t, over }: a value that is on its way
  const lever = (v) => ({ from: v, to: v, t: 1, over: 1 });
  const L = { column: lever(0), clutch: lever(0), hammer: lever(0), block: lever(0), bolt: lever(0), push: lever(0) };
  const at = (l) => l.from + (l.to - l.from) * ease(l.t);
  const send = (l, to, over, wait = 0) => { l.from = at(l); l.to = to; l.over = over; l.t = -wait / over; };
  const angles = (e) => [((e % 60) / 60) * 360, ((Math.floor(e / 60) % COUNTER) / COUNTER) * 360];
  const seen = () => Math.floor(elapsed * BEAT + 1e-6) / BEAT;
  return {
    get running() { return running; },
    get elapsed() { return elapsed; },
    get presses() { return presses; },
    /** True while the hands hold a time or anything is still moving. */
    get busy() { return running || elapsed > 0 || back !== null || Object.values(L).some((l) => l.t < 1); },
    /** Upper pusher. Always does something. */
    startStop() {
      back = null; running = !running; presses++;
      send(L.column, presses, TURN); send(L.push, 1, TURN);
      if (running) { send(L.hammer, 1, TURN); send(L.block, 0, FALL); send(L.clutch, 1, FALL, TURN * 0.6); }
      else { send(L.clutch, 0, TURN); send(L.block, 1, FALL, TURN * 0.6); send(L.hammer, 0.82, FALL, TURN * 0.5); }
      return true;
    },
    /** Lower pusher. False when it is blocked, which it is while the stopwatch runs. */
    reset() {
      if (running) return false;
      if (elapsed > 0) back = { from: angles(seen()), t: 0 };
      elapsed = 0;
      send(L.bolt, 1, FALL); send(L.block, 0, FALL * 0.6); send(L.hammer, 0, HOME, FALL * 0.3);
      return true;
    },
    /** A pusher let go: its lever springs back. */
    release() { if (L.bolt.to) send(L.bolt, 0, FALL); if (L.push.to) send(L.push, 0, TURN, L.push.t < 1 ? TURN * (1 - L.push.t) : 0); },
    /** Move on by dt seconds of real time. */
    advance(dt) {
      if (running) elapsed += dt;
      if (back) { back.t += dt / HOME; if (back.t >= 1) back = null; }
      for (const l of Object.values(L)) if (l.t < 1) l.t = Math.min(1, l.t + dt / l.over);
    },
    /** Time that passed while no frames were drawn: a running stopwatch kept counting. */
    idle(seconds) { if (running) elapsed += seconds; },
    /** Where the hands stand, degrees clockwise from the top of each scale, as seen from the front. */
    read() {
      if (back) {                                      // each heart turns its hand home the short way round, fast at first
        const k = 1 - Math.pow(1 - Math.min(1, back.t), 3), home = (deg) => (deg > 180 ? deg - 360 : deg) * (1 - k);
        return { seconds: home(back.from[0]), minutes: home(back.from[1]) };
      }
      const [seconds, minutes] = angles(seen());
      return { seconds, minutes };
    },
    /**
     * Where the levers stand. column: presses so far, moving on by one a press. clutch: 0 clear, 1 in mesh. hammer: 0 on the hearts, 0.82 on the catch, 1 on
     * a column. block: 1 the shoe holds the stopwatch wheel. bolt: 1 drawn, the lower pusher in. push: 1 the upper pusher in. feeler: 0..1 how far the minute feeler has climbed its snail.
     */
    works() { return { column: at(L.column), clutch: at(L.clutch), hammer: at(L.hammer), block: at(L.block), bolt: at(L.bolt), push: at(L.push), feeler: back ? 0 : (seen() % 60) / 60 }; },
  };
}
