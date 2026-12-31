// The steel bracelet: both end links, ten links and a half link on each half, hung on the loop band.js solves. clasp.js takes
// over at each half's last pin and builds with the small mesher below, so a clasp link is made the way every other link is.
//
// A LINK IS ONE PIECE OF STEEL. Here it is three closed bars laid side by side, a tongue between two ears, whose tops share one
// height, one normal and one grain from edge to edge where they stand together, so no seam shows there (tricks: NOTES.md).
//   Brushed: tops, wrist side and flanks. Polished: the round end of every ear and tongue, the thin edge round each flank.
//   (Tissot's three-quarter picture from 6 o'clock and Time+Tide's: ears AND tongues, on the wrist side as well.)
// The faces across a slit are painted dark (vertex colour): nothing in the scene would keep the studio's light out of a slit.
//
// Frames: a piece is made at its pin, +y along the band away from the watch, +z the outer face, x across; then laid on the loop.
// The 6 o'clock half is the same, turned half a turn about Z. Everything is merged by material into three meshes.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, bandWidth, solveBand } from './band.js';
import { satinSteel } from './case.js';
import { D, SLOPE, caseEdgeX, caseTopAt } from './dims.js';
import { lightLeft, shade } from './finish.js';

export const BRACELET = BAND;

const R = BAND.thicknessUp, G = BAND.endGap, C = BAND.corner, TILE = 9;
export const XT = BAND.tongueW / 2, XI = XT + BAND.tongueGap;   // half a tongue, half the notch it lies in
const EDGE = 0.08;       // [R] the thin lit edge round a flank
const HAIR = 0.04;       // [E] edge along a tongue's sides and a notch's
const PLAN = 0.1;        // [R] flat picture: the polished ends run square across, their corners eased by a tenth
// NOT IN DIMS: the holes of the pins that can be pushed out. The bracelet's angle picture and Time+Tide's show them in the half
// link and the five links before it on both halves, in the flank left of TISSOT; the underside picture shows the other flank
// (crown side) of links 1 to 6 without any. 1.1 across, as the end link's.
const HOLE = 0.55, HOLED = 5;
// NOT IN DIMS: the end link in the slot. Its near end shows as every other joint does, a dark line of about 0.3 and beside it a polished
// strip of about 0.45 (three-quarter from 6; on the front picture with the bracelet on, 19.6 px/mm, the strip runs from y 20.0 to 20.6). The
// slot's wall is upright and the link slopes, so a round end square to the link would leave a wide black hole or run into the wall: the
// strip leaves the top at u = strip, falls away ever more steeply and stops at y, just off the wall. The shoulders stand off the lug ends by 0.2 to 0.25, the black line on the three-quarter from 6.
const NEAR = { y: 19.86, strip: -6.0, falls: [18, 28, 38], step: 0.185, under: 0.5 }, SHOULDER = { y: D.lugTipY + 0.2, z: D.lugEndZ, foot: -2.62 };
// NOT IN DIMS: the quick-release levers, underside picture, good to about half a millimetre. Pockets in the end link's wrist side.
// The end link's flank as one flat face (0), as the lead asked, or folded in two (1). Tissot's underside picture shows a fold at both ends of the
// case: a drop-shaped face round the pin's hole that goes on with the links, and a triangle outside it that widens to the lug.
const FOLD = 0;
const LEVER = { x0: 2.3, x1: 5.2, u: -3.55, half: 0.6, deep: 1.0, at: 3.3, neck: 0.3, head: 0.47, out: 0.42 };

export const mix = (a, b, t) => a + (b - a) * t;
export const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const ramp = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const area = (r) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const ccw = (r) => (area(r) < 0 ? r.slice().reverse() : r);
export const circle = (r, n, y = 0, z = 0) => Array.from({ length: n }, (_, i) => [y + r * Math.cos(2 * Math.PI * i / n), z + r * Math.sin(2 * Math.PI * i / n)]);
/** Triangles of a flat outline with holes, as triples of its own points. */
export function cut(ring, holes = []) {
  const V = (p) => new THREE.Vector2(p[0], p[1]), all = [ring, ...holes].flat();
  return THREE.ShapeUtils.triangulateShape(ring.map(V), holes.map(h => h.map(V))).map(t => t.map(i => all[i]));
}

/** How much light is left on a round end (deep in the slit: none) and on the crisp face across from it. z is the height over the pins. */
const LIT = 1.2;           // the polished strips are the bracelet's rhythm: their steel is taken a fifth brighter than the head's (a trick)
const roundGrey = (z) => mix(0.1, LIT, soft(0.36, 0.74, Math.abs(z) / R)), faceGrey = (z) => mix(0.07, 0.9, soft(0.66, 1, Math.abs(z) / R));
const KIND = { top: 'brushed', under: 'brushed', panel: 'brushed', round: 'mirror', seam: 'mirror', face: 'brushed', dark: 'dark' };

