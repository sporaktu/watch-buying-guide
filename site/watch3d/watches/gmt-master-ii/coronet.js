// The five-pointed crown emblem, as this model's own drawing (not a traced logo): five tapering prongs fanned from a
// curved band, each ending in a ball. One drawing for the dial, the crown's end, the clasp and the rehaut.
// Pure maths, no three.js: shapes are closed polygons in a box 1 tall, centred on the origin, +Y up.

const TAU = Math.PI * 2;

// [foot x, tip x, tip y]: the prongs' feet sit on the band, their tips fan out.
const PRONGS = [[-0.27, -0.47, 0.2], [-0.14, -0.25, 0.37], [0, 0, 0.43], [0.14, 0.25, 0.37], [0.27, 0.47, 0.2]];
const FOOT_Y = -0.3, FOOT_HALF = 0.072, TIP_HALF = 0.016, BALL = 0.058;

function circle(cx, cy, r, n) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = TAU * i / n; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

/**
 * The emblem `h` tall, centred on (cx, cy): a list of closed polygons, anticlockwise. `n` is the number of points
 * round each ball. The band's ends curl up; a small oval sits under it, as a jewel.
 */
export function coronetShapes(h = 1, cx = 0, cy = 0, n = 14) {
  const shapes = [];
  for (const [fx, tx, ty] of PRONGS) {
    const dx = tx - fx, dy = ty - FOOT_Y, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
    shapes.push([
      [fx - nx * FOOT_HALF, FOOT_Y - ny * FOOT_HALF], [tx - nx * TIP_HALF, ty - ny * TIP_HALF],
      [tx + nx * TIP_HALF, ty + ny * TIP_HALF], [fx + nx * FOOT_HALF, FOOT_Y + ny * FOOT_HALF],
    ].reverse());
    shapes.push(circle(tx + dx / l * BALL * 0.6, ty + dy / l * BALL * 0.6, BALL, n));
  }
  // The band: a shallow arc under the feet, thicker in the middle.
  const top = [], bottom = [];
  for (let i = 0; i <= 12; i++) {
    const u = -1 + 2 * i / 12, x = 0.36 * u;
    top.push([x, FOOT_Y + 0.03 - 0.035 * u * u]);
    bottom.push([x, FOOT_Y - 0.085 + 0.045 * u * u]);
  }
  shapes.push([...bottom, ...top.reverse()]);
  // The jewel under the band.
  const oval = circle(0, 0, 1, n).map(([x, y]) => [x * 0.105, -0.455 + y * 0.042]);
  shapes.push(oval);
  return shapes.map(poly => poly.map(([x, y]) => [cx + x * h, cy + y * h]));
}

/** Fill the emblem on a 2D canvas context whose units are mm with +Y up (kit/type.js mmCanvas). Uses fillStyle. */
export function drawCoronet(x, cx, cy, h) {
  for (const poly of coronetShapes(h, cx, cy, 20)) {
    x.beginPath();
    poly.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.closePath();
    x.fill();
  }
}
