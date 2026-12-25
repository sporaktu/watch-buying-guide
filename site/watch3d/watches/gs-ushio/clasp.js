// The Ushio's locking extension clasp, closed and locked as worn: everything between the last links of the two halves.
// From 6 o'clock to 12: a U-shaped end piece on two pins, the cover with its GS lock lever and a push button on each side,
// a short link that slides into the cover. Folded under the cover, towards the wrist: a plate from the end piece to the hinge
// at the 12 end, and an arm on each side of it back to the 6 end. Nothing here moves.
//
// Which way round: on Monochrome's side-on picture (crown towards us, so 12 is on the right) the lever, the button and the
// piece with two pins are on the left, at 6. The GS has its tops towards 6 (the closed clasp from behind, crown in sight).
// The red mark shows when the clasp is UNLOCKED (SJX): "unlocked by sliding the GS emblem down". Every picture shows it so.
// Locked, the lever stands over the mark; SLIDE is how far it has gone.
//
// Coordinates: x across as in the watch; u along the pin line, 0 at the seam under the dial and growing towards 6; h outward
// from the pin line. (x, u, h) is right-handed, so a mark drawn with +u up is not mirrored. place() lays them on bandSkin(),
// the line the links follow. The end piece and the short link are cut from the links' own profiles with bracelet.js's bar().
// No canvas is read, so node can build and check it.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea } from '../../kit/geo.js';
import { polyGap, smooth } from '../../kit/link.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { DOWN, RAISED, SEAM, SHAPE, UP, bandSkin, bar, barOutlines, bins, outline, tris } from './bracelet.js';
import { GS, raisedMark } from './emblem.js';

const B = BAND, SP = B.segments * B.pitch, q = Math.PI / 2, W = B.coverWidth / 2;       // SP: pin 7's distance from pin 0
// NOT IN DIMS: the cover's two ends. band.js has 20.2 each way. The closed clasp from behind shows 3.7 of end piece between the
// tongue and the cover at 6 and 2.0 of short link at 12, and the side-on picture has the cover 0.5 nearer 12 as well.
const U6 = 19.8, U12 = -20.9, MID = (U6 + U12) / 2, HALF = (U6 - U12) / 2;
// [R] How far the folded blades lie inside the last links' inner faces: Monochrome's side-on picture (key/side-on.jpg), where
// they make the dark bar over the cover's wrist edge.
export const BLADES_IN = 2.4;

const C = {
  // NOT IN DIMS: the cover's side is a crescent, not 4.6 all along: 4.65 at the ends and 5.5 in the middle on the side-on
  // picture (its outer edge has a radius of 61, its wrist edge one of 76); the maker's open clasp shows the same swelling
  top: 3.4, topBow: 0.42, foot: -1.25, footBow: 0.45,
  edge: 0.33, footEdge: 0.14, bevel: 0.09,      // [R] polished edge along the sides and round the ends; [E] the rest
  corner: 0.9,                                  // [R] corners of the side towards the wrist
  wall: 7.55, thin: 8.6, step: -4.6,            // [R] inner face of the walls, thick from 6 to `step`, thin from there to 12
  rail: 0.45, floor: 0.7, roof: 1.87,           // [E] the rail lies this much below the wall; [E] floors inside
};
const K = 0.95;                                 // a length on the cover's outer face, as a length on the pin line
/** NOT IN DIMS: the lever, off the closed clasp from behind (18.55 px/mm) and, for the heights, the maker's open clasp. */
const V = {
  half: [4.62, 5.3], r: 1.0, up: 1.15, edge: 0.2,            // 9.24 x 10.6; it stands about 1.1 over the cover
  roll: 0.3,                                                // its polished ends fall away
  unlocked: 1.45, locked: 0.3,                              // [R] room between it and the cover's end; [E] the same when locked
  window: [3.83, 2.66], off: 0.29, wr: 0.42, deep: 0.45, wall: 0.13,    // the sunk field, 0.29 nearer the 6 end; its walls lean
  gs: 5.2,                                                  // [R] width of the GS
  channel: 4.7, sunk: 0.14,                                 // the shallow way it slides in, open at the cover's end
  red: [3.07, 0.35, 1.04],                                  // the red mark: half its length, and from and to, off the cover's end
};
const SLIDE = V.unlocked - V.locked;                        // 0 to show it unlocked, with the red mark in sight
const LEVER_U = U6 - K * (V.unlocked - SLIDE + V.half[1]);
/** Off the side-on picture: [u, how deep under the cover's outer face]. */
const BUTTON = { u: 12.45, deep: 2.85, half: [2.9, 1.32], r: 0.5, out: 1.6, slot: 0.17 };
const SCREWS = [[17.85, 2.5, 0.55], [-3.9, 3.65, 0.05]];     // and the turn of the slot; the third of a side holds the end piece
const HOLE = [1.1, 0.98, 0.86];                             // [R] rim of the hole, the hole, the head
const TICKS = [7, 5, 3, 1];                                 // [R] four marks 2 mm apart on each rail: three steps
const LINE = 0.06, CUT = B.rowCentre / 2 - B.lineIn, HAIR = 0.08, FLOOR = 0.12;      // as on the links

const topAt = (u) => C.top + C.topBow * (1 - ((u - MID) / HALF) ** 2), topSlope = (u) => -2 * C.topBow * (u - MID) / HALF ** 2;
const footAt = (u) => C.foot - C.footBow * (1 - ((u - MID) / HALF) ** 2), footSlope = (u) => 2 * C.footBow * (u - MID) / HALF ** 2;
const range = (a, b, step) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step - 1e-9)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };

// ---- the clasp's own frame ------------------------------------------------------------------------------------------------

