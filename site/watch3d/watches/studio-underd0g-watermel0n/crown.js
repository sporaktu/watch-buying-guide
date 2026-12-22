// The fluted crown with the barred zero sunk in its flat end, and the two pushers: plain polished blocks on round stems.
// The crown is built along +Z and laid along the watch's +X, the zero upright with 12 up (a real crown stops at any turn).
// Marks: [R] read off a picture, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly, lathe, merge, polyArea, DEG, TAU } from '../../kit/geo.js';
import { D } from './dims.js';

const TEETH = 32;             // NOT IN DIMS: [R] nav-crown.png: seven valleys near the middle lie 10.9 to 11.1 degrees apart round the crown, so 32 or 33
const DEPTH = 0.28;           // [R] the same picture: the pointed ends of the valleys run 0.22 past the teeth's, on a slope of about 45 degrees
const STEM = 1.2;             // [R] the bright neck between crown and case
const MARK = 3.75, SUNK = 0.14, SLOPE = 0.07;   // [R] ww2021-desertsky-strap-edge.jpg: the zero is 0.6 of the crown's width tall, its ground frosted; its depth and the slope of its sides are [E]
const BEVEL = 0.22;           // [R] nav-crown.png and card: the bright edge round each pusher
// The barred zero is the bold theta of lettering.js (its strokes, 0.29 of its width, match the crown's). That file hands out a painter for
// canvases, not outlines, so its two curves and the bar are repeated here. Units: 1/1000 em.
const ZERO = { outer: [[517, 353], [517, 554, 481, 724, 273, 724], [70, 724, 29, 561, 29, 357], [29, 159, 68, -9, 273, -9], [417, -9, 517, 73, 517, 353]],
  hole: [[377, 356], [377, 157, 348, 111, 273, 111], [202, 111, 169, 147, 169, 358], [169, 564, 198, 611, 273, 611], [342, 611, 377, 576, 377, 356]], bar: [302, 416], mid: [273, 357.5], high: 733 };

const traced = (c, n = 14) => { const k = MARK / ZERO.high, out = []; let p = c[0];
  for (const [a, b, d, e, f, g] of c.slice(1)) { for (let i = 0; i < n; i++) { const t = i / n, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; out.push([w[0] * p[0] + w[1] * a + w[2] * d + w[3] * f, w[0] * p[1] + w[1] * b + w[2] * e + w[3] * g]); } p = [f, g]; }
  return out.map(([x, y]) => [(x - ZERO.mid[0]) * k, (y - ZERO.mid[1]) * k]); };
/** Cuts a closed line at height y and keeps the part above it (or below). */
const cutAt = (poly, y, above) => { const out = [], keep = (p) => (above ? p[1] >= y : p[1] <= y);
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; if (keep(p)) out.push(p); if (keep(p) !== keep(q)) { const t = (y - p[1]) / (q[1] - p[1]); out.push([p[0] + (q[0] - p[0]) * t, y]); } });
  return out; };

/** Collects flat-sided pieces with a normal and a grey at every corner. */
function pieces() {
  const P = [], N = [], C = [];
  const tri = (p, n, c) => {
    const [a, b, d] = p, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const out = (uy * vz - uz * vy) * n[0][0] + (uz * vx - ux * vz) * n[0][1] + (ux * vy - uy * vx) * n[0][2] > 0;
    for (const i of out ? [0, 1, 2] : [0, 2, 1]) { const l = Math.hypot(...n[i]); P.push(...p[i]); N.push(n[i][0] / l, n[i][1] / l, n[i][2] / l); C.push(c[i], c[i], c[i]); }
  };
  const quad = (p, n, c = [1, 1, 1, 1]) => { for (const k of [[0, 1, 2], [0, 2, 3]]) tri(k.map((i) => p[i]), k.map((i) => n[i]), k.map((i) => c[i])); };
  const geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
  return { tri, quad, geo };
}
const flat = (tris, z) => { const k = pieces(), up = [0, 0, 1]; for (const t of tris) k.tri(t.map(([x, y]) => [x, y, z]), [up, up, up], [1, 1, 1]); return k; };
const filled = (contour, holes = []) => { const v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), all = [contour, ...holes].flat(); return THREE.ShapeUtils.triangulateShape(v(contour), holes.map(v)).map((f) => f.map((i) => all[i])); };

