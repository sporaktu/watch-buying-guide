// The titanium bracelet: sixteen links and two end links. The loop is band.js's (solveBand); the clasp, from the last
// screw of one half to the last of the other, is clasp.js's.
//
// A link is one rigid piece: a wide flat centre bar and a slimmer bar each side whose top slopes down and outward. The
// side profiles are kit/knuckle.js's and the surfaces kit/link.js's piece(), so the outer line stays one smooth band.
// What the kit has no word for is done to the finished surface (facet() below): the side bars are pressed down toward
// the flank, and slid along the link in proportion, so that their seams run slanted. Normals go through the same map.
// The first link's side bars join across above its centre bar; the end link's tab turns inside that bridge.
//
// Everything is built in a half's own frame (its screws at L.pins, +Y away from the watch) and merged by finish. No
// canvas and no material is touched while building: the loop check runs this file in node.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, lathe, merge } from '../../kit/geo.js';
import { insetPoly2, occl, piece, placed, polyGap, roundCorners, sideBright, sideHair, smooth } from '../../kit/link.js';
import { checkBand, linkBends, placeLink } from '../../kit/knuckle.js';
import { BAND, bandWidth, profiles, rowsAt, solveBand } from './band.js';
import { D, lugTopZ } from './dims.js';

export const BRACELET = BAND;

const P = BAND.pitch, R = BAND.r, T = BRUSH_TILE;
const DROP = 0.75;        // [E] fall of a side bar's top from the centre bar to the flank: about 12 degrees
const SLANT = 1.0;        // NOT IN DIMS: [R] the outer end of a side bar's seam lies this much nearer the watch (undersides on the maker's back picture)
const CENTRE_GAP = 0.32;  // NOT IN DIMS: [R] between two centre bars; 0.35 on the maker's front picture
const HEAD_R = 0.7, PIN_R = 0.52;        // [R] 1.4 across on the side picture
const HEAD_Z = -DROP / 2;                // the middle of a flank
const SCREWED = [4, 2];                  // [R] links with a screw next to the clasp, by half; the first link has one too
// the end link
const SIDE_X = 9.8, MID_X = bandWidth(0) * BAND.centreShare / 2;   // half widths: over all, and of the flat middle facet
const WALL_R = 18.8;      // [E] it runs in to this radius, under the bezel and just outside the back's toothed ring
const RIDGE_Y = 23.2;     // [R] the ridge in the middle; at the sides it meets the lug's own, D.lugRidgeY
const LIP_Y = [24.97, 24.3], LIP_Z = [-2.0, -2.55];                // [R] the foot of its front facet, middle and side
const TAB_R = 0.87, BORE_R = 0.97, CLEAR = R + 0.18;               // [E] the tab round the first screw, its bore, room round the first link
const NOTCH = { y: 19.6, r: 1.0, x: 8.2, deep: 2.2 };              // [R] the quick-change cut-outs
const OUT_Y = 23.0;       // [R] the underside's outer corners stop here; the tab runs on

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.min(1, Math.max(0, v));

/** Give a geometry everything F.tiAO needs to merge with the links: an index, coordinates and a grey. */
export function dress(g, grey = 1) {
  const n = g.attributes.position.count;
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
  return g;
}

/** The fillers' own matt dark: M.dark mirrors the lamp, and a filler edge-on to it showed cream, like daylight. */
export function fillerOf(M) {
  if (!M.dark) return undefined;
  const m = M.dark.clone();
  m.color.set(0x08090a); m.metalness = 0; m.roughness = 1;
  return m;
}