/**
 * Collects triangles by material: 'brushed', 'mirror', 'dark', 'cut'. at(matrix, along, shift) places what follows: along is the
 * distance down the band at y = 0 (the grain runs on by it), shift moves the grain so that no two pieces carry the same scratches.
 */
export function mesher() {
  const B = {}, pieces = [];
  let M = new THREE.Matrix4(), along = 0, shift = [0, 0], volume = 0;
  const v = new THREE.Vector3(), w = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  /** One triangle: three points, three normals, three [u, v] in mm, three greys. Turned to face along its first normal. */
  const tri = (name, p, n, uv, c) => {
    const a = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], b = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
    const x = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (Math.hypot(...x) < 1e-9) return;
    const m = [0, 1, 2].map(i => n[0][i] + n[1][i] + n[2][i]), o = x[0] * m[0] + x[1] * m[1] + x[2] * m[2] < 0 ? [0, 2, 1] : [0, 1, 2], g = B[name] ||= { p: [], n: [], u: [], c: [] };
    o.forEach((i, k) => {
      w[k].set(...p[i]).applyMatrix4(M); g.p.push(w[k].x, w[k].y, w[k].z);
      v.set(...n[i]).transformDirection(M); g.n.push(v.x, v.y, v.z);
      g.u.push((uv[i][0] + along) / TILE + shift[0], uv[i][1] / TILE + shift[1]); g.c.push(c[i], c[i], c[i]);
    });
    volume += w[0].dot(v.crossVectors(w[1], w[2])) / 6;
  };
  const quad = (name, p, n, uv, c) => { for (const o of [[0, 1, 2], [0, 2, 3]]) tri(name, o.map(i => p[i]), o.map(i => n[i]), o.map(i => uv[i]), o.map(i => c[i])); };
  const K = {
    tri, quad, pieces,
    at(matrix, s = 0, j = [0, 0]) { M = matrix; along = s; shift = j; },
    /** A flat outline [x, y] at height z, facing up (1) or down (-1), holes allowed. */
    plate(name, ring, holes, z, up, grey = 1) { for (const t of cut(ring, holes)) tri(name, t.map(p => [p[0], p[1], z]), t.map(() => [0, 0, up]), t.map(p => [p[1], p[0]]), [grey, grey, grey]); },
    /** Upright walls round a closed outline [x, y] from z0 to z1; into: they look into the outline, as a pocket's do. */
    walls(name, ring, z0, z1, into, g0 = 1, g1 = g0) {
      const r = ccw(ring), s = into ? -1 : 1;
      r.forEach((a, i) => { const b = r[(i + 1) % r.length], n = unit([s * (b[1] - a[1]), s * (a[0] - b[0]), 0]), d = Math.hypot(b[0] - a[0], b[1] - a[1]); quad(name, [[...a, z0], [...b, z0], [...b, z1], [...a, z1]], [n, n, n, n], [[0, z0], [d, z0], [d, z1], [0, z1]], [g0, g0, g1, g1]); });
    },
    /** A finished geometry of the kit's. */
    solid(name, g, grey = 1) {
      const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal;
      for (let i = 0; i < p.count; i += 3) tri(name, [0, 1, 2].map(k => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]), [0, 1, 2].map(k => [n.getX(i + k), n.getY(i + k), n.getZ(i + k)]), [0, 1, 2].map(k => [p.getY(i + k), p.getX(i + k)]), [grey, grey, grey]);
    },
    /**
     * A closed bar: a side profile swept across x. prof: [y, z, tag] anticlockwise seen from +x, the tag being that of the stretch that
     * starts there. xa, xb: its two sides (numbers, or functions of y, z). A side is { d, n, cap, grey, tint, holes, split }: d the edge
     * radius (number or function), n its steps (1: a flat bevel), cap the end's material, tint the least grey on its edge, dim a factor on it, fan(f) grey from the middle (0) to the rim (1) of a convex end, holes [y, z]
     * rings in the end, split: [i, j] the ends of a fold in it. grey(tag, y, z). panel: holes [x, y] in the stretch tagged 'panel'.
     */
    bar(label, prof, xa, xb, { a = {}, b = {}, grey = () => 1, panel = null, kind = KIND } = {}) {
      volume = 0;
      const N = prof.length, num = (f, d) => (typeof f === 'function' ? f : () => f ?? d), seg = prof.map((p, i) => { const q = prof[(i + 1) % N]; return unit([q[1] - p[1], p[0] - q[0]]); });
      const near = (i, j) => seg[i][0] * seg[j][0] + seg[i][1] * seg[j][1], mean = (i, j) => unit([seg[i][0] + seg[j][0], seg[i][1] + seg[j][1]]), prev = (i) => (i + N - 1) % N, next = (i) => (i + 1) % N;
      const miter = prof.map((_, i) => { const m = mean(prev(i), i), k = Math.max(0.5, m[0] * seg[i][0] + m[1] * seg[i][1]); return [m[0] / k, m[1] / k]; });
      const face = (i, j) => (prof[i][2] === prof[j][2] && near(i, j) > 0.75 ? mean(i, j) : seg[i]), edge = (i, j) => (near(i, j) > 0.75 ? mean(i, j) : seg[i]);
      const S = [[a, num(xa), -1], [b, num(xb), 1]].map(([o, x, s]) => ({ ...o, s, X: prof.map(p => x(p[0], p[1])), D: prof.map(p => num(o.d, 0)(p[0], p[1])) }));
      const point = (q, i, t) => { const d = q.D[i], inn = d * (1 - Math.sin(t)); return [q.X[i] - q.s * d * (1 - Math.cos(t)), prof[i][0] - miter[i][0] * inn, prof[i][1] - miter[i][1] * inn]; };
      for (let i = 0; i < N; i++) {
        const j = next(i), tag = prof[i][2], n0 = face(i, prev(i)), n1 = face(i, j), g0 = grey(tag, prof[i][0], prof[i][1]), g1 = grey(tag, prof[j][0], prof[j][1]), T = Math.PI / 2;
        const uv = (p) => (tag === 'face' || tag === 'seam' || tag === 'round' ? [p[0], p[1] + p[2]] : [p[1], p[0]]), P = [point(S[0], i, T), point(S[0], j, T), point(S[1], j, T), point(S[1], i, T)];
        if (!(tag === 'panel' && panel)) quad(kind[tag], P, [n0, n1, n1, n0].map(n => [0, ...n]), P.map(uv), [g0, g1, g1, g0]);
        const e0 = edge(i, prev(i)), e1 = edge(i, j);
        for (const q of S) {
          if (q.D[i] < 1e-6 && q.D[j] < 1e-6) continue;
          const n = q.n ?? 1, lo = q.tint ?? 0;
          for (let k = 0; k < n; k++) {
            // a flat bevel's normals still turn a little across it, or the whole length of it would mirror one point of the room
            const t0 = T * k / n, t1 = T * (k + 1) / n, r0 = n === 1 ? 0.5 : t0, r1 = n === 1 ? 1.07 : t1, nn = (e, t) => [q.s * Math.cos(t), Math.sin(t) * e[0], Math.sin(t) * e[1]];
            const Q = [point(q, i, t0), point(q, j, t0), point(q, j, t1), point(q, i, t1)];
            quad(q.edge ?? 'mirror', Q, [nn(e0, r0), nn(e1, r0), nn(e1, r1), nn(e0, r1)], Q.map(p => [p[1], p[2]]), [g0, g1, g1, g0].map(g => Math.max(g, lo) * (q.dim ?? 1)));
          }
        }
      }
      for (const q of S) {                                       // the two ends
        const P = prof.map((_, i) => point(q, i, 0)), key = new Map(), ring = P.map((p, i) => { const k = [p[1], p[2]]; key.set(k, i); return k; });
        const y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1])), zm = P.reduce((m, p) => m + p[2] / N, 0), wide = (f) => P.reduce((m, p) => (f * p[1] > f * m[1] ? p : m), P[0]), lean = (wide(1)[0] - wide(-1)[0]) / (y1 - y0 || 1);
        const rings = q.split ? [[q.split[0], q.split[1]], [q.split[1], q.split[0]]].map(([from, to]) => { const o = []; for (let i = from; ; i = next(i)) { o.push(ring[i]); if (i === to) return o; } }) : [ring];
        const xAt = (p) => (key.has(p) ? P[key.get(p)][0] : num(q.s < 0 ? xa : xb)(p[0], p[1]));
        if (q.fan) {                                             // an end shaded from its middle out: rings of it, shrunk towards the middle
          const mid = [0, 1, 2].map(c => P.reduce((m, p) => m + p[c] / N, 0)), F = [0, 0.25, 0.5, 0.7, 0.85, 1], at = (i, f) => mid.map((c, k) => c + f * (P[i][k] - c)), nor = (c) => unit([q.s, (q.dome ?? 0.05) * (c[1] - mid[1]), (q.dome ?? 0.05) * (c[2] - mid[2])]);
          for (let i = 0; i < N; i++) for (let k = 1; k < F.length; k++) { const Q = [at(i, F[k - 1]), at(next(i), F[k - 1]), at(next(i), F[k]), at(i, F[k])]; quad(q.cap ?? 'brushed', Q, Q.map(nor), Q.map(c => [c[1], c[2]]), [F[k - 1], F[k - 1], F[k], F[k]].map(q.fan)); }
          continue;
        }
        rings.forEach((r, k) => {
          const holes = (q.holes || []).filter(h => !q.split || k === (q.holed ?? 0)), g = num(q.grey, 1);
          for (const t of cut(r, holes)) {
            const p = t.map(c => [xAt(c), ...c]);
            let n = null;
            if (q.split && k !== (q.holed ?? 0)) { const [A, B2, C2] = p, d = [B2[0] - A[0], B2[1] - A[1], B2[2] - A[2]], e = [C2[0] - A[0], C2[1] - A[1], C2[2] - A[2]]; n = unit([d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]); if (n[0] * q.s < 0) n = n.map(c => -c); }
            // [E] a hair of dome, in the normals only, or a flank mirrors one flat tone from end to end
            tri(q.cap ?? 'brushed', p, p.map(c => n ?? unit([q.s, -q.s * lean + (q.dome ?? 0.02) * (c[1] - (y0 + y1) / 2), (q.dome ?? 0.05) * (c[2] - zm)])), p.map(c => [c[1], c[2]]), p.map(c => g(c[1], c[2])));
          }
        });
      }
      if (panel) {                                               // the flat stretch with something cut into it
        const at = [...Array(N).keys()].filter(i => prof[i][2] === 'panel'), run = [...at, next(at[at.length - 1])], A = run.map(i => point(S[0], i, Math.PI / 2)), Z = run.map(i => point(S[1], i, Math.PI / 2)), up = Math.sign(seg[at[0]][1]);
        K.plate('brushed', [...A, ...Z.reverse()].map(p => [p[0], p[1]]), panel, A[0][2], up);
      }
      pieces.push([label, volume]);
    },
    /** One mesh a material, added to a group. Returns the triangle count. */
    meshes(group, name, materials) {
      let count = 0;
      for (const [k, b] of Object.entries(B)) {
        const g = new THREE.BufferGeometry();
        for (const [a, d, s] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]]) g.setAttribute(a, new THREE.Float32BufferAttribute(d, s));
        const o = new THREE.Mesh(g, materials[k]);
        o.name = `${name} ${k}`; o.castShadow = k === 'brushed' || k === 'mirror'; o.receiveShadow = true; group.add(o); count += b.p.length / 9;
      }
      return count;
    },
  };
  return K;
}
/**
 * The polished steel of the bracelet: the head's, mirroring a paler room of its own. A STATED TRICK. The room the head mirrors is half
 * dark below and behind, where most of the bracelet looks, and its round ends came out grey; on every one of Tissot's pictures they are
 * the brightest thing there. In the display case the stage hangs its own room, and there a strip keeps at least LEAST of white.
 */
