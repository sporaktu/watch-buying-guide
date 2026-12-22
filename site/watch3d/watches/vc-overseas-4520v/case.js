// The Overseas's mid-case with its four lugs, and the crown.
//
// Each side's polished flank is ONE surface, x = under(y) + lean(z): the outline of the underside, widening upwards on a
// gently bowed section. The bevel's lower edge trims it above and the underside below. That lean is what puts the knee in
// the outline seen from the front: past the crease the bevel's edge falls, and the widest line falls in with it.
// Every edge is worked out once (edgeT, edgeL, edgeU) and handed to both its neighbours, so the sheets close exactly:
//   edgeT  brushed top / bevel     edgeL  bevel / flank     edgeU  flank / underside
// t runs 0..1 along the flat part of the case (middle to crease) and 1..2 down the lug (crease to tip).
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, flatRing, bevelPlate, merge } from '../../kit/geo.js';
import { D, OUTLINE, halfWidth, underZ } from './dims.js';
import { BAND } from './band.js';
import { crossOutline } from './emblem.js';

// NOT IN DIMS: the flank leans in towards the back by 1.85 to 1.9 over its height. Read as the underside's half width on
// the maker's back picture (12.7 at |y| 19.2, 13.6 at 17.5, 16.4 at 10.3) against OUTLINE. A little more near the foot [E].
const LEAN = 0.5813, LEAN_BOW = 0.04;
// NOT IN DIMS: the underside's outline, a smooth curve fitted so that the widest line lies within 0.06 of OUTLINE.
const UNDER = [18.585, -17.8249, 15.7748, -5.5814];     // powers 0, 2, 3, 4 of |y| / 24
// NOT IN DIMS: the bevel's depth: 0.35 at 3 o'clock to 1.15 at the crease (levelled side picture, 24.9 px/mm: 0.4 and 1.1).
const DROP0 = 0.35, DROP_SLOPE = 0.0415;
const KNEE_Y = 19.4;      // NOT IN DIMS: the bevel's lower edge breaks 0.8 nearer the middle than its upper (front picture)
const TIP_DROP = 0.3;     // the bevel's depth at the lug's tip [E]
const FALL_BOW = 0.2;     // NOT IN DIMS: the falling top is bowed up by about 0.25 (side picture), not straight
const BEVEL0 = 0.35, BEVEL_SLOPE = 0.047;               // dims' BEVEL table as one straight line, within 0.05
const UNDER_KNEE = 17;    // where the flank's rows meet the underside at the crease; only a mesh choice
const TOP_IN = 19.3, UNDER_IN = 18.2;                   // hidden joins under the bezel's ring and the back's
// NOT IN DIMS: the bridge between the two lugs of an end stands lower than the lugs and rolls down to the slot.
const BRIDGE_STEP = 0.1, BRIDGE_ROLL = 1.55, BRIDGE_FROM = 18.6;
// The slot's floor from the bridge's edge to the underside [E]; clear of the first link's tab at its resting angle.
const SLOT_FLOOR = [[D.slotTopY, null], [21.62, 3.45], [20.75, 3.0], [20.1, 2.2], [19.8, 1.1], [D.slotBackY, underZ(D.slotBackY)]];
const HOLE_R = 0.8;       // NOT IN DIMS: the screw hole in the two lugs on the 9 o'clock side (none on the crown's side)
const HOLE = BAND.pin0;   // its place: the bracelet's first screw, which is what it holds

const HALF_SLOT = D.slotW / 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const mix = (a, b, t) => a + (b - a) * t;
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));

const lean = (z) => LEAN * z - LEAN_BOW * z * z;
const leanSlope = (z) => LEAN - 2 * LEAN_BOW * z;
const under = (y) => { const q = Math.abs(y) / 24; return UNDER[0] + q * q * (UNDER[1] + q * (UNDER[2] + q * UNDER[3])); };
const underSlope = (a) => { const q = a / 24; return q * (2 * UNDER[1] + q * (3 * UNDER[2] + q * 4 * UNDER[3])) / 24; };
const flankX = (y, z) => under(y) + lean(z);

// The end face: the straight line from the top's tip to the underside's.
const END = [D.lugY - D.lugTipUnderY, D.lugTipTop - D.lugTipUnderZ], END_L = Math.hypot(...END);
const TIP_Z = D.lugTipTop - TIP_DROP, TIP_Y = D.lugY - TIP_DROP * END[0] / END[1];
const KNEE_Z = D.caseTop - DROP0 - DROP_SLOPE * KNEE_Y;

