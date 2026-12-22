// Mid-case of the Tudor Pelagos 39: the titanium body with its four lugs, the crown guards and the screw-down crown.
// Everything is satin. The body is cut from flat faces: a tall upright slab along each flank, a narrow sloping bevel
// above it that runs down round the lug's nose, and a thin strip below it. The crown guards are the same bevel and strip
// carried on outwards until they nearly meet, then cut by a round recess about the crown and by a scoop on either side.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, flankX, lugPoint, lugTop, lugUnder } from './dims.js';

const TIP = D.lugTipY, INNER = D.lugGap / 2;

// --- figures read off the pictures here, not in dims.js ---
const BEVEL_W = 0.49;        // NOT IN DIMS: the bevel's width seen from above (dims has its height, 0.6)
const STRIP_H = 0.4, STRIP_W = 0.35;   // NOT IN DIMS: the thin strip along the flank's bottom edge
const EASE = 0.08;           // softened edge of the lugs' inner faces
const NOTCH_R = 0.7;         // NOT IN DIMS: the rounded corner where a lug's inner face meets the case wall
const RECESS_R = 3.9;        // NOT IN DIMS: the round recess the crown sits in, about the crown's axis
const GUARD_R = Math.hypot(D.guardX, D.guardY0);   // the guards' narrow outer face follows a circle about the watch's centre
const SCOOP = { R: 3.7, end: 7.9 };    // NOT IN DIMS: the scoop's radius, and where it runs out on the flank (dims has 6.6)
const FLUTES = 24;           // NOT IN DIMS: counted on two close pictures with the crown unrolled (dims has 40)

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const bisect = (f, a, b) => { const s = f(a) > 0; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if ((f(m) > 0) === s) a = m; else b = m; } return (a + b) / 2; };
const TILE = 1 / BRUSH_TILE;

// ---------------------------------------------------------------- surfaces

/** A surface ruled between two lines of points, P[i] to Q[i]. `toward` says which way it faces: a vector or a function of
 *  the point. The grain runs along the lines, turned by `angle` degrees (a number, or a function of the point: then the
 *  coordinates are summed step by step, so the grain bends without stretching); `uv(p, along, across)` lays it otherwise.
 *  `lift(p)` moves the points between the lines onto a face that is not flat. */
function ruled(P, Q, toward, { cols = 1, angle = 0, uv = null, normal = null, lift = null } = {}) {
  const n = P.length, m = cols + 1, pos = [], nor = [], tex = [], idx = [];
  const at = (i, j) => { const p = P[i], q = Q[i], t = j / cols; const o = [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)]; return lift ? lift(o) : o; };
  const turn = (p) => (typeof angle === 'function' ? angle(p) : angle) * DEG;
  let along = 0, u0 = 0, v0 = 0;
  const lines = [];
  for (let i = 0; i < n; i++) {
    const mid = at(i, cols / 2), wide = Math.hypot(Q[i][0] - P[i][0], Q[i][1] - P[i][1], Q[i][2] - P[i][2]);
    const c = Math.cos(turn(mid)), s = Math.sin(turn(mid));
    if (i) {
      const b = lines[i - 1], d = Math.hypot(mid[0] - b.mid[0], mid[1] - b.mid[1], mid[2] - b.mid[2]);
      along += d; u0 += d * (c + b.c) / 2; v0 += d * (s + b.s) / 2;
    }
    lines.push({ mid, wide, along, c, s, u0, v0 });
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const p = at(i, j), l = lines[i], w = (j / cols - 0.5) * l.wide;
    pos.push(p);
    tex.push(uv ? uv(p, l.along, w) : [(l.u0 + w * l.s) * TILE, (w * l.c - l.v0) * TILE]);
  }
  const facing = (p) => (typeof toward === 'function' ? toward(p) : toward);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const p = pos[i * m + j];
    let v = null;
    if (normal) v = normal(p);
    // where the two lines meet in a point there is no width to measure: step back along the lines until there is
    else for (let k = i, dir = i > n / 2 ? -1 : 1; k >= 0 && k < n && !v; k += dir) {
      const a = at(Math.max(k - 1, 0), j), b = at(Math.min(k + 1, n - 1), j), q0 = P[k], q1 = Q[k];
      const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]];
      const x = [t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]];
      if (Math.hypot(...w) > 0.02 && Math.hypot(...x) > 1e-7) v = x;
    }
    v = v || facing(p);
    if (Math.abs(p[1]) < 1e-9) v = [v[0], 0, v[2]];        // the other half is a mirror image: the two must meet square
    const f = facing(p), l = Math.hypot(...v) * (v[0] * f[0] + v[1] * f[1] + v[2] * f[2] < 0 ? -1 : 1) || 1;
    nor.push([v[0] / l, v[1] / l, v[2] / l]);
  }
  const face = (a, b, d) => {
    const A = pos[a], B = pos[b], C = pos[d], N = nor[a], M = nor[b], O = nor[d];
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...x) < 1e-9) return;
    if (x[0] * (N[0] + M[0] + O[0]) + x[1] * (N[1] + M[1] + O[1]) + x[2] * (N[2] + M[2] + O[2]) > 0) idx.push(a, b, d); else idx.push(a, d, b);
  };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < cols; j++) {
    const a = i * m + j, b = a + m;
    face(a, b, a + 1); face(b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flat(), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex.flat(), 2));
  g.setIndex(idx);
  return g;
}