const LEAST = 0.46;
function paleSteel(F, renderer) {
  if (!F?.mirrorAO?.clone || !renderer) return { steel: F?.mirrorAO, dispose() {} };
  const ball = new THREE.SphereGeometry(10, 64, 48), p = ball.attributes.position, c = new Float32Array(p.count * 3), scene = new THREE.Scene();
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i) / 10, p.getY(i) / 10, p.getZ(i) / 10]; const round = 4 * Math.atan2(y, z) + Math.PI, card = Math.exp(-((Math.atan2(Math.sin(round), Math.cos(round)) / 0.55) ** 2)); c.fill((1 + 0.12 * y + 0.06 * z) * (1 - 0.3 * card) * (1 - 0.5 * soft(0.45, 0.95, Math.abs(x))), i * 3, i * 3 + 3); }   // four faint darker cards, or a strip looks painted
  ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false }), pmrem = new THREE.PMREMGenerator(renderer);
  scene.add(new THREE.Mesh(ball, paint));
  const room = pmrem.fromScene(scene, 0, 0.1, 50, { size: 128 }), steel = F.mirrorAO.clone(), shop = { value: 0 };
  pmrem.dispose(); ball.dispose(); paint.dispose();
  steel.envMap = room.texture;
  steel.onBeforeRender = (r, sc) => { const s = sc.environmentIntensity; shop.value = steel.envMap !== room.texture && steel.envMap === sc.environment && steel.envMapIntensity > 1.05 * s ? lightLeft(sc) : 0; };
  shade(steel, 'strip', `if (shop > 0.0) {
    float least = shop * ${LEAST.toFixed(2)} * vColor.g, seen = max(dot(outgoingLight, vec3(0.3, 0.6, 0.1)), 1e-4);
    outgoingLight += vec3(0.99, 1.0, 1.01) * (pow(pow(seen, 3.0) + pow(least, 3.0), 1.0 / 3.0) - seen);
  }`, { head: 'uniform float shop;', uniforms: { shop } });
  return { steel, dispose() { steel.dispose(); room.dispose(); } };
}
/** What each kind of face is made of: brushed as the case is, so lug and link are one steel. dispose() frees what is made here. */
export function materials(M, F, renderer) {
  const own = paleSteel(F, renderer), satin = M?.brushedAO?.clone && satinSteel(M);
  return { brushed: satin ? satin.shaded : M?.brushedAO, mirror: own.steel, dark: F?.gap, cut: F?.cut, dispose() { own.dispose(); if (satin) satin.dispose(); } };
}