/** A flat-shaded prism: the closed anticlockwise polygon ([y, z]) from xa(y) to xb(y). */
export function prism(poly, xa, xb) {
  const fa = typeof xa === 'function' ? xa : () => xa, fb = typeof xb === 'function' ? xb : () => xb, n = poly.length, pos = [];
  const A = poly.map(p => [fa(p[0]), p[0], p[1]]), C = poly.map(p => [fb(p[0]), p[0], p[1]]);
  const tri = (...v) => { for (const p of v) pos.push(...p); };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], C[j]); tri(A[i], C[j], C[i]); }
  for (const [p, q, r] of THREE.ShapeUtils.triangulateShape(poly.map(v => new THREE.Vector2(v[0], v[1])), [])) {
    const ccw = (poly[q][0] - poly[p][0]) * (poly[r][1] - poly[p][1]) - (poly[r][0] - poly[p][0]) * (poly[q][1] - poly[p][1]) > 0;
    if (ccw) { tri(C[p], C[q], C[r]); tri(A[p], A[r], A[q]); } else { tri(C[p], C[r], C[q]); tri(A[p], A[q], A[r]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const uv = new Float32Array(pos.length / 3 * 2);
  for (let i = 0; i < uv.length / 2; i++) { uv[2 * i] = pos[3 * i + 1] / T; uv[2 * i + 1] = (pos[3 * i] + pos[3 * i + 2]) / T; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return dress(g);
}

/** A slotted screw head, or the plain sunk end of its pin, on a flank at x: { steel, dark }. at = [y, z]. */
export function screwEnd(x, side, at, slotted, turn = 0, tilt = 0) {
  const r = slotted ? HEAD_R : PIN_R, set = (g) => dress(g.rotateY(side * Math.PI / 2).rotateZ(tilt).translate(x, at[0], at[1]));
  const steel = [set(lathe([[[r, -0.15], [r, 0.0]], [[r, 0.0], [r - 0.05, 0.035]], [[r - 0.05, 0.035], [0, 0.035]]], { segs: 28 }))];
  const dark = [set(lathe([[[r + 0.09, 0.02], [r - 0.01, 0.02]]], { segs: 28 }))];
  if (slotted) {
    const g = new THREE.PlaneGeometry(2 * r - 0.16, 0.26).rotateZ(turn).translate(0, 0, 0.05);
    dark.push(set(g));
  }
  return { steel, dark };
}

// ---------------------------------------------------------------------------------------------------------------
// Links

/**
 * The centre bars are flat to near their ends, which a bevel then takes down: on the pictures a bright edge above each
 * dark gap. So the round about the next screw is drawn, over its outer half, as flat, small corner, bevel. The corner
 * stands 0.17 outside the round (0.06 of the thickness); checkBand() is run on this profile too.
 */
const FLAT = 0.7;
function squarer(prof, bend) {
  const b = bend / 2, c = Math.cos(b), s = Math.sin(b), out = [];
  const W = ([u, v]) => [P + u * c + v * s, -u * s + v * c];           // from the frame the joint's bisector sets
  const low = [R * Math.cos(-0.35), R * Math.sin(-0.35)], turn = roundCorners([low, [FLAT, R, 0.2, 5], [0, R], [0, 0]]).slice(1, 7);
  const mix = (p, q, f) => [lerp(p[0], q[0], f), lerp(p[1], q[1], f)], end = [low, mix(low, turn[0], 0.5), mix(low, turn[0], 0.95), ...turn, mix(turn[5], [0, R], 0.12), mix(turn[5], [0, R], 0.6)].map(W);
  let put = false;
  for (const q of prof) {
    const phi = Math.atan2(q[1], q[0] - P) + b;
    if (Math.abs(Math.hypot(q[0] - P, q[1]) - R) < 1e-6 && phi > -0.4 && phi < Math.PI / 2 - 1e-3) { if (!put) out.push(...end); put = true; } else out.push(q);
  }
  return out;
}

/** How much of the slant a side bar has at y: none where the first link meets the end link, or the last the clasp. */
const slantAt = (k, last) => (y) => (k === 0 ? smooth(y / 3.5) : 1) * (k === last ? 1 - smooth((y - 2.5) / 3.5) : 1);

/** A point of a side bar's profile at the share f of the way out to the flank. */
const pressed = ([y, z], f, amount) => [y + SLANT * (0.5 - f) * amount(y), -R + (z + R) * (1 - DROP * f / (2 * R))];

/** The same map done to a finished surface, normals included. xi(y), xo(y): the bar's inner and outer edge, positive. */
function facet(g, xi, xo, amount, s0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = xi(y), w = xo(y) - a, raw = (Math.abs(x) - a) / w, f = clamp(raw);
    const fx = raw > 0 && raw < 1 ? Math.sign(x) / w : 0, amt = amount(y), dAmt = (amount(y + 1e-3) - amount(y - 1e-3)) / 2e-3;
    const [y2, z2] = pressed([y, z], f, amount);
    const gx = -SLANT * fx * amt, gy = SLANT * (0.5 - f) * dAmt, hx = -(z + R) * DROP * fx / (2 * R), hz = 1 - DROP * f / (2 * R);
    const my = n.getY(i) / (1 + gy), mz = n.getZ(i) / hz, mx = n.getX(i) - gx * my - hx * mz, l = Math.hypot(mx, my, mz) || 1;
    p.setXYZ(i, x, y2, z2); n.setXYZ(i, mx / l, my / l, mz / l);
    if (Math.abs(mx / l) > 0.8) uv.setXY(i, (s0 + y2) / T, z2 / T);   // the flank is brushed along the bracelet too
  }
  return g;
}

/** Coordinates for faces that look sideways, where piece() gives none across: a face without them shows black. */
export function sideGrain(g, s0 = 0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) if (Math.abs(n.getX(i)) > 0.8) uv.setXY(i, (s0 + p.getY(i)) / T, p.getZ(i) / T);
  return g;
}

const shadeOf = (poly) => { const ys = poly.map(q => q[0]), a = Math.min(...ys), b = Math.max(...ys); return poly.map(([y]) => occl(2 * Math.min(y - a, b - y) + 0.25)); };

/** One link in its own frame: { steel, dark }. */
function link(k, half, s0, prof, mid, last) {
  const steel = [], dark = [], rows = (y) => rowsAt(bandWidth(s0 + y)), amount = slantAt(k, last), uRef = [P / 2, prof.top(P / 2), s0 + P / 2];
  const add = (g) => { for (const s of [...g.skin, ...g.polished]) steel.push(sideGrain(s, s0)); };
  for (const side of [-1, 1]) {
    const i = side < 0 ? 0 : 2, hair = sideHair(0.1), edge = sideBright(0.2, 0.04, { n: 4, rings: 3 });
    const g = piece(prof.outer, shadeOf(prof.outer), (y) => rows(y)[i].x0, (y) => rows(y)[i].x1, { a: side < 0 ? edge : hair, b: side < 0 ? hair : edge, nTop: 4, uRef });
    for (const s of [...g.skin, ...g.polished]) steel.push(facet(s, (y) => rows(y)[2].x0, (y) => rows(y)[2].x1, amount, s0));
    // screws go in from the 3 o'clock side of the 12 o'clock half, and from the other side of the other half
    if (k === 0 || k > last - SCREWED[half]) {
      const e = screwEnd(side * (bandWidth(s0) / 2 + 0.035), side, [0, HEAD_Z], side > 0, 0.5 + 1.9 * k);
      steel.push(...e.steel); dark.push(...e.dark);
    }
  }
  // the last link of the 12 o'clock half fills the clasp from rail to rail beyond its side bars
  const wide = !half && k === last, cx = (y) => (wide && y > P - R - 0.35 ? 6.1 : rows(y)[1].x1);
  add(piece(mid.centre, shadeOf(mid.centre), (y) => -cx(y), cx, { a: sideHair(0.12), b: sideHair(0.12), nTop: 4, uRef }));
  if (k === 0) {
    // the bridge: from over the end link's tab to the first centre bar, open below for the tab to turn in
    const at = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)], poly = [[0.62, -1.2], [1.24, -1.2], [1.34, -1.1], [1.34, 0], [1.34, R - 0.13], [1.31, R - 0.04], [1.22, prof.top(1.22)], [0.8, prof.top(0.8)], [0.4, prof.top(0.4)]];
    for (let a = 90; a <= 150; a += 6) poly.push(at(R, a));
    for (let a = 150; a >= -52; a -= 12) poly.push(at(BORE_R, a));
    const g = extrude(poly, 2 * MID_X + 0.16, { edge: 0.01, nx: 4 });
    steel.push(dress(g.skin));
  }
  // dark, inside the steel: a sheet in each hairline between two rows, and a bar behind each seam
  const sheet = insetPoly2(prof.both, 0.3).filter((_, i) => i % 3 === 0), t = 0.06 - (k % 2) * 0.008;
  for (const side of [-1, 1]) { const h = (y) => side * (rows(y)[1].x1 + BAND.rowGap / 2); dark.push(prism(sheet, (y) => h(y) - t, (y) => h(y) + t)); }
  const bar = (s, half2, z0, z1) => [[s - half2, z0], [s + half2, z0], [s + half2, z1], [s - half2, z1]];
  if (!wide || k > 0) dark.push(prism(bar(R + (k ? CENTRE_GAP : BAND.endGap) / 2, 0.42, -0.5, 0.5), -rows(0)[1].x1 - 0.25, rows(0)[1].x1 + 0.25));
  const r = rows(P)[2], a = r.x0 - 0.25, b = r.x1 - 0.15, seam = P - R - BAND.endGap / 2;
  for (const side of [-1, 1]) {
    const g = prism(bar(seam, 0.36, -0.75, 0.2), side < 0 ? -b : a, side < 0 ? -a : b), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + SLANT * (0.5 - (Math.abs(p.getX(i)) - r.x0) / (r.x1 - r.x0)) * amount(P - R));
    dark.push(g);
  }
  return { steel, dark };
}

