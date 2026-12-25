// The folding clasp with push pieces of the extra-large steel bracelet, closed: a block in the middle with slanted corners, a push piece in
// either flank, and two bowed blades, each a frame in one piece with the block and a tongue in it, hinged at its end. [R] read off
// WSTA0053-4 (side, 20.15 px a mm, traced) and WSTA0053-6 (from inside); [E] estimate. Lengths follow the centre plates' width.
//
// It is drawn in the block's own frame: x across as the watch's, y along the block towards 12, z from there towards the wrist, 0 in the
// middle of the block. Seen from the wrist it is upright with 12 above, and so are its words.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe } from '../../kit/geo.js';
import { domed, plate as blank } from '../../kit/finishes.js';
import { Bins, linkOf, onFlank, shapes } from './bracelet.js';
import { engrave } from './engrave.js';
import { sans, script } from './lettering.js';

const { PI, sin, cos, hypot, min, max, abs, sign } = Math, TAU = 2 * PI;
const smooth = (t) => { const c = min(1, max(0, t)); return c * c * (3 - 2 * c); };

/** NOT IN DIMS, mm at a centre plate 15.4 wide. */
const C = {
  plateW: 15.4,
  off: 1.38, gap: 0.67, tilt: 3.3,                       // [R] the block's middle towards 12 from the middle link's; between the two; degrees
  up: 1.75, low: -1.73,                                  // [R] the block's two faces
  flat: 3.57, end: 5.95, ease: 7.17,                     // [R] its flank is straight to here, its inside ends here, and it has run out into the blade here
  wide: 7.35, blade: 6.1, tongue: 2.93, seam: 0.05,      // [R] half widths, and the line round the tongue
  eye: [18.8, 3.8], eyeR: 1.2, pinR: 0.92,               // [R] the hinge and its domed pin
  outer: [[3.57, -1.73], [5.95, -1.13], [9.5, -0.1], [13.4, 1.03], [17, 2.02]],                       // [R] a blade's outside, and its inside
  inner: [[5.95, 1.75], [7, 1.42], [8.2, 1.17], [9.6, 1.12], [11.2, 1.38], [13, 1.82], [14.6, 2.25], [16, 2.75], [17, 3.42]],
  from: -72, to: 162,                                    // degrees on the hinge where the two run into it
  sink: 0.6, sinkL: 4.5,                                 // [R] the tongue lies so much lower at the block, and is level with its frame after so much
  push: { y: 0.05, z: -0.28, l: 2.7, w: 0.85, x: 8.95, round: 0.32, holeL: 2.95, holeW: 1.06 },       // [R] half length and half width
  screw: { x: 5.35, y: -1.15, r: 0.6, slot: 0.1, turn: 42 },
  cartier: [2.4, 1.8], steel: [-2.5, 10.9, 1.25],        // [R] height of the middle and size; height of the middle, length, capitals
};

/** A smooth line through points (Catmull-Rom), n steps to a gap, from the height ya on. */
function through(pts, n) {
  const at = (i) => pts[min(max(i, 0), pts.length - 1)], out = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = i ? 1 : 0; k <= n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)));
  }
  return out;
}
/** m points at even steps of y along a line that rises in y. */
const evenly = (line, m) => Array.from({ length: m + 1 }, (_, k) => { const y = line[0][0] + (line[line.length - 1][0] - line[0][0]) * k / m; let i = 1; while (i < line.length - 1 && line[i][0] < y) i++; const [a, b] = [line[i - 1], line[i]]; return [y, a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0])]; });
/** Points with their normals, [y, z, ny, nz]; side: +1 for a face that looks to +z. Points that bring a normal keep it. */
const faced = (line, side) => line.map((p, i) => { if (p.length > 2) return p; const a = line[max(i - 1, 0)], b = line[min(i + 1, line.length - 1)], l = hypot(b[0] - a[0], b[1] - a[1]), s = side * sign(b[0] - a[0]); return [p[0], p[1], -s * (b[1] - a[1]) / l, s * (b[0] - a[0]) / l]; });