/** A profile from corners { p: [y, z], r, n, arc, next }: each corner rounded by r with the tag `arc`, the stretch after it tagged `next` and cut at `ys`. */
export function outline(corners) {
  const out = [], N = corners.length, fil = corners.map((c, i) => {
    const a = corners[(i + N - 1) % N].p, b = corners[(i + 1) % N].p, u = unit([a[0] - c.p[0], a[1] - c.p[1]]), w = unit([b[0] - c.p[0], b[1] - c.p[1]]);
    if (!c.r) return [c.p];
    const half = Math.acos(u[0] * w[0] + u[1] * w[1]) / 2, t = c.r / Math.tan(half), m = unit([u[0] + w[0], u[1] + w[1]]), o = [c.p[0] + m[0] * c.r / Math.sin(half), c.p[1] + m[1] * c.r / Math.sin(half)];
    const a0 = Math.atan2(c.p[1] + u[1] * t - o[1], c.p[0] + u[0] * t - o[0]); let da = Math.atan2(c.p[1] + w[1] * t - o[1], c.p[0] + w[0] * t - o[0]) - a0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    return Array.from({ length: (c.n ?? 6) + 1 }, (_, k) => [o[0] + c.r * Math.cos(a0 + da * k / (c.n ?? 6)), o[1] + c.r * Math.sin(a0 + da * k / (c.n ?? 6))]);
  });
  corners.forEach((c, i) => {
    const f = fil[i], p = f[f.length - 1], q = fil[(i + 1) % N][0], dir = Math.sign(q[0] - p[0]);
    f.forEach((e, k) => out.push([...e, k < f.length - 1 ? c.arc ?? 'face' : c.next]));
    for (const y of (c.ys || []).filter(y => (y - p[0]) * dir > 1e-3 && (q[0] - y) * dir > 1e-3).sort((s, t) => (s - t) * dir)) out.push([y, mix(p[1], q[1], (y - p[0]) / (q[0] - p[0])), c.next]);
  });
  return out;
}

