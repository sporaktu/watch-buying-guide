// The Land-Dweller's dial: a plate cut into lying hexagons with a groove between them, two plain fields that carry the print, the raised ring
// with the minute marks, eight lumed batons, the open 6 and 9, the coronet, the framed date window with its disc, and the plain polished rehaut.
//
// Read on N, Rolex's bare dials (127334, 127234 and 127336-0001, seen almost square on), and checked on F, its front pictures. Each bare dial's own
// scale was fitted to its 113 marks (0.12 px off on average) and set in mm by the marks' outer ends on F: 27.07 px a mm on the 40's, 30.40 on the
// 36's. The hexagons are a lattice fitted by least squares to all of the dial that nothing covers. What the pictures show close up:
//   - the cut is real relief: cells and fields are one height, the groove between them lower, and every edge catches the light;
//   - the groove's floor is turned in fine circles round the dial's middle, 0.05 mm apart, so it lights up in two fans that swing as the watch
//     turns: on F at half past one and half past seven, pale on the ice blue where the rest is dark;
//   - no ROLEX is engraved on the rehaut: the dots that Rolex's front shows on it are the minute marks, mirrored.
// The colors are Rolex's own, named as they must be seen; families/rolex-sunray.js works back from them to the light that has to be sent.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, arc, insetPoly, lathe, merge, polyArea, roundPoly, xform } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { relief } from '../../kit/gems.js';
import { SENT, DAY, seenPlate, sent } from '../rolex-sunray.js';
import { coronet, drawCoronet } from '../datejust/coronet.js';
import { sans, serif } from '../oyster-perpetual/print.js';
import { fit, twin } from './finish.js';

// ---------------------------------------------------------------------------------------------------------------- outlines, in plain numbers
/** What is left of polygon p outside polygon q, both anticlockwise: a list of outlines. Their corners must not lie on one another's edges. */
function minus(p, q) {
  const inside = (l, [x, y]) => { let odd = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) odd = !odd; return odd; };
  const cuts = [];
  p.forEach((a, i) => q.forEach((c, j) => {
    const b = p[(i + 1) % p.length], d = q[(j + 1) % q.length], rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], k = rx * sy - ry * sx;
    if (Math.abs(k) < 1e-12) return;
    const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / k;
    if (t > 0 && t < 1 && u > 0 && u < 1) cuts.push({ at: [a[0] + t * rx, a[1] + t * ry], i, t, j, u, leaves: k > 0 });      // leaves: p goes out of q here
  }));
  if (!cuts.length) return inside(q, p[0]) ? [] : [p];
  const onP = [...cuts].sort((a, b) => a.i - b.i || a.t - b.t), onQ = [...cuts].sort((a, b) => a.j - b.j || a.u - b.u), out = [], done = new Set();
  for (const start of onP) {
    if (!start.leaves || done.has(start)) continue;
    const ring = [];
    for (let c = start; !done.has(c);) {
      done.add(c); ring.push(c.at);
      const back = onP[(onP.indexOf(c) + 1) % onP.length];                 // along p, to where it goes into q
      for (let i = c.i, first = true; i !== back.i || (first && back.t < c.t); first = false) { i = (i + 1) % p.length; ring.push(p[i]); }
      ring.push(back.at);
      const next = onQ[(onQ.indexOf(back) + onQ.length - 1) % onQ.length];   // then backward along q, to where p comes out again
      for (let j = back.j, first = true; j !== next.j || (first && next.u > back.u); first = false) { ring.push(q[j]); j = (j + q.length - 1) % q.length; }
      c = next;
    }
    out.push(ring);
  }
  return out;
}
/** What of polygon p lies within r of the middle; the round edge as points two degrees apart. */
function within(p, r, step = 2) {
  let l = p;
  if (p.every(([x, y]) => Math.hypot(x, y) < r * 0.9998)) return p;
  for (let k = 0; k < 360; k += step) {
    const c = Math.cos(k * DEG), s = Math.sin(k * DEG), far = ([x, y]) => x * c + y * s - r, out = [];
    l.forEach((a, i) => { const b = l[(i + 1) % l.length], fa = far(a), fb = far(b); if (fa <= 0) out.push(a); if ((fa < 0) !== (fb < 0) && fa !== fb) { const t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } });
    l = out;
    if (l.length < 3) return [];
  }
  return l.filter((a, i) => { const b = l[(i + 1) % l.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-4; });
}
/** The same outline with a point at least every `far` mm. */
const dense = (l, far) => l.flatMap((a, i) => { const b = l[(i + 1) % l.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / far)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
const box = (x, y, hx, hy) => [[x - hx, y - hy], [x + hx, y - hy], [x + hx, y + hy], [x - hx, y + hy]];

/** Collects triangles, each corner with its own normal; corners anticlockwise as seen from outside. `place` gives a point's place on the picture that is laid on it; without one, mm. */
export function mesher(place = (x, y) => [x / 9, y / 9]) {
  const P = [], N = [];
  const tri = (a, b, c, na, nb = na, nc = na) => { for (const [p, n] of [[a, na], [b, nb], [c, nc]]) { const l = Math.hypot(...n); P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); } };
  const flat = (l, z, holes = []) => {
    const all = [l, ...holes].flat();
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(l.map((p) => new THREE.Vector2(...p)), holes.map((h) => h.map((p) => new THREE.Vector2(...p))))) {
      const [p, q, r] = [all[a], all[b], all[c]], up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
      tri([...p, z], [...(up ? q : r), z], [...(up ? r : q), z], [0, 0, 1]);
    }
  };
  /** A triangle turned to face the way its normals point. */
  const put = (a, b, c, na, nb, nc) => {
    const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]), n = [0, 1, 2].map((k) => na[k] + nb[k] + nc[k]);
    const same = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] >= 0;
    if (same) tri(a, b, c, na, nb, nc); else tri(a, c, b, na, nc, nb);
  };
  /** A band between two outlines, point for point: a at za, b at zb. lean: the normal's upward share; out -1 for a band that faces inward. Side by side and flat, or `soft` round the corners. */
  const band = (a, za, b, zb, lean, out = 1, soft = false) => {
    const n = a.length, side = (i) => { const p = a[i], q = a[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [out * (q[1] - p[1]) / l, -out * (q[0] - p[0]) / l]; };
    const s = a.map((_, i) => side(i)), up = lean / Math.sqrt(Math.max(1e-9, 1 - lean * lean));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, h = (n + i - 1) % n;
      const at = (k, m) => (soft && s[k][0] * s[m][0] + s[k][1] * s[m][1] > 0.7 ? [s[k][0] + s[m][0], s[k][1] + s[m][1]] : s[i]), full = ([x, y]) => { const l = Math.hypot(x, y); return [x / l, y / l, up]; };
      const ni = full(at(h, i)), nj = full(at(i, j)), A = [...a[i], za], B = [...a[j], za], C = [...b[j], zb], E = [...b[i], zb];
      put(A, B, C, ni, nj, nj); put(A, C, E, ni, nj, ni);
    }
  };
  return {
    tri, flat, band,
    geometry() {
      const g = new THREE.BufferGeometry(), uv = new Float32Array(P.length / 3 * 2);
      for (let i = 0; i < P.length / 3; i++) { [uv[2 * i], uv[2 * i + 1]] = place(P[3 * i], P[3 * i + 1]); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      return g;
    },
  };
}

