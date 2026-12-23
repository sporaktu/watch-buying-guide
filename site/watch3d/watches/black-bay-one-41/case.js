// Mid-case with its four lugs in one body, and the screw-down crown with the Tudor rose.
//
// Everything on a lug follows one curve, its side outline at the inner face x = 11 (sideCurve below): the satin top is
// that curve swept across the lug, the polished bevel hangs off its outer edge, and the polished flank fills what is left
// between the bevel and the underside. The sheets share their edge points, so each line between two finishes is sharp.
// The flank is a formula (bulge), and its normals are worked out from that, so a reflection runs along it without a kink.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, flankX } from './dims.js';
import { rose } from './emblem.js';

const IN_X = D.lugGap / 2;
const BORE_R = D.rehautR + 0.2, FLOOR_Z = 4;
const WALL_R = D.caseR;       // NOT IN DIMS: [E] the round wall between two lugs, just inside the bezel's edge

// NOT IN DIMS: [E] the flank's swell from top to bottom: an even curve, SWELL deep for a half height of 3, and along the bevel a
// roll that leans in by ROLL, all the way for the first ROLL_W[0] below that edge and gone at ROLL_W[1]. The roll follows the
// edge round the lug's shoulder, so a light band runs along it wherever the watch is seen from. A weaker one ends at the foot.
// Both weaken over the last 2.5 mm of the lug, where there is no height left for them and they would pinch its corner in.
const SWELL = 0.09, ROLL = 0.49, ROLL_W = [0.16, 0.55], FOOT_ROLL = 0.3;
const SKEW = 0.2;             // NOT IN DIMS: [R] the lug falls earlier towards the flank, by this much a mm of x: the tip's end
                              // edge slants 0.23 a mm on the front picture and 0.21 on launch photograph 7
const BEVEL_PLAN = 0.58;      // NOT IN DIMS: [E] share of the bevel's width seen from above: 0.44, and 0.6 with the flank's roll (front picture 0.42 to 0.5)...
const BEVEL_PLAN_TIP = 0.42;  // ...less at the tip, so that the satin top's edge stays straight to its corner as it does there
const BEVEL_DROP = 0.72;      // [E] ...and from the side: 0.54 (0.55 to 0.6 on the sibling's side picture)
const BEVEL_FROM = 11.5, BEVEL_TO = 20; // NOT IN DIMS: [R] |y| where the bevel starts to widen and where it is widest
const BROW = 0.045;           // [S] the fine bright line between bevel and flank: that edge is broken by this much
const FOOT = 0.1;             // NOT IN DIMS: [S] polished hairline between flank and underside
const GRAIN = 56 * DEG;       // NOT IN DIMS: [R] lug-top brushing against the 3-9 line: 45 beside the bezel, 58 near the tip, all four lugs mirrored
const TIP_FROM = 24.55;       // lugTop() is followed to here; from there the outline bends upright, to stay inside lugTipY
const TIP_Z = -0.75;          // [S] it is upright from here down
const TIP_ROUND = 0.2;        // [S] radius of the tip's bottom corner

const FLUTES = D.crownFlutes; // the sibling's crown has 24
const GROOVE = 0.27;          // NOT IN DIMS: [R] depth of the teeth, same picture: 0.25 to 0.28
const CHAMFER_BACK = 0.33, CHAMFER_FRONT = 0.3; // NOT IN DIMS: [R] how much shorter a tooth's crest is than its foot at each end, front picture
const RIM_R = 2.63, RIM_X = 22.8;  // NOT IN DIMS: [R] the line round the end disc on the same close-up; from there it swells to the flat
const FIELD_X = 23.24;        // [E] the end's flat; the rose stands from here to crownDiscX
const DOME_FROM = 1.5;        // [R] the disc rounds down to the rim from here, fitted to the front picture's outline (domeFall)
const ROSE_R = 2.15;          // NOT IN DIMS: [R] tip of a barb, 0.66 of the crown's radius on the close-up

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth01 = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * The flanks' steel. The studio's pale side walls stop a little below the crown's height, so the lower half of a flat flank mirrored
 * only the dark room under them (40 of 255). For these faces alone the walls go on downwards, with a slim strip light in them that runs
 * along the flank as the watch turns. Drawn light: it follows the mirror line, is scaled by the room's own strength (so the display
 * case and the night take it down) and is off on the wrist, which has its own surroundings.
 */
