// The H08's case: a cushion whose flanks run in one line into the four lugs. Two height fields over the plan make it, deckZ (dims.js) for the
// top and lowZ here for the underside; the flank, the edges, the lugs' inner sides and the end walls are ribbons between the two, all on
// one set of outline points, so neighbors share their edges. Built a quarter at a time, positions and uv in the watch's own signed
// millimetres, so a pattern runs on across the middle lines instead of being mirrored.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, TAU } from '../../kit/geo.js';
import { clothOf } from './case-cloth.js';
import { D, BEZEL_Q, CASE_Q, smoothQuarter, ringOf, deckZ, flankLowZ, lugLowZ } from './dims.js';

const EDGE = 0.07;          // [E] the crisp edges' round: a hair of light on 049430WW00_side_105
const BORE_R17 = 17, FLOOR_Z = 4.9, DRUM_R = 13.35;       // the hollow; [E] the floor just under the dial, the drum just outside the window
// NOT IN DIMS: the underside behind the plate and in the strip between the lugs [E]: the plate's side reaches up past it, to -0.30. On 049427WW00_back_106 the
// lug's underside stands out over that strip in a small step, and comes down to the plate's level where it meets it.
const BASE_Z = -0.38;
// NOT IN DIMS: the lug's spring-bar hole. y [R] back-tt.png, the bars at 105 px of 960 (20.9); height and radius [E]
export const LUG_BORE = { y: 20.9, z: 0.6, r: 0.5, deep: 1.1 };

const lerp = (a, b, t) => a + (b - a) * t, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
const ease = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
export const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** Rows of { p, n, uv (mm, along and across the grain), g (gray) }; every triangle is turned to face its normals. */
export function sheet(rows) {
  const P = [], N = [], U = [], C = [], idx = [], w = rows[0].length;
  for (const r of rows) for (const { p, n, uv = [0, 0], g = 1 } of r) { P.push(...p); N.push(...unit(n)); U.push(uv[0] / BRUSH_TILE, uv[1] / BRUSH_TILE); C.push(g, g, g); }
  const tri = (a, b, c) => {
    const v = (i, k) => P[3 * i + k], e = (i, k) => v(i, k) - v(a, k);
    const m = [e(b, 1) * e(c, 2) - e(b, 2) * e(c, 1), e(b, 2) * e(c, 0) - e(b, 0) * e(c, 2), e(b, 0) * e(c, 1) - e(b, 1) * e(c, 0)];
    if (Math.hypot(...m) < 1e-9) return;
    let s = 0; for (const i of [a, b, c]) for (let k = 0; k < 3; k++) s += m[k] * N[3 * i + k];
    if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) { const k = i * w + j; tri(k, k + w, k + 1); tri(k + w, k + w + 1, k + 1); }
  const geo = new THREE.BufferGeometry();
  for (const [name, A, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(A, n));
  return geo.setIndex(idx);
}

// ---- the plan
/** The outline's quarter with extra points where the inner edges of the sheets need a row (by the y of the edge's inner side). */
const PLATE_IN = 1, holeY = D.plateY - PLATE_IN;
const Q = (() => {
  const q = smoothQuarter(CASE_Q, 76), iy = (p) => p.y - p.ny * EDGE;
  q[0].nx = 1; q[0].ny = 0;
  for (const y of [BORE_R17, holeY, D.endY]) {
    const k = q.findIndex((p) => iy(p) > y), a = q[k - 1], b = q[k], t = (y - iy(a)) / (iy(b) - iy(a)), m = {};
    for (const c of ['x', 'y', 'nx', 'ny', 's']) m[c] = lerp(a[c], b[c], t);
    q.splice(k, 0, m);
  }
  return q.map((p) => ({ ...p, ix: Math.max(D.lugIn, p.x - p.nx * EDGE), iy: iy(p) }));
})();
const along = (key) => (y) => { let i = 0; while (i < Q.length - 2 && Q[i + 1].y < y) i++; const a = Q[i], b = Q[i + 1]; return lerp(a[key], b[key], Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y)))); };
const outX = along('x'), outN = along('nx'), outS = along('s');
const ring = (kx, ky) => ringOf(BEZEL_Q, 40).map((p) => [p.x * kx, p.y * ky]);
const PLATE = ring(D.plateX / D.bezX, D.plateY / D.bezY), BEZEL = ring(1, 1);     // [E] the plate's corners: the bezel's
/** Distance to a closed outline from a point outside it, 0 inside. */
const off = (line) => (x, y) => {
  let d = 99, inside = false;
  for (let i = 0; i < line.length; i++) {
    const [ax, ay] = line[i], [bx, by] = line[(i + 1) % line.length], ux = bx - ax, uy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy)));
    d = Math.min(d, Math.hypot(x - ax - t * ux, y - ay - t * uy));
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside ? 0 : d;
};
const offPlate = off(PLATE), offBezel = off(BEZEL);