function layer(S, skin) {
  const sN = SP + S.head.arc, seen = new Map();
  const at = (u) => {
    if (seen.has(u)) return seen.get(u);
    const s = sN - Math.abs(u), P = skin(s, 0), T = skin.along(s), N = [-T[1], T[0]], six = u > 0;
    const f = six ? { P: [-P[0], P[1]], T: [T[0], -T[1]], N: [-N[0], N[1]] } : { P, T, N };
    seen.set(u, f);
    return f;
  };
  return {
    p: (x, u, h) => { const f = at(u); return [x, f.P[0] + h * f.N[0], f.P[1] + h * f.N[1]]; },
    n: (u, nx, nu, nh) => { const f = at(u), l = Math.hypot(nx, nu, nh) || 1; return [nx / l, (nu * f.T[0] + nh * f.N[0]) / l, (nu * f.T[1] + nh * f.N[1]) / l]; },
  };
}

/** Everything that is drawn in (x, u, h). A point is { x, u, h, n: [nx, nu, nh], g: light left }. */
function pen(lay, bad) {
  // the grain runs along the band on the faces one sees, straight on the flat sides; across it on the end faces
  const uvOf = (p, kind, at) => (kind === 'end' ? [p.x, p.h] : kind === 'side' ? at.slice(1) : [p.u, p.x]).map((v) => v / BRUSH_TILE);
  /** Triangles from points and corners by number, each turned to the side its normals point to. */
  const solid = (list, points, corners, kind = 'top') => {
    const pos = [], nor = [], uv = [], col = [], idx = [];
    for (const p of points) { const at = lay.p(p.x, p.u, p.h); pos.push(...at); nor.push(...lay.n(p.u, ...p.n)); uv.push(...uvOf(p, kind, at)); col.push(...new Array(3).fill(p.g ?? 1)); }
    const v = (i, d) => pos[3 * i + d];
    for (const [a, b, c] of corners) {
      const e = [0, 1, 2].map((d) => v(b, d) - v(a, d)), f = [0, 1, 2].map((d) => v(c, d) - v(a, d));
      const m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      if (Math.hypot(...m) < 1e-9) continue;
      const t = [0, 1, 2].reduce((sum, d) => sum + m[d] * (nor[3 * a + d] + nor[3 * b + d] + nor[3 * c + d]), 0);
      idx.push(a, ...(t > 0 ? [b, c] : [c, b]));
    }
    const g = new THREE.BufferGeometry();
    for (const [name, data, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, w));
    g.setIndex(idx);
    list.push(g);
  };
  /** Rows of points of one length; closed: each row runs round. */
  const grid = (list, rows, kind, closed = false) => {
    const w = rows[0].length, m = closed ? w : w - 1, idx = [];
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * w + j, b = i * w + (j + 1) % w; idx.push([a, b, b + w], [a, b + w, a + w]); }
    solid(list, rows.flat(), idx, kind);
  };
  /** A flat face from an outline of [a, b] and its holes; put([a, b]) gives the point. A side is cut up as it lies in space, where
   *  the band's line is bent. Returns how much of its area is missing or doubled. */
  const face = (list, line, holes, put, kind) => {
    const pts = [line, ...holes].map((l) => l.map(put)), flat = pts.map((l) => l.map((p) => new THREE.Vector2(...(kind === 'side' ? lay.p(p.x, p.u, p.h).slice(1) : [p.x, p.u])))), all = flat.flat();
    const t = THREE.ShapeUtils.triangulateShape(flat[0], flat.slice(1)), size = (l) => Math.abs(THREE.ShapeUtils.area(l));
    solid(list, pts.flat(), t, kind);
    return Math.abs(t.reduce((s, c) => s + size(c.map((i) => all[i])), 0) - flat.slice(1).reduce((s, h) => s - size(h), size(flat[0])));
  };
  /** A flat-sided block, long in u. */
  const block = (list, [x0, x1], [u0, u1], lo, hi, g = 1) => {
    const us = range(u0, u1, 1.2), L = typeof lo === 'function' ? lo : () => lo, H = typeof hi === 'function' ? hi : () => hi, P = (x, u, h, n) => ({ x, u, h, n, g });
    for (const [f, s] of [[L, -1], [H, 1]]) grid(list, us.map((u) => [P(x0, u, f(u), [0, 0, s]), P(x1, u, f(u), [0, 0, s])]), 'top');
    for (const [x, s] of [[x0, -1], [x1, 1]]) grid(list, us.map((u) => [P(x, u, L(u), [s, 0, 0]), P(x, u, H(u), [s, 0, 0])]), 'side');
    for (const [u, s] of [[u0, -1], [u1, 1]]) grid(list, [[P(x0, u, L(u), [0, s, 0]), P(x1, u, L(u), [0, s, 0])], [P(x0, u, H(u), [0, s, 0]), P(x1, u, H(u), [0, s, 0])]], 'end');
  };
  /** A blade: a closed outline of [u, h] pushed from x0 to x1, its long edges rounded by r. */
  const slab = (o, poly, x0, x1, r, nx = 1) => {
    const n = poly.length, sg = Math.sign(polyArea(poly)), flat = (p) => ({ ...p, n: [Math.sign(p.n[0]), 0, 0] });
    const nor = poly.map((p, i) => { const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [sg * (b[1] - a[1]) / l, -sg * (b[0] - a[0]) / l]; });
    const row = (x, d, side, phi) => poly.map((p, i) => ({ x, u: p[0] - nor[i][0] * d, h: p[1] - nor[i][1] * d, n: [side * Math.sin(phi), nor[i][0] * Math.cos(phi), nor[i][1] * Math.cos(phi)] }));
    grid(o.satin, Array.from({ length: nx + 1 }, (_, i) => row(x0 + r + (x1 - x0 - 2 * r) * i / nx, 0, 0, 0)), 'top', true);
    for (const [x, side] of [[x0, -1], [x1, 1]]) {
      const turn = [0, 1, 2, 3].map((i) => row(x - side * r * (1 - Math.sin(q * i / 3)), r * (1 - Math.cos(q * i / 3)), side, q * i / 3)), last = turn[3].map(flat);
      grid(o.mirror, turn, 'top', true);
      const off = face(o.satin, last.map((p) => [p.u, p.h]), [], ([u, h]) => ({ x, u, h, n: [side, 0, 0] }), 'side');
      if (off > 0.02) bad.push(`a blade's side is ${off.toFixed(2)} mm2 off its outline`);
    }
  };
  return { solid, grid, face, block, slab };
}

