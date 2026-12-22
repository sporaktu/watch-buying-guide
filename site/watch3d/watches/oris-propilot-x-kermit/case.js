// The mid-case of the ProPilot X: a faceted, brushed titanium body with straight lugs, two angular crown guards at 3
// o'clock and none at 9, and the crown with its raised ORIS. One facet, one patch: no normal is shared across a crease, and
// the creases carry a hairline round of their own (Surface.crease) that catches the light as the real edges do.
//
// Read off the maker's straight-on front (outline), Worn & Wound's side-on picture (heights) and aBlogtoWatch's and
// Revolution's crown pictures. The front picture shows the crown and guards half a millimetre low, which is the camera
// standing off axis over a deeper part: they are built level with the dial's 3 o'clock.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU } from '../../kit/geo.js';
import { D, lugTopZ } from './dims.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const move = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const range = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i));

/** Gathers patches into one geometry with normals, brushing coordinates (mm / BRUSH_TILE, u along the grain) and a grey. */
export class Surface {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }

  vertex(p, n, u, v, grey) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.U.push(u, v); this.C.push(grey, grey, grey);
    return this.P.length / 3 - 1;
  }

  /** A triangle wound to face the way its corners' normals point. */
  tri(a, b, c) {
    const at = (i) => this.P.slice(3 * i, 3 * i + 3), n = (i) => this.N.slice(3 * i, 3 * i + 3);
    const A = at(a), f = cross(sub(at(b), A), sub(at(c), A)), m = n(a).map((v, i) => v + n(b)[i] + n(c)[i]);
    if (dot(f, m) >= 0) this.I.push(a, b, c); else this.I.push(a, c, b);
  }

  /** A flat facet from its outline. `out` is a rough outward direction, `grain` the way it is brushed. */
  facet(pts, out, grain, grey = 1) {
    let n = [0, 0, 0];
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; n = move(n, cross(p, q), 1); });
    n = unit(n);
    if (dot(n, out) < 0) n = n.map(v => -v);
    const g = unit(move(grain, n, -dot(grain, n))), h = cross(n, g);
    const flat = pts.map(p => new THREE.Vector2(dot(p, g), dot(p, h)));
    const at = pts.map((p, i) => this.vertex(p, n, flat[i].x / BRUSH_TILE, flat[i].y / BRUSH_TILE, typeof grey === 'function' ? grey(p) : grey));
    for (const f of THREE.ShapeUtils.triangulateShape(flat, [])) this.tri(at[f[0]], at[f[1]], at[f[2]]);
    return n;
  }

  /** A smooth patch from rows of points. out(p) is a rough outward direction, uv(p, i, j) the brushing in mm. */
  patch(rows, out, uv, grey = 1) {
    const ni = rows.length, nj = rows[0].length, at = [];
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
      const p = rows[i][j];
      const a = sub(rows[Math.min(i + 1, ni - 1)][j], rows[Math.max(i - 1, 0)][j]);
      const b = sub(rows[i][Math.min(j + 1, nj - 1)], rows[i][Math.max(j - 1, 0)]);
      let n = unit(cross(a, b));
      if (dot(n, typeof out === 'function' ? out(p) : out) < 0) n = n.map(v => -v);
      const w = uv(p, i, j);
      at.push(this.vertex(p, n, w[0] / BRUSH_TILE, w[1] / BRUSH_TILE, typeof grey === 'function' ? grey(p, i, j) : grey));
    }
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
      const a = at[i * nj + j], b = at[(i + 1) * nj + j], c = at[(i + 1) * nj + j + 1], d = at[i * nj + j + 1];
      this.tri(a, b, c); this.tri(a, c, d);
    }
  }

  /** The hairline round on a crease between two faces: `w` wide on each, a hair proud, its normals turning across it. */
  crease(line, nA, nB, w = 0.03) {
    const A = typeof nA === 'function' ? nA : () => nA, B = typeof nB === 'function' ? nB : () => nB;
    let s = 0;
    const rows = line.map((p, i) => {
      if (i) s += Math.hypot(...sub(p, line[i - 1]));
      const a = A(p), b = B(p), m = unit(move(a, b, 1)), k = dot(a, b);
      const da = unit(move(a.map(v => v * k), b, -1)), db = unit(move(b.map(v => v * k), a, -1));   // into each face, away from the other
      const lift = 0.008;
      return [[move(move(p, da, w), a, lift * 0.5), a], [move(p, m, lift), m], [move(move(p, db, w), b, lift * 0.5), b]]
        .map(([q, n], j) => this.vertex(q, n, s / BRUSH_TILE, (j - 1) * w / BRUSH_TILE, 1));
    });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < 2; j++) {
      this.tri(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1]); this.tri(rows[i][j], rows[i + 1][j + 1], rows[i][j + 1]);
    }
  }

  /** A body of revolution about Z from runs of [r, z], each run smooth; the side it shows is to the right of travel. */
  turned(runs, segs, grey = 1) {
    for (const run of runs) {
      const rows = run.map(([r, z]) => range(segs, (t) => [r * Math.cos(TAU * t), r * Math.sin(TAU * t), z]));
      const a = run[0], b = run[run.length - 1], dr = b[0] - a[0], dz = b[1] - a[1], big = Math.max(...run.map(q => q[0]));
      const out = (p) => { const r = Math.hypot(p[0], p[1]) || 1; return [dz * p[0] / r, dz * p[1] / r, -dr]; };
      let s = 0;
      const len = run.map((q, i) => (s += i ? Math.hypot(q[0] - run[i - 1][0], q[1] - run[i - 1][1]) : 0));
      const turns = Math.max(1, Math.round(TAU * big / BRUSH_TILE)) * BRUSH_TILE;
      this.patchClosed(rows, out, (i, j) => [turns * j / segs, len[i]], grey);
    }
  }

  /** patch() for rows that close on themselves: the seam's two columns share a normal. */
  patchClosed(rows, out, uv, grey) {
    const from = this.P.length / 3, nj = rows[0].length;
    this.patch(rows, out, (p, i, j) => uv(i, j), grey);
    for (let i = 0; i < rows.length; i++) {
      const a = 3 * (from + i * nj), b = 3 * (from + i * nj + nj - 1);
      const n = unit([this.N[a] + this.N[b], this.N[a + 1] + this.N[b + 1], this.N[a + 2] + this.N[b + 2]]);
      for (let k = 0; k < 3; k++) this.N[a + k] = this.N[b + k] = n[k];
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setIndex(this.I);
    return g;
  }
}