/** The underside outside |x| = lugIn: it leaves the flank's lower edge steeply, flattens [R] 049628WW00_back_105, and meets the plate at its level. */
function lowZ(x, y) {
  const a = Math.abs(y), gap = offPlate(Math.abs(x), a), lug = lerp(BASE_Z, lugLowZ(Math.max(14, a)), ease(gap / 2.6));
  const d = Math.max(0, outX(a) - Math.abs(x)) * outN(a), t = Math.min(1, d / Math.min(lerp(1.2, 2.6, ease((a - 6) / 8)), d + gap + 1e-6));     // down before the plate's edge, or light shows between
  return lerp(lug, flankLowZ(a), (1 - t) ** 1.7);
}
const slope = (f, x, y, up) => { const h = 0.02, k = up ? 1 : -1; return [-k * (f(x + h, y) - f(x - h, y)) / (2 * h), -k * (f(x, y + h) - f(x, y - h)) / (2 * h), k]; };

// ---- shade: where another part keeps the light away
const deckGray = (x, y) => 1 - 0.45 * Math.exp(-offBezel(x, y) / 0.35);
const crownGray = (y, z) => 1 - 0.5 * Math.exp(-Math.max(0, Math.hypot(y, z - D.crownZ) - D.crownR + 0.1) / 0.45);
const plateGray = (x, y) => 1 - 0.45 * Math.exp(-offPlate(x, y) / 0.25);

/** One quarter: sx, sy the signs of x and y. `laid`: a composite, cut from a stack of cloth. Gives the top and underside (g), the sides (cut) and the bores. */
function quarter(sx, sy, laid) {
  const g = [], cut = [], at = (x, y, z) => [sx * x, sy * y, z], put = (n) => [sx * n[0], sy * n[1], n[2]];
  // Grain [R] 049628WW00_front_101: lengthwise on the top as on the flank. The cloth's lines lie across on the top, 408396WW00_front_wm_101.
  const flat = (x, y) => (laid ? [sx * x, sy * y] : [sy * y, sx * x]);
  const side = (s, z) => [sy * s, z + 5 * sx];

  // top and underside: each row runs from the hollow, by way of x = lugIn, to the edge
  const field = (f, up, hole, gray, inner) => {
    const IN = 8, OUT = 11, cell = (x, y, z = f(x, y), n = slope(f, x, y, up)) => ({ p: at(x, y, z), n: put(n), uv: flat(x, y), g: gray(x, y) });
    const from = Q.map((p) => (p.iy >= D.endY - 1e-6 ? null : hole(p.iy))), last = Q.findIndex((p) => p.iy >= D.endY - 1e-6);
    g.push(sheet(Q.map((p, i) => { const a = from[i] === null ? D.lugIn : Math.max(D.lugIn, from[i]); return steps(0, 1, OUT).map((t) => cell(lerp(a, p.ix, t * (1.35 - 0.35 * t)), p.iy)); })));
    const rows = Q.slice(0, last + 1).map((p, i) => ({ y: p.iy, a: i === last ? 0 : from[i] })).filter((r) => r.a < D.lugIn);
    g.push(sheet(rows.map(({ y, a }) => steps(0, 1, IN).map((t) => inner(lerp(a, D.lugIn, t), y, cell)))));
  };
  field(deckZ, true, (y) => Math.sqrt(Math.max(0, BORE_R17 ** 2 - y * y)), deckGray, (x, y, cell) => cell(x, y));
  const plateX = (y) => { const k = (D.plateX - PLATE_IN) / D.bezX, v = y * D.bezY / holeY; if (v >= D.bezY - 1e-6) return 0; let x = 0; for (let i = 0; i + 1 < BEZEL.length / 4; i++) if (BEZEL[i][1] <= v && BEZEL[i + 1][1] > v) x = lerp(BEZEL[i][0], BEZEL[i + 1][0], (v - BEZEL[i][1]) / (BEZEL[i + 1][1] - BEZEL[i][1])); return x * k; };
  field(lowZ, false, plateX, plateGray, (x, y, cell) => cell(x, y, BASE_Z, [0, 0, -1]));
  const step = Q.filter((p) => p.iy <= D.endY + 1e-6 && plateX(p.iy) < D.lugIn);
  g.push(sheet(step.map((p) => [BASE_Z, lowZ(D.lugIn, p.iy)].map((z) => ({ p: at(D.lugIn, p.iy, z), n: put([-1, 0, 0]), uv: [sy * p.iy, z], g: 0.6 })))));

  // flank, and the round of its two edges
  const top = Q.map((p) => deckZ(p.ix, p.iy)), bottom = Q.map((p) => lowZ(p.ix, p.iy)), hi = top.map((z) => z - EDGE), lo = bottom.map((z) => z + EDGE);
  const shade = (y, z) => (sx > 0 ? crownGray(y, z) : 1);
  cut.push(sheet(Q.map((p, i) => steps(lo[i], hi[i], 9).map((z) => ({ p: at(p.x, p.y, z), n: put([p.nx, p.ny, 0]), uv: side(p.s, z), g: shade(p.y, z) })))));
  const round = (z0, z1, f, up) => Q.map((p, i) => {
    const n = unit(slope(f, p.ix, p.iy, up));
    return steps(0, Math.PI / 2, 3).map((a) => { const c = Math.cos(a), s = Math.sin(a), x = lerp(p.ix, p.x, c), y = lerp(p.iy, p.y, c); return { p: at(x, y, lerp(z0[i], z1[i], s)), n: put([p.nx * c + n[0] * s, p.ny * c + n[1] * s, n[2] * s]), uv: side(p.s, z0[i] + 0.1 * a), g: shade(y, z0[i]) }; });
  });
  const crease = round(hi, top, deckZ, true), foot = round(lo, bottom, lowZ, false);
  cut.push(sheet(crease), sheet(foot));

  // the lug's inner side, with the hole for the bar
  const first = Q.findIndex((p) => p.iy >= D.endY - 1e-6), lug = Q.slice(first).map((p) => p.iy), end = Q.length - 1, last = (rows) => rows[end].map((c) => [Math.abs(c.p[1]), c.p[2]]);
  const loop = [...lug.map((y) => [y, deckZ(D.lugIn, y)]), ...last(crease).slice(0, -1).reverse(), ...last(foot).slice(0, -1), ...lug.slice().reverse().map((y) => [y, lowZ(D.lugIn, y)])];
  const bore = steps(0, TAU, 24).slice(0, -1).map((a) => [LUG_BORE.y + LUG_BORE.r * Math.cos(a), LUG_BORE.z + LUG_BORE.r * Math.sin(a)]);
  const all = [...loop, ...bore], v2 = (l) => l.map((p) => new THREE.Vector2(...p)), tris = THREE.ShapeUtils.triangulateShape(v2(loop), [v2(bore)]);
  for (const t of tris) { const c = t.map((i) => ({ p: at(D.lugIn, ...all[i]), n: put([-1, 0, 0]), uv: [sy * all[i][0], all[i][1]], g: 0.75 })); cut.push(sheet([[c[0], c[1]], [c[2], c[2]]])); }

  // the end wall between the lugs
  cut.push(sheet(steps(0, D.lugIn, 10).map((x) => steps(0, 1, 4).map((t) => { const z = lerp(BASE_Z, deckZ(x, D.endY), t); return { p: at(x, D.endY, z), n: put([0, 1, 0]), uv: [sx * x, z], g: lerp(0.5, 0.95, t * t) }; }))));

  const dark = [], tube = (pt, n) => steps(0, TAU, 24).map((a) => [0, LUG_BORE.deep].map((d) => ({ p: pt(LUG_BORE.r, a, d), n: n(a) })));
  dark.push(sheet(tube((r, a, d) => at(D.lugIn + d, LUG_BORE.y + r * Math.cos(a), LUG_BORE.z + r * Math.sin(a)), (a) => put([0, -Math.cos(a), -Math.sin(a)]))));
  dark.push(sheet(steps(0, TAU, 24).map((a) => [LUG_BORE.r, 0].map((r) => ({ p: at(D.lugIn + LUG_BORE.deep, LUG_BORE.y + r * Math.cos(a), LUG_BORE.z + r * Math.sin(a)), n: put([-1, 0, 0]) })))));
  return { g, cut, dark };
}