/** band.js's outline of an ear or a tongue with its stretches named, and the top and underside cut at the same places ys in both. */
function named(poly, q, length, b, out, ys) {
  const co = Math.cos(b), si = Math.sin(b), y0 = out * (R - C), z0 = -out * R, first = [(out > 0 ? length : 0) + y0 * co - z0 * si, y0 * si + z0 * co], N = poly.length, list = [];
  const r0 = poly.findIndex(p => Math.hypot(p[0] - first[0], p[1] - first[1]) < 1e-6);
  if (r0 < 0) throw new Error('band.js no longer lays its round ends as bracelet.js reads them');
  const round = (i) => i >= r0 && i < r0 + 18, on = (p, f) => Math.abs(p[1] - f(p[0])) < 2e-3;   // the kit's lips start on the curve's tangent, a hair off the curve
  poly.forEach((p, i) => {
    const n = (i + 1) % N, e = poly[n], tag = round(i) && round(n) ? 'round' : round(i) || round(n) ? (p[1] > 0 ? 'top' : 'under') : on(p, q.top) && on(e, q.top) ? 'top' : on(p, q.under) && on(e, q.under) ? 'under' : 'face';
    list.push([...p, tag]);
    if (tag === 'top' || tag === 'under') { if (round(i) || round(n)) return; const f = q[tag], d = Math.sign(e[0] - p[0]); for (const y of ys.filter(y => (y - p[0]) * d > 1e-3 && (e[0] - y) * d > 1e-3).sort((s, t) => (s - t) * d)) list.push([y, f(y), tag]); }
  });
  return list;
}

/** The sides of a piece's three bars. y0, y1: the ears begin and the tongue ends here; far: where the ears' round starts, near: the tongue's. */
export function sides({ y0, y1 = Infinity, near = 0, far = 0, xt = XT }) {
  const a0 = y0 + 0.3, a1 = y1 - 0.3, notch = y1 < Infinity;
  const base = (y) => (notch ? mix(xt, XI, ramp(a0 + 0.1, a1 - 0.1, y)) : xt);
  const TUCK = 0.012;                                             // where two bars lap, the hidden edge is tucked this far under
  const dT = (y) => (y < near ? mix(HAIR, PLAN, soft(0.35, 0.6, near - y)) : mix(HAIR, TUCK, ramp(a0, a0 + 0.1, y)));
  const dE = (y) => (!notch ? TUCK : y > far ? mix(HAIR, PLAN, soft(0.35, 0.6, y - far)) : mix(TUCK, HAIR, ramp(a1 - 0.1, a1, y)));
  // Beside each other the two bars' tops run on 0.05 past the line where they meet: same height, same grain, so nothing shows, and no crack does either.
  const LAP = 0.05;
  return { ys: notch ? [a0, a0 + 0.1, a1 - 0.1, a1] : [a0, a0 + 0.1], tongue: (y, z) => base(y) + (y > a0 ? dE(y) + LAP * ramp(a0, a0 + 0.1, y) : 0), dT, ear: (y) => (notch && y >= a1 - 0.1 ? base(y) - LAP * ramp(a1, a1 - 0.1, y) : base(y) - dT(y) - LAP), dE };
}
export const lit = (tag, y, z) => (tag === 'round' ? roundGrey(z) : tag === 'face' ? faceGrey(z) : tag === 'seam' ? mix(0.12, 1, soft(0.85, 0.99, Math.abs(z) / R)) : 1);
export const INNER = { cap: 'brushed', grey: 0.14 }, FLANK = { d: EDGE, tint: 0.72, dim: 0.75 };