export const solid = (geometry, material, name) => {
  const m = new THREE.Mesh(geometry, material);
  m.name = name; m.castShadow = m.receiveShadow = true;
  return m;
};

// --- the case -------------------------------------------------------------------------------------------------------
// NOT IN DIMS: all read off the maker's front picture (29.45 px/mm) and Worn & Wound's side picture (15.6 px/mm).
const C = {
  slant: 0.3,          // [R] the tip is cut askew: its outer corner stands this much a millimetre nearer the middle
  lean: 0.3654,        // [R] the flank's plan line: millimetres in x for each in y (20 degrees)
  side9: 18.9,         // [R] the band's reach at 9 o'clock, just under the teeth
  shoulderY: 9.0,      // [R] where the flank's upper edge turns down toward the tip
  neckR: 18.6,         // [E] the band's round wall, seen under the bezel and behind the end links
  hideR: 17.0,         // tops and undersides run this far in, out of sight
  guardTop: 4.8, guardLip: 4.15,       // [R] the guard's top at the shoulder and at its outer edge
  guardY: [7.4, 4.9], guardLowY: 5.45, // [R] the slanted facet's upper and lower ends
  guardX: 20.35,       // [R] the outer face's upper edge; it leans out to D.guardX + 0.05 below
  wellX: 19.3, wellR: [3.4, 4.3],      // [R] the scoop round the crown: its floor, its radius there and at the face
};
const yOut = D.lugTipY - C.slant * (D.lugTipX - D.gapX);
const IN = D.gapX + 0.02;
/** The flank's plan line. */
const flankX = (y) => D.lugTipX + C.lean * (yOut - y);
/** The skewed distance along the lug that reads the same all along the tip's slanted ridge. */
const skew = (x, y) => y + C.slant * (x - D.gapX);
const ridgeOut = (() => { let x = 12; for (let i = 0; i < 30; i++) x = flankX(D.lugRidgeY - C.slant * (x - D.gapX)); return [x, D.lugRidgeY - C.slant * (x - D.gapX)]; })();
const qShoulder = skew(flankX(C.shoulderY), C.shoulderY);

