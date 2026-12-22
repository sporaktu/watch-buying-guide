// The folding clasp marked LIFT, closed and level under the wrist, across the seam of the loop: from the last screw of
// the 12 o'clock half to the last screw of the 6 o'clock half.
//
//   cover       a wide brushed plate with cut corners at its lifting end; its bent facet there carries LIFT
//   rails       one each side of the cover, faceted, with three pin ends in each flank. The first pin is the bracelet's
//   end piece   two cheeks on the 6 o'clock half's last screw, and the block between them
//   long blade  fixed to the end piece, curved, on the wrist side; it runs past the cover to the hinge
//   short blade from the hinge back under the last links to the block that hangs below the cover
//
// Clasp frame: c runs from the 12 o'clock screw toward the 6 o'clock one (toward -Y), o is outward, away from the wrist
// (toward -Z). Figures marked [R] are read off Worn & Wound's side picture (24.3 px/mm) and Fratello's picture of the
// closed clasp (13.8 px/mm, from the 26.6 between the two screws).
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, lathe, merge, polyArea } from '../../kit/geo.js';
import { densify, piece, roundCorners, sideHair } from '../../kit/link.js';
import { bandLine } from '../../kit/knuckle.js';
import { BAND, solveBand } from './band.js';
import { dress, fillerOf, prism, screwEnd, sideGrain } from './bracelet.js';

const R = BAND.r, LONG = 2 * BAND.head;
const HINGE = -18;                      // [R] the hinge pin lies this far back past the 12 o'clock screw, under the links
const FACE = [[2.7, 2.2], [5.6, 4.0], [19.8, 4.6], [22.1, 3.95], [25.0, 2.4]];         // [R] the cover's outer face (c, o)
const BELOW = [[2.7, 1.2], [5.6, 2.6], [19.8, 3.2], [22.1, 2.75], [25.0, 2.12]];       // [E] and its underside
const COVER_X = [[2.7, 6.1], [19.8, 8.2], [25.0, 5.1]];                                // [R] its half width
// NOT IN DIMS: the rails stand well outside the bracelet: 20.7 across at the bend beside LIFT (285 px), where the links are 16
const RAIL_X = [[-1.4, 8.0], [19.8, 10.35], [24.3, 8.7]];
const RAIL_OUT = [[-2, 0.55], [0, 0.6], [5.6, 2.9], [19.8, 3.9], [24.3, 2.3]];         // [R] top of the flank
const RAIL_RIDGE = [[-2, 1.33], [2.5, 1.35], [5.6, 3.85], [19.8, 4.45], [24.3, 2.65]]; // [R] top beside the cover
const RAIL_IN = [[-2, -1.33], [1, -1.33], [5.6, -1.0], [19.8, 0.25], [24.3, 1.9]];     // [R] the wrist side
const PINS = [[0, 0], [3.6, 1.25], [18.6, 1.8]];                                       // [R] the three pins of a rail
const BLADE = [[25.2, 0.4], [19.8, 0.1], [12, -0.6], [5.6, -1.25], [1, -2.12], [-9, -2.2], [HINGE, -2.2]];   // the long blade's outer face
const BLADE_T = 1.1, SHORT_T = 0.55;    // [E]
const LIFT = { cap: 1.4, wide: 6.0, stroke: 0.2 };                                     // [R]

function at(table, v) {
  let i = 0;
  while (i < table.length - 2 && v > table[i + 1][0]) i++;
  const [a, b] = [table[i], table[i + 1]];
  return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0])));
}
const sorted = (t) => [...t].sort((a, b) => a[0] - b[0]);

