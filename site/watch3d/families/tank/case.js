// The Tank's case: two brancards (the long side bars) with their screws, the body between them with the brushed bars at 12 and 6, the
// frame round the crystal down to the dial's edge, the dark inside; and the crystal. Axes: size.js. [M] maker, [R] read off a picture,
// [E] estimate. Everything is made for the +X side and mirrored: skin() turns each face to agree with its normals. The cases of the other lines use its helpers.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, bevelPlate, rng } from '../../kit/geo.js';
import { lifted } from './finish.js';

const { PI, sin, cos, sqrt, hypot, min, max, abs } = Math;
export const lerp = (a, b, t) => a + (b - a) * t;
export const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const unit = (v) => { const l = hypot(...v) || 1; return v.map((c) => c / l); };

// NOT IN DIMS, all in mm:
// The brancard's section by D.flank. fall: how far down the front round reaches, as a share of the brancard's height, round: its fullness (2 is an
// ellipse); foot: how much smaller the flat underside is all round, under: the break of its edge; back: how high a round to the back reaches.
const FLANKS = {
  must: { fall: 0.69, round: 1.85, foot: 0.68, under: 0.05 },   // [R] side picture, at the ends; WSTA0138-6: the pad is 2.5 mm wide, its end at y 16.16. The far outline in WSTA0106-7 says the round runs all round
  joint: { fall: 0.6, round: 1.9, foot: 0, under: 0.05 },       // [R] the end's outline in WGTA0342-4 within 0.04; upright down to the joint, where the two breaks make the fine line
  round: { fall: 0.65, round: 2.15, foot: 0.55, under: 0.012, back: 0.75 },   // [R] the end's outline in WGTA0011-7 within 0.02; the pad from WGTA0011-9 and WGTA0010-6
};
const FULL = 0.949;          // where the round to the back is cut off by the flat underside: at 73 degrees, a crisp edge as in WGTA0010-6
const CREST = 0.8334;        // [R] macro: the front round takes this much of the brancard's width, the rest falls to the inner edge
const EASE = 0.07;           // [E] the round of the inner edges
const NOTCH = { w: 1.04, d: 0.75, over: 0.6 };   // [R] c-back-zoom, 47.9 px a mm: along the bar, into it; [E] how far past the band's bar it goes up
const SLOT = 0.25;           // [R] side: the slot of a flank screw
const SUNK = 0.06;          // [E] the head lies this deep, so that none of it stands out of the round flank
const SLOT_TURN = { must: [[-54, 22], [35, -70]], joint: [[0, 4], [62, -28]], round: [[-38, -40], [15, 70]] };   // degrees from 12, seen from outside, +X side 12 and 6 [R] side pictures; -X side [E]
const RIM = 0.16;            // [R] macro: the frame's bright rim outside the crystal
const LEDGE_IN = 0.1;        // [R] macro: the thin upright wall between the grained ledge and the dial's edge, as seen from the front
export const GRAIN = 2;             // one tile of the frame's grain; the grains are 0.05 to 0.08 across [R] macro
const LINE = 0.03;           // [R] macro: the hairline between frame and bars
export const SHADE = 0.4;           // [E] the case throws its shadow as if it stood only this far over the dial: a thin line of shade, as in the maker's front
const GAP = 0.04;            // [R] macro: the hairline between a bar's end and the brancard
const LEDGE_FALL = 0.35;     // [R] WSTA0106-7: the grained ledge slopes down this much towards the dial
export const INDEX = 1.77;           // sapphire: what lies under it looks nearer by this factor