/** Height along the crisp upper edge, by skewed distance. */
const edgeZ = (q) => q <= qShoulder ? D.caseTop : mix(D.caseTop, D.lugRidgeZ, (q - qShoulder) / (D.lugRidgeY - qShoulder));
/** dims.js's own line at the gap, its corner under the bezel eased so that it does not show as a crease. */
const innerZ = (q) => { let s = 0; for (let k = -4; k <= 4; k++) s += lugTopZ(q > 17.5 ? q : q + k * 0.45); return s / 9; };
const topZ = (x, y) => { const q = skew(x, y); return mix(innerZ(q), edgeZ(q), clamp((x - D.gapX) / (flankX(y) - D.gapX))); };
const topN = (x, y) => { const e = 0.02; return unit([topZ(x - e, y) - topZ(x + e, y), topZ(x, y - e) - topZ(x, y + e), 2 * e]); };
/** The underside: level across the middle, falling to the lugs' tips, so from the side it arches. */
const underZ = (y) => D.lugLowZ * ease((y - C.shoulderY) / (yOut - C.shoulderY));

// 9 o'clock: the two flanks meet in one long curve that touches both.
const arcC = (() => {
  const a = Math.atan(C.lean), c = Math.cos(a), s = Math.sin(a), R = (flankX(0) - C.side9) / (c + C.lean * s - 1);
  return { R, x: C.side9 - R, y: R * s };
})();
const outline9 = (y) => y >= arcC.y ? flankX(y) : arcC.x + Math.sqrt(arcC.R ** 2 - y * y);

const guardZ = (x) => C.guardTop - (C.guardTop - C.guardLip) * (x - flankX(C.guardY[0])) / (C.guardX - flankX(C.guardY[0]));
const faceX = (z) => mix(D.guardX + 0.05, C.guardX, clamp(z / C.guardLip));
const wellR = (x) => mix(C.wellR[0], C.wellR[1], (x - C.wellX) / (D.guardX + 0.05 - C.wellX));
const wellY = (x, z) => Math.sqrt(Math.max(0, wellR(x) ** 2 - (z - D.crownZ) ** 2));

const ALONG = [0, 1, 0];
const planUV = (p) => [p[1], p[0]];

