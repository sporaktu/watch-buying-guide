// The leather strap's folding clasp, closed, as on the maker's pictures: the polished, faceted cover engraved ORIS that the
// long piece runs through, a leg down each side of it with an oval push-button, the fitting on the short piece's end that it
// locks to, and the long blade frame against the wrist with its two arms folded in. It sits on strapband.js's path.
//
// THE CLASP'S FRAME is the same as the bracelet clasp's: x across, u along the strap with 0 at the loop's lowest point,
// growing towards the 6 o'clock lugs, n outward from the strap's line (its inside face lies at n = -down).
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate, insetPoly, merge } from '../../kit/geo.js';
import { surf, span } from './links.js';
import { lists } from './bracelet.js';
import { buttons, rod, slab, stadium } from './clasp.js';
import { orisAt } from './emblem.js';
import { solveStrap } from './strapband.js';

export const STRAP_CLASP = {
  half: 9.0, inner: 8.15,                      // [R] half the clasp's width outside; the leather is 16 wide
  cover: { len: 8.0, flat: 7.0, high: 1.35, facet: -0.6, foot: -1.1, slope: 0.9, sink: 0.3 },   // [R] heights over the leather; slope, sink: its bevelled ends
  oris: 2.05,                                  // [R] cap height: the name is 7.6 wide on a 14 mm face
  floor: -2.42,                                // [E] the legs' lower edge
  joint: [-6.2, -5.2],                         // [R] the step where leg and fitting meet
  end: -10.6,                                  // [R] the fitting's end
  button: { u: -0.2, n: -1.15, len: 4.2, high: 1.7, out: 0.8 },   // [R]
  holes: [[3.0, -1.5], [-7.9, -1.72]], holeR: 0.42,                // [R]
  blade: { half: 18.3, at: -1.3, w: 7.6, rail: 2.4, thick: 1.0, top: -2.46, R: 125 },   // [R] length, where; [E] the rest
  arm: { from: 4.3, w: 5.0, thick: 0.8 }, cross: 4.6, window: [4.5, 3.6, 2.5],          // [R] windows in the crosspiece: x, length, width
};
const C = STRAP_CLASP;

/** Where the cover sits: on the long piece where it climbs over the short one's end, tilted with it. */
function seat(S) {
  const u = S.o.coverAt, top = (v) => S.lift(S.half + v) + S.top(S.half - v), t = Math.atan2(top(u + 3) - top(u - 3), 6);
  // the leather bows a little under the cover: rest it on the highest point
  let up = -9; for (const a of span(-4, 4, 16)) up = Math.max(up, top(u + a * Math.cos(t)) - (top(u) + a * Math.sin(t)));
  const n0 = top(u) + up, c = Math.cos(t), s = Math.sin(t);
  return { t, to: (a, h) => [u + a * c - h * s, n0 + a * s + h * c] };   // a along the cover, h over the leather
}

/** Flat faces, each with its own normal: quads of [x, u, n] wound to face away from `mid`. */
function facets(quads, mid) {
  const P = [], N = [], U = [];
  for (const q of quads) {
    const v = q.map(p => new THREE.Vector3(...p)), n = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0]));
    if (n.lengthSq() < 1e-10) n.subVectors(v[2], v[0]).cross(new THREE.Vector3().subVectors(v[3], v[0]));
    n.normalize();
    if (n.dot(new THREE.Vector3().copy(v[0]).add(v[2]).multiplyScalar(0.5).sub(mid(q))) < 0) { n.negate(); v.reverse(); }
    for (const k of [0, 1, 2, 0, 2, 3]) { P.push(v[k].x, v[k].y, v[k].z); N.push(n.x, n.y, n.z); U.push(v[k].x / 9, v[k].y / 9); }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, d] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, d));
  return g;
}

