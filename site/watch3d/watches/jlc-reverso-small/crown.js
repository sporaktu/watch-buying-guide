// The crown: a drum of 28 pointed teeth, hardly rounded on their crests, cut back in a cone towards the case and rolled over at the outer end; a low
// domed cap with the raised emblem, its two halves parted by a groove; a collar and the stem that runs into the seat in the flank.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly } from '../../kit/geo.js';
import { Skin, span } from './case.js';
import { D as DIMS } from './dims.js';
import { emblemOutline, EMBLEM } from './logo.js';

// The teeth: counted one by one round the whole outline on the crown sides of the Q2608442 and the Q2618541, 14 above and 14 below, and
// again on the outline unrolled about the crown's middle: 27 steps of 12.8 degrees between the first and the last.
const TEETH = DIMS.crownFlutes, FIRST = 88.5;                        // degrees from the back of the watch towards 12: a crest stands next to the top
const R = DIMS.crownR, VALLEY = 2.07, CREST = 0.07;           // front, 89.9 px a mm: 4.52 over the crests; side: the valleys 0.15 to 0.19 deep; [E] the crests' rounding
// front: along the crown, from the case's middle: the valleys begin, the crests begin; the crests roll over, the cap begins; its middle; how far the emblem stands out
const BACK = DIMS.crownX0, BACK_CREST = 10.73, ROLL = 12.05, CAP = DIMS.crownX1, MIDDLE = 12.46, RELIEF = 0.15;
const COLLAR_X = 10.2, COLLAR_R = 1.98, STEM_R = 0.95, STEM_X = 9.6;       // front: the collar's back; [E] the rest
const EMBLEM_W = 3.13, EMBLEM_Y = 0.15, GROOVE = 0.235, BEVEL = 0.035, LINE = 0.07;     // side, 60.6 px a mm in the cap's plane: 760, 36 and 57 px of a four-fold enlargement; [E] the bevel; the dark line round the foot as wide as in the picture

/** The teeth's outline: [y, z, ny, nz, r]; a valley is there twice, once for each flank. Seen from 3 o'clock 12 is up and the back of the watch on the right. */
function teeth() {
  const half = Math.PI / TEETH, vx = VALLEY * Math.sin(half), vy = VALLEY * Math.cos(half), out = [];
  let a = 0, tip = R; for (let i = 0; i < 30; i++) { a = Math.atan2(tip - vy, vx); tip = R + CREST * (1 / Math.cos(a) - 1); }
  const one = [[vx, vy, a], ...span(a, -a, 6).map((t) => [CREST * Math.sin(t), R - CREST + CREST * Math.cos(t), t]), [-vx, vy, -a]];
  for (let k = 0; k < TEETH; k++) {
    const turn = FIRST * Math.PI / 180 - Math.PI / 2 + 2 * half * k, c = Math.cos(turn), s = Math.sin(turn);
    for (const [x, y, t] of one) { const nx = Math.sin(t), ny = Math.cos(t); out.push([x * s + y * c, -(x * c - y * s), nx * s + ny * c, -(nx * c - ny * s), Math.hypot(x, y)]); }
  }
  return out;
}
/** The part of a polygon to the right of x = at. */
const clip = (poly, at) => poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length], p = a[0] - at, q = b[0] - at, out = p >= 0 ? [a] : []; if (p * q < 0) out.push([at, a[1] + (b[1] - a[1]) * p / (p - q)]); return out; });
const dense = (poly, step) => poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });

