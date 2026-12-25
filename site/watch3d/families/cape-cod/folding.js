// The folding clasp: closed, as on the wrist. The maker's own picture of the titanium one from beneath, open, is the only one there is [R,
// laid square: 36 pixels a mm, taken 5 % smaller because it lies nearer to the camera than the strap]. The steel automatics' leather
// straps have "a steel folding clasp" [M] of which there is no picture: built here as the same clasp in steel [E]. No name can be read on
// it, so it has none.
//
// Beneath, on the skin: two blades side by side, wide and square at the buckle's end, waisted, running into one block at the other; between
// their wide ends the lock, a plate cut through like a squared S; a push button beside each. A steel pin crosses at the buckle's end,
// its ends in two round knobs outside the strap. On it hangs the buckle's frame, which lies outside on the strap, and the steel tongue.
//
// Places are (a, x, w) as band.buckle.point takes them: a mm along from the pin of band.js, + towards the 6 o'clock side; x across; w over
// the skin. On rubber the clasp lies on the skin, the short piece ends at its block and the long one lies on it. The leather strap is
// strap.js's and lies on the skin itself, folded round a pin at a 0: there the clasp hangs under it, as low as it is thick, and a flat link
// leads from the block back to that pin.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, BRUSH_TILE } from '../../kit/geo.js';
import { brightSteel } from './finish.js';
import { sectionOf } from './strap.js';
import { smooth } from './band.js';
import { clamp, mix, softPoly } from './case-parts.js';
import buckle from './buckle.js';

const PIN = [10.7, 1.02, 0.5];          // NOT IN DIMS, a and radius [R], height [E]
const KNOB = [0.95, 9.95];              // NOT IN DIMS [R] radius, and how far from the middle
const HIGH = 1.62;                      // NOT IN DIMS [E] the blades' thickness at the lock; the waists are thinner
const GAP = 3.1;                        // NOT IN DIMS [R] half the way between the blades
const BLADE = [[10.3, 8.2], [3.3, 8.2], [2.5, 8.0], [1.4, 7.0], [0.5, 6.1], [-0.6, 5.55], [-2.5, 5.38], [-7, 5.3], [-11, 5.4], [-12.8, 5.75], [-14.4, 6.6], [-16, 7.6]];      // NOT IN DIMS [R] a, and the blade's outer edge there
/** The block at the blades' other end, from a to a [R, its far end E]: the short piece of the rubber strap ends in it. */
export const BLOCK = [-15.2, -19.7];
const BUTTON = [9.05, 3.35, 1.7];         // NOT IN DIMS [R] from a to a, and how far it stands out
const SCREW = [6.1, 2.3, 5.75, 0.5];    // NOT IN DIMS [R] the screws in the blades: the middle between them and half their way apart in a, x, radius
const END = [11.7, 6.1];                // NOT IN DIMS [R] beyond the blades' flat a slanted face covers the pin up to here; outside this x the pin lies open in a notch
const LOCK = [6.3, 2.93];               // NOT IN DIMS [R] the lock plate's middle and half length
const FRAME = { rail: -1.0, wide: 1.6, high: 1.35, corner: 3.4 };       // NOT IN DIMS [R] the rail's middle, the frame's width; [E] its height
const TONGUE = [1.65, 1.15, 0.62];      // NOT IN DIMS [R] its width at the pin; [E] in the hole; its thickness
/** What the long piece of the rubber strap lies on, over the skin, at a. */
export const LIE = (a) => (HIGH + 0.13) * (1 - smooth((a - 11) / 9)) + 0.4 * smooth((-10.5 - a) / 4.5);

