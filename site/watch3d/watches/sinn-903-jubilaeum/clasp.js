// The folding clasp, from pin N of one bracelet half to pin N of the other, closed.
//
// ESTIMATED [E]: no picture of this watch's own clasp could be found. Its shape is after the clasp of Sinn's sister five-row
// bracelet (model 726, two pictures from outside): two flat-topped satin halves that meet at a seam, joined to the links by
// fingers with polished ends in the same brick pattern, a curved push button on each edge. The sister clasp has "Sinn"
// engraved across one half; that is LEFT OFF here, because it is not confirmed on this watch.
// The blades behind them are a usual butterfly clasp's: a slotted base plate along the wrist, hinged in the middle and at
// both ends, a leaf folded onto it under each half, and two catches a half that grip the plate's rails.
//
// Drawn in bracelet.js's band coordinates (x across, s along from pin 0, v out from the pin line), so it goes on where the
// links stop and its blades follow the links' undersides. t below is the distance from the seam. One half is built and
// turned half a turn about Z for the other; the buttons and the middle hinge are single.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, bevelPlate, merge } from '../../kit/geo.js';
import { densify, normals2, polyGap, roundCorners, sideBright, smooth } from '../../kit/link.js';
import { rowsAt, spanOf } from './band.js';
import { BRACELET, FLANK_SIDE, HAIR_SIDE, bandPiece, bandSpace, capsule, darkPrism, fit, gapPin, hairSheet, leanAt, valley } from './bracelet.js';

/** Sizes, mm. [726] measured on the sister clasp's picture, [E] estimated. */
export const CLASP = {
  seam: 0.08, seamChamfer: 0.24,                    // [E] the slit between the halves and its polished edges
  button: 8.8, buttonOut: 1.5, buttonV: [-1.05, 0.95],   // [726] length and how far it stands out; [E] its height
  // the blades' heights are from the covers' underside, minus towards the wrist
  leaf: { x: 7.7, t0: 0.8, t1: 14.3, v: [-0.7, -0.08] },               // [E]
  base: { x: 6.2, slot: 3.4, slotEnd: 11.9, t1: 14.2, v: [-1.65, -0.78] },   // [E]
  mid: { r: 0.78, pin: 0.52, v: -1.02 }, end: { r: 0.72, t: 14.45, v: -0.83 },   // [E] hinge barrels
  hook: { x: 6.32, w: 0.85, t0: 1.3, t1: 3.5, lip: 0.5, v: [-1.82, 0] },    // [E]
};

/** Split every edge that runs further than `max` along local axis Y, so that a flat plate can be bent; triangles stay joined. */
function split(g, max) {
  const P = g.attributes.position.array, out = [];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const go = (a, b, c) => {
    const ab = Math.abs(a[1] - b[1]) > max, bc = Math.abs(b[1] - c[1]) > max, ca = Math.abs(c[1] - a[1]) > max;
    if (!ab && !bc && !ca) { out.push(...a, ...b, ...c); return; }
    if (ab && bc && ca) { const p = mid(a, b), q = mid(b, c), r = mid(c, a); go(a, p, r); go(p, b, q); go(r, q, c); go(p, q, r); return; }
    // turn the triangle until its first edge is split and its last is not
    if (!ab) { go(b, c, a); return; }
    if (ca) { go(c, a, b); return; }
    const p = mid(a, b);
    if (bc) { const q = mid(b, c); go(p, b, q); go(a, p, q); go(a, q, c); } else { go(a, p, c); go(p, b, c); }
  };
  for (let i = 0; i < P.length; i += 9) go([P[i], P[i + 1], P[i + 2]], [P[i + 3], P[i + 4], P[i + 5]], [P[i + 6], P[i + 7], P[i + 8]]);
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return r;
}

/** Normals of a triangle soup: round where faces meet at less than `deg`, sharp elsewhere. */
function crease(g, deg = 30) {
  const P = g.attributes.position.array, n = P.length / 9, face = [], at = new Map(), N = new Float32Array(P.length), lim = Math.cos(deg * Math.PI / 180);
  const key = (i) => `${Math.round(P[i] * 5e3)},${Math.round(P[i + 1] * 5e3)},${Math.round(P[i + 2] * 5e3)}`;
  for (let f = 0; f < n; f++) {
    const i = f * 9, a = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]], b = [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]];
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c);
    face.push([c, l]);
    for (let v = 0; v < 3; v++) { const k = key(i + v * 3); if (!at.has(k)) at.set(k, []); at.get(k).push(f); }
  }
  for (let f = 0; f < n; f++) for (let v = 0; v < 3; v++) {
    const i = f * 9 + v * 3, [c, l] = face[f], s = [0, 0, 0];
    for (const h of at.get(key(i))) { const [d, m] = face[h]; if (l < 1e-9 || c[0] * d[0] + c[1] * d[1] + c[2] * d[2] >= lim * l * m) for (let q = 0; q < 3; q++) s[q] += d[q]; }
    const w = Math.hypot(...s);
    if (w > 1e-12) for (let q = 0; q < 3; q++) N[i + q] = s[q] / w; else N[i + 2] = 1;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return g;
}

