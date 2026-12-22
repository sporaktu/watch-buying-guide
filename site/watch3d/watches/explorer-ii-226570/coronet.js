// The five-pointed coronet, as this model's own drawing to proportions measured on the dial of the maker's front picture
// (1.83 wide, 2.25 tall there). One drawing for the dial, the print at 6, the rehaut, the crown and the clasp.
// Pure maths, no three.js. Units inside: mm on the dial's coronet, its foot at y = FOOT, +Y up.
//
//   coronetShapes(h, cx, cy, { w, nBall, nHole }) -> { body, hole, w }
//     body and hole are closed polygons of [x, y], BOTH ANTICLOCKWISE, h tall in all and centred on (cx, cy). body is the
//     whole outline, prongs and balls in one, without a crossing; hole is the lens-shaped opening over the base. Raised in
//     metal: new THREE.Shape(body points) with new THREE.Path(hole points) in its .holes, extruded with a small bevel.
//     The narrowest place is a prong's neck, 0.04 of h wide: keep a bevel or an inset under 0.015 of h.
//   drawCoronet(x, cx, cy, h, same options) fills it on a canvas whose units are mm with +Y up.

const FOOT = -0.04, TALL = 2.21 - FOOT, WIDE = 1.83;
const BALL = 0.11;
// ball centres, left to right
const BALLS = [[-0.805, 1.65], [-0.455, 1.99], [0, 2.1], [0.455, 1.99], [0.805, 1.65]];
const NECK = 0.043;                                                                // half a prong's width at its ball
const VALLEYS = [[-0.33, 0.56], [-0.11, 0.58], [0.11, 0.58], [0.33, 0.56]];        // lowest point between two prongs
const VALLEY_R = 0.018;
const SIDE = [0.418, 0.19], CORNER = [0.385, 0.112];   // the outer prong's edge runs down to SIDE and rounds to CORNER
const LENS = { x: 0.338, y: 0.215, top: 0.352, foot: 0.048 };   // its two points, and its height at the middle

/** Points of a quadratic curve from a over control c to b, without its last point. */
function curve(a, c, b, n) {
  const out = [];
  for (let i = 0; i < n; i++) { const t = i / n, s = 1 - t; out.push([0, 1].map(k => s * s * a[k] + 2 * s * t * c[k] + t * t * b[k])); }
  return out;
}

export function coronetShapes(h = 1, cx = 0, cy = 0, { w = h * WIDE / TALL, nBall = 22, nHole = 14 } = {}) {
  // the base, left to right: a shallow bow with rounded corners
  const body = [
    ...curve([-SIDE[0], SIDE[1]], [-SIDE[0] + 0.012, SIDE[1] - 0.045], [-CORNER[0], CORNER[1]], 4),
    ...curve([-CORNER[0], CORNER[1]], [-0.2, FOOT], [0, FOOT], 8), ...curve([0, FOOT], [0.2, FOOT], CORNER, 8),
    ...curve(CORNER, [SIDE[0] - 0.012, SIDE[1] - 0.045], SIDE, 4),
  ];
  for (let k = 4; k >= 0; k--) {
    const [bx, by] = BALLS[k];
    const right = k === 4 ? SIDE : VALLEYS[k], left = k === 0 ? [-SIDE[0], SIDE[1]] : VALLEYS[k - 1];
    const fx = (right[0] + left[0]) / 2, fy = (right[1] + left[1]) / 2;
    const dir = Math.atan2(by - fy, bx - fx), half = Math.asin(NECK / BALL);
    if (k === 4) body.push(SIDE);
    const a0 = dir - Math.PI + half, a1 = dir + Math.PI - half;
    for (let i = 0; i <= nBall; i++) { const a = a0 + (a1 - a0) * i / nBall; body.push([bx + BALL * Math.cos(a), by + BALL * Math.sin(a)]); }
    if (k > 0) {   // round the valley to the next prong on the left
      const [vx, vy] = VALLEYS[k - 1];
      for (let i = 0; i <= 5; i++) { const a = -Math.PI * i / 5; body.push([vx + VALLEY_R * Math.cos(a), vy + VALLEY_R + VALLEY_R * Math.sin(a)]); }
    }
  }
  // the opening: two bows that meet in points, the lower one along the base
  const L = [-LENS.x, LENS.y], R = [LENS.x, LENS.y];
  const hole = [...curve(L, [0, 2 * LENS.foot - LENS.y], R, nHole), ...curve(R, [0, 2 * LENS.top - LENS.y], L, nHole)];
  const place = ([x, y]) => [cx + x * w / WIDE, cy + (y - FOOT - TALL / 2) * h / TALL];
  return { body: body.map(place), hole: hole.map(place), w };
}

/** Fill the emblem on a 2D canvas context whose units are mm with +Y up (kit/type.js mmCanvas). Uses fillStyle. */
export function drawCoronet(x, cx, cy, h, opts) {
  const { body, hole } = coronetShapes(h, cx, cy, opts);
  x.beginPath();
  for (const poly of [body, hole]) { poly.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); }
  x.fill('evenodd');
}
