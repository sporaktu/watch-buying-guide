// The Essence's steel bracelet: nine links a half in three rows laid like bricks, the screws in their flanks, and the end
// links between the lugs with their quick-release slides and screws. The loop is band.js's, the surfaces link.js's.
//
// The half towards 12 is built; the half towards 6 is the same geometry turned half a turn about the watch's axis. That
// also puts the screws where they are on the watch: at 9 o'clock on the 12 half, at 3 on the 6 half. Four finishes, one
// mesh each a half: 8 draws. Every bar is a piece of its own and like bars have like grids, so the wrist view can carry
// each link by itself and count them.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, polyArea, polyNormals } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, barsOf, solveBand, widthOf } from './band.js';
import { D, backOutline, caseTopZ, creaseY } from './dims.js';
import { EASE, LIP, Sheets, bar, bend, block, lipOf, outline, slotted, smooth, valley } from './link.js';

export const BRACELET = BAND;

// This file's own figures, mm. NOT IN DIMS: each says how it was read. r1: rectback.png enlarged (73.8 px/mm).
const REACH = lipOf(LIP).along, OPEN = valley(LIP, BAND.gap / 2);
const HOLE = { r: 0.66, h: -0.05, sunk: 0.15 };   // [R] screw holes in the flanks: 1.35 across on Fratello 9, just clear of the bevel
const SCREW_AT_LUG = true;     // [R] the first link has the same hole at screw 0 (look23.png left; maker's back picture)
const END = {
  half: D.lugGap - 0.06,
  wall: D.gapWallR + 0.1, midWall: D.gapWallR + 0.25,   // [R] look29.png: a thin dark line beside the shoulders, 0.25 to 0.3 at the centre piece
  creaseY: creaseY(D.lugGap) - 0.02,   // [R] look24.png, look29.png: the shoulder's crease runs on from the lug's own
  under: 0.06,                 // the shoulders lie this far under the lug faces beside them
  roll: { r: 0.32, crease: 8 * Math.PI / 180 },   // [E] their end's roll
  midY: 20.83, midZ: 4.15, midRise: 0.55,   // [R] the centre piece's crease and the rise of its first face: level side view, 30 px/mm; 1.2 deep on look29.png
  barrel: 1.25,                // [R] r1: the centre piece ends in a round about screw 0 on the wrist side
};
// The plate on the wrist side, [R] r1. It lies in the lugs' underside: z at y = 16.4, and the fall a millimetre further out [E].
const PLATE = { z: -0.75, fall: 0.17, half: 9.85, corner: 0.14, edge: 1.3, lip: 0.95, lipDeep: 0.45, end: 20.76, tongue: [2.0, 21.15] };
const SCREW = { x: 3.02, y: 20.2, r: 0.92, pocket: 1.02, slot: 0.12, turn: -0.65 };
const SLOT = { x: 6.55, y: 19.35, half: 1.62, r: 0.53 };
const SLIDE = { x: 7.25, half: 0.92, r: 0.46, tall: 0.85 };   // its height off the plate: Fratello 12 [E]

const mix = (a, b, t) => a + (b - a) * t, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const T2 = (u, v) => [u / BRUSH_TILE, v / BRUSH_TILE];