/** The hole of a pin in a flank at (y, z), side s: a bright rim, a dark bore, and the pin's end a little way in. */
export function pinHole(K, x, s, y, z = 0, r = HOLE) {
  const ring = (q, d) => circle(q, 24, y, z).map(p => [x(p[0], p[1]) - s * d, ...p]), band = (name, A, B, n, g0, g1) => A.forEach((a, i) => { const j = (i + 1) % A.length, d = (k) => unit([n[0], n[1] * (A[k][1] - y) / r, n[1] * (A[k][2] - z) / r]); K.quad(name, [a, A[j], B[j], B[i]], [d(i), d(j), d(j), d(i)], [a, A[j], B[j], B[i]].map(p => [p[1], p[2]]), [g0, g0, g1, g1]); });
  const pin = ring(r - 0.16, 0.42), mid = [x(y, z) - s * 0.4, y, z];
  band('mirror', ring(r, 0), ring(r - 0.05, 0.05), [s, -1], 0.9, 0.7);
  band('brushed', ring(r - 0.05, 0.05), ring(r - 0.05, 0.7), [0, -1], 0.3, 0.05);
  band('dark', ring(r - 0.05, 0.7), ring(0.1, 0.7), [s, 0], 1, 1);
  band('brushed', pin, ring(r - 0.16, 0.7), [0, 1], 0.2, 0.05);
  pin.forEach((a, i) => K.tri('brushed', [mid, a, pin[(i + 1) % pin.length]], [[s, 0, 0], [s, 0, 0], [s, 0, 0]], [[0, 0], [a[1], a[2]], [a[1], a[2]]], [0.45, 0.35, 0.35]));
}

/** One link. holed: which flank (-1, 1) shows the pin's hole, 0 for none. */
function link(K, L, k, holed) {
  const q = L.profiles[k], { bendA, bendB } = L.bends[k], l = L.len[k], S = sides({ y0: R + G, y1: l - R - G, far: l }), half = (y) => bandWidth(L.s[k] + y) / 2;
  const tongue = named(q.tongue, q, l, bendA / 2, -1, S.ys), ears = named(q.ears, q, l, -bendB / 2, 1, S.ys);
  K.bar(`link ${k} tongue`, tongue, (y, z) => -S.tongue(y, z), S.tongue, { a: { ...INNER, d: S.dT, n: 4 }, b: { ...INNER, d: S.dT, n: 4 }, grey: lit });
  for (const s of [-1, 1]) {
    const flank = { ...FLANK, holes: s === holed ? [circle(HOLE, 24, l)] : [] }, inner = { ...INNER, d: S.dE, n: 4 };
    if (s > 0) K.bar(`link ${k} ear`, ears, S.ear, half, { a: inner, b: flank, grey: lit });
    else K.bar(`link ${k} ear`, ears, (y) => -half(y), (y, z) => -S.ear(y, z), { a: flank, b: inner, grey: lit });
    if (s === holed) pinHole(K, (y) => s * half(y), s, l);
  }
}

/** band.js's round end about a pin at (at, 0), leaning by tilt; out = 1 looks away from the watch, -1 towards it. Eighteen points, anticlockwise. */
export const roundEnd = (at, out, tilt) => [[-1, out > 0 ? -90 : 90], [1, out > 0 ? 0 : 180]].flatMap(([k, from]) => Array.from({ length: 9 }, (_, i) => {
  const a = (from + 90 * i / 8) * Math.PI / 180, y = out * (R - C) + C * Math.cos(a), z = k * out * (R - C) + C * Math.sin(a);
  return [at + y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)];
}));