const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Turns a closed shape the right way out, by its volume. */
function outward(g) {
  const P = g.attributes.position.array, ix = g.index.array; let v = 0;
  for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3]; v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
  if (v < 0) { for (let t = 0; t < ix.length; t += 3) { const q = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = q; } const N = g.attributes.normal.array; for (let i = 0; i < N.length; i++) N[i] = -N[i]; }
  return g;
}
/** A solid through closed loops of places, all of one length, with flat ends. */
function solid(loops) {
  const n = loops.length, m = loops[0].length, uv = (i, j, o) => { o[0] = i * 0.6 / BRUSH_TILE; o[1] = j * 0.3 / BRUSH_TILE; };
  const side = gridGeo(n, m, (i, j, o) => { [o[0], o[1], o[2]] = loops[i][j]; }, uv, { closedJ: true });
  const caps = [0, n - 1].map((e) => {
    const l = loops[e], c = l.reduce((s, p) => add(s, p, 1 / m), [0, 0, 0]), g = new THREE.BufferGeometry(), P = [...c], U = [0, 0], ix = []; let up = [0, 0, 0];
    l.forEach((p, j) => { P.push(...p); U.push(j / m / 3, 0.1); const q = (j + 1) % m; ix.push(...(e ? [0, q + 1, j + 1] : [0, j + 1, q + 1])); up = add(up, cross(sub(p, c), sub(l[q], c)), e ? -1 : 1); }); up = unit(up);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: m + 1 }, () => up).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); return g;
  });
  return outward(merge([side, ...caps]));
}
/** Brushed along the band: coordinates by the place itself, along the wrist and across. */
function alongBand(g) {
  const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = -28 - p.getZ(i); u.setXY(i, 33 * Math.atan2(y, z) / BRUSH_TILE, (p.getX(i) + Math.hypot(y, z)) / BRUSH_TILE); } return g;
}
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
/** A curve through a list of [a, value], falling in a. */
const read = (list) => (a) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] > a) i++; const [p, q] = [list[i], list[i + 1]], t = clamp((p[0] - a) / (p[0] - q[0])), m = (k) => (k <= 0 || k >= list.length - 1 ? 0 : (list[k + 1][1] - list[k - 1][1]) / (list[k - 1][0] - list[k + 1][0]) * (p[0] - q[0])), u = 1 - t; return (1 + 2 * t) * u * u * p[1] + t * u * u * m(i) + t * t * (3 - 2 * t) * q[1] - t * t * u * m(i + 1); };

