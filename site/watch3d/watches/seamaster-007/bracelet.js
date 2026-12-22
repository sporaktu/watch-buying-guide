// The titanium mesh: every coil of wire, the edge cells, the two end bars with their spring bars, and the eyelets of the
// long half. Where each coil lies comes from band.js; the wire's figures are WEAVE in dims.js.
//
// How it is woven, and kept affordable. A Milanese mesh is a row of flattened spirals, each screwed into the last, then
// ground flat on both faces: the ovals one sees are the cuts. Here a coil is that spiral as a tube, cut by the two grinding
// planes exactly where they meet it, so the ovals, their lean and their half-step offset come out of the weave instead of
// being drawn. All coils are one shape, drawn once per coil by instancing (narrowed across as the band tapers, turned half
// a turn for every other coil). Only the part of the wire that can be seen is made: the side facing into the weave is left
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
  const v = (p, n, c) => { P.push(...p); const l = Math.hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); C.push(c, c, c); U.push(p[1] / BRUSH_TILE, p[0] / BRUSH_TILE); return P.length / 3 - 1; };
  const quad = (a, b, c, d) => I.push(a, b, c, a, c, d);
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I); return g;
  };
  return { v, quad, tri: (a, b, c) => I.push(a, b, c), geo };
}

/** How dark a point of the wire is: open to the light at the ground faces, black down in the weave. */
const depthShade = (z) => 0.07 + 0.93 * smooth((Math.abs(z) - 0.35) / (HALF - 0.42));

/** One coil at full width: x across, y along the band, z outward; ovals at x = -9.375 + 2.5 i on the outer face.
 *  skip(x, y) leaves out the wire there (round an eyelet). */
function coilGeo(skip = null) {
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
  const E = lo, steps = [-E, -E * 0.86, -E * 0.5, 0, E * 0.5, E * 0.86, E, Math.PI / 2 - 0.2, Math.PI / 2 + 0.2];
  const list = [], tEnd = (W0 / 2 - 0.55 - x0) / px;
  for (let h = 0; h * Math.PI < tEnd + 1; h++) for (const q of steps) { const t = h * Math.PI + q; if (t > -0.2 && t <= tEnd) list.push(t); }
  const M = 3, OPEN = 2.0;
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
    if (prev) {
      for (let j = 0; j < M; j++) {
        pen1.quad(prev.ring[j], prev.ring[j + 1], now.ring[j + 1], now.ring[j]);   // round the wire, then along it: outward
        const q = M + 1; pen1.quad(prev.ring[q + j + 1], prev.ring[q + j], now.ring[q + j], now.ring[q + j + 1]);
      }
      if (prev.f && f) pen1.quad(prev.f[0], prev.f[1], f[1], f[0]);
    }
    prev = now;
  }
  cell(pen1);
  return pen1.geo();
}

/** The closed cell at a coil's first end: two wire ends pressed together and ground flat, with a slanted slit and the
 *  S-shaped seam between them. It fills the band's edge from face to face. */
function cell(g) {
  const h = BAND.pitch - 0.03, X = -W0 / 2, out = roundPoly([[-h, -HALF], [h, -HALF], [h, HALF], [-h, HALF]], 0.42, 3);
  const n = out.length, ring = (x, d, tilt, shade) => out.map(([y, z]) => {
    const l = Math.hypot(y, z), ay = Math.abs(y) > h - 0.43 && Math.abs(z) < HALF - 0.01 ? y / l : 0, k = [Math.sign(y) * Math.min(Math.abs(y), h - d), Math.sign(z) * Math.min(Math.abs(z), HALF - d)];
    const nz = Math.abs(z) > HALF - 0.43 ? z / l : 0, m = Math.hypot(ay, nz) || 1;
    return g.v([x, k[0], k[1]], [-tilt, ay / m * (1 - tilt), nz / m * (1 - tilt)], shade * (Math.abs(z) > HALF - 0.05 ? 1 : 0.55 + 0.45 * Math.abs(z) / HALF));
  });
  const face = ring(X, 0.09, 1, 1), bev = ring(X, 0.09, 0.6, 0.95), r1 = ring(X + 0.09, 0, 0.12, 0.9), r2 = ring(X + 0.78, 0, 0, 0.95), r3 = ring(X + 1.0, 0.24, -0.6, 0.3);
  const mid = g.v([X, 0, 0], [-1, 0, 0], 1);
  // seen from outside (-x), the outline runs clockwise, so it is taken backwards
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.tri(mid, face[j], face[i]); for (const [p, q] of [[bev, r1], [r1, r2], [r2, r3]]) g.quad(p[i], p[j], q[j], q[i]); }
  const dark = (pts, w) => {                                             // a thin black line drawn on the ground face
    const L = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, ww = typeof w === 'function' ? w(i / (pts.length - 1)) : w; return [[p[0] + nx * ww, p[1] + ny * ww], [p[0] - nx * ww, p[1] - ny * ww]]; });
    const V = L.map(([p, q]) => [g.v([X - 0.012, p[0], p[1]], [-1, 0, 0], 0.03), g.v([X - 0.012, q[0], q[1]], [-1, 0, 0], 0.03)]);
    for (let i = 0; i + 1 < V.length; i++) { g.quad(V[i][0], V[i + 1][0], V[i + 1][1], V[i][1]); g.quad(V[i][1], V[i + 1][1], V[i + 1][0], V[i][0]); }
  };
  const S = []; for (let i = 0; i <= 14; i++) { const u = i / 14 * 2 - 1; S.push([u * h, 0.62 * Math.sin(u * Math.PI) * (1 - 0.25 * Math.abs(u))]); }
  dark(S, 0.028);
  dark([[-0.2, -0.36], [-0.09, -0.16], [0, 0], [0.09, 0.16], [0.2, 0.36]], (t) => 0.02 + 0.13 * Math.sin(Math.PI * t));
}