/** A skin between two rows of points { p, n }; each quad is turned the way its normals look. */
export function skin(A, B, mirror) {
  const P = [], N = [], U = [], m = mirror ? -1 : 1, v = (q) => { P.push(q.p[0], m * q.p[1], q.p[2]); N.push(q.n[0], m * q.n[1], q.n[2]); U.push(m * q.p[1] / BRUSH_TILE, q.p[0] / BRUSH_TILE + (abs(q.n[0]) > 0.7 ? q.p[2] / BRUSH_TILE : 0)); };
  for (let i = 0; i + 1 < A.length; i++) for (const [a, b, c] of [[A[i], A[i + 1], B[i + 1]], [A[i], B[i + 1], B[i]]]) {
    const e = b.p.map((q, k) => q - a.p[k]), f = c.p.map((q, k) => q - a.p[k]), w = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], d = w[0] * (a.n[0] + b.n[0] + c.n[0]) + w[1] * (a.n[1] + b.n[1] + c.n[1]) + w[2] * (a.n[2] + b.n[2] + c.n[2]);
    if (hypot(...w) < 1e-9) continue;
    for (const q of (d > 0) !== !!mirror ? [a, b, c] : [a, c, b]) v(q);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}

/**
 * A body between an outer and an inner line of points (as many in both), from x0(y) to x1(y), its four long edges rounded by r0 and r1.
 * flanks: which of its two sides get a face. mirror: drawn for the 6 o'clock side.
 */
function body(out, { outer, inner, x0, x1, r0, r1, flanks = [true, true], mirror = false }) {
  const O = faced(outer, -1), I = faced(inner, 1), slope = (x, y) => (x(y + 0.01) - x(y - 0.01)) / 0.02, add = (bin, a, b) => out.add(bin, skin(a, b, mirror));
  // the row on a face (F: O or I) near side s, at the angle a round the edge: 0 on the face, 90 on the flank
  const row = (F, s, a) => F.map(([y, z, ny, nz]) => {
    const x = s < 0 ? x0 : x1, r = s < 0 ? r0 : r1, k = -s * slope(x, y), l = hypot(1, k), S = [s / l, k / l, 0], c = cos(a), q = sin(a);
    return { p: [x(y) - s * r * (1 - q), y - ny * r * (1 - c), z - nz * r * (1 - c)], n: [S[0] * q, ny * c + S[1] * q, nz * c + S[2] * q] };
  });
  for (const F of [I, O]) {
    add('satin', row(F, -1, 0), row(F, 1, 0));
    for (const s of [-1, 1]) if (s < 0 ? r0 : r1) for (let i = 0; i < 2; i++) add('polished', row(F, s, i * PI / 4), row(F, s, (i + 1) * PI / 4));
  }
  [-1, 1].forEach((s, i) => { if (flanks[i]) add('satin', row(O, s, PI / 2), row(I, s, PI / 2)); });
}

export const stadium = (l, w, n = 10) => [1, -1].flatMap((s) => Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + PI * i / n; return [s * (l - w + w * cos(a)), s * w * sin(a), s * cos(a), s * sin(a)]; }));

