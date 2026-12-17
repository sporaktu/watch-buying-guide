// The Jaeger-LeCoultre emblem (the "JL" anchor) as an outline, traced from the applied emblem on the dial in JLC's
// front picture (300 px/mm crop). One place, so the dial's applied emblem, the crown's, the clasp's and the rotor's
// open-worked one are the same shape. Pure maths, no three.js.
//
// The shape: an upright stem; a bar across its top with slanted ends and a small notch in the middle of its top edge;
// and an arm curving up to each side from the stem's foot, with a slanted end and a small heel under it. A fine line
// runs down the middle of the stem (the J and the L meet there): parts show it as a groove or a ridge, 0.06 of the
// emblem's width.

// Right half, anticlockwise from the bottom centre, in mm at the dial's size (1.86 wide over the arms' tips, 1.02 high).
// 'q' marks a quadratic curve: ['q', controlX, controlY, endX, endY].
const HALF = [
  [0, -0.493],
  ['q', 0.36, -0.52, 0.67, -0.393],   // the underside, a shallow arc, up to the heel
  [0.72, -0.507], [0.86, -0.507],     // the heel
  [0.93, -0.37],                      // the arm's slanted end...
  [0.763, -0.15],                     // ...to its upper tip
  ['q', 0.5, -0.275, 0.23, -0.277],   // the arm's upper edge, curving down in to the stem
  [0.23, 0.317],                      // up the stem to the bar
  [0.437, 0.317],                     // the bar's underside
  [0.363, 0.517],                     // its slanted end
  [0.05, 0.517],                      // its top edge
  [0, 0.457],                         // the notch
];

export const EMBLEM = { width: 1.86, height: 1.024, stemHalf: 0.23, line: 0.06, top: 0.517, bottom: -0.507 };

/**
 * The emblem's outline as [x, y] points, anticlockwise, centred on the stem with y up, scaled so it is `width` across
 * the arms' tips. steps: points along each curve.
 */
export function emblemOutline(width = EMBLEM.width, steps = 8) {
  const k = width / EMBLEM.width, right = [];
  let last = null;
  for (const p of HALF) {
    if (p[0] === 'q') {
      const [, cx, cy, ex, ey] = p;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, u = 1 - t;
        right.push([u * u * last[0] + 2 * u * t * cx + t * t * ex, u * u * last[1] + 2 * u * t * cy + t * t * ey]);
      }
      last = [ex, ey];
    } else { right.push([p[0], p[1]]); last = p; }
  }
  // mirror: the left half runs back down from the notch to the bottom centre (both centre points are kept once)
  const left = right.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  return [...right, ...left].map(([x, y]) => [x * k, y * k]);
}

/**
 * The two windows either side of the stem between the bar and the arms, as the rotor shows them open: not part of
 * the emblem's outline (they are simply outside it), given here only as a reminder that the emblem is one piece.
 */
export function emblemBox(width = EMBLEM.width) {
  const k = width / EMBLEM.width;
  return { x0: -0.93 * k, x1: 0.93 * k, y0: EMBLEM.bottom * k, y1: EMBLEM.top * k };
}