/** The same surface on the other side of the watch: mirrored left to right, top to bottom, or both. */
function mirrored(g, sx, sy) {
  const o = g.clone();
  for (const name of ['position', 'normal']) {
    const a = o.attributes[name];
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy);
  }
  if (sx * sy < 0) {
    const ix = Array.from(o.index.array);
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    o.setIndex(ix);
  }
  return o;
}

// ---------------------------------------------------------------- outlines

/** Outer wall seen from above. Past y 20 it runs on straighter than flankX(): there the picture's outline is already
 *  narrowed by the bevel coming down round the nose, and following it would cut the nose twice.
 *  NOT IN DIMS: x 13.04 at y 21, 12.55 at 22, 11.83 at the tip. */
function wallX(y) {
  const d = Math.abs(y) - 20;
  return d <= 0 ? flankX(y) : flankX(20) - 0.45 * d - 0.0125 * d * d;
}
function wallNormal(y) {
  const s = (wallX(y + 0.02) - wallX(Math.max(0, y - 0.02))) / (y < 0.02 ? 0.02 + y : 0.04), l = Math.hypot(1, s);
  return [1 / l, -s / l, 0];
}
/** Inner edges of the bevel (on top) and of the strip (underneath); the two come together at the lug's tip. */
const topX = (y) => wallX(y) - mix(BEVEL_W, STRIP_W, smooth(21, TIP, y)) / wallNormal(y)[0];
const lowX = (y) => wallX(y) - STRIP_W / wallNormal(y)[0];
const topSlope = (y) => D.bevel / (wallX(y) - topX(y)), lowSlope = (y) => STRIP_H / (wallX(y) - lowX(y));

/** The underside: level about the case back, hollowed towards the lugs' tips outside the case wall's circle. */
const underZ = (x, y) => lugUnder(y) * smooth(D.caseEndR, 20, Math.hypot(x, y));
const underNormal = (p) => {
  const h = 0.02, dx = (underZ(p[0] + h, p[1]) - underZ(p[0] - h, p[1])) / (2 * h);
  const y1 = Math.min(TIP, p[1] + h), y0 = p[1] - h;
  return [dx, (underZ(p[0], y1) - underZ(p[0], y0)) / (y1 - y0), -1];
};

/** The lug's side profile at a parameter k: k below 0 is the level run (y = 12 + k), 0 to 1 the nose.
 *  Returns y, z and the direction into the metal. */
function profile(k) {
  if (k <= 0) return { y: D.lugRootY + k, z: D.caseTop, in: [0, -1] };
  if (k >= 1) return { y: TIP, z: D.lugTipZ, in: [-1, 0] };
  const e = 1e-4, a = lugPoint(k - e), b = lugPoint(k + e), p = lugPoint(k), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { y: p[0], z: p[1], in: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] };
}
/** The parameter at a given y. */
const paramAt = (y) => (y <= D.lugRootY ? y - D.lugRootY : Math.asin(Math.pow((y - D.lugRootY) / (TIP - D.lugRootY), 1.25)) * 2 / Math.PI);

/**
 * One upright side of a lug with its two edges. The top edge is taken down by `high` measured into the profile, so the
 * bevel follows the nose round; it stops where it meets the strip along the bottom edge, and from that corner the two
 * run to the tip against each other along a straight mitre.
 *   wall, top, low - x of the wall, of the bevel's inner edge and of the strip's inner edge at y
 */
function lugSide({ wall, top, low, high, strip, ks }) {
  const drop = (k) => { const p = profile(k); return { p, y: p.y + high * p.in[0], z: p.z + high * p.in[1] }; };
  const foot = (y) => underZ(wall(y), y) + strip;
  const kc = bisect((k) => { const b = drop(k); return b.z - foot(b.y); }, 0.5, 1);
  const list = [...ks.filter(k => k < kc - 0.004), kc];
  const A = [], B = [], wallTop = [], wallFoot = [], S = [], T = [];
  for (const k of list) {
    const { p, y, z } = drop(k);
    A.push([top(p.y), p.y, p.z]); B.push([wall(y), y, z]);
    wallTop.push([wall(y), y, z]); wallFoot.push([wall(y), y, foot(y)]);
    S.push([wall(y), y, foot(y)]); T.push([low(y), y, underZ(low(y), y)]);
  }
  const corner = B[B.length - 1], tip = [low(TIP), TIP, D.lugTipZ];
  const rest = span(kc, 1, 10).slice(1).map(k => profile(k));
  let far = 0;
  const steps = rest.map((p, i) => { const q = i ? rest[i - 1] : profile(kc); far += Math.hypot(p.y - q.y, p.z - q.z); return far; });
  rest.forEach((p, i) => {
    const f = steps[i] / far;
    A.push([top(p.y), p.y, p.z]); B.push(corner.map((v, c) => mix(v, tip[c], f)));
  });
  for (const f of span(0, 1, 8).slice(1)) {
    const y = mix(corner[1], TIP, f);
    S.push(corner.map((v, c) => mix(v, tip[c], f))); T.push([low(y), y, underZ(low(y), y)]);
  }
  return { A, B, wallTop, wallFoot, S, T, corner };
}

// ---------------------------------------------------------------- body

/** The slanted grain of the narrow faces straightens towards the middle of the side, where the mirrored halves meet:
 *  along the case below y = a, fully turned past y = b. */
