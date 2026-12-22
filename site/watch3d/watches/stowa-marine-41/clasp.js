// The clasp, closed: four solid bars a side with rounded tops, and inside them the butterfly: a centre box with a tab to press at each
// end, and two polished blades that lie along the curve. One side is built in the loop's own measures (u along the band, h away from
// the wrist, 0 in the middle of the mesh) and mirrored; only the box is made whole. No engraving is seen in any picture: it is plain.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, arc, gridGeo, insetPoly, lathe, merge, roundPoly } from '../../kit/geo.js';
import { solveBand } from './band.js';
import { mirrored } from './bracelet.js';

const TAU = Math.PI * 2;

// NOT IN DIMS: read off a.png (inside) and b.png (outside); a bar is 4.6 long and gives the scale.
const BAR = {
  out: 0.3,                 // [R] the bars sit this much further out than the mesh: their ends are level with its outer face
  fall: 0.36,               // [R] how far the top falls from its middle to the joints
  joint: 0.03, seam: 0.07,  // [E] half of a joint, half of the gap in the middle
  edge: 0.1,                // [R] the bevel along the sides
  rail: 7.0, shelf: 0.7,    // [R] the brushed rails begin this far from the middle, and what lies between is this much deeper
  slot: [4.3, 4.85],        // [R] a black slot in the sunk part
  screw: { r: 0.475, u: 0.85, h: 0.8 },   // [R] from the joint nearer the seam and from the inner face
};
// NOT IN DIMS: the blades and the box, read off a.png in the same way.
const BLADE = { half: 5.75, in: -2.6, out: -1.85, from: 51.2, to: 65.6, end: 48.9, arm: 4.6 };   // [R] in h and u; `end` lies over the mesh
const BOX = { half: 5.95, tab: 11.5, len: 6, in: -3.05, r: 1.7 };                                // [R] `in` is the brief's 1.6 inside the bars

/** Everything here is drawn in (u, h): these turn a point, or a small turned part, into its place on the loop. */
function tools(S) {
  const at = (u, h) => { const { P, N } = S.loop(u); return [P[0] + N[0] * h, P[1] + N[1] * h]; };
  /** A flat end of an outline at x, looking to the side `dir`. */
  const cap = (outline, x, dir, hole = null) => {
    const place = (list) => list.map((p) => at(...p)), v = (list) => place(list).map(([y, z]) => new THREE.Vector2(y, z)), all = place(hole ? [...outline, ...hole] : outline), ix = [];
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(outline), hole ? [v(hole)] : [])) {
      const [p, q, r] = [all[a], all[b], all[c]], s = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
      if (s * dir > 0) ix.push(a, b, c); else ix.push(a, c, b);
    }
    const g = new THREE.BufferGeometry(), set = (name, list, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    set('position', all.flatMap((p) => [x, ...p]), 3); set('normal', all.flatMap(() => [dir, 0, 0]), 3); const { T } = S.loop((outline[0][0] + outline[Math.floor(outline.length / 2)][0]) / 2);
    set('uv', all.flatMap(([y, z]) => [(y * T[0] + z * T[1]) / BRUSH_TILE, (z * T[0] - y * T[1]) / BRUSH_TILE]), 2);
    g.setIndex(ix);
    return g;
  };
  /** An outline pushed across from x0 to x1. e0, e1: rounded edges there; caps: which ends are closed; holes: one in the cap at x1. */
  const prism = (outline, x0, x1, { e0 = 0, e1 = 0, caps = [true, true], crown = 0, hole = null } = {}) => {
    const cols = [], mid = (x0 + x1) / 2, half = (x1 - x0) / 2, sag = (x) => crown * ((x - mid) / half) ** 2;
    if (e0) cols.push([x0, e0], [x0 + e0 * 0.3, e0 * 0.3]);
    const n = crown ? 5 : 1; for (let i = 0; i <= n; i++) { const x = x0 + e0 + (x1 - e1 - x0 - e0) * i / n; cols.push([x, 0]); }
    if (e1) cols.push([x1 - e1 * 0.3, e1 * 0.3], [x1, e1]);
    const lines = cols.map(([x, d]) => (d + sag(x) > 0 ? insetPoly(outline, d + sag(x)) : outline)), len = [0];
    for (let i = 1; i <= outline.length; i++) { const a = outline[i - 1], b = outline[i % outline.length]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const out = [gridGeo(outline.length, cols.length, (i, j, p) => { const q = lines[j][i]; p[0] = cols[j][0]; [p[1], p[2]] = at(...q); }, (i, j, p) => { p[0] = len[i] / BRUSH_TILE; p[1] = cols[j][0] / BRUSH_TILE; }, { closedI: true })];
    if (caps[0]) out.push(cap(lines[0], x0, -1));
    if (caps[1]) out.push(cap(lines[lines.length - 1], x1, 1, hole));
    return out;
  };
  /** A turned part (runs of [r, z] as in the kit) with its foot at x, u, h, looking to the side (1, -1) or, with 0, to the wrist. */
  const turned = (runs, x, u, h, dir, segs = 20) => {
    const { T, N } = S.loop(u), [y, z] = at(u, h), t = [0, T[0], T[1]], n = [0, N[0], N[1]], minus = (v) => v.map((c) => -c);
    const [X, Y, Z] = dir > 0 ? [t, n, [1, 0, 0]] : dir < 0 ? [n, t, [-1, 0, 0]] : [[1, 0, 0], minus(t), minus(n)];
    return lathe(runs, { segs }).applyMatrix4(new THREE.Matrix4().set(X[0], Y[0], Z[0], x, X[1], Y[1], Z[1], y, X[2], Y[2], Z[2], z, 0, 0, 0, 1));
  };
  return { prism, turned };
}

