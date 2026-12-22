// The dial's shapes and the tools that turn an outline into rounded metal, lume or ink. dial.js and letters.js use them.
// A loop is a closed list of points: [x, y] lies on a smooth curve, [x, y, r] is a corner rounded by r. The inside is on the
// left of the way round. No three.js here, so node can load it.

const isCorner = (p) => p.length > 2;

/** A smooth curve's points between p1 and p2 (a Catmull-Rom spline spaced by the root of the distance), n steps. */
function between(p0, p1, p2, p3, n) {
  const gap = (a, b) => Math.max(1e-6, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  const t1 = gap(p0, p1), t2 = t1 + gap(p1, p2), t3 = t2 + gap(p2, p3), out = [];
  const mix = (a, b, ta, tb, t) => a.map((v, i) => ((tb - t) * v + (t - ta) * b[i]) / (tb - ta));
  for (let k = 1; k < n; k++) {
    const t = t1 + (t2 - t1) * k / n, a = mix(p0, p1, 0, t1, t), b = mix(p1, p2, t1, t2, t), c = mix(p2, p3, t2, t3, t);
    out.push(mix(mix(a, b, 0, t2, t), mix(b, c, t1, t3, t), t1, t2, t));
  }
  return out;
}
const mirror = (p, q) => p.map((v, i) => 2 * v - q[i]);

/** Fills in a loop's curved stretches; a stretch between two corners stays straight. */
export function smooth(loop, n = 5) {
  const N = loop.length, out = [], xy = (i) => loop[(i + N) % N].slice(0, 2);
  for (let i = 0; i < N; i++) {
    const a = loop[i], b = loop[(i + 1) % N];
    out.push(a);
    if (isCorner(a) && isCorner(b)) continue;
    out.push(...between(isCorner(a) ? mirror(xy(i), xy(i + 1)) : xy(i - 1), xy(i), xy(i + 1), isCorner(b) ? mirror(xy(i + 1), xy(i)) : xy(i + 2), n));
  }
  return out;
}

/** A pen stroke [x, y, width] as a closed polygon with round ends. */
export function stroke(pen, n = 6) {
  const N = pen.length, mid = [];
  for (let i = 0; i < N - 1; i++) mid.push(pen[i], ...between(pen[i - 1] || mirror(pen[i], pen[i + 1]), pen[i], pen[i + 1], pen[i + 2] || mirror(pen[i + 1], pen[i]), n));
  mid.push(pen[N - 1]);
  const left = [], right = [], M = mid.length, dir = (i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(M - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  mid.forEach(([x, y, w], i) => { const [dx, dy] = dir(i); left.push([x - dy * w / 2, y + dx * w / 2]); right.push([x + dy * w / 2, y - dx * w / 2]); });
  const cap = ([x, y, w], [dx, dy], s) => Array.from({ length: 7 }, (_, k) => { const a = Math.atan2(dx * s, -dy * s) - (k + 1) * Math.PI / 8; return [x + w / 2 * Math.cos(a), y + w / 2 * Math.sin(a)]; });
  return [...left, ...cap(mid[M - 1], dir(M - 1), 1), ...right.reverse(), ...cap(mid[0], dir(0), -1)];
}

export function area(loop) {
  let s = 0;
  loop.forEach((a, i) => { const b = loop[(i + 1) % loop.length]; s += a[0] * b[1] - b[0] * a[1]; });
  return s / 2;
}

/**
 * An outline that can be drawn in: at(d) gives { P, N }, its points moved in by d and their outward normals, always the same
 * number of them. A corner keeps its centre, so its radius shrinks by d going in and grows going out; with no radius it stays sharp.
 */
export function outline(loop) {
  const n = loop.length, spots = [];
  for (let i = 0; i < n; i++) {
    const a = loop[(i + n - 1) % n], p = loop[i], b = loop[(i + 1) % n];
    let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const m = 1 + ux * vx + uy * vy, k = [-(uy + vy) / m, (ux + vx) / m];     // moved in by d, the point goes to p + d * k
    if (!isCorner(p)) { const l = Math.hypot(k[0], k[1]); spots.push({ p, k, steps: 0, N: [-k[0] / l, -k[1] / l] }); continue; }
    const turn = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy), half = Math.tan(Math.abs(turn) / 2);
    const r = half < 1e-6 ? 0 : Math.min(p[2], Math.min(lu * (isCorner(a) ? 0.49 : 0.95), lv * (isCorner(b) ? 0.49 : 0.95)) / half);
    spots.push({ p, k, r, turn, from: Math.atan2(ux, -uy), steps: r > 1e-6 ? Math.max(2, Math.ceil(Math.abs(turn) / (r > 0.1 ? 0.16 : 0.4))) : 1 });
  }
  return {
    at(d) {
      const P = [], N = [];
      for (const s of spots) {
        if (!s.steps) { P.push([s.p[0] + d * s.k[0], s.p[1] + d * s.k[1]]); N.push(s.N); continue; }
        const out = s.turn < 0 ? -1 : 1, cx = s.p[0] + out * s.r * s.k[0], cy = s.p[1] + out * s.r * s.k[1], R = s.r - out * d;
        for (let j = 0; j <= s.steps; j++) {
          const t = s.from + s.turn * j / s.steps, ix = Math.cos(t), iy = Math.sin(t);     // the way in, from the first side's to the second's
          P.push(s.r > 1e-6 && R > 0 ? [cx - out * R * ix, cy - out * R * iy] : [s.p[0] + d * s.k[0], s.p[1] + d * s.k[1]]);
          N.push([-ix, -iy]);
        }
      }
      return { P, N };
    },
  };
}

/** A circle as a loop of smooth points. */
export const circle = (cx, cy, r, n = 72) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
