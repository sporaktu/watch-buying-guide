// The black rubber strap: two moulded halves, and between the lugs the steel that fills the space to the case. strap-band.js has the numbers.
//   the rubber   a raised centre band with a flat wing on each side behind a groove. The wings widen to the lugs and end square at their
//                tips; the band alone runs on between the lugs, over the steel, to a hair outside the bezel. No stitching, no holes.
//   the steel    two shoulders level with the lugs, the three-link bracelet's own end blocks, and a bar across behind the band's end.
// The rubber is cut into short lengths that meet exactly: the wrist view (kit/wrist.js) then makes the strap longer or shorter by
// whole lengths, as it does with links, and leaves the clasp alone. All lengths of the straight part are alike for that.
import * as THREE from '../../vendor/three.module.js';
import { extrude, gridGeo, insetPoly, merge, roundPoly } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { GRAIN, makeRubber } from '../../families/tudor/rubber.js';
import { D, lugSlope, lugTop, lugUnder } from './dims.js';
import { LINK } from './band.js';
import { bar, endProfiles, filler, topLine } from './bracelet.js';
import { STRAP, solveStrap } from './strap-band.js';

const WING_END = 1.75;        // [R] at 6 the wings stop this far before the clasp's pin, against its round nose...
const BAND_END = 1.75;        // [R] ...and the band runs on this far past it, to the catch's lip
const COVER_IN = 1.65;        // [E] at 12 the whole strap runs this far past the pin, under the cover
const CUTS = [0, 8, 17, 26], LENGTH = 6;     // the lengths the rubber is cut into: three by the lugs (a piece over 25 long would pass for a buckled strap), then all alike
const TONGUE = 1;             // each runs on this far inside the next, so that no skin shows where the wrist view draws two a hair apart; it starts on the length's own corners, to move with it
const SQUARE = 7;             // the ends by the lugs are upright; from here on the strap is cut square to itself
const EDGE = 0.45, EDGE_IN = 0.6, LIP = 0.1;      // [E] rounds of the wings' two edges and of the band's

/** Half the strap's section at u, from the middle of its outer face round to the middle of the wrist side: runs of [x, h, nx, nh, grey]. */
function section(S, u, wings = true) {
  const o = S.o, T = S.thick(u) / 2, b = o.band / 2, w = S.width(u) / 2, runs = [];
  const face = [[0, T, 0, 1, 1], [b * 0.5, T, 0, 1, 1], [b - LIP, T, 0, 1, 1]];
  for (let i = 1; i <= 3; i++) { const a = i / 3 * Math.PI / 2; face.push([b - LIP + LIP * Math.sin(a), T - LIP + LIP * Math.cos(a), Math.sin(a), Math.cos(a), 1 - 0.1 * i]); }
  if (!wings) {
    face.push([b, -T + EDGE_IN, 1, 0, 0.6]);
    for (let i = 1; i <= 3; i++) { const a = i / 3 * Math.PI / 2; face.push([b - EDGE_IN + EDGE_IN * Math.cos(a), -T + EDGE_IN - EDGE_IN * Math.sin(a), Math.cos(a), -Math.sin(a), 1]); }
    return [[...face, [0, -T, 0, -1, 1]]];
  }
  const top = T - o.step, low = top - o.grooveDeep, g = b + o.groove;
  runs.push([...face, [b, low, 1, 0, 0.3]], [[b, low, 0, 1, 0.12], [g, low, 0, 1, 0.2]], [[g, low, -1, 0, 0.25], [g, top - 0.03, -1, 0, 0.7]]);
  const wing = [[g, top - 0.03, -0.7, 0.7, 0.8], [g + 0.04, top, 0, 1, 0.85], [g + 0.8, top, 0, 1, 1], [w - EDGE, top, 0, 1, 1]];
  for (let i = 1; i <= 4; i++) { const a = i / 4 * Math.PI / 2; wing.push([w - EDGE + EDGE * Math.sin(a), top - EDGE + EDGE * Math.cos(a), Math.sin(a), Math.cos(a), 1]); }
  for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; wing.push([w - EDGE_IN + EDGE_IN * Math.cos(a), -T + EDGE_IN - EDGE_IN * Math.sin(a), Math.cos(a), -Math.sin(a), 1]); }
  wing.push([w * 0.5, -T, 0, -1, 1], [0, -T, 0, -1, 1]);
  runs.push(wing);
  return runs;
}