function crown() {
  const R = D.crownR, V = R - DEPTH, L = D.crownX1 - D.crownX0, k = pieces(), at = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z], CREST = 0.05;
  const front = (r) => L - 0.03 - 0.8 * (r - V), back = (r) => 0.4 + 0.45 * (r - V), grey = (r) => 0.55 + 0.45 * (r - V) / DEPTH;
  const rim = [];               // a valley, then the two corners of the crest, for each tooth
  for (let i = 0; i < TEETH; i++) for (const [t, r] of [[0, V], [0.5 - CREST, R], [0.5 + CREST, R]]) rim.push([(i + t) * TAU / TEETH, r]);
  rim.push([TAU, V]);
  for (let j = 0; j < rim.length - 1; j++) {
    const [a, r] = rim[j], [b, q] = rim[j + 1], p0 = at(a, r, 0), p1 = at(b, q, 0), l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = [(p1[1] - p0[1]) / l, (p0[0] - p1[0]) / l], c = [grey(r), grey(q), grey(q), grey(r)];
    const lean = (s) => [n[0] + s * 0.1 * (p1[0] - p0[0]) / l, n[1] + s * 0.1 * (p1[1] - p0[1]) / l, 0];   // each flank a little hollow, so that it carries a gradient
    k.quad([at(a, r, back(r)), at(b, q, back(q)), at(b, q, front(q)), at(a, r, front(r))], [lean(1), lean(-1), lean(-1), lean(1)], c);
    const f = (x) => at(x, 0.8, 1), g = (x) => at(x, 0.45, -1), i = V - 0.02;
    if (r + q > 2 * V) for (const [z, m, e] of [[front, f, front(V)], [back, g, back(V)]]) k.quad([at(a, r, z(r)), at(b, q, z(q)), at(b, i, e), at(a, i, e)], [m(a), m(b), m(b), m(a)]);
  }
  // the end: a narrow turned slope inside the teeth, then the flat with the zero let into it; behind, the slope down to the neck
  const rf = V - 0.14, turned = lathe([[[V, front(V) - 0.01], [V - 0.05, L - 0.012], [rf, L]], [[1.95, 0], [V, 0.41]], [[STEM - 0.1, 0], [1.95, 0]], [[STEM, -1.9], [STEM, 0.05]]], { segs: 96, shade: (r, z) => (z < 0.42 ? 0.6 : 1) }).toNonIndexed();
  const outer = traced(ZERO.outer), hole = traced(ZERO.hole), bar = ZERO.bar.map((y) => (y - ZERO.mid[1]) * MARK / ZERO.high), islands = [cutAt(hole, bar[1], true), cutAt(hole, bar[0], false)];
  const ring = Array.from({ length: 96 }, (_, i) => [rf * Math.cos(TAU * i / 96), rf * Math.sin(TAU * i / 96)]);
  const face = flat([...filled(ring, [outer]), ...islands.flatMap((p) => filled(p))], L), ccw = (p) => (polyArea(p) > 0 ? p : p.slice().reverse()), low = (p, d) => insetPoly(ccw(p), d), floor = flat(filled(low(outer, SLOPE), islands.map((p) => low(p, -SLOPE))), L - SUNK);
  // the sides lean, so that the sign keeps a line of light round it even looked at end on
  for (const [line, d] of [[outer, SLOPE], [islands[0], -SLOPE], [islands[1], -SLOPE]]) {
    const top = ccw(line), foot = low(line, d), s = -Math.sign(d);
    const sides = top.map((p, i) => { const q = top[(i + 1) % top.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return l < 1e-6 ? null : [s * (q[1] - p[1]) / l, s * (p[0] - q[0]) / l]; });
    // smooth round the curves, sharp where the bar meets them: a corner takes both sides' mean only if they nearly agree
    const mean = (a, b) => { const m = b && a[0] * b[0] + a[1] * b[1] > 0.8 ? [a[0] + b[0], a[1] + b[1]] : a, l = Math.hypot(...m); return [m[0] / l, m[1] / l, SLOPE / SUNK]; };
    const near = (i, step) => { for (let k = 1; k < top.length; k++) { const n = sides[(i + step * k + k * top.length) % top.length]; if (n) return n; } return null; };
    top.forEach((p, i) => { const k = (i + 1) % top.length, n = sides[i]; if (!n) return; const from = mean(n, near(i, -1)), to = mean(n, near(i, 1));
      face.quad([[...p, L], [...top[k], L], [...foot[k], L - SUNK], [...foot[i], L - SUNK]], [from, to, to, from], [1, 1, 0.6, 0.6]); });
  }
  // glyph's right to the back of the watch, its top to 12, its face out along 3 o'clock
  const lay = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(D.crownX0, 0, D.crownZ);
  return { steel: merge([k.geo(), turned, face.geo()]).applyMatrix4(lay), ground: floor.geo().applyMatrix4(lay) };
}