const straighten = (deg, a, b) => (p) => deg * smooth(a, b, p[1]);
/** The lug tops' grain, 24 degrees aslant, laid from one table for the whole length so the pieces meet unbroken. */
const TOP_GRAIN = (() => {
  const angle = straighten(24, 4, 10), rows = [];
  let u = 0, v = 0, last = null;
  for (const k of [...span(-D.lugRootY, 0, 60), ...span(0, 1, 200).slice(1)]) {
    const p = profile(k), a = angle([0, p.y]) * DEG;
    if (last) { const d = Math.hypot(p.y - last.y, p.z - last.z); u += d * Math.cos(a); v += d * Math.sin(a); }
    rows.push([k, u, v, a]); last = p;
  }
  return rows;
})();
function topUv(p) {
  const k = paramAt(clamp(p[1], 0, TIP)), n = TOP_GRAIN.length;
  const f = k <= 0 ? (k + D.lugRootY) / D.lugRootY * 60 : 60 + k * 200, i = clamp(Math.floor(f), 0, n - 2);
  const [, u, v, a] = TOP_GRAIN[i].map((c, j) => mix(c, TOP_GRAIN[i + 1][j], f - i)), w = p[0] - topX(p[1]);
  return [(u + w * Math.sin(a)) * TILE, (w * Math.cos(a) - v) * TILE];
}

/** The parts of one quarter of the case, all for x > 0 and y > 0. `flank` holds the slab in pieces, since the crown side
 *  needs a gap in it for the guards. */
function quarter() {
  const notch = [INNER - NOTCH_R, Math.sqrt((D.caseEndR + NOTCH_R) ** 2 - (INNER - NOTCH_R) ** 2)];   // centre of the rounded corner
  const eased = NOTCH_R + EASE, yLow = notch[1] - eased, yLug = notch[1];
  const arcY = span(yLow, yLug, 6).map((y, i, a) => mix(a[0], yLug, 1 - Math.cos((i / 6) * Math.PI / 2)));   // close together at the bottom
  const guardStops = [4.2, SCOOP.end];
  const level = [...new Set([...span(0, 4, 8), ...guardStops, ...span(5, 7.5, 4), ...span(8.5, 12, 7)])].sort((a, b) => a - b);
  const ks = [...level.map(paramAt), ...span(0.02, 1, 46), ...arcY.map(paramAt)].sort((a, b) => a - b);

  const outer = lugSide({ wall: wallX, top: topX, low: lowX, high: D.bevel, strip: STRIP_H, ks });
  const inner = lugSide({ wall: () => INNER, top: () => INNER + EASE, low: () => INNER + EASE, high: EASE, strip: EASE, ks: ks.filter(k => k >= paramAt(yLug) - 1e-9) });

  const metal = [];
  const out = (p) => { const n = wallNormal(p[1]); return [n[0], n[1], 0]; };
  // bevel and strip; on the crown side their grain stays straight as far as the scoop, as it does on the guards
  const edges = (a, b) => [
    ruled(outer.A, outer.B, (p) => { const n = out(p); return [n[0], n[1] + 0.2, 0.8]; }, { cols: 2, angle: straighten(38, a, b) }),
    ruled(outer.S, outer.T, (p) => { const n = out(p); return [n[0], n[1], -0.9]; }, { cols: 2, angle: straighten(-25, a, b) })];
  const slab = (a, b) => {
    const pick = (l) => l.filter(p => p[1] > a - 1e-6 && p[1] < b + 1e-6);
    return ruled(pick(outer.wallTop), pick(outer.wallFoot), out, { normal: out, uv: (p, s) => [s * TILE, p[2] * TILE] });
  };

  // lug tops: level under the bezel, then falling with the profile. Grain lies aslant across the lug.
  const rootX = (y) => Math.sqrt(Math.max(0, (D.caseEndR - 0.1) ** 2 - y * y));
  const cornerX = (y) => (y >= yLug ? INNER + EASE : notch[0] + Math.sqrt(Math.max(0, eased * eased - (Math.max(y, yLow) - notch[1]) ** 2)));
  const leftX = (y, r) => Math.min(notch[0], notch[0] - Math.sqrt(Math.max(0, eased * eased - (y - notch[1]) ** 2)), r);
  const topRows = outer.A.filter((p, i, a) => i === 0 || Math.hypot(p[1] - a[i - 1][1], p[2] - a[i - 1][2]) > 1e-6);
  const topNormal = (p) => { const k = profile(paramAt(clamp(p[1], 0, TIP))); return [0, -k.in[0], -k.in[1]]; };
  const root = topRows.filter(p => p[1] <= yLow + 1e-6), lug = topRows.filter(p => p[1] >= yLow - 1e-6);
  const lap = 0.03;                                        // pieces in one plane lap a little, so no light shows through
  lug.unshift([topX(yLow - lap), yLow - lap, lugTop(yLow - lap)]);
  metal.push(ruled(root.map(p => [rootX(p[1]), p[1], p[2]]), root, [0, 0.3, 1], { uv: topUv, normal: topNormal }));
  metal.push(ruled(lug.map(p => [cornerX(p[1]), p[1], p[2]]), lug, [0, 0.3, 1], { uv: topUv, normal: topNormal }));

  // lugs' inner faces with their eased edges, and the rounded corner that joins them to the case wall
  metal.push(ruled(inner.wallTop, inner.wallFoot, [-1, 0, 0], { normal: () => [-1, 0, 0], uv: (p) => [p[1] * TILE, p[2] * TILE] }));
  metal.push(ruled(inner.A, inner.B, [-1, 0.3, 0.8]), ruled(inner.S, inner.T, [-1, 0, -0.8]));
  const a0 = Math.PI + Math.atan2(notch[1], notch[0]);
  const ring = (r, z) => span(a0, TAU, 9).map((a) => { const x = notch[0] + r * Math.cos(a), y = notch[1] + r * Math.sin(a); return [x, y, z(x, y)]; });
  const toCentre = (p) => [notch[0] - p[0], notch[1] - p[1], 0];
  const cornerTop = ring(NOTCH_R, (x, y) => lugTop(y) - EASE), cornerFoot = ring(NOTCH_R, (x, y) => underZ(x, y) + EASE);
  metal.push(ruled(cornerTop, cornerFoot, toCentre, { normal: toCentre, uv: (p, s) => [p[2] * TILE, s * TILE] }));
  metal.push(ruled(ring(eased, (x, y) => lugTop(y)), cornerTop, (p) => { const t = toCentre(p); return [t[0], t[1], 0.7]; }));
  metal.push(ruled(ring(eased, underZ), cornerFoot, (p) => { const t = toCentre(p); return [t[0], t[1], -0.7]; }));

  // underside: from under the case back out to the strip, round the notch, and on to the tips. Grain runs along the case.
  const rIn = D.backR - 0.5, down = [0, 0, -1], at = (x, y) => [x, y, underZ(x, y)];
  const flat = { cols: 8, normal: underNormal, uv: (p) => [p[1] * TILE, p[0] * TILE], lift: (p) => at(p[0], p[1]) };
  const edge = outer.T.filter((p, i, a) => i === 0 || p[1] - a[i - 1][1] > 1e-6);
  const near = [...edge.filter(p => p[1] < yLow - 1e-3), [lowX(yLow), yLow, underZ(lowX(yLow), yLow)]];
  const past = [[lowX(yLow), yLow, underZ(lowX(yLow), yLow)], ...edge.filter(p => p[1] > yLow + 1e-3)];
  const ringX = (y, r) => Math.sqrt(Math.max(0, r * r - y * y)), rMid = Math.hypot(notch[0], yLow);
  metal.push(ruled(near.map(p => at(ringX(p[1], rIn), p[1])), near.map(p => at(ringX(p[1], rMid), p[1])), down, { ...flat, cols: 2 }));
  metal.push(ruled(near.map(p => at(ringX(p[1], rMid), p[1])), near, down, flat));
  metal.push(ruled(past.map(p => at(cornerX(p[1]), p[1])), past, down, flat));
  const rOut = D.caseEndR - EASE, phi0 = Math.asin((yLow - lap) / rOut);
  const fan = span(phi0, Math.PI / 2, 14);
  metal.push(ruled(fan.map(f => { const r = Math.max(rIn, (yLow - lap) / Math.sin(f)); return at(r * Math.cos(f), r * Math.sin(f)); }), fan.map(f => at(rOut * Math.cos(f), rOut * Math.sin(f))), down, flat));
  // the sliver between the case wall and the near side of the rounded corner, below and on top
  const ySl = notch[1] - eased * notch[1] / (D.caseEndR + NOTCH_R), sliver = [yLow - lap, ...span(yLow, ySl, 3)];
  const wallAt = (y, r) => Math.sqrt(r * r - y * y);
  metal.push(ruled(sliver.map(y => at(wallAt(y, rOut), y)), sliver.map(y => at(leftX(y, notch[0]), y)), down, { ...flat, cols: 1 }));
  metal.push(ruled(sliver.map(y => [wallAt(y, rOut), y, lugTop(y)]), sliver.map(y => [leftX(y, notch[0]), y, lugTop(y)]), [0, 0, 1], { uv: topUv, normal: topNormal }));

  return { metal, slab, edges };
}

