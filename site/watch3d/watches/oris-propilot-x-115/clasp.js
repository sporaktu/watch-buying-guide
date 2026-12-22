// The folding clasp with its LIFT cover, drawn like an aircraft belt's buckle, closed: a six-sided cover with a wide flat
// middle that falls away at both ends, two bevelled rails round it, the cross piece that carries the 12 half's last links, and
// the long curved blade that comes out of the 6 half as an arch with two facetted arms and runs under everything.
// Plan sizes were solved from two pictures of the closed clasp at once, heights read off the maker's picture (NOTES.md).
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, BRUSH_TILE } from '../../kit/geo.js';
import { linkBends } from '../../kit/knuckle.js';
import { BAND, solveBand, linkSides, bandWidth, rowsAt } from './band.js';
import { solid, planeOf, plane } from './solid.js';
import { bar, side, sideScrew, frame, lists, meshes } from './links.js';

// Along the band from the seam, + toward 12; half widths; heights over the pins' line, + away from the wrist. mm.
const C = {
  free: -14.6, fold: -12, crease: -8, creaseT: 6, end: 9.2,         // [R] the cover's free edge, its two breaks at LIFT, the break and end behind
  wFree: 7.1, wCrease: 9.85, wEnd: 6.75,                            // [R] half widths there: 14.2, 19.7 and 13.5
  hFree: 1.15, hFold: 2.2, hTop: 3.0, hEnd: 2.35, hLow: 0.2,        // [R] to 0.3
  rail: 1.5, railGap: 0.09, railIn: 2.65, railOut: 1.55, railLow: -1.35,       // [R]
  horn: -13.4, railEnd: 10.4,                                       // [R] the rails' two ends
  blade: 0.95, bladeW: 6.4, bladeFar: 23.5,                         // [R], [E]
};
// LIFT in single strokes, letters 1 high. [R]
const LIFT = [[[[0, 1], [0, 0], [0.5, 0]]], [[[0, 0], [0, 1]]], [[[0, 0], [0, 1], [0.52, 1]], [[0, 0.52], [0.46, 0.52]]], [[[0.33, 0], [0.33, 1]], [[0, 1], [0.66, 1]]]], WIDE = [0.5, 0, 0.52, 0.66], SPACE = 0.36;