/** A block about its own middle, half sizes h, every edge bevelled by b. Its faces are very slightly full, so each carries a gradient. */
function block(h, b) {
  const k = pieces(), S = [1, -1], F = 0.05;
  const corner = (s, axis) => s.map((v, i) => v * (h[i] - (i === axis ? 0 : b)));
  for (let x = 0; x < 3; x++) {
    const y = (x + 1) % 3, z = (x + 2) % 3, sign = (a, c, d) => { const s = [0, 0, 0]; s[x] = a; s[y] = c; s[z] = d; return s; };
    for (const a of S) { 
      const at = (p, q) => { const o = [0, 0, 0]; o[x] = a * h[x]; o[y] = p * (h[y] - b); o[z] = q * (h[z] - b); return o; }, lean = (p, q) => { const n = [0, 0, 0]; n[x] = a; n[y] = p * F; n[z] = q * F; return n; }, G = 4;   // in small squares, or the reflections break along a diagonal
      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map((v) => v.map((w) => 2 * w / G - 1)); k.quad(c.map((v) => at(...v)), c.map((v) => lean(...v))); }
    }
    for (const c of S) for (const d of S) { const n = sign(0, c, d), p = sign(1, c, d), q = sign(-1, c, d); k.quad([corner(p, y), corner(q, y), corner(q, z), corner(p, z)], [n, n, n, n]); }
  }
  for (const a of S) for (const c of S) for (const d of S) { const s = [a, c, d]; k.tri([corner(s, 0), corner(s, 1), corner(s, 2)], [s, s, s], [1, 1, 1]); }
  return k.geo();
}

export function buildCrown({ F, report }) {
  const group = new THREE.Group(), pushers = {}, C = crown();
  const add = (g, m, name, to = group) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  add(C.steel, F.steelAO, 'crown'); add(C.ground, F.blast, 'crown mark');

  // a pusher along +X. The block's inner end stops short of the band by its own travel and a little more, out of sight under the bezel
  const inEnd = D.bandR + D.pusherTravel + 0.05, deep = (D.pusherR - inEnd) / 2, lie = (g) => g.rotateY(Math.PI / 2);
  const cap = merge([block([deep, D.pusherW / 2, D.pusherH / 2], BEVEL).translate(D.pusherR - deep, 0, 0), lie(lathe([[[0.85, 17.8], [0.85, inEnd + 0.1]]], { segs: 40, shade: () => 0.8 })).toNonIndexed()]);
  const collar = lie(lathe([[[1.2, 18.2], [1.2, 19.18]], [[1.2, 19.18], [1.14, 19.24]], [[1.14, 19.24], [0.95, 19.24]], [[0.95, 19.24], [0.95, 18.4]]], { segs: 48 }));   // [E]
  for (const [key, s] of [['start', 1], ['reset', -1]]) {
    const object = new THREE.Group(); object.name = `pusher ${key}`; object.rotation.z = s * D.pusherDeg * DEG; group.add(object);
    const moving = add(cap, F.steelAO, `${object.name} block`, object); add(collar, F.steel, `${object.name} collar`, object).position.z = moving.position.z = D.pusherZ;
    pushers[key] = { object, set(t) { moving.position.x = -Math.min(1, Math.max(0, t)) * D.pusherTravel; } };
  }
  let triangles = 0; group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (report) { report.crown = { triangles, teeth: TEETH }; if (triangles > 70000) report.warnings.push(`crown: ${triangles} triangles, over 70000`); }
  return { group, pushers };
}
