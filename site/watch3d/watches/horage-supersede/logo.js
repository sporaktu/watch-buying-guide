// Horage's block wordmark: every letter is a stroke cut into small square blocks, read off Fratello's close-up of the dial and
// A Blog to Watch's of the clasp blade. Outlines only, in cap heights: x from the left of the H, y up from the baseline.
const W = 0.187, R = (1 - W) / 2, GAP = 0.02, D = Math.PI / 180;
const ROWS = [0.9065, 0.7033, 0.5, 0.2967, 0.0935];

const box = (x, y, w = W, h = W - 0.004) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
/** A block on a ring about (cx, cy): a0 to a1 degrees clockwise from the top. */
const wedge = (cx, cy, a0, a1, r0 = R - W / 2, r1 = R + W / 2) => {
  const at = (r, a) => [cx + r * Math.sin(a * D), cy + r * Math.cos(a * D)], m = (a0 + a1) / 2;
  return [at(r0, a0), at(r1, a0), at(r1, m), at(r1, a1), at(r0, a1)].reverse();
};
/** A block on a slanting stroke from (x0, y0) to (x1, y1), cut level at y = base when it would run below it. */
const slant = (x0, y0, x1, y1, w = W) => {
  const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, nx = -uy * w / 2, ny = ux * w / 2;
  const q = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]];
  return q.map(([x, y]) => (y > 1 ? [x, 1] : y < 0 && Math.abs(uy) > 1e-6 ? [x - ux * (y / uy), 0] : [x, y]));
};
const along = (x0, y0, x1, y1, n) => Array.from({ length: n }, (_, i) => {
  const l = Math.hypot(x1 - x0, y1 - y0), g = GAP / l / 2, a = i / n + g, b = (i + 1) / n - g;
  return slant(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
});

const H = [...ROWS.flatMap(y => [box(W / 2, y), box(0.61 + W / 2, y)]), box(0.2975, 0.5), box(0.5, 0.5)];
const O = Array.from({ length: 13 }, (_, i) => wedge(0.5, 0.5, (i - 0.5) * 360 / 13 + 1.5, (i + 0.5) * 360 / 13 - 1.5));
const bowl = (a0, a1) => wedge(0.39, 0.7033, a0, a1, 0.2033 - W / 2, 0.2033 + W / 2);
const RR = [...ROWS.map(y => box(W / 2, y)), box(0.297, ROWS[0]), box(0.297, ROWS[2]), bowl(6, 50), bowl(56, 87), bowl(93, 124), bowl(130, 174),
  ...along(0.385, 0.385, 0.655, 0, 3)];
const A = [...along(0.55, 0.985, 0.095, 0, 6), ...along(0.622, 0.68, 0.945, 0, 4), [[0.602, 0.83], [0.665, 0.775], [0.672, 0.735], [0.645, 0.7], [0.572, 0.725]],
  [[0.33, 0.185], [0.442, 0.185], [0.442, 0.365], [0.405, 0.365]], [[0.462, 0.185], [0.635, 0.185], [0.575, 0.365], [0.462, 0.365]]];
const G = [[36, 57], [13.5, 32], [-13, 12], [-41, -15], [-68, -43], [-96, -70], [-122.5, -98], [-144.5, -124.5], [-164.5, -146.5], [-193, -166.5], [-219, -195]]
  .map(([a, b]) => wedge(0.5, 0.5, a, b)).concat([box(0.645, 0.433), box(0.85, 0.433), [[0.745, 0.255], [0.8, 0.318], [0.925, 0.318], [0.895, 0.235], [0.84, 0.165]]]);
const EE = [...ROWS.map(y => box(W / 2, y)), ...[0, 2, 4].flatMap(i => [box(0.3, ROWS[i]), box(0.507, ROWS[i])])];

// each letter's left edge, in cap heights, from the dial's print
const LETTERS = [[H, 0], [O, 0.955], [RR, 2.1], [A, 2.965], [G, 3.94], [EE, 5.0]];
export const WIDTH = 5.6;

const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/** Corners cut round by r, always anticlockwise. */
function soften(p, r, n = 3) {
  const q = area(p) < 0 ? p.slice().reverse() : p, o = [];
  q.forEach((b, i) => {
    const a = q[(i - 1 + q.length) % q.length], c = q[(i + 1) % q.length];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, la * 0.4, lc * 0.4);
    const s = [b[0] + (a[0] - b[0]) / la * k, b[1] + (a[1] - b[1]) / la * k], e = [b[0] + (c[0] - b[0]) / lc * k, b[1] + (c[1] - b[1]) / lc * k];
    for (let j = 0; j <= n; j++) { const t = j / n, u = 1 - t; o.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); }
  });
  return o;
}

/** HORAGE as block outlines [[x, y], ...], cap height `cap` mm, centred on (0, 0). round: corner radius in cap heights. */
export function wordmark(cap, round = 0.03) {
  return LETTERS.flatMap(([l, x0]) => l.map(p => soften(p, round).map(([x, y]) => [(x + x0 - WIDTH / 2) * cap, (y - 0.5) * cap])));
}
/** The H alone: twelve blocks, `cap` mm tall, centred on (0, 0). It is 0.797 of its height wide. */
export function emblem(cap, round = 0.03) {
  return H.map(p => soften(p, round).map(([x, y]) => [(x - (0.61 + W) / 2) * cap, (y - 0.5) * cap]));
}