/** A closed rounded rectangle, 2a by 2b about (0, 0): [a, b, na, nb], the same count at every size. */
function rounded(a, b, r, steps = 6, along = 10) {
  const out = [];
  for (let s = 0; s < 4; s++) {
    const sa = [1, -1, -1, 1][s], sb = [1, 1, -1, -1][s], c = [sa * (a - r), sb * (b - r)];
    for (let i = 0; i <= steps; i++) { const t = q * (s + i / steps); out.push([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), Math.cos(t), Math.sin(t)]); }
    const t = q * (s + 1), p = out[out.length - 1], end = s % 2 ? [p[0], -p[1]] : [-p[0], p[1]];
    for (let i = 1; i < along; i++) out.push([p[0] + (end[0] - p[0]) * i / along, p[1] + (end[1] - p[1]) * i / along, Math.cos(t), Math.sin(t)]);
  }
  return out;
}
const circle = (r, n = 32) => Array.from({ length: n }, (_, i) => { const t = 2 * Math.PI * i / n; return [r * Math.cos(t), r * Math.sin(t), Math.cos(t), Math.sin(t)]; });

// ---- the cover ------------------------------------------------------------------------------------------------------------

/**
 * The cover's side outline where its polished edge has turned by phi: 0 at the skin (top, ends), a right angle at the flank. Runs of
 * { x, u, h, n }: the top, the thin bevels at its two ends, and the ends with the wrist side. The runs meet in mitres, as ground.
 */
function ring(phi, tops) {
  const c = Math.cos(phi), s = Math.sin(phi), at = (r, u, h, nu, nh) => { const l = Math.hypot(nu, nh), d = r * (1 - c); return { x: W - r * (1 - s), u: u - nu / l * d, h: h - nh / l * d, n: [s, c * nu / l, c * nh / l] }; };
  const d = C.edge * (1 - c), v = C.bevel * c, R = C.corner, a = U6 - d - v, b = U12 + d + v, x = W - C.edge * (1 - s);
  const top = tops.map((t) => { const u = a + (b - a) * t, m = topSlope(u), l = Math.hypot(1, m); return { x, u, h: topAt(u) - d, n: [s, -c * m / l, c / l] }; });
  const end = (sg, U, hc) => [0, 1, 2, 3, 4].map((i) => topAt(U) - d - v + (hc - topAt(U) + d + v) * i / 4).map((h) => ({ x, u: U - sg * d, h, n: [s, sg * c, 0] }));
  const round = (sg, U, hc) => Array.from({ length: 9 }, (_, i) => { const t = q * i / 8; return at(C.edge + (C.footEdge - C.edge) * smooth(i / 8), U - sg * R * (1 - Math.cos(t)), hc - R * Math.sin(t), sg * Math.cos(t), -Math.sin(t)); });
  const c6 = footAt(U6 - R) + R, c12 = footAt(U12 + R) + R, under = range(U6 - R, U12 + R, 1.2).slice(1, -1).map((u) => ({ ...at(C.footEdge, u, footAt(u), footSlope(u), -1), g: 0.3 }));      // [R] a dark line under the blades
  const e6 = end(1, U6, c6), r6 = round(1, U6, c6), r12 = round(-1, U12, c12).reverse(), e12 = end(-1, U12, c12).reverse();
  const slant = (p, o, sg) => [p, o].map((w) => ({ ...w, n: [s, sg * c * Math.SQRT1_2, c * Math.SQRT1_2] }));
  return { top, e6, e12, r6, r12, under, bevel6: slant(top[0], e6[0], 1), bevel12: slant(top[top.length - 1], e12[e12.length - 1], -1), low: [...e6.slice(0, -1), ...r6, ...under, ...r12, ...e12.slice(1)] };
}