/** The end link of the 12 half: two shoulders, the centre piece, and the plate on the wrist side. */
function endLink(S, B, line, failures) {
  const e = EASE, half = BAND.centre / 2, xi = half + BAND.hair, xo = END.half, q = BAND.pitch / 4, g = BAND.gap / 2;
  const { P: P0, N: N0 } = line(-1), O = [P0[0] + N0[1], P0[1] - N0[0]], T0 = [N0[1], -N0[0]];
  const flat = (y, z) => [(y - O[0]) * T0[0] + (z - O[1]) * T0[1], (y - O[0]) * N0[0] + (z - O[1]) * N0[1]];
  const Y = (s, h) => O[0] + T0[0] * s + N0[0] * h, yWall = (x, r = END.wall) => Math.sqrt(r * r - x * x);
  const inward = (x, r = END.wall) => [-x / r, -yWall(x, r) / r, 0];
  const V = (x, s, h, n, uv, grey) => ({ p: B.at(x, s, h), n: B.dir(s, n), uv: T2(...uv), g: grey });
  const W = (x, y, z, n, uv, grey) => ({ p: [x, y, z], n, uv: T2(...uv), g: grey });

  // --- shoulders: two flat faces with a straight crease; the lower one runs down beside the lug's face ---------------------
  const zc = caseTopZ(xo, END.creaseY) - END.under, [sc, up] = flat(END.creaseY, zc), s1 = -q - g, rise = 0.1;
  for (const y of [19.5, 21, 22.3]) { const z = O[1] + T0[1] * ((y - O[0] - N0[0] * up) / T0[0]) + N0[1] * up; if (z > caseTopZ(xo, y) - 0.01) failures.push(`the end link stands ${(z - caseTopZ(xo, y)).toFixed(2)} over the lug at y ${y}`); }
  const sWall = (x) => (yWall(x) - O[0] - N0[0] * up) / T0[0], xBreak = Math.sqrt(END.wall ** 2 - END.creaseY ** 2);
  const runs = outline(s1 - 3, s1, { up, down: 1.0, lip: END.roll, ru: 0.3 }), n1 = unit([0, rise, 1]);
  const upper = (y) => zc + rise * (END.creaseY - y);
  for (const m of [1, -1]) {
    const xs = [...Array.from({ length: 6 }, (_, i) => mix(xi + e, xBreak, i / 5)), ...Array.from({ length: 5 }, (_, i) => mix(xBreak, xo - e, (i + 1) / 5))], X = [m, 0, 0];
    const start = (x) => Math.max(sc, sWall(x) + e / T0[0]), nS = 9, sAt = (x, i) => mix(start(x), s1 - lipOf(END.roll).along, i / (nS - 1));
    S.grid('brush', nS, xs.length, (i, j) => { const s = sAt(xs[j], i); return V(m * xs[j], s, up, [0, 0, 1], [s, xs[j]], 1); });
    const far = xs.filter(x => x >= xBreak - 1e-9);
    S.grid('brush', 4, far.length, (i, j) => { const y = mix(Math.min(END.creaseY, yWall(far[j]) + e), END.creaseY, i / 3); return W(m * far[j], y, upper(y), n1, [y, far[j]], 1); });
    // against the case's round wall: an eased edge, then the wall in shade
    S.grid('brush', xs.length, 4, (i, j) => {
      const x = xs[i], y = yWall(x), top = x > xBreak ? [upper(y), n1] : [O[1] + T0[1] * sWall(x) + N0[1] * up, [0, N0[0], N0[1]]], n = inward(x);
      return j ? W(m * x, y, top[0] - [0, e, 0.35, 1.6][j], [m * n[0], n[1], 0], [y, x], [1, 0.4, 0.12, 0.07][j]) : W(m * x, y + e, top[0] - e * (x > xBreak ? 0 : 1), top[1], [y, x], 1);
    });
    bar(S, B, { lip1: runs.lip1, end1: runs.end1 }, { m, a: xi, b: () => xo, up, sides: false });
    // the side beside the lug, and the edge at the centre piece
    const yo = yWall(xo) + e, crest = [...[0, 0.5, 1].map(t => { const y = mix(yo, END.creaseY, t), [s, h] = flat(y, upper(y)); return { s, h, n: [n1[1] * T0[0] + n1[2] * T0[1], n1[1] * N0[0] + n1[2] * N0[1]] }; }), ...Array.from({ length: nS }, (_, i) => ({ s: sAt(xo, i), h: up, n: [0, 1] })), ...runs.lip1];
    S.grid('brush', crest.length, 5, (i, j) => { const p = crest[i]; if (!j) return V(m * (xo - e), p.s, p.h, [0, ...p.n], [p.s, xo], 1); const s = p.s - e * p.n[0], h = p.h - e * p.n[1], H = [0, h, h - 0.3, h - 0.9, -1.0][j]; return V(m * xo, s, Math.min(h, H), X, [s, H], [1, 0.5, 0.2, 0.1, 0.07][j]); });
    const near = [...Array.from({ length: nS }, (_, i) => ({ s: sAt(xi + e, i), h: up, n: [0, 1] })), ...runs.lip1];
    S.grid('brush', near.length, 3, (i, j) => { const p = near[i]; return V(m * (j ? xi : xi + e), p.s - (j ? e * p.n[0] : 0), p.h - (j ? e * p.n[1] : 0) - (j > 1 ? 0.6 : 0), j ? [-m, 0, 0] : [0, ...p.n], [p.s, xi], [1, 0.3, 0.1][j]); });
  }

  // --- the centre piece: a short face at the case, a crease, then one long face that runs out into the band's line ----------
  const R = END.midWall, [cs, ch] = flat(END.midY, END.midZ), c1 = q - g, rt = REACH, nf = unit([0, END.midRise, 1]), zf = (y) => END.midZ + END.midRise * (END.midY - y);
  const soft = 0.12, k0 = Math.hypot(1, soft) - soft, face = (s) => { const len = c1 - rt - cs, t = Math.max(0, (c1 - rt - s) / len), r = Math.hypot(t, soft); return [BAND.up + (ch - BAND.up) * (r - soft) / k0, -(ch - BAND.up) * t / r / k0 / len]; };
  const low = outline(-1.45, c1, { up: BAND.up, down: BAND.down, lip: LIP, ru: END.barrel - 0.18 });
  const top = Array.from({ length: 19 }, (_, i) => { const s = mix(cs, c1 - rt, i / 18), [h, d] = face(s), l = Math.hypot(1, d); return { s, h, n: [-d / l, 1 / l], u: s, g: 1 }; });
  delete low.lip0; low.top = top;
  bar(S, B, low, { m: 1, a: -half, b: () => half, up: BAND.up, sides: false });
  const cols = Array.from({ length: 11 }, (_, i) => mix(-half + e, half - e, i / 10)), first = B.at(0, top[0].s, top[0].h), nt = B.dir(top[0].s, [0, ...top[0].n]);
  S.grid('brush', 5, cols.length, (i, j) => { const x = cols[j], y = mix(yWall(x, R) + e, END.midY, Math.min(1, i / 3)); return i < 4 ? W(x, y, zf(y), nf, [y, x], 1) : W(x, first[1], first[2], nt, [y, x], 1); });
  S.grid('brush', cols.length, 4, (i, j) => { const x = cols[i], y = yWall(x, R), n = inward(x, R); return j ? W(x, y, zf(y) - [0, e, 0.4, 1.8][j], n, [y, x], [1, 0.4, 0.12, 0.07][j]) : W(x, y + e, zf(y + e), nf, [y, x], 1); });
  // its sides: lit where they stand over the shoulders, dark below
  const n2 = [nf[1] * T0[0] + nf[2] * T0[1], nf[1] * N0[0] + nf[2] * N0[1]];
  const edge = [...[0, 0.5, 1].map(t => { const y = mix(yWall(half - e, R) + e, END.midY, t), [s, h] = flat(y, zf(y)); return { s, h, n: n2 }; }), ...top, ...low.lip1.slice(1)];
  const shade = (h, hs) => h > hs ? mix(0.55, 0.95, Math.min(1, (h - hs) / 0.7)) : mix(0.55, 0.07, smooth((hs - h) / 0.35));
  for (const m of [1, -1]) {
    S.grid('brush', edge.length, 7, (i, j) => {
      const p = edge[i], s = p.s - e * p.n[0], h = p.h - e * p.n[1], hs = p.s < s1 ? up : BAND.up - OPEN(p.s + q);
      if (!j) return V(m * (half - e), p.s, p.h, [0, ...p.n], [p.s, half], 1);
      const H = Math.min(h, [0, h, mix(h, hs, 0.5), hs + 0.02, hs - 0.15, hs - 0.4, p.s < -1.4 ? -1.1 : low.foot1[0].h][j]);      // down to where the round end below begins: a slit there shows the hand
      return V(m * half, s, H, [m, 0, 0], [s, H + 7], shade(H, hs));
    });
    S.face('brush', [...low.foot1, ...low.under.slice(1), ...low.foot0.slice(1)].map(p => [p.s - e * p.n[0], p.h - e * p.n[1]]), [], ([s, h]) => V(m * half, s, h, [m, 0, 0], [s, h], 0.1));
  }

  // --- the plate on the wrist side ------------------------------------------------------------------------------------------
  const nP = unit([0, -PLATE.fall, -1]), zp = (y) => PLATE.z - PLATE.fall * (y - 16.4), at = (u, v, w) => [u, v + w * nP[1], zp(v) + w * nP[2]];
  const dir = ([a, b, c]) => unit([a, b * -nP[2] + c * nP[1], b * nP[1] + c * nP[2]]);
  const seam = (d) => { const p = backOutline(d, 24); return (x) => { let y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (a[0] !== b[0] && (a[0] - x) * (b[0] - x) <= 0) y = Math.max(y, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); } return y; }; };
  const along = seam(PLATE.edge), lip = seam(PLATE.lip), reach = PLATE.half - PLATE.corner, row = Array.from({ length: 41 }, (_, i) => mix(reach, -reach, i / 40));
  const side = [];
  side.push([PLATE.tongue[0], PLATE.tongue[1]]);
  for (let i = 0; i <= 18; i++) { const a = Math.PI * (1 + i / 18); side.push([SCREW.x + SCREW.pocket * Math.cos(a), SCREW.y + SCREW.pocket * Math.sin(a)]); }
  side.push([SCREW.x + SCREW.pocket, PLATE.end], [PLATE.half - 0.12, PLATE.end], [PLATE.half, PLATE.end - 0.12]);
  for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 * i / 5; side.push([reach + PLATE.corner * Math.cos(a), along(reach) + PLATE.corner * (1 - Math.sin(a))]); }
  let contour = [...side, ...row.slice(1, -1).map(x => [x, along(x)]), ...side.map(([x, y]) => [-x, y]).reverse()];
  if (polyArea(contour) < 0) contour = contour.reverse();
  const stadium = (x, y, h, r, n = 14) => [1, -1].flatMap(m => Array.from({ length: n + 1 }, (_, i) => { const a = -m * Math.PI / 2 + Math.PI * i / n; return [x + m * h + r * Math.cos(a), y + r * Math.sin(a)]; }));
  const F = (key, pts, w, holes, up_ = 1, grey = 1) => S.face(key, pts, holes, ([u, v]) => ({ p: at(u, v, w), n: dir([0, 0, up_]), uv: T2(v, u), g: grey }));
  F('satin', insetPoly(contour, e), 0, [1, -1].map(m => stadium(m * SLOT.x, SLOT.y, SLOT.half, SLOT.r + e)));
  /** A wall along a closed line, from an eased edge at w0 down to w1; out: 1 facing outwards, -1 into a hole. */
  const wall = (pts, w0, w1, out, ease, key, g0, g1) => {
    const N = polyNormals(pts), n = pts.length, inner = out > 0 ? insetPoly(pts, ease) : insetPoly(pts, -ease);
    S.grid(key, n + 1, 3, (i, j) => { const k = i % n, p = j ? pts[k] : inner[k], nn = [out * N[k][0], out * N[k][1]]; return { p: at(p[0], p[1], j === 2 ? w1 : j ? w0 - ease : w0), n: dir(j ? [nn[0], nn[1], j === 1 ? 0.3 : 0] : [0, 0, 1]), uv: T2(j === 2 ? w1 : w0, i * 0.1), g: [1, g0, g1][j] }; });
  };
  wall(contour, 0, -1.3, 1, e, 'brush', 0.45, 0.08);      // deep enough that nobody looks in over it beside the lug
  for (const m of [1, -1]) {
    wall(stadium(m * SLOT.x, SLOT.y, SLOT.half, SLOT.r), 0, -0.55, -1, e, 'brush', 0.5, 0.08);
    const knob = stadium(m * SLIDE.x, SLOT.y, SLIDE.half, SLIDE.r);
    F('satin', insetPoly(knob, 0.08), SLIDE.tall, []);
    wall(knob, SLIDE.tall, -0.1, 1, 0.08, 'brush', 1, 0.55); wall(knob, -0.1, -0.6, 1, 0.01, 'brush', 0.4, 0.08);
    slotted(S, (u, v, w) => at(m * SCREW.x + u, SCREW.y + v, w - 0.03), dir, { r: SCREW.r, slot: SCREW.slot, turn: SCREW.turn, deep: 0.3, low: 0.6 });
  }
  // its edge follows the back plate's: a bright slope, then a wall that goes in under the case
  const slope = (x, d = 0.05) => unit([-(along(x + d) - along(x - d)) / (2 * d), 1]).map(c => -c);
  S.grid('satin', row.length, 2, (i, j) => { const x = row[i], [a, b] = slope(x), f = j ? lip(x) : along(x) + e; return { p: at(x, f, j ? -PLATE.lipDeep : 0), n: dir([a * 0.79, b * 0.79, 0.61]), uv: T2(f, x) }; });
  S.grid('brush', row.length, 3, (i, j) => { const x = row[i], [a, b] = slope(x); return { p: at(x, lip(x), -PLATE.lipDeep - [0, 0.15, 1.1][j]), n: dir([a, b, 0]), uv: T2(j, x), g: [0.7, 0.35, 0.08][j] }; });
  // what lies dark behind the slots, the pockets and the lines between end link, lugs and case
  const shut = seam(1.12), wide = D.lugGap + 0.05, ends = shut(PLATE.half - 0.15) + 0.2, lid = [[wide, 21.25], [half - 0.1, 21.25], [half - 0.1, 21.85], [-half + 0.1, 21.85], [-half + 0.1, 21.25], [-wide, 21.25], ...Array.from({ length: 31 }, (_, i) => { const x = mix(-wide, wide, i / 30); return [x, Math.max(shut(x), Math.abs(x) > PLATE.half - 0.15 ? ends : 0)]; })];
  F('gap', lid, -0.5, [], 1); F('gap', lid, -0.7, [], -1);
}

