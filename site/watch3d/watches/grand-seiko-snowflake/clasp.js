// The Snowflake's folding clasp with push buttons, closed as worn, and the short link beside it on each side: everything
// from the last pin of one half to the last pin of the other. Nothing here moves.
//
// All of it but the short links is drawn flat in the clasp's own frame and then laid on the head's arc (band.js), so it
// hangs level under the watch and cannot tilt against the links:
//   x across, as in the watch;  u along the band, 0 at the seam under the dial's middle and growing towards the 6 o'clock
//   half;  o outward from the pin line, away from the wrist.
// (x, u, o) is right-handed, so a plate drawn facing +o with +u up is not mirrored: the GS reads with its tops towards 6.
// From the 12 o'clock half on: short link, C-shaped end piece, cover, end piece, short link.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { densify, piece, roundCorners, sideBright, sideHair } from '../../kit/link.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { BRIGHT, flatFlank, linkParts, linkProfile, mesh, pinHole, prism, seamShade, shortLink, tris } from './bracelet.js';
import { GS_DIAL, markShapes } from './letters.js';

const B = BAND, R = B.r, PIN = B.head - B.shortPitch;      // u of the end pieces' pins, 13.5 either side of the seam
const C0 = -(PIN - B.endPiece12), C1 = PIN - B.endPiece6;  // the cover's two ends: -7.7 and 8.8
const MID = (C0 + C1) / 2;

// NOT IN DIMS: all of C. Scaled on two pictures by the cover's 16.5 mm and the 9.9 mm centre block: Monochrome 9 (M) and the
// loose bracelet of Worn & Wound 30 (W).
const C = {
  half: 9.1,            // half the cover's width: W 0.4 wider than the links beside it
  face: R + 0.25,       // the cover stands a little proud of the end pieces (M)
  foot: -0.7,           // lower edge of its walls: estimate
  corner: 0.45, edge: 0.18, footEdge: 0.1,     // corners in plan, the polished line round the face, the lower edge
  frame: [8.8, 6.35],   // the sunk frame, across and along: M 9.0 x 6.7, W 8.6 x 6.1
  frameR: 1.15, frameOff: 0.2,                 // its corners; its middle lies this far towards 6
  rim: 0.76, rimUp: 0.13, floor: -0.09,        // width of its raised rim, the rim's height over the face, the floor under it
  gs: 4.9, gsUp: 0.1,   // the GS: M 5.0 wide and 4.0 tall, W 4.8 wide. Its ends are cut blunt, as on the dial
  button: [4.8, 1.6, 1.15, 0.3],               // length (W 4.2, M 5.8), height, how far it stands out (W), its middle's o
  slot: 0.35,           // room between the short link's centre block and the end piece
};

/** Lay flat geometry on the head's arc: positions and normals. */
function bender(S) {
  const rad = B.head / Math.sin(B.headBend), zc = S.L.pins[B.segments][1] + rad * Math.cos(B.headBend), k = B.headBend / B.head;
  return (g) => {
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const a = p.getY(i) * k, s = Math.sin(a), c = Math.cos(a), r = rad + p.getZ(i), nu = n.getY(i), no = n.getZ(i);
      p.setXYZ(i, p.getX(i), -r * s, zc - r * c);
      n.setXYZ(i, n.getX(i), -nu * c - no * s, nu * s - no * c);
    }
    return g;
  };
}

/**
 * A rounded rectangle in (x, u), hx by hu about (0, cu), in four runs that each hold one side and half of both corners, so
 * the brushing of a side wall never has to turn a corner. Points [x, u, nx, nu]; every outline has the same counts.
 */
function outline(hx, hu, r, cu, nc = 5, m = 12) {
  const q = Math.PI / 2, runs = [];
  for (let s = 0; s < 4; s++) {
    const run = [], corner = (k, a) => { const sx = [1, 1, -1, -1][k % 4], su = [-1, 1, 1, -1][k % 4]; return [sx * (hx - r) + r * Math.cos(a), cu + su * (hu - r) + r * Math.sin(a), Math.cos(a), Math.sin(a)]; };
    for (let i = 0; i <= nc; i++) run.push(corner(s, q * (s - 0.5) + q / 2 * i / nc));
    const a = corner(s, q * s), b = corner(s + 1, q * s);
    for (let i = 1; i < m; i++) run.push([a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m, a[2], a[3]]);
    for (let i = 0; i <= nc; i++) run.push(corner(s + 1, q * s + q / 2 * i / nc));
    runs.push(run);
  }
  return runs;
}

