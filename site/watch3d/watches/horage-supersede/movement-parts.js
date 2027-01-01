// Building blocks for movement.js: bridges with polished edges, turned parts, the ribbed finish of the main bridge, and the rotor.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, insetPoly, polyArea, merge } from '../../kit/geo.js';
import { plate, ringPts, gearOutline, crossings } from '../../kit/finishes.js';
import { emblem } from './logo.js';

export const loose = (g, keep = []) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', ...keep].includes(k)) o.deleteAttribute(k);
  if (!o.attributes.uv) o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2));
  return o;
};
const buffer = (p, n) => {
  const g = new THREE.BufferGeometry(), u = [];
  for (let i = 0; i < p.length; i += 3) u.push(p[i], p[i + 1]);
  for (const [k, d, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s));
  return g;
};
const ccw = (l) => (polyArea(l) < 0 ? l.slice().reverse() : l);
export const move = (g, x, y) => { g.translate(x, y, 0); return g; };
export const circle = (at, r, n = 40) => ringPts(r, n, at[0], at[1]);

/** A flat face at height z with holes, towards the glass. */
export function face(outline, holes, z) {
  const v = [outline, ...holes].map(l => l.map(p => new THREE.Vector2(p[0], p[1]))), all = [outline, ...holes].flat(), p = [], n = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) {
    const A = all[a], B = all[b], C = all[c], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    for (const q of up ? [A, B, C] : [A, C, B]) { p.push(q[0], q[1], z); n.push(0, 0, 1); }
  }
  return buffer(p, n);
}
/** A loop with a point at least every `step` mm. */
const dense = (l, step = 0.3) => l.flatMap((a, i) => { const b = l[(i + 1) % l.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
/**
 * The wall and polished bevel of a loop from z0 to z1, smooth along curves. inside: the loop is an opening. part: 'wall' or 'bevel' alone.
 * z0 may be a function of a point of the loop: a bridge is thinner where it passes over a wheel.
 */
export function rim(loop, z0, z1, b, inside = false, part = '') {
  const deep = typeof z0 === 'function' ? z0 : null; if (deep && part === 'wall') loop = dense(loop);
  const l = inside ? ccw(loop).slice().reverse() : ccw(loop), n = l.length, top = b > 0 ? insetPoly(l, b) : l, p = [], nn = [];
  const out = l.map((a, i) => { const q = l[(i + 1) % n], d = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1; return [(q[1] - a[1]) / d, (a[0] - q[0]) / d]; });
  const soft = (a, c) => { if (a[0] * c[0] + a[1] * c[1] < 0.75) return a; const d = Math.hypot(a[0] + c[0], a[1] + c[1]); return [(a[0] + c[0]) / d, (a[1] + c[1]) / d]; };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, na = soft(out[i], out[(i + n - 1) % n]), nb = soft(out[i], out[j]);
    const quad = (A, B, C, E, za, zb, lo, hi) => {
      const put = (q, z, m, t) => { p.push(q[0], q[1], z); nn.push(m[0] * Math.cos(t), m[1] * Math.cos(t), Math.sin(t)); };
      put(A, za, na, lo); put(B, za, nb, lo); put(C, zb, nb, hi); put(A, za, na, lo); put(C, zb, nb, hi); put(E, zb, na, hi);
    };
    const foot = deep ? Math.max(deep(l[i]), deep(l[j])) : z0;
    if (z1 - b > foot + 1e-6 && part !== 'bevel') quad(l[i], l[j], l[j], l[i], foot, z1 - b, 0, 0);
    if (b > 0 && part !== 'wall') quad(l[i], l[j], top[j], top[i], z1 - b, z1, 28 * DEG, 62 * DEG);
  }
  return buffer(p, nn);
}
/** A bridge: { top, walls, edges (the bevels) }. holes: [{ loop, b }], each opening with its own bevel. deep: how far the walls go down. */
export function bridge(outline, holes, z0, z1, b) {
  const cut = holes.map(h => ({ l: ccw(h.loop).slice().reverse(), b: h.b ?? 0.04, deep: h.deep }));
  return {
    top: face(insetPoly(ccw(outline), b), cut.map(c => insetPoly(c.l, c.b)), z1),
    walls: [rim(outline, z0, z1, b, false, 'wall'), ...cut.map(c => rim(c.l, c.deep == null ? z0 : z1 - c.deep, z1, c.b, true, 'wall'))],
    edges: [rim(outline, z0, z1, b, false, 'bevel'), ...cut.map(c => rim(c.l, c.deep == null ? z0 : z1 - c.deep, z1, c.b, true, 'bevel'))],
  };
}
/** A turned part about `at`: profile [[radius, z], ...] from the middle outward, faces up and out. */
export function turned(at, profile, segs = 40) {
  const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])).reverse(), segs);
  g.rotateX(Math.PI / 2); g.translate(at[0], at[1], 0);
  return loose(g);
}
/** A U: a round of radius r about `at`, run out in the direction deg by `far`. */
export function tongue(at, r, deg, far) {
  const a = deg * DEG, c = [Math.cos(a), Math.sin(a)], pts = [];
  for (let i = 0; i <= 24; i++) { const t = a + Math.PI / 2 + Math.PI * i / 24; pts.push([at[0] + r * Math.cos(t), at[1] + r * Math.sin(t)]); }
  pts.push([at[0] + r * c[1] + far * c[0], at[1] - r * c[0] + far * c[1]], [at[0] - r * c[1] + far * c[0], at[1] + r * c[0] + far * c[1]]);
  return pts;
}
/** A crossed, toothed wheel about its own middle, bevelled inside its openings: one geometry. */
export function gear({ r, teeth, depth, spokes = 0, spokeW, rim: w, phase = 0, hub = r * 0.16 }, z0, z1) {
  const holes = spokes ? crossings(hub, r - depth - w, spokes, spokeW, { phase, steps: 12 }) : [];
  const g = plate(gearOutline(r, teeth, depth), { holes, z0, z1, bevel: 0, holeBevel: 0.03, steps: 1 });
  return merge([loose(g.top), loose(g.edge)]);
}

