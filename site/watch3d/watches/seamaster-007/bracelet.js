// The titanium mesh: every coil of wire, the edge cells, the two end bars with their spring bars, and the eyelets of the
// long half. Where each coil lies comes from band.js; the wire's figures are WEAVE in dims.js.
//
// How it is woven, and kept affordable. A Milanese mesh is a row of flattened spirals, each screwed into the last, then
// ground flat on both faces: the ovals one sees are the cuts. Here a coil is that spiral as a tube, cut by the two grinding
// planes exactly where they meet it, so the ovals, their lean and their half-step offset come out of the weave instead of
// being drawn. All coils are one shape set down 133 times (narrowed across as the band tapers, turned half a turn for every
// other coil), and joined into two meshes, one for each half of the bracelet: see tied(). Only the part of the wire that can be seen is made: the side facing into the weave is left
// open over a black core, which also stops daylight. The coils cast no shadow of their own: the core casts it for them.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, extrude, merge, lathe, roundPoly, rng, BRUSH_TILE, TAU } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { mmCanvas, letters } from '../../kit/type.js';
import { D, WEAVE, EYELETS, CLASP } from './dims.js';
import { BAND, BRACELET, solveBand, coilsOf, bandWidth } from './band.js';
export { BRACELET };

const W0 = BAND.widthLug, HALF = WEAVE.half;
/** A side profile pushed across a width, its three faces as one shape. */
const solid = (profile, width, o) => { const e = extrude(profile, width, o); return merge([e.skin, e.capA, e.capB]); };
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** Plain buffers to push triangles into: position, normal, colour, uv. Normals come with the corners, so an edge is as
 *  sharp or as soft as they say. */
function pen() {
  const P = [], N = [], C = [], U = [], I = [];
  const v = (p, n, c) => {
    const l = Math.hypot(...n) || 1;
    P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); C.push(c, c, c);
    U.push(p[1] / BRUSH_TILE, (p[0] + p[2]) / BRUSH_TILE);               // z too, or the cut edge would have no direction for its grain
    return P.length / 3 - 1;
  };
  const quad = (a, b, c, d) => I.push(a, b, c, a, c, d);
  const tie = (a) => I.push(0, a, a);                                    // see tied()
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I); return g;
  };
  return { v, quad, tie, tri: (a, b, c) => I.push(a, b, c), geo };
}

/** How dark a point of the wire is: open to the light at the ground faces, black down in the weave. */
const depthShade = (z) => 0.03 + 0.2 * smooth((Math.abs(z) - 0.98) / (HALF - 0.98));

/** One coil at full width: x across, y along the band, z outward; ovals at x = -9.375 + 2.5 i on the outer face.
 *  hook: how its end is finished, see cell(). skip(x, y) leaves out the wire there (round an eyelet). */
