// The Aria's dial: a matt slate plate folded along a crease at every hour, twelve applied markers in sunk pockets, the applied
// logo in a shallow dish, a sunk small seconds with sixty pleats, and copper print. All of it is geometry: print and letters
// are thin outlines laid 0.02 over the surface, so nothing blurs close up. Sizes from dims.js except where marked.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe, merge, arc, roundPoly, insetPoly, polyArea } from '../../kit/geo.js';
import { D } from './dims.js';
import { LOGO } from './logo.js';
import { Soup, clip, triangles, drape, wall, roll, flat, slotShape, markerShape, ridged, turned, grown } from './dial-shapes.js';

// NOT IN DIMS: everything from here to PRINT was measured on the maker's square-on picture (f40.png), whose dial edge is at
// 16.32 as dims has it. dims' own figures come from dial40.png, where the dial's edge stands at 16.7: 1.5 to 2 % too large.
const MARK = { nw: 0.56, hw: 0.915, s0: 12.87, s1: 13.12, y0: 11.72, y1: 15.76 };       // dims: 11.9 to 16.1, 0.65, 0.98
const BAR = [11.98, 15.16, 0.3];                                                        // dims: 12.25 to 15.42, 0.28
const POCKET = { nw: 0.65, hw: 1.07, s0: 12.76, s1: 13.01, y0: 11.62, y1: 16.04 };      // wider at the outer end, as on every picture
const EMBLEM = { y: 8.0, sx: 0.998, sy: 0.963, thin: 0.045 };                           // dims: 8.22; logo.js is traced 0.045 too bold all round
const PRINT = { in: 14.3, out: 15.38, half: 0.055, short: 14.65 };                      // dims: 14.55 to 15.65
const SUB = { tickIn: 3.2, tickOut: 4.2, lip: 0.1, ribIn: 0.9, ribOut: 4.3 };           // dims: 3.3 to 4.3
// estimates: no picture shows a height
const FOLD = { from: 4.5, full: 12.5, deep: 0.12 };       // depth of the hollow between two creases
const PIT = 0.2, LIP = 0.07, DISH = 0.08, RIB = 0.035;    // pocket depth, rounding of its edge, logo dish, half a pleat's height
const PRINT_UP = 0.02, SLOPE = 0.589;                     // print over the surface; fall of the side facets, 30.5 degrees: there one side meets a lamp and the other does not

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const slopeOf = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return 6 * t * (1 - t) / (b - a); };
/** The plate at (x, y): [z, normal]. sector: which twelfth, anticlockwise from 3 o'clock; needed only on a crease itself. */
export function plateAt(x, y, sector = null) {
  const r = Math.hypot(x, y); if (r < 1e-6) return [D.dialZ, [0, 0, 1]];
  let a = Math.atan2(y, x) / (30 * DEG); if (a < 0) a += 12;
  let u = a - (sector ?? Math.floor(a)); if (u > 6) u -= 12; if (u < -6) u += 12; u = Math.min(1, Math.max(0, u));
  const d = FOLD.deep * smooth(FOLD.from, FOLD.full, r), dr = FOLD.deep * slopeOf(FOLD.from, FOLD.full, r);
  const fr = -dr * 4 * u * (1 - u), ft = -d * 4 * (1 - 2 * u) / (30 * DEG) / r, c = x / r, s = y / r;
  const n = [-(fr * c - ft * s), -(fr * s + ft * c), 1], l = Math.hypot(...n);
  return [D.dialZ - d * 4 * u * (1 - u), n.map(v => v / l)];
}
const zAt = (x, y) => plateAt(x, y)[0];
const spin = (poly, deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return poly.map(([x, y]) => [x * c + y * s, -x * s + y * c]); };

/** Round edges of a cut in the plate: quarter turn from the surface down into the hole. at(e): the cut's line moved out by e. */
const lipRows = (at, size, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 90 * DEG; return [at(size * (1 - Math.sin(a))), (x, y) => zAt(x, y) - size * (1 - Math.cos(a)), a]; });