const NAMES = { brush: 'brushed', polish: 'polished', satin: 'satin', gap: 'dark' };

// M and F are left out by tools/watch3d-loopcheck.mjs, which runs this in node to read report.bracelet.
export function buildBracelet({ M = {}, F = {}, report = null } = {}) {
  const { L, line, failures, summary } = solveBand();
  const S = new Sheets(), B = bend(line), N = BAND.segments, half = BAND.centre / 2, xi = half + BAND.hair;
  const shape = { up: BAND.up, down: BAND.down, lip: LIP, ru: BAND.lipUnder, mark: BAND.bevel }, b = (s) => widthOf(s) / 2;
  void L;
  for (let k = 0; k < N; k++) {
    const { outer, centre } = barsOf(k), screw = k >= N - BAND.screws || (SCREW_AT_LUG && k === 0), out = outline(...outer, shape);
    for (const m of [1, -1]) {
      bar(S, B, out, { m, a: xi, b, up: BAND.up, bevel: BAND.bevel, open: OPEN, grain: k * 2.3 + m, hole: screw && m < 0 ? { ...HOLE, s: k * BAND.pitch, turn: 0.4 + k * 1.1 } : null });
      // dark in the hairline between the rows
      const x = [m * (half - 0.08), m * (xi + 0.08)].sort((p, q) => p - q);
      block(S, B, ...x, outer[0] + 0.12, outer[1] - 0.12, -0.42, 0.1);
    }
    bar(S, B, outline(...centre, shape), { m: 1, a: -half, b: () => half, up: BAND.up, open: OPEN, grain: k * 3.1 + 5 });
  }
  // dark in every gap along the rows: inside the steel of both neighbours; at the clasp only a little way into it
  const q = BAND.pitch / 4;
  for (let k = 0; k <= N; k++) {
    const past = k === N ? 0.24 : 0.42, so = k * BAND.pitch - q, sc = k * BAND.pitch + q, x = b(so) - 0.2;
    block(S, B, half - 0.08, x, so - 0.42, so + past, -0.42, 0.1);
    block(S, B, -x, -half + 0.08, so - 0.42, so + past, -0.42, 0.1);
    block(S, B, -half - 0.12, half + 0.12, sc - 0.42, sc + past, -0.42, 0.1);
  }
  endLink(S, B, line, failures);

  if (report) report.bracelet = summary;
  reportLoop(report, 'bracelet', failures);
  const steel = { brush: M.brushedAO, polish: M.polishedAO, satin: M.satin, gap: F.gap }, group = new THREE.Group(), twelve = new THREE.Group(), six = new THREE.Group();
  group.name = 'bracelet'; twelve.name = 'links 12'; six.name = 'links 6'; six.rotation.z = Math.PI;
  for (const [key, g] of Object.entries(S.geometries())) {
    const mesh = new THREE.Mesh(g, steel[key]);
    mesh.name = `links, ${NAMES[key]}`; mesh.castShadow = key !== 'gap'; mesh.receiveShadow = true;
    twelve.add(mesh); six.add(mesh.clone());
  }
  group.add(twelve, six);
  return { group };
}