function coilGeo(hook, skip = null) {
  const { turn: P, wire: r, along: a, thick: b } = WEAVE, pen1 = pen(), px = P / TAU, r1 = rng(7);
  const x0 = -(WEAVE.columns / 2 - 0.5) * P / 2;                        // the first column of ovals
  const at = (t) => {                                                   // one section of the tube
    const c = Math.cos(t), s = Math.sin(t), T = [px, a * c, -b * s], l = Math.hypot(...T);
    let n = [0, b * s, a * c]; const m = Math.hypot(...n); n = n.map(q => q / m);
    const e = [(T[1] * n[2] - T[2] * n[1]) / l, -T[0] * n[2] / l, T[0] * n[1] / l];   // T x n
    return { C: [x0 + px * t, a * s, b * c], n, e };
  };
  const cut = (S) => {                                                  // where the grinding plane meets the section
    const side = S.C[2] >= 0 ? 1 : -1, A = side * S.n[2], B = side * S.e[2], k = (HALF - side * S.C[2]) / (r * Math.hypot(A, B));
    if (k >= 1) return { side, f0: 0, f1: 0, flat: false };
    const d = Math.atan2(B, A), w = Math.acos(k); return { side, f0: d - w, f1: d + w, flat: true };
  };
  let lo = 0, hi = Math.PI / 2;                                         // the oval's end, by bisection
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (cut(at(m)).flat) lo = m; else hi = m; }
  const E = lo, steps = [-1, -0.95, -0.8, -0.48, 0, 0.48, 0.8, 0.95, 1].map(q => q * E).concat([Math.PI / 2 - 0.25, Math.PI / 2 + 0.25]);
  const list = [], tEnd = (W0 / 2 - 0.55 - x0) / px;
  for (let h = 0; h * Math.PI < tEnd + 1; h++) for (const q of steps) { const t = h * Math.PI + q; if (t > -0.2 && t <= tEnd) list.push(t); }
  const M = 2, OPEN = 2.0;
  let prev = null, oval = -1, lean = [0, 0];
  for (const t of list) {
    const S = at(t), K = cut(S);
    const point = (f, rr = r) => [0, 1, 2].map(i => S.C[i] + rr * (Math.cos(f) * S.n[i] + Math.sin(f) * S.e[i]));
    const norm = (f) => [0, 1, 2].map(i => Math.cos(f) * S.n[i] + Math.sin(f) * S.e[i]);
    if (skip && skip(S.C[0], S.C[1])) { prev = null; continue; }
    const ring = [];
    for (let j = 0; j <= M; j++) { const f = K.f1 + (OPEN - K.f1) * j / M, p = point(f); ring.push(pen1.v(p, norm(f), depthShade(p[2]) * (j === M ? 0.4 : 1))); }
    for (let j = 0; j <= M; j++) { const f = K.f0 + (-OPEN - K.f0) * j / M, p = point(f); ring.push(pen1.v(p, norm(f), depthShade(p[2]) * (j === M ? 0.4 : 1))); }
    // the ground face: flat, but each oval lies a hair out of true and is very slightly domed, as ground wire is
    const nth = Math.round(t / Math.PI);
    if (nth !== oval) { oval = nth; lean = [(r1() - 0.5) * 0.05, (r1() - 0.5) * 0.05]; }
    const flat = (f) => { const p = point(f), dx = p[0] - (x0 + px * nth * Math.PI), dy = p[1]; return pen1.v([p[0], p[1], K.flat ? K.side * HALF : p[2]], [lean[0] + dx * 0.10, lean[1] + dy * 0.055, K.side], 1); };
    const f = K.flat ? [flat(K.f0), flat(K.f1)] : null;
    const now = { ring, f, side: K.side, K };
    if (!prev) pen1.tie(ring[0]);
    if (prev) {
      for (let j = 0; j < M; j++) {
        pen1.quad(prev.ring[j], prev.ring[j + 1], now.ring[j + 1], now.ring[j]);   // round the wire, then along it: outward
        const q = M + 1; pen1.quad(prev.ring[q + j + 1], prev.ring[q + j], now.ring[q + j], now.ring[q + j + 1]);
      }
      if (prev.f && f) pen1.quad(prev.f[0], prev.f[1], f[1], f[0]);
    }
    prev = now;
  }
  cell(pen1, hook);
  return pen1.geo();
}

/** The end of a coil at the band's cut edge, ground flat. The strip's two edges are not alike: along one the wire is closed
 *  on itself, a rounded cell with a slanted slit; along the other each end hooks into the next, and the seam between them
 *  runs on as a chain of S's. Read on Gear Patrol's clasp profile and Omega's three-quarter picture. */
