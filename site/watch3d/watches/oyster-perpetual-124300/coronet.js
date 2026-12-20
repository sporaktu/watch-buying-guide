// The five-pointed crown emblem, drawn from scratch (not traced): five tapering prongs fanned from a curved band
// with a hollow oval aperture inside the base, each prong topped by a ball. Used on the dial (applied & printed),
// the rehaut at 12, the Twinlock crown end, and the Oysterclasp cover.
// Pure maths, no three.js: polygons live in a box ~1 tall centred on (0, 0), +Y up.

const TAU = Math.PI * 2;

// [foot x, tip x, tip y]: prongs fan gracefully outward from the band.
const PRONGS = [
  [-0.26, -0.46, 0.21],
  [-0.13, -0.24, 0.37],
  [0, 0, 0.43],
  [0.13, 0.24, 0.37],
  [0.26, 0.46, 0.21],
];
const FOOT_Y = -0.28, FOOT_HALF = 0.068, TIP_HALF = 0.017, BALL = 0.056;

function circle(cx, cy, r, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = TAU * i / n;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

/**
 * Closed polygons (anticlockwise) for the emblem `h` tall, centred on (cx, cy).
 * `n` is the segment count around each ball.
 */
export function coronetShapes(h = 1, cx = 0, cy = 0, n = 16) {
  const shapes = [];
  for (const [fx, tx, ty] of PRONGS) {
    const dx = tx - fx, dy = ty - FOOT_Y, l = Math.hypot(dx, dy);
    const nx = -dy / l, ny = dx / l;
    shapes.push([
      [fx - nx * FOOT_HALF, FOOT_Y - ny * FOOT_HALF],
      [tx - nx * TIP_HALF, ty - ny * TIP_HALF],
      [tx + nx * TIP_HALF, ty + ny * TIP_HALF],
      [fx + nx * FOOT_HALF, FOOT_Y + ny * FOOT_HALF],
    ].reverse());
    shapes.push(circle(tx + (dx / l) * BALL * 0.58, ty + (dy / l) * BALL * 0.58, BALL, n));
  }
  // Curved elliptical band ring under the feet (solid outer oval base; dial & relief add inner bevel/aperture).
  const top = [], bottom = [];
  for (let i = 0; i <= 14; i++) {
    const u = -1 + 2 * i / 14, x = 0.35 * u;
    top.push([x, FOOT_Y + 0.03 - 0.035 * u * u]);
    bottom.push([x, FOOT_Y - 0.095 + 0.045 * u * u]);
  }
  shapes.push([...bottom, ...top.reverse()]);
  // Small lower oval jewel base for silhouette crispness.
  const oval = circle(0, 0, 1, n).map(([x, y]) => [x * 0.11, -0.455 + y * 0.044]);
  shapes.push(oval);
  return shapes.map(poly => poly.map(([x, y]) => [cx + x * h, cy + y * h]));
}

/** Optional hollow oval cutout inside the coronet base (for applied/embossed crown and clasp emblem). */
export function coronetAperture(h = 1, cx = 0, cy = 0, n = 20) {
  return circle(0, 0, 1, n).map(([x, y]) => [cx + x * 0.17 * h, cy + (-0.345 + y * 0.068) * h]);
}

/** Fill the emblem on a 2D canvas context whose units are mm with +Y up. Uses fillStyle. */
export function drawCoronet(x, cx, cy, h) {
  for (const poly of coronetShapes(h, cx, cy, 20)) {
    x.beginPath();
    poly.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.closePath();
    x.fill();
  }
}