/**
 * The main bridge's finish: upright bands w wide with a ridge at x0, each a slope from ridge to ridge (dark on the left, light on the
 * right), cut across by fine even lines that slant `lean` from upright (Fratello no. 10, and the maker's plan). Worked out a pixel at a
 * time, in the part's own millimetres, and faded before a line gets thinner than a pixel.
 */
export function ribbed({ color, x0, w, pitch = 0.105, lean = 37 * DEG, tilt = 0.16, cut = 0.3, roughness = 0.3, envMapIntensity = 1 }) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, envMapIntensity }), f = (v) => v.toFixed(5);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRib; varying vec3 vRibX; varying vec3 vRibY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRib = position.xy; vRibX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vRibY = normalMatrix * vec3( 0.0, 1.0, 0.0 );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRib; varying vec3 vRibX; varying vec3 vRibY;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float ribPx = length( fwidth( vRib ) ) * 0.7071;
        float ribU = ( vRib.x - ${f(x0)} ) / ${f(w)}, ribF = fract( ribU );
        vec2 ribN = vec2( ${f(Math.cos(lean))}, ${f(-Math.sin(lean))} );
        // the cutter turns, so its lines bend a little within a band
        float ribS = dot( vRib, ribN ) + 0.16 * ( ribF - 0.5 ) * ( ribF - 0.5 );
        float ribFar = 1.0 - smoothstep( 0.25, 0.6, ribPx / ${f(pitch)} );
        float ribW = 6.2831853 * ribS / ${f(pitch)};
        float ribEdge = 1.0 - smoothstep( 0.012, 0.012 + max( ribPx * 1.2, 0.012 ), min( ribF, 1.0 - ribF ) * ${f(w)} );
        diffuseColor.rgb *= ( 0.52 + 0.95 * ribF * ribF ) * ( 1.0 + 0.16 * ribFar * cos( ribW ) ) * ( 1.0 + 0.55 * ribEdge );
        roughnessFactor = mix( roughnessFactor + 0.1, roughnessFactor, ribFar );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 ribG = ribN * ${f(cut)} * ribFar * sin( ribW ) + vec2( ${f(tilt)} * ( ribF * 2.0 - 1.0 ), 0.0 );
        normal = normalize( normal - normalize( vRibX ) * ribG.x - normalize( vRibY ) * ribG.y );`);
  };
  m.customProgramCacheKey = () => `horage ribbed ${[x0, w, pitch, lean, tilt, cut].join()}`;
  return m;
}

/** A blasted metal: a fine even grain, worked out in the part's own millimetres and gone before it is smaller than a pixel. */
export function blast({ color, roughness = 0.52, grain = 0.045, depth = 0.22, tone = 0.12 }) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBlast;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlast = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vBlast;
        vec3 blastHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yxz + 33.33 ); return fract( ( q.xxy + q.yzz ) * q.zyx ) - 0.5; }
        vec3 blastAt( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
          return mix( mix( blastHash( i ), blastHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( blastHash( i + vec2( 0.0, 1.0 ) ), blastHash( i + 1.0 ), f.x ), f.y ); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec3 blastN = blastAt( vBlast / ${grain.toFixed(4)} + 400.0 ) * ( 1.0 - smoothstep( 0.35, 1.1, length( fwidth( vBlast ) ) * 0.7071 / ${grain.toFixed(4)} ) );
        diffuseColor.rgb *= 1.0 + ${(tone * 2).toFixed(3)} * blastN.z;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize( normal + vec3( blastN.xy * ${(depth * 2).toFixed(3)}, 0.0 ) );`);
  };
  m.customProgramCacheKey = () => `horage blast ${[grain, depth, tone].join()}`;
  return m;
}