function lug(S, sx, sy) {
  const m = (p) => [sx * p[0], sy * p[1], p[2]], all = (l) => l.map(m), r = D.lugRidgeY;
  const flankN = m(unit([1, C.lean, 0]));
  // top: a gently twisted face from the gap's edge to the crisp outer edge
  const outer = (q) => (D.lugTipX + C.lean * (yOut - q - C.slant * D.gapX)) / (1 - C.lean * C.slant);
  const rows = range(26, (t) => {
    const q = mix(qShoulder, r, t), x1 = outer(q);
    let a = IN, b = x1;
    const rad = (x) => Math.hypot(x, q - C.slant * (x - D.gapX));
    if (rad(a) < C.hideR) for (let k = 0; k < 40; k++) { const c = (a + b) / 2; if (rad(c) < C.hideR) a = c; else b = c; }
    return range(16, (s) => { const x = mix(a, x1, s), y = q - C.slant * (x - D.gapX); return m([x, y, topZ(x, y)]); });
  });
  S.patch(rows, [0, 0, 1], planUV, (p) => mix(0.35, 1, ease((Math.hypot(p[0], p[1]) - 19.0) / 0.9)));
  // the tip's end facet
  const tip = [[IN, r, D.lugRidgeZ], [ridgeOut[0], ridgeOut[1], D.lugRidgeZ], [D.lugTipX, yOut, D.lugLowZ], [IN, D.lugTipY, D.lugLowZ]];
  const tipN = S.facet(all(tip), [0, sy, 0.3], [0, sy, -1]);
  // flank
  const low = range(16, (t) => { const y = mix(yOut, C.shoulderY, t); return [flankX(y), y, underZ(y)]; });
  const up = [[ridgeOut[0], ridgeOut[1], D.lugRidgeZ], [flankX(C.shoulderY), C.shoulderY, D.caseTop]];
  const near = sx > 0 ? [[flankX(C.guardY[0]), C.guardY[0], C.guardTop]] : [[flankX(arcC.y), arcC.y, D.caseTop], [flankX(arcC.y), arcC.y, 0]];
  S.facet(all([...low, ...near.slice().reverse(), up[1], up[0]]), flankN, [sx * -C.lean, sy, 0]);
  // underside, out to the flank and in to the back's ring
  const bed = range(20, (t) => {
    const yo = mix(sx > 0 ? C.shoulderY : 0, yOut, t), xo = sx > 0 ? flankX(yo) : outline9(yo), f = ease((yo - 9) / 8);
    return range(6, (s) => {
      let xi = IN;
      if (yo < 16) xi = Math.max(IN, Math.sqrt(Math.max(0, C.hideR ** 2 - Math.min(yo, C.hideR) ** 2)));
      const x = mix(xi, xo, s);
      return m([x, yo + C.slant * f * (xo - x), underZ(yo)]);
    });
  });
  S.patch(bed, [0, 0, -1], planUV, 0.9);
  // the side toward the end link
  const inner = [[IN, 15.3, 4.9], ...range(12, (t) => { const y = mix(15.6, r, t); return [IN, y, innerZ(y)]; }), [IN, D.lugTipY, D.lugLowZ],
    ...range(10, (t) => { const yo = mix(yOut, 13.5, t); return [IN, yo + C.slant * ease((yo - 9) / 8) * (flankX(yo) - IN), underZ(yo)]; })];
  S.facet(all(inner), [-sx, 0, 0], ALONG, 0.06);   // dark: all that shows of it is a slit beside the end link
  // creases
  const face = (p) => { const n = topN(Math.abs(p[0]), Math.abs(p[1])); return [sx * n[0], sy * n[1], n[2]]; };
  S.crease(all(range(20, (t) => { const y = mix(C.shoulderY, ridgeOut[1], t); return [flankX(y), y, edgeZ(skew(flankX(y), y))]; })), face, flankN);
  S.crease(all([tip[0], tip[1]]), face, tipN);
  S.crease(all([tip[1], tip[2]]), tipN, flankN);
  S.crease(all(range(12, (t) => { const y = mix(17, r, t); return [IN, y, innerZ(y)]; })), face, [-sx, 0, 0]);
}