// ---------------------------------------------------------------------------------------------------------------
// The end link, in the half's own (y, z). t runs from 0 on the flat middle facet to 1 at the side beside the lug.

const underZ = (y) => -1.7 - 0.512 * (y - 19.2);     // [R] the underside's slope on the side picture
const UN = [0, -0.512 / Math.hypot(1, 0.512), -1 / Math.hypot(1, 0.512)];
const inAt = (x) => Math.sqrt(WALL_R * WALL_R - x * x);

/** Points along straight runs, with one close inside each corner so that the flats shade flat. */
function along(pts, n = 3) {
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = Math.min(0.3, 0.06 / l);
    for (const f of [0, e, ...Array.from({ length: n - 1 }, (_, k) => (k + 1) / n), 1 - e]) out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
  }
  return [...out, pts[pts.length - 1]];
}

/** The end link's outline from the end of its underside, round the front and back over the top. */
function endOutline(L, t, x, middle) {
  const [py, pz] = L.pins[0], h = L.heading[0], c = Math.cos(h), s = Math.sin(h);
  const W = (r, deg, press = 0) => { const a = deg * Math.PI / 180, u = r * Math.cos(a), v = -R + (r * Math.sin(a) + R) * (1 - DROP * press / (2 * R)); return [py + u * c - v * s, pz + u * s + v * c]; };
  const pts = [];
  if (middle) {
    for (let a = -90; a <= 155; a += 12.25) pts.push(W(TAB_R, a));
    for (let a = 153; a >= 118; a -= 7) pts.push(W(CLEAR, a));
  } else {
    pts.push([OUT_Y, underZ(OUT_Y)]);
    for (let a = 213; a >= 143; a -= 10) pts.push(W(CLEAR, a, t));
  }
  const ry = lerp(RIDGE_Y, D.lugRidgeY, t), topZ = (y) => D.caseTop + (y - 14) * (D.lugRidgeZ - D.caseTop) / (D.lugRidgeY - 14) + DROP * (1 - t);
  const lip = [lerp(LIP_Y[0], LIP_Y[1], t), lerp(LIP_Z[0], LIP_Z[1], t)], ridge = [ry, topZ(ry)], yi = inAt(x);
  const up = Math.hypot(ridge[0] - lip[0], ridge[1] - lip[1]), e = 0.16, d = [(ridge[0] - lip[0]) / up, (ridge[1] - lip[1]) / up];
  const front = along([[lip[0] + d[0] * 0.08, lip[1] + d[1] * 0.08], [ridge[0] - d[0] * e, ridge[1] - d[1] * e]], 4);
  const b = [ridge[0] - e * 0.926, topZ(ridge[0] - e * 0.926)], knee = [0.25, 0.5, 0.75].map(f => [(1 - f) ** 2 * front[front.length - 1][0] + 2 * f * (1 - f) * ridge[0] + f * f * b[0], (1 - f) ** 2 * front[front.length - 1][1] + 2 * f * (1 - f) * ridge[1] + f * f * b[1]]);
  pts.push([lip[0] - 0.04, lip[1] - 0.04], ...front, ...knee, ...along([b, [yi, topZ(yi)]], 5), [yi, underZ(yi)]);
  return pts;
}