function cell(g, hook) {
  const h = BAND.pitch - (hook ? 0.0 : 0.02), X = -W0 / 2, rad = hook ? 0.62 : 0.86, B = 0.1;
  const outline = (d) => roundPoly([[-h + d, -HALF + d], [h - d, -HALF + d], [h - d, HALF - d], [-h + d, HALF - d]], rad - d, 4);
  const out = outline(0), inn = outline(B), n = out.length;
  const side = out.map(([y, z]) => { const a = Math.max(0, (Math.abs(y) - (h - rad)) / rad), b = Math.max(0, (Math.abs(z) - (HALF - rad)) / rad); const l = Math.hypot(a, b) || 1; return [Math.sign(y) * a / l, Math.sign(z) * b / l]; });
  const shade = out.map(([, z]) => 0.06 + 0.94 * smooth((Math.abs(z) - 0.7) / (HALF - 0.8)));
  const ring = (pts, x, tilt, k) => pts.map(([y, z], i) => g.v([x, y, z], [-tilt, side[i][0] * (1 - tilt), side[i][1] * (1 - tilt)], k === 1 ? 1 : k * shade[i]));
  const face = ring(inn, X, 0.9, 1), bev = ring(inn, X, 0.75, 1), r1 = ring(out, X + B, 0.1, 1.0 - 1e-9), r2 = ring(out, X + 0.72, 0, 1.0 - 1e-9), r3 = ring(inn.map(([y, z]) => [y * 0.8, z * 0.8]), X + 1.02, -0.5, 0.35);
  const mid = g.v([X, 0, 0], [-1, 0, 0], 1);
  for (const q of [mid, bev[0]]) g.tie(q);
  // seen from outside (-x), the outline runs clockwise, so it is taken backwards
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.tri(mid, face[j], face[i]); for (const [p, q] of [[bev, r1], [r1, r2], [r2, r3]]) g.quad(p[i], p[j], q[j], q[i]); }
  const line = (pts, w, tone) => {                                       // a dark line lying on the ground face
    const L = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, ww = w(i / (pts.length - 1)); return [[p[0] + nx * ww, p[1] + ny * ww], [p[0] - nx * ww, p[1] - ny * ww]]; });
    const V = L.map(([p, q]) => [g.v([X - 0.014, p[0], p[1]], [-1, 0, 0], tone), g.v([X - 0.014, q[0], q[1]], [-1, 0, 0], tone)]);
    g.tie(V[0][0]);
    for (let i = 0; i + 1 < V.length; i++) g.quad(V[i][0], V[i + 1][0], V[i + 1][1], V[i][1]);
  };
  const curve = (P, k) => { const o = []; for (let i = 0; i + 1 < P.length; i++) for (let q = 0; q < k; q++) { const t = q / k, [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; o.push([0, 1].map(m => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t))); } o.push(P[P.length - 1]); return o; };
  if (hook) {
    const half = [[0.3, 0.36], [0.72, 0.43], [1.02, 0.02], [0.93, -0.56], [0.52, -1.26]];
    line(curve([...half.map(p => [-p[0], -p[1]]).reverse(), [0, 0], ...half], 3), () => 0.034, 0.03);
  } else {
    line(curve([[-0.17, -0.37], [-0.02, -0.02], [0.02, 0.02], [0.17, 0.37]], 3), (t) => 0.012 + 0.135 * Math.sin(Math.PI * t), 0.02);
    for (const s of [-1, 1]) line(curve([[0.17, 0.37], [0.42, 0.62], [0.8, 0.6], [1.1, 0.42]].map(p => [s * p[0], s * p[1]]), 2), () => 0.014, 0.3);
  }
}

/** The matrix that puts a coil in its place. */
function placeCoil(c, extra = 0) {
  const inner = c.half !== '12', x = inner ? -1 : 1, h = c.heading + extra;
  const u = [0, Math.cos(h), Math.sin(h)], n = inner ? [0, Math.sin(h), -Math.cos(h)] : [0, -Math.sin(h), Math.cos(h)];
  const s = c.odd ? -1 : 1, k = c.width / W0;                            // every other coil is turned half a turn about n
  return new THREE.Matrix4().set(s * x * k, 0, 0, 0, 0, s * u[1], n[1], c.y, 0, s * u[2], n[2], c.z, 0, 0, 0, 1);
}

/** The coil before the first of each half, mostly inside the end bar, so that the ovals run in under its edge. */
const stubs = (coils) => ['12', '6'].map(name => { const c = coils.find(q => q.half === name); return { ...c, y: c.y - BAND.pitch * Math.cos(c.heading), z: c.z - BAND.pitch * Math.sin(c.heading), odd: !c.odd, s: 0 }; });

/** Several shapes as one piece, joined by triangles without area, which are never drawn. The wrist view tells the parts of a
 *  bracelet by what its triangles hold together. This one is sized as a strap is: the 6 o'clock half, with its eyelets and
 *  its free end, slides through the clasp, which stays on the 12 o'clock half. So each half is one piece, in a mesh of its
 *  own, and what lies on a half carries the half's name before a comma. In loose coils, or with the free end apart, the view
 *  slid it the wrong way and drew the mesh out to twice its length. */
const tied = (list) => {
  const g = merge(list), at = [0]; for (const q of list) at.push(at[at.length - 1] + q.attributes.position.count);
  g.setIndex([...g.index.array, ...at.slice(1, -1).flatMap(k => [0, k, k])]); return g;
};
const HALVES = { 12: 'mesh at 12', 6: 'mesh at 6' }, halfOf = (c) => (c.half === '12' ? '12' : '6');

