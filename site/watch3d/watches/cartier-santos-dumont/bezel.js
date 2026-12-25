// The Santos-Dumont's bezel, held by eight screws, the ring between it and the dial, and the crystal.
//
// The bezel is a frame that falls away outward from the opening and bends with the watch: dims.js gives the opening's height rim(y) and the fall
// across the frame. t runs from the opening (0) to the frame's foot (1), straight out from the sides and fanned about the corners, so the
// face is one even mirror; its normals come from the same curves. Screw holes are cut out of the finished mesh, which keeps heights and normals.
// The lacquered version has a black band between two lines of steel and a steel ring round every screw.
// [M] maker, [R] read off a picture, [E] estimate.
import { BRUSH_TILE } from '../../kit/geo.js';
import { Skin, sheet, smooth, screw, stand, slope, groupOf, freeing } from '../../families/santos/case.js';
import { fitted, glasses } from '../../families/santos/bezel.js';
import { roundRect } from './dims.js';

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const LAC0 = 0.2, LAC1 = 0.84, RING = 0.2;   // [R] WSSA0046-04: where the lacquer runs across the frame; the steel ring round a screw
const GAP = 0.03, SOFT = 0.12;               // [E] air round the crystal, its rounded edge

export default function (size) {
  const { D, satinTop, fall } = size;
  const rim = fitted(D.rimZ, 4), dRim = slope(rim), dFall = (t) => (fall(Math.min(1, t + 0.004)) - fall(Math.max(0, t - 0.004))) / (Math.min(1, t + 0.004) - Math.max(0, t - 0.004));
  const cx = D.openX - D.openR, cy = D.openY - D.openR, HOLE = D.screwR + 0.05, LIP = 0.04, over = D.glassTop - D.rimZ[0][1];
  // the foot, made even, as a function of y on the long side, of x on the short one and of the angle about the corner
  const foot = smooth(size.bezelLine, 0.08, 0.4, true).map((c) => c.p);
  const look = (key, want, val) => { let lo = 0, hi = foot.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (key(foot[m]) <= want) lo = m; else hi = m; } const a = key(foot[lo]), b = key(foot[hi]), f = b === a ? 0 : (want - a) / (b - a); return val(foot[lo]) + (val(foot[hi]) - val(foot[lo])) * f; };
  const footX = (y) => look((p) => p[1], y, (p) => p[0]), footY = (x) => look((p) => -p[0], -x, (p) => p[1]), footR = (a) => look((p) => Math.atan2(p[1] - cy, p[0] - cx), a, (p) => Math.hypot(p[0] - cx, p[1] - cy));
  /** t at a point of the frame. */
  const cross = (x, y) => {
    const X = Math.abs(x), Y = Math.abs(y);
    if (Y <= cy) return (X - D.openX) / (footX(Y) - D.openX);
    if (X <= cx) return (Y - D.openY) / (footY(X) - D.openY);
    return (Math.hypot(X - cx, Y - cy) - D.openR) / (footR(Math.atan2(Y - cy, X - cx)) - D.openR);
  };
  const height = (x, y) => rim(y) - fall(Math.min(1, Math.max(0, cross(x, y))));
  const normal = (x, y, t = cross(x, y)) => { const h = 0.2, f = dFall(Math.min(1, Math.max(0, t))), gx = (cross(x + h, y) - cross(x - h, y)) / (2 * h), gy = (cross(x, y + h) - cross(x, y - h)) / (2 * h); return unit([f * gx, f * gy - dRim(y), 1]); };
  /** The lines across the frame in one quarter: where each leaves the opening, and where it meets the foot. */
  const rays = [];
  for (let i = 0, n = 26; i < n; i++) { const y = cy * i / n; rays.push([[D.openX, y], [footX(y), y]]); }
  for (let i = 0, n = 34; i <= n; i++) { const a = Math.PI / 2 * i / n, r = footR(a), c = Math.cos(a), s = Math.sin(a); rays.push([[cx + D.openR * c, cy + D.openR * s], [cx + r * c, cy + r * s]]); }
  for (let i = 1, n = 26; i <= n; i++) { const x = cx * (1 - i / n); rays.push([[x, D.openY], [x, footY(x)]]); }
  const at = (ray, t) => [ray[0][0] + (ray[1][0] - ray[0][0]) * t, ray[0][1] + (ray[1][1] - ray[0][1]) * t];
  // NOT IN DIMS: [R] slots of the eight screws, degrees counterclockwise from 3 o'clock, off WSSA0085-02: clockwise from the one left of 12
  const TURNED = [38, -40, -52, 24, 63, -18, 47, -30];
  const spots = [[-D.screwA[0], D.screwA[1]], D.screwA, D.screwB, [D.screwB[0], -D.screwB[1]], [D.screwA[0], -D.screwA[1]], [-D.screwA[0], -D.screwA[1]], [-D.screwB[0], -D.screwB[1]], [-D.screwB[0], D.screwB[1]]];

  /** A grid like Skin.grid with the disks (radius r about the spots) left out: each triangle keeps what lies outside, its values mixed evenly. */
  function pierced(skin, ni, nj, point, r, sx, sy) {
    const SIDES = 40, disks = spots.filter(([x, y]) => x * sx > 0 && y * sy > 0);
    const rows = Array.from({ length: ni }, (_, i) => Array.from({ length: nj }, (_, j) => { const { p, n, u } = point(i, j); return [p[0] * sx, p[1] * sy, p[2], n[0] * sx, n[1] * sy, n[2], ...(u || [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE])]; }));
    const seen = new Map(), add = (v) => { const k = v.map((c) => c.toFixed(5)).join(); if (!seen.has(k)) seen.set(k, skin.point(v.slice(0, 3), unit(v.slice(3, 6)), v.slice(6))); return seen.get(k); };
    const emit = (poly) => { const id = poly.map(add); for (let i = 1; i + 1 < id.length; i++) skin.tri(id[0], id[i], id[i + 1]); };
    const side = (poly, d) => { const out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], da = d(a), db = d(b); if (da >= 0) out.push(a); if (da * db < 0) out.push(a.map((v, k) => v + (b[k] - v) * da / (da - db))); }); return out; };
    const cut = (tri) => {
      const disk = disks.find(([x, y]) => tri.some((v) => Math.hypot(v[0] - x, v[1] - y) < r + 0.8)); let rest = tri;
      if (disk) {
        const all = Array.from({ length: SIDES }, (_, k) => { const a = 2 * Math.PI * (k + 0.5) / SIDES, c = Math.cos(a), s = Math.sin(a), e = r * Math.cos(Math.PI / SIDES); return (v) => (v[0] - disk[0]) * c + (v[1] - disk[1]) * s - e; });
        if (all.some((d) => tri.every((v) => d(v) >= -1e-9))) return emit(tri);
        for (const d of all) { const o = side(rest, d); if (o.length > 2) emit(o); rest = side(rest, (v) => -d(v)); if (rest.length < 3) return; }
        return;
      }
      emit(rest);
    };
    for (let i = 0; i + 1 < ni; i++) for (let j = 0; j + 1 < nj; j++) { const [a, b, c, d] = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]; cut([a, b, c]); cut([a, c, d]); }
  }

  function buildBezel({ M, metals, model }) {
    const S = metals.of(model.metal), black = !!S.lacquer, face = new Skin(), fill = new Skin(), dark = new Skin(), heads = new Skin(), slots = new Skin(), ring = new Skin();
    const N = rays.length, hole = HOLE + LIP, wide = black ? D.screwR + RING : hole;
    const T0 = [0, 0.02, 0.045, 0.07, 0.09, 0.115, 0.14, 0.17, LAC0], T1 = [LAC0, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.795, LAC1], T2 = [LAC1, 0.86, 0.885, 0.91, 0.935, 0.95, 0.965, 0.98, 1];
    const cols = rays.map((r) => [T0, T1, T2].map((T) => T.map((t) => { const [x, y] = at(r, t); return { p: [x, y, rim(y) - fall(t)], n: normal(x, y, Math.min(0.9999, Math.max(0.0001, t))) }; })));
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      [T0, T1, T2].forEach((T, k) => pierced(black && k === 1 ? fill : face, N, T.length, (i, j) => cols[i][k][j], wide, sx, sy));
      // the wall from the foot down into the case, and the opening's wall down past the crystal
      const wall = (k, n, low) => (i, j) => { const r = rays[i], a = rays[Math.max(0, i - 1)][k], b = rays[Math.min(N - 1, i + 1)][k], t = unit([b[0] - a[0], b[1] - a[1]]), q = r[k], z = k ? rim(q[1]) - fall(1) : rim(q[1]); return { p: [...q, j ? low(q[1]) : z], n: [t[1] * n, -t[0] * n, 0] }; };
      face.grid(N, 2, wall(1, 1, (y) => Math.min(satinTop(y), rim(y) - fall(1)) - 0.15), sx, sy);
      face.grid(N, 2, wall(0, -1, (y) => rim(y) + over - D.glassT - 0.1), sx, sy);
      // a thin dark line where the frame stands on the case [R]
      dark.grid(N, 2, (i, j) => { const w = wall(1, 1, () => 0)(i, 0), d = j ? 0.06 : -0.05, x = w.p[0] + w.n[0] * d, y = w.p[1] + w.n[1] * d; return { p: [x, y, satinTop(y) + 0.02], n: [0, 0, 1] }; }, sx, sy);
    }
    // the holes and the screws in them, square to the frame
    const one = screw({ r: D.screwR, wide: 0.2, deep: 0.17, high: 0.02 }), m = 40;
    spots.forEach(([x, y], k) => {
      const spot = (r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)], ang = (i) => 2 * Math.PI * (i + 0.5) / m, ns = normal(x, y), z0 = height(x, y);
      if (black) face.grid(m + 1, 3, (i, j) => { const p = spot(wide + (hole - wide) * j / 2, ang(i)); return { p: [...p, height(...p) + 0.002], n: normal(...p) }; });
      face.grid(m + 1, 4, (i, j) => { const a = ang(i), f = j * Math.PI / 6, p = spot(hole - LIP * Math.sin(f), a), q = normal(...p), c = Math.cos(f), s = Math.sin(f); return { p: [...p, height(...p) - LIP * (1 - c)], n: unit([q[0] * c - Math.cos(a) * s, q[1] * c - Math.sin(a) * s, q[2] * c]) }; });
      dark.grid(m + 1, 2, (i, j) => { const a = ang(i), p = spot(HOLE, a); return { p: [...p, height(...p) - (j ? 0.5 : LIP)], n: [-Math.cos(a), -Math.sin(a), 0] }; });
      dark.grid(m + 1, 2, (i, j) => { const a = ang(i), p = spot(j ? D.screwR - 0.2 : HOLE, a); return { p: [...p, height(...p) - 0.22], n: [0, 0, 1] }; });
      const put = stand(x, y, z0, ns, TURNED[k]); heads.add(one.head, put); slots.add(one.slot, put);
    });
    // the ring from under the crystal down to the dial's edge: finely grained steel [R]
    const wideR = roundRect(D.openX + 0.1, D.openY + 0.1, D.openR + 0.1, 20, 10), low = roundRect(D.dialX - 0.06, D.dialY - 0.06, D.dialR, 20, 10), n = wideR.length;
    ring.grid(n + 1, 5, (i, j) => {
      const a = wideR[i % n], b = low[i % n], c = wideR[(i + n - 1) % n], d = wideR[(i + 1) % n], tg = unit([d[0] - c[0], d[1] - c[1]]), t = j / 4, za = rim(a[1]) + over - D.glassT - 0.06, zb = D.dialZ + 0.03, w = Math.hypot(a[0] - b[0], a[1] - b[1]), h = za - zb;
      return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t], n: unit([-tg[1] * h, tg[0] * h, w]), u: [i * 0.4 / BRUSH_TILE, t / BRUSH_TILE] };
    });
    const gold = model.metal === 'yellow' || model.metal === 'rose' || model.metal === 'two', from = metals.gold && metals.of('titanium') ? metals.of('titanium').satin : S.satin, dull = from.clone();
    dull.onBeforeCompile = from.onBeforeCompile; dull.customProgramCacheKey = from.customProgramCacheKey;   // clone() leaves these behind
    dull.color.set(0xc4c5c6); if (gold && model.metal !== 'two') dull.color.copy(S.satin.color);
    const parts = [face.mesh('bezel', S.bezel), heads.mesh('bezel screws', S.screw), slots.mesh('bezel screw slots', S.slot), ring.mesh('ring at the dial', dull), dark.mesh('bezel gaps', M.dark)];
    if (black) parts.push(fill.mesh('bezel, lacquer', S.lacquer));
    return freeing(groupOf('bezel', ...parts), [dull]);
  }

  function buildCrystal({ M, report }) {
    const glass = glasses(M);
    const outer = new Skin(), inner = new Skin(), gasket = new Skin(), p0 = roundRect(D.openX - GAP, D.openY - GAP, D.openR - GAP, 20, 10), N = p0.length, z = (y) => rim(y) + over, dz = slope(z), low = (y) => z(y) - D.glassT;
    const edge = p0.map((p, i) => { const a = p0[(i + N - 1) % N], b = p0[(i + 1) % N], t = unit([b[0] - a[0], b[1] - a[1]]); return { p, n: [t[1], -t[0]] }; }), flat = edge.map(({ p, n }) => [p[0] - SOFT * n[0], p[1] - SOFT * n[1]]), uv = (x, y) => [x / 30, y / 30];
    if (Math.max(sheet(outer, flat, [], z, { uv }), sheet(inner, flat, [], low, { up: -1, uv })) > 1e-3 && report?.warnings) report.warnings.push('the crystal has a hole in it');
    outer.grid(N + 1, 6, (i, j) => {
      const { p, n } = edge[i % N]; if (j === 5) return { p: [...p, low(p[1])], n: [...n, 0] };
      const f = Math.PI / 8 * j, r = SOFT * (1 - Math.sin(f)), y = p[1] - n[1] * r;
      return { p: [p[0] - n[0] * r, y, z(y) - SOFT * (1 - Math.cos(f))], n: unit([n[0] * Math.sin(f), n[1] * Math.sin(f) - dz(y) * Math.cos(f), Math.cos(f)]) };
    });
    gasket.grid(N + 1, 2, (i, j) => { const { p, n } = edge[i % N], d = j ? -0.1 : 0.08; return { p: [p[0] + n[0] * d, p[1] + n[1] * d, low(p[1]) - 0.03], n: [0, 0, 1] }; });   // the seal under the crystal's edge
    return freeing(groupOf('crystal', outer.mesh('crystal top', glass[0], false), inner.mesh('crystal underside', glass[1], false), gasket.mesh('gasket', M.gasket, false)), glass);
  }
  return { buildBezel, buildCrystal, height };
}