/** Half of the crown side between the crown's axis and the plain flank (y > 0): the floor of the recess, the recess's
 *  round wall, and the guard with its two sloping faces, narrow outer face and scoop. */
function guard(slab) {
  const R = RECESS_R, zc = D.crownZ, metal = [slab(0, 4.2), slab(SCOOP.end, 99)];
  const n = wallNormal(SCOOP.end), cx = wallX(SCOOP.end) + SCOOP.R * n[0], cy = SCOOP.end + SCOOP.R * n[1];
  const circle = (y) => Math.sqrt(GUARD_R * GUARD_R - y * y);
  const scoop = (y) => cx - Math.sqrt(Math.max(0, SCOOP.R * SCOOP.R - (y - cy) ** 2));
  const corner = bisect((y) => circle(y) - scoop(y), 6, cy - SCOOP.R + 1e-3);   // where the scoop meets the outer face
  const c0 = corner - 0.07, c1 = corner + 0.05;                       // the corner is broken by a small facet
  const outline = (y) => (y <= c0 ? circle(y) : y >= c1 ? scoop(y) : mix(circle(c0), scoop(c1), (y - c0) / (c1 - c0)));
  const topZ = (x, y) => D.caseTop - topSlope(y) * (x - topX(y)), footZ = (x, y) => lowSlope(y) * (x - lowX(y));
  // the recess cuts each sloping face where its height is that of the round wall
  const cutTop = (a) => { const y = R * Math.cos(a); return Math.min(outline(y), topX(y) + (D.caseTop - zc - R * Math.sin(a)) / topSlope(y)); };
  const cutFoot = (a) => { const y = R * Math.cos(a); return Math.min(outline(y), lowX(y) + (zc - R * Math.sin(a)) / lowSlope(y)); };
  const reach = (a, cut) => cut(a) - wallX(R * Math.cos(a)), atRim = (a, cut) => outline(R * Math.cos(a)) - cut(a) - 1e-6;
  const upMax = bisect((a) => reach(a, cutTop), 0.1, 1.3), upRim = bisect((a) => atRim(a, cutTop), upMax, 0.02);
  const loMax = bisect((a) => reach(a, cutFoot), 0.02, 1.2), loRim = bisect((a) => atRim(a, cutFoot), loMax, 0.002);

  const beyond = (y0) => [...span(y0, c0, 5), c1, ...span(c1, SCOOP.end, 22).slice(1)];
  const face = (max, rim, cut, z, toward, inner) => {
    const ys = [...span(max, rim, 14).map(a => [R * Math.cos(a), cut(a)]), ...beyond(R * Math.cos(rim)).slice(1).map(y => [y, outline(y)])];
    const p = ys.map(([y, x]) => [x, y, z(x, y)]);
    const q = ys.map(([y]) => [wallX(y), y, z(wallX(y), y)]);
    metal.push(ruled(q, p, toward, { cols: 6, uv: (v) => [v[1] * TILE, (v[0] - inner(v[1])) * 1.55 * TILE], normal: (v) => { const s = (z(v[0] + 0.01, v[1]) - z(v[0] - 0.01, v[1])) / 0.02, t = (z(v[0], v[1] + 0.01) - z(v[0], v[1] - 0.01)) / 0.02, k = toward[2] > 0 ? 1 : -1; return [-s * k, -t * k, k]; } }));
    return p;
  };
  const up = face(upMax, upRim, cutTop, topZ, [0.8, 0, 1], topX);
  const lo = face(loMax, loRim, cutFoot, footZ, [0.8, 0, -1], lowX);
  // the upright faces between them: narrow and outermost first, the broken corner, then the scoop back to the flank
  const U = up.slice(14), L = lo.slice(14);
  const grain = { uv: (p, s) => [s * TILE, p[2] * TILE] };
  metal.push(ruled(U.slice(0, 6), L.slice(0, 6), [1, 0.2, 0], grain));
  metal.push(ruled(U.slice(5, 7), L.slice(5, 7), [1, 0.5, 0], grain));
  // the scoop's grain is counted back from where it runs out, so it carries on into the flank's unbroken
  let whole = 0;
  for (let i = 7; i < U.length; i++) whole += Math.hypot(...[0, 1, 2].map(k => (U[i][k] + L[i][k] - U[i - 1][k] - L[i - 1][k]) / 2));
  metal.push(ruled(U.slice(6), L.slice(6), [0.7, 1, 0], { uv: (p, s) => [(s - whole) * TILE, p[2] * TILE], normal: (p) => { const v = [cx - p[0], cy - p[1]]; return [v[0], v[1], 0]; } }));
  // the recess's wall: a piece of a cylinder about the crown's axis, from the flank out to the guard's edges
  const turn = [...span(-loMax, -loRim, 8), ...span(-loRim, upRim, 4).slice(1), ...span(upRim, upMax, 12).slice(1)];
  const rim = turn.map(a => { const y = R * Math.cos(a); return [a < 0 ? cutFoot(-a) : cutTop(a), y, zc + R * Math.sin(a)]; });
  const floor = turn.map(a => { const y = R * Math.cos(a); return [wallX(y) - 0.2, y, zc + R * Math.sin(a)]; });
  const recess = ruled(rim, floor, (p) => [0, -p[1], zc - p[2]], { cols: 2, normal: (p) => [0, -p[1], zc - p[2]] });
  return { metal, recess, corner, max: outline(R) };
}