function cover(S) {
  const k = C.cover, h = C.half - 0.03, w = C.inner, { to } = seat(S), quads = [];
  const outer = [[h, k.foot], [h, k.facet], [k.flat, k.high], [-k.flat, k.high], [-h, k.facet], [-h, k.foot]], small = insetPoly(outer, k.sink).slice(0, 6);
  const inner = [[w, k.foot], [w, -0.4], [w - 0.45, 0.1], [-w + 0.45, 0.1], [-w, -0.4], [-w, k.foot]];
  const p = ([x, y], a) => { const [u, n] = to(a, y); return [x, u, n]; }, L = k.len / 2, M = L - k.slope;
  small[0] = [small[1][0], k.foot]; small[5] = [small[4][0], k.foot];
  for (let i = 0; i < 5; i++) {
    const a = outer[i], b = outer[i + 1], c = small[i], d = small[i + 1], e = inner[i], f = inner[i + 1];
    quads.push([p(a, -M), p(b, -M), p(b, M), p(a, M)]);
    for (const q of [1, -1]) { quads.push([p(a, q * M), p(b, q * M), p(d, q * L), p(c, q * L)]); quads.push([p(c, q * L), p(d, q * L), p(f, q * L), p(e, q * L)]); }
  }
  const mid = new THREE.Vector3(0, ...to(0, -1.5)), g = facets(quads, () => mid);
  const name = [];
  for (const { outer: o, holes } of orisAt(C.oris)) {
    const s = new THREE.Shape(o.map(q => new THREE.Vector2(...q))); s.holes = holes.map(q => new THREE.Path(q.map(v => new THREE.Vector2(...v))));
    const l = new THREE.ShapeGeometry(s), P = l.attributes.position, N = l.attributes.normal, t = seat(S).t;
    // the letters' tops point to the lugs of the long piece [R]
    for (let i = 0; i < P.count; i++) { const [u, n] = to(P.getY(i), k.high + 0.012), x = P.getX(i); P.setXYZ(i, x, u, n); N.setXYZ(i, 0, -Math.sin(t), Math.cos(t)); }
    name.push(l);
  }
  return { body: g, name: merge(name), to };
}

/** A plate standing on both flanks: its outline [u, n], from x = inner to half, its outer edge bevelled. */
function flanks(P, bevel, half = C.half) {
  const r = bevelPlate(P, C.inner, half, bevel, { under: true }), l = bevelPlate(P.map(([u, n]) => [n, u]), C.inner, half, bevel, { under: true });
  const turn = (g, f) => { for (const k of ['position', 'normal']) { const a = g.attributes[k]; for (let i = 0; i < a.count; i++) a.setXYZ(i, ...f(a.getX(i), a.getY(i), a.getZ(i))); } return g; };
  return [turn(r, (u, n, x) => [x, u, n]), turn(l, (n, u, x) => [-x, u, n])];
}

/** The clasp must hold the leather without cutting it, and the blade must pass under the leather loops. */
export function checkStrapClasp(S = solveStrap()) {
  const bad = [], b = C.blade, { to } = seat(S), line = (u) => { const p = S.at(S.half + u, 0), z = S.at(S.half, 0)[1]; return z - p[1]; };
  const top = (u) => S.lift(S.half + u) + S.top(S.half - u), blade = (u) => b.top - b.R + Math.sqrt(b.R ** 2 - (u - b.at) ** 2);
  for (const a of span(-C.cover.len / 2, C.cover.len / 2, 12)) { const [u, n] = to(a, 0.1); if (n - top(u) < 0.03) bad.push(`the cover presses ${(top(u) - n).toFixed(2)} into the leather`); if (n - top(u) > 0.7) bad.push(`the cover floats ${(n - top(u)).toFixed(2)} over the leather`); }
  if (C.inner - S.width(S.half) / 2 < 0.05) bad.push('the legs cut into the leather');
  let air = 9;
  for (const k of S.loops) for (const q of [-1, 0, 1]) { const u = k.u - S.half + q * k.w / 2; if (Math.abs(u - b.at) <= b.half + 0.55) air = Math.min(air, line(u) + k.h0 - k.t - blade(u)); }
  for (const u of span(b.at - b.half, b.at + b.half, 40)) air = Math.min(air, line(u) - S.o.down - blade(u));
  if (air < 0.03) bad.push(`the blade runs ${(-air).toFixed(2)} into the leather`);
  if (Math.abs(-S.o.endAt - (C.joint[0] + C.end) / 2) > 1.5) bad.push('the fitting does not sit on the short piece\'s end');
  return { failures: [...new Set(bad)], tilt: +(seat(S).t * 180 / Math.PI).toFixed(1), bladeAir: +air.toFixed(2), thickness: +(to(0, C.cover.high)[1] - b.top + b.thick).toFixed(2) };
}