/** Skin between outlines. rows: [{ runs, o, out, up, grey }]: the outline, its height, and the normal's share outward and up. */
function loft(rows, wall = false) {
  const out = [];
  for (let s = 0; s < 4; s++) {
    const pos = [], nor = [], uv = [], col = [], idx = [], w = rows[0].runs[s].length;
    rows.forEach((r, j) => r.runs[s].forEach(([x, u, nx, nu], i) => {
      const l = Math.hypot(r.out, r.up);
      pos.push(x, u, r.o); nor.push(nx * r.out / l, nu * r.out / l, r.up / l); col.push(...new Array(3).fill(r.grey ?? 1));
      uv.push((wall && s % 2 ? x : u) / BRUSH_TILE, (wall ? r.o : x) / BRUSH_TILE);
      if (j < rows.length - 1 && i < w - 1) { const a = j * w + i; idx.push([a, a + 1, a + w], [a + 1, a + w + 1, a + w]); }
    }));
    // turn every triangle to the side its normals point to
    const v = (i, d) => pos[i * 3 + d], e = (a, b) => [0, 1, 2].map((d) => v(b, d) - v(a, d));
    const list = [];
    for (const [a, b, c] of idx) {
      const p = e(a, b), q = e(a, c), x = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      if (Math.hypot(...x) < 1e-10) continue;
      const t = [0, 1, 2].reduce((sum, d) => sum + x[d] * (nor[a * 3 + d] + nor[b * 3 + d] + nor[c * 3 + d]), 0);
      list.push(a, ...(t > 0 ? [b, c] : [c, b]));
    }
    const g = new THREE.BufferGeometry();
    for (const [name, data, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
    g.setIndex(list);
    out.push(g);
  }
  return out;
}
/** Rows from outline a to outline b at one height, for a flat face. */
const flatRows = (a, b, o, up, n = 6, grey = 1) => Array.from({ length: n + 1 }, (_, j) => ({ runs: a.map((run, s) => run.map((p, i) => [p[0] + (b[s][i][0] - p[0]) * j / n, p[1] + (b[s][i][1] - p[1]) * j / n, p[2], p[3]])), o, out: 0, up, grey }));
const shrunk = (runs, cu) => runs.map((run) => run.map((p) => [0, cu, p[2], p[3]]));

/** Give a geometry the attributes and the index the others have, so they can be merged. */
function alike(g) {
  const n = g.attributes.position.count;
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  g.clearGroups();
  return g;
}

/**
 * Where two pieces of one metal meet edge to edge (sideHair(0.003)), the edge's own normals would still draw a line a
 * twentieth of a millimetre wide. Give the edge columns of the skin the normal and grey of the flat beside them.
 */
function flush(g, rows, left, right) {
  const w = g.attributes.position.count / rows;
  const copy = (r, to, from) => { for (const k of ['normal', 'color']) { const a = g.attributes[k]; a.setXYZ(r * w + to, a.getX(r * w + from), a.getY(r * w + from), a.getZ(r * w + from)); } };
  for (let r = 0; r < rows; r++) for (let j = 0; j < 3; j++) { if (left) copy(r, j, 3); if (right) copy(r, w - 1 - j, w - 4); }
  return g;
}

/** A traced outline [x, y, x, y...] with three points more on every stretch that is a curve; its sharp corners stay. */
function eased(l) {
  const n = l.length / 2, at = (i) => { const k = (i + n) % n; return [l[2 * k], l[2 * k + 1]]; }, out = [];
  const corner = (i) => { const a = at(i - 1), p = at(i), b = at(i + 1), t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]); return Math.cos(t) < 0.8; };
  for (let i = 0; i < n; i++) {
    const p = at(i), q = at(i + 1), a = corner(i) ? p : at(i - 1), b = corner(i + 1) ? q : at(i + 2), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const slope = (u, v) => { const h = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[0] - u[0]) / h * L, (v[1] - u[1]) / h * L]; }, m0 = slope(a, q), m1 = slope(p, b);
    for (let k = 0; k < 4; k++) {
      const t = k / 4, t2 = t * t, t3 = t2 * t;
      for (const c of [0, 1]) out.push((2 * t3 - 3 * t2 + 1) * p[c] + (t3 - 2 * t2 + t) * m0[c] + (3 * t2 - 2 * t3) * q[c] + (t3 - t2) * m1[c]);
    }
  }
  return out;
}