/** The matrix that puts a coil in its place. */
function placeCoil(c, extra = 0) {
  const inner = c.half !== '12', x = inner ? -1 : 1, h = c.heading + extra;
  const u = [0, Math.cos(h), Math.sin(h)], n = inner ? [0, Math.sin(h), -Math.cos(h)] : [0, -Math.sin(h), Math.cos(h)];
  const s = c.odd ? -1 : 1, k = c.width / W0;                            // every other coil is turned half a turn about n
  return new THREE.Matrix4().set(s * x * k, 0, 0, 0, 0, s * u[1], n[1], c.y, 0, s * u[2], n[2], c.z, 0, 0, 0, 1);
}

/** The black core: a thin ribbon through the middle of the weave, cut away round the eyelets. */
function coreGeo(coils) {
  const parts = [];
  for (const name of ['12', '6', 'tail']) {
    const list = coils.filter(c => c.half === name);
    for (const [side0, side1] of [[-1, 0], [0, 1]]) {
      const pos = [];
      const row = (c, d) => { const x1 = c.width / 2 - 0.3, gap = c.eyelet === null ? 0 : 0.8; pos.push([[side0 ? -x1 : gap, side1 ? x1 : -gap], c, d]); };
      for (const c of list) { row(c, -BAND.pitch / 2); row(c, BAND.pitch / 2); }
      for (const v of [0.45, -0.45]) parts.push(gridGeo(pos.length, 2, (i, j, out) => {
        const [xs, c, d] = pos[i], inner = name !== '12', n = inner ? [Math.sin(c.heading), -Math.cos(c.heading)] : [-Math.sin(c.heading), Math.cos(c.heading)];
        out[0] = xs[j]; out[1] = c.y + d * Math.cos(c.heading) + v * n[0]; out[2] = c.z + d * Math.sin(c.heading) + v * n[1];
      }, (i, j, out) => { out[0] = i; out[1] = j; }));
    }
  }
  return merge(parts);
}

/** End bar at the lugs, in its own frame: u along the band from the spring bar's axis, v outward. The profile is round
 *  over the spring bar and square where the mesh is let in; at both ends the underside is cut open to the spring bar. */
function endBar(F) {
  const g = new THREE.Group(), L = 2.8, R = HALF, half = W0 / 2, notch = 1.95;
  const full = roundPoly([[-1.5, R * 0.55], [-0.75, R], [L, R], [L, -R], [-0.75, -R], [-1.5, -R * 0.55]], 0.3, 5);
  const cut = roundPoly([[-1.5, R * 0.55], [-0.75, R], [L, R], [L, -R], [1.05, -R], [1.05, 0.5], [-1.5, 0.5]], 0.16, 3);
  const long = (o) => { const p = o.attributes.position, n = o.attributes.normal, u = o.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / BRUSH_TILE, (Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i)) / BRUSH_TILE); return o; };
  const mid = solid(full, 2 * (half - notch), { edge: 0.03 });
  const ends = [-1, 1].map(s => solid(cut, notch, { edge: 0.12, center: s * (half - notch / 2) }));
  const bar = new THREE.Mesh(long(merge([mid, ...ends])), F.ti);
  bar.castShadow = bar.receiveShadow = true;
  g.add(bar);
  // spring bar: its tube, the shoulder one pushes with a tool, and the pin that goes into the lug
  const rod = lathe([[[0.62, -8.1], [0.62, 8.1]], [[0.86, 8.1], [0.86, 8.5]], [[0.62, 8.5], [0.62, 9.35]], [[0.36, 9.35], [0.36, 10.4]], [[0.86, -8.5], [0.86, -8.1]], [[0.62, -9.35], [0.62, -8.5]], [[0.36, -10.4], [0.36, -9.35]]], { segs: 16 });
  rod.rotateY(Math.PI / 2);
  const pin = new THREE.Mesh(rod, F.steel || F.ti); pin.receiveShadow = true;
  g.add(pin);
  if (typeof document !== 'undefined') {                                 // TIZ015660 HIA 59 on the wrist side
    const { c, x } = mmCanvas(1024, 5);
    x.fillStyle = '#000'; letters(x, 'TIZ015660 HIA 59', 0.86, { weight: 300, width: 8.7 });
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
    const text = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: 0x4a4744, metalness: 0.6, roughness: 0.6, map: null, alphaMap: null, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    text.material.map = t; text.material.color.set(0xffffff);
    text.rotation.x = Math.PI; text.position.set(0, 1.35, -R - 0.012);
    text.name = 'end bar engraving';
    g.add(text);
  }
  return g;
}

