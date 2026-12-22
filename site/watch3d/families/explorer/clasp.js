// The folding Oysterlock safety clasp of the Explorer, 36 and 40, closed as worn: one part across the seam at the bottom of the loop,
// from the last screw of the 6 o'clock half (y = -BAND.head) to the last pin of the 12 o'clock half (y = +BAND.head). It holds both.
// It is the clasp of the Explorer II (site/watch3d/watches/explorer-ii-226570/clasp.js) made a function of the size, with its
// proportions read again off two photographs of these watches:
//   A  a 224270 on a wrist, square on the clasp (224270-ablogtowatch-25)    B  a 124270 lying on its dial (Worn & Wound)
// The clasp's words (GENEVA, SWISS MADE, STEELINOX) are on faces that close onto each other, so a closed clasp shows none of them.
//
// What is where, from the outside in:
//   the cover    the 12 o'clock two thirds: a hollow lid with tall walls, a raised centre section, and a thumb hollow at the joint
//   the catch    the 6 o'clock third: a lid of the same section as far as the coronet, then two thin rails, one each side of
//   the block    which belongs to the cover and fills the catch's window, as wide as the links; its middle stands out over the last one
//   the coronet  in polished relief on the catch, points toward 6, its base standing out over the thumb hollow
//   the knuckles that hold the last link's screw beside the catch, and the pin inside the cover's end
//   the blades   the long one lies against the wrist, from the catch's end to a fold 10 mm past the last pin, along the links; it is
//                plain, with a slot at the fold. The second lies inside it, back to the joint
//
// Two metals: no photograph of a 124273 at hand shows its clasp, so it is dressed as the Datejust's Rolesor clasp is
// (site/watch3d/families/datejust/clasp.js): raised section of cover, catch and block and the coronet in polished gold, the rest steel.
//
// Everything is drawn flat, in the clasp's own frame: x across, s along the bracelet toward 12, h outward from the line between
// the two screws. bend() then lays it on one arc, on which s = +-SP, h = 0 are the two screws. The clasp's outside faces -Z, so
// the whole is turned half a turn about Y and leaned with the loop about X: turns, not mirrors. The clasp's +x is 9 o'clock.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, arc, bevelPlate, insetPoly, roundPoly } from '../../kit/geo.js';
import { densify, piece, roundCorners, sideBright, sideHair } from '../../kit/link.js';
import { domed, plate } from '../../kit/finishes.js';
import band from '../datejust/band.js';
import { coronetShapes } from '../../watches/explorer-ii-226570/coronet.js';
import { surface } from '../../watches/explorer-ii-226570/crown.js';
import { grey, makeRoom } from '../../watches/explorer-ii-226570/finish.js';

