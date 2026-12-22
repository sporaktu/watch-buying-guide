// The Rolex coronet, traced once from the straight-on dial picture and used everywhere it appears (dial at 12,
// SWISS MADE, rehaut, crown, clasp), so no part draws its own. Numbers only: no THREE, no canvas needed.
//
// Units: the whole emblem is `width` wide (ball to ball) and about 1.095 x width tall, centred on its box,
// +x right, +y up. On the dial it is 3.45 wide and 3.8 tall.
//
//   coronet(width)              -> { outline, hole, width, height }   polygons [[x, y], ...], counter-clockwise
//                                  outline: five spikes with ball tips and the base band; hole: the oval in the base
//   drawCoronet(ctx, cx, cy, width)   fills it on a 2D canvas (canvas y runs down); uses the current fillStyle

// traced in picture pixels (y down), 790 wide
const BALLS = [ // [x, y, r, angle leaving, angle arriving]
  [125, 300, 50, 111, 405],
  [280, 158, 48, 108, 419],
  [467, 100, 50, 110, 429],
  [655, 158, 50, 119, 435],
  [810, 305, 50, 139, 424],
];
const VALLEYS = [[318, 672], [418, 600], [522, 600], [620, 672]];
const BASE = [[665, 788], [640, 857], [600, 884], [535, 901], [467, 907], [398, 901], [334, 884], [297, 860], [270, 785]];
const HOLE = { x: 466, y: 788, rx: 122, ry: 56 };
const CX = 467, CY = 482.5, W = 790, H = 865;

function trace() {
  const pts = [];
  for (let i = 0; i < BALLS.length; i++) {
    const [x, y, r, a0, a1] = BALLS[i];
    const n = 20;
    for (let k = 0; k <= n; k++) {
      const a = (a0 + (a1 - a0) * (k / n)) * Math.PI / 180;
      pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
    }
    if (i < VALLEYS.length) {
      const [vx, vy] = VALLEYS[i];
      pts.push([vx - 9, vy - 10], [vx, vy], [vx + 9, vy - 10]);
    }
  }
  pts.push(...BASE);
  return pts;
}

const area = (p) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
const ccw = (p) => (area(p) < 0 ? p.reverse() : p);

export function coronet(width = 1) {
  const s = width / W;
  const map = ([x, y]) => [(x - CX) * s, (CY - y) * s];
  const outline = ccw(trace().map(map));
  const hole = ccw(Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return map([HOLE.x + HOLE.rx * Math.cos(a), HOLE.y + HOLE.ry * Math.sin(a)]);
  }));
  return { outline, hole, width, height: H * s };
}

export function drawCoronet(ctx, cx, cy, width) {
  const { outline, hole } = coronet(width);
  ctx.beginPath();
  for (const poly of [outline, [...hole].reverse()]) {
    poly.forEach(([x, y], i) => (i ? ctx.lineTo(cx + x, cy - y) : ctx.moveTo(cx + x, cy - y)));
    ctx.closePath();
  }
  ctx.fill('evenodd');
}