/** An eyelet: a flat washer on each face joined by a tube, in the frame of the coil under its middle. */
function eyeletGeo() {
  const { r, hole, stand } = EYELETS, z = HALF, run = (s) => [
    [[hole, s * (z - 0.6)], [hole, s * (z + stand - 0.12)]],
    [[hole, s * (z + stand - 0.12)], [hole + 0.05, s * (z + stand - 0.03)], [hole + 0.14, s * (z + stand)]],
    [[hole + 0.14, s * (z + stand)], [r - 0.1, s * (z + stand)]],
    [[r - 0.1, s * (z + stand)], [r - 0.02, s * (z + stand - 0.04)], [r, s * (z + stand - 0.12)]],
    [[r, s * (z + stand - 0.12)], [r, s * (z - 0.05)]]];
  const flip = run(-1).map(p => p.slice().reverse()).reverse();
  return lathe([...run(1).map(p => p), ...flip, [[hole, -z + 0.6], [hole, z - 0.6]]], { segs: 40 });
}

export function buildBracelet({ M, F, report }) {
  F = F || M;
  const group = new THREE.Group(); group.name = 'bracelet';
  const S = solveBand(), coils = coilsOf(S);
  if (report) report.bracelet = S.summary;
  reportLoop(report, 'bracelet', S.failures);

  // the coils: one shape for nearly all, and three with the wire left out round an eyelet's tube
  const jitter = rng(3), put = (geo, list, name) => {
    const m = new THREE.InstancedMesh(geo, F.mesh, list.length);
    list.forEach((c, i) => m.setMatrixAt(i, placeCoil(c, (jitter() - 0.5) * 0.03)));
    m.name = name; m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false;
    group.add(m); return m;
  };
  const made = [put(coilGeo(), coils.filter(c => c.eyelet === null), 'mesh coils')];
  for (const d of [-1, 0, 1]) {
    const list = coils.filter(c => c.eyelet === d);
    if (!list.length) continue;
    const s = list[0].odd ? -1 : 1, off = d * BAND.pitch;                // the coil's own frame may be turned half a turn
    made.push(put(coilGeo((x, y) => Math.hypot(x, s * y + off) < EYELETS.hole + WEAVE.wire + 0.1), list, `mesh coils at the eyelets ${d}`));
  }
  const core = new THREE.Mesh(coreGeo(coils), M.gasket ? M.gasket.clone() : undefined);
  if (core.material) { core.material.side = THREE.DoubleSide; core.material.color.set(0x050505); }
  core.castShadow = true; core.receiveShadow = false; core.name = 'mesh core';
  group.add(core);

  const eyes = coils.filter(c => c.eyelet === 0), rings = new THREE.InstancedMesh(eyeletGeo(), F.ti, eyes.length);
  eyes.forEach((c, i) => { const m = placeCoil({ ...c, width: W0, odd: false }); rings.setMatrixAt(i, m); });
  rings.name = 'eyelets'; rings.receiveShadow = true; rings.frustumCulled = false;
  group.add(rings);

  // the strip that closes the free end
  const last = coils[coils.length - 1], tip = new THREE.Mesh(solid(roundPoly([[-0.4, HALF], [1.0, HALF], [1.0, -HALF], [-0.4, -HALF]], 0.45, 5), last.width, { edge: 0.15 }), F.ti);
  tip.applyMatrix4(placeCoil({ ...last, width: W0, odd: false, y: last.y + Math.cos(last.heading) * 0.9, z: last.z + Math.sin(last.heading) * 0.9 }));
  tip.name = 'free end'; group.add(tip);

  for (const s of [1, -1]) {
    const e = endBar(F), h = BAND.heading0;
    e.name = s > 0 ? 'end bar 12' : 'end bar 6';
    e.position.set(0, 0, 0); e.rotation.x = h;
    const holder = new THREE.Group(); holder.add(e); e.position.set(0, D.springBarY, D.springBarZ);
    if (s < 0) holder.rotation.z = Math.PI;
    group.add(holder);
  }
  return { group, dispose: () => { for (const m of made) m.dispose(); rings.dispose(); } };
}
