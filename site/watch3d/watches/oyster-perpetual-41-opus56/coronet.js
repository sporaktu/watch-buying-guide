// The five-pointed coronet, as this model's own drawing to proportions measured on the dial of the maker's front
// picture (3.42 wide, 3.70 tall there). One drawing for the dial, the print at 6, the rehaut, the crown and the clasp.
// Pure maths, no three.js. Units inside: mm on the dial's coronet, base at y = 0, +Y up.

const TALL = 3.70, WIDE = 3.43;
const BALL = 0.225;
// ball centres, left to right, and half the prong's width where it meets its ball
const BALLS = [[-1.49, 2.585], [-0.817, 3.23], [0, 3.475], [0.817, 3.23], [1.49, 2.585]];
const NECK = 0.1;
const VALLEYS = [[-0.68, 0.965], [-0.247, 1.27], [0.247, 1.27], [0.68, 0.965]];   // lowest point between two prongs
const VALLEY_R = 0.065;
const CORNER = [0.79, 0.25];   // where the outer prong's edge meets the curved base
const OVAL = { y: 0.485, a: 0.55, b: 0.25, sq: 2.35 };

/**
 * The emblem `h` tall centred on (cx, cy): { body, hole }, both closed anticlockwise polygons of [x, y]. `w` is its width
 * (default the dial emblem's own 0.927 of h). body is the whole outline, prongs and balls in one; hole is the oval.
 */
export function coronetOutline(h = 1, cx = 0, cy = 0, { w = h * WIDE / TALL, nBall = 14, nOval = 28 } = {}) {
  const body = [];
  for (let i = 0; i <= 12; i++) { const u = -1 + i / 6; body.push([CORNER[0] * u, CORNER[1] * Math.pow(Math.abs(u), 2.1)]); }
  for (let k = 4; k >= 0; k--) {
    const [bx, by] = BALLS[k];
    // the prong runs from the middle of its foot to its ball
    const right = k === 4 ? CORNER : VALLEYS[k], left = k === 0 ? [-CORNER[0], CORNER[1]] : VALLEYS[k - 1];
    const fx = (right[0] + left[0]) / 2, fy = (right[1] + left[1]) / 2;
    const dir = Math.atan2(by - fy, bx - fx), half = Math.asin(NECK / BALL);
    const a0 = dir - Math.PI + half, a1 = dir + Math.PI - half;
    for (let i = 0; i <= nBall; i++) { const a = a0 + (a1 - a0) * i / nBall; body.push([bx + BALL * Math.cos(a), by + BALL * Math.sin(a)]); }
    if (k > 0) {   // round the valley to the next prong on the left
      const [vx, vy] = VALLEYS[k - 1];
      for (let i = 0; i <= 6; i++) { const a = -Math.PI * i / 6; body.push([vx + VALLEY_R * Math.cos(a), vy + VALLEY_R + VALLEY_R * Math.sin(a)]); }
    }
  }
  const hole = [];
  for (let i = 0; i < nOval; i++) {
    const a = Math.PI * 2 * i / nOval, c = Math.cos(a), s = Math.sin(a), p = 2 / OVAL.sq;
    hole.push([OVAL.a * Math.sign(c) * Math.pow(Math.abs(c), p), OVAL.y + OVAL.b * Math.sign(s) * Math.pow(Math.abs(s), p)]);
  }
  const place = ([x, y]) => [cx + x * w / WIDE, cy + (y - TALL / 2) * h / TALL];
  return { body: body.map(place), hole: hole.map(place) };
}

/** Fill the emblem on a 2D canvas context whose units are mm with +Y up (kit/type.js mmCanvas). Uses fillStyle. */
export function drawCoronet(x, cx, cy, h, opts) {
  const { body, hole } = coronetOutline(h, cx, cy, opts);
  x.beginPath();
  for (const poly of [body, hole]) { poly.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); }
  x.fill('evenodd');
}