/** Normals of an unindexed solid averaged over the faces that meet within 35 degrees, so curves shine evenly and edges stay sharp. */
function creased(g) {
  const p = g.attributes.position, n = p.count, face = [], at = new Map(), A = new THREE.Vector3(), Q = new THREE.Vector3(), C3 = new THREE.Vector3();
  const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4)).join();
  for (let i = 0; i < n; i += 3) {
    A.fromBufferAttribute(p, i); Q.fromBufferAttribute(p, i + 1).sub(A); C3.fromBufferAttribute(p, i + 2).sub(A);
    const f = new THREE.Vector3().crossVectors(Q, C3), size = f.length();
    face.push({ size, unit: f.clone().divideScalar(size || 1) });
    for (let k = 0; k < 3; k++) { const s = key(i + k); if (!at.has(s)) at.set(s, []); at.get(s).push(i / 3); }
  }
  const nor = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const own = face[Math.floor(i / 3)];
    if (own.unit.z > 0.999) { nor.setXYZ(i, 0, 0, 1); continue; }     // the letters' flat tops stay flat
    const sum = new THREE.Vector3();
    for (const f of at.get(key(i))) if (face[f].unit.dot(own.unit) > 0.82) sum.addScaledVector(face[f].unit, face[f].size);
    if (sum.lengthSq() > 1e-16) { sum.normalize(); nor.setXYZ(i, sum.x, sum.y, sum.z); }
  }
}

/** An end piece: two arms with a round about the pin, and the body between them that stops short of the short link's block. */
function endPiece(sg, parts) {
  // drawn for the 12 o'clock side (pin at -PIN, cover to the right) and turned about for the other
  const uA = -PIN, uS = uA + R + C.slot, uE = -(sg < 0 ? -C0 : C1) + 0.6;    // it runs 0.6 in under the cover's edge
  const arcL = Array.from({ length: 33 }, (_, i) => { const a = Math.PI / 2 + Math.PI * (i + 1) / 34; return [uA + R * Math.cos(a), R * Math.sin(a), 0]; });
  const arm = densify(roundCorners([[uA, -R, 0], [uE, -R, 0.6, 5], [uE, R, 0.6, 5], [uA, R, 0], ...arcL]), 0.6, 0.05, 0.5);
  const body = densify(roundCorners([[uS, -R, 0.5, 6], [uE, -R, 0.6, 5], [uE, R, 0.6, 5], [uS, R, 0.3, 7]]), 0.6, 0.05, 0.5);
  const turn = (poly) => (sg < 0 ? poly : poly.map(([u, o]) => [-u, o]).reverse());
  const w = B.widthClasp / 2, row = rowsAt(B.widthClasp), xi = row.outer[0], s0 = B.segments * B.pitch + B.shortPitch;
  const ends = [{ e: [sg * (PIN + R), 0], d: [sg, 0] }], slot = [{ e: [sg * (PIN - R - C.slot), 0], d: [sg, 0] }];
  const bright = BRIGHT, tight = sideHair(0.003), grain = [sg * (PIN - 2), R, s0 + 2];
  const add = (prof, ends_, x0, x1, a, b, crown, keep) => {
    const poly = turn(prof), g = piece(poly, poly.map((p) => seamShade(p, ends_)), () => x0, () => x1, { a, b, crown, nTop: 3, uRef: grain });
    if (a === bright) flatFlank(g.polished[0], poly.length + 1, -1);
    if (b === bright) flatFlank(g.polished[1], poly.length + 1, 1);
    parts.satin.push(...g.skin.map((x) => flush(x, poly.length + 1, a === tight, b === tight))); parts.mirror.push(...g.polished.filter((_, i) => keep[i]));
    return g;
  };
  // Arms and body are one piece of metal: they meet edge to edge with next to no rounding, so no line shows between them.
  for (const sd of [-1, 1]) {
    const g = sd > 0 ? add(arm, ends, xi, w, tight, bright, [0, 0.03], [true, true]) : add(arm, ends, -w, -xi, bright, tight, [0.03, 0], [true, true]);
    for (const u of sg < 0 ? [PIN] : [PIN, C1 + 0.75]) {     // the 6 o'clock one shows a second hole beside the cover (M)
      const h = pinHole(w + g.faceAt(sd, sg * u, 0), [sg * u, 0], sd);
      parts.mirror.push(h.mirror); parts.dark.push(h.dark);
    }
  }
  add(body, slot, -xi, xi, tight, tight, 0, [false, false]);
  // dark: across the slot, about the pin between the rows, and the line where the cover's edge stands on the end piece
  const seg = (a, b) => [Math.min(sg * a, sg * b), Math.max(sg * a, sg * b)], xr = (xi + row.centre) / 2;
  const box = ([a, b], lo, hi) => [[a, lo], [b, lo], [b, hi], [a, hi]];
  parts.dark.push(prism(box(seg(PIN - 0.2, PIN - R - C.slot - 0.3), -0.4, 0.4), -row.centre + 0.2, row.centre - 0.2));
  for (const sd of [-1, 1]) parts.dark.push(prism(box(seg(PIN + 0.8, PIN - R - C.slot), -0.5, 0.5), sd * xr - 0.25, sd * xr + 0.25));
  const [e0, e1] = seg(-uE + 0.6, -uE + 0.7);
  parts.dark.push(prism(box([e0, e1], R - 0.2, R + 0.012), -w + 0.5, w - 0.5));
}