function guards(S) {
  const [y2, y3] = C.guardY, x2 = flankX(y2), xs = flankX(C.shoulderY), G = [0, 1, 0];
  const rimTop = (n) => range(n, (t) => { const x = mix(C.guardX, C.wellX, t), z = guardZ(x); return [x, wellY(x, z), z]; });
  const rimLow = (n) => range(n, (t) => { const x = mix(D.guardX + 0.05, C.wellX, t); return [x, wellY(x, 0), 0]; });
  const T2 = [x2, y2, C.guardTop], T3 = [C.guardX, y3, C.guardLip], B3 = [D.guardX + 0.05, C.guardLowY, 0], B2 = [xs, C.shoulderY, 0];
  const mirror = (l) => l.map(p => [p[0], -p[1], p[2]]).reverse();
  const topN3 = unit([(C.guardTop - C.guardLip) / (C.guardX - x2), 0, 1]);
  const half = [[17.2, y2, guardZ(17.2)], T2, T3, ...rimTop(8)];
  S.facet([...half, ...mirror(half)], [0, 0, 1], G);
  const lowHalf = [...range(8, (t) => { const y = C.shoulderY * t; return [Math.sqrt(16.4 ** 2 - y * y), y, 0]; }).slice(1), B2, B3, ...rimLow(8)];
  S.facet([...lowHalf, ...mirror(lowHalf)], [0, 0, -1], G, 0.9);
  // the scoop's floor behind the crown
  const zt = guardZ(C.wellX), a0 = Math.asin((zt - D.crownZ) / C.wellR[0]), a1 = Math.asin(-D.crownZ / C.wellR[0]);
  const side = range(14, (t) => { const a = mix(a0, a1, t); return [C.wellX, C.wellR[0] * Math.cos(a), D.crownZ + C.wellR[0] * Math.sin(a)]; });
  S.facet([...side, ...mirror(side)], [1, 0, 0], G, 0.3);
  for (const s of [1, -1]) {
    const m = (p) => [p[0], s * p[1], p[2]], all = (l) => l.map(m);
    // closes the sliver under the teeth between the guard's top and the lug's
    S.facet(all([[xs, C.shoulderY, D.caseTop], T2, [14.4, y2, C.guardTop], [14.2, 9.9, D.caseTop]]), [0, 0, 1], G, 0.4);
    const slope = S.facet(all([T2, T3, B3, B2]), [1, s, 0.1], G);
    const flat = [T3, B3, ...range(18, (t) => { const z = t * C.guardLip, x = faceX(z); return [x, wellY(x, z), z]; })];
    const faceN = S.facet(all(flat), [1, 0, 0], G);
    const rows = range(8, (u) => range(18, (t) => {
      let x = mix(C.wellX, C.guardX, u), a = 0;
      for (let k = 0; k < 6; k++) {
        const R = wellR(x);
        a = mix(Math.asin((guardZ(x) - D.crownZ) / R), Math.asin(-D.crownZ / R), t);
        x = mix(C.wellX, faceX(D.crownZ + R * Math.sin(a)), u);
      }
      const R = wellR(x);
      return m([x, R * Math.cos(a), D.crownZ + R * Math.sin(a)]);
    }));
    S.patch(rows, (p) => [0.3, -p[1], D.crownZ - p[2]], (p, i, j) => [j * 0.35, p[0]], (p, i) => mix(0.3, 0.85, i / 8));
    const flankN = m(unit([1, C.lean, 0])), n3 = m(topN3);
    S.crease(all([T2, B2]), slope, flankN);
    S.crease(all([T3, B3]), slope, faceN);
    S.crease(all([T2, T3]), n3, slope);
    S.crease(all([T3, [C.guardX, wellY(C.guardX, C.guardLip), C.guardLip]]), n3, faceN);
    S.crease(all([[xs, C.shoulderY, D.caseTop], T2]), [0, 0, 1], flankN);
  }
}

function body() {
  const S = new Surface();
  for (const sx of [1, -1]) for (const sy of [1, -1]) lug(S, sx, sy);
  guards(S);
  // the curved flank at 9 o'clock and its top, which the teeth cover
  const band = range(28, (t) => { const y = mix(-arcC.y, arcC.y, t), x = -outline9(Math.abs(y)); return range(3, (s) => [x, y, D.caseTop * s]); });
  S.patch(band, [-1, 0, 0], (p) => [p[1], p[2]]);
  S.patch(range(28, (t) => { const y = mix(-C.shoulderY, C.shoulderY, t), x = outline9(Math.abs(y)); return range(2, (s) => [-mix(x, Math.sqrt(C.hideR ** 2 - y * y), s), y, D.caseTop]); }), [0, 0, 1], planUV, 0.4);
  // the round wall: a neck under the bezel, the back of the gap between the lugs, turned up at its lower edge
  S.turned([
    [[15.4, 0.03], [C.neckR - 0.6, 0.03]],
    [[C.neckR - 0.6, 0.03], [C.neckR, 0.7]],
    [[C.neckR, 0.7], [C.neckR, 3.6], [C.neckR, D.toothLowZ + 0.15]],
  ], 160, (p) => p[2] > 0.5 ? 0.25 : 0.7);
  // inside, facing the movement: dark, so no daylight comes round it
  S.turned([[[15.4, 4.75], [15.4, 0.03]]], 96, 0.12);
  return S.geometry();
}