/** Collects faces with given normals. side: -1 mirrors all that is put in. Each face is wound to agree with its normals. */
export function skin() {
  const P = [], N = [], U = [], I = [];
  const s = {
    side: 1,
    put(p, n, u) { P.push(s.side * p[0], p[1], p[2]); N.push(s.side * n[0], n[1], n[2]); U.push(u ? u[0] : p[0] / BRUSH_TILE, u ? u[1] : p[1] / BRUSH_TILE); return P.length / 3 - 1; },
    face(a, b, c) {
      const A = a * 3, B = b * 3, C = c * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      if (hypot(x, y, z) < 1e-9) return;
      const d = x * (N[A] + N[B] + N[C]) + y * (N[A + 1] + N[B + 1] + N[C + 1]) + z * (N[A + 2] + N[B + 2] + N[C + 2]);
      if (d > 0) I.push(a, b, c); else I.push(a, c, b);
    },
    /** rows[i][j] = { p, n, u? }; skip(i, j) leaves the cell between rows i, i + 1 and columns j, j + 1 open. */
    grid(rows, skip) {
      const id = rows.map((r) => r.map((v) => s.put(v.p, v.n, v.u)));
      for (let i = 0; i < id.length - 1; i++) for (let j = 0; j < id[i].length - 1; j++) {
        if (skip && skip(i, j)) continue;
        s.face(id[i][j], id[i + 1][j], id[i + 1][j + 1]); s.face(id[i][j], id[i + 1][j + 1], id[i][j + 1]);
      }
    },
    /** A flat face: its outline in two coordinates, their place in space, one normal (or the normal by the point), the map's place by the point. */
    flat(outline, at, n, map) {
      const pts = outline.filter((p, i) => { const q = outline[(i + 1) % outline.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
      const id = pts.map((p) => s.put(at(p), typeof n === 'function' ? n(p) : n, map && map(p)));
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), [])) s.face(id[a], id[b], id[c]);
    },
    quad(a, b, c, d, n) { const id = [a, b, c, d].map((p) => s.put(p, n)); s.face(id[0], id[1], id[2]); s.face(id[0], id[2], id[3]); },
    /** Takes in a finished geometry, moved by a matrix (not mirrored). */
    add(g, m) {
      const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(), k = new THREE.Matrix3().getNormalMatrix(m), was = s.side;
      s.side = 1;
      for (let i = 0; i < p.count; i += 3) { const id = [0, 1, 2].map((j) => { v.fromBufferAttribute(p, i + j).applyMatrix4(m); w.fromBufferAttribute(n, i + j).applyMatrix3(k).normalize(); return s.put(v.toArray(), w.toArray()); }); s.face(...id); }
      s.side = was; g.dispose(); if (q !== g) q.dispose();
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(I);
      return g;
    },
  };
  return s;
}

/** Stations round a rectangle with rounded corners, anticlockwise and closed; at(hx, hy, r) puts them on one of any size. */
function round4(n = 8) {
  const at = [];
  for (let q = 0; q < 4; q++) for (let k = 0; k <= n; k++) { const a = (q + k / n) * PI / 2; at.push([[1, -1, -1, 1][q], [1, 1, -1, -1][q], cos(a), sin(a)]); }
  at.push(at[0]);
  return { at, on: (hx, hy, r) => at.map(([sx, sy, c, s]) => [sx * (hx - r) + r * c, sy * (hy - r) + r * s]) };
}
const R4 = round4();
/** A skin through rounded rectangles: levels [{ hx, hy, r, z, b }], b the normal's angle from straight outward (0) over up (90) to inward (180);
 *  or fall: how steeply it falls inward at the sides and at 12 and 6. */
function loft(s, levels, tile = BRUSH_TILE) {
  // one length round for all the levels, or a map would lean over further and further; a sloping face takes its map straight from above
  const first = R4.on(levels[0].hx, levels[0].hy, levels[0].r), round = [0]; let v = 0;
  for (let j = 1; j < first.length; j++) round.push(round[j - 1] + hypot(first[j][0] - first[j - 1][0], first[j][1] - first[j - 1][1]));
  s.grid(levels.map((l, i) => {
    if (i) { const o = levels[i - 1]; v += hypot(l.hx - o.hx, l.z - o.z); }
    const b = (l.b ?? 90) * PI / 180;
    return R4.on(l.hx, l.hy, l.r).map(([x, y], j) => { const c = R4.at[j][2], e = R4.at[j][3]; return { p: [x, y, l.z], n: l.fall ? unit([-c * l.fall[0], -e * l.fall[1], 1]) : [c * cos(b), e * cos(b), sin(b)], u: l.fall ? [x / tile, y / tile] : [round[j] / tile, v / tile] }; });
  }));
}