// Letters in cap heights, feet at y = 0: middle lines of strokes, drawn 0.15 wide with cut ends. [R] f40.png
const S = [[0.77, 0.7], [0.75, 0.79], [0.68, 0.87], [0.57, 0.92], [0.42, 0.93], [0.28, 0.9], [0.18, 0.83], [0.15, 0.73], [0.19, 0.63], [0.3, 0.57], [0.44, 0.53], [0.6, 0.49], [0.71, 0.43], [0.76, 0.33], [0.75, 0.22], [0.67, 0.13], [0.55, 0.08], [0.4, 0.07], [0.26, 0.1], [0.15, 0.18], [0.11, 0.31]];
const GLYPH = {
  S: [0.85, [S]], I: [0.16, [[[0.08, 0], [0.08, 1]]]],
  W: [1.24, [[[0.07, 1], [0.34, 0]], [[0.34, 0], [0.62, 1]], [[0.62, 1], [0.9, 0]], [[0.9, 0], [1.17, 1]]]],
  M: [1.08, [[[0.08, 0], [0.08, 1]], [[0.13, 1], [0.54, 0]], [[0.54, 0], [0.95, 1]], [[1, 0], [1, 1]]]],
  A: [0.86, [[[0.07, 0], [0.43, 1]], [[0.43, 1], [0.79, 0]], [[0.2, 0.31], [0.66, 0.31]]]],
  D: [0.84, [[[0.08, 0], [0.08, 1]], [[0.08, 0.925], [0.4, 0.925], [0.55, 0.9], [0.67, 0.82], [0.74, 0.69], [0.76, 0.5], [0.74, 0.31], [0.67, 0.18], [0.55, 0.1], [0.4, 0.075], [0.08, 0.075]]]],
  E: [0.82, [[[0.08, 0], [0.08, 1]], [[0.08, 0.925], [0.8, 0.925]], [[0.08, 0.52], [0.74, 0.52]], [[0.08, 0.075], [0.82, 0.075]]]],
};
// where each letter's left edge stands, mm along the arc from 6 o'clock's radius, clockwise from the front: SWISS left, MADE right
const WORDS = [['S', -4.07], ['W', -3.53], ['I', -2.73], ['S', -2.52], ['S', -1.98], ['M', 1.43], ['A', 2.12], ['D', 2.67], ['E', 3.24]];
const TEXT = { base: 15.44, cap: 0.61, stroke: 0.155 };

/** A line `w` wide with cut ends as triangles: [[a, b, c], ...]. */
function stroke(line, w) {
  const side = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2;
    return [[p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny]];
  });
  return side.slice(1).flatMap((q, i) => { const p = side[i]; return [[p[0], p[1], q[1]], [p[0], q[1], q[0]]]; });
}

/** All the print on the plate: 48 minute ticks and SWISS MADE. */
function print() {
  const s = new Soup(), lay = t => { const e = t.map(p => { const [z, n] = plateAt(...p); return [[...p, z + PRINT_UP], n]; }); s.tri(e[0][0], e[1][0], e[2][0], e[0][1], e[1][1], e[2][1]); };
  for (let m = 0; m < 60; m++) {
    if (m % 5 === 0) continue;
    const out = m > 27 && m < 33 ? PRINT.short : PRINT.out, w = PRINT.half;
    const bar = [[-w, PRINT.in + 0.03], [-w + 0.03, PRINT.in], [w - 0.03, PRINT.in], [w, PRINT.in + 0.03], [w, out - 0.03], [w - 0.03, out], [-w + 0.03, out], [-w, out - 0.03]];
    for (const t of triangles(spin(bar, m * 6))) lay(t);
  }
  for (const [ch, x0] of WORDS) {
    const [w, lines] = GLYPH[ch], mid = x0 + w * TEXT.cap / 2, th = mid / (TEXT.base - TEXT.cap / 2), sn = Math.sin(th), cs = Math.cos(th);
    const put = ([x, y]) => { const u = (x - w / 2) * TEXT.cap, r = TEXT.base - y * TEXT.cap; return [r * sn + u * cs, -r * cs + u * sn]; };
    // the ends of a slanted stroke are cut level with the letter's head and foot
    for (const line of lines) for (const t of stroke(line, TEXT.stroke)) {
      const c = clip(clip(polyArea(t) < 0 ? [t[0], t[2], t[1]] : t, 0, 1, 0), 0, -1, -1);
      for (let i = 1; i + 1 < c.length; i++) lay([put(c[0]), put(c[i]), put(c[i + 1])]);
    }
  }
  return s.geo();
}