/** The reference number engraved on the flat underside beside the case back, read from behind with the digits' tops
 *  outwards. NOT IN DIMS: 0.8 high, 3.5 long, centred at x -13.3, y 12.9. The serial number across from it belongs to
 *  one watch and is left out. */
function referenceNumber() {
  const bend = (cx, cy, rx, ry, a, b, n) => span(a, b, n).map(t => [cx + rx * Math.cos(t * DEG), cy + ry * Math.sin(t * DEG)]);
  const DIGITS = {                                         // strokes in a box 0.45 wide and 0.8 high
    2: [[...bend(0.225, 0.565, 0.18, 0.19, 165, -25, 9), [0.04, 0.05], [0.42, 0.05]]],
    5: [[[0.39, 0.75], [0.09, 0.75], [0.06, 0.42], ...bend(0.215, 0.275, 0.19, 0.225, 105, -150, 11)]],
    4: [[[0.33, 0.02], [0.33, 0.75], [0.03, 0.24], [0.44, 0.24]]],
    0: [bend(0.225, 0.4, 0.175, 0.35, 0, 360, 24)],
    7: [[[0.04, 0.75], [0.41, 0.75], [0.17, 0.02]]],
  };
  const cx = -13.3, cy = 12.9, l = Math.hypot(cx, cy), up = [cx / l, cy / l], right = [-up[1], up[0]], pos = [], nor = [], uv = [], idx = [], half = 0.05;
  const put = (x, y) => { const X = cx + right[0] * x + up[0] * y, Y = cy + right[1] * x + up[1] * y; pos.push(X, Y, underZ(X, Y) - 0.02); nor.push(0, 0, -1); uv.push(X * TILE, Y * TILE); };
  [...'25407'].forEach((c, i) => DIGITS[c].forEach((line) => {
    const p = line.map(([x, y]) => [x + (i - 2) * 0.76 - 0.225, y - 0.4]);
    for (let k = 0; k < p.length - 1; k++) {
      const [a, b] = [p[k], p[k + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], e = half * 0.6, o = pos.length / 3;
      put(a[0] - t[0] * e + t[1] * half, a[1] - t[1] * e - t[0] * half); put(b[0] + t[0] * e + t[1] * half, b[1] + t[1] * e - t[0] * half);
      put(b[0] + t[0] * e - t[1] * half, b[1] + t[1] * e + t[0] * half); put(a[0] - t[0] * e - t[1] * half, a[1] - t[1] * e + t[0] * half);
      const cross = right[0] * up[1] - right[1] * up[0];   // the box is seen from behind, so its corners run the other way round
      if (cross > 0) idx.push(o, o + 2, o + 1, o, o + 3, o + 2); else idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }));
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- crown (built along +Z, then laid along +X)

/**
 * Tudor's shield as it stands on this crown: three points along the top with a hollow between each two, a bar across and a
 * short one above it, all one flat-topped plate with three windows cut through. Measured on the end-on pictures: 3.77
 * high and 3.04 wide at the foot. Each edge is a set of closed lines, one inside the other, at a distance d from the
 * outline: the foot, the shoulder and the edge of the flat top.
 */
const SHIELD = (() => {
  const TOP = 1.9, WIDE = 1.52, DIP = 0.32, FOOT = -1.87, BAR = 0.26;
  const side = new THREE.CatmullRomCurve3([[WIDE, TOP], [1.42, 1.3], [1.37, 0.75], [1.34, BAR], [1.23, -0.38], [0.98, -0.98], [0.57, -1.5], [0, FOOT]]
    .map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal').getPoints(70).map(p => [p.x, p.y]);
  const hollow = span(0, 1, 24).map(t => [WIDE * t, TOP - DIP * Math.sin(Math.PI * t)]);
  // the two lines moved inwards by d, then read as x at a height and as height at an x
  const moved = (line, d, sign) => line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] + sign * d * (b[1] - a[1]) / l, p[1] - sign * d * (b[0] - a[0]) / l];
  });
  const read = (line, from, to, v) => {
    const up = line[line.length - 1][from] > line[0][from];
    let i = 0;
    while (i < line.length - 2 && (up ? v > line[i + 1][from] : v < line[i + 1][from])) i++;
    const a = line[i], b = line[i + 1];
    return mix(a[to], b[to], (v - a[from]) / (b[from] - a[from]));
  };
  const at = (d) => {
    const s = moved(side, d, 1), h = moved(hollow, d, 1), sideX = (y) => read(s, 1, 0, y), hollowY = (x) => read(h, 0, 1, x);
    const yc = bisect((y) => hollowY(sideX(y)) - y, 0.7, 2.1);
    return { sideX, hollowY, corner: [sideX(yc), yc], foot: bisect(sideX, -1.2, -2.2) };
  };
  const mirror = (l) => l.map(p => [-p[0], p[1]]).reverse();
  /** The outline moved in by d. */
  const outline = (d) => {
    const o = at(d), half = [...span(0, o.corner[0], 10).map(x => [x, o.hollowY(x)]), ...span(0, 1, 26).slice(1).map(t => { const y = mix(o.corner[1], o.foot, 1 - (1 - t) ** 1.7); return [Math.max(0, o.sideX(y)), y]; })];
    half[half.length - 1][0] = 0;
    return [...half, ...mirror(half).slice(1, -1)];
  };
  /** The upper right window and the field below the bar: d in from the outline, b out from the middle of the bars. */
  const window = (d, b) => {
    const o = at(d), y0 = BAR + b, x1 = o.sideX(y0);
    return [[b, y0], [x1, y0], ...span(y0, o.corner[1], 5).slice(1).map(y => [o.sideX(y), y]), ...span(o.corner[0], b, 6).slice(1).map(x => [x, o.hollowY(x)])];
  };
  const field = (d, b) => {
    const o = at(d), y0 = BAR - b, half = span(0, 1, 20).map(t => { const y = mix(y0, o.foot, 1 - (1 - t) ** 1.7); return [Math.max(0, o.sideX(y)), y]; });
    half[20][0] = 0;
    return [...half, ...mirror(half).slice(1)];
  };
  // foot, shoulder, top: the sides are steep, 0.06 over the height, and the upper edge is softened
  const holes = (d, b) => [window(d, b), mirror(window(d, b)), field(d, b)];
  const steps = [[0, 0.33, 0.165], [0.045, 0.285, 0.12], [0.075, 0.255, 0.09]].map(([d, e, b]) => [outline(d), ...holes(e, b)]);
  const segments = steps[0].flatMap(l => l.map((p, i) => [p, l[(i + 1) % l.length]]));
  const inside = (l, x, y) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };
  /** Distance from the shield's foot, 0 under the metal. */
  const clear = (x, y) => {
    if (inside(steps[0][0], x, y) && !steps[0].slice(1).some(l => inside(l, x, y))) return 0;
    let d = 9;
    for (const [a, b] of segments) { const ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t)); }
    return d;
  };
  return { steps, clear };
})();