/** relief() of kit/gems.js, which draws a face's tone by the direction it mirrors, carried into the display case. There it steps back for the case's own lamps, and small
 *  flat tops, facets and lume all came out one cream white, or black where a face mirrors the dark round the case. So the light they send is weighed by the same tones and
 *  gives up some of its color, and it never falls below `least` of what the key lamp gives, which night dims. */
export function toned(metal, look) {
  const m = twin(metal), key = metal.customProgramCacheKey(), { least = 0.35, gray = 0.6 } = look;
  m.onBeforeCompile = (s, renderer) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        #if defined( USE_ENVMAP ) && NUM_DIR_LIGHTS > 0
        {
          const vec3 LUM = vec3( 0.2126, 0.7152, 0.0722 );
          float cased = 1.0 - drawn / ${look.share.toFixed(3)}, tone = cutRoom( reflect( - inverseTransformDirection( geometryViewDir, viewMatrix ), normalize( vCut ) ) );
          vec3 plain = diffuseColor.rgb * dot( outgoingLight, LUM ) / max( dot( diffuseColor.rgb, LUM ), 1e-3 );
          vec3 weighed = max( mix( outgoingLight, plain, ${gray.toFixed(2)} ) * tone, diffuseColor.rgb * min( directionalLights[ 0 ].color.g / 2.0, 1.0 ) * ( 0.07 + ${least.toFixed(2)} * tone ) );
          outgoingLight = mix( outgoingLight, weighed, cased );
        }
        #endif
        #include <opaque_fragment>`);
    metal.onBeforeCompile.call(m, s, renderer);        // the metal's color comes last: gold is a curve over the finished steel
  };
  m.customProgramCacheKey = () => `${key}|toned ${least} ${gray}`;
  return relief(m, look);
}

// ------------------------------------------------------------------------------------------------------------------------------- the two dials
// As seen on F, 0 to 255: the groove's floor out of its fans and in them, cells, ring, the cells' bevels that turn from the light and to it, the bevel
// inside the ring at its darkest and its palest, the window's frame from its darkest side to its palest, the print. `shine`: how far the cells' tone goes from one side of the dial to the other,
// and in the rays of their brushing.
const FACES = {
  white: { dark: '#e1dfde', pale: '#f0efef', cell: '#f8f8f8', ring: '#f4f4f4', shade: '#d3d1d0', light: '#f8f8f8', step: ['#c9c8c8', '#ececec'], frame: ['#c1c1c1', '#efefef'], print: '#141414', shine: [0.05, 0.02], grain: 0.018 },
  ice: { dark: '#93b7c4', pale: '#e5ecef', cell: '#c7d8de', ring: '#c5d5da', shade: '#7aa7b7', light: '#dbe8ec', step: ['#86a7b3', '#d3e2e7'], frame: ['#85abb7', '#b6cdd5'], print: '#10262b', shine: [0.2, 0.16], grain: 0.045 },
};