/** Keep the part of a polygon where a x + b y <= c. */
const cutBy = (p, a, b, c) => {
  const o = [];
  p.forEach((q, i) => { const s = p[(i + 1) % p.length], d = a * q[0] + b * q[1] - c, e = a * s[0] + b * s[1] - c; if (d <= 0) o.push(q); if ((d < 0 && e > 0) || (d > 0 && e < 0)) { const t = d / (d - e); o.push([q[0] + (s[0] - q[0]) * t, q[1] + (s[1] - q[1]) * t]); } });
  return o;
};
/**
 * The rotor about its own middle with its weight towards -Y: { top, edge, wall, floor, frost }. A half disc whose face carries three rows of raised
 * tiles in a sunk field, and the H of blocks in a sunk plaque, all level with the face. Its plate goes down to `zp`; outside radius `deepR`
 * the weight hangs on down to z0, round the toothed wheel under the plate.
 */
export function rotorParts(R, z0, zp, deepR, z1, sink = 0.09) {
  const top = [], edge = [], arcAt = (r, y, n) => { const a = Math.asin(-y / r); return Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI + a + (Math.PI - 2 * a) * i / n; return [r * Math.cos(t), r * Math.sin(t)]; }); };
  const [r0, , , r3] = R.rows, field = [...arcAt(r3 + 0.05, -R.border, 90), ...arcAt(r0 - 0.05, -R.border, 60).reverse()];
  const body = bridge([...arcAt(R.r, -0.02, 130), ...arcAt(R.notch, -0.02, 40).reverse()], [{ loop: field, b: 0.025, deep: sink + 0.01 }, ...R.screws.map(s => ({ loop: circle(s, R.screwR), b: 0.05 }))], zp, z1, 0.06);
  top.push(body.top); edge.push(...body.walls.slice(1), ...body.edges);
  const weight = [...arcAt(R.r, -0.02, 130), ...arcAt(deepR, -0.02, 70).reverse()], down = (l, z) => face(l.map(([x, y]) => [x, -y]), [], -z).rotateX(Math.PI);
  const wall = [body.walls[0], rim(weight, z0, zp, 0, false, 'wall')].map(g => loose(g));
  edge.push(down(weight, z0), down([...arcAt(deepR, -0.02, 70), ...arcAt(R.notch, -0.02, 40).reverse()], zp));
  const P = R.plaque, hx = P.w / 2, hy = P.h / 2;
  const tile = (p) => {
    const q = p.filter((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.012; });
    const round = q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + Math.hypot(a[0] - b[0], a[1] - b[1]); }, 0);
    if (q.length < 3 || 2 * Math.abs(polyArea(q)) / round < 0.12) return;   // slivers beside the plaque
    top.push(face(insetPoly(ccw(q), 0.022), [], z1)); edge.push(rim(q, z1 - sink - 0.005, z1, 0.022));
  };
  const n = Math.round(Math.PI / R.cell);
  for (let row = 0; row < 3; row++) for (let k = 0; k < n - 1; k++) {
    const a = R.rows[row] + R.groove / 2, b = R.rows[row + 1] - R.groove / 2, t0 = Math.PI + (k + 0.5) * R.cell, t1 = t0 + R.cell, g = R.groove / 2, p = [];
    for (let i = 0; i <= 3; i++) { const lo = t0 + g / b, t = lo + (t1 - t0 - 2 * g / b) * i / 3; p.push([b * Math.cos(t), b * Math.sin(t)]); }
    for (let i = 3; i >= 0; i--) { const lo = t0 + g / a, t = lo + (t1 - t0 - 2 * g / a) * i / 3; p.push([a * Math.cos(t), a * Math.sin(t)]); }
    const q = cutBy(p, 0, 1, -R.border - g - 0.02), y0 = P.y - hy, y1 = P.y + hy;
    if (q.length < 3) continue;
    if (!q.some(v => v[1] < y1 && v[1] > y0 && Math.abs(v[0]) < hx) && !(q.some(v => v[0] < 0) && q.some(v => v[0] > 0) && q.some(v => v[1] > y0) && q.some(v => v[1] < y1))) { tile(q); continue; }
    tile(cutBy(q, 1, 0, -hx)); tile(cutBy(q, -1, 0, -hx));                               // what is left beside the plaque, above and under it
    const mid = cutBy(cutBy(q, 1, 0, hx), -1, 0, hx); if (mid.length > 2) { tile(cutBy(mid, 0, 1, y0)); tile(cutBy(mid, 0, -1, -y1)); }
  }
  // the plaque's floor is one frosted face a little over the grooves; the H's blocks stand on it
  const c = 0.28, pl = []; for (const [sx, sy, s] of [[1, -1, 270], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let i = 0; i <= 5; i++) { const t = (s + i * 18) * DEG; pl.push([sx * (hx - 0.05 - c) + c * Math.cos(t), P.y + sy * (hy - 0.05 - c) + c * Math.sin(t)]); }
  const floor = [face(field, [], z1 - sink)], frost = [face(pl, [], z1 - sink + 0.02)];
  for (const b of emblem(P.cap)) { const q = b.map(([x, y]) => [x, y + P.y]); top.push(face(insetPoly(ccw(q), 0.022), [], z1)); edge.push(rim(q, z1 - sink, z1, 0.022)); }
  return { top: top.map(g => loose(g)), edge: edge.map(g => loose(g)), wall, floor, frost };
}