export function buildCase({ F, look, report }) {
  const group = new THREE.Group(), metal = F.metals[look.shell].satinAO, cloth = clothOf(look.shell, metal);
  const four = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => quarter(sx, sy, !!cloth));
  // inside, out of sight but for what little shows past the bezel and round the movement: wall, floor under the dial, drum behind the plate
  const turn = (run, n) => sheet(steps(0, TAU, 96).map((a) => run.map(([r, z]) => ({ p: [r * Math.cos(a), r * Math.sin(a), z], n: [n[0] * Math.cos(a), n[0] * Math.sin(a), n[1]] }))));
  const hollow = [turn([[BORE_R17, FLOOR_Z], [BORE_R17, 6.4]], [-1, 0]), turn([[DRUM_R, FLOOR_Z], [BORE_R17, FLOOR_Z]], [0, 1]), turn([[DRUM_R, -0.6], [DRUM_R, FLOOR_Z]], [-1, 0])];
  const add = (list, material, name) => { const m = new THREE.Mesh(mergeGeometries(list, false), material); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  if (cloth) { add(four.flatMap((q) => q.g), cloth.top, 'case shell'); add(four.flatMap((q) => q.cut), cloth.edge, 'case sides'); }
  else add(four.flatMap((q) => [...q.g, ...q.cut]), metal, 'case shell');
  add([...hollow, ...four.flatMap((q) => q.dark)], F.shadow, 'case hollow');
  for (const m of group.children) if (m.geometry.attributes.position.array.some((v) => !Number.isFinite(v))) report.warnings.push(`case: ${m.name} has points that are not numbers`);
  return { group };
}