/** The plate itself, its flat top at `top`, standing on `ground(r)`. The sides darken towards their foot. */
function shieldGeo(top, ground) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const put = (p, z, n, shade) => { pos.push(p[0], p[1], z); nor.push(...n); uv.push(p[1] * TILE, p[0] * TILE); col.push(shade, shade, shade); return pos.length / 3 - 1; };
  const heights = [(p) => ground(Math.hypot(p[0], p[1])) - 0.02, () => top - 0.035, () => top], shades = [0.3, 0.85, 1];
  SHIELD.steps[0].forEach((_, c) => {
    const lines = SHIELD.steps.map(s => s[c]), n = lines[0].length;
    for (let b = 0; b < 2; b++) {
      const flat = lines[b].map((p, i) => {
        const q = lines[b][(i + 1) % n], s = lines[b + 1][i], e = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...e) || 1;
        let m = [e[1] / l, -e[0] / l];
        const run = (s[0] - p[0]) * m[0] + (s[1] - p[1]) * m[1];             // from this line in to the next one up
        if (run > 0) m = [-m[0], -m[1]];
        const rise = heights[b + 1](s) - heights[b](p), k = Math.hypot(rise, run);
        return [m[0] * rise / k, m[1] * rise / k, Math.abs(run) / k];
      });
      const soft = (i, j) => { const a = flat[(i + n) % n], q = flat[(j + n) % n]; if (a[0] * q[0] + a[1] * q[1] + a[2] * q[2] < 0.85) return a; const v = [a[0] + q[0], a[1] + q[1], a[2] + q[2]], l = Math.hypot(...v); return v.map(x => x / l); };
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, n0 = soft(i, i - 1), n1 = soft(i, i + 1);
        const o = put(lines[b][i], heights[b](lines[b][i]), n0, shades[b]);
        put(lines[b][j], heights[b](lines[b][j]), n1, shades[b]);
        put(lines[b + 1][j], heights[b + 1](), n1, shades[b + 1]);
        put(lines[b + 1][i], heights[b + 1](), n0, shades[b + 1]);
        const P = (k) => pos.slice(3 * (o + k), 3 * (o + k) + 3), A = P(0), B = P(1), C = P(2), f = flat[i];
        const e = [0, 1, 2].map(k => B[k] - A[k]), g = [0, 1, 2].map(k => C[k] - A[k]);
        const way = (e[1] * g[2] - e[2] * g[1]) * f[0] + (e[2] * g[0] - e[0] * g[2]) * f[1] + (e[0] * g[1] - e[1] * g[0]) * f[2];
        if (way > 0) idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
      }
    }
  });
  const [out, ...holes] = SHIELD.steps[2].map(l => l.map(p => new THREE.Vector2(p[0], p[1])));
  const all = [out, ...holes].flat(), base = pos.length / 3;
  for (const p of all) put([p.x, p.y], top, [0, 0, 1], 1);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(out, holes)) {
    const A = all[a], B = all[b], C = all[c], up = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0;
    idx.push(base + a, base + (up ? b : c), base + (up ? c : b));
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(idx);
  return g;
}

