// The Maltese cross of Vacheron Constantin, read off the applied cross on the maker's dial picture: four arms that widen
// from the middle, each ending in a V cut between two sharp points. One outline for every place it appears: the dial, the
// crown, the clasp, the rotor, the bridges and the back's ring. No three.js: points only.

/** Half the outline of one arm, pointing up, for a cross 2 across (tips on the unit square): notch, tip, arm's root. */
const TIP = [0.425, 1.0], NOTCH = 0.70, ROOT = 0.085;

/** The cross as a closed outline, anticlockwise, `span` across from tip to tip, centred on the origin. `arm` 0-3 gives one arm. */
export function crossOutline(span, { turn = 0 } = {}) {
  const h = span / 2, pts = [];
  // up, left, down, right: each arm goes right tip, notch, left tip, then the root it shares with the next arm
  for (let i = 0; i < 4; i++) {
    const c = Math.cos(i * Math.PI / 2 + turn), s = Math.sin(i * Math.PI / 2 + turn);
    const put = (x, y) => pts.push([h * (x * c - y * s), h * (x * s + y * c)]);
    put(TIP[0], TIP[1]); put(0, NOTCH); put(-TIP[0], TIP[1]); put(-ROOT, ROOT);
  }
  return pts;
}

/** Each arm of the raised cross has a roof: the ridge runs from the middle to the notch. Returns [outline, ridge ends]. */
export const crossRidges = (span) => [0, 1, 2, 3].map(i => {
  const c = Math.cos(i * Math.PI / 2), s = Math.sin(i * Math.PI / 2), h = span / 2;
  return [[0, 0], [-NOTCH * h * s, NOTCH * h * c]];
});