/** The top's height at |y| = a. */
function topAt(a) {
  const t = (a - D.creaseY) / (D.lugY - D.creaseY);
  return t <= 0 ? D.caseTop : mix(D.caseTop, D.lugTipTop, t) + FALL_BOW * 4 * t * (1 - t);
}
/** The bridge's height: one smooth roll, without the lugs' crease. */
const bridgeZ = (a) => { const t = clamp01((a - 19.2) / (D.slotTopY - 19.2)); return D.caseTop - BRIDGE_STEP - BRIDGE_ROLL * t * t; };

const edgeL = (t) => {
  const y = t <= 1 ? KNEE_Y * t : mix(KNEE_Y, TIP_Y, t - 1);
  const z = t <= 1 ? D.caseTop - DROP0 - DROP_SLOPE * y : mix(KNEE_Z, TIP_Z, t - 1) + FALL_BOW * 4 * (t - 1) * (2 - t);
  return [flankX(y, z), y, z];
};
const topMain = (y) => flankX(y, D.caseTop - DROP0 - DROP_SLOPE * y) - BEVEL0 - BEVEL_SLOPE * y;
const CREASE_X = topMain(D.creaseY), TIP_X = halfWidth(D.lugY) - 0.38;
const edgeT = (t) => {
  if (t <= 1) { const y = D.creaseY * t; return [topMain(y), y, D.caseTop]; }
  const y = mix(D.creaseY, D.lugY, t - 1);
  return [mix(CREASE_X, TIP_X, t - 1) + 0.05 * 4 * (t - 1) * (2 - t), y, topAt(y)];
};
const edgeU = (t) => {
  const y = t <= 1 ? UNDER_KNEE * t : mix(UNDER_KNEE, D.lugTipUnderY, t - 1), z = underZ(y);
  return [flankX(y, z), y, z];
};

function part(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = m.receiveShadow = true;
  return m;
}

const alongY = (p, o) => { o[0] = p[1] / BRUSH_TILE; o[1] = p[0] / BRUSH_TILE; };
const alongX = (p, o) => { o[0] = p[0] / BRUSH_TILE; o[1] = p[2] / BRUSH_TILE; };
/** A sheet through rows of points, turned to face the way `normal(p)` says; exact: take those normals, else the grid's own. */
function sheet(rows, normal, { uv = alongY, exact = true, shade = null } = {}) {
  const build = (flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { const p = rows[i][j]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; },
    (i, j, o) => uv(rows[i][j], o), { flip, color: shade ? (i, j, o) => { o[0] = o[1] = o[2] = shade(i, j); } : null });
  const facing = (g) => {
    const P = g.attributes.position, N = g.attributes.normal;
    let d = 0;
    for (let k = 0; k < P.count; k++) { const n = normal([P.getX(k), P.getY(k), P.getZ(k)]); d += n[0] * N.getX(k) + n[1] * N.getY(k) + n[2] * N.getZ(k); }
    return d;
  };
  let g = build(false);
  if (facing(g) < 0) { g.dispose(); g = build(true); }
  if (exact) {
    const P = g.attributes.position, N = g.attributes.normal;
    for (let k = 0; k < P.count; k++) { const n = normal([P.getX(k), P.getY(k), P.getZ(k)]), l = Math.hypot(...n); N.setXYZ(k, n[0] / l, n[1] / l, n[2] / l); }
  }
  return g;
}
/** A flat polygon in the plane x = at, from points [y, z, shade], facing `dir` along x. */
function wall(poly, at, dir) {
  const faces = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []);
  const g = new THREE.BufferGeometry(), idx = [];
  for (const [a, b, c] of faces) {
    const A = poly[a], B = poly[b], C = poly[c], ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    if (ccw === dir > 0) idx.push(a, b, c); else idx.push(a, c, b);
  }
  const f = (n, fn) => new THREE.Float32BufferAttribute(poly.flatMap(fn), n);
  g.setAttribute('position', f(3, p => [at, p[0], p[1]]));
  g.setAttribute('normal', f(3, () => [dir, 0, 0]));
  g.setAttribute('uv', f(2, p => [p[0] / BRUSH_TILE, p[1] / BRUSH_TILE]));
  g.setAttribute('color', f(3, p => [p[2], p[2], p[2]]));
  g.setIndex(idx);
  return g;
}

