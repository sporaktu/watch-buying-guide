// The riveted bracelets' clasps. Steel: Tudor's T-fit (families/tudor/tfit-clasp.js) with this bracelet's figures. Steel and gold: the older
// folding clasp below, all of it steel: a plain satin cover that ends in a point over the 12 o'clock half's last link, and a polished flip
// lock engraved TUDOR, whose own point lies on the cover.
//
// It is drawn flat: x across, a along the pins from the 6 o'clock one (0) to the 12 o'clock one (SPAN), o outward from the pins, then laid
// on the arc through both pins. [R] read off 79363n-0001_band-c.png (27.4 px a mm by the links' pitch), [E] estimate: no picture shows
// its side or its inside, so every height and the blades are [E].
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, merge } from '../../kit/geo.js';
import { tfitClasp } from '../../families/tudor/tfit-clasp.js';
import { wordmark } from '../../families/tudor/marks.js';
import { shield } from './emblem.js';
import { GOLD, STEEL, rivetBand } from './rivet-band.js';

const C = {
  coverA0: 8.1, coverA1: 27.6, point: 30.4,       // [R] the cover: its straight end, its corners, its point
  lockA0: 1.1, lockA1: 7.5, words: 5.55,          // [R] the flip lock, and the middle of TUDOR
  lipA: [0.65, 3.6],                              // [R] the lip a nail lifts it by
  half: 9.3, inner: 4.2, tip: 11.5,               // [R] half widths of the clasp and of the lock's middle piece; the lock's point
  text: [1.05, 6.35],                             // [R]
  skirt: -1.7, wall: 0.8, thick: 0.45,            // [E]
  blades: [[-2.2, -1.7, 6.6], [-1.6, -1.15, 4.9]],// [E] inner and outer face, half width
};

