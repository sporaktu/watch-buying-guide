// The Omega sign, traced point by point on Omega's front picture of this watch (the print above OMEGA, 26 px/mm enlarged
// 18 times). One outline for the dial, the crown, the clasp and the emblem on the lug, so they agree.
// No three.js here. Units: the sign is 1 tall, centred on the origin, +y up.

// right half, clockwise from the top; [x, y] in pixels of the enlargement, its middle at x 505, foot at y 803
const OUTER = [[505, 93], [590, 101], [680, 131], [762, 184], [832, 262], [877, 350], [893, 435], [882, 522], [848, 602], [800, 668], [745, 722]];
const FOOT = [[828, 740], [878, 682], [912, 682], [866, 803], [572, 803], [574, 789]];
const INNER = [[640, 717], [700, 637], [742, 552], [763, 455], [757, 350], [722, 262], [665, 198], [590, 160], [505, 150]];

/** Catmull-Rom through the points, n steps between each two. */
function curve(p, n) {
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, f = [0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t));
      out.push(f);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

/** The sign's outline as one closed list of [x, y], clockwise, `h` tall and centred. */
export function omegaOutline(h = 1, n = 5) {
  // the ends of the two curves are flat at the top: a mirrored point before and after keeps them so
  const ends = (pts, first) => { const m = pts.map(q => [1010 - q[0], q[1]]); return first ? curve([m[1], ...pts], n).slice(n) : curve([...pts, m[m.length - 2]], n).slice(0, -n); };
  const half = [...ends(OUTER, true), ...FOOT, ...ends(INNER, false)];
  const k = h / 710, unit = half.map(([x, y]) => [(x - 505) * k, (448 - y) * k]);
  const left = unit.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  return [...unit, ...left];
}

/** Draw it as a path on a canvas whose units are mm and +y up (kit/type.js mmCanvas); fill or stroke it afterwards. */
export function omegaPath(x, h, cx = 0, cy = 0) {
  x.beginPath();
  omegaOutline(h).forEach(([a, b], i) => (i ? x.lineTo(cx + a, cy + b) : x.moveTo(cx + a, cy + b)));
  x.closePath();
}