// ---------------------------------------------------------------------------------------------------------------- a brancard
/** The +X brancard: one profile runs all round it. off(z): how far its side stands in from the outline; topAt: how high its skin is at (x, y). */
function brancard(D) {
  const k = FLANKS[D.flank || 'must'], R = min(D.cornerR, D.outerX - D.innerX - EASE), xc = D.outerX - R, yc = D.endY - R, deep = R - 0.02;
  const T = D.brancardTop, a = min(R, CREST * (D.outerX - D.innerX)), b = k.fall * T, wide = T - b, low = k.back || wide, crest = D.outerX - a, P = k.round;
  const foot = (z) => (low - z) / (low - k.under), cut = 1 - sqrt(1 - FULL * FULL);
  const off = (z) => (z >= wide ? a * (1 - (1 - ((z - wide) / b) ** P) ** (1 / P)) : z >= low ? 0 : k.back ? k.foot * (1 - sqrt(1 - (FULL * foot(z)) ** 2)) / cut : k.foot * foot(z) ** 2);
  const slope = (z) => {
    if (z >= wide) { const t = (z - wide) / b; return a / b * t ** (P - 1) * (1 - t ** P) ** (1 / P - 1); }
    if (z >= low) return 0;
    const t = foot(z), q = FULL * t; return (k.back ? -k.foot / cut * q * FULL / sqrt(1 - q * q) : -2 * k.foot * t) / (low - k.under);
  };
  const sag = (x) => (x < crest ? (T - D.innerTopZ) * ((crest - x) / (crest - D.innerX)) ** 2 : 0);   // the crest is where the round ends
  const topAt = (x, y) => {
    const ay = abs(y), d = ay > yc ? (x > xc ? R - hypot(x - xc, ay - yc) : D.endY - ay) : D.outerX - x, q = min(1, max(0, d / a));
    return wide + (b - sag(x)) * (1 - (1 - q) ** P) ** (1 / P);
  };
  const normalAt = (x, y) => { const h = 2e-4; return unit([(topAt(x - h, y) - topAt(x + h, y)) / (2 * h), (topAt(x, y - h) - topAt(x, y + h)) / (2 * h), 1]); };
  /** Heights for the rows from the pad's edge up to z: close together where the side turns fast. */
  const climb = (z) => (k.back ? [...steps(7, (t) => low - (low - k.under) / FULL * sin(Math.asin(FULL) * (1 - t))), (low + z) / 2] : [0, 0.25, 0.5, 0.75].map((t) => lerp(k.under, z, t)));
  return { k, R, a, xc, yc, deep, off, slope, topAt, normalAt, climb, wallX: (z) => D.outerX - off(z) };
}