function oldClasp({ M, report }) {
  const B = GOLD, band = rivetBand(B).solveBand(), { y12, y6, yc, zc, r } = band.clasp, R = B.thickness / 2, top = B.claspOut, T = BRUSH_TILE;
  const span = 2 * r * Math.asin((y12 - y6) / 2 / r), row = rivetBand(B).rowsAt(B.widths.at(-1))[2];
  const place = (a, o) => { const t = (a - span / 2) / r; return [yc + (r + o) * Math.sin(t), zc - (r + o) * Math.cos(t)]; };
  const bins = { satin: [], shine: [], dark: [] };
  // seen from outside, x grows towards the watch's -X
  const put = (bin, ni, nj, at, { flip = false, tone = 1 } = {}) => bins[bin].push(gridGeo(ni, nj, (i, j, q) => { const [x, a, o] = at(i, j), p = place(a, o); q[0] = -x; q[1] = p[0]; q[2] = p[1]; },
    (i, j, q) => { const [x, a, o] = at(i, j); q[0] = a / T; q[1] = (x + o) / T; }, { flip, color: (i, j, q) => { q[0] = q[1] = q[2] = tone; } }));
  const mix = (a, b, t) => a + (b - a) * t;
  /** A plate over dom(s, t) -> [x, a], from height o0 to o1(x, a), its edge cut back by `cut`. */
  const plate = (bin, dom, o0, o1, { cut = 0.12, ns = 10, nt = 12, edge = 'shine', wall = 0.8, under = 0.4 } = {}) => {
    const hi = typeof o1 === 'function' ? o1 : () => o1, len = (p, q) => Math.max(1e-6, Math.hypot(q[0] - p[0], q[1] - p[1]));
    const inn = (s, t) => { const es = Math.min(0.4, cut / len(dom(0, t), dom(1, t))), et = Math.min(0.4, cut / len(dom(s, 0), dom(s, 1))); return dom(es + s * (1 - 2 * es), et + t * (1 - 2 * et)); };
    const up = (p, d = 0) => [...p, hi(...p) - d];
    put(bin, ns + 1, nt + 1, (i, j) => up(inn(i / ns, j / nt)));
    put(bin, ns + 1, nt + 1, (i, j) => [...dom(i / ns, j / nt), o0], { flip: true, tone: under });
    for (const [n, e] of [[ns, (k) => [k, 0]], [nt, (k) => [1, k]], [ns, (k) => [1 - k, 1]], [nt, (k) => [0, 1 - k]]]) {
      put(edge, n + 1, 2, (i, j) => (j ? up(dom(...e(i / n)), cut) : [...dom(...e(i / n)), o0]), { tone: wall });
      put(edge, n + 1, 2, (i, j) => (j ? up(inn(...e(i / n))) : up(dom(...e(i / n)), cut)));
    }
  };
  const box = (x0, x1, a0, a1) => (s, t) => [mix(x0, x1, s), mix(a0, a1, t)];
  const sides = (x0, x1, f) => { f(x0, x1); f(-x1, -x0); };
  /** A profile [a, o][] (anticlockwise, seen from +x) between x0 and x1, with flat ends. */
  const bar = (bin, pts, x0, x1, { tone = 1, ends = 'shine' } = {}) => {
    for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; put(bin, 2, 2, (i, j) => [i ? x1 : x0, ...(j ? q : p)], { flip: true, tone }); }
    const mid = pts.reduce((m, p) => [m[0] + p[0] / pts.length, m[1] + p[1] / pts.length], [0, 0]);
    for (const [x, flip] of [[x1, false], [x0, true]]) put(ends, 2, pts.length + 1, (i, j) => [x, ...(i ? pts[j % pts.length] : mid)], { flip: !flip, tone: 0.8 });
  };
  const round = (a, rad, from, to, n = 14) => Array.from({ length: n + 1 }, (_, k) => { const t = mix(from, to, k / n); return [a + rad * Math.cos(t), rad * Math.sin(t)]; });

  // the cover, bowed very slightly across, and its two walls down beside the blades
  const H = C.half, end = (x) => { const u = Math.sqrt((x / H) ** 2 + 0.003); return Math.max(C.coverA1, C.point - (C.point - C.coverA1) * (u - 0.055)); };
  const bow = (x) => top - 0.1 * (x / H) ** 2;
  plate('satin', (s, t) => { const x = mix(-H, H, s); return [x, mix(C.coverA0, end(x), t)]; }, top - C.thick, bow, { ns: 24, nt: 26, cut: 0.2 });
  sides(H - C.wall, H - 0.02, (x0, x1) => plate('shine', box(x0, x1, C.coverA0, span - R - 0.25), C.skirt, top - C.thick + 0.02, { ns: 1, nt: 16, cut: 0.05 }));
  // the flip lock: two polished shoulders, the middle piece between two fine lines, the lip in its hollow, and the point on the cover
  const face = top + 0.05, g = 0.05;
  sides(C.inner + g, H, (x0, x1) => plate('shine', box(x0, x1, C.lockA0, C.lockA1), C.skirt, face, { ns: 4, nt: 6, cut: 0.2 }));
  plate('shine', box(-C.inner + g, C.inner - g, C.lipA[1], C.lockA1), 1.2, face, { ns: 8, nt: 6, cut: 0.1 });
  const hollow = (a) => { const u = (a - C.lipA[0]) / (C.lipA[1] - C.lipA[0]); return face - 0.75 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.05)) ** 0.8 - 0.05; };
  plate('shine', box(-C.inner + 0.2, C.inner - 0.2, C.lipA[0], C.lipA[1]), 0.95, (x, a) => hollow(a), { ns: 6, nt: 14, cut: 0.08 });
  plate('shine', (s, t) => { const w = C.inner * Math.max(0.02, 1 - t ** 1.75) ** 0.8; return [mix(-w, w, s), mix(C.lockA1 - 0.3, C.tip, t)]; }, top - 0.2, top + 0.12, { ns: 10, nt: 18, cut: 0.14 });
  plate('dark', box(-H + 0.3, H - 0.3, C.lockA1 - 0.4, C.coverA0 + 0.4), 0.9, top - C.thick - 0.05, { ns: 2, nt: 3, edge: 'dark', cut: 0.02 });   // under the seam
  plate('dark', box(-C.inner - 0.2, C.inner + 0.2, C.lipA[0] + 0.6, C.lockA1), 0.6, 1.1, { ns: 2, nt: 6, edge: 'dark', cut: 0.02 });
  // what holds the bracelet: a round about each pin, outside the last link's centre bar, and the pins
  sides(row.x0, H, (x0, x1) => bar('satin', [...round(0, R, -Math.PI / 2, -1.5 * Math.PI), [C.lockA0 - 0.06, R], [C.lockA0 - 0.06, -R]].reverse(), x0, x1));
  sides(row.x0, H - C.wall - 0.05, (x0, x1) => bar('satin', [...round(span, R, -Math.PI / 2, Math.PI / 2), [span - 5, R], [span - 5, -R + 0.4]], x0, x1, { tone: 0.6 }));
  for (const a of [0, span]) bar('shine', round(a, 0.55, 0, 2 * Math.PI * 19 / 20, 19), -H + 0.4, H - 0.4);
  // the blades, folded: the wide one against the wrist, the narrow one on it, and their two hinges
  for (const [[o0, o1, w], a0, a1] of [[C.blades[0], 0.8, span - 1.2], [C.blades[1], 2.4, span - 2.2]]) plate('shine', box(-w, w, a0, a1), o0, o1, { ns: 4, nt: 24, cut: 0.1, under: 1 });
  for (const a of [1.2, span - 1.7]) bar('shine', round(a, 0.5, 0, 2 * Math.PI * 19 / 20, 19).map(([p, o]) => [p, o - 1.65]), -C.blades[0][2] - 0.2, C.blades[0][2] + 0.2);

  // TUDOR, its top towards the 6 o'clock end
  const words = wordmark(...C.text).map((w) => {
    const p = w.attributes.position, n = w.attributes.normal, uv = w.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = -p.getX(i), a = C.words - p.getY(i), q = place(a, face + 0.02), u = place(a, face + 1.02); p.setXYZ(i, -x, q[0], q[1]); n.setXYZ(i, 0, u[0] - q[0], u[1] - q[1]); uv.setXY(i, a / T, x / T); }
    w.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3 * p.count).fill(0.22), 3));
    return w;
  });

  const group = new THREE.Group(); group.name = 'clasp';
  // broad curved polish: a touch softer than a mirror, or the room's plain walls leave it one flat tone
  const soft = M.polishedAO.clone(); soft.name = 'clasp, polished'; soft.roughness = 0.16;
  let triangles = 0; const box3 = new THREE.Box3();
  for (const [geos, mat, name] of [[bins.satin, M.brushedAO, 'satin'], [bins.shine, soft, 'polished'], [bins.dark, M.dark, 'dark'], [words, M.brushedAO, 'lettering']]) {
    const g = merge(geos), m = new THREE.Mesh(g, mat); m.name = `clasp, ${name}`; m.castShadow = name !== 'lettering' && name !== 'dark'; m.receiveShadow = true; group.add(m);
    g.computeBoundingBox(); box3.union(g.boundingBox); triangles += g.index.count / 3;
  }
  if (!Number.isFinite(box3.min.x + box3.max.z)) report.warnings.push('clasp: it has a point that is not a number');
  if (Math.abs(span - B.claspSpan) > 0.4) report.warnings.push(`clasp: ${span.toFixed(2)} from pin to pin, not ${B.claspSpan}`);
  report.clasp = { kind: 'older folding clasp', triangles, width: +(box3.max.x - box3.min.x).toFixed(2), y: [+box3.min.y.toFixed(2), +box3.max.y.toFixed(2)], z: [+box3.min.z.toFixed(2), +box3.max.z.toFixed(2)] };
  return { group };
}

let tfit = null;
function steelClasp(o) {
  if (!tfit) {
    const b = rivetBand(STEEL), { clasp, halves } = b.solveBand(), outer = b.rowsAt(STEEL.widths.at(-1))[2];
    tfit = tfitClasp({ width: STEEL.claspWidth, thickness: STEEL.thickness, centre: STEEL.centres.at(-1), claspOut: STEEL.claspOut, arc: clasp, shield, ends: { kind: 'three', knuckle: [outer.x0, outer.x1], halves } });
  }
  return tfit({ ...o, F: o.F || { flank: o.M.polishedAO } });
}
export const buildClasp = (o) => (o.gold ? oldClasp(o) : steelClasp(o));