/** The flank's outward normal on side s; exact, since the flank is a sum of a curve in y and one in z. */
const flankNormal = (s) => (p) => [s, -underSlope(Math.abs(p[1])) * Math.sign(p[1]), -leanSlope(p[2])];

const underNormal = (p) => { const h = 1e-3; return [0, (underZ(p[1] + h) - underZ(p[1] - h)) / (2 * h), -1]; };

/** One side of the case (s: +1 the crown's), as lists of geometries by finish. */
function side(s, out) {
  const NV = 13, MAIN = 44, FALL = 16, HOLE_FROM = 4;
  const place = (sy) => ([x, y, z]) => [s * x, sy * y, z];
  const onFlank = (y, z) => [flankX(y, z), y, z];
  const column = (t) => { const u = edgeU(t), l = edgeL(t); return range(0, 1, NV - 1).map(v => onFlank(mix(u[1], l[1], v), mix(u[2], l[2], v))); };
  const main = range(-1, 1, 2 * MAIN);
  out.polished.push(sheet(main.map(t => column(Math.abs(t)).map(place(Math.sign(t) || 1))), flankNormal(s)));
  const across = (t) => { const a = edgeT(t), b = edgeL(t); return range(0, 1, 4).map(w => a.map((v, i) => mix(v, b[i], w))); };
  const up = (p) => [s, 0, 1];
  out.polished.push(sheet(main.map(t => across(Math.abs(t)).map(place(Math.sign(t) || 1))), up, { exact: false }));

  // the flat top, from under the bezel out to the bevel
  const flat = range(-1, 1, 2 * MAIN).map(t => {
    const e = edgeT(Math.abs(t)), y = e[1] * (Math.sign(t) || 1), a = Math.max(HALF_SLOT, Math.sqrt(Math.max(0, TOP_IN ** 2 - y * y)));
    return range(a, e[0], 4).map(x => [s * x, y, D.caseTop]);
  });
  out.brushed.push(sheet(flat, () => [0, 0, 1]));
  // the underside, from under the back's ring out to the flank
  const foot = [...range(-2, -1, FALL), ...main.slice(1, -1), ...range(1, 2, FALL)].map(t => {
    const e = edgeU(Math.abs(t)), y = e[1] * (Math.sign(t) || 1), a = Math.max(HALF_SLOT, Math.sqrt(Math.max(0, UNDER_IN ** 2 - y * y)));
    return range(a, e[0], 4).map(x => [s * x, y, e[2]]);
  });
  out.brushed.push(sheet(foot, underNormal));

  for (const sy of [1, -1]) {
    const at = place(sy), lug = range(1, 2, FALL);
    const cols = lug.map(column);
    if (s > 0) out.polished.push(sheet(cols.map(c => c.map(at)), flankNormal(s)));
    else {
      // the last rows open round the screw hole: a fan from the rows' own edge points in to the circle
      out.polished.push(sheet(cols.slice(0, HOLE_FROM + 1).map(c => c.map(at)), flankNormal(s)));
      const box = cols.slice(HOLE_FROM), rim = [...box.map(c => c[0]), ...box[box.length - 1].slice(1), ...box.slice(0, -1).reverse().map(c => c[NV - 1]), ...box[0].slice(0, -1).reverse()];
      const ring = (p, r) => { const a = Math.atan2(p[2] - HOLE[1], p[1] - HOLE[0]); return [HOLE[0] + r * Math.cos(a), HOLE[1] + r * Math.sin(a)]; };
      const fan = range(0, 1, 7).map(w => rim.map(p => { const c = ring(p, HOLE_R); return at(w === 0 ? p : onFlank(mix(p[1], c[0], w), mix(p[2], c[1], w))); }));
      out.polished.push(sheet(fan, flankNormal(s)));
      const mid = flankX(...HOLE), depth = mid - 0.72;
      const round = range(0, TAU, 40).map(a => [HOLE[0] + HOLE_R * Math.cos(a), HOLE[1] + HOLE_R * Math.sin(a)]);
      out.dark.push(sheet([0, 1].map(w => round.map(([y, z]) => at([mix(flankX(y, z), depth - 0.3, w), y, z]))), (p) => [0, sy * HOLE[0] - p[1], HOLE[1] - p[2]]));
      const floor = flatRing(0, HOLE_R + 0.02, 0, { segs: 40 }); floor.rotateY(-Math.PI / 2); floor.translate(-(depth - 0.22), sy * HOLE[0], HOLE[1]);
      out.dark.push(floor);
      // the screw's head: two halves either side of the slot
      for (const h of [0, Math.PI]) {
        const r = HOLE_R - 0.05, a0 = Math.asin(0.11 / r), g = bevelPlate(range(a0, Math.PI - a0, 20).map(a => [r * Math.cos(a), r * Math.sin(a)]), -0.2, 0, 0.05);
        g.rotateZ(h + 0.5); g.rotateY(-Math.PI / 2); g.translate(-depth, sy * HOLE[0], HOLE[1]);
        out.screw.push(g);
      }
    }
    out.polished.push(sheet(lug.map(t => across(t).map(at)), () => [s, sy, 1], { exact: false }));
    // the falling top
    const topN = (p) => { const a = Math.abs(p[1]), h = 1e-3; return [0, -sy * (topAt(a + h) - topAt(Math.max(D.creaseY, a - h))) / (a - h < D.creaseY ? a + h - D.creaseY : 2 * h), 1]; };
    out.brushed.push(sheet(lug.map(t => { const e = edgeT(t); return range(HALF_SLOT, e[0], 5).map(x => at([x, e[1], e[2]])); }), topN));
    // the end face
    const eU = edgeU(2), eL = edgeL(2), eT = edgeT(2);
    const rows = range(0, 1, 6).map(w => onFlank(mix(eU[1], eL[1], w), mix(eU[2], eL[2], w))); rows.push(eT);
    out.satin.push(sheet(rows.map(e => range(HALF_SLOT, e[0], 4).map(x => at([x, e[1], e[2]]))), () => [0, sy * END[1], -END[0]], { uv: alongX }));
    // the slot's side: the whole step from the bridge's side to the lug's end
    const poly = [];
    for (const y of [...range(BRIDGE_FROM, D.creaseY, 4), ...range(D.creaseY, D.lugY, 12).slice(1)]) poly.push([y, topAt(y), 0.95]);
    for (const y of range(D.lugTipUnderY, D.slotBackY, 6)) poly.push([y, underZ(y), 0.9]);
    for (const [y, z] of SLOT_FLOOR.slice(0, -1).reverse()) poly.push([y, z ?? bridgeZ(y), 0.4]);
    for (const y of range(D.slotTopY, BRIDGE_FROM, 12).slice(1)) poly.push([y, bridgeZ(y), 0.7]);
    out.shade.push(wall(poly.map(p => [sy * p[0], p[1], p[2]]), s * HALF_SLOT, -s));
  }
}