export function buildStrapClasp({ F = {}, report } = {}) {
  const S = solveStrap(), check = checkStrapClasp(S), out = lists(), plates = [];
  if (report) { report.clasp = check; (report.warnings ||= []).push(...check.failures.map(f => `clasp: ${f}`)); }
  const { body, name, to } = cover(S), L = C.cover.len / 2 - 0.35, y = C.floor, [j0, j1] = C.joint, step = -1.75;
  plates.push(body);
  // the cover's legs, and the fitting they lock to
  plates.push(...flanks([[2.9, y], [3.4, y + 0.3], to(L, C.cover.facet), to(-L, C.cover.facet), [j0 + 0.05, -0.85], [j0 + 0.05, step], [j1 + 0.05, step], [j1 + 0.05, y]], 0.14));
  plates.push(...flanks([[j0 - 0.03, -0.9], [j0 - 0.03, step - 0.08], [j1 - 0.03, step - 0.08], [j1 - 0.03, y], [C.end + 1.1, y], [C.end, y + 0.75], [C.end + 0.5, -1.05]], 0.14, C.half - 0.04));
  buttons(C.half, out, C.button, { ...C.button, len: C.button.len + 0.24, high: C.button.high + 0.24, deep: -0.014 });
  const disc = (x, [u, n], r, to2, grey) => { const P = stadium(u, n, 2 * r, 2 * r, 10); for (const s of [1, -1]) to2.push(surf(2, P.length + 1, (i, j) => { const p = P[j % P.length]; return [s * x, i ? p[0] : u, i ? p[1] : n, s, 0, 0, 0, 0, grey]; })); };
  C.holes.forEach((h, i) => { disc(C.half + 0.012 - (i ? 0.04 : 0), h, C.holeR, out.dark, 1); disc(C.half + 0.018 - (i ? 0.04 : 0), h, C.holeR - 0.14, out.small, 0.45); });
  // the bar the fitting is hinged on, across the short piece's end
  slab({ R: 4000, top: 0 }, -C.inner - 0.2, C.inner + 0.2, j0 - 0.6, j0 + 1.3, y + 0.15, -S.o.down - 0.02, 0.5, out.polished, { top: 0.4 });

  // the blade frame, as the bracelet's: rails, hinge pins, a crosspiece with its two windows, the arms folded in
  const b = C.blade, a = C.arm, own = lists();
  for (const s of [1, -1]) {
    const x = [b.w - b.rail, b.w].map(v => v * s).sort((p, q) => p - q);
    slab(b, x[0], x[1], -b.half, b.half, -b.thick, 0, 0.3, own.polished);
    rod(b, -b.w + 0.02, b.w - 0.02, s * b.half, -b.thick / 2, 0.56, own.small, { dome: 0.36 });
    const arm = [a.from, b.half - 0.35].map(v => v * s).sort((p, q) => p - q);
    slab(b, -a.w, a.w, arm[0], arm[1], -0.1 - a.thick, -0.1, 0.12, own.polished, { under: 0.8 });
  }
  slab(b, -b.w + 0.3, b.w - 0.3, -C.cross, C.cross, -b.thick - 0.12, -b.thick + 0.3, 0.1, own.polished, { under: 0.95 });
  const [wx, wl, ww] = C.window, h = -b.thick - 0.12;
  for (const s of [1, -1]) {
    const face = (len, wide, lift, list, grey) => { const P = stadium(0, 0, len, wide, 8); list.push(surf(2, P.length + 1, (i, j) => { const p = i ? P[j % P.length] : [0, 0]; const f = p[0] / b.R, r = b.R + h - lift; return [s * wx + p[1], r * Math.sin(f), b.top - b.R + r * Math.cos(f), 0, -Math.sin(f), -Math.cos(f), 0, 0, grey]; })); };
    face(wl + 0.3, ww + 0.3, 0.008, own.small, 0.6); face(wl, ww, 0.016, own.dark, 1);
  }
  for (const k of Object.keys(own)) for (const g of own[k]) out[k].push(g.translate(0, b.at, 0));

  const group = new THREE.Group(), add = (n, g, mat, shadow = true) => { const m = new THREE.Mesh(g, mat); m.name = `strapclasp-${n}`; m.castShadow = m.receiveShadow = shadow; group.add(m); };
  group.rotation.x = Math.PI; group.position.set(0, 0, S.at(S.half, 0)[1]);
  add('plates', merge(plates), F.polished); add('polished', merge(out.polished), F.polishedAO); add('small', merge(out.small), F.small); add('dark', merge(out.dark), F.dark, false);
  add('oris', name, F.engrave, false);
  const wrap = new THREE.Group(); wrap.add(group);
  return { group: wrap };
}
