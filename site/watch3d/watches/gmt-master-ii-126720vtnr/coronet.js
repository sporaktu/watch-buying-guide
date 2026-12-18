// Our own drawing of the five-pointed crown emblem (never a traced logo): five tapering prongs fanning from a curved
// base ring with an oval underside, each prong topped with a round ball. Used for the dial print, rehaut, crown end
// face (with 3 Triplock dots) and Oysterlock safety catch. Pure maths, no three.js.
// Box is 1.0 tall, centred on (0, 0), +Y up.

const TAU = Math.PI * 2;

// [footX, tipX, tipY] for the five prongs
const PRONGS = [
  [-0.25, -0.45, 0.21],
  [-0.13, -0.24, 0.37],
  [0, 0, 0.43],
  [0.13, 0.24, 0.37],
  [0.25, 0.45, 0.21],
];
const FOOT_Y = -0.29;
const FOOT_HALF = 0.068;
const TIP_HALF = 0.017;
const BALL = 0.058;

function circle(cx, cy, r, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

/**
 * Closed anticlockwise polygons of the coronet `h` tall centred at (cx, cy).
 * Indices 0..9: prong/ball pairs; 10: curved band; 11: base oval.
 */
export function coronetShapes(h = 1, cx = 0, cy = 0, n = 14) {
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
  const top = [], bottom = [];
  for (let i = 0; i <= 12; i++) {
    const u = -1 + (2 * i) / 12;
    const x = 0.35 * u;
    top.push([x, FOOT_Y + 0.032 - 0.035 * u * u]);
    bottom.push([x, FOOT_Y - 0.088 + 0.045 * u * u]);
  }
  shapes.push([...bottom, ...top.reverse()]);
  const oval = circle(0, 0, 1, n).map(([x, y]) => [x * 0.11, -0.445 + y * 0.044]);
  shapes.push(oval);
  return shapes.map(poly => poly.map(([x, y]) => [cx + x * h, cy + y * h]));
}

/** Fill the coronet on a 2D canvas context with +Y up (kit/type.js mmCanvas). Uses current fillStyle. */
export function drawCoronet(ctx, cx, cy, h) {
  for (const poly of coronetShapes(h, cx, cy, 20)) {
    ctx.beginPath();
    poly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fill();
  }
}