// --- the crown ------------------------------------------------------------------------------------------------------
// Built standing on Z and laid over at the end: its own X becomes 12 o'clock (+Y) and its own Y the way the dial faces (+Z).
// NOT IN DIMS: read off aBlogtoWatch's and Revolution's pictures of the crown, and the maker's front.
const K = {
  teeth: 20,           // [R] unrolled round the end face of aBlogtoWatch's picture: 20 slots, evenly 18 degrees apart
  slot: 0.28, deep: 0.26,              // [R] width; [E] depth
  back: [19.6, 2.8], heel: 20.0, brow: [22.0, 3.5], rimR: 2.62,   // [R] profile: x and radius
  twist: -10 * DEG,    // [R] the slots' slant over the bevelled edge, clockwise seen from 3 o'clock
  slotEnd: 0.86,       // [R] the slots stop short of the rim
  dishR: 2.28, dish: 0.18,             // [R] the sunk disc; [E] its depth
  word: 4.0, cap: 1.15, relief: 0.17, chamfer: 0.06,  // [R] ORIS across the disc; [E] how far it stands up
};

/** ORIS in wide grotesque capitals, drawn here: outlines in millimetres, each from its own left foot. */
function letterShapes(cap) {
  const V = (x, y) => new THREE.Vector2(x, y), h = cap;
  const oval = (cx, cy, a, b, n) => range(n - 1, (_, i) => { const t = TAU * i / n, c = Math.cos(t), s = Math.sin(t), e = 2 / 2.25; return V(cx + a * Math.sign(c) * Math.abs(c) ** e, cy + b * Math.sign(s) * Math.abs(s) ** e); });
  const O = new THREE.Shape(oval(0.56, h / 2, 0.56, h / 2 + 0.015, 48));
  O.holes.push(new THREE.Path(oval(0.56, h / 2, 0.29, h / 2 - 0.2, 40).reverse()));
  const R = new THREE.Shape();
  R.moveTo(0, 0); R.lineTo(0, h); R.lineTo(0.66, h);
  R.bezierCurveTo(0.93, h, 1.03, h - 0.12, 1.03, h - 0.31); R.bezierCurveTo(1.03, h - 0.48, 0.96, h - 0.57, 0.83, h - 0.61);
  R.bezierCurveTo(1.01, h - 0.66, 1.0, 0.34, 1.01, 0.18); R.bezierCurveTo(1.01, 0.08, 1.03, 0.04, 1.07, 0);
  R.lineTo(0.77, 0); R.bezierCurveTo(0.72, 0.1, 0.75, 0.22, 0.73, 0.31); R.bezierCurveTo(0.71, 0.42, 0.66, 0.44, 0.55, 0.44);
  R.lineTo(0.27, 0.44); R.lineTo(0.27, 0);
  const bowl = new THREE.Path();
  bowl.moveTo(0.27, 0.63); bowl.lineTo(0.6, 0.63); bowl.bezierCurveTo(0.72, 0.63, 0.77, 0.69, 0.77, 0.79); bowl.bezierCurveTo(0.77, 0.9, 0.71, h - 0.2, 0.6, h - 0.2); bowl.lineTo(0.27, h - 0.2);
  R.holes.push(bowl);
  const I = new THREE.Shape([V(0, 0), V(0.28, 0), V(0.28, h), V(0, h)]);
  const spine = new THREE.SplineCurve([[0.4, 0.21], [0.3, 0.39], [0, 0.463], [-0.29, 0.4], [-0.392, 0.245], [-0.27, 0.095], [0, 0.012], [0.28, -0.075], [0.402, -0.24], [0.3, -0.4], [0, -0.463], [-0.31, -0.39], [-0.415, -0.19]].map(p => V(p[0] + 0.525, p[1] + h / 2))).getPoints(72);
  const edge = (s) => spine.map((p, i) => { const a = spine[Math.max(0, i - 1)], b = spine[Math.min(spine.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y); return V(p.x - s * 0.118 * (b.y - a.y) / l, p.y + s * 0.118 * (b.x - a.x) / l); });
  const S = new THREE.Shape([...edge(1), ...edge(-1).reverse()]);
  return [[O, 1.12], [R, 1.07], [I, 0.28], [S, 1.05]];
}

function crown() {
  const S = new Surface(), W = new Surface(), n = K.teeth, pitch = TAU / n;
  const prof = { back: [[K.back[1], K.back[0]], [D.crownR, K.heel]], barrel: [[D.crownR, K.heel], [K.brow[1], K.brow[0]]], brow: [[K.brow[1], K.brow[0]], [K.rimR, D.crownX1]] };
  const cuts = { back: [0, 1], barrel: [0, 0.5, 1], brow: [0, 0.25, 0.5, 0.75, K.slotEnd] };
  for (const key of Object.keys(prof)) {
    const [a, b] = prof[key], dr = b[0] - a[0], dx = b[1] - a[1], l = Math.hypot(dr, dx), nr = dx / l, nx = -dr / l;   // outward normal of the profile
    for (let k = 0; k < n; k++) {
      // f: across the slot or tooth in radians from the tooth's middle; d: depth below the face; flat: chord, not arc
      const at = (t, side, d, tooth = k) => {
        const r0 = mix(a[0], b[0], t), hw = pitch / 2 - K.slot / 2 / r0, tw = key === 'brow' ? K.twist * t : 0;
        const f = side * hw, e = key === 'brow' ? Math.min(1, 2 * t) : 0;
        const r = r0 * Math.cos(hw) / Math.cos(f) - mix(1, nr, e) * d, x = mix(a[1], b[1], t) - nx * e * d, p = tooth * pitch + f + tw;
        return [r * Math.cos(p), r * Math.sin(p), x];
      };
      const radial = (p) => { const r = Math.hypot(p[0], p[1]); return [nr * p[0] / r, nr * p[1] / r, nx]; };
      // laid flat on the tooth's own facet, so the grain runs straight across it
      const c = k * pitch, uv = (p) => [p[1] * Math.cos(c) - p[0] * Math.sin(c) + k * 1.3, nx * (p[0] * Math.cos(c) + p[1] * Math.sin(c)) - nr * p[2]];
      S.patch(cuts[key].map(t => [-1, 0, 1].map(s => at(t, s, 0))), radial, uv);
      const depth = K.deep;
      const wall = (s) => cuts[key].map(t => [at(t, s, 0), at(t, s, depth)]);
      for (const s of [1, -1]) S.patch(wall(s), (p) => { const q = Math.atan2(p[1], p[0]); return [-s * Math.sin(q), s * Math.cos(q), 0]; }, (p, i, j) => [cuts[key][i] * l, j * depth], (p, i, j) => j ? 0.4 : 0.75);
      S.patch(cuts[key].map(t => [at(t, 1, depth), at(t, -1, depth, k + 1)]), radial, (p, i, j) => [cuts[key][i] * l, j * K.slot], 0.42);
      if (key === 'brow') {
        const e = K.slotEnd;
        S.facet([at(e, 1, 0), at(e, 1, depth), at(e, -1, depth, k + 1), at(e, -1, 0, k + 1)], [Math.cos(c), Math.sin(c), -0.2], [0, 0, 1], 0.6);
      }
    }
  }
  const [a, b] = prof.brow, end = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], X = D.crownX1, floor = X - K.dish;
  S.turned([
    [[1.6, C.wellX - 0.1], [1.6, K.back[0] + 0.05]],
    [[1.5, K.back[0]], [K.back[1], K.back[0]]],
  ], 60, 0.35);
  S.turned([[end(K.slotEnd - 0.01), end(1)], [end(1), [K.dishR + 0.03, X]], [[K.dishR + 0.03, X], [K.dishR, X - 0.03]]], 120);
  S.turned([[[K.dishR, X - 0.03], [K.dishR, floor]]], 120, 0.5);
  // the sunk disc, with a dark line where it meets its wall
  S.patch(range(8, (t) => range(96, (u) => { const r = [0.001, 0.5, 1, 1.5, 1.9, 2.1, 2.2, 2.25, K.dishR][Math.round(t * 8)]; return [r * Math.cos(TAU * u), r * Math.sin(TAU * u), floor]; })), [0, 0, 1], (p) => [p[0], p[1]], (p) => mix(1, 0.45, ease((Math.hypot(p[0], p[1]) - 2.12) / 0.16)));
  // the word
  const list = letterShapes(K.cap), wide = list.reduce((s, q) => s + q[1], 0), gap = (K.word - wide) / (list.length - 1);
  let x = -K.word / 2;
  for (const [shape, w] of list) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: K.relief - K.chamfer, bevelEnabled: true, bevelThickness: K.chamfer, bevelSize: K.chamfer, bevelOffset: -0.02, bevelSegments: 2, curveSegments: 10 });
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i += 3) {
      if ([0, 1, 2].every(k => P.getZ(i + k) < 0.001)) continue;   // the underside
      const to = N.getZ(i) > 0.99 ? S : W;   // satin on top like the disc, the bevelled sides polished
      const v = [0, 1, 2].map(k => to.vertex([P.getX(i + k) + x, P.getY(i + k) - K.cap / 2, P.getZ(i + k) + floor], [N.getX(i + k), N.getY(i + k), N.getZ(i + k)], P.getX(i + k) / BRUSH_TILE, P.getY(i + k) / BRUSH_TILE, P.getZ(i + k) > 0.05 ? 1 : 0.4));
      to.tri(...v);
    }
    g.dispose();
    x += w + gap;
  }
  const made = [S.geometry(), W.geometry()];
  // (x, y, z) -> (z, x, y): a pure turn, so nothing is mirrored
  for (const g of made) g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, D.crownZ, 0, 0, 0, 1));
  return made;
}

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  // the letters' bevelled sides are brighter than the disc on both close pictures, but not mirrors
  const satinSides = M.polishedAO.clone(); satinSides.roughness = 0.34;
  const mid = solid(body(), F.tiAO, 'mid-case'), [turned, letters] = crown(), knob = solid(turned, F.tiAO, 'crown');
  group.add(mid, knob, solid(letters, satinSides, 'crown letters'));
  const need = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  const box = new THREE.Box3().setFromBufferAttribute(mid.geometry.attributes.position);
  const top = new THREE.Box3().setFromBufferAttribute(knob.geometry.attributes.position);
  need(Math.abs(box.max.y - D.lugTipY) < 0.05 && Math.abs(box.min.y + D.lugTipY) < 0.05, `lug to lug is ${(box.max.y - box.min.y).toFixed(2)}`);
  need(Math.abs(box.max.x - D.guardX) < 0.1, `the crown guards reach ${box.max.x.toFixed(2)}`);
  need(box.max.z < D.toothTopZ && box.min.z > D.lugLowZ - 0.05, `the case runs from ${box.min.z.toFixed(2)} to ${box.max.z.toFixed(2)}`);
  need(Math.abs(top.max.x - D.crownX1) < 0.03 && Math.abs(top.max.z - D.crownZ - D.crownR) < 0.06, 'the crown is not its size');
  for (const g of [mid.geometry, knob.geometry]) need(!g.attributes.normal.array.some(Number.isNaN) && !g.attributes.position.array.some(Number.isNaN), 'a surface is broken');
  return { group };
}