/** The grain's direction at each vertex, shared by its triangles. Left to the shader, each half of a slanted cell takes its own and the satin shows stripes. */
function grained(g) {
  g.computeTangents();
  const t = g.attributes.tangent, n = g.attributes.normal;
  for (let i = 0; i < t.count; i++) {
    if (t.getX(i) ** 2 + t.getY(i) ** 2 + t.getZ(i) ** 2 > 0.5) continue;   // a vertex whose triangles have no area: any direction along the surface
    const [x, y, z] = [n.getX(i), n.getY(i), n.getZ(i)], l = Math.hypot(y, z);
    if (l > 0.1) t.setXYZW(i, 0, z / l, -y / l, 1); else t.setXYZW(i, 0, 1, 0, 1);
  }
}

export function buildClasp({ F, report } = {}) {
  const o = BRACELET, B = bandSpace(o), N = o.segments, p = o.pitch, up = o.thicknessUp, down = o.thicknessDown, C = CLASP, S = B.end;
  const half = { polished: [], satin: [], dark: [] }, single = { polished: [], satin: [], dark: [] }, failures = [], low = (q) => ({ ...q, v: Array.isArray(q.v) ? q.v.map(v => v - down) : q.v - down });
  const add = (to, g) => { for (const f of Object.keys(g)) if (g[f]) to[f].push(...[].concat(g[f])); };
  // the seams' lean dies away towards the middle, where the two halves meet squarely
  const lay = (i) => (x, s, v) => B.at(s + leanAt(i, x) * smooth((S - s) / 4.2), v), flat = (x, s, v) => B.at(s, v);
  const layMid = (x, s, v) => lay(1)(Math.sign(x || 1) * Math.max(Math.abs(x), 1.925), s, v);
  /** Lay a plate drawn in its own (X, Y, Z) on the band: to(X, Y, Z) -> [x, s, v], which must not mirror it. */
  const bend = (g, to, grey = 1, deg = 30) => {
    const q = split(g, 0.8), P = q.attributes.position, uv = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) {
      const [x, s, v] = to(P.getX(i), P.getY(i), P.getZ(i)), [y, z] = B.at(s, v);
      P.setXYZ(i, x, y, z);
      uv[i * 2] = (s + v / 2) / BRUSH_TILE; uv[i * 2 + 1] = (x + v) / BRUSH_TILE;
    }
    q.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return fit(crease(q, deg), grey);
  };

  // --- covers: the profile of a link at the outer end, square with a chamfer at the seam
  const sIn = S - C.seam / 2, c = C.seamChamfer;
  const coverProfile = (s0) => {
    const link = capsule(s0, s0 + 9, up, down), m = s0 + 4.5;
    // the points beside a corner stand off by more than the flank's rounding, which would fold over itself there
    return densify([[sIn - c, -down], [sIn, c - down], [sIn, up - c], [sIn - c, up], ...link.filter(q => q[0] < m)], 0.8, 0.4, 0.5);
  };
  const s02 = spanOf(N - 1, o)[0] * p + p, s13 = s02 + p;   // where rows 0, 2, 4 and rows 1, 3 begin
  const rows = rowsAt(o.widthClasp, o), at = (v) => () => v;
  const cover = (prof, s0, xa, xb, side, layer, extra = {}) => {
    const nor = normals2(prof);
    // the finger's round end and the chamfer at the seam are polished, all else satin
    const pol = (j) => nor[j][1] > -0.5 && (prof[j][0] < s0 + 1.5 || (prof[j][0] > sIn - c - 0.01 && prof[j][1] > up - c - 0.01));
    add(half, bandPiece(prof, at(xa), at(xb), { ...side, lay: layer, polished: pol, shade: (j) => valley(prof[j][0], s0, S + 9, o.endGap), crown: 0, ...extra }));
  };
  const strip0 = coverProfile(s02), plate = coverProfile(s13);
  cover(strip0, s02, rows[0].x0, rows[0].x1, { a: FLANK_SIDE, b: HAIR_SIDE }, lay(0));
  cover(strip0, s02, rows[4].x0, rows[4].x1, { a: HAIR_SIDE, b: FLANK_SIDE }, lay(4));
  cover(plate, s13, rows[1].x0, rows[3].x1, { a: HAIR_SIDE, b: HAIR_SIDE }, layMid, { nTop: 12 });
  // the middle finger runs into the plate: its top, level with the plate's, dips under it so gently that no line shows
  const tip = s13 + 3.5, link = capsule(s02, s02 + 9, up, down), finger = densify([[tip, -down + 0.05], [tip, up - 0.01], [s13 + 2.7, up + 0.004], ...link.filter(q => q[0] < s02 + 4.5)], 0.8, 0.05, 0.5);
  cover(finger, s02, rows[2].x0, rows[2].x1, { a: HAIR_SIDE, b: HAIR_SIDE }, lay(2));

  // --- behind the seams, as on the bracelet
  for (let i = 0; i < 5; i++) {
    const s = (i % 2 ? s13 : s02) - o.endGap / 2;
    add(half, gapPin(s, i, rows[i].x0, rows[i].x1, lay(i)));
  }
  const last = spanOf(N - 1, o).map(u => u * p), box = (s0, s1, v0, v1) => [[s0, v0], [s1, v0], [s1, v1], [s0, v1]];
  [-5.775, -1.925, 1.925, 5.775].forEach((x) => {
    const i = Math.abs(x) > 3 ? 0 : 2;
    add(half, { dark: hairSheet(x, { s0: s02, s1: S, i }, { s0: last[0], s1: last[1], i: 1 }, up, down, flat) });   // beside the last satin link
    if (i === 0) add(half, { dark: darkPrism(densify(box(s13 + 0.4, S - 0.3, 0.4 - down, up - 0.3), 1.3, 0.05, 0.5), x - 0.065, x + 0.065, flat) });
  });
  add(half, { dark: darkPrism(box(S - 0.3, S, 0.3 - down, up - 0.35), rows[0].x0 + 0.45, rows[4].x1 - 0.45, flat) });

  // --- blades. A plate that faces the wrist is drawn with X = -x, Y = s, Z = -v.
  const wrist = (outline, [v0, v1], bevel, r, grey) => {
    const pts = roundCorners(outline.map(([x, t, q = r]) => [-x, S - t, q, 5]));
    return bend(bevelPlate(pts, -v1, -v0, bevel, { under: true }), (X, Y, Z) => [-X, Y, -Z], grey);
  };
  const lf = low(C.leaf), bs = low(C.base);
  add(half, { satin: wrist([[-lf.x, lf.t0], [lf.x, lf.t0], [lf.x, lf.t1], [-lf.x, lf.t1]], lf.v, 0.12, 0.9, 0.7) });
  // the base: two rails and a bridge at the outer end; the rail at +x runs on into the middle hinge, the other half's at -x
  const t0 = C.mid.r + 0.08;
  add(half, { satin: wrist([[bs.x, 0.2, 0.05], [bs.slot, 0.2, 0.05], [bs.slot, bs.slotEnd, 1.2], [-bs.slot, bs.slotEnd, 1.2], [-bs.slot, t0, 0.05], [-bs.x, t0, 0.05], [-bs.x, bs.t1, 0.4], [bs.x, bs.t1, 0.4]], bs.v, 0.14, 0.4, 0.95) });
  const barrel = (to, t, v, r, x0, x1, grey) => {
    const ring = [];
    for (let i = 0; i < 28; i++) { const f = (i / 28) * 2 * Math.PI; ring.push([S - t + r * Math.cos(f), v + r * Math.sin(f)]); }
    add(to, bandPiece(ring, at(x0), at(x1), { a: HAIR_SIDE, b: HAIR_SIDE, lay: flat, polished: () => true, shade: at(grey), hairGrey: 0.5, crown: 0, nTop: 1 }));
  };
  const e = low(C.end), m = low(C.mid);
  barrel(half, e.t, e.v, e.r, -bs.x, -2.2, 0.9); barrel(half, e.t, e.v, e.r, -2.1, 2.1, 0.8); barrel(half, e.t, e.v, e.r, 2.2, bs.x, 0.9);
  barrel(single, 0, m.v, m.r, -bs.x, -bs.slot, 0.95); barrel(single, 0, m.v, m.r, bs.slot, bs.x, 0.95);
  barrel(single, 0, m.v, m.pin, -bs.slot - 0.2, -1.3, 0.8); barrel(single, 0, m.v, m.r, -1.2, 1.2, 0.9); barrel(single, 0, m.v, m.pin, 1.3, bs.slot + 0.2, 0.8);
  // catches: a leg beside each rail with a lip under it, drawn with X = x, Y = v and run along the band, Z = -s
  const h = low(C.hook);
  for (const side of [-1, 1]) {
    const L = [[h.x, h.v[1]], [h.x, bs.v[0] - 0.03], [h.x - h.lip, bs.v[0] - 0.03], [h.x - h.lip, h.v[0], 0.08], [h.x + h.w, h.v[0], 0.3], [h.x + h.w, h.v[1]]];
    const pts = roundCorners(L.map(([x, v, r = 0.02]) => [side * x, v, r, 4]));
    add(half, { polished: bend(bevelPlate(pts, h.t0 - S, h.t1 - S, 0.08, { under: true }), (X, Y, Z) => [X, -Z, Y], 0.9) });
  }

  // --- buttons, over the seam on both edges: an outline (along the band, out from the flank) swept through its height
  const edge = rows[4].x1, sink = 0.5, R = (C.button ** 2 / 4 + C.buttonOut ** 2) / (2 * C.buttonOut), a = Math.asin(C.button / 2 / R), [bv0, bv1] = C.buttonV;
  const lens = [[C.button / 2, -sink], ...Array.from({ length: 41 }, (_, i) => { const f = a - (2 * a * i) / 40; return [R * Math.sin(f), R * Math.cos(f) - R + C.buttonOut]; }), [-C.button / 2, -sink]];
  const round = { ...sideBright(0.25, 0, { n: 4, rings: 1 }) }, prof = densify(lens, 0.8, 0.3, 0.6);
  for (const side of [-1, 1]) {
    const to = (v, s, out) => [side * (edge + out), ...B.at(S - side * s, v)];
    add(single, bandPiece(prof, at(bv0), at(bv1), { a: round, b: round, lay: to, polished: () => true, shade: at(1), face: 'polished', crown: 0, nTop: 2 }));
    // the slot it works in: a dark line round its foot
    const q = C.button / 2 + 0.05, slot = roundCorners([[-q, bv0 - 0.06, 0.32, 5], [q, bv0 - 0.06, 0.32, 5], [q, bv1 + 0.06, 0.32, 5], [-q, bv1 + 0.06, 0.32, 5]]);
    add(single, { dark: darkPrism(densify(slot.map(([s, v]) => [S + s, v]), 1.2, 0.05, 0.5), side > 0 ? edge - 0.4 : -edge - 0.012, side > 0 ? edge + 0.012 : 0.4 - edge, flat) });
  }

  // --- checks
  const placed = (prof, x, layer) => prof.map(([s, v]) => layer(x, s, v)), linkLay = (i) => (x, s, v) => B.at(s + leanAt(i, x), v);
  let clearance = Infinity;
  const near = (name, prof, layer, k, i, x) => {
    const [a0, a1] = spanOf(k, o).map(u => u * p), gap = polyGap(placed(prof, x, layer), placed(capsule(a0, a1, up, down), x, linkLay(i)));
    clearance = Math.min(clearance, gap);
    if (gap < 0.05) failures.push(`${name} at x ${x.toFixed(1)}: ${gap > 0 ? `only ${gap.toFixed(3)} mm` : 'no room'} to the last link`);
  };
  for (const i of [0, 4]) for (const x of [rows[i].x0, rows[i].x1]) near('outer finger', strip0, lay(i), N - 2, i, x);
  near('middle finger', finger, lay(2), N - 2, 2, 0);
  for (const i of [1, 3]) for (const x of [rows[i].x0, rows[i].x1]) near('cover', plate, layMid, N - 1, i, x);
  const under = -down - lf.v[1], play = lf.v[0] - bs.v[1];
  if (under < 0.05) failures.push(`the leaves lie ${under.toFixed(3)} mm under the links, less than 0.05`);
  if (play < 0.05) failures.push(`the base plate lies ${play.toFixed(3)} mm under the leaves, less than 0.05`);

  // --- merge: the half twice, turned, with the single parts
  const mats = F ? { polished: F.tiPolishedAO, satin: F.tiSatinAO, dark: F.dark } : {}, group = new THREE.Group(), turn = new THREE.Matrix4().makeRotationZ(Math.PI);
  group.name = 'clasp';
  let triangles = 0, draws = 0;
  for (const f of Object.keys(single)) {
    const h2 = half[f] || [], g = merge([...h2, ...h2.map(q => q.clone().applyMatrix4(turn)), ...single[f]]);
    if (!g) { failures.push(`the ${f} pieces could not be merged into one geometry`); continue; }
    if (f === 'satin') grained(g);
    const mesh = new THREE.Mesh(g, mats[f]);
    mesh.name = f === 'dark' ? 'dark fillers' : `${f} titanium`;
    mesh.castShadow = f === 'polished' || f === 'satin'; mesh.receiveShadow = f !== 'dark';
    group.add(mesh);
    triangles += g.index.count / 3; draws++;
  }
  if (report) {
    report.clasp = { estimated: 'after the clasp of Sinn\'s sister five-row bracelet; blades estimated; no engraving, as none is confirmed', width: o.widthClasp, betweenPins: 2 * o.head, thickness: +(up - h.v[0]).toFixed(2), clearance: +clearance.toFixed(3), triangles, drawCalls: draws };
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(q => `clasp: ${q}`));
  }
  return { group };
}