function cover(P, o, bad) {
  const flip = (p, sd) => ({ ...p, x: sd * p.x, n: [sd * p.n[0], p.n[1], p.n[2]] });
  const way = LEVER_U - K * V.half[1] + 1.2;                       // the channel ends out of sight under the lever's foot
  const a0 = U6 - C.bevel, b0 = U12 + C.bevel, tops = [...range(a0, way, 0.9), ...range(way, b0, 0.9).slice(1)].map((u) => (a0 - u) / (a0 - b0)), F = 6;
  const rings = Array.from({ length: F + 1 }, (_, i) => ring(q * i / F, tops)), skin = rings[0], last = rings[F];
  for (const sd of [-1, 1]) for (const run of ['top', 'low', 'bevel6', 'bevel12']) P.grid(o.mirror, rings.map((r) => r[run].map((p) => flip(p, sd))), 'top');

  // the brushed top, and the channel the lever slides in
  const across = (list, x) => list.map((p) => x.map((v) => ({ ...p, x: v, n: [0, p.n[1], p.n[2]] }))), xe = W - C.edge, ch = V.channel, cut = skin.top.findIndex((p) => Math.abs(p.u - way) < 1e-6);
  for (const sd of [-1, 1]) P.grid(o.satin, across(skin.top, [sd * ch, sd * (ch + xe) / 2, sd * xe]), 'top');
  P.grid(o.satin, across(skin.top.slice(cut), [-ch, 0, ch]), 'top');
  const sunk = across(skin.top.slice(0, cut + 1), [-ch, 0, ch]).map((row, i) => row.map((p) => ({ ...p, u: i ? p.u : U6, h: p.h - V.sunk, g: 0.8 })));
  P.grid(o.satin, sunk, 'top');
  for (const sd of [-1, 1]) P.grid(o.satin, [{ u: U6, h: skin.e6[0].h, d: skin.e6[0].h - skin.top[0].h + V.sunk }, ...skin.top.slice(0, cut + 1)].map((p) => [0, p.d ?? V.sunk].map((d) => ({ x: sd * ch, u: p.u, h: p.h - d, n: [-sd, 0, 0], g: 0.45 }))), 'side');
  // the bevels at the two ends; the channel cuts through the one at 6
  for (const sd of [-1, 1]) P.grid(o.mirror, skin.bevel6.map((p) => [sd * ch, sd * xe].map((x) => ({ ...p, x }))), 'top');
  P.grid(o.mirror, skin.bevel12.map((p) => [-xe, xe].map((x) => ({ ...p, x }))), 'top');

  // ends: closed at 6, at 12 open towards the wrist, where the short link goes in
  const flat = (list, U, sg, x0, x1, g) => P.grid(o.satin, list.map((p) => [x0, x1].map((x) => ({ x, u: U, h: p.h, n: [0, sg, 0], g }))), 'end');
  const LIP = 1.3, lip = skin.top[0].h - V.sunk, e6 = skin.e6;
  flat([{ h: lip }, ...e6.filter((p) => p.h < lip - 0.05)], U6, 1, -ch, ch, 0.5);
  for (const sd of [-1, 1]) flat([e6[0], { h: lip }, ...e6.filter((p) => p.h < lip - 0.05)], U6, 1, sd * ch, sd * xe, 0.5);
  flat([skin.e12[skin.e12.length - 1], { h: LIP }], U12, -1, -xe, xe, 0.5);
  for (const sd of [-1, 1]) flat([{ h: LIP }, skin.e12[0]], U12, -1, sd * C.thin, sd * xe, 0.5);

  // the wrist side: the round at 6 right across, then walls, thick to `step` and thin beyond it
  const low = (list, xi, g = 1) => { for (const sd of [-1, 1]) P.grid(o.satin, list.map((p) => [xi, p.x].map((x) => ({ ...p, x: sd * x, n: [0, p.n[1], p.n[2]], g }))), 'top'); };
  P.grid(o.satin, skin.r6.map((p) => [-1, 0, 1].map((k) => ({ ...p, x: k * p.x, n: [0, p.n[1], p.n[2]] }))), 'top');
  const at = C.step, mid = { x: W - C.footEdge, u: at, h: footAt(at), n: [0, footSlope(at), -1] }, near = skin.under.filter((p) => p.u > at + 0.05), far = skin.under.filter((p) => p.u < at - 0.05);
  low([skin.r6[8], ...near, mid], C.wall); low([mid, ...far, ...skin.r12], C.thin);
  // inside, in the shade of the blades: the rails with their marks, the floors, the thin walls' inner faces
  const us = range(U6 - C.corner, at, 1.2), rail = (u) => footAt(u) + C.rail, G = 0.35, pt = (x, u, h, n, g = G) => ({ x, u, h, n, g });
  for (const sd of [-1, 1]) {
    P.grid(o.satin, us.map((u) => [pt(sd * C.wall, u, footAt(u), [-sd, 0, 0]), pt(sd * C.wall, u, rail(u), [-sd, 0, 0])]), 'side');
    P.grid(o.satin, us.map((u) => [pt(sd * C.wall, u, rail(u), [0, 0, -1], 0.7), pt(sd * 5.2, u, rail(u), [0, 0, -1], 0.7)]), 'top');
    P.grid(o.satin, us.map((u) => [pt(sd * 5.2, u, rail(u), [-sd, 0, 0]), pt(sd * 5.2, u, C.floor, [-sd, 0, 0])]), 'side');
    for (const u of TICKS) P.grid(o.dark, [u - 0.05, u + 0.05].map((v) => [pt(sd * 5.5, v, rail(v) - 0.02, [0, 0, -1]), pt(sd * (C.wall - 0.03), v, rail(v) - 0.02, [0, 0, -1])]), 'top');
    P.grid(o.satin, [[C.wall, footAt(at)], [C.wall, C.roof]].map(([x, h]) => [pt(sd * x, at, h, [0, -1, 0]), pt(sd * C.thin, at, h, [0, -1, 0])]), 'end');
    P.grid(o.satin, [rail(at), C.roof].map((h) => [pt(sd * 5.2, at, h, [0, -1, 0]), pt(sd * C.wall, at, h, [0, -1, 0])]), 'end');
    P.grid(o.satin, [mid, ...far, ...skin.r12.slice(0, -1), { ...skin.r12[8], u: U12 }].map((p) => [pt(sd * C.thin, p.u, p.h, [-sd, 0, 0]), pt(sd * C.thin, p.u, C.roof, [-sd, 0, 0])]), 'side');
  }
  P.grid(o.satin, us.map((u) => [pt(-5.2, u, C.floor, [0, 0, -1]), pt(5.2, u, C.floor, [0, 0, -1])]), 'top');
  P.grid(o.satin, [C.floor, C.roof].map((h) => [pt(-5.2, at, h, [0, -1, 0]), pt(5.2, at, h, [0, -1, 0])]), 'end');
  P.grid(o.satin, range(at, U12, 1.2).map((u) => [pt(-C.thin, u, C.roof, [0, 0, -1]), pt(C.thin, u, C.roof, [0, 0, -1])]), 'top');
  P.grid(o.satin, [C.floor, footAt(us[0])].map((h) => [pt(-C.wall, us[0], h, [0, -1, 0]), pt(C.wall, us[0], h, [0, -1, 0])]), 'end');

  // the flanks, with real holes for the button and the screws
  const line = [...last.top, ...last.e12.slice().reverse(), ...last.r12.slice().reverse(), ...last.under.slice().reverse(), ...last.r6.slice().reverse(), ...last.e6.slice().reverse()].map((p) => [p.u, p.h])
    .filter((p, i, l) => { const n = l[(i + 1) % l.length]; return Math.hypot(p[0] - n[0], p[1] - n[1]) > 1e-4; });
  const bh = topAt(BUTTON.u) - BUTTON.deep, tilt = topSlope(BUTTON.u), [ba, bb] = BUTTON.half;
  const button = (grow) => rounded(ba + grow, bb + grow, BUTTON.r + grow).map(([a, b, na, nb]) => [BUTTON.u + a, bh + b + a * tilt, na, nb]);
  const screw = SCREWS.map(([u, deep]) => (r) => circle(r).map(([a, b, na, nb]) => [u + a, topAt(u) - deep + b, na, nb]));
  const holes = [button(BUTTON.slot + 0.1), ...screw.map((f) => f(HOLE[0]))];
  for (const sd of [-1, 1]) {
    const side = (p, x, out, g = 1) => ({ x: sd * x, u: p[0], h: p[1], n: out ? [sd * out[0], out[1] * p[2], out[1] * p[3]] : [sd, 0, 0], g });
    const off = P.face(o.satin, line, holes, (p) => side(p, W), 'side');
    if (off > 0.02) bad.push(`the cover's flank is ${off.toFixed(2)} mm2 off: a hole was dropped`);
    const wall = (list, f, rows, g) => P.grid(list, rows.map(([r, x, n]) => f(r).map((p) => side(p, x, n, g))), 'side', true);
    // the button: a polished lip, a dark slot, a block with polished walls and a brushed, slightly bowed face
    wall(o.mirror, button, [[BUTTON.slot + 0.1, W, [0.7, -0.7]], [BUTTON.slot, W - 0.1, [0.7, -0.7]]]);
    wall(o.dark, button, [[BUTTON.slot, W - 0.1, [0, -1]], [BUTTON.slot, W - 0.8, [0, -1]]]);
    P.face(o.dark, button(BUTTON.slot), [], (p) => side(p, W - 0.8), 'side');
    const e = 0.16, x1 = W + BUTTON.out, bow = (p) => 0.16 * ((p[0] - BUTTON.u) / ba) ** 2, lean = (p) => 0.32 * (p[0] - BUTTON.u) / ba ** 2;
    const outer = (p, x, n) => ({ ...side(p, x, n), x: sd * (x - bow(p)) });
    P.grid(o.mirror, [[0, W - 0.8, [0, 1]], [0, x1 - e, [0, 1]]].map(([r, x, n], i) => button(-r).map((p) => (i ? outer(p, x, n) : side(p, x, n)))), 'side', true);
    P.grid(o.mirror, [0, 1, 2, 3, 4].map((i) => { const t = q * i / 4; return button(-e * (1 - Math.cos(t))).map((p) => outer(p, x1 - e + e * Math.sin(t), [Math.sin(t), Math.cos(t)])); }), 'side', true);
    const rim = button(-e);
    P.grid(o.satin, [1, 0.66, 0.33, 0].map((k) => rim.map((p) => { const w = [BUTTON.u + (p[0] - BUTTON.u) * k, bh + (p[0] - BUTTON.u) * k * tilt + (p[1] - bh - (p[0] - BUTTON.u) * tilt) * k]; return { x: sd * (x1 - bow(w)), u: w[0], h: w[1], n: [sd, lean(w), 0] }; })), 'side', true);
    // the screws, sunk in their holes
    SCREWS.forEach(([u, deep, turn], i) => {
      const f = screw[i], hc = topAt(u) - deep, c = Math.cos(turn), s = Math.sin(turn);
      wall(o.mirror, f, [[HOLE[0], W, [0.7, -0.7]], [HOLE[1], W - 0.12, [0.7, -0.7]]]);
      wall(o.satin, f, [[HOLE[1], W - 0.12, [0, -1]], [HOLE[1], W - 0.5, [0, -1]]], 0.25);
      P.face(o.dark, f(HOLE[1]), [], (p) => side(p, W - 0.5), 'side');
      wall(o.mirror, f, [[HOLE[2], W - 0.5, [0, 1]], [HOLE[2], W - 0.3, [0, 1]]]);
      for (const k of [-1, 1]) {
        const a0 = Math.asin(0.13 / HOLE[2]), half = Array.from({ length: 17 }, (_, j) => { const t = a0 + (Math.PI - 2 * a0) * j / 16; return [HOLE[2] * Math.cos(t), k * HOLE[2] * Math.sin(t)]; });
        P.face(o.satin, half, [], ([a, b]) => side([u + a * c - b * s, hc + a * s + b * c], W - 0.3), 'side');
      }
    });
  }
}