function buildBrancard(D, s, dark, rings) {
  const B = brancard(D), x0 = D.innerX + EASE, { foot: FOOT, under: UNDER } = B.k, hw = min(0.95, D.sideScrewZ - 0.35), Y = D.sideScrewY, Z = D.sideScrewZ;
  // stations along the outer outline from the inner edge at 12 round to the inner edge at 6
  const st = [], at = (x, y, a) => st.push({ x, y, nx: sin(a), ny: cos(a) });
  for (const t of [0, 0.5, 1]) at(lerp(x0, B.xc, t), D.endY, 0);
  for (let k = 1; k <= 16; k++) { const a = k / 16 * PI / 2; at(B.xc + B.R * sin(a), B.yc + B.R * cos(a), a); }
  const win = steps(6, (t) => t), ys = [...win.map((t) => Y + hw - 2 * hw * t), ...win.map((t) => -Y + hw - 2 * hw * t)];
  const w0 = st.length; for (const y of ys) at(D.outerX, y, PI / 2);
  const w1 = w0 + win.length;
  for (let k = 0; k <= 16; k++) { const a = PI / 2 + k / 16 * PI / 2; at(B.xc + B.R * sin(a), -B.yc + B.R * cos(a), a); }
  for (const t of [0.5, 1]) at(lerp(B.xc, x0, t), -D.endY, PI);
  for (const q of st) if (q.nx < 1e-9) q.nx = 0;

  // rows from the underside round the pad's edge, up the side past the screws, and over the round to `deep` from the outline
  const rows = [], put = (f) => rows.push(st.map(f)), out = (q, d, z, c, up) => ({ p: [q.x - q.nx * d, q.y - q.ny * d, z], n: [q.nx * c, q.ny * c, up] });
  const a0 = Math.atan(-B.slope(UNDER)), wallZ = steps(6, (t) => Z - hw + 2 * hw * t);
  for (let k = 4; k >= 1; k--) { const a = lerp(a0, PI / 2, k / 4), e = UNDER / (1 - sin(a0)); put((q) => out(q, FOOT + e * (cos(a0) - cos(a)), UNDER - e * (sin(a) - sin(a0)), cos(a), -sin(a))); }
  const side = (z) => { const l = Math.atan(B.slope(z)); put((q) => out(q, B.off(z), z, cos(l), sin(l))); };
  B.climb(Z - hw).forEach(side);
  const first = rows.length; wallZ.forEach(side);
  const DOME = 20, f0 = Math.acos(1 - B.off(Z + hw) / B.a), f1 = Math.acos(1 - B.deep / B.a);
  for (let k = 1; k <= DOME; k++) { const d = B.a * (1 - cos(lerp(f0, f1, k / DOME))); put((q) => { const v = out(q, d, 0, 1, 0), [x, y] = v.p; return { p: [x, y, B.topAt(x, y)], n: B.normalAt(x, y) }; }); }
  // the holes of the two screws are left open in the flank
  const inWin = (i, j) => i >= first && i < first + 6 && ((j >= w0 && j < w0 + 6) || (j >= w1 && j < w1 + 6));
  s.grid(rows, inWin);
  // what is left of the top: a strip along the inner edge
  const xe = D.outerX - B.deep, ye = D.endY - B.deep, strip = steps(10, (t) => { const x = lerp(x0, xe, t); return [1, 0, -1].map((k) => ({ p: [x, k * ye, B.topAt(x, 0)], n: B.normalAt(x, 0) })); });
  s.grid(strip);

  // the inner edge: the outline of the bar's section, rounded over into the flat inner face
  const col = rows.map((r) => r[0]), back = rows.map((r) => r[r.length - 1]).reverse(), low = { n: [0, 0, -1] }, by = D.barY, h = NOTCH.w / 2;
  const open = !D.flank;   // [R] WGTA0011-9, WGTA0010-6: the hand-wound one's pads run on without a notch; the quartz one's are hidden
  const round = [...col, ...strip[0].slice(1), ...back.slice(1)], main = open ? [{ p: [x0, by + h, 0], ...low }, ...round, { p: [x0, -by - h, 0], ...low }] : [...round, round[0]], rest = [{ p: [x0, -by + h, 0], ...low }, { p: [x0, by - h, 0], ...low }];
  const eased = (line) => {
    const r = line.map(({ p, n }) => {
      const s0 = min(0.95, max(0, -n[0])), a0 = Math.asin(s0), m = unit([n[1], n[2]]), e = EASE / (1 - s0);
      return steps(4, (t) => { const a = lerp(a0, PI / 2, t), g = e * (cos(a0) - cos(a)); return { p: [p[0] - e * (sin(a) - s0), p[1] - g * m[0], p[2] - g * m[1]], n: [-sin(a), cos(a) * m[0], cos(a) * m[1]] }; });
    });
    s.grid(r);
    return r.map((q) => [q[4].p[1], q[4].p[2]]);
  };
  const top = D.barZ + NOTCH.over, inner = open ? [...eased(main), [-by - h, top], [-by + h, top], ...eased(rest), [by - h, top], [by + h, top]] : eased(main).slice(1);
  s.flat(inner, ([y, z]) => [D.innerX, y, z], [-1, 0, 0]);
  // the flat underside, with the two notches at the band's bars
  const xn = D.innerX + NOTCH.d, foot = rows[0].map((v) => [v.p[0], v.p[1]]);
  s.flat(!open ? foot : [...foot, [x0, -by - h], [xn, -by - h], [xn, -by + h], [x0, -by + h], [x0, by - h], [xn, by - h], [xn, by + h], [x0, by + h]], ([x, y]) => [x, y, 0], [0, 0, -1]);
  if (open) for (const c of [by, -by]) {
    const a = c - h, b = c + h, X = D.innerX;
    dark.quad([X, a, 0], [xn, a, 0], [xn, a, top], [X, a, top], [0, 1, 0]); dark.quad([X, b, 0], [xn, b, 0], [xn, b, top], [X, b, top], [0, -1, 0]);
    dark.quad([xn, a, 0], [xn, b, 0], [xn, b, top], [xn, a, top], [-1, 0, 0]); dark.quad([X, a, top], [xn, a, top], [xn, b, top], [X, b, top], [0, 0, -1]);
  }

  // the screws' holes: the flank up to a round lip, the dark ring and its floor
  const rh = D.sideScrewR + 0.03, lip = 0.04, onWall = (y, z) => ({ p: [B.wallX(z), y, z], n: unit([1, 0, B.slope(z)]) }), hz = wallZ;
  for (const c of [Y, -Y]) {
    const yy = steps(6, (t) => c + hw - 2 * hw * t);
    const ring = [...yy.map((y) => [y, hz[6]]), ...hz.slice(0, 6).reverse().map((z) => [yy[6], z]), ...yy.slice(0, 6).reverse().map((y) => [y, hz[0]]), ...hz.slice(1).map((z) => [yy[0], z])];
    const q = [];
    for (const t of [0, 0.5, 1]) q.push(ring.map(([y, z]) => { const l = hypot(y - c, z - Z), k = lerp(l, rh + lip, t) / l; return onWall(c + (y - c) * k, Z + (z - Z) * k); }));
    const dir = ring.map(([y, z]) => unit([y - c, z - Z])), hole = (r, x, n, u) => dir.map(([a, b]) => { const z = Z + b * r; return { p: [B.wallX(z) - x, c + a * r, z], n: [u, -a * n, -b * n] }; });
    for (const t of [1 / 3, 2 / 3, 1]) q.push(hole(rh + lip * (1 - sin(t * PI / 2)), lip * (1 - cos(t * PI / 2)), sin(t * PI / 2), cos(t * PI / 2)));
    s.grid(q);
    rings.grid([hole(rh, lip, 1, 0), hole(rh, 0.42, 1, 0)]); rings.grid([hole(rh, 0.42, 0, 1), hole(0.01, 0.42, 0, 1)]);
  }
}