/** The black core of one half: a thin ribbon through the middle of the weave, cut away round the eyelets. */
function coreGeo(coils) {
  const parts = [];
  for (const name of new Set(coils.map(c => c.half))) {
    const list = coils.filter(c => c.half === name);
    for (const [side0, side1] of [[-1, 0], [0, 1]]) {
      const pos = [];
      const row = (c, d) => { const x1 = c.width / 2 - 0.3, gap = c.eyelet === null ? 0 : 0.8; pos.push([[side0 ? -x1 : gap, side1 ? x1 : -gap], c, d]); };
      if (name !== 'tail') row(list[0], -BAND.pitch * 1.5);              // on into the end bar, behind the coil that runs in there
      for (const c of list) { row(c, -BAND.pitch / 2); row(c, BAND.pitch / 2); }
      // the 12 o'clock half ends where its clasp does: unseen, on under the cover, which is how far the other half can slide
      if (name === '12') { const c = list[list.length - 1]; row(c, c.y - (CLASP.peakY + 2.2)); }
      for (const v of [0.45, -0.45]) parts.push(gridGeo(pos.length, 2, (i, j, out) => {
        const [xs, c, d] = pos[i], inner = name !== '12', n = inner ? [Math.sin(c.heading), -Math.cos(c.heading)] : [-Math.sin(c.heading), Math.cos(c.heading)];
        out[0] = xs[j]; out[1] = c.y + d * Math.cos(c.heading) + v * n[0]; out[2] = c.z + d * Math.sin(c.heading) + v * n[1];
      }, (i, j, out) => { out[0] = i; out[1] = j; }));
    }
  }
  return tied(parts);
}

/** End bar at the lugs, in its own frame: u along the band from the spring bar's axis, v outward. The profile is round
 *  over the spring bar and square where the mesh is let in; at both ends the underside is cut open to the spring bar. */
function endBar(F) {
  const g = new THREE.Group(), L = 2.8, RO = HALF + 0.07, half = W0 / 2, notch = 1.95;
  // round over the spring bar on the case side, flat where the mesh is let in
  const over = []; for (let k = 0; k <= 9; k++) { const a = Math.PI / 2 + k / 9 * 1.35; over.push([0.25 + 1.75 * Math.cos(a), RO - 1.75 + 1.75 * Math.sin(a)]); }
  const shell = [[L - 0.12, RO], ...over, [-1.4, 0.35], [1.05, 0.35], [1.05, -RO], [L - 0.12, -RO], [L, -RO + 0.12], [L, RO - 0.12]];
  const below = roundPoly([[-1.38, 0.6], [1.3, 0.6], [1.3, -RO], [-0.65, -RO], [-1.38, -RO + 0.75]], 0.28, 4);
  // the grain runs along the band: u follows the profile, v goes across
  const long = (o) => { const p = o.attributes.position, n = o.attributes.normal, u = o.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (Math.abs(n.getX(i)) > 0.7 ? p.getY(i) : p.getY(i) + p.getZ(i)) / BRUSH_TILE, (Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i)) / BRUSH_TILE); return o; };
  const bar = new THREE.Mesh(long(merge([solid(shell, 2 * half, { edge: 0.1 }), solid(below, 2 * (half - notch), { edge: 0.08 })])), F.ti);
  bar.castShadow = bar.receiveShadow = true;
  g.add(bar);
  // spring bar: its tube, the shoulder one pushes with a tool, and the pin that goes into the lug
  const rod = lathe([[[0.62, -8.1], [0.62, 8.1]], [[0.86, 8.1], [0.86, 8.5]], [[0.62, 8.5], [0.62, 9.35]], [[0.36, 9.35], [0.36, 10.4]], [[0.86, -8.5], [0.86, -8.1]], [[0.62, -9.35], [0.62, -8.5]], [[0.36, -10.4], [0.36, -9.35]]], { segs: 16 });
  rod.rotateY(Math.PI / 2);
  const pin = new THREE.Mesh(rod, F.ti); pin.receiveShadow = true;
  g.add(pin);
  if (typeof document !== 'undefined') {                                 // TIZ015660 HIA 59 on the wrist side
    const { c, x } = mmCanvas(1024, 5);
    // 8.7 wide and 0.75 tall on Omega's picture of the back, in letters narrower than the kit's: measured unseen, then squeezed
    const line = () => letters(x, 'TIZ015660 HIA 59', 0.75, { weight: 400 });
    x.fillStyle = 'rgba(0, 0, 0, 0)'; const wide = line();
    x.fillStyle = '#000'; x.scale(8.7 / wide, 1); line();
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
    const text = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ map: t, metalness: 0.6, roughness: 0.6, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    text.rotation.x = Math.PI; text.position.set(0, 1.0, -RO - 0.012);
    text.name = 'end bar engraving';
    g.add(text);
  }
  return g;
}