/** The part file for one size of the Explorer (size.js). All its lengths hang on BAND.head, its widths on the links' width at the clasp. */
export default (size) => {
  /** NOT IN DIMS: the clasp's own sizes, mm. [R] read off A and B, scaled by the links beside the clasp, [E] estimate. */
  const { BAND, rowsAt, solveBand } = size.part(band);
  const R = BAND.thicknessUp, PIN = BAND.head, LINK = BAND.widthClasp / 2, ROW = BAND.rowCentre / 2;
  const C = size.own('clasp', 'CLASP', {
    radius: 62,          // of the arc it is bent on: the last link of the 12 o'clock half runs on in it. [R] the real one's is about 53
    half: LINK + 1.1,    // [R] 1.16 times the links on B, 1.14 on A: 16.7 across on the 36, 18.5 on the 40
    wall: 1.05,          // [R] the rails beside the block, which is as wide as the links
    low: -2.2,           // [R] wrist-side edge of the walls (Explorer II): they are 5.1 tall
    under: 2.0,          // [E] underside of the lids: about 1.0 thick
    strip: 2.95,         // [R] outer face beside the raised section, 1.2 to 1.5 above the links (Explorer II)
    raise: 0.25,         // [R] the raised centre section...
    bandHalf: ROW + 0.08,   // [R] ...as wide as the bracelet's centre row: half the clasp's width on A and on B
    step: 0.17,          // [E] width of its rounded, polished edge and the wall under it
    fall: 0.24,          // [E] the strips slope away from it by this much, to the sides
    roll: 0.33,          // [R] radius of the polished edge along the sides...
    rollEnd: 0.29,       // [E] ...at the two far ends...
    rollJoint: 0.14,     // [E] ...and at the joint, which reads as one dark line
    corner: 0.3,         // [E] plan corners, inside the roll
    bulge: 0.05,         // [E] the walls stand out this much in their middle...
    lean: [0.2, 0.1],    // ...and are shaded as if by this much more, up and down and along: truly flat, a wall is one flat tone
    // Along: the rails end 1.0 short of the screw and the catch is 10.7 long [R] A 11.0 to 11.4, a ruler 10.6. The cover runs from the
    // joint to 1.5 past the pin, where the last link's bars come out of it; [R] 24 to 24.9 long, less where BAND.head leaves less room.
    catch: [1 - PIN, 11.7 - PIN],
    cover: [11.98 - PIN, PIN + 1.5],
    window: 5.8 - PIN,   // [R] A: the catch's window starts 5.9 from the joint
    windowGap: 0.13,
    blockOut: 1.05,      // [R] A: the block's middle stands out this far past the rails...
    blockRaise: 0.12,    // [E] ...and this much above the catch's raised section...
    blockRoll: 0.36,     // [R] ...with a soft edge at the window, a bright or dark bar 0.5 wide on both pictures
    scoop: { half: 0.92 * (ROW + 0.08), long: 0.56 * (ROW + 0.08), deep: 0.9 },   // [R] A: it takes nearly the whole raised section at the joint and is 2.6 long; [E] depth
    coronet: { h: 5.3, w: 5.15, up: 0.42, relief: 0.6, ball: 0.47, prong: 0.52, slit: [0.3, 0.6, 0.05], foot: [1.02, 0.66], eye: [0.62, 0.27, 0.5] },   // [R] A and B; up: how far its foot runs out over the hollow
    // heights [E]; widths follow the walls; lengths [R] Explorer II: end and fold past the pin, hinge before the screw
    blade: { wrist: -3.2, sheet: -2.62, rail: -1.95, railWide: -1.55, edge: 0.3, half: [LINK - 1.05, LINK - 0.25], inner: [LINK - 3.05, LINK - 2.25], end: PIN + 7.8, fold: PIN + 9.7, hinge: 2.6 - PIN },
  });
  const Q = Math.PI / 2, XI = C.half - C.wall;
  const SP = C.radius * Math.asin(PIN / C.radius), LIFT = C.radius * (1 - Math.cos(SP / C.radius));
  const clamp01 = (t) => Math.min(1, Math.max(0, t));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const unit = (n) => { const l = Math.hypot(...n) || 1; return n.map(v => v / l); };

  /** Lay a flat geometry (x, s, h) on the clasp's arc, normals and all. */
  function bend(g) {
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const a = p.getY(i) / C.radius, r = C.radius + p.getZ(i), c = Math.cos(a), s = Math.sin(a), ns = n.getY(i), nh = n.getZ(i);
      p.setY(i, r * s); p.setZ(i, r * c - C.radius + LIFT);
      n.setY(i, ns * c + nh * s); n.setZ(i, nh * c - ns * s);
    }
    return g;
  }

  /** Join geometries of mixed kinds, all unindexed, with position, normal, uv and a grey vertex colour. */
  function join(geos) {
    return mergeGeometries(geos.flat(Infinity).map((g0) => {
      const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count;
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      return g;
    }), false);
  }

  /** A point of a surface whose grain runs along the bracelet, or across it on a face that looks along it. */
  const point = (x, s, h, n, c = 1) => ({ p: [x, s, h], n, c, uv: (Math.abs(n[1]) > 0.7 ? [x, h] : [s, x + h]).map(v => v / BRUSH_TILE) });
  /** A flat or gently varying face between two corners: at(u, v) -> [x, s, h], u and v from 0 to 1. */
  const face = (nu, nv, at, n, c = 1) => surface(range(nu, u => range(nv, v => point(...at(u, v), n, typeof c === 'function' ? c(u, v) : c))));
  /** Rows needed along s so that the arc never shows its chords. */
  const rowsFor = (s0, s1) => Math.max(1, Math.ceil(Math.abs(s1 - s0) / 1.2));

  // ---------------------------------------------------------------------------------------------------------------------
  // The outside
  // ---------------------------------------------------------------------------------------------------------------------

  /** Height of the outer face at x: the raised section, its rounded edge, the wall under that, and the strips sloping away. */
  const EDGE_R = 0.1, FOOT = C.bandHalf + C.step;
  const stripAt = (x) => C.strip - C.fall * clamp01((Math.abs(x) - FOOT) / (C.half - FOOT));
  function topAt(x) {
    const u = Math.abs(x) - C.bandHalf, top = C.strip + C.raise;
    if (u <= 0) return top;
    if (u < EDGE_R) return top - EDGE_R + Math.sqrt(EDGE_R ** 2 - u * u);
    return u < C.step ? C.strip + (C.raise - EDGE_R) * (1 - (u - EDGE_R) / (C.step - EDGE_R)) : stripAt(x);
  }
  /** Its normal, on a flat (with a hair of a crown, or the polished one is a single flat tone) or a strip; the edge between them is a surface of its own (bandEdge). */
  const topNormal = (x) => (Math.abs(x) <= C.bandHalf ? unit([0.02 * x / C.bandHalf, 0, 1]) : unit([Math.sign(x) * C.fall / (C.half - FOOT), 0, 1]));
  /** The polished rounded edge of the raised section, from lo to hi on side sg, and the shaded wall under it. */
  function bandEdge(sg, lo, hi, rows) {
    const run = [...range(6, t => { const a = 0.95 * Q * t; return [C.bandHalf + EDGE_R * Math.sin(a), C.strip + C.raise - EDGE_R + EDGE_R * Math.cos(a), Math.sin(a), Math.cos(a), 1 - 0.35 * t]; }), [FOOT - 0.02, C.strip + 0.03, 0.95, 0.3, 0.3], [FOOT, C.strip, 0.3, 0.95, 0.4]];
    return surface(run.map(([x, h, nx, nh, c]) => range(rows, t => point(sg * x, lo + (hi - lo) * t, h, unit([sg * nx, 0, nh]), c))));
  }

  // The thumb hollow: a shallow bowl whose rim is a circle in the raised section, cut off by the joint.
  const S = C.scoop, BOWL = (() => {
    const r = (S.half ** 2 + S.long ** 2) / (2 * S.long), at = C.cover[0] + S.long - r, ball = (r * r + S.deep ** 2) / (2 * S.deep), line = C.cover[0] + C.rollJoint;
    return { r, at, ball, line, half: Math.sqrt(r * r - (line - at) ** 2) };
  })();
  const bowlRim = (x, more = 0) => BOWL.at + Math.sqrt(Math.max(0, (BOWL.r + more) ** 2 - x * x));
  const bowlDepth = (x, s) => Math.max(0, Math.sqrt(BOWL.ball ** 2 - x * x - (s - BOWL.at) ** 2) - (BOWL.ball - S.deep));

  const X = C.half - C.roll, XC = X - C.corner;   // where the flat of a lid turns into its rolled edge, and its corners begin
  /** Columns across a lid: { x, d: how far a plan corner draws the end in, n: the end's outward direction there (toward +s) }. */
  const COLS = (() => {
    const xs = new Set([-XC, -XI, XI, XC, 0]);
    for (const sg of [-1, 1]) {
      range(4, t => xs.add(sg * (C.bandHalf + EDGE_R * Math.sin(Q * t))));
      range(3, t => xs.add(sg * (FOOT + 0.35 + (XI - FOOT - 0.35) * t))); xs.add(sg * FOOT);
      range(14, t => xs.add(sg * BOWL.half * Math.sin(Q * t)));
      xs.add(sg * (BOWL.half + 0.2));
    }
    const mid = [...xs].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 1e-6).map(x => ({ x, d: 0, n: [0, 1] }));
    const turn = range(6, t => t * Q).slice(1).map(a => ({ x: XC + C.corner * Math.sin(a), d: C.corner * (1 - Math.cos(a)), n: [Math.sin(a), Math.cos(a)] }));
    return [...turn.map(q => ({ x: -q.x, d: q.d, n: [-q.n[0], q.n[1]] })).reverse(), ...mid, ...turn];
  })();

  /**
   * The rolled edge of a lid and the wall under it, along `path`, points { x, s, n: outward [nx, ns], top } on the line where the
   * flat turns into the roll. low: the wall's lower edge. grey(q, k): shade, k from 0 at the lower edge to 1 on the flat.
   */
  function wallAlong(path, low, grey = () => 1, inner = C.wall, tall = 6) {
    return surface(path.map((q) => {
      const r = q.r + (C.roll - q.r) * q.n[0] ** 2, out = [], e = 0.12, top = q.top;
      const put = (d, h, nd, nh, k) => out.push(point(q.x + q.n[0] * d, q.s + q.n[1] * d, h, unit([q.n[0] * nd, q.n[1] * nd, nh]), grey(q, k)));
      put(r - inner, low, 0, -1, 0); put(r - e - 0.02, low, 0, -1, 0);
      range(3, t => put(r - e + e * Math.sin(Q * t), low + e - e * Math.cos(Q * t), Math.sin(Q * t), -Math.cos(Q * t), 0.02 * t));
      const h0 = low + e, h1 = top - r, b = C.bulge * Math.abs(q.n[0]) ** 3;
      range(tall, t => { const u = 2 * t - 1; out.push(point(q.x + q.n[0] * (r + b * (1 - u * u)), q.s + q.n[1] * r, h0 + (h1 - h0) * t, unit([q.n[0], q.n[1] + C.lean[1] * (q.along || 0), C.lean[0] * u * (1 + 1.2 * Math.abs(q.n[1]))]), grey(q, 0.05 + 0.75 * t))); });
      range(6, t => put(r * Math.cos(Q * t), h1 + r * Math.sin(Q * t), Math.cos(Q * t), Math.sin(Q * t), 0.8 + 0.2 * t));
      return out;
    }));
  }

  /** The line round one side of a lid, from x = XI at its lower end to x = XI at its upper end. sg: which side; r0, r1: the ends' roll. */
  function sidePath(sg, s0, s1, r0, r1) {
    const near = COLS.filter(q => q.x >= XI - 1e-9);
    const end = (dir, at, r) => near.map(q => ({ x: sg * q.x, s: at - dir * (r + q.d), n: [sg * q.n[0], dir * q.n[1]], top: topAt(q.x), r }));
    const a = end(-1, s0, r0), b = end(1, s1, r1).reverse(), lo = a[a.length - 1].s, hi = b[0].s, m = rowsFor(lo, hi);
    return [...a, ...range(m, t => ({ x: sg * X, s: lo + (hi - lo) * t, n: [sg, 0], top: topAt(X), r: r0, along: 2 * t - 1 })).slice(1, -1), ...b];
  }
  /** The line across an end of a lid between its walls. dir: which way it faces. */
  const endPath = (dir, at, r, top = topAt, keep = () => true) => COLS.filter(q => Math.abs(q.x) <= XI + 1e-9 && keep(q.x)).map(q => ({ x: q.x, s: at - dir * r, n: [0, dir], top: top(q.x), r }));

  /** The brushed face of a lid over the columns `keep` picks, from lo(q) to hi(q): [the raised section, a strip, the other], each a list. */
  function lidTop(keep, lo, hi, rows, grey = () => 1) {
    const part = (test) => { const l = COLS.filter(q => keep(q) && test(q.x)); return l.length > 1 ? [surface(l.map((q) => {
      const a = lo(q), b = hi(q), n = topNormal(q.x);
      return range(rows, (t) => { const s = a + (b - a) * t; return point(q.x, s, topAt(q.x), n, grey(q.x, s)); });
    }))] : []; };
    return [part(x => Math.abs(x) <= C.bandHalf + 1e-9), part(x => x >= FOOT - 1e-9), part(x => x <= 1e-9 - FOOT)];
  }

  /** The hollow of a lid: its walls' inner faces and its underside, from s0 to s1; the walls reach up to `up` for the catch's rails. */
  function hollow(s0, s1, up = C.under) {
    const m = rowsFor(s0, s1), dim = (h) => 0.62 + 0.38 * smooth(C.under, C.low, h);
    const walls = [-1, 1].map(sg => face(m, 3, (u, v) => [sg * XI, s0 + (s1 - s0) * u, C.low + (up - C.low) * v], [-sg, 0, 0], (u, v) => dim(C.low + (up - C.low) * v)));
    return walls;
  }
  const lidUnder = (s0, s1) => face(rowsFor(s0, s1), 6, (u, v) => [XI * (2 * v - 1), s0 + (s1 - s0) * u, C.under], [0, 0, -1], 0.7);

  /** A box with its upper edges and corners rounded by r: { top, sides, floor }. */
  function box([x0, x1], [s0, s1], [h0, h1], r, { floor = false, grey = 1, rim = false } = {}) {
    const m = rowsFor(s0, s1), a = [x0 + r, x1 - r], b = [s0 + r, s1 - r], path = [];
    const corner = (x, s, t0) => range(4, t => path.push([x, s, Math.cos(t0 + Q * t), Math.sin(t0 + Q * t)]));
    const run = (x, from, to, nx) => range(m, t => path.push([x, from + (to - from) * t, nx, 0]));
    corner(a[0], b[0], 2 * Q); corner(a[1], b[0], 3 * Q); run(a[1], b[0], b[1], 1); corner(a[1], b[1], 0); corner(a[0], b[1], Q); run(a[0], b[1], b[0], -1);
    const sides = surface(path.map(([x, s, nx, ns]) => {
      const put = (d, h, nd, nh) => point(x + nx * d, s + ns * d, h, [nx * nd, ns * nd, nh], grey);
      const low = rim ? range(4, t => put(r * Math.sin(Q * t), h0 + r - r * Math.cos(Q * t), Math.sin(Q * t), -Math.cos(Q * t))) : [put(r, h0, 1, 0)];
      return [...low, ...range(4, t => put(r * Math.cos(Q * t), h1 - r + r * Math.sin(Q * t), Math.cos(Q * t), Math.sin(Q * t)))];
    }));
    const cap = (h, nh) => face(m, 1, (u, v) => [a[0] + (a[1] - a[0]) * v, b[0] + (b[1] - b[0]) * u, h], [0, 0, nh], grey);
    return { top: cap(h1, 1), sides, floor: floor || rim ? cap(h0, -1) : null };
  }

  const END_LOW = -1.3;   // [E] how far the cover's end wall comes down behind the last link's outer bars
  /** The cover, the catch and the block: lists of flat geometries by finish. centre: the raised section; gleam: its fine bright edges. */
  function buildShells() {
    const [a0, a1] = C.cover, [b0, b1] = C.catch, r = C.rollEnd, j = C.rollJoint, inBowl = (x) => Math.abs(x) < BOWL.half + 1e-9;
    const brushed = [], centre = [], edges = [], gleam = [], inside = [], dark = [];
    const lid = (...a) => { const [mid, ...strips] = lidTop(...a); centre.push(...mid); brushed.push(...strips.flat()); };
    // a soft shadow on the strips along the foot of the raised section, which draws its step from either side
    const foot = (x) => 1 - 0.38 * (1 - smooth(0, 0.35, Math.abs(x) - FOOT)) * (Math.abs(x) > FOOT - 1e-9 ? 1 : 0);
    // the cover's face stops at the rim of the thumb hollow, whose floor is a surface of its own, so the rim is a clean edge
    lid(() => true, q => (inBowl(q.x) ? Math.max(bowlRim(q.x, 0.06), a0 + j) : a0 + j + q.d), q => a1 - r - q.d, 24, foot);
    // from dark at the joint, under the coronet's foot, to light at the rim, with a fine polished line round the rim
    const shade = (x, s) => 0.14 + 0.88 * smooth(-0.1, 1.15, (Math.hypot(x, s - BOWL.at) - (BOWL.line - BOWL.at) * 0.96) / (BOWL.r - (BOWL.line - BOWL.at)));
    const bowl = COLS.filter(q => inBowl(q.x)), beside = COLS.filter(q => !inBowl(q.x) && Math.abs(q.x) < BOWL.half + 0.21);
    gleam.push(surface([...bowl, ...beside].sort((p, q) => p.x - q.x).map((q) => {
      const on = inBowl(q.x), s0 = on ? Math.max(BOWL.line, bowlRim(q.x, -0.05)) : a0 + j, s1 = on ? Math.max(BOWL.line, bowlRim(q.x, 0.06)) : a0 + j;
      return range(3, (t) => { const s = s0 + (s1 - s0) * t, k = 0.45 * (1 - t) + 0.05; return point(q.x, s, topAt(q.x) - bowlDepth(q.x, s0) * (1 - t) ** 1.5, unit([-k * q.x / BOWL.r, -k * (s - BOWL.at) / BOWL.r, 1])); });
    })));
    centre.push(surface(COLS.filter(q => inBowl(q.x)).map((q) => {
      const s1 = Math.max(bowlRim(q.x, -0.05), BOWL.line);
      return range(10, (t) => {
        const s = BOWL.line + (s1 - BOWL.line) * t, k = Math.sqrt(BOWL.ball ** 2 - q.x ** 2 - (s - BOWL.at) ** 2);
        return { ...point(q.x, s, topAt(q.x) - bowlDepth(q.x, s), unit([-q.x, -(s - BOWL.at), k]), shade(q.x, s)), uv: [s / BRUSH_TILE, q.x / BRUSH_TILE] };
      });
    })));
    // the catch: a lid as far as the window, then the two rails
    lid(q => Math.abs(q.x) <= XI + 1e-9, () => C.window, () => b1 - j, 6, foot);
    for (const sg of [-1, 1]) gleam.push(bandEdge(sg, a0 + j, a1 - r, 22), bandEdge(sg, C.window, b1 - j, 6));
    for (const sg of [-1, 1]) lid(q => sg * q.x >= XI - 1e-9, q => b0 + r + q.d, q => b1 - j - q.d, 10);

    // the two faces at the joint look at each other: only their rolled edges take light
    const joint = (q, k) => 0.12 + 0.88 * smooth(0.72, 0.95, k), full = (q, k) => (Math.abs(q.n[1]) > 0.7 && q.joint ? joint(q, k) : 1);
    for (const sg of [-1, 1]) {
      edges.push(wallAlong(sidePath(sg, a0, a1, j, r).map(q => ({ ...q, joint: q.s < 0 })), C.low, full));
      edges.push(wallAlong(sidePath(sg, b0, b1, r, j).map(q => ({ ...q, joint: q.s > b0 + 3 })), C.low, full));
    }
    edges.push(wallAlong(endPath(-1, a0, j, x => topAt(x) - bowlDepth(x, a0 + j)), C.under, joint, 0.4, 1), wallAlong(endPath(1, b1, j), C.under, joint, 0.4, 1));
    // the cover's cut end: open over the link's centre bar, whose round runs in under it, and closed behind its two outer bars
    const open = rowsAt(BAND.widthClasp)[1].x1 + 0.09, col = COLS.map(q => q.x).filter(x => x > open)[0], cut12 = (k) => 0.3 + 0.7 * smooth(0.45, 0.85, k);
    edges.push(wallAlong(endPath(1, a1, r, topAt, x => Math.abs(x) <= col + 1e-9), C.under, () => 0.95, 0.5, 2));
    for (const sg of [-1, 1]) {
      edges.push(wallAlong(endPath(1, a1, r, topAt, x => sg * x >= col - 1e-9), END_LOW, (q, k) => cut12(k), 0.5, 5));
      dark.push(face(1, 1, (u, v) => [sg * col, a1 - 0.5 + 0.5 * u, END_LOW + (C.under - END_LOW) * v], [-sg, 0, 0]));
    }

    inside.push(...hollow(a0 + 0.1, a1 - 0.1), lidUnder(a0 + 0.1, a1 - 0.1), ...hollow(C.window, b1 - 0.1), lidUnder(C.window, b1 - 0.1), ...hollow(b0 + 0.1, C.window));
    // the window's own walls, seen only as the dark line round the block
    const cut = (x) => topAt(x) - C.under;
    for (const sg of [-1, 1]) dark.push(face(6, 1, (u, v) => [sg * XI, b0 + 0.1 + (C.window - b0 - 0.1) * u, C.under + cut(XI) * v], [-sg, 0, 0]));
    const across = COLS.filter(q => Math.abs(q.x) <= XI + 1e-9);
    dark.push(surface(across.map(q => [0, 1].map(v => point(q.x, C.window, C.under + cut(q.x) * v, [0, -1, 0])))));
    const T0 = 1.75 - PIN;   // clear of the last link's round
    // the cover's tongue under the catch carries the block: dark from above, through the joint; steel from the wrist side
    dark.push(face(8, 1, (u, v) => [(2 * v - 1) * (XI - 0.03), T0 + (b1 + 1.5 - T0) * u, 1.62], [0, 0, 1]));
    inside.push(face(8, 1, (u, v) => [(2 * v - 1) * (XI - 0.03), T0 + (b1 + 1.5 - T0) * u, 1.0], [0, 0, -1], 0.66));

    const s1 = C.window - C.windowGap, w = XI - C.windowGap, side = C.bandHalf + 0.05, mid = C.strip + C.raise + C.blockRaise;
    const slope = (b) => { for (const g of [b.top, b.sides]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 2.4) p.setZ(i, p.getZ(i) + stripAt(Math.abs(p.getX(i))) - C.strip); } return b; };
    for (const x of [[-w, -side], [side, w]]) { const b = slope(box(x, [b0 - 0.05, s1], [1.6, C.strip], 0.14)); brushed.push(b.top); edges.push(b.sides); }
    { const b = box([-C.bandHalf, C.bandHalf], [b0 - C.blockOut, s1], [1.62, mid], C.blockRoll, { floor: true }); centre.push(b.top); gleam.push(b.sides); inside.push(b.floor); }
    return { brushed, centre, edges, gleam, inside, dark };
  }

  /**
   * The coronet: a flat polished fan of five prongs with standing walls, five round balls, and an oval eye sunk in its foot. The
   * balls stand where coronet.js has them; the prongs are stout bars of one width and the foot is rounder than on the
   * dial, as photographed. The foot runs out over the thumb hollow as the lip that lifts the catch: thicker, with an underside.
   */
  function buildCoronet() {
    const K = C.coronet, n = 20, cs = C.cover[0] + K.up - K.h / 2, drawn = coronetShapes(K.h, 0, cs, { w: K.w, nBall: n }).body, y0 = cs - K.h / 2;
    // coronetShapes gives 25 points of base, then a ball (n + 1) and a valley (6) in turn, from the right (crown.js)
    const balls = [0, 1, 2, 3, 4].map((k) => {
      const i = 25 + k * (n + 7), a = drawn[i], b = drawn[i + n / 2], c = drawn[i + n];
      const m = [(a[0] + c[0]) / 2 - b[0], (a[1] + c[1]) / 2 - b[1]], t = ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / (2 * (m[0] ** 2 + m[1] ** 2));
      return [b[0] + m[0] * t, b[1] + m[1] * t];
    });
    // the slits start as a hairline this share of the way from the eye to the balls, and open evenly: the prongs keep their width
    const [fw, fd] = K.foot, [from, apart, hair] = K.slit, slitY = y0 + K.eye[2] + from * (balls[2][1] - y0 - K.eye[2]), slits = [1.5, 0.5, -0.5, -1.5].map(k => [k * apart, slitY - 0.03 * (Math.abs(k) - 0.5)]);
    const body = range(16, t => [-fw * Math.cos(Math.PI * t), y0 + fd * (1 - Math.sin(Math.PI * t)), 0]);
    balls.forEach(([bx, by], k) => {
      const r = K.ball - 0.06;
      const dir = Math.atan2(by - slitY, bx - (2 - k) * apart), half = Math.asin(K.prong / 2 / r);
      for (const p of arc(bx, by, r, dir - Math.PI + half, dir + Math.PI - half, 14)) body.push([...p, 0]);
      if (k < 4) body.push([slits[k][0] + hair / 2, slits[k][1], 0], [slits[k][0] - hair / 2, slits[k][1], 0]);
    });
    const half = (l) => l.map(([x, y]) => [-x, 2 * cs - y]);   // turned half round: points toward 6
    const outline = half(roundPoly(body, 0, 6)), [ew, eh, ey] = K.eye, eye = half(arc(0, y0 + ey, 1, 0, Math.PI * 2, 32, true).map(([x, y]) => [x * ew, y0 + ey + (y - y0 - ey) * eh]));
    const base = topAt(0), top = base + K.relief, s = plate(outline, { holes: [eye], z0: base - 0.04, z1: top, bevel: 0.05, holeBevel: 0.05, steps: 3 });
    return [
      domed(s.top, [0, cs], K.h / 2, 0.1), s.edge,
      bevelPlate(outline.filter(p => p[1] > C.catch[1] - 0.25), base - 0.32, base + 0.02, 0, { under: true }), bevelPlate(insetPoly(eye, -0.02), base, top - 0.26, 0),
      ...half(balls).map(([x, y]) => new THREE.SphereGeometry(K.ball, 26, 18).rotateX(Q).translate(x, y, base + 0.3)),
    ];
  }

  /**
   * A STATED TRICK, as on the crown: the coronet mirrors a small room of its own. Pale straight out (-z) and as far
   * as 55 degrees off that, so its flat top stays the lightest thing on the catch as the watch turns; then a dark ring; and round the sides bright toward 12 and 9 and dark toward 6 and 3, which draws its edges.
   */
  function coronetLight(x, y, z) {
    const off = Math.acos(clamp01(-z)) * 180 / Math.PI, side = 0.3 + 0.75 * smooth(-0.35, 0.5, 0.75 * y - 0.55 * x);
    const v = 0.92 - 0.12 * smooth(20, 55, off) - 0.55 * smooth(58, 66, off);
    return v + (side - v) * smooth(76, 88, off);
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // Knuckles, screws and the wrist side
  // ---------------------------------------------------------------------------------------------------------------------

  /** A barrel across the clasp at (s, h), from -half to half, its rims eased. */
  function barrel(s, h, r, half, x = 0) {
    const e = Math.min(0.12, r / 3), v = (a, b) => new THREE.Vector2(a, b);
    const run = [[v(0, -half), v(r - e, -half)], range(4, t => v(r - e + e * Math.sin(Q * t), -half + e - e * Math.cos(Q * t))), [v(r, e - half), v(r, half - e)], range(4, t => v(r - e + e * Math.cos(Q * t), half - e + e * Math.sin(Q * t))), [v(r - e, half), v(0, half)]];
    return run.map(q => new THREE.LatheGeometry(q, 20).rotateZ(-Q).translate(x, s, h));
  }

  /** A screw's end facing +z at the origin: a slotted head, or the plain end of the shank. Sizes as the bracelet's screws. */
  function screwEnd(slotted) {
    const r = slotted ? 1.02 : 0.68, ring = bevelPlate(arc(0, 0, r + 0.045, 0, Math.PI * 2, 40, true), -0.2, 0.012);
    if (!slotted) return { steel: [bevelPlate(arc(0, 0, r, 0, Math.PI * 2, 40, true), -0.2, 0.05, 0.05)], dark: [ring] };
    const a0 = Math.asin(0.19 / r), h = arc(0, 0, r, a0, Math.PI - a0, 20);
    return { steel: [h, h.map(([x, y]) => [-x, -y])].map(p => bevelPlate(p, -0.2, 0.05, 0.05).rotateZ(0.7)), dark: [ring] };
  }

  /** A side profile, a bar from s0 to s1 between two heights, with a full round at the ends named: closed, anticlockwise. */
  function barProfile(s0, s1, h0, h1, roundAt) {
    const r = (h1 - h0) / 2, c = (h0 + h1) / 2, p = [];
    const cap = (s, t0) => range(22, t => p.push([s + r * Math.cos(t0 + Math.PI * t), c + r * Math.sin(t0 + Math.PI * t), 0]));
    if (roundAt < 0) cap(s0 + r, Q); else p.push([s0, h1, 0.15], [s0, h0, 0.15]);
    if (roundAt > 0) cap(s1 - r, -Q); else p.push([s1, h0, 0.15], [s1, h1, 0.15]);
    return densify(roundCorners(p), 0.6);
  }

  /** The long blade: one sheet with a rail along each side, swept along s, and the rounded ends of its rails. */
  function buildLongBlade() {
    const B = C.blade, wide = (s) => 1 - smooth(6.5 - PIN, 10.3 - PIN, s), mix = ([a, b], s) => a + (b - a) * wide(s), rail = (s) => B.rail + (B.railWide - B.rail) * (1 - smooth(7 - PIN, 11.5 - PIN, s));
    const s0 = B.hinge + 0.5, rows = range(34, t => s0 + (B.end - s0) * t), e = B.edge;
    // half of the section, from the edge of the flat wrist face round the rail to its inner corner: [x, h, nx, nh]
    const flank = (s) => {
      const w = mix(B.half, s), top = rail(s), arcs = (cx, ch, t0) => range(6, t => [cx + e * Math.cos(t0 + Q * t), ch + e * Math.sin(t0 + Q * t), Math.cos(t0 + Q * t), Math.sin(t0 + Q * t)]);
      return [...arcs(w - e, B.wrist + e, -Q), ...arcs(w - e, top - e, 0), [mix(B.inner, s), top, 0, 1]];
    };
    const sweepOf = (at) => surface(rows.map((s) => {
      const a = at(s - 0.05), b = at(s + 0.05);
      return at(s).map(([x, h, nx, nh], i) => { const k = -(nx * (b[i][0] - a[i][0]) + nh * (b[i][1] - a[i][1])) / 0.1; return point(x, s, h, unit([nx, k, nh])); });
    }));
    const satin = [sweepOf(s => range(10, t => [(2 * t - 1) * (mix(B.half, s) - e), B.wrist, 0, -1]))], polished = [];
    for (const sg of [-1, 1]) polished.push(sweepOf(s => flank(s).map(([x, h, nx, nh]) => [sg * x, h, sg * nx, nh])), sweepOf(s => [[sg * mix(B.inner, s), rail(s), -sg, 0], [sg * mix(B.inner, s), B.sheet, -sg, 0]]));
    satin.push(sweepOf(s => [[-mix(B.inner, s), B.sheet, 0, 1], [mix(B.inner, s), B.sheet, 0, 1]]));
    for (const [s, dir] of [[s0, -1], [B.end, 1]]) polished.push(face(1, 1, (u, v) => [(2 * u - 1) * mix(B.inner, s), s, B.wrist + (B.sheet - B.wrist) * v], [0, dir, 0]));
    // the rails' ends, round about the hinge at 6 and the fold past the cover's 12 o'clock end
    for (const [s, dir] of [[B.hinge, -1], [B.fold, 1]]) {
      const join0 = dir < 0 ? s0 : B.end, h1 = rail(join0), r = (h1 - B.wrist) / 2, prof = dir < 0 ? barProfile(s - r, join0, B.wrist, h1, -1) : barProfile(join0, s + r, B.wrist, h1, 1);
      for (const sg of [-1, 1]) {
        const x = [mix(B.inner, join0), mix(B.half, join0)].map(v => sg * v).sort((a, b) => a - b), bright = sideBright(e, 0, { n: 6, rings: 3 }), hair = sideHair(0.05);
        const g = piece(prof, prof.map(() => 1), () => x[0], () => x[1], { a: sg < 0 ? bright : hair, b: sg > 0 ? bright : hair, nTop: 2, hairGrey: 0.8 });
        satin.push(...g.skin); polished.push(...g.polished);
        const hub = sg * (mix(B.half, join0) + 0.02);
        if (dir > 0) polished.push(new THREE.SphereGeometry(0.36, 18, 12).translate(sg * (mix(B.half, join0) + 0.12), s, B.wrist + r));   // the fold's pin has round heads
        else polished.push(bevelPlate(arc(0, 0, 0.36, 0, Math.PI * 2, 24, true), -0.1, 0.02, 0.03).rotateY(sg * Q).translate(hub, s, B.wrist + r));
      }
    }
    return { satin, polished };
  }

  async function buildClasp({ M, F, renderer, report, model }) {
    const group = new THREE.Group();
    group.name = 'clasp';
    const { halves, tilt } = solveBand(), L = halves[0], rows = rowsAt(BAND.widthClasp), centre = rows[1];
    const shell = buildShells(), long = buildLongBlade(), B = C.blade;
    const brushed = [], sides = [], satin = [...long.satin], polished = [...long.polished], inside = [...shell.inside], dark = [...shell.dark], held = [];

    // --- at 6: two knuckles like a link's outer bars, round about the last screw, running in under the catch
    for (const row of rows.filter(q => q.outer)) {
      const out = Math.sign(row.x0 + row.x1), prof = barProfile(-SP - R, 3.9 - PIN, -R, R, -1), bright = sideBright(0.11, 0.03, { n: 6, rings: 4 }), hair = sideHair(0.1);
      const g = piece(prof, prof.map(() => 1), () => row.x0, () => row.x1, { a: out < 0 ? bright : hair, b: out > 0 ? bright : hair, crown: 0.02, nTop: 4, uRef: [2.5 - PIN, R, 2.5 - PIN], hairGrey: 0.42 });
      brushed.push(...g.skin); sides.push(...g.polished);
      // the slotted head faces 3 o'clock, as on the links of this half; the plain end is opposite
      const x = (out < 0 ? row.x0 : row.x1) + out * g.faceAt(out, -SP, 0), s = screwEnd(out < 0);
      for (const [key, list] of [['steel', sides], ['dark', dark]]) held.push(...s[key].map((q) => { q.rotateY(out * Q).translate(x, -SP, 0); list.push(q); return q; }));
      // at 12: the Easylink's two arms, inside the cover, round about the last pin
      const arm = barProfile(8, SP + 1.28, -1.28, 1.28, 1), xs = [out < 0 ? -XI + 0.1 : row.x0, out < 0 ? row.x1 : XI - 0.1];
      const a = piece(arm, arm.map(([s0]) => 0.75 - 0.5 * smooth(PIN - 1, PIN + 0.5, s0)), () => xs[0], () => xs[1], { a: sideHair(0.1), b: sideHair(0.1), nTop: 2 });
      inside.push(...a.skin, ...a.polished);
    }
    for (const sg of [-1, 1]) {
      const rod = barrel(sg * SP, 0, 0.45, LINK - 0.1), washers = [-1, 1].map(k => barrel(sg * SP, 0, 1.2, 0.02, k * (centre.x1 + BAND.rowGap / 2)));
      dark.push(rod, washers); held.push(...rod, ...washers.flat());
      // the bar between the knuckles ends as a link's crisp end does, a gap short of the round of the last centre bar
      const end = SP - R - BAND.endGap, b = box([centre.x0, centre.x1], sg > 0 ? [11, end] : [-end, -11], [-1.3, 1.3], 0.35, { rim: true, grey: 0.8 });
      inside.push(b.top, b.sides, b.floor);
    }

    // --- the wrist side: the second blade inside the first, and the hinges
    { const b = box([-B.inner[0] + 0.12, B.inner[0] - 0.12], [-2, B.end - 0.1], [B.sheet + 0.06, B.rail - 0.02], 0.1, { rim: true }); satin.push(b.top, b.floor); polished.push(b.sides); }
    inside.push(face(2, 1, (u, v) => [(2 * v - 1) * (B.inner[0] - 0.02), B.end - 0.2 + (B.fold - B.end) * u, B.sheet + 0.2], [0, 0, -1], (u) => 0.12 + 0.2 * u));   // what the slot at the fold looks into
    polished.push(barrel(B.hinge, B.wrist + 0.85, 0.72, B.inner[1] - 0.02), barrel(B.fold, B.wrist + 0.625, 0.56, B.inner[0] - 0.02), barrel(-2.5, -1.62, 0.6, XI - 0.1), barrel(8, 0, 0.8, XI - 0.1));

    // Two metals: the raised section and the coronet take the finishes that finish.js turns gold; on steel they are brushed and polished steel.
    const gold = Boolean(model && model.material !== 'steel'), top = gold ? F.claspTop : M.brushedAO, copy = (m) => Object.assign(m.clone(), { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey });
    // In node there is no renderer and no room: the checks then run on the shapes alone.
    const room = renderer && makeRoom(renderer, coronetLight), emblem = room && (gold ? copy(F.claspTop) : grey(M.polishedAO.clone(), 0.5));
    if (room) Object.assign(emblem, { name: 'clasp coronet', envMap: room.texture, envMapIntensity: 1, roughness: 0.05 }).color.set(0xe8e9ea);

    // --- into the watch, with the checks: no point but the screws may lie where the last two links of either half go
    const parts = [
      ['clasp cover and catch', M.brushedAO, shell.brushed, true], ['clasp raised section', top, shell.centre, true], ['clasp cover and catch, edges', F.linkSide, shell.edges, true],
      ['clasp coronet', emblem, [buildCoronet()]], ['clasp fine edges', gold ? F.claspTop : emblem, shell.gleam], ['clasp inside', F.claspInside, inside],
      ['clasp knuckles', M.brushedAO, brushed], ['clasp knuckles, sides', F.linkSide, sides], ['clasp blades', F.claspBlade, satin], ['clasp blades, edges and hinges', F.claspEdge, polished], ['clasp dark', M.gasket, dark],
    ];
    const exempt = new Set(held), at = L.seam, c = Math.cos(tilt), s = Math.sin(tilt), m = 0.04, hits = {};
    let triangles = 0, nan = 0, out = -Infinity, wrist = Infinity;
    const inLink = (x, y, z) => halves.some((H, h) => [1, 2].some((back) => {
      const k = H.pins.length - 1 - back, p = BAND.pitch, cs = Math.cos(H.heading[k]), sn = Math.sin(H.heading[k]), dy = (h ? -y : y) - H.pins[k][0], dz = z - H.pins[k][1];
      const a = dy * cs + dz * sn, b = dz * cs - dy * sn, r = R + m;
      if (Math.abs(b) > r) return false;
      if (x < centre.x1) return Math.hypot(a - p, b) < r || (a > R + BAND.endGap - m && a < p);
      return x > rows[2].x0 && x < rows[2].x1 && (Math.hypot(a, b) < r || (a > 0 && a < p - R - BAND.endGap + m));
    }));
    for (const [name, mat, list, casts = false] of parts) {
      for (const g of list.flat(Infinity)) {
        bend(g);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = Math.abs(p.getX(i)), y = p.getY(i), o = p.getZ(i);
          if (!Number.isFinite(x + y + o + g.attributes.normal.getX(i) + g.attributes.normal.getZ(i))) nan++;
          out = Math.max(out, o); wrist = Math.min(wrist, o);
          if (!exempt.has(g) && inLink(x, y * c + o * s + at[0], y * s - o * c + at[1])) hits[name] = (hits[name] || 0) + 1;
        }
      }
      const g = join(list);
      triangles += g.attributes.position.count / 3;
      const mesh = new THREE.Mesh(g.rotateY(Math.PI).rotateX(tilt).translate(0, at[0], at[1]), mat);
      mesh.name = name; mesh.castShadow = casts; mesh.receiveShadow = true;
      group.add(mesh);
    }
    if (report) {
      const r2 = (v) => +v.toFixed(2), warn = (t) => (report.warnings = report.warnings || []).push(`clasp: ${t}`);
      report.clasp = { triangles, meshes: parts.length, width: r2(2 * (C.half + C.bulge)), cover: r2(C.cover[1] - C.cover[0]), catch: r2(C.catch[1] - C.catch[0]), outside: r2(out), wristSide: r2(-wrist), hits };
      halves.forEach((H, h) => {   // the clasp's two pins, set in place, have to be the last pins of the two halves
        const end = H.pins[H.pins.length - 1], sg = h ? -1 : 1, off = Math.hypot(at[0] + sg * PIN * c - sg * end[0], at[1] + sg * PIN * s - end[1]);
        if (off > 1e-6) warn(`the ${h ? 6 : 12} o'clock half misses the clasp by ${off.toFixed(4)} mm`);
      });
      if (C.cover[1] - C.cover[0] < 22) warn(`the cover is ${r2(C.cover[1] - C.cover[0])} long, under 22`);
      if (nan) warn(`${nan} points are not numbers`);
      for (const [name, n] of Object.entries(hits)) warn(`${n} points of "${name}" sit where a link goes`);
      if (triangles > 70000) warn(`${triangles} triangles, more than 70000`);
    }
    return { group, dispose: () => { if (room) { room.dispose(); emblem.dispose(); } } };
  }

  return { buildClasp };
};