/** A slotted screw head facing +Z, its edge at z 0: two halves with a bevelled edge, and the floor of the slot between them. */
function screwHead(r) {
  const half = (k) => { const a0 = Math.asin(SLOT / 2 / r); return steps(20, (t) => lerp(a0, PI - a0, t)).map((a) => [k * r * cos(a), k * r * sin(a)]); };
  return { halves: [1, -1].map((k) => bevelPlate(half(k), -0.3, 0, 0.04)), floor: new THREE.CircleGeometry(r - 0.01, 28).translate(0, 0, -0.2) };
}

// -------------------------------------------------------------------------------------------------------------------- the body
/** One of the brushed bars and the wall below it (12 side; k -1: 6 side). The grain runs from 12 to 6, so U is the way over the bar. */
function buildBar(D, s, k) {
  const y0 = D.bezelY + LINE, e = 0.06, ya = y0 + e, L = D.bodyY - ya, H = D.barTopZ - D.barEdgeZ, xe = D.innerX - GAP;
  const line = [{ y: y0, z: D.barTopZ - 1, n: [-1, 0] }];
  for (const a of steps(4, (t) => t * PI / 2)) line.push({ y: ya - e * cos(a), z: D.barTopZ - e + e * sin(a), n: [-cos(a), sin(a)] });
  // flat beside the frame, then rounder and rounder over to the wall
  const P = 2.2, z = (t) => D.barEdgeZ + H * sqrt(max(0, 1 - t ** P));
  for (let i = 1; i <= 16; i++) { const t = sin(i / 16 * PI / 2), g = H / L * P / 2 * t ** (P - 1), v = sqrt(max(0, 1 - t ** P)); line.push({ y: ya + L * t, z: z(t), n: unit([g, v]) }); }
  for (const a of steps(3, (t) => t * PI / 2)) line.push({ y: D.bodyY - 0.1 * (1 - cos(a)), z: 0.1 * (1 - sin(a)), n: [cos(a), -sin(a)] });
  line.push({ y: D.bodyY - 0.5, z: 0, n: [0, -1] });
  // across: a small round at either end
  const across = []; for (const g of [-1, 1]) for (const a of steps(3, (t) => (g < 0 ? 1 - t : t) * PI / 2)) across.push({ x: g * (xe - 0.04 * (1 - sin(a))), in: 0.04 * (1 - cos(a)), c: cos(a), nx: g * sin(a) });
  let u = 0;
  s.grid(line.map((q, i) => { if (i) u += hypot(q.y - line[i - 1].y, q.z - line[i - 1].z); return across.map((c) => ({ p: [c.x, k * (q.y - q.n[0] * c.in), q.z - q.n[1] * c.in], n: [c.nx, k * q.n[0] * c.c, q.n[1] * c.c], u: [u / BRUSH_TILE, c.x / BRUSH_TILE] })); }));
  for (const g of [-1, 1]) s.flat(line.map((q) => [k * (q.y - q.n[0] * 0.04), q.z - q.n[1] * 0.04]), ([y, h]) => [g * xe, y, h], [g, 0, 0]);
}