/** The part file for one size of the Land-Dweller (size.js). */
export default (size) => {
  const { D } = size;

  // ------------------------------------------------------------------------------------------------------------ figures: the 40's, and the 36's own
  // NOT IN DIMS: the lattice [R, N]: from column to column, from cell to cell in a column (every other column half a cell lower, the middle one with a
  // cell on the dial's middle), half a cell to its points, half its level side, half its height; how far out the cells reach.
  const CELL = size.own('dial', 'CELL', { dx: 3.112, dy: 1.981, point: 1.702, level: 0.941, high: 0.796 });
  // NOT IN DIMS: the ring's inner edge, and the foot of the bevel inside it, where the cells end [R, N].
  const RING = size.own('dial', 'RING', { inner: D.ringR0, foot: 14.18 });
  // NOT IN DIMS: the plain fields [R, N]. Upper: half widths of its narrow and its wide part, then top, step and foot. Lower: half width, top, foot. gap: the groove round them.
  const FIELD = size.own('dial', 'FIELD', { upper: [3.428, 5.24, 8.68, 7.368, 5.174], lower: [4.765, -5.116, -6.764], gap: 0.285 });
  // NOT IN DIMS: the marks [R, N]: inner ends of the long and the short ones, their outer ends, widths; and at 6, where the words stand: ends of the thick mark and of its two neighbors.
  const MARK = size.own('dial', 'MARK', { long: 14.86, short: 15.33, out: 15.96, five: 0.212, thin: 0.092, six: [14.897, 15.34], beside: [14.906, 15.451] });
  // NOT IN DIMS: the print: each letter's left and right edge, mm [R, N].
  const NAME = size.own('dial', 'NAME', { y: 7.472, cap: 0.922, at: [-3.026, -1.919, -1.686, -0.669, -0.37, 0.528, 0.755, 1.752, 1.925, 3.03] });
  const LINES = size.own('dial', 'LINES', [
    { text: 'oYSTERPERPETUAL', y: 6.472, cap: 0.622, w: 0.115, at: [-4.981, -4.428, -4.373, -3.809, -3.692, -3.143, -3.024, -2.519, -2.393, -1.89, -1.736, -1.185, -0.755, -0.18, -0.109, 0.378, 0.54, 1.099, 1.216, 1.799, 1.878, 2.365, 2.48, 2.988, 3.099, 3.655, 3.768, 4.401, 4.536, 4.98] },
    { text: 'LAND-DWELLER', y: 5.416, cap: 0.688, w: 0.12, at: [-4.087, -3.623, -3.547, -2.877, -2.775, -2.148, -1.999, -1.402, -1.216, -0.885, -0.689, -0.101, -0.087, 0.853, 0.95, 1.494, 1.608, 2.071, 2.179, 2.632, 2.751, 3.291, 3.4, 4.069] },
    { text: 'SUPERLATIVECHRONOMETER', y: -5.931, cap: 0.547, w: 0.078, at: [-4.468, -4.15, -4.069, -3.738, -3.632, -3.321, -3.223, -2.946, -2.812, -2.506, -2.402, -2.148, -2.069, -1.699, -1.668, -1.377, -1.286, -1.211, -1.129, -0.774, -0.675, -0.404,
      -0.087, 0.22, 0.333, 0.668, 0.77, 1.076, 1.175, 1.489, 1.611, 1.937, 2.059, 2.365, 2.473, 2.857, 2.958, 3.248, 3.356, 3.641, 3.733, 4.014, 4.147, 4.465] },
    { text: 'OFFICIALLYCERTIFIED', y: -6.656, cap: 0.541, w: 0.078, at: [-3.438, -3.107, -3.001, -2.737, -2.594, -2.334, -2.214, -2.138, -2.038, -1.731, -1.62, -1.551, -1.442, -1.075, -0.986, -0.73, -0.63, -0.374, -0.306, 0.003,
      0.296, 0.601, 0.713, 0.998, 1.129, 1.439, 1.53, 1.805, 1.913, 1.972, 2.1, 2.365, 2.496, 2.573, 2.694, 2.96, 3.105, 3.433] },
  ]);
  // NOT IN DIMS: SWISS MADE along the circle r, feet outward, edges in mm toward 3 o'clock; the small coronet between the words: its middle, height and stretch [R, N].
  const EDGE = size.own('dial', 'EDGE', { text: 'SWISSMADE', r: 15.8, foot: 15.955, cap: 0.315, w: 0.066, at: [-2.52, -2.14, -2.08, -1.55, -1.47, -1.4, -1.3, -0.92, -0.84, -0.45, 0.49, 0.98, 1.08, 1.55, 1.66, 2.1, 2.2, 2.57], crest: [15.752, 0.5, 1.13] });
  // NOT IN DIMS: the batons [R, N]: inner and outer end, half the width, the width of each long facet, half the lume.
  const BATON = size.own('dial', 'BATON', { r0: 9.865, r1: 13.945, half: 0.655, facet: 0.27, lume: 0.3 });
  // NOT IN DIMS: the 6, seen from its own middle; the 9 is the same turned half round [R, N, the mean of both]. Half width and half height over all; where its upper bar ends, that bar's lower
  // edge; the inside: left, right and foot; the inner bar: its end, foot and top; the metal's width; corners outside and inside. Then the middles of the 6 and the 9.
  const OPEN = size.own('dial', 'OPEN', { w: 1.885, h: 1.6, end: 1.552, bar: 1.004, left: -1.0, right: 1.006, foot: -1.005, tongue: [-0.655, -0.28, 0.39], metal: 0.175, round: [0.52, 0.2], six: [0.04, -12.06], nine: [-11.8, 0] });
  // NOT IN DIMS: the coronet on the dial [R, N]: the middle of its height, its height, and how much wider it is than the Datejust's; and how far its foot stands out under it.
  const CREST = size.own('dial', 'CREST', { y: 11.79, h: 3.675, wide: 1.045, foot: 0.16 });
  // NOT IN DIMS: the date window [R, N]: its middle, the frame's half sides and those of the opening, and how far the upright sides bow out. The figures' height and stretch, pen across and level, gap [R, F through the lens].
  const WINDOW = size.own('dial', 'WINDOW', { x: 10.5, out: [1.829, 1.331], open: [1.445, 0.906], bow: [0.066, 0.03] });
  const FIGURE = size.own('dial', 'FIGURE', { h: 1.228, wide: 0.952, pv: 0.18, ph: 0.155, gap: 0.1 });

  const HALF = D.ringR1 + 0.25;             // half the painted canvas, mm
  const DEEP = 0.09;                        // [E] the cut: from the cells' top to the groove's floor
  const EDGED = 0.05;                       // [R, F and N: 1.5 px] the bevel round every cell
  const FLOOR = D.dialZ - DEEP, DISC_Z = D.dialZ - 0.35, UNDER = D.dialZ - 0.55;
  const HOURS = [1, 2, 4, 5, 7, 8, 10, 11];

  // --------------------------------------------------------------------------------------------------------------------------- the plan of it all
  /** The honeycomb: { cells, fields }, outlines in mm. A cell gives way to the fields and the groove round them, to the ring, to the window and to the post of the hands. */
  function layout() {
    const [a, b, top, step, foot] = FIELD.upper, [c, high, low] = FIELD.lower, g = FIELD.gap;
    const stepped = (o) => [[-b - o, foot - o], [b + o, foot - o], [b + o, step + o], [a + o, step + o], [a + o, top + o], [-a - o, top + o], [-a - o, step + o], [-b - o, step + o]];
    const lower = (o) => [[-c - o, low - o], [c + o, low - o], [c + o, high + o], [-c - o, high + o]];
    const post = Array.from({ length: 48 }, (_, i) => [1.05 * Math.cos(TAU * (i + 0.5) / 48), 1.05 * Math.sin(TAU * (i + 0.5) / 48)]);
    const shut = [stepped(g), lower(g), post, box(WINDOW.x, 0.0003, WINDOW.out[0] - 0.12, WINDOW.out[1] - 0.12)], cells = [];
    const { dx, dy, point, level, high: h } = CELL, reach = RING.foot + 0.01;
    for (let i = -6; i <= 6; i++) for (let j = -9; j <= 9; j++) {
      const x = i * dx, y = (j + (i % 2 ? 0.5 : 0)) * dy;
      if (Math.hypot(Math.max(0, Math.abs(x) - point), Math.max(0, Math.abs(y) - h)) > reach) continue;
      let left = [[[x - point, y], [x - level, y - h], [x + level, y - h], [x + point, y], [x + level, y + h], [x - level, y + h]]];
      for (const q of shut) left = left.flatMap((p) => minus(p, q));
      cells.push(...left.map((p) => within(p, reach)).filter((p) => p.length > 2 && polyArea(p) > 0.03));
    }
    return { cells, fields: [stepped(0), lower(0)] };
  }
  /** The outline of the 6 round its own middle, or of its lume. Its sides bow out a little [R, N]. */
  function openSix() {
    const { w, h, end, bar, left, right, foot, tongue: [tx, t0, t1], round: [r, s] } = OPEN;
    const l = roundPoly([[end, h, 0.06], [-w, h, r], [-w, -h, r], [w, -h, r], [w, t1, r], [tx, t1, 0.06], [tx, t0, 0.06], [right, t0, s + 0.02], [right, foot, s], [left, foot, s], [left, bar, s], [end, bar, 0.06]], 0.2, 7);
    return dense(l, 0.25).map(([x, y]) => [x + 0.02 * (x / w) * (1 - (y / h) ** 2), y + 0.035 * (y / h) * (1 - (x / w) ** 2)]);
  }
  /** The window's frame: outer and inner outline, point for point. */
  function frame() {
    const side = ([hx, hy], bow, r) => {
      const l = roundPoly(box(0, 0, hx, hy), r, 4), out = [];
      l.forEach((p, i) => { const q = l[(i + 1) % l.length], n = Math.abs(q[1] - p[1]) > hy ? 8 : 1; for (let k = 0; k < n; k++) { const y = p[1] + (q[1] - p[1]) * k / n; out.push([WINDOW.x + p[0] + Math.sign(p[0]) * bow * (1 - (y / hy) ** 2), y]); } });
      return out;
    };
    return { outer: side(WINDOW.out, WINDOW.bow[0], 0.05), inner: side(WINDOW.open, WINDOW.bow[1], 0.09) };
  }

  // --------------------------------------------------------------------------------------------------------------------------------------- paint
  /** Everything printed, in the fill and line color that is set. */
  function paintPrint(x) {
    for (let k = 0; k < 120; k++) {
      if (k === 57 || k === 59 || k === 61 || k === 63) continue;        // where the words and the coronet stand [R, N]
      const six = k === 60, near = k === 58 || k === 62, five = k % 10 === 0, [a, b] = six ? MARK.six : near ? MARK.beside : [k % 2 ? MARK.short : MARK.long, MARK.out];
      onCircle(x, 0, 3 * k, () => { x.beginPath(); if (five) x.roundRect(-MARK.five / 2, a, MARK.five, b - a, 0.02); else x.roundRect(-MARK.thin / 2, a, MARK.thin, b - a, MARK.thin / 2); x.fill(); });
    }
    [...'ROLEX'].forEach((ch, i) => serif(x, ch, NAME.at[2 * i], NAME.at[2 * i + 1], NAME.y, NAME.cap));
    for (const L of LINES) [...L.text].forEach((ch, i) => {
      const [a, b] = [L.at[2 * i], L.at[2 * i + 1]];
      if (ch === '-') { x.beginPath(); x.roundRect(a, L.y + L.cap * 0.44 - L.w / 2, b - a, L.w, L.w * 0.35); x.fill(); } else sans(x, ch, a, b, L.y, L.cap, L.w);
    });
    [...EDGE.text].forEach((ch, i) => {
      const a = EDGE.at[2 * i], b = EDGE.at[2 * i + 1];
      x.save(); x.rotate((a + b) / 2 / EDGE.r); x.translate(0, -EDGE.foot); sans(x, ch, (a - b) / 2, (b - a) / 2, 0, EDGE.cap, EDGE.w); x.restore();
    });
    x.save(); x.translate(0, -EDGE.crest[0]); x.scale(EDGE.crest[2], 1); drawCoronet(x, 0, 0, EDGE.crest[1]); x.restore();
  }
  const trace = (x, l) => { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); };
  /** The plan for the shader, one thing to a channel, 255 for none of it: red the print, green the shade round what stands on the dial. */
  function paintPlan(px) {
    const { c, x, k } = mmCanvas(px, HALF);
    x.fillStyle = '#fff'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    x.globalCompositeOperation = 'multiply';
    const six = openSix(), at = ([mx, my], turn) => six.map(([a, b]) => [mx + turn * a, my + turn * b]), numerals = [at(OPEN.six, 1), at(OPEN.nine, -1)];
    for (const [blur, dy, alpha] of [[0.12, 0.02, 0.5], [0.4, 0.13, 0.26]]) {       // [E] a tight shade and a wide one a little below, as on F
      x.save();
      x.shadowColor = `rgba(255,0,255,${alpha})`; x.shadowBlur = blur * k; x.shadowOffsetY = dy * k; x.fillStyle = '#ff00ff';
      for (const h of HOURS) onCircle(x, 0, h * 30, () => x.fillRect(-BATON.half + 0.02, BATON.r0 + 0.02, 2 * BATON.half - 0.04, BATON.r1 - BATON.r0 - 0.04));
      for (const l of numerals) { trace(x, l); x.fill(); }
      x.save(); x.translate(0, CREST.y); x.scale(CREST.wide, 1); drawCoronet(x, 0, 0, CREST.h); x.restore();
      x.restore();
    }
    // the hole for the hands' post, and the corner at the foot of the rehaut
    x.fillStyle = '#ff30ff'; x.beginPath(); x.arc(0, 0, 1.05, 0, TAU); x.fill();
    const rim = x.createRadialGradient(0, 0, D.ringR1 - 0.4, 0, 0, D.ringR1);
    rim.addColorStop(0, 'rgba(255,0,255,0)'); rim.addColorStop(0.6, 'rgba(255,0,255,0.02)'); rim.addColorStop(1, 'rgba(255,0,255,0.1)');
    x.fillStyle = rim; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    x.fillStyle = x.strokeStyle = '#00ffff';
    paintPrint(x);
    return c;
  }

  // -------------------------------------------------------------------------------------------------------------------------------------- shapes
  const circle = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(TAU * i / n), r * Math.sin(TAU * i / n)]);

  /** The plate in two parts: `floor`, the turned ground of the grooves, and `top`, all that stands on it: cells, fields, the ring and the window's frame. */
  function plate(plan) {
    const sheet = (x, y) => [0.5 + x / (2 * HALF), 0.5 + y / (2 * HALF)], floor = mesher(sheet), top = mesher(sheet), z = D.dialZ, { outer, inner } = frame(), ROUND = 240;
    floor.flat(circle(RING.foot + 0.05, ROUND), FLOOR, [inner]);
    for (const l of [...plan.cells, ...plan.fields]) {
      // a sliver narrower than two bevels keeps a smaller one
      let e = EDGED, lid = insetPoly(l, e);
      for (; e > 0.004; e *= 0.6) { lid = insetPoly(l, e); if (polyArea(lid) > 0 && lid.every((p, i) => { const q = lid[(i + 1) % lid.length], a = l[i], b = l[(i + 1) % l.length]; return (q[0] - p[0]) * (b[0] - a[0]) + (q[1] - p[1]) * (b[1] - a[1]) > 0; })) break; }
      if (e <= 0.004) continue;
      top.band(l, FLOOR - 0.02, l, z - EDGED, 0); top.band(l, z - EDGED, lid, z, Math.SQRT1_2); top.flat(lid, z);
    }
    const a = circle(RING.foot, ROUND), b = circle(RING.inner, ROUND), c = circle(HALF - 0.02, ROUND);
    top.band(b, D.ringZ, a, FLOOR - 0.02, 0.5, -1, true);        // the polished bevel inside the ring
    top.band(c, D.ringZ, b, D.ringZ, 1 - 1e-7);
    const high = z + 0.12, low = z - 0.06;                       // [E] the frame stands up from the cells and falls inward to the opening
    top.band(outer, FLOOR - 0.02, outer, high, 0, 1, true); top.band(outer, high, inner, low, 0.92, -1); top.band(inner, low, inner, DISC_Z - 0.03, 0, -1, true);
    return { floor: floor.geometry(), top: top.geometry() };
  }

  /** The batons' metal and lume, and those of the 6 and the 9. A baton is one bar cut to length: two long facets, a narrow strip of flat metal along each, the lume between them from end to end [R, Rolex's close view of the 127336]. */
  function markers() {
    const metal = mesher(), lume = mesher(), top = D.markerTop, foot = D.dialZ - 0.03, { r0, r1, half, facet, lume: w } = BATON, drop = 0.16, bend = top - drop, inner = half - facet;
    for (const h of HOURS) {
      const c = Math.cos(h * 30 * DEG), s = Math.sin(h * 30 * DEG), at = ([a, b, z]) => [a * c + b * s, b * c - a * s, z], turn = ([a, b, z]) => [a * c + b * s, b * c - a * s, z];
      const quad = (m, p, q, r, t, n) => { m.tri(at(p), at(q), at(r), turn(n)); m.tri(at(p), at(r), at(t), turn(n)); };
      for (const e of [1, -1]) {
        const [ya, yb] = e > 0 ? [r0, r1] : [r1, r0];
        quad(metal, [e * half, ya, foot], [e * half, yb, foot], [e * half, yb, bend], [e * half, ya, bend], [e, 0, 0]);
        quad(metal, [e * half, ya, bend], [e * half, yb, bend], [e * inner, yb, top], [e * inner, ya, top], [e * drop, 0, facet]);
        quad(metal, [e * inner, ya, top], [e * inner, yb, top], [e * w, yb, top], [e * w, ya, top], [0, 0, 1]);
        const y = e > 0 ? r1 : r0, x = e, end = [0, e, 0];         // the ends, cut square
        quad(metal, [x * half, y, foot], [-x * half, y, foot], [-x * half, y, bend], [x * half, y, bend], end);
        quad(metal, [x * half, y, bend], [-x * half, y, bend], [-x * inner, y, top], [x * inner, y, top], end);
      }
      quad(lume, [-w - 0.03, r0 + 0.01, top - 0.02], [w + 0.03, r0 + 0.01, top - 0.02], [w + 0.03, r1 - 0.01, top - 0.02], [-w - 0.03, r1 - 0.01, top - 0.02], [0, 0, 1]);      // it runs on a little under the strips
      for (const [y, e] of [[r1, 1], [r0, -1]]) quad(metal, [-w, Math.min(y, y - e * 0.03), top], [w, Math.min(y, y - e * 0.03), top], [w, Math.max(y, y - e * 0.03), top], [-w, Math.max(y, y - e * 0.03), top], [0, 0, 1]);
    }
    const six = openSix(), soft = 0.055;
    for (const [[mx, my], t] of [[OPEN.six, 1], [OPEN.nine, -1]]) {
      const l = six.map(([a, b]) => [mx + t * a, my + t * b]), edge = insetPoly(l, soft), lip = insetPoly(l, OPEN.metal - soft), hole = insetPoly(l, OPEN.metal);
      metal.band(l, foot, l, top - soft, 0, 1, true); metal.band(l, top - soft, edge, top, 0.93, 1, true); metal.band(edge, top, lip, top, 1 - 1e-7);
      metal.band(lip, top, hole, top - 0.05, 0.93, -1, true);
      lume.flat(insetPoly(l, OPEN.metal - 0.004), top - 0.046);
    }
    return { metal: metal.geometry(), lume: lume.geometry() };
  }

  /** The coronet: a flat top with a narrow bevel, a low dome on each ball, and a sloping foot that stands out under the lower half [R, F and N: a thin dark line, then a lip that is pale at its lowest point and black toward its corners]. */
  function crest() {
    const { h, wide, y, foot } = CREST, z = D.dialZ - 0.03, top = D.markerTop - 0.045, { outline: l, hole, balls } = coronet(h, 0, 0, 10), n = l.length, m = mesher(), SOFT = 0.045;
    const lid = insetPoly(l, SOFT), rim = insetPoly(hole, -SOFT);
    m.band(l, z, l, top - 0.05, 0, 1, true); m.band(l, top - 0.05, lid, top, 0.76, 1, true); m.flat(lid, top, [rim]);
    m.band(rim, top, hole, top - 0.05, 0.76, -1, true); m.band(hole, top - 0.05, hole, z, 0, -1, true);
    for (const [cx, cy, rb] of balls) {
      const at = (k, i) => { const q = rb * 0.8 * k / 4, a = TAU * i / 24, t = 0.42 * (k / 4) ** 3; return [[cx + q * Math.cos(a), cy + q * Math.sin(a), top + 0.002 + 0.03 * (1 - (k / 4) ** 3)], [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)]]; };
      for (let k = 0; k < 4; k++) for (let i = 0; i < 24; i++) {
        const [a, na] = at(k, i), [b, nb] = at(k + 1, i), [c, nc] = at(k + 1, i + 1), [d, nd] = at(k, i + 1);
        m.tri(a, b, c, na, nb, nc); if (k) m.tri(a, c, d, na, nc, nd);
      }
    }
    const out = l.map(([px, py], i) => {
      const [ax, ay] = l[(i + n - 1) % n], [bx, by] = l[(i + 1) % n], tx = bx - ax, ty = by - ay, d = Math.hypot(tx, ty) || 1, low = Math.min(1, Math.max(0, (-0.2 * h - py) / (0.25 * h))), w = low > 0 ? foot * low : -0.03;
      return [px + w * ty / d, py - w * tx / d];
    });
    m.band(out, z, l, D.dialZ + 0.1, 0.72, 1, true);
    return xform(m.geometry(), { s: [wide, 1, 1], t: [0, y, 0] });
  }

  /** The rehaut: a plain polished wall, a little hollow, with a rounded lip, and a flange that runs on under the crystal's gasket. Listed from outside to inside. */
  function rehautGeometry() {
    const r0 = D.ringR1, r1 = D.rehautR, z0 = D.ringZ - 0.05, z1 = D.rehautZ, wall = [];
    for (let i = 0; i <= 8; i++) { const t = 1 - i / 8; wall.push([r0 + (r1 - r0) * t + 0.05 * Math.sin(Math.PI * t), z0 + (z1 - 0.05 - z0) * t]); }
    return lathe([[[D.rehautR + 0.3, z1 - 0.02], [r1 + 0.05, z1]], [...arc(r1 + 0.05, z1 - 0.05, 0.05, 90 * DEG, 180 * DEG, 6)], wall], { segs: 240 });
  }

  // ------------------------------------------------------------------------------------------------------------------------------------ the date
  // Rolex's date figures as pen lines in a box 1 by 1, with the width in heights; 2 and 8 follow F's 28, the others the Datejust's [E].
  const S6 = 'M.93 .8C.86 .93 .73 1 .54 1C.18 1 0 .79 0 .45C0 .15 .2 0 .5 0C.8 0 1 .12 1 .31C1 .5 .8 .61 .52 .61C.33 .61 .17 .56 .05 .46';
  const DATE = {
    0: [0.94, 'M.5 1C.84 1 1 .84 1 .5C1 .16 .84 0 .5 0C.16 0 0 .16 0 .5C0 .84 .16 1 .5 1Z'], 1: [0.44, 'M0 .74C.45 .78 .8 .87 .95 1L1 1L1 0'],
    2: [0.884, 'M.02 .61C.03 .86 .2 1 .52 1C.81 1 .98 .88 .98 .71C.98 .51 .8 .44 .5 .33C.2 .22 .02 .18 0 0L1 0L1 .1'],
    3: [0.884, 'M.05 .77C.1 .92 .25 1 .5 1C.78 1 .94 .9 .94 .765C.94 .62 .76 .54 .4 .54C.8 .54 1 .46 1 .28C1 .1 .8 0 .5 0C.22 0 .05 .08 0 .25'],
    4: [0.95, 'M.76 0L.76 1L.7 1L0 .3L0 .25L1 .25'], 5: [0.884, 'M.92 1L.16 1L.09 .48C.22 .59 .36 .63 .52 .63C.82 .63 1 .5 1 .32C1 .12 .8 0 .5 0C.22 0 .05 .08 0 .23'],
    6: [0.92, S6], 7: [0.86, 'M0 1L1 1L1 .97C.72 .7 .45 .4 .32 0'], 9: [0.92, S6],
    8: [0.966, 'M.5 1C.78 1 .93 .9 .93 .77C.93 .63 .78 .53 .5 .53C.22 .53 .07 .63 .07 .77C.07 .9 .22 1 .5 1ZM.5 .53C.82 .53 1 .43 1 .265C1 .1 .82 0 .5 0C.18 0 0 .1 0 .265C0 .43 .18 .53 .5 .53Z'],
  };
  const DISC = { w: 2 * WINDOW.open[0] + 0.5, h: 2 * WINDOW.open[1] + 0.5, ground: '#e6e7e9' };      // [R] F: 240 beside cells of 248
  function paintDate(c, day) {
    const x = c.getContext('2d'), k = c.width / DISC.w, { h, wide, pv, ph, gap } = FIGURE;
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = DISC.ground; x.fillRect(0, 0, c.width, c.height);
    // what the upper and the left side of the window keep from the light [R, F]
    const shade = (x0, y0, x1, y1, a) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(48,46,44,${a})`); g.addColorStop(0.45, `rgba(48,46,44,${a * 0.55})`); g.addColorStop(1, 'rgba(48,46,44,0)'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); };
    const t = k * 0.25;
    shade(0, t, 0, t + 0.3 * k, 0.5); shade(t, 0, t + 0.16 * k, 0, 0.3);
    x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2); x.strokeStyle = '#0b0b0b';
    const set = [...String(day)].map((q) => [q, DATE[q][0] * h * wide, DATE[q][1]]);
    let at = -(set.reduce((s, q) => s + q[1], 0) + gap * (set.length - 1)) / 2;
    for (const [q, w, lines] of set) {
      const p = new Path2D(), x0 = at, a = (w - pv) / pv, d = (h - ph) / ph;
      p.addPath(new Path2D(lines), { a, b: 0, c: 0, d, e: x0 / pv + 0.5, f: -h / 2 / ph + 0.5 });
      x.save();
      if (q === '9') { x.translate(2 * at + w, 0); x.scale(-1, -1); }        // a 6 turned over
      x.scale(pv, ph); x.lineWidth = 1; x.lineCap = 'square'; x.lineJoin = 'miter'; x.miterLimit = 1.6; x.stroke(p);
      x.restore();
      at += w + gap;
    }
  }

  // ------------------------------------------------------------------------------------------------------------------------------------ the light
  const f = (v) => v.toFixed(4);
  const HASH = 'float chance( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 43.7 ); }';
  // The groove's floor. Turned in circles, it lights up along the way half between lamp and eye, on both sides of the middle: this lamp stands at the
  // upper right, so that from where F is seen the fans run to 1:30 and 7:30 [R]. The single lines show from close by and fade before they are finer than a screen dot.
  const TURNED = `uniform vec3 uDark; uniform vec3 uPale; uniform vec3 uCell;
    ${HASH}
    vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
      const vec3 there = vec3( 0.55, 0.65, 0.52 );
      vec2 lean = normalize( eye + vec3( dot( there, vDialX ), dot( there, vDialY ), dot( there, cross( vDialX, vDialY ) ) ) ).xy;
      float line = length( at ) / 0.05, seen = 1.0 - smoothstep( 0.3, 0.8, fwidth( line ) ), own = chance( vec2( floor( line ), 7.0 ) ) - 0.5;
      float along = dot( lean, ray ) / max( length( lean ), 0.12 ), fan = pow( clamp( along * along, 0.0, 1.0 ), 3.0 );
      return mix( uDark, uPale, clamp( fan + 0.25 * seen * own, 0.0, 1.0 ) ) * ( 1.0 + seen * 0.1 * cos( 6.2832 * line ) );
    }`;
  // Cells and fields are satin, brushed in rays; the ring is brushed in circles. The side toward the lamp is a little paler, and as the watch is tipped the whole dial goes from pale to deep.
  const SATIN = `uniform vec3 uCell; uniform vec3 uRing; uniform vec3 uShade; uniform vec3 uLight; uniform vec3 uStep[ 2 ]; uniform vec3 uFrame[ 2 ]; uniform vec2 uShine; uniform float uGrain;
    ${HASH}
    float soft( vec2 p ) { vec2 i = floor( p ), g = fract( p ); g = g * g * ( 3.0 - 2.0 * g ); return mix( mix( chance( i ), chance( i + vec2( 1, 0 ) ), g.x ), mix( chance( i + vec2( 0, 1 ) ), chance( i + vec2( 1, 1 ) ), g.x ), g.y ) - 0.5; }
    vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
      vec2 lean = normalize( eye + lamp ).xy;
      float far = length( at ), side = dot( lean, at ) / ${f(RING.foot)}, toward = dot( lean, ray ) / max( length( lean ), 0.12 ), dot_ = length( fwidth( at ) );
      float turn = atan( at.y, at.x ) * far, stroke = far > ${f(RING.foot)} ? soft( vec2( far / 0.03, turn / 1.6 ) ) : soft( vec2( atan( at.y, at.x ) * 340.0, far / 1.3 ) );
      float grain = uGrain * stroke * ( 1.0 - smoothstep( 0.03, 0.12, dot_ ) );
      if ( far > ${f(RING.foot)} ) return uRing * ( 1.0 + uShine.x * 0.5 * side + uShine.y * 0.5 * ( toward * toward - 0.5 ) + 0.7 * grain );
      return uCell * ( 1.0 + uShine.x * side + uShine.y * ( pow( max( 0.0, 1.0 - toward * toward ), 3.0 ) - 0.3 ) * min( 1.0, far / 5.0 ) + grain );
    }`;
  // The light on the plate, before its tones are laid in: a leaning side is lit like the flat (its tone is named as seen), and the case's edge takes no more than a fifth of the ring's light.
  const EVEN = `{
          const vec3 LUM = vec3( 0.2126, 0.7152, 0.0722 );
          vec3 up = normalize( ( viewMatrix * vec4( dialZ, 0.0 ) ).xyz ), own = vec3( 0.0 ), level = vec3( 0.0 );
          #if NUM_DIR_LIGHTS > 0
            for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) { own += directionalLights[ i ].color * saturate( dot( normal, directionalLights[ i ].direction ) ); level += directionalLights[ i ].color * saturate( dot( up, directionalLights[ i ].direction ) ); }
          #endif
          own = reflectedLight.indirectDiffuse + own * RECIPROCAL_PI * diffuseColor.rgb; level = reflectedLight.indirectDiffuse + level * RECIPROCAL_PI * diffuseColor.rgb;
          outgoingLight *= clamp( dot( level, LUM ) / max( dot( own, LUM ), 1e-4 ), 0.5, 2.5 );
          if ( far > ${f(RING.inner)} ) outgoingLight = max( outgoingLight, 0.8 * level );
        }`;
  // Near white the stage's tone curve squeezes a pattern, and where less light falls (the display case, a hand's shadow) it does not, so there the grooves
  // stood out twice as strong as Rolex shows them, and the ice blue went gray beside its hands. So white is taken as it will be seen in this light, and every tone keeps its share of it.
  const STEADY = `{
          float day = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) / ${DAY}, 1e-3 );
          const vec3 white = vec3( 0.93 );
          tone = shown( sent( shown( sent( white ) * day ) * tone / white ) / day );
        }`;
  // three's Neutral tone curve, as the screen will show a light
  const SHOWN = `vec3 shown( vec3 c ) {
      float low = min( c.r, min( c.g, c.b ) );
      c -= low < 0.08 ? low - 6.25 * low * low : 0.04;
      float top = max( c.r, max( c.g, c.b ) );
      if ( top < 0.76 ) return c;
      float seen = 1.0 - 0.0576 / ( top - 0.52 );
      return mix( vec3( seen ), c * seen / top, 1.0 / ( 0.15 * ( top - seen ) + 1.0 ) );
    }`;
  // The bevels round the cells and inside the ring: pale toward the lamp, dark on the side away from it [R, F]. The four sides of the window's frame: the left one dark, the others pale [R, F and N].
  const SIDES = `{
          vec2 way = normalize( facing.xy + 1e-5 );
          bool framed = abs( at.x - ${f(WINDOW.x)} ) < ${f(WINDOW.out[0] + WINDOW.bow[0] + 0.01)} && abs( at.y ) < ${f(WINDOW.out[1] + 0.01)};
          if ( framed ) tone = mix( tone, facing.z < 0.2 ? uShade : mix( uFrame[ 0 ], uFrame[ 1 ], abs( way.y ) * ( 0.92 - 0.03 * way.y ) + abs( way.x ) * ( 0.42 - 0.42 * way.x ) ), step( facing.z, 0.985 ) );
          else if ( far > ${f(RING.foot - 0.02)} ) tone = mix( tone, mix( uStep[ 1 ], uStep[ 0 ], smoothstep( 0.5, 0.95, dot( way, vec2( 0.8, - 0.6 ) ) ) ), cut );
          else tone = mix( tone, mix( uShade, uLight, smoothstep( - 0.15, 0.75, dot( facing, lamp ) ) ), cut );
        }`;
  // The bezel's edge throws a soft shadow on the ring from 9 to half past 12 [R, F: 218 to 226 there beside 245 on the white ring].
  const RIMMED = `{
          vec3 from = vec3( -0.3135, 0.740, 0.595 );
          from = vec3( dot( from, vDialX ), dot( from, vDialY ), dot( from, dialZ ) );
          tone *= 1.0 - 0.27 * smoothstep( - 0.75, 0.75, length( at + from.xy / max( from.z, 0.25 ) * 1.7 ) - ${f(D.rehautR - 0.1)} );
        }`;
  function groundOf(look, name, glsl) {
    const c = (hex) => ({ value: new THREE.Color(hex) });
    return { name, glsl: `uniform vec3 uInk;\n${SENT}\n${SHOWN}\n${glsl}\n`, uniforms: { uInk: { value: sent(look.print) }, uDark: c(look.dark), uPale: c(look.pale), uCell: c(look.cell), uRing: c(look.ring), uShade: c(look.shade), uLight: c(look.light),
      uFrame: { value: look.frame.map((h) => new THREE.Color(h)) }, uStep: { value: look.step.map((h) => new THREE.Color(h)) }, uShine: { value: new THREE.Vector2(...look.shine) }, uGrain: { value: look.grain } } };
  }
  // seenPlate()'s own shade of the bezel's edge: only the print takes it, the ground has RIMMED
  const RIM = { r: D.rehautR - 0.1, high: 1.7, key: 'vec3( -0.3135, 0.740, 0.595 )', soft: 0.75, ground: 1, ink: 0.7 };
  const seen = (F, map, look, name, glsl, window) => seenPlate(F.lacquer.clone(), { map, ground: groundOf(look, name, glsl), sunray: false, dark: true, half: HALF, dialZ: D.dialZ, rim: RIM, window, key: `land-dweller dial ${name} ${HALF} ${WINDOW.x}` });

  // What the raised metal mirrors, by direction: a face that looks up toward 12 is pale, one that looks down to 6 is all but black, a flat top is a middle gray [R, F and N, all eight batons alike].
  const METAL = 'return mix( mix( 0.06, 1.25, smoothstep( - 0.12, 0.08, d.y ) ) * mix( 0.8, 1.0, smoothstep( - 0.5, 0.5, d.x ) ), 0.66 + 0.36 * d.y, smoothstep( 0.55, 0.72, d.z ) );';
  // The coronet: a pale top, flanks bright toward 11 and black toward 5; what leans straight to 6 is pale [R].
  const CREST_ROOM = 'float side = dot( d.xy, vec2( - 0.34, 0.94 ) ), flank = mix( 0.1, 1.1, smoothstep( - 0.45, 0.4, side ) ) * mix( 0.12, 1.0, smoothstep( - 0.9, - 0.3, d.z ) ); flank = max( flank, 0.95 * smoothstep( 0.72, 0.93, - d.y / max( length( d.xy ), 0.01 ) ) * smoothstep( - 0.35, 0.0, d.z ) ); return mix( flank, 0.98 + 0.2 * side, smoothstep( 0.6, 0.85, d.z ) );';
  // The rehaut is one neutral gray on all three metals, paler at 11 and 12, with two brighter lines round it [R, F: 172 to 200, and 215 to 240 there].
  const WALL_ROOM = 'float up = smoothstep( - 0.2, 0.9, - d.y + 0.35 * d.x ), low = d.z; return mix( 0.8, 1.35, up * up ) * ( 1.0 + 0.35 * smoothstep( - 0.1, 0.05, low ) * ( 1.0 - smoothstep( 0.1, 0.22, low ) ) ) * mix( 0.8, 1.0, smoothstep( - 0.8, - 0.3, low ) );';

  // ------------------------------------------------------------------------------------------------------------------------------------ the build
  async function buildDial({ M, F, renderer, report, model }) {
    const look = FACES[model.dial] || FACES.white, group = new THREE.Group(), began = performance.now();
    group.name = 'dial';
    const add = (g, m, name, cast = false) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = !cast; group.add(o); return o; };
    const texture = (c, color) => { const t = new THREE.CanvasTexture(c); t.anisotropy = M.maxAniso; t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };

    const map = texture(paintPlan(fit(renderer, 4096)), false), painted = performance.now() - began;
    const plan = layout(), { floor, top } = plate(plan);
    add(floor, seen(F, map, look, 'turned', TURNED, [EVEN, RIMMED, STEADY]), 'dial floor');
    add(top, seen(F, map, look, 'satin', SATIN, [EVEN, SIDES, RIMMED, STEADY]), 'dial plate');
    // closed from behind
    const back = add(lathe([[[HALF, D.ringZ - 0.1], [HALF, UNDER]], [[HALF, UNDER], [0, UNDER]]].map((l) => l.map(([r, z]) => [r, z]).reverse()), { segs: 96 }), M.dark, 'dial back');
    back.userData.noLens = true; back.receiveShadow = false;

    const { metal, lume } = markers();
    add(metal, toned(F.facet, { room: METAL, share: 0.9, name: 'markers' }), 'marker frames', true);
    add(lume, F.lume, 'marker lume').receiveShadow = false;
    add(crest(), toned(F.facet, { room: CREST_ROOM, share: 0.8, name: 'crest' }), 'coronet', true);

    const page = document.createElement('canvas');
    page.width = 1024; page.height = Math.round(1024 * DISC.h / DISC.w);
    const dates = texture(page, true), disc = add(new THREE.PlaneGeometry(DISC.w, DISC.h), new THREE.MeshStandardMaterial({ map: dates, roughness: 0.75, metalness: 0 }), 'date disc');
    disc.position.set(WINDOW.x, 0, DISC_Z); disc.userData.plainBeside = DISC.ground;

    const wall = toned(twin(M.rhodium), { room: WALL_ROOM, share: 0.85, name: 'wall', least: 0.72, gray: 0.85 });
    wall.roughness = 0.24;
    add(rehautGeometry(), wall, 'rehaut');

    let day = 0;
    const tick = (date) => { if (date.getDate() === day) return; day = date.getDate(); paintDate(page, day); dates.needsUpdate = true; };
    tick(new Date());

    let triangles = 0, high = -Infinity;
    group.traverse((o) => { if (o.geometry) triangles += (o.geometry.index || o.geometry.attributes.position).count / 3; });
    for (const o of group.children) if (/marker|coronet/.test(o.name)) { o.geometry.computeBoundingBox(); high = Math.max(high, o.geometry.boundingBox.max.z); }
    report.dial = { face: model.dial, triangles, meshes: group.children.length, cells: plan.cells.length, paintMs: Math.round(painted), ms: Math.round(performance.now() - began), top: +high.toFixed(3) };
    if (high > D.hourZ - 0.2) report.warnings.push(`dial: the markers reach ${high.toFixed(3)}, too near the hour hand`);
    return { group, tick };
  }

  return { buildDial, layout, openSix, frame, paintPrint, figures: { BATON, OPEN, CREST, WINDOW, RING, MARK, HALF, HOURS } };
};