/** What lies between the two lugs of each end: the bridge, the slot's floor, the underside's strip. */
function middle(out) {
  for (const sy of [1, -1]) {
    const xs = range(-HALF_SLOT, HALF_SLOT, 12), h = 1e-3;
    out.brushed.push(sheet(range(BRIDGE_FROM, D.slotTopY, 24).map(y => xs.map(x => [x, sy * y, bridgeZ(y)])),
      (p) => { const a = Math.abs(p[1]); return [0, -sy * (bridgeZ(a) - bridgeZ(a - h)) / h, 1]; }));
    const F = SLOT_FLOOR.map(([y, z]) => [y, z ?? bridgeZ(y)]);
    for (let i = 1; i < F.length; i++) {
      const [a, b] = [F[i - 1], F[i]], dark = [0.75, 0.42, 0.3, 0.3, 0.42, 0.7];
      out.shade.push(sheet([a, b].map(([y, z]) => xs.map(x => [x, sy * y, z])), () => [0, sy * (a[1] - b[1]), -(a[0] - b[0])], { uv: alongX, shade: (k) => dark[i - 1 + k] }));
    }
    out.brushed.push(sheet(range(0, 1, 3).map(w => xs.map(x => { const y = mix(Math.sqrt(UNDER_IN ** 2 - x * x), D.slotBackY, w); return [x, sy * y, underZ(y)]; })), underNormal));
  }
  // closed in to the bore, under the bezel and over the back
  out.brushed.push(flatRing(D.boreR, TOP_IN + 0.15, D.caseTop - 0.02, { tile: BRUSH_TILE }), flatRing(D.boreR, UNDER_IN + 0.15, 0.02, { down: true, tile: BRUSH_TILE }));
  out.dark.push(lathe([[[D.boreR, D.caseTop - 0.02], [D.boreR, 0.02]]], { segs: 128 }));
}

