// The pieces of the bracelet: a bar of a link from its side profile, with an outer row's sloping top, bright edges and
// rounded knuckles; and the slotted screws in the bars' sides. bracelet.js and clasp.js build from these.
// A profile is a closed line in a link's own frame, s along the chain from its pin and z outward, anticlockwise seen with s
// to the right: a list of { p: [s, z], k } where k says what the stretch to the next point is: 'ti' brushed or 'edge' bright.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';
import { geometry } from './solid.js';

const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export const lists = () => ({ ti: { P: [], N: [], U: [] }, edge: { P: [], N: [], U: [] }, dark: { P: [], N: [], U: [] } });
export const meshes = (L, F, name) => Object.entries({ ti: F.ti, edge: F.edge, dark: F.gap }).filter(([k]) => L[k].P.length).map(([k, m]) => {
  const o = new THREE.Mesh(geometry(L[k]), m); o.name = `${name} ${k}`; o.castShadow = k === 'ti'; o.receiveShadow = true; return o;
});

/** Put a link's frame in the watch's: the pin at `pin` ([y, z]), the chain running at `turn` radians. */
export const frame = (pin, turn) => { const c = Math.cos(turn), n = Math.sin(turn); return (x, s, z) => [x, pin[0] + s * c - z * n, pin[1] + s * n + z * c]; };

/**
 * The side of a bar. v: kit/knuckle.js's link (its curves top and under); r: half its thickness; bends: { bendA, bendB }.
 * a, b: its two ends, 'round' about the pin there (the link's own at a, the next one at b) or a number, where it is cut square.
 * bright: which ends have the narrow bright bevel on top ('a', 'b', 'ab').
 */
export function side(v, r, { bendA = 0, bendB = 0 }, pitch, a, b, { bright = 'a', bevel = 0.45, low = 0.16, step = 1.1 } = {}) {
  const out = [], put = (s, z, k = 'ti') => out.push({ p: [s, z], k }), A = bendA / 2, B = bendB / 2;
  const sa = a === 'round' ? -r * Math.sin(A) : a, sb = b === 'round' ? pitch + r * Math.sin(B) : b;
  const ua = a === 'round' ? r * Math.sin(A) : a + low, ub = b === 'round' ? pitch - r * Math.sin(B) : b - low, T = v.top, W = v.under;
  const run = (f, s0, s1) => { const n = Math.max(1, Math.round(Math.abs(s1 - s0) / step)); for (let i = 0; i < n; i++) { const s = s0 + (s1 - s0) * i / n; put(s, f(s)); } };
  const flat = 0.3, cutA = bright.includes('a') ? bevel : flat * 0.6, cutB = bright.includes('b') ? bevel : flat * 0.6;
  run(W, ua, ub);
  if (b === 'round') {                         // from the underside round the next pin to the top
    const lead = 24 * Math.PI / 180, n = 9, a0 = -Math.PI / 2 - B, a1 = Math.PI / 2 - B - (bright.includes('b') ? lead : 0);
    for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; put(pitch + r * Math.cos(t), r * Math.sin(t), i === n && bright.includes('b') ? 'edge' : 'ti'); }
  } else { put(ub, W(ub), 'edge'); put(b, W(b) + low); put(b, T(b) - cutB * 0.5, 'edge'); }
  const ta = a === 'round' ? sa : sa + cutA, tb = b === 'round' ? sb : sb - cutB;
  run(T, tb, ta); put(ta, T(ta), a === 'round' && !bright.includes('a') ? 'ti' : 'edge');
  if (a === 'round') {
    const lead = 24 * Math.PI / 180, n = 9, a0 = Math.PI / 2 + A + (bright.includes('a') ? lead : 0), a1 = 1.5 * Math.PI + A;
    for (let i = bright.includes('a') ? 0 : 1; i < n; i++) { const t = a0 + (a1 - a0) * i / n; put(r * Math.cos(t), r * Math.sin(t)); }
  } else { put(a, T(a) - cutA * 0.5); put(a, W(a) + low, 'edge'); }
  return out.filter((q, i) => { const n = out[(i + 1) % out.length].p; return Math.hypot(q.p[0] - n[0], q.p[1] - n[1]) > 1e-6; });
}

/**
 * A bar: its side `prof` pushed across from x0(s) to x1(s). put(x, s, z): its place in the watch. fall: how far the top slopes down
 * from the inner to the outer side (outer is 1 when x1 is the outer side, -1 when x0 is). edge: [at x0, at x1] width of the bevel
 * along each side, 0 for a side that joins on to another piece. at: moves the brushing, so no two bars carry the same marks.
 */