/** The bars of one side, with their screws and the dark in the joints. */
function bars(S, { prism, turned }, out) {
  const T = S.o.barT, half = S.o.barW / 2, low = BAR.out - T / 2, high = BAR.out + T / 2, n = 14;
  for (let k = 0; k < S.o.bars; k++) {
    const last = k === S.o.bars - 1, u0 = S.hinge[k] + (k ? BAR.joint : -0.12), u1 = S.hinge[k + 1] - (last ? BAR.seam : BAR.joint);
    // the outline: up from the inner face, back over the rounded top
    const outline = (h) => {
      const top = []; for (let i = 0; i <= n; i++) { const f = 1 - 2 * i / n; top.push([(u0 + u1) / 2 + f * (u1 - u0) / 2, high - BAR.fall * (0.4 * f * f + 0.6 * f ** 6)]); }
      return roundPoly([[u0, h, 0.13], [u1, h, 0.13], [...top[0], 0.13], ...top.slice(1, -1).map((p) => [...p, 0]), [...top[n], 0.13]], 0, 2);
    };
    const full = outline(low), shelf = outline(low + BAR.shelf), slot = outline(low + 2), [s0, s1] = BAR.slot;
    const su = u1 - BAR.screw.u, sh = low + BAR.screw.h, hole = arc(su, sh, BAR.screw.r, 0, TAU, 20).slice(0, 20);
    for (const s of [1, -1]) {
      const span = (a, b) => (s > 0 ? [a, b] : [-b, -a]), ends = (inner, outer) => (s > 0 ? [inner, outer] : [outer, inner]);
      const rail = prism(full, ...span(BAR.rail, half), { [s > 0 ? 'e1' : 'e0']: BAR.edge, caps: ends(true, false) });
      const side = prism(insetPoly(full, BAR.edge), half - 0.5, half, { caps: [false, true], hole }).pop();
      if (s < 0) { side.scale(-1, 1, 1); const ix = side.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; }
      out.satin.push(...rail, side, ...prism(shelf, ...span(s1, BAR.rail), { caps: ends(true, false) }), ...prism(slot, ...span(s0, s1), { caps: [false, false] }));
      const r = BAR.screw.r, x = s * half;
      out.steel.push(turned([[[r, 0], [r - 0.12, -0.11]], [[r - 0.13, -0.27], [r - 0.2, -0.22], [0.12, -0.2]]], x, su, sh, s));
      out.dark.push(turned([[[r - 0.12, -0.11], [r - 0.12, -0.3]], [[0.12, -0.2], [0.11, -0.28], [0, -0.28]]], x, su, sh, s));
    }
    out.satin.push(...prism(shelf, -s0, s0, {}));
    // black in the joint to just below its edges, less deep where the blades lie
    const j0 = u1 - 0.1, j1 = last ? S.half : S.hinge[k + 1] + BAR.joint + 0.1, top = high - BAR.fall - 0.16;
    for (const [a, b, h] of [[-half + 0.13, -BAR.rail, low + 0.14], [-BAR.rail, BAR.rail, low + BAR.shelf + 0.14], [BAR.rail, half - 0.13, low + 0.14]]) out.dark.push(...prism([[j0, h], [j1, h], [j1, top], [j0, top]], a, b, { caps: [a < 0, b > 0] }));
  }
}

/** One folding blade: the plate, the two arms round its window with the rollers between them, and the riveted strip by the box. */
function blade(S, { prism, turned }, out) {
  const { half, in: lo, out: hi, from, to, end, arm } = BLADE, box = S.half - BOX.len / 2;
  const plate = (u0, u1, h0, h1, r) => {
    const n = Math.max(1, Math.round((u1 - u0) / 1.1)), inner = [], outer = [];
    for (let i = 1; i < n; i++) { inner.push([u0 + (u1 - u0) * i / n, h0, 0]); outer.push([u1 - (u1 - u0) * i / n, h1, 0]); }
    return roundPoly([[u0, h0, r], ...inner, [u1, h0, r], [u1, h1, r], ...outer, [u0, h1, r]], 0, 3);
  };
  const soft = { e0: 0.07, e1: 0.07 };
  out.steel.push(...prism(plate(from, to, lo, hi, 0.17), -half, half, { ...soft, crown: 0.05 }));
  const pin = end + (hi - lo) / 2, axis = (hi + lo) / 2;
  for (const s of [1, -1]) {
    const x = s > 0 ? [arm, half] : [-half, -arm];
    out.steel.push(...prism(plate(end, from + 0.1, lo + 0.02, hi, 0.3), ...x, soft));
    out.steel.push(turned([[[0.3, 0], [0.27, 0.05], [0.19, 0.06]], [[0.12, -0.02], [0, -0.02]]], s * half, pin, axis, s));
    out.dark.push(turned([[[0.19, 0.06], [0.12, -0.02]]], s * half, pin, axis, s));
    out.steel.push(turned([[[0.5, 0], [0.47, 0.13], [0.38, 0.24], [0.24, 0.315], [0.07, 0.348], [0, 0.35]]], s * (half - 0.72), (to + box) / 2, lo + 0.45, 0, 18));
  }
  // the hinge's thick roller, and a thinner one in the window
  for (const [u, r] of [[pin, (hi - lo) / 2 - 0.01], [pin + 0.95, 0.26]]) out.steel.push(turned([[[r, -arm - 0.1], [r, arm + 0.1]]], 0, u, axis, 1, 28));
  out.steel.push(...prism(plate(to - 0.2, box + 0.2, lo + 0.45, hi, 0.13), -half + 0.05, half - 0.05, soft));
}