export async function buildClasp({ M, F, report }) {
  const group = new THREE.Group(), steel = [], dark = [], bad = [];
  group.name = 'clasp';
  const { halves } = solveBand(), L = halves[0], N = L.pins.length - 1, [y0, z0] = L.pins[N], line = bandLine(L);
  /** (c, o) to the watch's own [y, z]; behind the screw it follows the links. */
  const W = (c, o) => {
    if (c >= 0) return [y0 - c, z0 - o];
    const q = line(N + c / BAND.pitch), f = Math.min(1, -c / 3), n = [q.N[0] * f, q.N[1] * f - (1 - f)], l = Math.hypot(n[0], n[1]);
    return [q.P[0] + n[0] / l * o, q.P[1] + n[1] / l * o];
  };
  // a side profile given as (c, o), anticlockwise in [y, z] whichever way it was written
  const ccw = (q) => (polyArea(q) < 0 ? [...q].reverse() : q), block = (pts, a, b) => prism(ccw(pts.map(([c, o]) => W(c, o))), a, b);
  const cOf = (y) => y0 - y, poly = (pts, r = 0.12) => densify(roundCorners(pts.map(([c, o, rr]) => [...W(c, o), rr ?? r, 4])), 1.2, 0.06);
  const plate = (pts, x, edge = 0.12) => {
    const p = ccw(poly(pts)), g = piece(p, p.map(() => 1), (y) => -x(cOf(y)), (y) => x(cOf(y)), { a: sideHair(edge), b: sideHair(edge), nTop: 4 });
    for (const s of [...g.skin, ...g.polished]) steel.push(sideGrain(s));
  };

  // --- solids given by a section [[x, o]...] at each c: flat facets with thin bevels at the long edges. `cs` lists the
  // stations between which the solid runs straight; a facet that twists on the way there is shaded smoothly along it ---
  const solid = (cs, section, side = 1, soft = 0) => {
    const ring = (c) => {
      const s = section(c), out = [];
      s.forEach((p, i) => {
        for (const q of [s[(i + s.length - 1) % s.length], s[(i + 1) % s.length]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, f = Math.min(0.09 / l, 0.4); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
      });
      return out.map(([x, o]) => [side * x, ...W(c, o)]);
    };
    const mean = (r) => [0, 1, 2].map(k => r.reduce((a, p) => a + p[k], 0) / r.length);
    const cross = (a, b, c) => { const e = b.map((v, k) => v - a[k]), f = c.map((v, k) => v - a[k]); return [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // runs: the first `soft` stations are one curve (the round about a screw); after them every station is a crease
    const runs = [];
    if (soft) runs.push(cs.slice(0, soft));
    for (let i = Math.max(0, soft - 1); i + 1 < cs.length; i++) runs.push([0, 1, 2, 3, 4, 5].map(k => cs[i] + (cs[i + 1] - cs[i]) * k / 5));
    for (const run of runs) {
      const rings = run.map(ring), n = rings[0].length, m = rings.length >> 1, mid = mean(rings[m]);
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n, A = rings[m - 1], B = rings[m], nn = cross(A[j], B[j], A[k]), c = [0, 1, 2].map(q => (B[j][q] + B[k][q]) / 2 - mid[q]);
        const wide = Math.abs(nn[0]) > Math.abs(nn[2]);
        steel.push(dress(gridGeo(rings.length, 2, (i, q, o) => { const v = rings[i][q ? k : j]; o[0] = v[0]; o[1] = v[1]; o[2] = v[2]; }, (i, q, o) => { const v = rings[i][q ? k : j]; o[0] = v[1] / BRUSH_TILE; o[1] = (wide ? v[2] : v[0]) / BRUSH_TILE; }, { flip: dot(nn, c) < 0 })));
      }
    }
    for (const [c, next] of [[cs[0], cs[1]], [cs[cs.length - 1], cs[cs.length - 2]]]) {
      const r = ring(c), away = mean(r).map((v, k) => v - mean(ring(next))[k]), pos = [], uv = [];
      for (let j = 1; j + 1 < r.length; j++) for (const p of dot(cross(r[0], r[j], r[j + 1]), away) > 0 ? [r[0], r[j], r[j + 1]] : [r[0], r[j + 1], r[j]]) { pos.push(...p); uv.push(p[2] / BRUSH_TILE, p[0] / BRUSH_TILE); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      steel.push(dress(g));
    }
  };

  // --- the cover ---
  const coverX = (c) => at(COVER_X, c);
  solid(FACE.map(q => q[0]), (c) => [[-coverX(c), at(BELOW, c)], [coverX(c), at(BELOW, c)], [coverX(c), at(FACE, c)], [-coverX(c), at(FACE, c)]]);

  // Beside a screw an end is a round about it, as a link's is.
  const round = (d) => (d > 0 ? Math.sqrt(Math.max(0.02, R * R - d * d)) : 9);
  const ends = [-1.335, -1.25, -1.08, -0.8, -0.4, 0];

  // --- the rails ---
  const railX = (c) => at(RAIL_X, c), railIn = (c) => coverX(c) + 0.09;
  for (const side of [-1, 1]) {
    solid([...ends, 2.5, 5.6, 19.8, 24.3], (c) => {
      const r = round(-c), xi = railIn(c), xo = railX(c), low = Math.max(at(RAIL_IN, c), -r);
      return [[xi, low], [xo, low], [xo, Math.min(at(RAIL_OUT, c), r)], [xi, Math.min(at(RAIL_RIDGE, c), r)]];
    }, side, ends.length);
    const tilt = Math.atan((RAIL_X[1][1] - RAIL_X[0][1]) / (RAIL_X[1][0] - RAIL_X[0][0]));
    for (const [c, o] of PINS) {
      const e = screwEnd(side * (railX(c) + 0.005), side, W(c, c ? o : -0.35), false, 0, side * tilt);
      steel.push(...e.steel); dark.push(...e.dark);
    }
    // shaded steel beside the short blade, where the gap between the last link and the cover would let daylight through
    const plug = block([[1.1, -1.25], [3.2, -1.05], [3.2, 0.9], [1.55, 0.6], [1.42, 0]], Math.min(side * 4.7, side * 6.4), Math.max(side * 4.7, side * 6.4));
    plug.attributes.color.array.fill(0.4);
    steel.push(plug);
    // dark behind the seam between the rail and the cover
    const under = [[2.9, 0.4], [5.6, 0.6], [19.4, 1.6], [24.0, 2.1], [24.0, 2.35], [21.6, 2.95], [19.4, 3.4], [6, 2.8], [4, 1.5], [2.9, 1.35]];
    const a = (y) => side * (coverX(cOf(y)) - 0.6), b = (y) => side * (coverX(cOf(y)) + 0.5);
    dark.push(block(under, side < 0 ? b : a, side < 0 ? a : b));
  }

  // --- the end piece: cheeks on the 6 o'clock screw, and the block between them that the long blade grows from ---
  // square to the pin all round it, then leaning out to meet the rail
  const cheekX = (c) => 8.0 + 0.7 * Math.max(0, (LONG - 0.75 - c) / 1.45);
  for (const side of [-1, 1]) {
    solid([...ends.map(d => LONG - d), LONG - 0.75, 24.4], (c) => {
      const r = round(c - LONG), t = Math.max(0, (LONG - c) / 2.2), low = Math.max(-1.35, -r);
      return [[5.11, low], [cheekX(c), low], [cheekX(c), Math.min(0.6 + 1.0 * t, r)], [5.11, Math.min(1.35 + 0.55 * t, r)]];
    }, side, ends.length);
    // a floor behind the seam between the rail's tip and this cheek, let into both: shaded steel, since its end shows from
    // the side, under a thin dark sheet that keeps the seam dark from outside
    const floor = [[23.2, 0.2], [25.1, 0.2], [25.1, 1.0], [24.45, 1.5], [24.2, 1.6], [23.2, 1.75]];
    const lo = Math.min(side * 4.8, side * 8.25), hi = Math.max(side * 4.8, side * 8.25), body = block(floor, lo, hi);
    body.attributes.color.array.fill(0.4);
    steel.push(body);
    dark.push(block([[23.2, 1.74], [24.2, 1.59], [24.45, 1.49], [25.1, 0.99], [25.1, 1.03], [24.45, 1.53], [24.2, 1.63], [23.2, 1.78]], lo, hi));
    const e = screwEnd(side * 8.04, side, W(LONG, -0.35), false);
    steel.push(...e.steel); dark.push(...e.dark);
  }
  plate([[24.35, -1.3], [25.05, -1.3], [25.05, 1.85], [24.35, 1.9]], () => 5.3, 0.05);
  dark.push(block([[24.6, -0.5], [25.5, -0.5], [25.5, 0.5], [24.6, 0.5]], -5.15, 5.15));

  // --- the long blade, with the window the cover's catch drops into ---
  const outer = sorted(BLADE), bladeX = (c) => at(sorted([[24.6, 7.2], [15, 6.1], [HINGE, 5.6]]), c);
  const strip = (c0, c1, x0, x1, top, thick, n) => {
    const a = [], b = [];
    for (let i = 0; i <= n; i++) { const c = c0 + (c1 - c0) * i / n, o = top(c); a.push(W(c, o)); b.push(W(c, o - thick)); }
    const g = extrude([...a, ...b.reverse()], 12, { edge: 0.1, x0: (y) => x0(cOf(y)), x1: (y) => x1(cOf(y)), nx: 2 });
    steel.push(dress(g.skin), dress(g.capA), dress(g.capB));
  };
  // a smooth line through the table: the mean of it over a few millimetres
  const eased = (table, w = 2.5) => (c) => { let s = 0; for (let i = -4; i <= 4; i++) s += at(table, c + w * i / 4); return s / 9; };
  // cOf() is true only on the level part; behind the screw the widths barely change, so it serves there too
  const long = eased(outer), hole = 2.6;
  strip(HINGE, 19, (c) => -bladeX(c), bladeX, long, BLADE_T, 44);
  strip(19, 22.4, (c) => -bladeX(c), () => -hole, long, BLADE_T, 5);
  strip(19, 22.4, () => hole, bladeX, long, BLADE_T, 5);
  strip(22.4, 24.7, (c) => -bladeX(c), bladeX, long, BLADE_T, 4);
  // the catch under the cover, standing in that window
  steel.push(block([[19.9, 3.5], [21.5, 3.2], [21.5, -0.3], [20.6, -0.7], [19.9, -0.3]], -hole + 0.3, hole - 0.3));

  // --- the short blade: from the hinge back under the last links, then up to its block below the cover ---
  const short = eased([[HINGE, -1.5], [1.2, -1.5], [3.5, -0.3]], 1.2);
  strip(HINGE, 3.8, () => -4.9, () => 4.9, short, SHORT_T, 26);
  plate([[3.0, 1.7], [3.0, -0.8], [3.3, -1.05], [4.6, -0.95], [4.9, -0.6], [4.9, 2.5]], () => 5.95, 0.06);

  // --- the hinge: a pin through both blades' ends, in a round eye ---
  {
    const [y, z] = W(HINGE, -2.35), roll = (r, x) => dress(lathe([[[0, -x], [r - 0.08, -x]], [[r - 0.08, -x], [r, -x + 0.08]], [[r, -x + 0.08], [r, x - 0.08]], [[r, x - 0.08], [r - 0.08, x]], [[r - 0.08, x], [0, x]]], { segs: 32 }).rotateY(Math.PI / 2).translate(0, y, z));
    steel.push(roll(0.95, 5.6), roll(0.55, 5.85));
  }

  // --- LIFT on the bent facet: read from outside with its head toward the 12 o'clock half ---
  {
    const [a, b] = [FACE[2], FACE[3]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = LIFT.stroke / 2, C = LIFT.cap;
    const pos = [], put = (u, v) => { const s = l / 2 + C / 2 - v; return [LIFT.wide / 2 - u, ...W(a[0] + d[0] * s - d[1] * 0.02, a[1] + d[1] * s + d[0] * 0.02)]; };
    const box = (u0, u1, v0, v1) => { const q = [put(u0, v0), put(u1, v0), put(u1, v1), put(u0, v1)]; pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); };
    const s = 2 * w;
    box(0, s, 0, C); box(s, 1.15, 0, s);                                                          // L
    box(1.95, 1.95 + s, 0, C);                                                                    // I
    box(2.95, 2.95 + s, 0, C); box(2.95 + s, 4.05, C - s, C); box(2.95 + s, 3.9, 0.62, 0.62 + s); // F
    box(4.6, LIFT.wide, C - s, C); box(5.3 - w, 5.3 + w, 0, C - s);                               // T
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    if (g.attributes.normal.getZ(0) > 0) bad.push('LIFT faces the wrist');
    // cut into the metal: the same titanium in shade, with the grain along the bracelet as on the facet
    g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, (_, i) => [pos[3 * i + 1] / BRUSH_TILE, pos[3 * i] / BRUSH_TILE]).flat(), 2));
    steel.push(dress(g, 0.45));
  }

  // --- checks: it spans the loop, and nothing stands in the links it folds under ---
  const far = W(LONG, 0), six = halves[1].pins[halves[1].pins.length - 1];
  if (Math.hypot(far[0] + six[0], far[1] - six[1]) > 0.02) bad.push(`it misses the 6 o'clock screw by ${Math.hypot(far[0] + six[0], far[1] - six[1]).toFixed(2)}`);
  for (let c = HINGE; c <= 0; c += 0.5) if (short(c) > -R - 0.05) { bad.push(`the short blade runs into the links ${(-c).toFixed(1)} mm behind the screw`); break; }
  for (let c = HINGE; c <= 1; c += 0.5) if (long(c) > short(c) - SHORT_T - 0.02) { bad.push(`the two blades meet at ${c}`); break; }

  let triangles = 0;
  for (const [name, list, mat] of [['steel', steel, F.tiAO], ['dark', dark, fillerOf(M)]]) {
    const g = merge(list);
    if (!g) { bad.push(`the ${name} pieces could not be merged`); continue; }
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = `clasp ${name}`;
    mesh.castShadow = mesh.receiveShadow = name === 'steel';
    group.add(mesh); triangles += g.index.count / 3;
  }
  if (triangles > 50000) bad.push(`${triangles} triangles, over 50,000`);
  if (report) { report.clasp = { triangles, failures: bad }; (report.warnings ||= []).push(...bad.map(t => `clasp: ${t}`)); }
  return { group };
}