function flankSteel(M) {
  const m = M.polished.clone(), own = m.envMap, on = { value: 1 };
  m.name = 'flank steel';
  m.onBeforeCompile = (s) => {
    s.uniforms.lowWall = on;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lowWall;').replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { vec3 d = ( vec4( reflect( - geometryViewDir, geometryNormal ), 0.0 ) * viewMatrix ).xyz;
        vec2 q = d.yz / max( abs( d.x ), 0.05 );
        float wall = smoothstep( 0.22, 0.34, - q.x ) * ( 1.0 - smoothstep( 1.6, 2.6, - q.x ) ) * ( 1.0 - smoothstep( 0.7, 1.1, abs( q.y ) ) );
        float strip = smoothstep( 0.008, 0.014, q.y ) * ( 1.0 - smoothstep( 0.05, 0.056, q.y ) );
        radiance += lowWall * envMapIntensity * wall * ( 0.42 + 3.2 * strip ) * vec3( 0.96, 0.98, 1.04 ); }`);
  };
  m.customProgramCacheKey = () => 'bb-one-flank';
  // The studio leaves the material its own map; the display case gives it one at an eighth of the strength; the wrist one at full strength.
  return { m, tell: () => { on.value = m.envMap === own || m.envMapIntensity < 0.3 ? 1 : 0; } };
}

/** A mirror shows no shadow, so the polished parts take none. */
function part(geo, mat, name, mirror = false) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true; m.receiveShadow = !mirror;
  return m;
}

// --- the lug's surfaces, all for x > 0 and y > 0 ------------------------------------------------------------------

const skew = (m) => SKEW * smooth01((m - 13.3) / 8);
/** The point of the side curve (at x = 11) that a point (x, y) of a lug belongs to. */
const unskew = (x, y) => { let m = y; for (let k = 0; k < 8; k++) m = y + skew(m) * (x - IN_X); return m; };
const underAt = (x, y) => lugUnder(unskew(x, y));

/** Height at which the flank is fullest. It comes down with the lug, slowly, so the reflections do not twist. */
const crest = (y) => 3 - 1.6 * smooth01((Math.abs(y) - 11) / 14.1);
/** How far a roll has fallen back at a distance d from its edge, and how steeply it leans there. */
const lean = (d) => 1 - smooth01((d - ROLL_W[0]) / (ROLL_W[1] - ROLL_W[0]));
const fallen = (d) => {
  if (d >= ROLL_W[1]) return 0;
  const w = ROLL_W[1] - ROLL_W[0], u = clamp01((d - ROLL_W[0]) / w);
  return Math.max(0, ROLL_W[0] - d) + w * (0.5 - u + u ** 3 - u ** 4 / 2);
};
// The bevel's edge on the flank as a dense line in (y, z) with its outward normals, for distances to it.
let edgeLine = null;
function toEdge(y, z) {
  let best = Infinity, k = 0;
  for (let i = 0; i < edgeLine.length; i++) { const e = edgeLine[i], d = (e[0] - y) ** 2 + (e[1] - z) ** 2; if (d < best) { best = d; k = i; } }
  const [ey, ez, ny, nz] = edgeLine[k];
  return { d: (ey - y) * ny + (ez - z) * nz, ny, nz };
}
function setEdge(C) {
  const pts = C.filter(c => !c.round).map((c) => { const w = bevelWidth(c.m) * BEVEL_DROP; return [c.m - skew(c.m) * (flankX(c.m) - 0.6 - IN_X) - c.nm * w, c.z - c.nz * w, c.nm, c.nz]; });
  edgeLine = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.01));
    for (let k = 0; k < n; k++) { const p = a.map((v, q) => lerp(v, b[q], k / n)), l = Math.hypot(p[2], p[3]); edgeLine.push([p[0], p[1], p[2] / l, p[3] / l]); }
  }
}

/** The flank without its upper roll, and the whole of it: x at a height z. */
const fade = (y) => 1 - 0.65 * smooth01((y - 21.8) / 2.4);
const plain = (y, z) => flankX(y) - SWELL * ((z - crest(y)) / 3) ** 2 - FOOT_ROLL * fade(y) * fallen(z - lugUnder(y) - FOOT);
const bulge = (y, z) => plain(y, z) - ROLL * fade(y) * fallen(toEdge(y, z).d);
const flankNormal = (y, z) => {
  const h = 0.005, e = toEdge(y, z), t = ROLL * fade(y) * lean(e.d), dying = ROLL * (fade(y + h) - fade(y - h)) / (2 * h) * fallen(e.d);
  const fy = (plain(y + h, z) - plain(y - h, z)) / (2 * h) - t * e.ny - dying, fz = (plain(y, z + h) - plain(y, z - h)) / (2 * h) - t * e.nz, l = Math.hypot(1, fy, fz);
  return [1 / l, -fy / l, -fz / l];
};
/** Lower edge of the flank at y. */
const footZ = (y) => underAt(flankX(y), y) + FOOT;

/** Side outline of a lug at its inner face from the case's middle to the tip and round its corner: { m, z, nm, nz, s }. */
function sideCurve() {
  const pts = [], corner = Math.sqrt(BORE_R ** 2 - IN_X ** 2);
  for (let m = 0; m < 13; m += 0.5) pts.push([m, lugTop(m)]);
  pts.push([corner, lugTop(corner)]);
  for (let m = 13.3; m < TIP_FROM - 0.01; m += 0.125) pts.push([m, lugTop(m)]);
  const a = [TIP_FROM, lugTop(TIP_FROM)], b = [D.lugTipY, a[1] + lugSlope(TIP_FROM) * (D.lugTipY - TIP_FROM)], c = [D.lugTipY, TIP_Z];
  for (let k = 0; k <= 14; k++) { const t = k / 14, u = 1 - t; pts.push([0, 1].map(i => u * u * a[i] + 2 * u * t * b[i] + t * t * c[i])); }
  const y0 = D.lugTipY - TIP_ROUND, fall = (lugUnder(y0) - lugUnder(y0 - 0.1)) / 0.1, zc = lugUnder(y0) + TIP_ROUND * Math.hypot(1, fall);
  for (let k = 1; k <= 3; k++) pts.push([D.lugTipY, lerp(TIP_Z, zc, k / 3)]);
  const upright = pts.length, end = -Math.PI / 2 + Math.atan(fall);
  for (let k = 1; k <= 6; k++) { const t = end * k / 6; pts.push([y0 + TIP_ROUND * Math.cos(t), zc + TIP_ROUND * Math.sin(t)]); }
  let s = 0;
  const out = pts.map((p, i) => {
    const q = pts[Math.max(0, i - 1)], r = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]);
    if (i) s += Math.hypot(p[0] - q[0], p[1] - q[1]);
    return { m: p[0], z: p[1], nm: -(r[1] - q[1]) / l, nz: (r[0] - q[0]) / l, s, round: i >= upright };
  });
  out[0].nm = 0; out[0].nz = 1;
  return out;
}

const bevelWidth = (m) => lerp(D.bevelRoot, D.bevelTip, smooth01((m - BEVEL_FROM) / (BEVEL_TO - BEVEL_FROM)));

/** One quarter of the body as sheets of rows running from 3 o'clock to the tip. */
function quarter() {
  const C = sideCurve();
  setEdge(C);
  // The bevel: for each point of the curve, the end of the satin top (in) and the flank's edge (out).
  const rows = [];
  for (const c of C) {
    const w = bevelWidth(c.m), prev = rows[rows.length - 1];
    if (c.round) { rows.push({ c, xT: prev.xT, yT: c.m - skew(c.m) * (prev.xT - IN_X), out: prev.out }); continue; }
    let xT = flankX(c.m) - w, yT, yE, zE, xE;
    for (let k = 0; k < 14; k++) {
      yT = c.m - skew(c.m) * (xT - IN_X);
      yE = yT - c.nm * w * BEVEL_DROP; zE = Math.max(c.z - c.nz * w * BEVEL_DROP, footZ(yE));
      xE = bulge(yE, zE); xT = xE - w * lerp(BEVEL_PLAN, BEVEL_PLAN_TIP, c.nm ** 2);
    }
    rows.push({ c, xT, yT, out: [xE, yE, zE] });
  }
  const tip = rows[rows.length - 1], yEnd = tip.out[1];
  tip.out[2] = footZ(yEnd); tip.out[0] = bulge(yEnd, tip.out[2]);

  const K = 9, top = rows.map((r) => {
    const xi = Math.max(IN_X, Math.sqrt(Math.max(0, BORE_R ** 2 - r.c.m ** 2)));
    return Array.from({ length: K }, (_, k) => { const x = lerp(xi, r.xT, k / (K - 1)); return [x, r.c.m - skew(r.c.m) * (x - IN_X), r.c.z, r.c.s]; });
  });

  // Flank and the hairline at its foot. Where the bevel's edge turns upright at the tip the flank ends.
  // Its columns stand closest where it rolls over, so that the light on the roll has a clean edge.
  const flank = [], foot = [], cols = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.42, 0.5].map(v => v * 1.5);
  const across = (h) => { const k = Math.min(1, h / 2 / 1.1), low = cols.map(v => v * k), a = low[low.length - 1]; return [...low, ...[1, 2, 3, 4, 5, 6].map(i => lerp(a, h - a, i / 7)), ...low.map(v => h - v).reverse()]; };
  for (const r of rows) {
    const [, y, z1] = r.out;
    if (flank.length && y < flank[flank.length - 1][0][1] + 1e-4) continue;
    const z0 = footZ(y), xF = bulge(y, z0);
    flank.push(across(z1 - z0).map((v) => [bulge(y, z0 + v), y, z0 + v]));
    foot.push([[xF - FOOT, y, underAt(xF - FOOT, y)], [xF, y, z0]]);
  }
  const Q = foot[foot.length - 1][0];
  const bevel = rows.map((r) => ({ out: r.out, inn: [r.xT, r.yT, r.c.z], round: r.c.round }));
  bevel.push({ out: tip.out, inn: Q, round: true }); // closes the corner under the tip

  // Underside: from the case back's edge, then the lug's inner face, out to the hairline; its end is the tip's round.
  const mEnd = tip.c.m, mQ = unskew(Q[0], Q[1]), marks = [], bend = Math.sqrt((D.backR - 0.4) ** 2 - IN_X ** 2);
  for (let m = 0; m < bend - 0.2; m += 0.5) marks.push(m);
  marks.push(bend);
  for (let m = bend + 0.3; m < mQ - 0.1; m += 0.3) marks.push(m);
  marks.push(mQ, lerp(mQ, mEnd, 0.5), mEnd);
  const under = marks.map((m) => {
    const xi = Math.max(IN_X, Math.sqrt(Math.max(0, (D.backR - 0.4) ** 2 - m * m)));
    let xo = Q[0];
    if (m > mQ) xo = lerp(Q[0], tip.xT, (m - mQ) / (mEnd - mQ));
    else for (let k = 0; k < 10; k++) { const y = m - skew(m) * (xo - IN_X); xo = bulge(y, footZ(y)) - FOOT; }
    return Array.from({ length: 6 }, (_, k) => { const x = lerp(xi, xo, k / 5); return [x, m - skew(m) * (x - IN_X), lugUnder(m)]; });
  });

  // Inner face, a flat polygon in (y, z): it starts inside the case and closes along the underside.
  const y0 = 13.4;
  const face = [[y0, lugTop(y0)], ...C.filter(c => c.m > y0 + 0.05 && !c.round).map(c => [c.m, c.z]), ...C.filter(c => c.round).map(c => [c.m, c.z]),
    ...marks.filter(m => m > y0 + 0.05 && m < mEnd - 1e-6).reverse().map(m => [m, lugUnder(m)]), [y0, lugUnder(y0)]];
  return { C, rows, tip, top, bevel, flank, foot, under, face };
}

// --- sheets into geometry -----------------------------------------------------------------------------------------

/** Mirrors a quarter's rows into one sheet from tip to tip on side sx. out: the columns run so that rows x columns face out for x > 0. */
function sheet(q, sx, flip, uv, normal = null) {
  const all = q.slice(1).reverse().map(r => [r, -1]).concat(q.map(r => [r, 1]));
  const g = gridGeo(all.length, q[0].length,
    (i, j, o) => { const p = all[i][0][j]; o[0] = sx * p[0]; o[1] = all[i][1] * p[1]; o[2] = p[2]; },
    (i, j, o) => uv(all[i][0][j], o, all[i][1]), { flip: (sx > 0) === flip });
  if (normal) {
    const N = g.attributes.normal, nj = q[0].length;
    for (let i = 0; i < all.length; i++) for (let j = 0; j < nj; j++) {
      const n = normal(all[i][0], j);
      if (n) N.setXYZ(i * nj + j, sx * n[0], all[i][1] * n[1], n[2]);
    }
  }
  return g;
}

/** The bevel's strip: its own flat normals but for the brow, the hair's breadth in which it turns into the flank. */
function bevelRows(bevel) {
  return bevel.map(({ out, inn, round }, i) => {
    const a = bevel[Math.max(0, i - 1)], b = bevel[Math.min(bevel.length - 1, i + 1)];
    const t = [0, 1, 2].map(k => (b.inn[k] - a.inn[k]) + (b.out[k] - a.out[k])), u = [0, 1, 2].map(k => inn[k] - out[k]);
    let n = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    const f = Math.min(0.3, BROW / (Math.hypot(...u) || 1)), row = [out, out.map((v, k) => lerp(v, inn[k], f)), inn];
    row.n = [round ? n : flankNormal(out[1], out[2]), n, n];
    return row;
  });
}

/** Flat side of a lug at x = 11, facing the other lug. */
function innerFace(poly, sx, sy) {
  const tris = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []);
  const P = [], N = [], U = [], idx = [];
  for (const [y, z] of poly) { P.push(sx * IN_X, sy * y, z); N.push(-sx, 0, 0); U.push(y / BRUSH_TILE, z / BRUSH_TILE); }
  for (const [a, b, c] of tris) {
    const ar = (poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[c][0] - poly[a][0]) * (poly[b][1] - poly[a][1]);
    if ((ar * sy > 0) === (sx < 0)) idx.push(a, b, c); else idx.push(a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

/** Gives a brushed sheet its grain direction at every point, or the shader works it out triangle by triangle, in blocks. */
function grained(g) {
  g.computeTangents();
  const t = g.attributes.tangent, n = g.attributes.normal;
  for (let i = 0; i < t.count; i++) {
    if (Math.hypot(t.getX(i), t.getY(i), t.getZ(i)) > 0.5) continue;
    const x = n.getX(i), y = n.getY(i), l = Math.hypot(x, y);
    if (l > 1e-3) t.setXYZW(i, -y / l, x / l, 0, 1); else t.setXYZW(i, 0, 1, 0, 1);
  }
  return g;
}

function body(M) {
  const q = quarter(), T = BRUSH_TILE, bright = [], satin = [];
  const bev = bevelRows(q.bevel), cg = Math.cos(GRAIN), sg = Math.sin(GRAIN);
  const along = (p, o) => { o[0] = p[1] / T; o[1] = p[2] / T; };
  // At its last rows the foot's strip has no neighbour to take a direction from but the row before, which is enough.
  for (const sx of [1, -1]) {
    bright.push(sheet(q.flank, sx, false, along, (r, j) => flankNormal(r[j][1], r[j][2])));
    bright.push(sheet(q.foot, sx, false, along));
    bright.push(sheet(bev, sx, false, along, (r, j) => r.n[j]));
    satin.push(sheet(q.top, sx, true, (p, o) => { o[0] = (sg * p[3] - cg * p[0]) / T; o[1] = (cg * p[3] + sg * p[0]) / T; }));
    satin.push(sheet(q.under, sx, false, (p, o, sy) => { o[0] = sy * p[1] / T; o[1] = p[0] / T; }));
    for (const sy of [1, -1]) satin.push(innerFace(q.face, sx, sy));
  }
  // Between two lugs: the round wall behind the end link, the case top under the bezel, and the flat underside.
  for (const mid of [90, 270]) {
    const at = { phi0: (mid - 40) * DEG, phiLen: 80 * DEG, segs: 72 }, z1 = D.caseTop - 0.02;
    satin.push(lathe([[[D.backR - 0.4, 0.01], [WALL_R - 0.12, 0.01]], [[WALL_R - 0.12, 0.01], [WALL_R, 0.13]], [[WALL_R, 0.13], [WALL_R, z1]], [[WALL_R, z1], [BORE_R, z1]]], at));
  }
  const bore = lathe([[[BORE_R, D.caseTop], [BORE_R, FLOOR_Z]], [[BORE_R, FLOOR_Z], [0, FLOOR_Z]]], { segs: 120 });
  const steel = flankSteel(M), flanks = part(merge(bright), steel.m, 'case flanks and bevels', true);
  flanks.onBeforeRender = steel.tell;
  return { q, meshes: [
    flanks,
    part(grained(merge(satin)), M.brushed, 'case satin faces'),
    part(bore, M.dark, 'case bore'),
  ] };
}

// --- the crown, built along local +Z (world +X): local z is the world's x, and local -x the world's z ---------------

/** Loose triangles with given normals and greys. */
function soup() {
  const P = [], N = [], C = [];
  const tri = (pts, ns, gs) => {
    // wound to agree with the normals given
    const u = [0, 1, 2].map(k => pts[1][k] - pts[0][k]), v = [0, 1, 2].map(k => pts[2][k] - pts[0][k]);
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const order = g[0] * ns[0][0] + g[1] * ns[0][1] + g[2] * ns[0][2] < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of order) { P.push(...pts[i]); N.push(...ns[i]); C.push(gs[i], gs[i], gs[i]); }
  };
  return {
    tri,
    quad(p, n, g) { tri([p[0], p[1], p[2]], [n[0], n[1], n[2]], [g[0], g[1], g[2]]); tri([p[0], p[2], p[3]], [n[0], n[2], n[3]], [g[0], g[2], g[3]]); },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return g;
    },
  };
}

/** The sharp teeth, two flat facets each, cut off at both ends by a cone. */
function teeth() {
  const R = D.crownR, V = R - GROOVE, step = TAU / FLUTES, S = soup(), DEEP = 0.45;
  const x0 = (r) => D.crownX0 + CHAMFER_BACK * (r - V) / GROOVE, x1 = (r) => D.crownX1 - CHAMFER_FRONT * (r - V) / GROOVE;
  const pt = (r, a, x) => [r * Math.cos(a), r * Math.sin(a), x];
  const cone = (len, sign) => { const l = Math.hypot(GROOVE, len); return (a) => [len / l * Math.cos(a), len / l * Math.sin(a), sign * GROOVE / l]; };
  const nB = cone(CHAMFER_BACK, -1), nF = cone(CHAMFER_FRONT, 1);
  for (let i = 0; i < FLUTES; i++) for (const side of [-1, 1]) {
    const a = i * step, v = a + side * step / 2; // crest, valley
    const A = pt(R, a, 0), B = pt(V, v, 0), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy);
    const n = [dy / l * -side, -dx / l * -side, 0], N = n[0] * Math.cos(a) + n[1] * Math.sin(a) < 0 ? n.map(t => -t) : n;
    const g = 4; // across the facet, so the shade falls towards the valley only
    for (let k = 0; k < g; k++) {
      const at = (t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t)], r = (t) => lerp(R, V, t), t0 = k / g, t1 = (k + 1) / g;
      const shade = (t) => lerp(1, DEEP, t * t * t);
      S.quad([[...at(t0), x0(r(t0))], [...at(t1), x0(r(t1))], [...at(t1), x1(r(t1))], [...at(t0), x1(r(t0))]], [N, N, N, N], [shade(t0), shade(t1), shade(t1), shade(t0)]);
    }
    for (const [xf, nf] of [[x0, nB], [x1, nF]]) for (let k = 0; k < 4; k++) { // the cone's piece on this half tooth
      const a0 = lerp(a, v, k / 4), a1 = lerp(a, v, (k + 1) / 4);
      if (k < 3) S.quad([pt(V, a0, xf(V)), pt(V, a1, xf(V)), pt(lerp(R, V, (k + 1) / 4), a1, xf(lerp(R, V, (k + 1) / 4))), pt(lerp(R, V, k / 4), a0, xf(lerp(R, V, k / 4)))], [nf(a0), nf(a1), nf(a1), nf(a0)], [1, 1, 1, 1]);
      else S.tri([pt(V, a0, xf(V)), pt(V, a1, xf(V)), pt(lerp(R, V, k / 4), a0, xf(lerp(R, V, k / 4)))], [nf(a0), nf(a1), nf(a0)], [1, 1, 1]);
    }
  }
  return S.done();
}

/** Height of the crown's end over its middle: all but flat out to DOME_FROM, then rounding down to the rim. */
const domeFall = (r) => -0.03 * (r / DOME_FROM) ** 2 - 0.33 * (Math.max(0, r - DOME_FROM) / (RIM_R - DOME_FROM)) ** 2;

/** Outline of a line of width w with round ends. */
function stroke(line, w) {
  const h = w / 2, n = line.length, L = [], R = [];
  const dir = (i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  line.forEach(([x, y], i) => { const [u, v] = dir(i); L.push([x - v * h, y + u * h]); R.push([x + v * h, y - u * h]); });
  const cap = (i, s) => {
    const [u, v] = dir(i), out = [];
    for (let k = 1; k < 6; k++) { const t = -Math.PI / 2 + Math.PI * k / 6, c = Math.cos(t) * h * s, e = Math.sin(t) * h * s; out.push([line[i][0] + u * c - v * e, line[i][1] + v * c + u * e]); }
    return out;
  };
  return [...R, ...cap(n - 1, 1), ...L.reverse(), ...cap(0, -1)];
}

/** The star round the middle: a raised ring, and from it five points that slope down to their tips. */
function starGeo(E, at, z0, rise) {
  const spokes = E.star.map(([x, y]) => [Math.atan2(x, y), Math.hypot(x, y)]).sort((a, b) => a[0] - b[0]), n = spokes.length, rows = [];
  const tall = Math.max(...spokes.map(p => p[1])), low = Math.min(...spokes.map(p => p[1]));
  for (let i = 0; i < n; i++) {
    const [a, r] = spokes[i], next = spokes[(i + 1) % n], da = (next[0] - a + TAU) % TAU;
    for (let k = 0; k < 2; k++) rows.push([a + da * k / 2, lerp(r, next[1], k / 2)]);
  }
  const g = gridGeo(rows.length, 5, (i, j, o) => {
    const [a, r] = rows[i], tip = (r - low) / (tall - low);
    const [rad, z] = [[E.ring, z0], [E.ring + 0.004, FIELD_X + rise * 0.7], [E.ring + 0.02, FIELD_X + rise], [r - 0.012, FIELD_X + rise * lerp(0.75, 0.3, tip)], [r, z0]][j];
    [o[0], o[1]] = at([rad * Math.sin(a), rad * Math.cos(a)]); o[2] = z;
  }, null, { closedI: true });
  return g.toNonIndexed();
}

/** The rose, one barb towards the bezel: lines and star with rounded tops, barbs as ridges, all bent down with the disc. */
function roseGeo() {
  const E = rose(), rise = D.crownDiscX - FIELD_X, sunk = 0.05, z0 = FIELD_X - sunk, ease = 0.05, list = [];
  const at = ([x, y]) => [-y * ROSE_R, x * ROSE_R]; // seen from 3 o'clock, dial up: right is +Y, up is +Z, local -x
  const raise = (poly, hole) => {
    const shape = new THREE.Shape(poly.map(p => new THREE.Vector2(...at(p))));
    if (hole) shape.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(...at(p)))));
    const g = new THREE.ExtrudeGeometry(shape, { depth: rise + sunk - 2 * ease, bevelEnabled: true, bevelThickness: ease, bevelSize: ease, bevelOffset: -ease, bevelSegments: 2, curveSegments: 1 });
    g.translate(0, 0, z0 + ease);
    list.push(g.index ? g.toNonIndexed() : g);
  };
  const circle = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(TAU * i / n), r * Math.sin(TAU * i / n)]);
  for (const p of [...E.petals, ...E.stubs]) raise(stroke(p, E.petalW));
  for (const p of E.dashes) raise(stroke(p, E.dashW));
  raise(circle(E.dot, 24));
  list.push(starGeo(E, at, z0, rise));
  // A barb: every point of its outline is joined to the ridge on its centre line, highest at the foot, nothing at the tip.
  const P = [];
  for (const b of E.barbs) {
    const tip = b[0], foot = b[5], ax = foot[0] - tip[0], ay = foot[1] - tip[1], ll = ax * ax + ay * ay;
    const ridge = b.map((p) => {
      const t = clamp01(((p[0] - tip[0]) * ax + (p[1] - tip[1]) * ay) / ll);
      return [...at([tip[0] + ax * t, tip[1] + ay * t]), FIELD_X + rise * Math.min(1, 0.12 + t * 1.5)];
    });
    const base = b.map(p => [...at(p), z0]);
    for (let i = 0; i < b.length; i++) {
      const j = (i + 1) % b.length;
      for (const t of [[base[i], base[j], ridge[j]], [base[i], ridge[j], ridge[i]]]) {
        const nz = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]);
        if (Math.abs(nz) > 1e-9) for (const v of nz > 0 ? t : [t[0], t[2], t[1]]) P.push(...v);
      }
    }
  }
  const barbs = new THREE.BufferGeometry();
  barbs.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  barbs.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3));
  barbs.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  list.push(barbs);
  const g = merge(list), p = g.attributes.position, shade = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    shade.fill(lerp(0.3, 1, clamp01((p.getZ(i) - FIELD_X) / (rise * 0.6))), i * 3, i * 3 + 3); // the foot of each line lies in its own shade
    p.setZ(i, p.getZ(i) + domeFall(Math.hypot(p.getX(i), p.getY(i))));
  }
  g.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  g.computeVertexNormals();
  return g;
}

function crown(metal) {
  const V = D.crownR - GROOVE, disc = [[RIM_R, RIM_X - 0.02], [RIM_R, FIELD_X + domeFall(RIM_R) - 0.03], [RIM_R - 0.012, FIELD_X + domeFall(RIM_R) - 0.008]];
  const dome = [];
  for (let i = 0; i <= 14; i++) { const r = lerp(RIM_R - 0.03, DOME_FROM, i / 14); dome.push([r, FIELD_X + domeFall(r)]); }
  for (const r of [1.2, 0.9, 0.6, 0.3, 0]) dome.push([r, FIELD_X + domeFall(r)]);
  const turned = lathe([
    [[D.crownTubeR, 19.4], [D.crownTubeR, D.crownX0 + 0.02]],
    [[D.crownTubeR - 0.1, D.crownX0], [V, D.crownX0]],
    [[V, D.crownX1], [RIM_R + 0.05, RIM_X]],
    [[RIM_R + 0.05, RIM_X], [RIM_R + 0.012, RIM_X - 0.05]],
    disc, dome,
  ], { segs: FLUTES * 8, shade: (r, z) => (z < D.crownX0 - 0.1 ? 0.75 : r > RIM_R + 0.005 && r < RIM_R + 0.03 ? 0.15 : 1) });
  const g = merge([turned.toNonIndexed(), teeth(), roseGeo()]);
  g.rotateY(Math.PI / 2);
  g.translate(0, 0, D.crownZ);
  return part(g, metal, 'crown', true);
}

/** The crown and its tube: a part of its own, because on some versions it is gold. */
export function buildCrown({ M, gold }) {
  const group = new THREE.Group();
  group.name = 'crown';
  group.add(crown((gold || M).polishedAO));
  return { group };
}

export function buildCase({ M, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const { q, meshes } = body(M);
  group.add(...meshes);

  let triangles = 0;
  for (const m of group.children) triangles += (m.geometry.index || m.geometry.attributes.position).count / 3;
  const box = new THREE.Box3();
  for (const m of meshes) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const r3 = (v) => +v.toFixed(3);
  if (report) {
    report.case = {
      across: r3(box.max.x - box.min.x), lugToLug: r3(box.max.y - box.min.y), lowest: r3(box.min.z), highest: r3(box.max.z),
      tipTopWidth: r3(q.tip.xT - IN_X), tipFlank: q.tip.out.map(r3), crownFlutes: FLUTES, triangles, calls: group.children.length,
    };
    const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
    warn(Math.abs(report.case.across - 2 * D.caseR) < 0.05, `${report.case.across} across`);
    warn(Math.abs(report.case.lugToLug - 2 * D.lugTipY) < 0.05, `${report.case.lugToLug} from tip to tip`);
    warn(Math.abs(box.min.z - D.lugUnderTip) < 0.08, `lowest point is ${r3(box.min.z)}`);
    warn(box.max.z < D.bezelZ0, 'the top reaches the bezel');
    warn(q.tip.xT - IN_X > 1.2, 'the satin top is too narrow at the tip');
    warn(triangles <= 130000, `${triangles} triangles, budget 130000`);
  }
  return { group };
}