export default (size) => ({
  buildClasp({ metal, model, renderer }) {
    const B = size.bracelet(model), o = B.spec, F = metal(model), S = o.clasp ? null : shapes(B), k = o.plateW / C.plateW, out = new Bins(), group = new THREE.Group(); group.name = 'clasp';
    const [ey, ez] = C.eye, wide = (y) => { const a = abs(y); return a <= C.flat ? C.wide : C.blade + (C.wide - C.blade) * max(0, 1 - (a - C.flat) / (C.ease - C.flat)) ** 1.9; };
    const ring = (a) => { const t = a * PI / 180; return [ey + C.eyeR * cos(t), ez + C.eyeR * sin(t), cos(t), sin(t)]; }, neg = (f) => (y) => -f(y), at = (v) => () => v;
    // where the block lies: under the middle link's underside, turned a little
    // `clasp` in the dims says so where it was read off itself (Française, WSTA0067-7)
    const own = o.clasp, tilt = own ? own.lean : C.tilt * PI / 180, place = new THREE.Matrix4().makeRotationX(tilt);
    if (own) place.setPosition(0, own.y, own.z - C.low * k); else place.setPosition(0, C.off * k, B.middle.P[1] + linkOf(o).down * o.padT + (C.gap - C.low) * k);
    place.multiply(new THREE.Matrix4().makeScale(k, k, k));

    // the block: its middle, and a slanted end on either side
    const line = (y0, y1, z, n) => Array.from({ length: n + 1 }, (_, i) => [y0 + (y1 - y0) * i / n, typeof z === 'function' ? z(y0 + (y1 - y0) * i / n) : z]);
    const edge = 0.12, outside = through([...C.outer, ring(C.from).slice(0, 2)], 8), back = (y) => { let i = 1; while (i < outside.length - 1 && outside[i][0] < y) i++; const [a, b] = [outside[i - 1], outside[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
    body(out, { outer: line(-C.flat, C.flat, C.low, 2), inner: line(-C.flat, C.flat, C.up, 2), x0: at(-C.wide), x1: at(C.wide), r0: edge, r1: edge, flanks: [false, false] });
    const rows = 14, eyeN = 12, blade = { outer: outside.filter((p) => p[0] >= C.end - 1e-6), inner: through([...C.inner, ring(C.to).slice(0, 2)], 8) };
    const turned = (a0) => Array.from({ length: eyeN }, (_, i) => ring(a0 * (1 - (i + 1) / eyeN)));
    const outer = [...evenly([[C.end, back(C.end)], ...blade.outer.filter((p) => p[0] > C.end + 1e-6)], rows * 2), ...turned(C.from)], inner = [...evenly(blade.inner, rows * 2), ...turned(C.to)];
    const sunk = inner.map((p) => (p.length > 2 ? p : [p[0], p[1] - C.sink * max(0, 1 - (p[0] - C.end) / C.sinkL) ** 1.3])), deep = outer.map((p) => (p.length > 2 ? p : [p[0], p[1] + 0.12 * (1 - smooth((p[0] - 15) / 3))]));
    for (const mirror of [false, true]) {
      const run = (b) => body(out, { mirror, ...b });
      run({ outer: line(C.flat, C.end, back, 6), inner: line(C.flat, C.end, C.up, 6), x0: neg(wide), x1: wide, r0: edge, r1: edge });
      // the end of the block that is seen over the sunk tongue
      const T = C.tongue + C.seam, wall = (z) => [-T, T].map((x) => ({ p: [x, C.end, z], n: [0, 1, 0] })); out.add('satin', skin(wall(back(C.end)), wall(C.up), mirror));
      for (const s of [1, -1]) run({ outer, inner, x0: s > 0 ? at(T) : neg(wide), x1: s > 0 ? wide : at(-T), r0: s > 0 ? 0.04 : edge, r1: s > 0 ? edge : 0.04 });
      run({ outer: deep, inner: sunk, x0: at(-C.tongue), x1: at(C.tongue), r0: 0.04, r1: 0.04 });
      // dark in the lines beside the tongue
      const mid = (f) => outer.map((p, i) => [p[0] + (inner[i][0] - p[0]) * f, p[1] + (inner[i][1] - p[1]) * f]).slice(0, rows * 2 + 1);
      for (const s of [1, -1]) { const x = s * (C.tongue + C.seam / 2), one = (f, nz) => mid(f).map(([y, z]) => [-1, 1].map((e) => ({ p: [x + e * 0.1, y, z], n: [0, 0, nz] }))), q = one(0.45, 1), h = one(0.35, -1); for (const r of [q, h]) out.add('dark', skin(r.map((e) => e[0]), r.map((e) => e[1]), mirror)); }
      // the hinge's pin, a dome in a dark ring at either end
      for (const s of [1, -1]) {
        const on = (g) => onFlank(g, s, C.blade, (mirror ? -1 : 1) * ey, ez), r = C.pinR, R = 1.9, h = 0.34, a1 = Math.asin(r / R), z0 = h - R, rim = r - 0.02;
        out.add('dark', on(lathe([[[r + 0.07, 0.012], [r - 0.05, 0.012]]], { segs: 28 })));
        out.add('soft', on(lathe([[[rim, -0.05], [rim, z0 + R * cos(a1)]], Array.from({ length: 7 }, (_, i) => { const a = a1 * (1 - i / 6); return [rim / r * R * sin(a), z0 + R * cos(a)]; })], { segs: 28 })));
      }
      // the lug that carries the hinge, up into the link over it
      const links = own ? B.links.map((f) => [f, [[-f.len / 2, 0], [f.len / 2, 0]]]) : [...B.links.map((f, i) => [f, S.pads[i]]), ...B.plates.map((f, i) => [f, S.plates[i]])], e = (mirror ? -1 : 1) * ey, p = new THREE.Vector3(), inside = (z) => { p.set(0, e, z).applyMatrix4(place); return links.some(([f, poly]) => { const dy = p.y - f.P[0], dz = p.z - f.P[1], u = dy * f.T[0] + dz * f.T[1], v = dy * f.N[0] + dz * f.N[1]; return v > (own ? -0.6 : 0.1 - S.down) && v < 2 && u > poly.reduce((m, q) => min(m, q[0]), 9) && u < poly.reduce((m, q) => max(m, q[0]), -9); }); };
      let z = ez - C.eyeR; while (z > ez - 6 && !inside(z)) z -= 0.05;
      body(out, { outer: line(e - 0.6, e + 0.6, z, 2), inner: line(e - 0.6, e + 0.6, ez - 0.6, 2), x0: at(-C.tongue + 0.4), x1: at(C.tongue - 0.4), r0: 0.05, r1: 0.05 });
      for (const s of [1, -1]) { const w = (v) => [-1, 1].map((x) => ({ p: [x * (C.tongue - 0.45), e + s * 0.6, v], n: [0, s, 0] })); out.add('satin', skin(w(z), w(ez - 0.6))); }
    }

    // the block's flanks with the push pieces in them
    const P = C.push, hole = stadium(P.holeL, P.holeW);
    for (const s of [1, -1]) {
      const on = (g, x = C.wide) => { const q = onFlank(g, s, x, 0, 0); const U = q.attributes.uv, V = q.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, V.getY(i) / BRUSH_TILE, V.getZ(i) / BRUSH_TILE); return q; };
      const cx = s * P.y, turn = (l) => l.map(([u, v]) => new THREE.Vector2(u + cx, v + P.z)), shape = new THREE.Shape([[-C.flat, C.low + edge], [C.flat, C.low + edge], [C.flat, C.up - edge], [-C.flat, C.up - edge]].map((p) => new THREE.Vector2(...p))); shape.holes.push(new THREE.Path(turn(hole).reverse()));
      out.add('satin', on(new THREE.ShapeGeometry(shape)));
      const tube = (list) => list.slice(1).map((b, j) => skin([...list[j], list[j][0]], [...b, b[0]]));
      const loop = (l, inset, x, lean, inward) => l.map(([u, v, nu, nv]) => ({ p: [s * x, u - nu * inset + P.y, v - nv * inset + P.z], n: [s * sin(lean), (inward ? -1 : 1) * nu * cos(lean), (inward ? -1 : 1) * nv * cos(lean)] }));
      for (const g of tube([loop(hole, 0, C.wide, 0, true), loop(hole, 0, C.wide - 0.5, 0, true)])) out.add('dark', g);
      const floor = new THREE.ShapeGeometry(new THREE.Shape(turn(hole))); out.add('dark', on(floor, C.wide - 0.5));
      const cap = stadium(P.l, P.w), R = P.round, list = [loop(cap, 0, C.wide - 0.45, 0), loop(cap, 0, P.x - R, 0), ...Array.from({ length: 4 }, (_, i) => { const a = (i + 1) * PI / 8; return loop(cap, R * (1 - cos(a)), P.x - R + R * sin(a), a); })];
      for (const g of tube(list)) out.add('soft', g);
      const face = new THREE.ShapeGeometry(new THREE.Shape(turn(cap.map(([u, v, nu, nv]) => [u - nu * R, v - nv * R])))); out.add('soft', on(face, P.x));
    }

    // the small screw in its inside; the Française has a second one across from it [R] WSTA0067-9
    for (const w of own && own.screws === 2 ? [1, -1] : [1]) { const q = C.screw, a0 = Math.asin(q.slot / q.r), half = Array.from({ length: 11 }, (_, i) => { const a = a0 + (PI - 2 * a0) * i / 10; return [q.r * cos(a), q.r * sin(a)]; }), set = (g) => { g.rotateZ(q.turn * PI / 180); g.translate(w * q.x, w * q.y, C.up); return g; };
      out.add('dark', set(new THREE.CircleGeometry(q.r + 0.07, 28).translate(0, 0, 0.01)));
      for (const t of [0, PI]) { const h = blank(half, { z0: 0.005, z1: 0.07, bevel: 0.04, steps: 2 }); for (const g of [domed(h.top, [0, 0], q.r, 0.25), h.edge]) out.add('soft', set(g.rotateZ(t))); }
      out.add('engraved', set(new THREE.PlaneGeometry(2 * q.r - 0.04, 2 * q.slot + 0.02).translate(0, 0, 0.02))); }

    for (const m of out.meshes({ satin: F.satin, polished: F.polished, soft: F.soft, engraved: F.engraved, dark: F.dark }, 'clasp')) { m.geometry.applyMatrix4(place); group.add(m); }
    const { mesh, own: ours } = engrave({ W: 12.4, H: 2 * C.end - 0.3, top: C.up, F, renderer, words: (x, grow) => {
      script(x, 0, C.cartier[0], C.cartier[1], grow); const [y, len, cap] = C.steel; x.save(); x.scale(0.86, 1); sans(x, 'STAINLESS STEEL', 0, y - cap / 2, cap, len / 0.86, 0.155 + grow / cap, 1); x.restore();      // [R] narrow letters, well apart
    } });
    mesh.name = 'clasp, words'; mesh.updateMatrix(); mesh.geometry.applyMatrix4(mesh.matrix).applyMatrix4(place); mesh.position.set(0, 0, 0); group.add(mesh);
    return { group, dispose() { for (const m of ours) m.dispose(); } };
  },
});