export function buildClasp({ F, report }) {
  const group = new THREE.Group(), { L } = solveBand(), z0 = L.seam[1], N = BAND.segments, r = BAND.thicknessUp, head = BAND.head;
  const W = (x, u, h) => [x, u, z0 - h], faces = [], edges = [], dark = [];
  const put = (s) => { faces.push(s.face); edges.push(s.edge); };
  const along = [0, 1, 0], low = (h, more = {}) => plane([0, 0, 1], z0 - h, { grain: along, ...more });

  // --- cover
  const mid = W(0, 0, 1), sides = (w) => [1, -1].flatMap(s => [
    planeOf(W(s * (C.wCrease + w), C.crease, 0), W(s * (C.wCrease + w), C.crease, 1), W(s * (C.wFree + w), C.free, 0), mid, { grain: along }),
    planeOf(W(s * (C.wCrease + w), C.crease, 0), W(s * (C.wCrease + w), C.crease, 1), W(s * (C.wEnd + w), C.end, 0), mid, { grain: along })]);
  put(solid([
    plane([0, 0, -1], -(z0 - C.hTop), { grain: along }),
    planeOf(W(0, C.crease, C.hTop), W(1, C.crease, C.hTop), W(0, C.fold, C.hFold), mid, { grain: along }),
    planeOf(W(0, C.fold, C.hFold), W(1, C.fold, C.hFold), W(0, C.free, C.hFree), mid, { grain: along }),
    planeOf(W(0, C.creaseT, C.hTop), W(1, C.creaseT, C.hTop), W(0, C.end, C.hEnd), mid, { grain: along }),
    plane([0, -1, 0], -C.free, { grain: [1, 0, 0] }), plane([0, 1, 0], C.end, { grain: [1, 0, 0] }), low(C.hLow), ...sides(0),
  ], { bevel: 0.09 }));

  // --- rails: each two pieces that meet in the crease's corner
  for (const s of [1, -1]) {
    const g = C.railGap, q = (w, u, h) => W(s * w, u, h), at = (u) => (u < C.crease ? C.wFree + (C.wCrease - C.wFree) * (u - C.free) / (C.crease - C.free) : C.wCrease + (C.wEnd - C.wCrease) * (u - C.crease) / (C.end - C.crease));
    const mitre = (inside) => planeOf(q(0, C.crease, 0), q(0, C.crease, 1), q(5, C.crease, 0), inside, { hide: true });
    for (const [a, b, u0, u1] of [[C.crease, C.railEnd, 2, 0], [C.crease, C.horn, -10.5, 0]]) {
      const wa = at(a), wb = at(b), inside = q((at(u0) + 0.7), u0, 0); void u1;
      const inner = planeOf(q(wa + g, a, 0), q(wa + g, a, 1), q(wb + g, b, 0), q(at(u0) + g + 0.5, u0, 0), { grain: along });
      const outer = planeOf(q(wa + C.rail, a, 0), q(wa + C.rail, a, 1), q(wb + C.rail, b, 0), inside, { grain: along });
      const drop = b < 0 ? 0.55 : 0.35;                             // the bevels fall away toward both ends
      const top = planeOf(q(wa + g, a, C.railIn), q(wa + C.rail, a, C.railOut), q(wb + C.rail, b, C.railOut - drop), inside, { grain: along });
      const end = b < 0 ? planeOf(q(wb, b, 1), q(wb + C.rail, b + 0.5, 1), q(wb, b - 0.3, -1), inside, { grain: [1, 0, 0] }) : plane([0, 1, 0.12], C.railEnd + 0.12 * z0, { grain: [1, 0, 0] });
      const cap = b < 0 ? planeOf(q(wb + g, b + 1.1, C.railIn - 0.5), q(wb + C.rail, b + 1.5, C.railOut - 0.5), q(wb + 0.6, b, 0.5), inside, { grain: [1, 0, 0] }) : planeOf(q(wb + g, b - 2.6, C.railIn - 0.3), q(wb + C.rail, b - 2.2, C.railOut - 0.3), q(wb + 0.6, b, 1.35), inside, { grain: [1, 0, 0] });
      put(solid([inner, outer, top, end, cap, mitre(inside), low(C.railLow)], { bevel: 0.1 }));
    }
  }

  // --- the frame between the rails, dark under the cover, seen from the wrist's side
  const deck = (u0, u1, h0, h1, w) => solid([plane([0, 0, -1], -(z0 - h1), { grain: along }), low(h0), plane([0, 1, 0], u1), plane([0, -1, 0], -u0), plane([1, 0, 0], w), plane([-1, 0, 0], w)], { bevel: 0.08 });
  put(deck(-6.5, 10.6, -1.2, -0.3, 6.3));

  // --- the cross piece (12) and the arch (6): bars like a link's, held level
  const all = lists(), bends = { bendA: linkBends(L)[N - 1].bendB, bendB: 0 }, v = linkSides(L, N - 1), flat = { ...v, top: v.top, under: v.under };
  { // tops made for this level piece: tangent to the round about pin N, then straight
    const A = bends.bendA / 2, ease = (s, sg) => { const s0 = -sg * r * Math.sin(A), t = Math.max(0, Math.min(1, (s - s0) / 4)); return sg * r + (sg * r * (Math.cos(A) - 1) * (1 - t) ** 2 * (1 + 2 * t)) + (Math.tan(A) * 4) * (t * (1 - t) ** 2); };
    flat.top = (s) => ease(s, 1); flat.under = (s) => ease(s, -1);
  }
  const w = bandWidth(N * BAND.pitch), rows = rowsAt(w), xin = rows[2].x0 - BAND.rowGap / 2, xout = rows[2].x1, k = (a) => () => a;
  const place = [frame([head, z0], -Math.PI), (x, s, z) => { const p = frame([head, z0], -Math.PI)(x, s, z); return [-p[0], -p[1], p[2]]; }];
  // 12: two arms and the cross bar between them, one piece, with a bright bevel toward the cover
  const arm = side(flat, r, bends, 9, 'round', 6.55, { bright: 'ab', bevel: 0.5 }), cross = side(flat, r, bends, 9, r + 0.25, 6.55, { bright: 'b', bevel: 0.7 });
  bar(all, place[0], arm, k(xin), k(xout), { fall: BAND.fall, outer: 1, edge: [0, 0.1], at: 21 });
  bar(all, place[0], arm, k(-xout), k(-xin), { fall: BAND.fall, outer: -1, edge: [0.1, 0], at: 25 });
  bar(all, place[0], cross, k(-xin), k(xin), { edge: [0, 0], at: 23, caps: [false, false] });
  // 6: the arch's arms, each with a second facet that runs down under the rails
  const armSix = side(flat, r, bends, 9, 'round', 1.98, { bright: 'a', bevel: 0.5 });
  bar(all, place[1], armSix, k(xin + BAND.rowGap), k(xout), { fall: BAND.fall, outer: 1, edge: [0.06, 0], at: 31, caps: [true, true] });
  bar(all, place[1], armSix, k(-xout), k(-xin - BAND.rowGap), { fall: BAND.fall, outer: -1, edge: [0, 0.06], at: 35, caps: [true, true] });
  for (const s of [1, -1]) {
    const q = (x, u, h) => W(s * x, -head + u, h), inside = q((xin + xout) / 2, 3.2, 0), a = 1.75, t = flat.top(a);
    put(solid([planeOf(q(xin, a, t), q(xout, a, t - BAND.fall * 0.98), q(xout, 5.4, -0.9), inside, { grain: along }), planeOf(q(xin, a, t), q(xin, 5.2, 0.9), q(xout, 5.4, -0.9), inside, { grain: along }),
      plane([s, 0, 0], xout, { grain: along }), plane([-s, 0, 0], -(xin + BAND.rowGap), { grain: along }), plane([0, -1, 0], head - a + 0.02, { hide: true }), plane([0, 1, 0], -head + 5.6, { grain: [1, 0, 0] }), low(-r, {})], { bevel: 0.09 }));
    sideScrew(all, place[0], s * xout, 0.1, -0.35, s, { deg: 62 }); sideScrew(all, place[1], s * xout, 0.1, -0.35, s, { plain: true });
  }
  // plain pin holes in the rails' outer sides, on the maker's picture one at the crease and two behind [R]
  for (const s of [1, -1]) for (const u of [-6.9, 5.3, 8.4]) {
    const slope = (C.wEnd - C.wCrease) / (C.end - C.crease), x = C.wCrease + C.rail + slope * (u - C.crease) + 0.012, n = 20, P = [], U = [], c = [s * x, u, z0 - 0.1], t = 1 / Math.hypot(1, slope);
    for (let i = 0; i < n; i++) { const p = (a) => [c[0] + s * slope * t * Math.cos(a) * 0.45, c[1] + t * Math.cos(a) * 0.45, c[2] + 0.45 * Math.sin(a)], a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n; P.push(...c, ...(s > 0 ? p(a) : p(b)), ...(s > 0 ? p(b) : p(a))); U.push(0, 0, 0, 0, 0, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); dark.push(g);
  }

  // --- the blade: from the arch, under the frame, along the inside of the 12 half's last links to its hinge
  const T = 0.95, path = [];                                        // [u, h of its outer face]
  {
    const clear = (u) => { let h = -1.5; for (let i = N - 1; i >= N - 3; i--) { const a = L.pins[i + 1], b = L.pins[i]; if (u >= a[0] - 0.01 && u <= b[0]) h = -r / Math.cos(L.heading[i]) - ((a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])) - z0); } return Math.min(h, -1.5); };
    for (let u = -head + 1.75; u <= C.bladeFar; u += 0.6) { const t = Math.max(0, Math.min(1, (u + head - 1.75) / 3.4)), bow = -0.0045 * Math.max(0, u + 6) ** 2 * 0.35; path.push([u, (0.75 * (1 - t * t * (3 - 2 * t)) + (Math.min(clear(u), -1.5) - 0.35) * (t * t * (3 - 2 * t))) + bow]); }
    for (let pass = 0; pass < 6; pass++) for (let i = 1; i + 1 < path.length; i++) path[i][1] = Math.min(path[i][1], (path[i - 1][1] + path[i][1] * 2 + path[i + 1][1]) / 4);
  }
  const n = path.length, wide = (u) => { const t = Math.max(0, Math.min(1, (u + head - 6) / 9)); return (xout - 0.4) + (C.bladeW - xout + 0.4) * t * t * (3 - 2 * t); }, norm = path.map((_, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const skin = (off, x0, x1, i0, i1, up) => gridGeo(i1 - i0 + 1, 2, (i, j, o) => { const q = path[i + i0], m = norm[i + i0]; o.splice(0, 3, ...W(j ? x1(q[0]) : x0(q[0]), q[0] - m[0] * off, q[1] - m[1] * off)); }, (i, j, o) => { o[0] = path[i + i0][0] / BRUSH_TILE; o[1] = (j ? x1(path[i + i0][0]) : x0(path[i + i0][0])) / BRUSH_TILE; }, { flip: !up });
  const wall = (x, i0, i1, flip) => gridGeo(i1 - i0 + 1, 2, (i, j, o) => { const q = path[i + i0], m = norm[i + i0]; o.splice(0, 3, ...W(x(q[0]), q[0] - m[0] * T * j, q[1] - m[1] * T * j)); }, (i, j, o) => { o[0] = path[i + i0][0] / BRUSH_TILE; o[1] = j * 0.1; }, { flip });
  const end = (i, x0, x1, flip) => gridGeo(2, 2, (a, j, o) => { const q = path[i], m = norm[i]; o.splice(0, 3, ...W(a ? x1 : x0, q[0] - m[0] * T * j, q[1] - m[1] * T * j)); }, (a, j, o) => { o[0] = a * 0.5; o[1] = j * 0.1; }, { flip });
  // the window in it that the cover's hook catches in: a wide part and a narrower one [R]
  const iu = (u) => path.reduce((b, q, i) => (Math.abs(q[0] - u) < Math.abs(path[b][0] - u) ? i : b), 0), w0 = iu(-10.8), w1 = iu(-7.2), w2 = iu(-3.6), hole = (i) => (i < w0 || i >= w2 ? 0 : i < w1 ? 4.2 : 2.3), blade = [];
  const Wd = wide, mW = (u) => -Wd(u);
  for (const [a, b] of [[0, w0], [w0, w1], [w1, w2], [w2, n - 1]]) {
    const h = hole(a);
    if (!h) { blade.push(skin(0, mW, Wd, a, b, true), skin(T, mW, Wd, a, b, false)); continue; }
    blade.push(skin(0, mW, k(-h), a, b, true), skin(0, k(h), Wd, a, b, true), skin(T, mW, k(-h), a, b, false), skin(T, k(h), Wd, a, b, false), wall(k(-h), a, b, false), wall(k(h), a, b, true));
  }
  blade.push(wall(Wd, 0, n - 1, false), wall(mW, 0, n - 1, true), end(0, -Wd(path[0][0]), Wd(path[0][0]), false), end(n - 1, -Wd(C.bladeFar), Wd(C.bladeFar), true), end(w0, -4.2, 4.2, true), end(w2, -2.3, 2.3, false), end(w1, -4.2, -2.3, false), end(w1, 2.3, 4.2, false));
  // its hinge: a round bar across the far end, with a pin's end in each side
  const far = path[n - 1], roll = new THREE.CylinderGeometry(0.85, 0.85, 2 * C.bladeW, 28, 1); roll.rotateZ(Math.PI / 2); roll.translate(...W(0, far[0] + 0.3, far[1] - 0.45)); blade.push(roll.toNonIndexed());
  const flatten = (g) => { const q = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); return q; };

  // --- LIFT, on the facet between the cover's two breaks; reads with 12 up, seen from outside. Mid grey with a darker outline
  const cap = 2.3, total = WIDE.reduce((a, b) => a + b, 0) + 3 * SPACE, tilt = [C.crease - C.fold, C.hTop - C.hFold], tl = Math.hypot(...tilt), uc = (C.crease + C.fold) / 2, hc = (C.hTop + C.hFold) / 2;
  const word = (sw, lift, m) => {
    const pen = [], spot = (a, b) => W(-a, uc + b * tilt[0] / tl - lift * tilt[1] / tl, hc + b * tilt[1] / tl + lift * tilt[0] / tl); let x = -total / 2;
    LIFT.forEach((strokes, i) => {
      for (const line of strokes) for (let j = 0; j + 1 < line.length; j++) {
        const a = [(line[j][0] + x) * cap, (line[j][1] - 0.5) * (cap - 0.36)], b = [(line[j + 1][0] + x) * cap, (line[j + 1][1] - 0.5) * (cap - 0.36)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = sw / 2, c = h * 0.28, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        const at = (p, u, v) => spot(p[0] + d[0] * u - d[1] * v, p[1] + d[1] * u + d[0] * v), q = [at(a, -h, -h + c), at(a, -h + c, -h), at(b, h - c, -h), at(b, h, -h + c), at(b, h, h - c), at(b, h - c, h), at(a, -h + c, h), at(a, -h, h - c)];
        for (let k = 1; k < 7; k++) for (const o of [0, k, k + 1]) pen.push(...q[o]);
      }
      x += WIDE[i] + SPACE;
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pen, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pen.length / 3 * 2), 2)); g.computeVertexNormals();
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; group.add(o);
  };
  word(0.43, 0.014, F.laserEdge); word(0.31, 0.028, F.laser);

  const add = (list, m, cast = true) => { const o = new THREE.Mesh(merge(list.map(flatten)), m); o.castShadow = cast; o.receiveShadow = true; group.add(o); };
  add([...faces, ...blade], F.ti); add(edges, F.edge, false); add(dark, F.gap, false);
  for (const m of meshes(all, F, 'clasp')) group.add(m);
  if (report) {
    const gap = 2 * head - (head + C.free) * 1 - (head - C.railEnd);
    if (C.horn - 0.3 < -head + 2) report.warnings.push('clasp: the rails run into the arch'); if (gap < 20) report.warnings.push('clasp: the cover is too short');
    if (C.end > head - 6.55) report.warnings.push('clasp: the cover runs into the cross piece');
  }
  return { group };
}