export default (size) => {
  const S = size.strap, own = (n, v) => size.own('folding', n, v), frame = own('FRAME', FRAME), blade = own('BLADE', BLADE), knob = own('KNOB', KNOB), tongue = own('TONGUE', TONGUE);

  /** The clasp's parts: put(a, x, w) gives a place, w over the clasp's own underside; roof(a) is the strap's upper face, floor(a) its
   *  underside, both over that; hole: the a of the hole in use. */
  function shapes({ put, roof, floor, hole, link }) {
    /** A bar along the clasp: at every a a box from x0 to x1 and w0 to w1 with round edges. */
    const box = (as, f, r = 0.16) => solid(as.map((a) => { const [x0, x1, w0, w1] = f(a); return softPoly([[x0, w0], [x1, w0], [x1, w1], [x0, w1]], r, 3).map(([x, w]) => put(a, x, w)); }));
    /** The same with its two ends eased. */
    const block = (a0, a1, x0, x1, w0, w1, r = 0.16) => { const e = [0, 0.3, 0.7, 1].map((t) => [r * (1 - Math.cos(t * Math.PI / 2)), r * (1 - Math.sin(t * Math.PI / 2))]), n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 1.5)), way = Math.sign(a1 - a0), list = [...e.map(([d, i]) => [a0 + way * d, i]), ...range(a0 + way * r, a1 - way * r, n + 1).slice(1, -1).map((a) => [a, 0]), ...e.slice().reverse().map(([d, i]) => [a1 - way * d, i])], of = new Map(list); return box(list.map((q) => q[0]), (a) => { const i = of.get(a); return [x0 + i, x1 - i, w0 + i, w1 - i]; }, r); };
    const matt = [], steel = [], bright = [], dark = [], wideTo = link ? 6.4 : 99, outer = (a) => Math.min(read(blade)(a), a < -8 ? wideTo : 99), thick = (a) => mix(HIGH, 1.15, smooth((3 - a) / 4) * (1 - smooth((-11 - a) / 3)));

    // ---- the blades and their block
    for (const s of [1, -1]) {
      const as = [10.3, 10.27, 10.2, 10.1, ...range(9.4, 3.6, 5), ...range(3.2, -1, 13), ...range(-2, -10, 6), ...range(-10.8, -15.8, 11)], inset = (a) => (a > 10.1 ? 0.2 - Math.sqrt(Math.max(0, 0.04 - (a - 10.1) ** 2)) : 0);
      matt.push(box(as, (a) => { const i = inset(a), p = [s * (GAP + i), s * (outer(a) - i)].sort((x, y) => x - y); return [...p, i, thick(a) - i]; }, 0.2));
      const [b0, b1, out] = BUTTON, bs = range(0, 1, 18).map((t) => mix(b0, b1, 0.5 - 0.5 * Math.cos(Math.PI * t))), reach = (a) => 7.9 + (out + 0.3) * (1 - Math.abs((a - (b0 + b1) / 2) / ((b0 - b1) / 2)) ** 3.2) ** 0.55;
      bright.push(box(bs, (a) => [s * 7.6, s * Math.max(7.75, reach(a))].sort((x, y) => x - y).concat([0.22, HIGH - 0.12]), 0.3));
      // the screw, a slot in its head
      const [sa, sd, sx, sr] = SCREW, a0 = sa - s * sd, disc = (r, w) => Array.from({ length: 28 }, (_, i) => { const t = Math.PI * 2 * i / 28; return put(a0 + r * Math.cos(t), s * sx + r * Math.sin(t), w); });
      steel.push(solid([disc(sr, 0.1), disc(sr, 0.0), disc(sr - 0.05, -0.03)])); dark.push(solid([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [p, q]).reduce((l, [p, q]) => { const c = Math.cos(1.1 + s * 0.3), k = Math.sin(1.1 + s * 0.3), u = p * (sr - 0.06), v = q * 0.075; l[0].push(put(a0 + u * c - v * k, s * sx + u * k + v * c, 0.05)); l[1].push(put(a0 + u * c - v * k, s * sx + u * k + v * c, -0.045)); return l; }, [[], []])));
    }
    const [c0, c1] = BLOCK, wideAt = link ? 6.9 : S.half1 + 0.5, tall = link ? HIGH : HIGH + 0.45;
    matt.push(box([c0 + 0.6, c0 + 0.5, c0 + 0.2, c0 - 0.6, c0 - 1.4, -17.4, -18.4, c1 + 0.3, c1 + 0.08, c1], (a) => { const f = smooth((c0 + 0.6 - a) / 2), e = a > c0 ? 0.35 * (a - c0) : a < c1 + 0.3 ? 0.3 - Math.sqrt(Math.max(0, 0.09 - (c1 + 0.3 - a) ** 2)) : 0; return [-mix(Math.min(7.4, wideAt - 0.4), wideAt, f) + e, mix(Math.min(7.4, wideAt - 0.4), wideAt, f) - e, e, mix(HIGH - 0.1, tall, f) - e]; }, 0.4));

    // ---- between the blades: the slanted ends over the pin, on each side of the tongue, the lock, the end of its bed, and the bed itself
    const [e1, ex] = END, wedge = (x0, x1, from, w0) => { const p = [[from, w0], [10.32, w0], [e1, 0.85], [e1, HIGH - 0.02], [from, HIGH - 0.02]], r = 0.08, d = Math.sign(x1 - x0); return solid([[x0, r], [x0 + d * 0.03, 0.03], [x0 + d * r, 0], [x1 - d * r, 0], [x1 - d * 0.03, 0.03], [x1, r]].map(([x, i]) => softPoly([[p[0][0] + i, p[0][1] + i], [p[1][0] - i * 0.3, p[1][1] + i], [p[2][0] - i, p[2][1] + i * 0.3], [p[3][0] - i, p[3][1] - i], [p[4][0] + i, p[4][1] - i]], 0.1, 3).map(([a, w]) => put(a, x, w)))); };
    for (const s of [1, -1]) matt.push(wedge(s * (GAP - 0.02), s * ex, 9.7, 0.02), wedge(s * 0.98, s * (GAP + 0.3), 9.32, 0.22));
    matt.push(block(3.28, 1.4, -GAP - 0.3, GAP + 0.3, 0.24, HIGH)); dark.push(block(9.4, 3.0, -GAP - 0.2, GAP + 0.2, 1.12, HIGH - 0.03, 0.05));
    matt.push(lock(put));

    // ---- the pin and its knobs
    const [pa, pw, pr] = PIN, ring = (x, r, da = 0, dw = 0) => Array.from({ length: 28 }, (_, i) => { const t = Math.PI * 2 * i / 28; return put(pa + da + r * Math.cos(t), x, pw + dw + r * Math.sin(t)); }), [kr, kx] = knob;
    steel.push(solid(range(-9.4, 9.4, 10).map((x) => ring(x, pr))));
    // the frame: one bar with round edges, from a knob along the strap, across it at the rail and back to the other knob
    const top = Math.max(...[-0.9, -0.5, 0, 0.5, 0.9].map((d) => roof(frame.rail + d * frame.wide / 2))) + 0.06 + frame.high / 2, X = Math.max(kx, S.half1 + 0.3 + frame.wide / 2), R = frame.corner, way = [];
    for (const a of range(pa, frame.rail + R, 16)) way.push([a, X]);
    for (let i = 1; i <= 12; i++) { const t = Math.PI / 2 * i / 12; way.push([frame.rail + R - R * Math.sin(t), X - R * (1 - Math.cos(t))]); }
    for (const x of range(X - R, 0, 6).slice(1)) way.push([frame.rail, x]);
    const line = [...way, ...way.slice(0, -1).reverse().map(([a, x]) => [a, -x])], rise = (a) => mix(pw, top, 1 - (1 - clamp((pa - a) / (pa - frame.rail))) ** 3);
    const section = softPoly([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], 0.36, 5);
    bright.push(solid(line.map(([a, x], i) => {
      const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], d = unit([q[0] - p[0], q[1] - p[1], 0]), end = Math.min(i, line.length - 1 - i), k = mix(0.86, 1, smooth(end / 6)), c = put(a, x, rise(a)), e = 0.05;
      const t = unit(sub(put(a + d[0] * e, x + d[1] * e, rise(a + d[0] * e)), put(a - d[0] * e, x - d[1] * e, rise(a - d[0] * e)))), u = unit(sub(put(a - d[1] * e, x + d[0] * e, rise(a)), put(a + d[1] * e, x - d[0] * e, rise(a)))), side = unit(sub(u, t.map((v) => v * (u[0] * t[0] + u[1] * t[1] + u[2] * t[2])))), up = cross(t, side);
      return section.map(([y, z]) => add(add(c, side, y * frame.wide * k), up, z * frame.high * k));
    })));
    for (const s of [1, -1]) bright.push(solid(range(-1, 1, 12).map((v) => { const c = Math.max(0.03, Math.sqrt(1 - Math.min(1, Math.abs(v)) ** 2.6)); return ring(s * (X + v * kr * 1.02), kr * c); })));

    // ---- the tongue: round the pin, under the strap, up through the hole and on to the rail
    const [tw, th, tt] = tongue, path = []; for (let i = 0; i <= 14; i++) { const t = mix(-2.6, 1.75, i / 14), r = pr + tt / 2; path.push([pa + r * Math.cos(t), pw + r * Math.sin(t), 0]); }
    const from = path[path.length - 1], via = [[mix(from[0], hole, 0.55), Math.min(floor(mix(from[0], hole, 0.55)) - tt / 2 - 0.04, mix(from[1], floor(hole), 0.5)), 0.4], [hole + 0.2, floor(hole) + 0.25, 1], [hole - 0.22, roof(hole) - 0.1, 1], [hole - 1.9, mix(roof(hole), top + frame.high / 2, 0.62) + tt / 2, 1], [frame.rail + 0.3, top + frame.high / 2 + tt / 2 - 0.02, 1], [frame.rail - 0.75, top + frame.high / 2 + tt / 2 - 0.12, 1]];
    const curve = new THREE.CatmullRomCurve3([path[path.length - 3], from, ...via].map((p) => new THREE.Vector3(...p)), false, 'centripetal'), pts = curve.getPoints(64), start = new THREE.Vector3(...from), near = pts.reduce((b, p, i) => (p.distanceTo(start) < pts[b].distanceTo(start) ? i : b), 0), i0 = pts.findIndex((p, i) => i > near && p.distanceTo(start) > 0.3); for (const p of pts.slice(i0)) path.push([p.x, p.y, clamp(p.z)]);
    const flat = softPoly([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], 0.3, 4), last = path.length - 1;
    steel.push(solid(path.map(([a, w, f], i) => { const p = path[Math.max(0, i - 1)], q = path[Math.min(last, i + 1)], g = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / g, (q[0] - p[0]) / g], tip = i > last - 5 ? Math.sqrt(1 - ((i - last + 5) / 5.3) ** 2) : 1, wide = mix(tw, th, f) * mix(1, tip, 0.8); return flat.map(([x, z]) => put(a + n[0] * z * tt * tip, x * wide, w + n[1] * z * tt * tip)); })));

    // ---- under leather: the link from the block back to the pin in the strap's fold, with two cheeks that hold that pin
    if (link) {
      const up = -link.low + S.pinLoop / 2, x = S.half1 + 0.12;
      matt.push(block(c0 - 0.5, -1.7, -GAP + 0.25, GAP - 0.25, 1.05, HIGH - 0.06, 0.12), block(1.9, -1.9, -x - 0.6, x + 0.6, 1.2, HIGH - 0.04, 0.12));
      for (const s of [1, -1]) matt.push(solid([s * x, s * (x + 0.05), s * (x + 0.55), s * (x + 0.6)].map((q, i) => { const e = i % 3 ? 0 : 0.05; return softPoly([[-1.7 + e, 1.3], [1.7 - e, 1.3], [1.05 - e, up + 0.95 - e], [-1.05 + e, up + 0.95 - e]], [0.1, 0.1, 0.8, 0.8], 5).map(([a, w]) => put(a, q, w)); })));
      steel.push(solid(range(-x - 0.3, x + 0.3, 8).map((q) => Array.from({ length: 24 }, (_, i) => { const t = Math.PI * 2 * i / 24; return put(0.55 * Math.cos(t), q, up + 0.55 * Math.sin(t)); }))));
    }
    return { matt, steel, bright, dark };
  }

  /** The lock's plate, of the blades' metal, cut through like a squared S: seen from the skin with the pin below, its upper arm goes right [R]. */
  function lock(put) {
    const half = [[-1.2, 1.5], [-1.2, -1.18], [-2.75, -1.18], [-2.75, -1.5]], cut = [...half, ...half.map(([x, a]) => [-x, -a])], x = GAP + 0.15, [mid, L] = LOCK, outline = [[-x, -L], [x, -L], [x, L], [-x, L]];
    const round = (p, r) => { const v = p.map(([a, b]) => new THREE.Vector2(a, b)); if (THREE.ShapeUtils.area(v) < 0) p = p.slice().reverse(); return softPoly(p, r, 3); };
    const rims = [round(outline, 0.1), round(cut, 0.12)], P = [], N = [], ix = [], at = ([q, a], w) => put(mid - a, q, w), corner = (p, n) => { P.push(...p); N.push(...n); return P.length / 3 - 1; }, down = unit(sub(put(mid, 0, 0), put(mid, 0, 1)));
    const pts = rims.flat(), flat = (w, n) => { const id = pts.map((p) => corner(at(p, w), n)); for (const t of THREE.ShapeUtils.triangulateShape(rims[0].map((p) => new THREE.Vector2(...p)), [rims[1].map((p) => new THREE.Vector2(...p))])) face(...t.map((i) => id[i])); };
    const face = (a, b, c) => { const v = (i) => P.slice(i * 3, i * 3 + 3), g = cross(sub(v(b), v(a)), sub(v(c), v(a))), n = N.slice(a * 3, a * 3 + 3); ix.push(...(g[0] * n[0] + g[1] * n[1] + g[2] * n[2] > 0 ? [a, b, c] : [a, c, b])); };
    flat(0.34, down); flat(0.95, down.map((v) => -v));
    rims.forEach((l, k) => l.forEach((p, i) => { const q = l[(i + 1) % l.length], g = Math.hypot(q[0] - p[0], q[1] - p[1]); if (g < 1e-6) return; const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], s = k ? -0.1 : 0.1, n = unit(sub(at([m[0] + (q[1] - p[1]) / g * s, m[1] - (q[0] - p[0]) / g * s], 0.5), at(m, 0.5))), id = [at(p, 0.34), at(q, 0.34), at(q, 0.95), at(p, 0.95)].map((c) => corner(c, n)); face(id[0], id[1], id[2]); face(id[0], id[2], id[3]); }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((_, i) => (i % 3 ? [] : [P[i] / BRUSH_TILE, P[i + 1] / BRUSH_TILE])), 2)); g.setIndex(ix); return g;
  }

  return {
    async buildBuckle(kit, { rubber = false } = {}) {
      const { metals, rooms, path, model, report, M } = kit, band = path(model), group = new THREE.Group(), made = []; group.name = 'buckle';
      const metal = metals.of ? metals.of(model) : metals, hole = S.barA - S.tongueA, sOf = (a) => band.hole + hole - a, long = sectionOf(size, band, band.long), low = rubber ? 0 : -HIGH - 0.1;
      const floor = rubber ? LIE : (a) => band.over(band.pin + a) - low, roof = rubber ? (a) => LIE(a) + band.long.thick(sOf(a)) : (a) => band.over(band.pin + a) + long.top(sOf(a)) - low;
      const parts = shapes({ put: (a, x, w) => band.buckle.point(a, x, w + low), floor, roof, hole, link: rubber ? null : { low } });
      const add_ = (list, m, name) => { const o = new THREE.Mesh(alongBand(merge(list)), m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
      let shine = metal.blasted;
      if (!shine) { shine = brightSteel(M.polished, rooms, { rough: 0.1 }); shine.color.copy(metal.polish.color); shine.emissive.copy(metal.polish.emissive); shine.envMapIntensity = 1.35; shine.name = 'clasp, polished'; made.push(shine); }       // as the pin buckle's
      add_(parts.matt, metal.blasted || metal.satin, 'clasp-blades'); add_(parts.bright, shine, 'clasp-frame'); add_(parts.steel, metals.hand, 'clasp-steel'); add_(parts.dark, metals.dark, 'clasp-gaps');
      if (!rubber) {
        // the keepers are the pin buckle's own: built with it, taken from it. What it says about the rest of itself does not hold here
        const before = report.warnings.length, other = (await buckle(size).buildBuckle(kit)).group;
        report.warnings.push(...report.warnings.splice(before).filter((t) => /keeper/.test(t)));
        for (const o of [...other.children]) if (/^keeper/.test(o.name)) group.add(o); else o.geometry.dispose();
      }
      return { group, dispose() { for (const m of made) m.dispose(); } };
    },
  };
};