function crown(F) {
  const g = new THREE.Group();
  g.name = 'crown';
  const Z = (x) => x - D.crownX0;
  const R = D.crownR, deep = 0.43, land = 0.022, back = 0.22, step = TAU / FLUTES;
  const rimR = 2.97, rimTop = Z(D.crownX1) + 0.12, lip = Z(D.crownX1) - 0.02, front = lip - (R - rimR);

  // the fluted barrel: every flute is two flat faces meeting in a sharp ridge; a cone cuts their front ends to a zigzag
  let pos = [], nor = [], uv = [], col = [], idx = [];
  const P = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z];
  const quad = (p, shade, u, cone = 0) => {
    const e = [0, 1, 2].map(i => p[1][i] - p[0][i]), f = [0, 1, 2].map(i => p[3][i] - p[0][i]);
    const v = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...v) || 1, o = pos.length / 3;
    p.forEach((q, i) => {
      const h = Math.hypot(q[0], q[1]) * Math.SQRT2;       // the cones are smooth round the axis, the flutes flat
      pos.push(...q);
      if (cone) nor.push(q[0] / h, q[1] / h, cone * Math.SQRT1_2); else nor.push(v[0] / l, v[1] / l, v[2] / l);
      uv.push(u[i][0] * TILE, u[i][1] * TILE); col.push(shade[i], shade[i], shade[i]);
    });
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const low = R - deep, zRidge = front, zValley = front + deep, dark = 0.45;
  const cut = () => {
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    g.setIndex(idx);
    pos = []; nor = []; uv = []; col = []; idx = [];
    return g;
  };
  for (let k = 0; k < FLUTES; k++) {
    const m = k * step, v0 = m - step / 2, v1 = m + step / 2, r0 = m - land, r1 = m + land, w = 0.6;
    const side = [[0, 0], [w, 0], [w, 2], [0, 2]].map(([a, b]) => [b + k * 0.7, a]);
    quad([P(v0, low, back - 0.2), P(r0, R, back), P(r0, R, zRidge), P(v0, low, zValley)], [dark, 1, 1, dark], side);
    quad([P(r0, R, back), P(r1, R, back), P(r1, R, zRidge), P(r0, R, zRidge)], [1, 1, 1, 1], side);
    quad([P(r1, R, back), P(v1, low, back - 0.2), P(v1, low, zValley), P(r1, R, zRidge)], [1, dark, dark, 1], side);
    for (const [a, ra, b, rb] of [[v0, low, r0, R], [r0, R, r1, R], [r1, R, v1, low]]) {      // the small cone behind
      const ba = ra === R ? back : back - 0.2, bb = rb === R ? back : back - 0.2;
      quad([P(b, rb, bb), P(a, ra, ba), P(a, low - 0.1, 0), P(b, low - 0.1, 0)], [0.8, 0.8, 0.8, 0.8], side, -1);
    }
  }
  const flutes = cut();
  // the cone in front has the cap's matt finish
  for (let k = 0; k < FLUTES; k++) {
    const m = k * step, at = [[m - step / 2, low], [m - land, R], [m + land, R], [m + step / 2, low]], none = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let i = 0; i < 3; i++) {
      const [a, ra] = at[i], [b, rb] = at[i + 1];
      quad([P(a, ra, front + R - ra), P(b, rb, front + R - rb), P(b, rimR, lip), P(a, rimR, lip)], [1, 1, 1, 1], none, 1);
    }
  }
  const cone = cut();

  // the cap: a thin raised rim, a groove, and a low pillow whose rounded shoulder carries the shield
  const zEnd = Z(D.crownX2), high = 0.17, dome = zEnd - high;
  const pillow = [[2.72, rimTop - 0.1], [2.7, 2.56], [2.64, 2.67], [2.54, 2.755], [2.4, 2.82], [2.22, 2.87], [2.0, 2.9], [1.6, 2.915], [1.0, dome - 0.004], [0, dome]];
  const ground = (r) => { let i = 0; while (i < pillow.length - 2 && r < pillow[i + 1][0]) i++; const a = pillow[i], b = pillow[i + 1]; return mix(a[1], b[1], clamp((a[0] - r) / (a[0] - b[0]), 0, 1)); };
  // close rings where the shield stands: the matt ground is shaded beside its foot, and in the groove round the pillow
  const fine = [...pillow.filter(p => p[0] > 2.1), ...span(2.1, 0, 38).map(r => [r, ground(r)])];
  const shade = (r, z, phi) => Math.min(mix(0.42, 1, smooth(-0.02, 0.2, SHIELD.clear(r * Math.cos(phi), r * Math.sin(phi)))), mix(1, 0.45, smooth(2.6, 2.75, r) * (1 - smooth(2.8, 2.9, r))));
  const matt = merge([cone, lathe([
    [[rimR, lip - 0.02], [rimR, rimTop - 0.05], [rimR - 0.04, rimTop - 0.01], [rimR - 0.08, rimTop], [rimR - 0.13, rimTop - 0.01], [rimR - 0.17, rimTop - 0.05]],
    [[rimR - 0.17, rimTop - 0.05], [2.78, rimTop - 0.12], [2.72, rimTop - 0.1]], fine], { segs: 128, shade })]);

  // the whole crown is bead-blasted, paler than the grounds of the engravings; darker in the flutes and at the shield's foot
  const blast = F.blast.clone();
  blast.color.set(0xb9b5ae); blast.roughness = 0.52; blast.vertexColors = true;
  g.add(solid(merge([flutes, shieldGeo(zEnd, ground), matt]), blast, 'crown-body'));
  g.add(solid(lathe([[[2.3, -0.7], [2.3, 0.05]], [[0, -0.01], [0.01, 0.0], [low - 0.1, 0]].reverse()], { segs: 48 }), F.black, 'crown-neck'));
  // local +Z points out along the watch's +X, local +Y up along its +Z, so the shield stands upright seen from the side
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
  g.position.set(D.crownX0, 0, D.crownZ);
  return g;
}