/** The lock lever: a polished frame about a sunk matt field with the raised GS; under it, out of sight, the red mark. */
function lever(P, o, lay) {
  const c = LEVER_U, [hx, hu] = V.half, [wx, wu] = V.window, cw = c + K * V.off, w0 = wu + 0.35;
  const rise = (u) => { const v = Math.max(0, (Math.abs(u - c) / K - w0) / (hu - w0)); return topAt(u) + V.up - V.roll * v * v; };
  const slope = (u) => (rise(u + 0.01) - rise(u - 0.01)) / 0.02;
  const rim = (d) => rounded(hx - d, hu - d, V.r - d, 7, 16).map(([a, b, na, nb]) => ({ x: a, u: c + K * b, na, nb })), hole = (d) => rounded(wx - d, wu - d, V.wr - d, 7, 16).map(([a, b, na, nb]) => ({ x: a, u: cw + K * b, na, nb }));
  const row = (list, h, out, up, g) => list.map((p) => ({ x: p.x, u: p.u, h: h(p.u), n: [p.na * out, p.nb * out - (up ? slope(p.u) * up : 0), up], g }));
  const e = V.edge, turn = [0, 1, 2, 3, 4, 5].map((i) => q * i / 5);
  P.grid(o.dark, [row(rim(-0.04), (u) => topAt(u) + 0.025, 0, 1), row(rim(0.1), (u) => topAt(u) + 0.025, 0, 1)], 'top', true);
  P.grid(o.mirror, [row(rim(0), (u) => topAt(u) - V.sunk + 0.02, 1, 0), row(rim(0), (u) => rise(u) - e, 1, 0)], 'top', true);
  P.grid(o.mirror, turn.map((t) => row(rim(e * (1 - Math.cos(t))), (u) => rise(u) - e + e * Math.sin(t), Math.cos(t), Math.sin(t))), 'top', true);
  const A = rim(e), Z = hole(-0.05);
  P.grid(o.mirror, [0, 1, 2, 3, 4, 5, 6].map((i) => { const list = A.map((p, j) => ({ x: p.x + (Z[j].x - p.x) * i / 6, u: p.u + (Z[j].u - p.u) * i / 6, na: 0, nb: 0 })); return row(list, rise, 0, 1); }), 'top', true);
  P.grid(o.mirror, [row(hole(-0.05), rise, -0.7, 0.7), row(hole(0), (u) => rise(u) - 0.05, -0.7, 0.7)], 'top', true);
  const floor = (u) => topAt(u) + V.up - V.deep;
  P.grid(o.mirror, [row(hole(0), (u) => rise(u) - 0.05, -0.95, 0.3), row(hole(V.wall), floor, -0.95, 0.3)], 'top', true);
  P.grid(o.blast, [0, 0.34, 0.67, 1].map((k) => hole(V.wall).map((p) => { const u = cw + (p.u - cw) * k; return { x: p.x * k, u, h: floor(u), n: [0, -topSlope(u), 1] }; })), 'top', true);
  // the GS, tops towards 6, as high as the frame, its edges eased
  for (const g of raisedMark(GS, { width: V.gs, z0: -0.03, z1: V.deep - 0.02, bevel: 0.15 }).flatMap((l) => [l.top, l.edge])) {
    const p = g.attributes.position, n = g.attributes.normal, count = p.count;
    for (let i = 0; i < count; i++) {
      const u = cw + K * p.getY(i), N = lay.n(u, n.getX(i), n.getY(i), n.getZ(i));
      p.setXYZ(i, ...lay.p(p.getX(i), u, floor(u) + p.getZ(i)));
      n.setXYZ(i, ...N);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(count * 3).fill(1), 3));
    if (!g.index) g.setIndex(Array.from({ length: count }, (_, i) => i));
    o.mirror.push(g);
  }
  const [rx, r0, r1] = V.red, ru = U6 - K * (r0 + r1) / 2, rh = K * (r1 - r0) / 2, red = rounded(rx, rh, rh * 0.98, 5, 4);
  P.grid(o.red, [1, 0].map((k) => red.map(([a, b]) => { const u = ru + b * k; return { x: a * k, u, h: topAt(u) - V.sunk + 0.025, n: [0, 0, 1] }; })), 'top', true);
}