/** The cover with its frame and GS, the push button, and the folded blades under it. */
function cover(parts) {
  const hu = (C1 - C0) / 2, cf = MID + C.frameOff, [fx, fu] = C.frame.map((v) => v / 2), E = C.edge, q = Math.PI / 2;
  const ring = (inset) => outline(C.half - inset, hu - inset, C.corner - inset, MID), frame = (inset) => outline(fx - inset, fu - inset, C.frameR - inset, cf);
  // face, with a true hole for the frame; round it a narrow polished edge; satin walls
  const hole = frame(-0.06);
  parts.satin.push(...loft(flatRows(hole, ring(E), C.face, 1, 7)));
  parts.mirror.push(...loft(Array.from({ length: 6 }, (_, j) => { const a = q * j / 5; return { runs: ring(E * (1 - Math.sin(a))), o: C.face - E * (1 - Math.cos(a)), out: Math.sin(a), up: Math.cos(a) }; })));
  const wall = [C.face - E, C.face - E - 0.05, 0.4, C.foot + C.footEdge].map((o) => ({ runs: ring(0), o, out: 1, up: 0 }));
  parts.satin.push(...loft(wall, true));
  parts.satin.push(...loft(Array.from({ length: 4 }, (_, j) => { const a = q * j / 3; return { runs: ring(C.footEdge * (1 - Math.cos(a))), o: C.foot + C.footEdge * (1 - Math.sin(a)), out: Math.cos(a), up: -Math.sin(a), grey: 0.9 }; }), true));
  const foot = ring(C.footEdge);
  parts.satin.push(...loft(flatRows(foot, shrunk(foot, MID), C.foot, -1, 5, 0.8)));
  // the frame: a line of shadow round it, a rounded polished rim, a matt floor
  parts.dark.push(...loft(flatRows(frame(-0.08), frame(0.05), C.face - 0.07, 1, 1)));
  const a = C.rim / 2, b = C.rimUp - C.floor, k = 2 / 3, n = 16;
  parts.mirror.push(...loft(Array.from({ length: n + 1 }, (_, j) => {
    const t = Math.PI * j / n, c = Math.cos(t), s = Math.max(0, Math.sin(t)), cs = Math.sign(c) * Math.abs(c) ** k;
    return { runs: frame(a * (1 - cs)), o: C.face + C.floor + b * s ** k, out: Math.sign(c) * Math.abs(c) ** (2 - k) / a, up: Math.max(1e-4, s ** (2 - k) / b) };
  })));
  const inner = frame(C.rim - 0.05);
  parts.blast.push(...loft(flatRows(inner, shrunk(inner, cf), C.face + C.floor, 1, 3)));
  // the GS, polished, its edges eased as on a struck relief
  const bev = 0.09, deep = C.gsUp - C.floor + 0.03 - 2 * bev;
  const gs = new THREE.ExtrudeGeometry(markShapes(GS_DIAL.map((l) => l.map(eased)), C.gs / 2.82), { depth: Math.max(0.01, deep), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 1 });
  creased(gs);
  gs.computeBoundingBox();
  parts.mirror.push(alike(gs).translate(0, cf, C.face + C.gsUp - gs.boundingBox.max.z));
  // one bar for both push buttons
  const [bl, bh, bo, bm] = C.button, xb = C.half + bo, bar = densify(roundCorners([[MID - bl / 2, bm - bh / 2, 0.45, 7], [MID + bl / 2, bm - bh / 2, 0.45, 7], [MID + bl / 2, bm + bh / 2, 0.45, 7], [MID - bl / 2, bm + bh / 2, 0.45, 7]]), 0.8, 0.05, 0.4);
  const rim = sideBright(0.32, 0, { n: 7, rings: 1 }), btn = piece(bar, bar.map(() => 1), () => -xb, () => xb, { a: rim, b: rim, nTop: 2 });
  btn.polished.forEach((g, i) => flatFlank(g, bar.length + 1, i ? 1 : -1));
  parts.mirror.push(...btn.skin, ...btn.polished);
  const gap = roundCorners([[MID - bl / 2 - 0.1, bm - bh / 2 - 0.1, 0.5, 5], [MID + bl / 2 + 0.1, bm - bh / 2 - 0.1, 0.5, 5], [MID + bl / 2 + 0.1, bm + bh / 2 + 0.1, 0.5, 5], [MID - bl / 2 - 0.1, bm + bh / 2 + 0.1, 0.5, 5]]);
  for (const sd of [-1, 1]) {
    const t = [], x = sd * (C.half + 0.012);
    gap.forEach((p, i) => { const r = gap[(i + 1) % gap.length], m = [x, MID, bm]; if (sd > 0) t.push(m, [x, ...p], [x, ...r]); else t.push(m, [x, ...r], [x, ...p]); });
    parts.dark.push(tris(t));
    for (const u of [C0 + 0.8, C1 - 0.8]) { const h = pinHole(C.half, [u, 0.15], sd, 0, 0.33); parts.mirror.push(h.mirror); parts.dark.push(h.dark); }   // (M)
  }
  // Inside: the closed blades and their hinges. ESTIMATE: no picture of the inside was found, so they are plain.
  const slab = (u0, u1, o0, o1, half) => {
    const poly = densify(roundCorners([[u0, o0, 0.14, 4], [u1, o0, 0.14, 4], [u1, o1, 0.14, 4], [u0, o1, 0.14, 4]]), 1.2, 0.05, 0.4);
    const g = piece(poly, poly.map(() => 0.95), () => -half, () => half, { a: sideHair(0.1), b: sideHair(0.1), nTop: 3, hairGrey: 0.8 });
    parts.satin.push(...g.skin);
    // its side faces as a strip of upright pieces, which stays true when it is laid on the arc
    const n = 16, at = (x, i, o) => [x, u0 + 0.1 + (u1 - u0 - 0.2) * i / n, o];
    for (const sd of [-1, 1]) {
      const t = [], x = sd * half;
      for (let i = 0; i < n; i++) {
        const a = at(x, i, o0 + 0.1), b = at(x, i + 1, o0 + 0.1), c = at(x, i + 1, o1 - 0.1), d = at(x, i, o1 - 0.1);
        t.push(...(sd > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
      }
      parts.satin.push(tris(t, 0.8));
    }
  };
  slab(C0 + 0.5, C1 - 0.5, -1.08, C.foot + 0.02, 7.7);
  slab(C0 + 1.6, C1 - 1.4, -1.5, -1.06, 5.7);
  for (const [u, half] of [[C0 + 1.0, 7.7], [C1 - 0.9, 7.7]]) {
    const barrel = Array.from({ length: 20 }, (_, i) => [u + 0.45 * Math.cos(Math.PI * i / 10), -1.0 + 0.45 * Math.sin(Math.PI * i / 10)]);
    const g = piece(barrel, barrel.map(() => 1), () => -half, () => half, { a: sideHair(0.1), b: sideHair(0.1), nTop: 1, hairGrey: 0.8 });
    parts.satin.push(...g.skin, ...g.polished);
  }
}

export async function buildClasp({ F = {} } = {}) {
  const S = solveBand(), bend = bender(S), group = new THREE.Group(), parts = { satin: [], mirror: [], dark: [], blast: [] };
  group.name = 'clasp';
  endPiece(-1, parts); endPiece(1, parts); cover(parts);
  for (const list of Object.values(parts)) list.forEach(bend);
  // the short links are rigid like the others and hang between two pins of the arc
  const s = shortLink(S), g = linkParts(linkProfile(s.pitch, { bendA: s.turnA, bendB: s.turnB }), s.pitch, B.segments * B.pitch);
  for (const f of ['satin', 'mirror', 'dark']) for (const x of g[f]) {
    x.rotateX(s.heading).translate(0, s.a[0], s.a[1]);
    parts[f].push(x, x.clone().rotateZ(Math.PI));
  }
  const mats = { satin: F.tiSatinAO, mirror: F.tiMirrorAO, dark: F.dark, blast: F.tiBlast };
  for (const f of Object.keys(parts)) group.add(mesh(merge(parts[f]), mats[f], `clasp, ${f}`));
  return { group };
}