// The crown, along +Z from D.crownX0. Its flutes are flat facets: crest, side, narrow floor, side.
const FL = { in: { half: 0.19, deep: 0.2 }, out: { half: 0.345, deep: 0.43 }, floor: 0.03 };   // [E] off the pictures: they widen outwards
const CROWN_L = D.crownX1 - D.crownX0, SHOULDER = 1.98, SHOULDER_R = 2.5;
const FACE_R = 2.2, EDGE_R = 2.14, DOME = 0.05;
const CROSS = 3.4, RELIEF = 0.16;      // [R] the cross 3.4 to 3.5 over its arms on the side picture; heights [E]
const LINE_OUT = 0.11, LINE_IN = 0.07;                  // [E] the raised line's foot outside and inside the cross's outline

/** Largest radius the crown's turned blank has at z. */
function blank(z) {
  if (z < 0.26) return mix(2.66, D.crownR, z / 0.26);
  if (z <= SHOULDER) return D.crownR;
  const q = clamp01((z - SHOULDER) / (CROWN_L - SHOULDER));
  return SHOULDER_R + (D.crownR - SHOULDER_R) * Math.pow(1 - Math.pow(q, 1.6), 1 / 1.6);
}
function flutes() {
  const pitch = TAU / D.flutes, list = [];
  const corner = (k, z) => {                            // the section's corners over one pitch, from the crest's first edge
    const w = z / CROWN_L, half = mix(FL.in.half, FL.out.half, w), deep = mix(FL.in.deep, FL.out.deep, w), R = D.crownR;
    const [mm, r] = [[half, R], [pitch * R - half, R], [pitch * R - FL.floor, R - deep], [pitch * R + FL.floor, R - deep], [pitch * R + half, R]][k];
    return [r * Math.cos(mm / R), r * Math.sin(mm / R)];
  };
  for (let n = 0; n < D.flutes; n++) {
    const c = Math.cos(n * pitch), s = Math.sin(n * pitch);
    [5, 8, 1, 8].forEach((nu, k) => {
      const at = (u, z) => { const a = corner(k, z), b = corner(k + 1, z); return [mix(a[0], b[0], u), mix(a[1], b[1], u)]; };
      const meet = (u, lo, hi) => {                     // where the facet comes out through the blank; lo is inside it (1e-5: a crest edge lies on it)
        for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (blank(m) + 1e-5 >= Math.hypot(...at(u, m))) lo = m; else hi = m; }
        return lo;
      };
      const put = (nz, zAt, onBlank) => { const g = gridGeo(nu + 1, nz + 1, (i, j, o) => {
        const u = i / nu, z = zAt(u, j / nz); let [x, y] = at(u, z);
        if (onBlank) { const f = Math.min(blank(z), 9) / Math.hypot(x, y); x *= f; y *= f; }
        o[0] = x * c - y * s; o[1] = x * s + y * c; o[2] = z;
      }, (i, j, o) => { o[0] = i / nu; o[1] = j / nz; });
        if (onBlank) {                                  // one turned surface, whichever facet it is cut from
          const X = g.attributes.position, h = 2e-3;
          for (let v = 0; v < X.count; v++) {
            const x = X.getX(v), y = X.getY(v), z = X.getZ(v), a = Math.max(0, z - h), b = Math.min(CROWN_L, z + h), q = Math.hypot(x, y);
            const f = (blank(b) - blank(a)) / (b - a), l = Math.hypot(1, f);
            g.attributes.normal.setXYZ(v, x / q / l, y / q / l, -f / l);
          }
        }
        list.push(g);
      };
      const z0 = (u) => meet(u, 1, 0), z1 = (u) => meet(u, 1, CROWN_L);
      put(6, (u, v) => mix(z0(u), z1(u), v), false);
      put(2, (u, v) => z0(u) * v, true);
      put(7, (u, v) => mix(z1(u), CROWN_L, Math.sin(v * Math.PI / 2)), true);
    });
  }
  return merge(list);
}
/** The outline moved outwards by `d` (inwards when negative), corners mitred. Sharp tips are drawn in evenly, so that at LINE_OUT none reaches further than `most`. */
function offset(P, d, most = 0.24) {
  return P.map((p, i) => {
    const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
    const n = (u, v) => { const x = v[0] - u[0], y = v[1] - u[1], l = Math.hypot(x, y); return [y / l, -x / l]; };
    const m = n(a, p), q = n(p, b), k = 1 / (1 + m[0] * q[0] + m[1] * q[1]);
    const x = (m[0] + q[0]) * k, y = (m[1] + q[1]) * k, f = d * (d > 0 ? Math.min(1, most / (Math.hypot(x, y) * LINE_OUT)) : 1);
    return [p[0] + x * f, p[1] + y * f];
  });
}
/** The cap's domed face with the cross embossed on it. The mesh follows the cross's own edges, so they stay clean at any distance. */
function capFace(rim) {
  const P = crossOutline(CROSS);         // straight edges are never cut up: points in a line make sliver triangles
  const dome = (x, y) => rim + DOME * (1 - (x * x + y * y) / (FACE_R * FACE_R));
  const tilt = (x, y) => [2 * DOME * x / (FACE_R * FACE_R), 2 * DOME * y / (FACE_R * FACE_R)];
  const list = [];
  const flat = (outer, holes, lift) => {
    const V = (Q) => Q.map(q => new THREE.Vector2(q[0], q[1])), pts = [outer, ...holes].flat(), pos = [], nor = [], idx = [];
    for (const [x, y] of pts) { const [tx, ty] = tilt(x, y), l = Math.hypot(tx, ty, 1); pos.push(x, y, dome(x, y) + lift); nor.push(tx / l, ty / l, 1 / l); }
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(V(outer), holes.map(V))) {
      const [A, B, C] = [pts[i], pts[j], pts[k]];
      if ((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0) idx.push(i, j, k); else idx.push(i, k, j);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flat(), 2)); g.setIndex(idx);
    list.push(g);
  };
  // Across the raised line, w 0 to 1: a flat wall up, a rounded crest, a flat gentler way down to the arm's own face. The
  // table is its steepness; flat walls each hold one tone, where a wave would show as a bundle of hairlines.
  const T = [[0, 0], [0.06, 1], [0.5, 1], [0.64, -0.42], [0.94, -0.42], [1, 0]];
  const steep = (w) => { for (let i = 1; i < T.length; i++) if (w <= T[i][0]) return mix(T[i - 1][1], T[i][1], (w - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return 0; };
  const ws = [0, 0.03, 0.06, 0.2, 0.35, 0.5, 0.535, 0.57, 0.605, 0.64, 0.8, 0.94, 0.97, 1], hs = [0];
  for (let i = 1; i < ws.length; i++) hs.push(hs[i - 1] + (ws[i] - ws[i - 1]) * (steep(ws[i]) + steep(ws[i - 1])) / 2);
  const tall = RELIEF / Math.max(...hs), loops = ws.map(w => offset(P, mix(LINE_OUT, -LINE_IN, w)));
  for (let e = 0; e < P.length; e++) {
    const a = P[e], b = P[(e + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
    const g = gridGeo(ws.length, 2, (i, j, o) => {
      const p = loops[i][e], q = loops[i][(e + 1) % P.length];
      o[0] = mix(p[0], q[0], j); o[1] = mix(p[1], q[1], j); o[2] = dome(o[0], o[1]) + hs[i] * tall;
    }, (i, j, o) => { o[0] = i; o[1] = j; }, { flip: true });
    const X = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < ws.length; i++) {
      const slope = steep(ws[i]) * tall / (LINE_OUT + LINE_IN);
      for (let j = 0; j < 2; j++) {
        const k = i * 2 + j, t = tilt(X.getX(k), X.getY(k)), nx = t[0] + out[0] * slope, ny = t[1] + out[1] * slope, l = Math.hypot(nx, ny, 1);
        N.setXYZ(k, nx / l, ny / l, 1 / l);
      }
    }
    list.push(g);
  }
  flat(range(0, TAU, 160).slice(0, -1).map(a => [EDGE_R * Math.cos(a), EDGE_R * Math.sin(a)]), [loops[0]], 0);
  flat(loops[loops.length - 1], [], hs[hs.length - 1] * tall);
  return merge(list);
}
function crown(M) {
  const rim = D.capX1 - D.crownX0 - RELIEF - DOME, foot = rim + DOME * (1 - (EDGE_R / FACE_R) ** 2);
  const disc = capFace(rim);
  const turned = lathe([
    // collar and tube between case and crown: two rings, buried in the leaning flank
    [[2.62, -2.1], [2.62, -0.36], [2.56, -0.3]], [[2.56, -0.3], [2.32, -0.3]], [[2.32, -0.3], [2.32, -0.18], [2.27, -0.13]],
    [[2.27, -0.13], [1.95, -0.13]], [[1.95, -0.13], [1.95, 0.02]],
    [[1.9, 0], [2.67, 0]],                              // the crown's inner face
    [[SHOULDER_R + 0.01, CROWN_L], [2.3, CROWN_L]],     // its outer face, round the cap
    [[D.capR, CROWN_L - 0.1], [D.capR, rim - 0.1], [D.capR - 0.02, rim - 0.04], [D.capR - 0.06, rim]],
    [[D.capR - 0.06, rim], [2.24, rim]], [[2.24, rim], [2.24, rim - 0.08]], [[2.24, rim - 0.06], [FACE_R - 0.02, rim - 0.06]],
    [[FACE_R, rim - 0.07], [FACE_R, foot - 0.045], [FACE_R - 0.012, foot - 0.02], [FACE_R - 0.03, foot - 0.005], [EDGE_R, foot]],
  ], { segs: 128 });
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(flutes(), M.polished, 'crown flutes'), part(turned, M.polished, 'crown rings'), part(disc, M.polished, 'crown cap with the cross'));
  g.rotation.y = Math.PI / 2;
  g.position.set(D.crownX0, 0, D.crownZ);
  return g;
}

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group(), out = { polished: [], brushed: [], satin: [], shade: [], dark: [], screw: [] };
  group.name = 'case';
  side(1, out); side(-1, out); middle(out);
  const shade = M.satin.clone(); shade.vertexColors = true;
  const body = part(merge(out.polished), M.polished, 'case flanks and bevels');
  const head = crown(M);
  group.add(body, part(merge(out.brushed), M.brushed, 'case top and underside'), part(merge(out.satin), M.satin, 'lug end faces'),
    part(merge(out.shade), shade, 'lug slots'), part(merge(out.dark), F.dark, 'case bore and screw holes'), part(merge(out.screw), M.polished, 'lug screws'), head);

  // Checks on what was built, not on dims.js.
  body.geometry.computeBoundingBox();
  const box = body.geometry.boundingBox, wide = box.max.x - box.min.x, long = box.max.y - box.min.y;
  const widest = range(0, 2, 2000).map(edgeL), off = OUTLINE.filter(p => p[0] < 23.5).map(([y, x]) => {
    const e = widest.reduce((b, q) => (Math.abs(q[1] - y) < Math.abs(b[1] - y) ? q : b));
    return Math.abs(e[0] - x);
  });
  // the collar must be inside the steel wherever its front edge (x -0.36) stands off the flank, all the way round
  const bury = Math.min(...range(0, TAU, 72).map(a => flankX(2.62 * Math.cos(a), D.crownZ + 2.62 * Math.sin(a)) - (D.crownX0 - 2.1)));
  let tris = 0, draws = 0;
  group.traverse(o => { if (o.isMesh) { draws++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  const r3 = (v) => +v.toFixed(3);
  report.case = { across: r3(wide), overLugs: r3(long), outlineOff: r3(Math.max(...off)), crownBuried: r3(bury), triangles: tris, draws };
  const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  warn(Math.abs(wide - D.caseW) <= 0.05, `${r3(wide)} across, not ${D.caseW}`);
  warn(Math.abs(long - 2 * D.lugY) <= 0.05, `${r3(long)} over the lugs, not ${2 * D.lugY}`);
  warn(Math.max(...off) <= 0.08, `the outline is ${r3(Math.max(...off))} off the measured one`);
  warn(bury >= 0.2, 'the crown does not meet the flank');
  warn(tris <= 90000 && draws <= 14, `${tris} triangles in ${draws} draw calls`);
  return { group, dispose() { shade.dispose(); } };
}