/** The centre box and its two tabs: polished lids with an upright wall, hollow behind. They stand across the seam, so they are flat. */
function box(S, out) {
  const foot = S.loop(S.half).P[1], z = (h) => foot - h, L = BOX.len / 2;
  const lid = (outline, top, bottom, bevel) => {
    const ring = (d) => (d ? insetPoly(outline, d) : outline), n = outline.length, c = outline.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
    const dome = ([x, y]) => top - 0.07 * (x / BOX.tab) ** 2 - 0.07 * (y / L) ** 2;
    const wall = [[0, bottom], [0, null, bevel], [bevel * 0.3, null, bevel * 0.3], [bevel, null, 0]].map(([d, at, down]) => ring(d).map((p) => [...p, at ?? dome(p) - down]));
    const flat = ring(bevel), face = [0, 0.35, 0.7, 1].map((f) => flat.map((p) => { const q = [p[0] + (c[0] - p[0]) * f, p[1] + (c[1] - p[1]) * f]; return [...q, dome(q)]; }));
    const sheet = (rows, flip = false) => gridGeo(rows.length, n, (i, j, p) => { p.splice(0, 3, ...rows[i][j]); }, (i, j, p) => { p[0] = rows[i][j % n][0] / BRUSH_TILE; p[1] = rows[i][j % n][1] / BRUSH_TILE; }, { closedJ: true, flip });
    const inside = ring(0.4), floor = inside.map((p) => [...p, top - 0.45]);
    // the lid's normals from its curve, since slivers at the corners give none
    const top3 = sheet(face, true), P = top3.attributes.position, N = top3.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.set(0.14 * P.getX(i) / BOX.tab ** 2, 0.14 * P.getY(i) / L ** 2, 1).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
    out.whole.push(sheet(wall, true), top3, sheet([inside, outline].map((r) => r.map((p) => [...p, bottom])), true));
    out.wholeDark.push(sheet([floor, inside.map((p) => [...p, bottom])], true), sheet([floor.map(() => [c[0], c[1], top - 0.45]), floor], true));
  };
  // a sharp corner at (x, y) between two points half a millimetre away, so that only there the light runs round it
  const corner = (x, y, inX, turn) => { const a = [x + inX * 0.5, y], b = [x, y - Math.sign(y) * 0.5]; return turn ? [a, [x, y], b] : [b, [x, y], a]; };
  const sharp = (list) => list.map((p) => [...p, 0]), rect = [corner(-BOX.half, -L, 1, false), corner(BOX.half, -L, -1, true), corner(BOX.half, L, -1, false), corner(-BOX.half, L, 1, true)];
  lid(rect.flat(), z(BOX.in), z(-0.6), 0.06);
  for (const s of [1, -1]) {
    const x0 = s * (BOX.half + 0.03), x1 = s * BOX.tab, low = sharp(corner(x0, -L, s, s < 0)), high = sharp(corner(x0, L, s, s > 0));
    const pts = s > 0 ? [...low, [x1, -L, BOX.r], [x1, L, BOX.r], ...high] : [...low, ...high, [x1, L, BOX.r], [x1, -L, BOX.r]];
    lid(roundPoly(pts, 0, 9), z(BOX.in + 0.02), z(-1.5), 0.1);
  }
}

export function buildClasp({ F = {}, S = solveBand() }) {
  const group = new THREE.Group(); group.name = 'clasp';
  const out = { satin: [], steel: [], dark: [], whole: [], wholeDark: [] }, kit = tools(S);
  bars(S, kit, out); blade(S, kit, out); box(S, out);
  const both = (list) => list.flatMap((g) => [g, mirrored(g)]);
  for (const [list, material, name] of [[both(out.satin), F.satin, 'clasp bars'], [[...both(out.steel), ...out.whole], F.steel, 'butterfly'], [[...both(out.dark), ...out.wholeDark], F.dark, 'clasp gaps']]) {
    const o = new THREE.Mesh(merge(list), material); o.name = name; group.add(o);
  }
  return { group };
}