// ---- the pieces beside the links ------------------------------------------------------------------------------------------

/** A side outline laid in a frame of its own, so that bar() can tell its top from its ends: [bins, poly, grain, own, finish]. */
function framed(origin, heading) {
  const c = Math.cos(heading), s = Math.sin(heading), m = new THREE.Matrix4().makeRotationX(heading).setPosition(0, ...origin);
  const own = ([y, z]) => [(y - origin[0]) * c + (z - origin[1]) * s, -(y - origin[0]) * s + (z - origin[1]) * c];
  return { own, into(o, from, turn) { for (const k of Object.keys(from)) for (const g of from[k]) { g.applyMatrix4(m); if (turn) g.rotateZ(Math.PI); o[k].push(g); } } };
}
/** An outline in the frame, with the list of its rounds that bar() asks for. */
const inFrame = (f, poly) => Object.assign(poly.map(f.own), { round: poly.round });

const endOf = (reach) => SP + reach - SEAM;             // where a piece stops, a seam short of the cover
/** The end piece's top rises from the links' to the cover; on the side-on picture it is 2.9 thick at the link and 3.9 at the cover. */
const rise6 = (s, s1) => UP + 0.95 * Math.max(0, Math.min(1, (s - SP + 1) / (s1 - SP + 1))) ** 1.4;

/** The side outlines of the two pieces, in the 12 o'clock half's own [y, z]. */
export function pieceOutlines(S, skin) {
  const { lug, centreLug, tongue } = SHAPE, arc = S.head.arc, put = (s, h, r, n) => [...skin(s, h), r, n];
  const make = (six) => {
    const s1 = endOf(arc - (six ? U6 : -U12)), top = six ? (s) => rise6(s, s1) : () => UP, mid = six ? top : () => UP + RAISED, st = range(SP + tongue.tip[0] + 1.2, s1 - 0.6, 0.55);
    const end = (h) => [put(s1, -DOWN, 0.4), put(s1, h(s1), 0.36, 6)], low = st.map((s) => skin(s, -DOWN));
    const outer = outline([put(SP + lug.under[0], ...lug.under.slice(1)), ...range(SP + lug.under[0] + 0.7, st[0], 0.65).slice(0, -1).map((s) => skin(s, -DOWN)), ...low, ...end(top),
      ...st.slice().reverse().map((s) => skin(s, top(s))), ...range(st[0], SP + lug.top[0] + 0.8, 0.65).slice(1).map((s) => skin(s, top(s))), put(SP + lug.top[0], ...lug.top.slice(1)), put(SP + lug.tip[0], ...lug.tip.slice(1))]);
    const s0 = six ? tongue.tip[0] + SEAM : centreLug.top[0];
    const inner = outline([put(SP + s0, mid(SP + s0), six ? 0.12 : centreLug.top[2]), put(SP + s0 - (six ? 0 : 0.07), -DOWN, 0.25), ...low, ...end(mid), ...st.slice().reverse().map((s) => skin(s, mid(s)))]);
    return { outer, inner, s1 };
  };
  return { six: make(true), twelve: make(false) };
}

