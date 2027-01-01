// A rotor the reader can turn by hand, park out of the way, or take off, to see the movement under it. A movement says which of its parts is
// the rotor (finishes.js, rotorSwing(); or holdRotor() here for one with a motion of its own), and the stage does the rest (kit/stage.js).
//   clear   the turn, in degrees of rotor.rotation.z, at which the rotor covers least of the balance, the escapement and the train;
//           tools/movement-rotor.mjs works it out from the shapes, and its --check holds the number given here to it
//   bare    given only where the movement is finished under its rotor: the other parts that come off with it (its bearing and the screws
//           that hold it, where the real one's do), in a list that may be empty. Without it the rotor cannot be taken off.
const TAU = 2 * Math.PI, EASE = 7;         // EASE: a second, how fast a parked rotor goes to its place
const known = new WeakMap();

export function holdRotor(rotor, { clear = null, bare = null, kick = null } = {}) {
  let to = null, now = 0;
  const hold = {
    rotor, clear: clear === null ? null : clear * TAU / 360, kick,
    get hides() { return !!bare; },
    get held() { return to !== null; },
    get angle() { return now; },
    /** Holds the rotor at an angle; at once, or going there the short way round. */
    hold(angle, atOnce = false) { to = angle - TAU * Math.round((angle - now) / TAU); if (atOnce) now = to; },
    free() { to = null; },
    /** Takes the rotor off, or puts it back. */
    hide(off) { rotor.visible = !off; for (const o of bare || []) o.visible = !off; },
    /** For the movement, each frame: the angle to draw, given the one its own motion has come to. */
    at(own, dt = 0) {
      if (to === null) return (now = own);
      now = Math.abs(to - now) < 1e-4 ? to : to + (now - to) * Math.exp(-EASE * Math.min(dt, 0.1));
      return now;
    },
  };
  known.set(rotor, hold);
  return hold;
}

/** The rotor of a watch that can be held, or null. One in a movement that is not shown (another version's) is passed over. */
export function rotorOf(group) {
  const found = known.get(group);
  if (found) return found;
  if (!group.visible) return null;
  for (const o of group.children) { const f = rotorOf(o); if (f) return f; }
  return null;
}

/** What an address or a page may ask of a rotor: 'clear', 'hidden', or the whole degrees it was left at by hand; anything else is 'free'. */
export function rotorWay(asked) {
  if (asked === 'clear' || asked === 'hidden') return asked;
  return /^\d{1,3}$/.test(String(asked ?? '')) && +asked < 360 ? +asked : 'free';
}