/** An eyelet: a flat washer on each face joined by a tube, in the frame of the coil under its middle. */
function eyeletGeo() {
  const { r, hole, stand } = EYELETS, z = HALF, t = z + stand;           // the profile runs anticlockwise: up outside, down the hole
  const top = [[[r, z - 0.05], [r, t - 0.12]], [[r, t - 0.12], [r - 0.02, t - 0.04], [r - 0.1, t]], [[r - 0.1, t], [hole + 0.14, t]], [[hole + 0.14, t], [hole + 0.05, t - 0.03], [hole, t - 0.12]]];
  const low = top.map(run => run.map(([a, b]) => [a, -b]).reverse()).reverse();
  return lathe([...top, [[hole, t - 0.12], [hole, 0.12 - t]], ...low], { segs: 40 });
}

export function buildBracelet({ M, F, report }) {
  F = F || M;
  const group = new THREE.Group(); group.name = 'bracelet';
  const S = solveBand(), coils = coilsOf(S);
  if (report) report.bracelet = S.summary;
  reportLoop(report, 'bracelet', S.failures);

  // the coils: two shapes for nearly all, one for each kind of end, and more with the wire left out round an eyelet's tube
  const jitter = rng(3), wires = { 12: [], 6: [] };
  const put = (geo, list) => { for (const c of list) wires[halfOf(c)].push(geo.clone().applyMatrix4(placeCoil(c, (jitter() - 0.5) * 0.03))); };
  const HOOK = (c) => c.odd;                                            // see cell(): which edge gets which end follows from the weave
  for (const hook of [false, true]) put(coilGeo(hook), [...coils.filter(c => c.eyelet === null && HOOK(c) === hook), ...stubs(coils).filter(c => HOOK(c) === hook)]);
  for (const d of [-1, 0, 1]) for (const hook of [false, true]) {
    const list = coils.filter(c => c.eyelet === d && HOOK(c) === hook);
    if (!list.length) continue;
    const s = list[0].odd ? -1 : 1, off = d * BAND.pitch;                // the coil's own frame may be turned half a turn
    put(coilGeo(hook, (x, y) => Math.hypot(x, s * y + off) < EYELETS.hole + WEAVE.wire + 0.1), list);
  }
  // plain black, reflecting nothing: rubber seen edge-on between the wires mirrored the lamps as white specks
  const black = new THREE.MeshBasicMaterial({ color: 0x040404, side: THREE.DoubleSide });
  for (const half of ['12', '6']) {
    const weave = new THREE.Mesh(tied(wires[half]), F.mesh), core = new THREE.Mesh(coreGeo(coils.filter(c => halfOf(c) === half)), black);
    weave.name = HALVES[half]; weave.receiveShadow = true; weave.castShadow = false;
    core.name = `${HALVES[half]}, core`; core.castShadow = true; core.receiveShadow = false;
    group.add(weave, core);
  }

  const eyes = coils.filter(c => c.eyelet === 0), rings = new THREE.InstancedMesh(eyeletGeo(), F.ti, eyes.length);
  eyes.forEach((c, i) => { const m = placeCoil({ ...c, width: W0, odd: false }); rings.setMatrixAt(i, m); });
  rings.name = `${HALVES[6]}, eyelets`; rings.receiveShadow = true; rings.frustumCulled = false;
  group.add(rings);

  // the strip that closes the free end
  const last = coils[coils.length - 1], tip = new THREE.Mesh(solid(roundPoly([[-0.4, HALF], [1.0, HALF], [1.0, -HALF], [-0.4, -HALF]], 0.45, 5), last.width, { edge: 0.15 }), F.ti);
  tip.applyMatrix4(placeCoil({ ...last, width: W0, odd: false, y: last.y + Math.cos(last.heading) * 0.9, z: last.z + Math.sin(last.heading) * 0.9 }));
  tip.name = `${HALVES[6]}, free end`; group.add(tip);

  for (const s of [1, -1]) {
    const e = endBar(F), h = BAND.heading0;
    e.name = s > 0 ? 'end bar 12' : 'end bar 6';
    e.rotation.x = h; e.position.set(0, D.springBarY, D.springBarZ);
    const holder = new THREE.Group(); holder.add(e);
    if (s < 0) holder.rotation.z = Math.PI;
    group.add(holder);
  }
  return { group, dispose: () => rings.dispose() };
}