/** A surface through outlines at the stations xs, with normals from the nearer neighbours. */
function skinOf(outs, xs) {
  const flat = gridGeo(outs[0].length, xs.length, (i, j, o) => { o[0] = xs[j]; o[1] = outs[j][i][0]; o[2] = outs[j][i][1]; }, (i, j, o) => {
    let l = 0; for (let k = 1; k <= i; k++) l += Math.hypot(outs[j][k][0] - outs[j][k - 1][0], outs[j][k][1] - outs[j][k - 1][1]);
    o[0] = l / T; o[1] = xs[j] / T;
  });
  return dress(flat);
}

/** A flat outline ([x, y], anticlockwise) lying on the underside's slope, lifted by `up` and facing the wrist. */
function onUnder(outline, up, grey) {
  const pos = [], nor = [], uv = [];
  for (const f of THREE.ShapeUtils.triangulateShape(outline.map(q => new THREE.Vector2(q[0], q[1])), [])) {
    const [a, b, c] = f.map(i => outline[i]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
    for (const q of ccw ? [a, c, b] : [a, b, c]) { pos.push(q[0], q[1], underZ(q[1]) + up); nor.push(...UN); uv.push(q[1] / T, q[0] / T); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return dress(g, grey);
}

/** 7778 as strokes, 0.8 tall, read along +Y with its head toward +X as on the maker's back picture. */
function number() {
  const out = [], w = 0.05, cap = 0.8, stroke = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w];
    const q = [[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]];
    out.push(onUnder(q.map(([u, v]) => [-6.4 + v, 19.7 + u]), -0.015));      // reading direction +Y, head to +X
  };
  for (let i = 0; i < 3; i++) { const x = i * 0.56; stroke([x, cap], [x + 0.42, cap]); stroke([x + 0.42, cap], [x + 0.14, 0]); }
  for (const [cy, ry, rx] of [[0.6, 0.19, 0.17], [0.21, 0.21, 0.21]]) {
    const at = (i) => [1.9 + rx * Math.cos(i * Math.PI / 7), cy + ry * Math.sin(i * Math.PI / 7)];
    for (let i = 0; i < 14; i++) stroke(at(i), at(i + 1));
  }
  return out;
}

function endLink(L) {
  const steel = [], dark = [], mark = number();
  const xs = Array.from({ length: 9 }, (_, j) => lerp(-MID_X, MID_X, j / 8)), mid = xs.map(x => endOutline(L, 0, x, true));
  steel.push(skinOf(mid, xs));
  // the tab's two sides
  const cheek = prism(mid[0], -MID_X, MID_X), keep = cheek.attributes.normal, idx = [];
  for (let i = 0; i < keep.count; i += 3) if (Math.abs(keep.getX(i)) > 0.9) idx.push(i, i + 1, i + 2);
  cheek.setIndex(idx); steel.push(cheek);
  for (const side of [-1, 1]) {
    const ts = [0, 0.02, 0.25, 0.5, 0.75, 0.98, 1], js = side < 0 ? [...ts].reverse() : ts, x = js.map(t => side * lerp(MID_X, SIDE_X, t));
    const outs = js.map((t, j) => endOutline(L, t, x[j], false));
    steel.push(skinOf(outs, x));
    const end = prism(outs[side < 0 ? 0 : outs.length - 1], side < 0 ? -SIDE_X : SIDE_X - 0.01, side < 0 ? -SIDE_X + 0.01 : SIDE_X), n = end.attributes.normal, face = [];
    for (let i = 0; i < n.count; i += 3) if (n.getX(i) * side > 0.9) face.push(i, i + 1, i + 2);
    end.setIndex(face); steel.push(end);
  }
  // the underside, one flat plate with a cut-out at each side, and what is seen in the cut-outs
  const notch = []; for (let a = -90; a >= -270; a -= 15) notch.push([NOTCH.x + NOTCH.r * Math.cos(a * Math.PI / 180), NOTCH.y + NOTCH.r * Math.sin(a * Math.PI / 180)]);
  const right = [[SIDE_X, NOTCH.y - NOTCH.r], ...notch, [SIDE_X, NOTCH.y + NOTCH.r]], tabY = L.pins[0][0] + TAB_R * Math.sin(L.heading[0]);
  const rim = Array.from({ length: 17 }, (_, i) => { const x = lerp(-SIDE_X, SIDE_X, i / 16); return [x, inAt(x)]; });
  const half = [...right, [SIDE_X, OUT_Y], [MID_X, OUT_Y], [MID_X, tabY]];
  steel.push(onUnder([...rim, ...half, ...half.map(([x, y]) => [-x, y]).reverse()], 0, 1));
  for (const side of [-1, 1]) {
    const line = right.map(([x, y]) => [side * x, y]);
    steel.push(dress(gridGeo(line.length, 2, (i, j, o) => { o[0] = line[i][0]; o[1] = line[i][1]; o[2] = underZ(line[i][1]) + j * NOTCH.deep; }, (i, j, o) => { o[0] = line[i][1] / T; o[1] = (line[i][0] + j * NOTCH.deep) / T; }, { flip: side < 0, color: (i, j, o) => { o[0] = o[1] = o[2] = j ? 0.2 : 0.6; } })));
    dark.push(onUnder(line, NOTCH.deep - 0.02));
    // the spring bar's end, with the collar a nail pushes
    const bar = (r, a, b) => dress(lathe([[[r, a], [r, b]], [[r, b], [0, b]]], { segs: 20 }).rotateY(side * Math.PI / 2).translate(0, NOTCH.y, underZ(NOTCH.y) + 1.15));
    steel.push(bar(0.5, 6.9, 9.0), bar(0.75, 8.2, 8.6), bar(0.36, 8.9, 10.3));
  }
  return { steel, dark, mark };
}

// ---------------------------------------------------------------------------------------------------------------

export function buildBracelet({ M = {}, F = {}, report } = {}) {
  const { halves, failures, summary } = solveBand(), group = new THREE.Group(), warnings = report ? (report.warnings ||= []) : [];
  group.name = 'bracelet';
  if (report) report.bracelet = summary;
  const filler = fillerOf(M);
  let triangles = 0, calls = 0, room = Infinity;
  halves.forEach((L, h) => {
    const half = new THREE.Group(), last = L.heading.length - 1, all = endLink(L), name = h ? "6 o'clock half" : "12 o'clock half";
    half.name = `bracelet, ${name}`;
    half.rotation.z = h ? Math.PI : 0;
    const sides = profiles(L), mids = profiles(L, { ...BAND, endGap: CENTRE_GAP });
    mids[0] = sides[0];
    linkBends(L, 0).forEach((b, k) => { mids[k] = { ...mids[k], centre: squarer(mids[k].centre, b.bendB) }; });
    const band = checkBand(L, { outer: sides.map((q, k) => placeLink(L, k, q.outer)), centre: mids.map((q, k) => placeLink(L, k, q.centre)), thickness: 2 * R });
    failures.push(...band.failures.map(f => `${name}, as drawn: ${f}`));
    summary.band[h] = { ripple: band.ripple.worst, step: band.step, mismatch: band.mismatch };
    L.heading.forEach((th, k) => {
      const one = link(k, h, L.s[k], sides[k], mids[k], last);
      for (const f of ['steel', 'dark']) all[f].push(...one[f].map(g => g.rotateX(th).translate(0, L.pins[k][0], L.pins[k][1])));
    });
    // no bar may cut into the next of its row, in the pose drawn: the side bars at the hairline, the middle and the flank
    for (let k = 0; k < last; k++) {
      const at = (j, f) => placed(sides[j].outer.map(q => pressed(q, f, slantAt(j, last))), L.pins[j], L.heading[j]);
      for (const f of [0, 0.5, 1]) { const g = polyGap(at(k, f), at(k + 1, f)); room = Math.min(room, g); if (g < 0.02) failures.push(`${name}: the side bars of links ${k + 1} and ${k + 2} have ${g.toFixed(3)} between them`); }
      const g = polyGap(placed(mids[k].centre, L.pins[k], L.heading[k]), placed(mids[k + 1].centre, L.pins[k + 1], L.heading[k + 1]));
      if (g < 0.02) failures.push(`${name}: the centre bars of links ${k + 1} and ${k + 2} have ${g.toFixed(3)} between them`);
    }
    if (Math.abs(lugTopZ(D.lugRidgeY) - D.lugRidgeZ) > 0.01) failures.push('the end link no longer follows the lug');
    for (const [f, mat] of [['steel', F.tiAO], ['dark', filler], ['mark', F.blast]]) {
      const g = merge(all[f]);
      if (!g) { failures.push(`${name}: the ${f} pieces could not be merged`); continue; }
      const mesh = new THREE.Mesh(g, mat);
      mesh.name = `bracelet ${f}`;
      mesh.castShadow = mesh.receiveShadow = f === 'steel';
      half.add(mesh); calls++; triangles += g.index.count / 3;
    }
    group.add(half);
  });
  Object.assign(summary, { clearance: +room.toFixed(3), triangles, drawCalls: calls });
  if (triangles > 220000) failures.push(`${triangles} triangles, over 220,000`);
  warnings.push(...failures.map(f => `bracelet: ${f}`));
  return { group };
}