/** A pin's hole on a flank at x = W7, on side d, at s: dark, with the pin's end in it, or a slotted head. */
function pinHole(o, skin, x, d, s, r, slotted) {
  const c = skin(s, 0), disc = (rr, up, g, bin, a0 = 0, a1 = 2 * Math.PI) => {
    const t = [], n = 28, p = (k) => { const a = a0 + (a1 - a0) * k / n; return [d * (x + up), c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)]; }, m = a1 - a0 > 6 ? [d * (x + up), ...c] : p(0);
    for (let k = a1 - a0 > 6 ? 0 : 1; k < n; k++) t.push(m, ...(d > 0 ? [p(k), p(k + 1)] : [p(k + 1), p(k)]));
    bin.push(tris(t, g));
  };
  disc(r, 0.022, 1, o.dark);
  if (!slotted) disc(r * 0.5, 0.044, 0.22, o.satin);
  else for (const a of [0.35, 0.35 + Math.PI]) disc(r * 0.82, 0.044, 0.75, o.satin, a + 0.17, a + Math.PI - 0.17);
}

function pieces(o, skin, S, P) {
  const lines = pieceOutlines(S, skin), pin = S.L.pins[B.segments], f = framed(pin, -154 * Math.PI / 180), w = B.widthClasp / 2, row = rowsAt(B.widthClasp), xo = row[2].x0, xc = row[1].x1, sN = SP + S.head.arc;
  const edge = 0.002;                                      // two bars of one piece of metal meet without a line
  // darker at both ends, below the top, where a bar faces its neighbor across a seam
  const shade = (poly, s0, s1) => { const a = skin(s0, 0), b = skin(s1, 0), T0 = skin.along(s0), T1 = skin.along(s1), N0 = [-T0[1], T0[0]], N1 = [-T1[1], T1[0]];
    return poly.map((p) => { const l = (p[0] - a[0]) * T0[0] + (p[1] - a[1]) * T0[1], e = (b[0] - p[0]) * T1[0] + (b[1] - p[1]) * T1[1], h = (p[0] - a[0]) * N0[0] + (p[1] - a[1]) * N0[1], k = (p[0] - b[0]) * N1[0] + (p[1] - b[1]) * N1[1]; return 1 - 0.62 * Math.max(smooth((0.45 - l) / 0.4) * smooth((UP - 0.1 - h) / 0.75) * (h > 0 ? 1 : 0.4), smooth((0.35 - e) / 0.3) * smooth((UP - 0.1 - k) / 0.75)); }); };
  for (const six of [true, false]) {
    const { outer, inner, s1 } = six ? lines.six : lines.twelve, b = bins(), po = inFrame(f, outer), pi = inFrame(f, inner), grain = [...f.own(skin(SP + 3.4, UP)), SP + 3.4];
    const gO = shade(outer, SP + SHAPE.lug.tip[0], s1), gC = shade(inner, SP + 2.2, s1);
    for (const d of [-1, 1]) {
      const a = six ? edge : HAIR;
      bar(b, po, gO, d > 0 ? () => xo : () => -w, d > 0 ? () => w : () => -xo, { a: d > 0 ? a : 'flank', b: d > 0 ? 'flank' : a, grain, round: outer.round });
    }
    if (six) bar(b, pi, gC, () => -xo - edge, () => xo + edge, { a: edge, b: edge, nTop: 4, grain, round: inner.round });
    else for (const [x0, x1, a, c] of [[-xc, -CUT - LINE / 2, HAIR, 0.04], [-CUT + LINE / 2, CUT - LINE / 2, 0.04, 0.04], [CUT + LINE / 2, xc, 0.04, HAIR]]) bar(b, pi, gC, () => x0, () => x1, { a, b: c, nTop: x1 - x0 > 3 ? 3 : 1, grain, round: inner.round });
    f.into(o, b, six);
    const h = bins();
    for (const d of [-1, 1]) {
      pinHole(h, skin, w, d, SP, SHAPE.hole[1], false);
      if (six) pinHole(h, skin, w, d, SP + 3.6, 0.6, true);        // [R] 3.6 on: the slotted screw that holds the plate
    }
    for (const k of Object.keys(h)) for (const g of h[k]) { if (six) g.rotateZ(Math.PI); o[k].push(g); }
    // across the seam to the cover: metal down in the dark
    const u = (s) => (six ? sN - s : s - sN), span = (a, c) => [Math.min(u(a), u(c)), Math.max(u(a), u(c))];
    P.block(o.satin, [-w + 0.03, w - 0.03], span(s1 - 0.4, s1 + SEAM + 0.3), -0.75, 1.4, FLOOR);
  }
  // the short link's hairlines and cut lines are dark inside; on the wrist side it is one plate
  const [a, c] = [SP + SHAPE.centreLug.top[0] + 0.15 - sN, lines.twelve.s1 - 0.25 - sN];
  for (const d of [-1, 1]) {
    const x = (l, r) => (d > 0 ? [l, r] : [-r, -l]);
    P.block(o.dark, x(4.9, 5.2), [a, c], -1.0, 1.1); P.block(o.dark, x(CUT - 0.15, CUT + 0.15), [a, c], -1.0, 1.45);
    for (const [l, r] of [[4.8, 5.3], [CUT - 0.2, CUT + 0.2]]) P.block(o.satin, x(l, r), [a - 0.1, c + 0.05], -DOWN - 0.022, -0.95);
  }
}

// ---- under the cover ------------------------------------------------------------------------------------------------------