/** Something dark inside a joint: behind the notch, behind the slits between the ears, and in the hairlines beside the tongue. */
export function joint(K, half) {
  const box = (y0, y1, h) => [[y0, -h, 'dark'], [y1, -h, 'dark'], [y1, h, 'dark'], [y0, h, 'dark']], end = { cap: 'dark' }, o = { a: end, b: end };
  K.bar('filler', box(-R - G - 0.25, -R + 0.3, 0.42), -(XI + 0.14), XI + 0.14, o);
  const disc = circle(0.88, 20).map(p => [...p, 'dark']);
  for (const s of [-1, 1]) {
    const across = (p, a, b) => K.bar('filler', p, Math.min(s * a, s * b), Math.max(s * a, s * b), o);
    across(box(R - 0.3, R + G + 0.25, 0.42), XT - 0.14, half - 0.04); across(disc, XT - 0.14, XI + 0.14); across(box(-R - G - 0.1, R + G + 0.1, 0.42), XT - 0.12, XI + 0.12);
  }
}

/** The end link, in the frame of the slope the lugs share: pin 0 at the origin, y outward down the slope. */
function endLink(K, place, level) {
  const A = Math.atan(SLOPE), co = Math.cos(A), si = Math.sin(A), [py, pz] = solveBand().pins[0];
  const into = (y, z) => [(y - py) * co + (z - pz) * si, -(y - py) * si + (z - pz) * co];   // to this frame
  const top = (y) => into(y, caseTopAt(y)), low = (y) => { const u = (y - py - R * si) / co; return [u, -R]; };   // where an upright face at y meets the outer and the wrist face
  const S = sides({ y0: SHOULDER.foot, y1: -R - G, far: 0, near: -5.4, xt: D.slotX - 0.06 });
  const strip = NEAR.falls.reduce((o, a) => { const [u, v] = o[o.length - 1], t = a * Math.PI / 180; return [...o, [u - NEAR.step * Math.cos(t), v - NEAR.step * Math.sin(t)]]; }, [[NEAR.strip, R]]);
  const tongue = outline([
    { p: low(NEAR.y), r: NEAR.under, arc: 'round', next: 'panel', ys: S.ys }, { p: [-R - G, -R], r: BAND.lipUnder, next: 'face' },
    { p: [-R - G, R], r: BAND.lipTop, next: 'top', ys: [...S.ys, -3, -4, -5, -5.4] },
    ...strip.map((p, i) => ({ p, r: i < strip.length - 1 ? 0 : 0.07, n: 4, arc: 'round', next: 'round' }))]);
  const stadium = (s) => { const { x0, x1, u, half: h } = LEVER, arc = (x, a0) => Array.from({ length: 9 }, (_, i) => { const a = (a0 + 180 * i / 8) * Math.PI / 180; return [s * (x + h * Math.cos(a)), u + h * Math.sin(a)]; }); return ccw([...arc(x1 - h, -90), ...arc(x0 + h, 90)]); };
  const shine = (tag, u, v) => (tag === 'round' ? mix(0.2, LIT, soft(-0.2, 0.75, v)) : lit(tag, u, v));
  K.at(place);
  K.bar('end link tongue', tongue, (y, z) => -S.tongue(y, z), S.tongue, { a: { ...INNER, d: S.dT, n: 4 }, b: { ...INNER, d: S.dT, n: 4 }, grey: shine, panel: [stadium(-1), stadium(1)] });
  for (const s of [-1, 1]) {
    const pit = stadium(s), g = lathe([[[0, 0.32], [0.2, 0.31], [LEVER.head - 0.12, 0.25]], [[LEVER.head - 0.12, 0.25], [LEVER.head, 0.12], [LEVER.head, 0]], [[LEVER.head, 0], [LEVER.neck, -0.1], [LEVER.neck, -1.3]]].map(r => r.slice().reverse()), { segs: 24 });
    K.walls('brushed', pit, -R + LEVER.deep, -R, true, 0.08, 0.5); K.plate('dark', pit, [], -R + LEVER.deep, -1);
    K.solid('mirror', g.rotateX(Math.PI).translate(s * LEVER.at, LEVER.u, -R - LEVER.out + 0.32), 0.95);
  }
  // The shoulders and ears: from the lug's width at the case to the first link's at the round end.
  const P2 = top(SHOULDER.y), P1 = [SHOULDER.foot, -R], knee = into(SHOULDER.y, SHOULDER.z), half = (u) => bandWidth(u) / 2, x2 = caseEdgeX(D.lugTipY) - 0.05, tilt = -(Math.atan(SLOPE) - BAND.heading0) / 2;
  const g = (x2 - half(0)) / -P2[0], h = (half(P1[0]) - half(0) + g * P1[0]) / (P1[1] - R), flare = (u, v) => half(0) - g * u + h * (v - R), plane = (u) => mix(half(R), x2, (R - u) / (R - P2[0]));
  const body = outline([{ p: P1, r: 0.1, n: 3, next: 'under', ys: [...S.ys, -0.5] }, { p: [0, -R], next: 'under' }, { p: [0, R], next: 'top', ys: [...S.ys, -0.6, -3] }, { p: P2, r: 0.05, n: 3, next: 'face' }, { p: knee, next: 'face' }]);
  const i0 = body.findIndex(p => p[0] === 0), ears = [...body.slice(0, i0 + 1), ...roundEnd(0, 1, tilt).map((p, i) => [...p, i < 17 ? 'round' : 'top']), ...body.slice(i0 + 1)];
  const fold = ears.findIndex((p, i) => i > i0 + 18 && p[0] === 0 && p[1] > 0), foot = ears.findIndex(p => p[2] === 'under'), X = (u, v) => (!FOLD ? plane(u) : u > -1e-9 || (v < -R + 1e-6 && u > P1[0] + 0.05) ? half(u) : flare(u, v));
  const shade = (tag, u, v) => (tag === 'face' ? mix(0.1, 0.9, soft(0.8, 1, Math.abs(v) / R)) : lit(tag, u, v));
  for (const s of [-1, 1]) {
    const flank = { ...FLANK, holes: [circle(HOLE, 24)], split: FOLD ? [foot, fold] : null }, inner = { ...INNER, d: S.dE, n: 4 };
    if (s > 0) K.bar('end link ear', ears, S.ear, X, { a: inner, b: flank, grey: shade }); else K.bar('end link ear', ears, (y, z) => -X(y, z), (y, z) => -S.ear(y, z), { a: flank, b: inner, grey: shade });
    pinHole(K, (y) => s * (FOLD ? half(y) : plane(y)), s, 0);
  }
  // dark behind the slits to the case: at the slot's floor, beside the tongue, and along the lugs' ends
  K.at(level);
  const box = (y0, y1, z0, z1) => [[y0, z0, 'dark'], [y1, z0, 'dark'], [y1, z1, 'dark'], [y0, z1, 'dark']], end2 = { a: { cap: 'dark' }, b: { cap: 'dark' } };
  // (the thin sheets lie on the case's own walls, which nothing in the scene would keep dark)
  const across = (p, a, b) => { for (const s of [-1, 1]) K.bar('filler', p, Math.min(s * a, s * b), Math.max(s * a, s * b), end2); };
  K.bar('filler', box(D.slotY - 0.25, 20.45, 0.9, 2.1), -(D.slotX - 0.1), D.slotX - 0.1, end2); K.bar('filler', box(D.slotY - 0.25, D.slotY + 0.03, 1, caseTopAt(D.slotY) - 0.12), -(D.slotX - 0.3), D.slotX - 0.3, end2);
  across(box(20.3, 21.9, 0.4, 1.05), D.slotX - 0.3, D.slotX + 0.2); across([[21.1, -0.85], [21.55, -0.85], [22.15, 0.4], [22.15, 1.3], [21.75, 1.3], [21.75, 0.4]].map(p => [...p, 'dark']), D.slotX + 0.1, 13.1); across(box(D.lugTipY + 0.03, SHOULDER.y - 0.02, 0.5, 1.15), D.slotX + 0.1, x2 - 0.06);
}