export async function buildCrown({ F, D, report }) {
  const group = new THREE.Group(); group.name = 'crown';
  const skin = new Skin(), line = teeth(), n = line.length, closed = { closed: true }, high = (r) => Math.max(0, Math.min(1, (r - VALLEY) / (R - VALLEY)));
  const start = (r) => BACK + (BACK_CREST - BACK) * high(r), end = (r) => ROLL + (CAP - ROLL) * Math.sqrt(1 - high(r) ** 2), shade = (r) => 0.45 + 0.55 * high(r) ** 0.7;
  const at = (p, r) => { const l = p[4] / r; return [p[0] / l, p[1] / l]; };
  // --- the drum, its cone towards the case, its rolled outer end
  skin.grid(2, n, (i, j) => { const p = line[j]; return { p: [i ? end(p[4]) : start(p[4]), p[0], p[1]], n: [0, p[2], p[3]], uv: [i, j], shade: shade(p[4]) }; }, closed);
  const cone = [BACK - BACK_CREST, R - VALLEY];
  skin.grid(2, n, (i, j) => { const p = line[j], r = i ? VALLEY - 0.02 : p[4], [y, z] = at(p, r); return { p: [start(r), y, z], n: [-cone[1], y / r * -cone[0], z / r * -cone[0]], uv: [i, j], shade: 0.7 }; }, closed);
  skin.grid(6, n, (i, j) => { const p = line[j], h = high(p[4]) * (1 - i / 5), r = i === 5 ? Math.min(p[4], VALLEY) : VALLEY + (R - VALLEY) * h, [y, z] = at(p, r), out = h / (R - VALLEY), up = Math.sqrt(1 - h * h) / (CAP - ROLL), l = r || 1; return { p: [end(r), y, z], n: [up, out * y / l, out * z / l], uv: [i, j] }; }, closed);
  // --- the cap, the collar behind and the stem
  const cap = (r) => MIDDLE - (MIDDLE - CAP) * (r / VALLEY) ** 2, fall = (r) => 2 * (MIDDLE - CAP) * r / VALLEY ** 2, SEGS = 96;
  const round = (rows) => skin.grid(rows.length, SEGS, (i, j) => { const a = j / SEGS * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), [x, r, nx, nr, dim = 1] = rows[i]; return { p: [x, r * c, r * s], n: [nx, nr * c, nr * s], uv: [j / SEGS, i], shade: dim }; }, closed);
  round(span(VALLEY, 0, 8).map((r) => [cap(r), r, 1, fall(r)]));
  round([[BACK + 0.005, VALLEY, -1, 0, 0.4], [BACK + 0.005, COLLAR_R - 0.05, -1, 0, 0.4]]);
  round([[BACK + 0.05, COLLAR_R, 0, 1, 0.35], [COLLAR_X + 0.05, COLLAR_R, 0, 1, 0.6]]);
  round([[COLLAR_X + 0.05, COLLAR_R, -1, 1, 0.6], [COLLAR_X, COLLAR_R - 0.05, -1, 1, 0.6]]);
  round([[COLLAR_X, COLLAR_R - 0.05, -1, 0, 0.45], [COLLAR_X, STEM_R - 0.05, -1, 0, 0.3]]);
  round([[COLLAR_X + 0.05, STEM_R, 0, 1, 0.35], [STEM_X, STEM_R, 0, 1, 0.35]]);
  // --- the raised emblem: upright with 12 up when the case is seated dial up
  const half = clip(emblemOutline(EMBLEM_W, 8).map(([x, y]) => [x, y]), GROOVE / 2).filter((p, i, l) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.06; });      // no edge shorter than its bevel is wide, or the corner folds over
  for (const side of [1, -1]) {
    const foot = dense(half, 0.2), top = insetPoly(foot, BEVEL), m = foot.length, on = ([x, y], up) => { const r = Math.hypot(x, y + EMBLEM_Y); return [cap(r) + up, y + EMBLEM_Y, -side * x]; };
    const leaning = ([x, y]) => { const Y = y + EMBLEM_Y, k = fall(1); return [1, k * Y, -side * x * k]; };
    const wide = insetPoly(foot, -LINE);
    const ids = top.map((p) => skin.point(on(p, RELIEF), leaning(p)));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(top.map(([x, y]) => new THREE.Vector2(x, y)), [])) skin.tri(ids[a], ids[b], ids[c]);
    for (let i = 0; i < m; i++) {
      const k = (i + 1) % m, a = foot[i], b = foot[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], nY = out[1], nZ = -side * out[0];
      skin.grid(2, 2, (u, v) => ({ p: on(v ? b : a, u ? RELIEF - BEVEL : -0.03), n: [0, nY, nZ], uv: [u, v], shade: u ? 0.6 : 0.12 }));
      skin.grid(2, 2, (u, v) => { const p = u ? (v ? b : a) : (v ? wide[k] : wide[i]); return { p: on(p, 0.004), n: leaning(p), uv: [u, v], shade: u ? 0.1 : 0.75 }; });      // the dark line round its foot
      skin.grid(2, 2, (u, v) => ({ p: u ? on(v ? top[k] : top[i], RELIEF) : on(v ? b : a, RELIEF - BEVEL), n: [1, nY, nZ], uv: [u, v] }));
    }
  }
  const o = new THREE.Mesh(skin.geometry(), F.crown); o.name = 'crown, teeth, cap and emblem'; o.castShadow = o.receiveShadow = true; group.add(o);
  const box = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position);
  if (skin.triangles > 25000) report.warnings.push(`crown: ${skin.triangles} triangles, over 25000`);
  if (box.max.x > D.crownTop + 0.01 || box.max.z > D.midZ - D.floorTop - 0.3) report.warnings.push(`crown: it reaches ${box.max.x.toFixed(2)} out and ${box.max.z.toFixed(2)} round`);
  if (EMBLEM_W * EMBLEM.height / EMBLEM.width / 2 + EMBLEM_Y > VALLEY) report.warnings.push('crown: the emblem runs over the cap');
  report.crown = { triangles: skin.triangles, draws: 1, teeth: TEETH, top: +box.max.x.toFixed(2) };
  return { group };
}