/** The balance: a thin rim on four arms, each arm with a round eye and a gold weight screwed across it. About its own middle. */
export function balanceWheel({ r, arms }, z0, z1) {
  const w = 0.26, r1 = r - w, r0 = 0.7, eye = [3.42, 0.6, 0.3], holes = [], list = [];
  const half = (q) => { const d = q - eye[0], b = Math.abs(d) < eye[1] ? Math.sqrt(eye[1] ** 2 - d * d) : 0; return Math.max(0.23, b, 0.23 + Math.max(0, q - r1 + 0.35) * 1.1); };
  arms.forEach((a, k) => {
    const b = arms[(k + 1) % arms.length] + (k === arms.length - 1 ? TAU : 0), h = [], N = 26;
    for (let i = 0; i <= N; i++) { const q = r0 + (r1 - r0) * i / N, t = a + Math.asin(Math.min(0.75, half(q) / q)); h.push([q * Math.cos(t), q * Math.sin(t)]); }
    const lo = a + Math.asin(half(r1) / r1), hi = b - Math.asin(half(r1) / r1);
    for (let i = 1; i < 24; i++) { const t = lo + (hi - lo) * i / 24; h.push([r1 * Math.cos(t), r1 * Math.sin(t)]); }
    for (let i = N; i >= 0; i--) { const q = r0 + (r1 - r0) * i / N, t = b - Math.asin(Math.min(0.75, half(q) / q)); h.push([q * Math.cos(t), q * Math.sin(t)]); }
    holes.push(h, ringPts(eye[2], 20, eye[0] * Math.cos(a), eye[0] * Math.sin(a)));
    // the weight: a cross bar with a round-headed screw at each end
    const bar = plate([[3.86, -0.62], [4.08, -0.62], [4.08, 0.62], [3.86, 0.62]], { z0: z1 - 0.02, z1: z1 + 0.09, bevel: 0.03 });
    for (const g of [bar.top, bar.edge]) list.push(loose(g.rotateZ(a)));
    for (const s of [-0.42, 0.42]) { const g = new THREE.CylinderGeometry(0.13, 0.13, 0.52, 12); g.rotateZ(Math.PI / 2); g.translate(3.94, s, z1 + 0.03); g.rotateZ(a); list.push(loose(g)); }
  });
  const web = plate(ringPts(r - 0.05, 120), { holes, z0: z1 - 0.16, z1, bevel: 0.02, holeBevel: 0.03 });
  const band = plate(ringPts(r, 120), { holes: [ringPts(r - 0.15, 110)], z0, z1: z1 + 0.05, bevel: 0.035 });   // the tall rim
  list.push(...[web.top, web.edge, band.top, band.edge].map(g => loose(g)));
  return merge(list);
}