/** The crystal's outline and the levels under it, shared by frame and glass. */
function seat(D) {
  const inset = (d, r) => ({ hx: D.bezelX - d, hy: D.bezelY - d, r: r ?? max(0.05, D.bezelR - d) }), ri = max(0.25, D.bezelR - RIM);   // [R] macro: inside the rim the corners are rounder
  const edge = D.glassEdge ?? D.glassTop;   // how high the crystal stands at its rim
  return { inset, ri, glass: inset(RIM + 0.03, ri), edge, ledge: min(D.bezelTop - 0.08, edge - (edge - D.glassTop + D.glassT) / INDEX - 0.02), below: min(D.innerTopZ, D.bezelTop) - 0.6 };   // the ledge stands where the sapphire over it makes it seem to stand
}

function buildFrame(D, s) {
  const { inset, ri, ledge, below } = seat(D), e = 0.05, T = D.bezelTop, open = (d) => ({ hx: D.openX + d, hy: D.openY + d, r: D.openR + d }), L = [];
  L.push({ ...inset(0), z: below - 0.1, b: 0 });
  for (const t of [0, 1 / 3, 2 / 3, 1]) L.push({ ...inset(e * (1 - cos(t * PI / 2)), lerp(D.bezelR, max(0.05, D.bezelR - e), t)), z: T - e + e * sin(t * PI / 2), b: 90 * t });
  for (const t of [0, 1 / 3, 2 / 3, 1]) L.push({ ...inset(RIM - 0.03 + 0.03 * sin(t * PI / 2), lerp(D.bezelR, ri, 0.6 + 0.4 * t)), z: T - 0.03 * (1 - cos(t * PI / 2)), b: 90 + 90 * t });
  L.push({ ...inset(RIM, ri), z: ledge, b: 180 });
  loft(s, L, GRAIN);
  const foot = ledge - LEDGE_FALL, run = LEDGE_IN + 0.04, fall = [LEDGE_FALL / (D.bezelX - RIM - D.openX - run), LEDGE_FALL / (D.bezelY - RIM - D.openY - run)];
  loft(s, [{ ...inset(RIM, ri), z: ledge, fall }, { ...open(run), z: foot, fall }], GRAIN);
  const low = [{ ...open(run), z: foot, b: 130 }];
  for (const t of [1 / 3, 2 / 3, 1]) low.push({ ...open(run - 0.04 * t), z: foot - 0.07 * t * t, b: 130 + 48 * t });
  low.push({ ...open(0), z: D.dialTop, b: 178 }, { ...open(0), z: D.dialTop - 0.25, b: 180 });
  loft(s, low, GRAIN);
}