// ---------------------------------------------------------------- the whole

function solid(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = m.receiveShadow = true;
  return m;
}
function triangles(root) {
  let n = 0;
  root.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

export async function buildCase({ F, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const warn = (ok, text) => { if (!ok && report && report.warnings) report.warnings.push(`case: ${text}`); };

  const q = quarter(), side = guard(q.slab), body = [];
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const parts = sx > 0 ? [...q.metal, ...q.edges(SCOOP.end, SCOOP.end + 4), ...side.metal] : [...q.metal, ...q.edges(4, 10), q.slab(0, 99)];
    for (const g of parts) body.push(sx === 1 && sy === 1 ? g : mirrored(g, sx, sy));
  }
  // the round middle: its wall shows between the lugs and over their roots, its top carries the bezel
  const r = D.caseEndR, t = D.caseTop;
  body.push(lathe([[[r - EASE, 0], [r, EASE]], [[r, t - 0.05], [r - 0.05, t], [14, t]]], { segs: 144 }));
  const round = (z) => span(0, TAU, 144).map(a => [r * Math.cos(a), r * Math.sin(a), z]);
  body.push(ruled(round(t - 0.05), round(EASE), (p) => [p[0], p[1], 0], { normal: (p) => [p[0], p[1], 0], uv: (p, s) => [p[2] * TILE, s * TILE] }));   // upright grain
  group.add(solid(merge(body), F.tiCase, 'case-body'));
  // the recess's wall is in the crown's own shadow, which the light of the page does not know
  const shadow = F.tiCase.clone();
  shadow.color.multiplyScalar(0.3);
  group.add(solid(merge([side.recess, mirrored(side.recess, 1, -1)]), shadow, 'crown-recess'));
  // the seat under the bezel is in shadow on the real watch: a black ring closes the gap that would show daylight
  group.add(solid(lathe([[[r - 0.05, t - 0.02], [r - 0.05, D.bezelZ0 + 0.1]]], { segs: 96 }), F.black, 'case-gap'));

  group.add(solid(referenceNumber(), F.black, 'case-number'));

  const top = crown(F);
  group.add(top);

  const total = triangles(group), box = new THREE.Box3().setFromObject(group);
  warn(total < 50000, `${total} triangles, over 50,000`);
  warn(Math.abs(box.max.y - TIP) < 0.01 && Math.abs(box.min.z - D.lugTipZ) < 0.01, `the lug tips are at y ${box.max.y.toFixed(2)}, z ${box.min.z.toFixed(2)}`);
  warn(Math.abs(box.max.x - D.crownX2) < 0.03, `the crown reaches x ${box.max.x.toFixed(2)}, not ${D.crownX2}`);
  warn(side.corner > 5 && side.corner < 6, `the guard's corner is at y ${side.corner.toFixed(2)}`);
  if (report) report.case = { triangles: { body: triangles(group) - triangles(top), crown: triangles(top) }, guardCorner: +side.corner.toFixed(2), flutes: FLUTES };
  return { group };
}