/** The sunk small seconds: smooth middle, sixty pleats whose hollows stand on the seconds, a level rim. Centred on (0, 0). */
function subdial() {
  const s = new Soup(6), t = new Soup(), z = D.subFloor, low = z - RIB, { ribIn, ribOut } = SUB, top = ribOut - 0.07;
  const p = (r, k, h) => [r * Math.sin(k * 3 * DEG), r * Math.cos(k * 3 * DEG), h];
  const hAt = r => RIB * (r - ribIn) / (top - ribIn);
  for (let k = 0; k < 120; k += 2) for (const d of [-1, 1]) {
    s.quad(p(ribIn, k, z), p(ribOut, k, low - 0.0007), p(top, k + d, z + RIB), p(ribIn, k + d, z));
    s.tri([0, 0, z], p(ribIn, k, z), p(ribIn, k + d, z), [0, 0, 1]);
  }
  for (let k = 0; k < 120; k += 2) {
    s.tri(p(ribOut, k, low), p(top, k + 1, z + RIB), p(ribOut, k + 2, low));
    const R = D.subR + 0.02;
    s.tri(p(ribOut, k, low), p(ribOut, k + 2, low), p(R, k + 1, low), [0, 0, 1]);
    for (const e of [0, 1]) s.tri(p(ribOut, k + 2 * e, low), p(R, k + e, low), p(R, k + 1 + e, low), [0, 0, 1]);
  }
  // a printed tick lies in a hollow, its two halves on the pleats either side
  for (let h = 0; h < 12; h++) for (const d of [-1, 1]) {
    const w = 0.05, y = (x, r) => z + PRINT_UP + hAt(r) * (2 * Math.abs(x) / (r * Math.tan(3 * DEG)) - 1), q = (x, r) => { const [a, b] = spin([[d * x, r]], h * 30)[0]; return [a, b, y(x, r)]; };
    const a = SUB.tickIn, b = SUB.tickOut;
    t.quad(q(0, a), q(0, b), q(w - 0.02, b), q(w - 0.02, a)); t.quad(q(w - 0.02, a), q(w - 0.02, b), q(w, b - 0.03), q(w, a + 0.03));
  }
  return { floor: s.geo().translate(0, D.subY, 0), ticks: t.geo().translate(0, D.subY, 0) };
}