/** The dark inside: a floor under the dial and a ring between the frame's wall and the outside, seen only through the hairlines. */
function buildInside(D, s) {
  const o = { hx: D.innerX + 0.2, hy: D.bodyY - 0.3, r: 0.05 }, w = LEDGE_IN + 0.06, i = { hx: D.openX + w, hy: D.openY + w, r: D.openR + w }, floor = D.dialTop - D.dialT - 0.05, top = seat(D).below;
  loft(s, [{ ...o, z: 0.02, b: 0 }, { ...o, z: top, b: 0 }]);
  loft(s, [{ ...o, z: top, b: 90 }, { ...i, z: top, b: 90 }]);
  loft(s, [{ ...i, z: top, b: 180 }, { ...i, z: floor, b: 180 }]);
  const pts = (l) => R4.on(l.hx, l.hy, l.r);
  s.flat(pts(i), ([x, y]) => [x, y, floor], [0, 0, 1]);
  s.flat(pts(o), ([x, y]) => [x, y, 0.02], [0, 0, -1]);
}

/** What the case's shadow is drawn with: its own shape, but no higher than `top` (less bend * y * y over a curved dial). At its full height it would lay 0.7 mm of shade on the dial. */
export function lowShadow(top, bend = 0) {
  const m = new THREE.MeshDepthMaterial(), z = top.toFixed(3) + (bend ? ` - ${bend.toFixed(5)} * transformed.y * transformed.y` : '');
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.z = min( transformed.z, ${z} );`); };
  m.customProgramCacheKey = () => `tank low shadow ${z}`;
  return m;
}

/** The fine even grain of the frame: a tile GRAIN mm wide of soft bumps. */
export function grainMap(size = 128, seed = 11) {
  const r = rng(seed), raw = Float32Array.from({ length: size * size }, () => r() - 0.5), at = (a, x, y) => a[((y + size) % size) * size + ((x + size) % size)];
  const h = raw.map((_, i) => { const x = i % size, y = (i / size) | 0; let v = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) v += at(raw, x + a, y + b) * (2 - abs(a)) * (2 - abs(b)); return v / 9; });
  const d = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) { const x = i % size, y = (i / size) | 0, n = unit([(at(h, x - 1, y) - at(h, x + 1, y)) * 1.6, (at(h, x, y - 1) - at(h, x, y + 1)) * 1.6, 1]); d.set([...n.map((c) => (c * 0.5 + 0.5) * 255), 255], i * 4); }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

export default (size) => ({
  buildCase({ M, metal, model }) {
    const D = size.of(model), F = metal(model), group = new THREE.Group(); group.name = 'case';
    const bright = skin(), brushed = skin(), grained = skin(), dark = skin(), floor = skin(), rings = /yellow|rose/.test(F.name) ? floor : dark;   // round a gold screw the gap glows deep red-brown [R]
    for (const side of [1, -1]) {
      bright.side = dark.side = floor.side = side;
      buildBrancard(D, bright, dark, rings);
      SLOT_TURN[D.flank || 'must'][side > 0 ? 0 : 1].forEach((deg, i) => {
        // local +Z looks out of the flank, local +Y to 12
        const y = i ? -D.sideScrewY : D.sideScrewY, head = screwHead(D.sideScrewR - 0.03), m = new THREE.Matrix4().makeRotationY(side * PI / 2).setPosition(side * (brancard(D).wallX(D.sideScrewZ) - SUNK), y, D.sideScrewZ).multiply(new THREE.Matrix4().makeRotationZ((90 + deg) * PI / 180));
        for (const g of head.halves) bright.add(g, m);
        floor.add(head.floor, m);
      });
    }
    bright.side = dark.side = floor.side = 1;
    buildBar(D, brushed, 1); buildBar(D, brushed, -1);
    buildFrame(D, grained);
    buildInside(D, dark);
    const grain = lifted(F.soft.clone(), 0.2, 0.18); grain.envMap = F.brushed.envMap;
    grain.roughness = 0.5; grain.normalMap = grainMap(); grain.normalMap.anisotropy = M.maxAniso || 1; grain.normalScale = new THREE.Vector2(1, 1).multiplyScalar(D.flank === 'round' ? 0.15 : 0.6);   // [R] WGTA0010-4: the hand-wound one's ledge is plain
    const shadow = lowShadow(D.dialTop + SHADE);
    for (const [name, s, m] of [['brancards', bright, F.polished], ['brushed bars', brushed, F.brushed], ['frame', grained, grain], ['case inside', dark, F.dark], ['screw slots', floor, F.engraved]]) {
      const o = new THREE.Mesh(s.geo(), m); o.name = name; o.castShadow = o.receiveShadow = true; o.customDepthMaterial = shadow; group.add(o);
    }
    group.children[0].userData.caseEnd = D.endY;      // for the wrist and hand views (kit/wrist.js): the band bends from here on
    return { group, dispose() { shadow.dispose(); } };
  },

  buildCrystal({ M, model }) {
    const D = size.of(model), { glass, inset, ri } = seat(D), group = new THREE.Group(); group.name = 'crystal';
    const T = seat(D).edge, rise = D.glassTop - T, c = 0.1, foot = seat(D).ledge + 0.02, inn = (d) => ({ hx: glass.hx - d, hy: glass.hy - d, r: max(0.05, glass.r - d) });   // [E] the ease of its edge
    const edge = skin(), pane = skin(), under = skin(), seal = skin();
    loft(edge, [{ ...glass, z: foot, b: 0 }, { ...glass, z: T - c, b: 0 }, ...[1, 2, 3, 4].map((k) => ({ ...inn(c * (1 - cos(k / 4 * PI / 2))), z: T - c + c * sin(k / 4 * PI / 2), b: 90 * k / 4 }))]);
    if (rise) {
      // cambered both ways, level along its rim: a parabola from 12 to 6 fits WGTA0342-4 within 0.04
      const { hx, hy, r } = inn(c), half = (y) => { const d = max(0, abs(y) - hy + r); return hx - r + sqrt(max(0, r * r - d * d)); }, z = (x, y) => T + rise * (1 - min(1, abs(x) / half(y)) ** 2) * (1 - min(1, abs(y) / hy) ** 2);
      const ys = steps(32, (t) => -hy * cos(PI * t)), xs = steps(24, (t) => -cos(PI * t));
      pane.grid(ys.map((y) => xs.map((u) => { const x = u * half(y), n = [2 * rise * x / hx ** 2 * (1 - (y / hy) ** 2), 2 * rise * y / hy ** 2 * (1 - (x / hx) ** 2), 1]; return { p: [x, y, z(x, y)], n: unit(n) }; })));
    } else pane.flat(R4.on(inn(c).hx, inn(c).hy, inn(c).r), ([x, y]) => [x, y, T], [0, 0, 1]);
    under.flat(R4.on(D.openX, D.openY, D.openR), ([x, y]) => [x, y, D.glassTop - D.glassT], [0, 0, -1]);
    loft(seal, [{ ...inset(RIM - 0.02, ri), z: D.bezelTop - 0.08, b: 90 }, { ...inn(0.02), z: D.bezelTop - 0.08, b: 90 }]);
    // over a white dial the glass throws little back; its eased edge is where it shows
    const face = M.crystal.clone(), inner = M.crystalInner.clone(), rim = M.crystal.clone();
    face.specularIntensity = 0.035; inner.specularIntensity = 0.008; rim.specularIntensity = 0.18;
    for (const [name, s, m, order] of [['gasket', seal, M.gasket, 0], ['crystal edge', edge, rim, 18], ['crystal underside', under, inner, 19], ['crystal', pane, face, 20]]) {
      const o = new THREE.Mesh(s.geo(), m); o.name = name; o.renderOrder = order; group.add(o);
    }
    return { group };
  },
});