/** The folded blades and what they cover: the short link's arms and the carrier of the micro-adjustment and the extension. */
function under(P, o) {
  const IN = -DOWN - BLADES_IN, HIGH = 2.3, HU = -19.7, r = HIGH / 2, hc = IN + r, x1 = 7.15;      // [R] 2.3 high, the hinge 1.2 short of the cover's end; 14.3 over both arms on SJX's open clasp
  const eye = Array.from({ length: 15 }, (_, i) => { const a = -q - Math.PI * i / 14; return [HU + r * Math.cos(a), hc + r * Math.sin(a)]; }), along = (from, to, h) => range(from, to, 1.1).map((u) => [u, h]);
  // an arm: along the wrist side to the hinge at 12, round it, back along the cover's edge and down into the cover at 6
  const arm = outline([[18.6, -1.5, 0.4], [17.3, IN, 0.7], ...along(16.2, HU + 0.8, IN), ...eye, ...along(HU + 0.8, 14.6, IN + HIGH), [15.6, IN + HIGH, 0.5], [16.6, -0.2, 0.36], [18.6, -0.2, 0.36]]);
  for (const sd of [-1, 1]) P.slab(o, arm, sd > 0 ? 5.08 : -x1, sd > 0 ? x1 : -5.08, 0.12);
  // the plate between them, from the end piece's inner side to the hinge
  const T = 1.7;
  P.slab(o, outline([[22.7, -0.7, 0.25], [22.7, -DOWN - 0.15, 0.25], [20.6, IN, 1.2], ...along(19.2, HU + 0.8, IN), ...eye, [HU + 1.6, IN + T, 0.5], ...along(HU + 2.4, 16.4, IN + T), [17.2, IN + T, 0.5], [18.3, -0.7, 0.25]]), -4.95, 4.95, 0.12, 2);
  // the hinge pin's ends, a ring cut round each [M]
  for (const sd of [-1, 1]) for (const [R, up, bin, g] of [[0.62, 0.022, o.dark, 1], [0.52, 0.044, o.satin, 1]]) P.grid(bin, [1, 0].map((k) => circle(R, 28).map(([a, c]) => ({ x: sd * (x1 + up), u: HU + a * k, h: hc + c * k, n: [sd, 0, 0], g }))), 'side', true);
  // the short link inside the cover: its bar and two arms; the carrier between them; the barrel the arms turn on
  P.block(o.satin, [-5.3, 5.3], [U12 + 0.02, U12 + 2.3], -1.0, 1.5, 0.6);
  for (const sd of [-1, 1]) {
    P.block(o.satin, sd > 0 ? [5.28, 8.45] : [-8.45, -5.28], [U12 + 0.02, -6.4], -1.0, 1.55, 0.7);
    P.block(o.dark, sd > 0 ? [5.0, 5.12] : [-5.12, -5.0], [-19, 18.4], -1.3, 0.6);
  }
  P.block(o.satin, [-5.0, 5.0], [-17.6, 17.2], -1.15, 1.2, 0.5);
  // [R] an arrow stamped in the short link's arm on the 9 o'clock side: the way its pin is driven out
  const h = -1.022, arrow = [[[-7.55, -17.0], [-6.95, -17.0], [-6.95, -17.1], [-7.55, -17.1]], [[-7.0, -16.75], [-6.6, -17.05], [-7.0, -17.35]]];
  for (const a of arrow) P.face(o.dark, a, [], ([x, u]) => ({ x, u, h, n: [0, 0, -1] }), 'top');
}

// ---- the whole ------------------------------------------------------------------------------------------------------------

export async function buildClasp({ F = {}, report } = {}) {
  const S = solveBand(), skin = bandSkin(S), lay = layer(S, skin), bad = [], P = pen(lay, bad), o = { satin: [], roll: [], mirror: [], dark: [], blast: [], red: [] };
  cover(P, o, bad); lever(P, o, lay); pieces(o, skin, S, P); under(P, o);

  // --- checks: the seams to the last links; nothing further towards the wrist than the blades
  const last = barOutlines(skin, B.segments - 1), own = pieceOutlines(S, skin), gaps = {};
  for (const [name, a, b] of [['the last link and the end piece, outer bars', last.outer, own.six.outer], ['the last link and the end piece, center', last.centre, own.six.inner], ['the last link and the short link, outer bars', last.outer, own.twelve.outer], ['the last link and the short link, center', last.centre, own.twelve.inner]]) {
    const d = gaps[name] = +polyGap(a, b).toFixed(3);
    if (d < 0.08 || d > 0.2) bad.push(`${d} mm between ${name}, not 0.08 to 0.2`);
  }
  const group = new THREE.Group(), field = F.tiBlast ? F.tiBlast.clone() : new THREE.MeshStandardMaterial(), red = new THREE.MeshPhysicalMaterial({ name: 'red mark', color: 0x9c0a16, metalness: 0, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
  const mats = { satin: F.tiSatinAO, roll: F.tiRoll, mirror: F.tiMirrorAO, dark: F.dark, blast: field, red };
  // [R] the lever's ground is nearly as light as the brushed cover on the closed clasp; the shared blasted finish is for the darker grounds
  field.name = 'ground of the lever'; field.color.set(0xa39f98); field.userData.sparkle = { room: 'soft', strength: 1 };
  let n = 0, deep = Infinity;
  const [cy, cz] = S.head.centre;
  for (const k of Object.keys(o)) {
    const m = new THREE.Mesh(merge(o[k]), mats[k]), p = m.geometry.attributes.position;
    m.name = `clasp, ${k}`; m.castShadow = true; m.receiveShadow = k !== 'mirror';
    n += m.geometry.index.count / 3;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 21) deep = Math.min(deep, Math.hypot(p.getY(i) - cy, p.getZ(i) - cz) - S.head.R);
    group.add(m);
  }
  if (-DOWN - deep > BLADES_IN + 0.05) bad.push(`reaches ${(-DOWN - deep).toFixed(2)} mm inside the last links' inner faces, over ${BLADES_IN}`);
  if (report) {
    report.clasp = { gaps, inside: +(-DOWN - deep).toFixed(2), triangles: n };
    (report.warnings ||= []).push(...bad.map((v) => `clasp: ${v}`));
  }
  return { group, dispose: () => { red.dispose(); field.dispose(); } };
}