/** The logo: its raised body, and the outlines of the six-sided dish it stands in. */
function emblem() {
  // logo.js lists the points anticlockwise and gives corner radii for the first half only; the second half is the same upside down
  const all = LOGO.bold, half = all.length / 2, pts = all.map(([x, y]) => [x * EMBLEM.sx, y * EMBLEM.sy + EMBLEM.y]);
  const line = roundPoly(insetPoly(pts, EMBLEM.thin).map(([x, y], i) => [x, y, all[i % half][2] * 0.4]), 0, 4), b = 0.035;
  const inner = insetPoly(line, b), z0 = D.dialZ - DISH - 0.1, z1 = D.dialZ - DISH + 0.25, top = new Soup(BRUSH_TILE / 3), edge = new Soup();
  flat(top, inner, z1);
  wall(edge, line, z0, z1 - b);
  roll(edge, [[line, () => z1 - b, 45 * DEG], [inner, () => z1, 45 * DEG]], 1);
  const hex = [[-0.77, 1.36], [-1.6, 0], [-0.77, -1.36], [0.77, -1.36], [1.6, 0], [0.77, 1.36]].map(([x, y]) => [x, y + EMBLEM.y]);
  // the long sides are cut in 12, so the slope follows the crease that runs under the logo and leaves no crack there
  const cut = poly => poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length], n = Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.5 ? 12 : 1; return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
  const dish = e => cut(roundPoly(grown(hex, e), 0.12 + e, 5));
  return { top: top.geo(), edge: edge.geo(), dish };
}

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group(), own = [], add = (geo, mat, name, cast = false) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };
  const like = (mat, change) => { const m = mat.clone(); change(m); own.push(m); return m; };
  const matt = m => { m.normalMap = F.tooth; m.normalScale = new THREE.Vector2(0.35, 0.35); m.specularIntensity = 0.5; };   // the grain; less sheen at a glancing angle
  const dialMat = like(F.dial, matt), subMat = like(F.sub, matt);
  const pit = like(F.sub, m => { m.color.multiplyScalar(0.16); m.metalness = 0; m.roughness = 0.85; m.specularIntensity = 0.3; });
  const grained = like(F.copper, m => { m.normalMap = M.brushN; m.normalScale = new THREE.Vector2(0.06, 0.06); });

  // the plate, with everything cut out of it
  const logo = emblem(), subLip = e => arc(0, D.subY, D.subR + e, 0, TAU, 120).slice(0, -1);
  const pocket = h => e => spin(markerShape(POCKET, e), h * 30);
  const holes = [subLip(SUB.lip), logo.dish(0.4), ...Array.from({ length: 12 }, (_, h) => pocket(h)(LIP))];
  const plate = new Soup(6), dark = new Soup(6), sector = k => Math.floor(k / 10);
  drape(plate, arc(0, 0, D.dialR, 0, TAU, 240).slice(0, -1), holes, (x, y, k) => plateAt(x, y, sector(k)));
  for (let h = 0; h < 12; h++) {
    roll(plate, lipRows(pocket(h), LIP), -1);
    wall(dark, pocket(h)(0), D.dialZ - PIT, (x, y) => zAt(x, y) - LIP, true);
    flat(dark, pocket(h)(0.01), D.dialZ - PIT);
  }
  roll(plate, lipRows(subLip, SUB.lip), -1);
  wall(dark, subLip(0), D.subFloor - RIB - 0.01, (x, y) => zAt(x, y) - SUB.lip, true);
  // the logo's dish: an S-shaped slope 0.3 wide down to a level floor
  const steps = 8, rows = Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps; return [logo.dish(0.4 - 0.3 * t), (x, y) => zAt(x, y) - DISH * smooth(0, 1, t), Math.atan(DISH * 6 * t * (1 - t) / 0.3)]; });
  roll(plate, rows, -1);
  drape(plate, logo.dish(0.1), [], (x, y, k) => { const [z, n] = plateAt(x, y, sector(k)); return [z - DISH, n]; });
  add(plate.geo(), dialMat, 'dial plate'); add(dark.geo(), pit, 'dial pockets');
  // edge and back of the plate
  add(lathe([[[0, D.dialZ - D.dialThick], [D.dialR - 0.02, D.dialZ - D.dialThick]], [[D.dialR - 0.02, D.dialZ - D.dialThick], [D.dialR - 0.02, D.dialZ - FOLD.deep - 0.01]]], { segs: 240 }), F.sub, 'dial back');

  const sub = subdial();
  add(sub.floor, subMat, 'small seconds');
  add(merge([print(), sub.ticks]), F.print, 'dial print');

  const mk = ridged(markerShape(MARK), { f: MARK.nw + 0.003, z0: D.dialZ - PIT - 0.02, z1: D.markerTop, slope: SLOPE, bar: slotShape(...BAR), sink: 0.035 });
  const twelve = soup => { const g = soup.geo(); return merge(Array.from({ length: 12 }, (_, h) => turned(g, h * 30))); };
  add(merge([twelve(mk.top), logo.top]), grained, 'markers flat', true);
  add(merge([twelve(mk.facets), logo.edge]), F.copperPol, 'markers facets', true);
  add(twelve(mk.lume), F.lume, 'markers lume');

  if (report) {
    const tris = group.children.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
    report.dial = { triangles: Math.round(tris) };
    if (tris > 120000) report.warnings.push(`dial: ${Math.round(tris)} triangles, over 120000`);
    if (POCKET.y1 + LIP > D.dialOpenR) report.warnings.push('dial: the pockets run under the rehaut');
  }
  return { group, dispose() { for (const m of group.children) m.geometry.dispose(); for (const m of own) m.dispose(); } };
}