/** Where a piece lies: at pin k, turned to a heading, on the 12 (0) or the 6 o'clock (1) half. */
export const laid = (pin, heading, half) => new THREE.Matrix4().makeRotationZ(half * Math.PI).multiply(new THREE.Matrix4().makeRotationX(heading).setPosition(0, pin[0], pin[1]));

export function buildBracelet({ M, F, renderer, report } = {}) {
  const L = solveBand(), K = mesher(), group = new THREE.Group(), failures = [], last = L.len.length;
  group.name = 'bracelet';
  for (const h of [0, 1]) {
    const nine = h ? 1 : -1;                                     // the flank at 9 o'clock, in the half's own frame
    endLink(K, laid(L.pins[0], Math.atan(SLOPE), h), new THREE.Matrix4().makeRotationZ(h * Math.PI));
    L.len.forEach((_, k) => { K.at(laid(L.pins[k], L.heading[k], h), L.s[k], [0.37 * k + 0.19 * h, 0.23 * k + 0.41 * h]); link(K, L, k, k >= HOLED ? nine : 0); });
    L.pins.forEach((p, k) => { K.at(laid(p, ((k ? L.heading[k - 1] : Math.atan(SLOPE)) + (k < last ? L.heading[k] : L.headHeading)) / 2, h)); joint(K, bandWidth(L.s[k] + R + G) / 2); });
  }
  for (const [name, v] of K.pieces) if (!(v > 0)) failures.push(`${name} is inside out (volume ${v.toFixed(3)})`);
  const steel = materials(M, F, renderer), triangles = K.meshes(group, 'bracelet', steel);
  if (report) { report.bracelet = L.summary; for (const f of L.failures) (report.warnings ||= []).push(`bracelet: ${f}`); Object.assign(report.bracelet, { triangles, drawCalls: group.children.length, pieces: K.pieces.length }); }
  L.summary.failures = [...L.failures, ...failures];
  reportLoop(report, 'bracelet', failures);
  return { group, dispose: steel.dispose };
}