export function bar(L, put, prof, x0, x1, { r = 1.5, fall = 0, outer = 1, edge = [0.08, 0.08], at = 0, caps = [true, true] } = {}) {
  const n = prof.length, P = prof.map(q => q.p), d2 = P.map((p, i) => unit([P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1]])), out2 = d2.map(d => [d[1], -d[0]]);
  const vn = P.map((_, i) => { const a = (i + n - 1) % n, m = out2[a][0] * out2[i][0] + out2[a][1] * out2[i][1]; return m > 0.9 && prof[a].k === prof[i].k ? unit([out2[a][0] + out2[i][0], out2[a][1] + out2[i][1]]) : null; });
  const inset = (i) => { const a = (i + n - 1) % n, m = 1 + out2[a][0] * out2[i][0] + out2[a][1] * out2[i][1], k = 1 / Math.max(0.35, m); return [-(out2[a][0] + out2[i][0]) * k, -(out2[a][1] + out2[i][1]) * k]; };
  const ins = P.map((_, i) => inset(i));
  const drop = (z, f) => { const w = Math.min(1.1, Math.max(0, (z + r) / (2 * r))); return z - fall * f * w; };
  // columns: [share of the way across, inset of the profile]
  const col = [], w0 = x1(0) - x0(0); if (edge[0]) col.push([0, edge[0]]); col.push([edge[0] / w0, 0], [1 - edge[1] / w0, 0]); if (edge[1]) col.push([1, edge[1]]);
  const pt = (i, c) => { const s = P[i][0] + ins[i][0] * c[1], z0 = P[i][1] + ins[i][1] * c[1], a = x0(P[i][0]), b = x1(P[i][0]), x = a + (b - a) * c[0]; return { x, s, z: drop(z0, outer > 0 ? c[0] : 1 - c[0]) }; };
  const o3 = put(0, 0, 0), ex = put(1, 0, 0).map((v, k) => v - o3[k]), es = put(0, 1, 0).map((v, k) => v - o3[k]), ez = put(0, 0, 1).map((v, k) => v - o3[k]);
  const turn = (v) => [0, 1, 2].map(k => ex[k] * v[0] + es[k] * v[1] + ez[k] * v[2]);
  const push = (O, q, nn) => { O.P.push(...put(q.x, q.s, q.z)); O.N.push(...turn(nn)); O.U.push((q.s + at * 3.7) / BRUSH_TILE, (q.x + q.z * 0.7 + at * 2.3) / BRUSH_TILE); };
  for (let c = 0; c + 1 < col.length; c++) {
    const side = (c === 0 && edge[0]) ? -1 : (c === col.length - 2 && edge[1]) ? 1 : 0, lean = side * 0.7;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, O = side || prof[i].k === 'edge' ? L.edge : L.ti, a = pt(i, col[c]), b = pt(i, col[c + 1]), e = pt(j, col[c + 1]), f = pt(j, col[c]);
      const slope = side ? 0 : (b.z - a.z) / (b.x - a.x || 1);
      const nr = (v) => { const m = v || out2[i]; return unit(side ? [lean, m[0] * 0.71, m[1] * 0.71] : [-slope * m[1], m[0], m[1]]); }, na = nr(vn[i]), nb = nr(vn[j]);
      push(O, a, na); push(O, b, na); push(O, e, nb); push(O, a, na); push(O, e, nb); push(O, f, nb);
    }
  }
  for (const [k, c, s] of [[0, col[0], -1], [1, col.at(-1), 1]]) {
    if (!caps[k]) continue;
    const q = P.map((_, i) => pt(i, c)), tri = THREE.ShapeUtils.triangulateShape(q.map(v => new THREE.Vector2(v.s, v.z)), []);
    for (const t of tri) for (const i of t) { const v = q[i]; L.ti.P.push(...put(v.x, v.s, v.z)); L.ti.N.push(...turn([s, 0, 0])); L.ti.U.push((v.s + at) / BRUSH_TILE, (v.z + at * 1.9) / BRUSH_TILE); }
  }
}

/** A flat disc or a slotted screw's head on a bar's side: centre (s, z) at x, looking along sx (1 or -1). */
export function sideScrew(L, put, x, s, z, sx, { hole = 0.62, r = 0.5, deg = 20, slot = 0.16, plain = false } = {}) {
  const o3 = put(0, 0, 0), ex = put(1, 0, 0).map((v, k) => (v - o3[k]) * sx), n = 24;
  const disc = (O, R, lift, from = 0, cut = 0) => {
    for (let i = 0; i < n; i++) {
      const a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n, p = (R2, t) => [s + R2 * Math.cos(t), z + R2 * Math.sin(t)];
      const q = [p(from, a), p(R, a), p(R, b), p(from, b)];
      for (const k of [0, 1, 2, 0, 2, 3]) { O.P.push(...put(x + sx * lift, q[k][0], q[k][1])); O.N.push(...ex); O.U.push(q[k][0] / BRUSH_TILE, q[k][1] / BRUSH_TILE); }
    }
    void cut;
  };
  disc(L.dark, hole, 0.01);
  if (plain) return;
  disc(L.edge, r, 0.02);
  const c = Math.cos(deg * Math.PI / 180), k = Math.sin(deg * Math.PI / 180), h = slot / 2, R = r * 0.98;
  const q = [[-R, -h], [R, -h], [R, h], [-R, h]].map(([a, b]) => [s + a * c - b * k, z + a * k + b * c]);
  for (const i of [0, 1, 2, 0, 2, 3]) { L.dark.P.push(...put(x + sx * 0.03, ...q[i])); L.dark.N.push(...ex); L.dark.U.push(0, 0); }
}