/** Where a point h off the line at u lies: near the lugs the cuts lean until the first is upright. */
function placer(S) {
  const tan = Math.tan(S.o.heading0);
  return (u, h) => { const p = S.at(u), k = Math.max(0, 1 - Math.max(0, u) / SQUARE), v = tan * h * k * k; return [p.y + p.ny * h + p.ty * v, p.z + p.nz * h + p.tz * v, p]; };
}

/** A length of rubber over the stations us; ends: which of its two ends are closed. */
function length(S, us, { wings = true, first = false, last = false, shy = 0 } = {}) {
  const at = placer(S), out = [], secs = us.map((u, i) => section(S, u, wings).map(r => r.map(([x, h, nx, nh, c]) => (i && shy ? [x - shy * nx, h - shy * nh, nx, nh, c] : [x, h, nx, nh, c]))));
  for (const side of [-1, 1]) for (let r = 0; r < secs[0].length; r++) {
    const n = secs[0][r].length;
    const g = gridGeo(us.length, n, (i, j, q) => { const [x, h] = secs[i][r][j], [y, z] = at(us[i], h); q[0] = side * x; q[1] = y; q[2] = z; },
      (i, j, q) => { q[0] = side * secs[i][r][j][0] / GRAIN; q[1] = (us[i] + secs[i][r][j][1]) / GRAIN; },
      { flip: side > 0, color: (i, j, q) => { q[0] = q[1] = q[2] = secs[i][r][j][4]; } });
    const N = g.attributes.normal;
    for (let i = 0; i < us.length; i++) for (let j = 0; j < n; j++) { const s = secs[i][r][j], p = S.at(us[i]); N.setXYZ(i * n + j, side * s[2], s[3] * p.ny, s[3] * p.nz); }
    out.push(g);
  }
  for (const [closed, i, dir] of [[first, 0, -1], [last, us.length - 1, 1]]) if (closed) {
    const half = secs[i].flat(), ring = [...half, ...half.slice().reverse().map(p => [-p[0], p[1]])].filter((p, k, l) => { const q = l[(k + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
    const g = new THREE.BufferGeometry(), P = [], N = [], U = [], C = [], I = [], a = at(us[i], 0), b = at(us[i], 1), n = [b[1] - a[1], -(b[0] - a[0])], l = Math.hypot(...n), c = S.at(us[i]), s = Math.sign(n[0] * c.ty + n[1] * c.tz) * dir;
    for (const p of ring) { const [y, z] = at(us[i], p[1]); P.push(p[0], y, z); N.push(0, s * n[0] / l, s * n[1] / l); U.push(p[0] / GRAIN, p[1] / GRAIN); C.push(0.6, 0.6, 0.6); }
    for (const t of THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), [])) {
      const [A, B, D_] = t.map(k => P.slice(3 * k, 3 * k + 3)), ny = (B[2] - A[2]) * (D_[0] - A[0]) - (B[0] - A[0]) * (D_[2] - A[2]), nz = (B[0] - A[0]) * (D_[1] - A[1]) - (B[1] - A[1]) * (D_[0] - A[0]);
      I.push(...(ny * N[1] + nz * N[2] > 0 ? t : [t[0], t[2], t[1]]));
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    out.push(g);
  }
  return merge(out);
}

const stations = (a, b, step) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
const grey = (g, fn) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(fn(p.getY(i), p.getZ(i)), 3 * i, 3 * i + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };

/** The band's run between the lugs, over to its end by the bezel, and the steel behind that: outlines in the watch's own (y, z). */
function between(S) {
  const at = placer(S), T = S.thick(0) / 2, floor = (y) => lugUnder(y) + LINK.FLOOR, yi = S.o.bandIn, a = at(0, T), m1 = Math.tan(S.o.heading0), z0 = lugTop(yi) + S.o.step * 0.8, m0 = lugSlope(yi), H = a[0] - yi;
  const top = Array.from({ length: 15 }, (_, i) => { const t = i / 14, t2 = t * t, t3 = t2 * t; return [yi + H * t, (2 * t3 - 3 * t2 + 1) * z0 + (t3 - 2 * t2 + t) * H * m0 + (3 * t2 - 2 * t3) * a[1] + (t3 - t2) * H * m1, 0]; });
  // past the lugs' tips it runs on inside the strap, a hair under its face, so that no seam shows where the two meet
  const on = [0.7, 1.4].map(u => { const p = at(u, T - 0.004); return [p[0], p[1], 0]; }), into = at(1.4, 0);
  top[0][2] = 0.25;
  const band = roundPoly([[yi, floor(yi), 0.1], [22.6, floor(22.6), 0], [D.lugTipY - 0.4, floor(D.lugTipY - 0.4), 0], [into[0], into[1], 0], ...on.reverse(), ...top.reverse()], 0, 5);
  const y0 = 18.45, y1 = yi - 0.05, line = topLine(y0, y1, 0.2).filter(p => p[0] < y1).map(([y, z]) => [y, z - 0.1, 0]);
  const cross = roundPoly([[y0, floor(y0), 0], [y1, floor(y1), 0], [y1, lugTop(y1) - 0.2, 0.25], ...line.reverse()], 0, 5);
  return { band, cross };
}

export function buildStrap({ M, F, report }) {
  const S = solveStrap(STRAP), o = S.o, group = new THREE.Group(), N = o.segments * o.pitch;
  report.bracelet = S.summary;
  reportLoop(report, 'strap', S.failures);
  group.name = 'strap';
  const rubber = makeRubber(), add = (parent, g, mat, name, cast = true) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; parent.add(m); };
  const { band, cross } = between(S), prof = endProfiles(), xi = o.band / 2 + 0.05, xo = 9.925;
  const ring = (y) => Math.min(xo - 0.4, Math.max(xi, Math.sqrt(Math.max(0, LINK.RING_R ** 2 - y * y)))), none = [], uRef = [21, lugTop(21), 0];
  let triangles = 0;
  for (const half of [12, 6]) {
    const side = new THREE.Group();
    side.name = `strap, ${half} o'clock half`; side.rotation.z = half === 6 ? Math.PI : 0;
    const wingsTo = half === 6 ? N - WING_END : N + COVER_IN, cuts = [...CUTS];
    while (cuts.at(-1) + 1.4 * LENGTH < wingsTo) cuts.push(cuts.at(-1) + LENGTH);
    cuts.push(wingsTo);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const parts = [length(S, stations(cuts[i], cuts[i + 1], i ? 1 : 0.65), { first: true, last: i === cuts.length - 2 })];      // closed: on the wrist one may stand a hair proud of the next
      if (i < cuts.length - 2) parts.push(length(S, [cuts[i + 1], cuts[i + 1] + 0.02, cuts[i + 1] + TONGUE], { shy: 0.03, last: true }));
      if (i === 0) {
        const e = extrude(band, o.band - 0.02, { edge: LIP, nx: 2 }), dim = (y) => (y < o.bandIn + 0.02 ? 0.4 : 1);
        for (const g of [e.skin, e.capA, e.capB]) { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 9 / GRAIN, uv.getY(k) * 9 / GRAIN); }
        parts.push(grey(e.skin, dim), grey(e.capA, () => 0.5), grey(e.capB, () => 0.5));
      }
      if (half === 6 && i === cuts.length - 2) parts.push(length(S, stations(wingsTo - 0.5, N + BAND_END, 0.8), { wings: false, last: true }));
      add(side, merge(parts), rubber, 'rubber');
    }
    const shoulders = [bar(prof.block, none, ring, xo, { uRef }), bar(prof.block, none, -xo, (y) => -ring(y), { uRef }), bar(cross, none, -xi - 0.02, xi + 0.02, { uRef })];
    add(side, merge(shoulders.flatMap(g => g.skin)), M.brushedAO, 'end piece, brushed'); add(side, merge(shoulders.flatMap(g => g.polished)), F.flank, 'end piece, sides');
    const web = insetPoly(prof.block.filter(([y]) => y > 18.6), 0.1);     // shadow in the hairlines beside the lugs
    add(side, merge([filler(web, xo - 0.06, D.lugGap / 2 + 0.05), filler(web, -D.lugGap / 2 - 0.05, 0.06 - xo)]), M.dark, 'end piece, gaps', false);
    group.add(side);
  }
  group.traverse(m => { if (m.isMesh) triangles += m.geometry.index.count / 3; });
  report.bracelet.triangles = Math.round(triangles);
  return { group };
}
