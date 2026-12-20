// The Rolex coronet, drawn for this model from the maker's dial picture (an 8x crop of the applied coronet at 12 and of the
// small one between SWISS and MADE). One drawing for every place the watch carries it: applied at 12, printed at 6, on the
// rehaut, in relief on the crown's end and on the clasp's cover. Pure maths, no three.js, no canvas: node loads it.
//
// Shapes are closed polygons in a box `h` tall, centred on (cx, cy), +Y up, all anticlockwise. What the pictures show:
// five slender prongs fanned out of a bowl; each prong narrows from its foot to a tip that ends in a round ball; the
// prongs part in narrow V slits; the bowl is rounded underneath and has an open oval hole in it. Measured in units of the
// whole height (centre origin): ball centres (-0.40, 0.21) (-0.22, 0.38) (0, 0.44) (0.215, 0.37) (0.395, 0.20), ball
// radius 0.058, tip half-width 0.017, foot half-width about 0.06, slit bottoms at y -0.14 and -0.22, bowl down to -0.50,
// hole an ellipse at (-0.01, -0.36), 0.145 half-width by 0.062 half-height.

const TAU = Math.PI * 2;

// Each prong, left to right as seen from the front: [foot-left, foot-right, ball centre, concavity of the left edge, of the
// right edge]. The feet are the slit bottoms, so neighbouring prongs touch there and part above in a narrow V; each edge
// runs from its foot to the ball's side and is drawn slightly hollow (concave), so a stem is slimmest just under its ball.
const PRONGS = [
  [[-0.3, -0.227], [-0.169, -0.227], [-0.395, 0.2], 0.004, 0.012],
  [[-0.169, -0.227], [-0.055, -0.14], [-0.215, 0.375], 0.012, 0.012],
  [[-0.055, -0.14], [0.055, -0.14], [0, 0.44], 0.012, 0.012],
  [[0.055, -0.14], [0.169, -0.227], [0.215, 0.375], 0.012, 0.012],
  [[0.169, -0.227], [0.3, -0.227], [0.395, 0.2], 0.012, 0.004],
];
const TIP_HALF = 0.017, BALL = 0.058;
// The bowl: the prongs' feet along its top, the outer prongs' outer edges running on down its sides, a rounded bottom.
const BOWL = [
  [-0.3, -0.227], [-0.235, -0.4], [-0.215, -0.445], [-0.16, -0.482], [-0.08, -0.5],
  [0.08, -0.5], [0.16, -0.482], [0.215, -0.445], [0.235, -0.4], [0.3, -0.227],
  [0.169, -0.227], [0.055, -0.14], [-0.055, -0.14], [-0.169, -0.227],
];
const HOLE = { c: [-0.015, -0.36], a: 0.142, b: 0.068 };

function circle(cx, cy, r, n) {
  const out = [];
  for (let i = 0; i < n; i++) { const t = TAU * i / n; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return out;
}

function place(poly, h, cx, cy) {
  return poly.map(([x, y]) => [cx + x * h, cy + y * h]);
}

/**
 * The emblem's outlines: five prongs, their five balls and the bowl (the oval hole is not cut out of these; see
 * coronetHoles). `n` is the number of points round each ball. All anticlockwise.
 */
export function coronetShapes(h = 1, cx = 0, cy = 0, n = 14) {
  const shapes = [];
  for (const [fl, fr, ball, dl, dr] of PRONGS) {
    const mid = [(fl[0] + fr[0]) / 2, (fl[1] + fr[1]) / 2];
    const ax = ball[0] - mid[0], ay = ball[1] - mid[1], l = Math.hypot(ax, ay);
    const nx = -ay / l, ny = ax / l;                         // to the prong's left
    const tl = [ball[0] + nx * TIP_HALF, ball[1] + ny * TIP_HALF], tr = [ball[0] - nx * TIP_HALF, ball[1] - ny * TIP_HALF];
    const edge = (f, t, d, side) => {                        // d pulls the edge towards the axis, most at mid-length
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const u = i / 8, k = d * 4 * u * (1 - u) * -side;
        pts.push([f[0] + (t[0] - f[0]) * u + nx * k, f[1] + (t[1] - f[1]) * u + ny * k]);
      }
      return pts;
    };
    // foot-left, foot-right, up the right edge, down the left edge: anticlockwise
    shapes.push([...edge(fr, tr, dr, -1), ...edge(tl, fl, dl, 1)].filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-9));
    shapes.push(circle(ball[0], ball[1], BALL, n));
  }
  shapes.push(BOWL);
  return shapes.map((p) => place(p, h, cx, cy));
}

/** The oval hole in the bowl, as one anticlockwise polygon (cut it out where the emblem is painted or cut). */
export function coronetHoles(h = 1, cx = 0, cy = 0, n = 20) {
  const pts = [];
  for (let i = 0; i < n; i++) { const t = TAU * i / n; pts.push([HOLE.c[0] + HOLE.a * Math.cos(t), HOLE.c[1] + HOLE.b * Math.sin(t)]); }
  return [place(pts, h, cx, cy)];
}

/**
 * Fill the emblem on a 2D canvas context whose units are mm with +Y up (kit/type.js mmCanvas), in the current fillStyle,
 * hole cut out. `h` is the emblem's height in mm, (cx, cy) its centre.
 */
export function drawCoronet(ctx, cx, cy, h) {
  ctx.beginPath();
  for (const poly of coronetShapes(h, cx, cy, 20)) {
    poly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
  }
  // a hole is wound the other way, so the nonzero rule leaves it empty
  for (const poly of coronetHoles(h, cx, cy, 24)) {
    const r = poly.slice().reverse();
    r.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
  }
  ctx.fill('nonzero');
}
