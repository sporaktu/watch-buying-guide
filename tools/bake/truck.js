// The part of tools/garage-bake.mjs that runs in the page: builds the truck as the garage page does, follows light through it on the graphics
// card, and hands back what the page is to read. Nothing here is fetched by the site.
//
// What is worked out: for every corner of every part, how much of an evenly lit room reaches it, counting the light that comes off the floor
// and off the other parts (three bounces). From spots spread over each triangle, not from the corners themselves (a corner often lies inside
// the part it touches), the corners' values are then solved so that the straight run between them fits the spots best.
import * as THREE from '/watch3d/vendor/three.module.js';
import { plant } from './tree.js';
import { openCard } from './rays.js';
import { detail } from '/garage/detail.js';
import { buildTruck } from '/garage/bronco-raptor/truck.js';
import { meshesOf, printOf, nameOf, readBake, standing, LEVELS, FORMAT } from '/garage/baked.js';
import { EXTRAS, makePart, isStock } from '/garage/bronco-raptor/parts.js';
import { stanceOf } from '/garage/bronco-raptor/pose.js';
import { matrix, undo } from '/garage/rigid.js';
import { Gear } from '/garage/links.js';

const FLOOR = -435, SPOT = 100, MOST = 32;                 // mm2 of a triangle to one spot, and the most spots in one
const AIR = { n: [128, 50, 34], box: [-1000, FLOOR, 0, 4300, 1540, 1300] }, GROUND = { n: [512, 352], box: [-2700, -3000, 6000, 3000] };
/** The large smooth skins, where a streak shows most. */
const WIDE = /^(paint|flare|roof|lowgloss)$/;
/** How much of the light that falls on it a part gives back. The paint's changes with its colour; this is the middle of the eight. */
const GIVES = { fascia: 0.34, graphite: 0.18, bright: 0.4, accent: 0.3, seatcloth: 0.08, headliner: 0.03, carpet: 0.03, floor: 0.04, chromed: 0.5, screen: 0.1, granite: 0.32, sandstone: 0.36, dirt: 0.24, sand: 0.28, castalu: 0.42, skid: 0.4, bronze: 0.3, exhaust: 0.35, foil: 0.5, chassis: 0.05, foxmetal: 0.2, kingblue: 0.25, kingspring: 0.12, springsilver: 0.5, chromed: 0.5, paint: 0.30, flare: 0.28, silver: 0.50, alloy: 0.42, cast: 0.5, satin: 0.35, chrome: 0.6, mirror: 0.6, forged: 0.25, steel: 0.3, iron: 0.18, rotor: 0.35, letter: 0.7, roof: 0.07, grey: 0.12, seat: 0.05, fox: 0.2, clear: 0.3, frost: 0.4, lamp: 0.4, guide: 0.4, pipe: 0.5, red: 0.12, rim: 0.12 };
/** Relief finer than the net of the part it lies on: its shade there would come out in blotches, so it keeps no light from others. */
const FINE = /flare-ribs/;
/** Lets light by: glass, and the panels' linings, which are drawn from the inside only and lie on a coarser net that here and there stands out of the panel. */
const SEEN_THROUGH = /^(signs|glasspane|net|weave|glass|tint|lens|redlens|redglass|glow|clear|lining|sheet)$/;

const CODE = `
struct Node { lo: vec3f, first: u32, hi: vec3f, count: u32 }
struct Site { at: vec3f, seed: u32, up: vec3f, own: u32 }
@group(0) @binding(0) var<storage, read> nodes: array<Node>;
@group(0) @binding(1) var<storage, read> tris: array<vec4f>;
@group(0) @binding(2) var<storage, read> glow: array<f32>;
@group(0) @binding(3) var<storage, read> sites: array<Site>;
@group(0) @binding(4) var<storage, read_write> told: array<vec4f>;
@group(0) @binding(5) var<storage, read> ground: array<f32>;
@group(0) @binding(6) var<uniform> run: array<vec4u, 2>;            // first site, how many, directions, 1: all round | floor's cells x, z, how far it lies lower
const G = vec4f(${GROUND.box.map(v => v.toFixed(1)).join(', ')});
var<private> hitT: f32; var<private> hitI: u32; var<private> hitBack: bool;
fn meet(o: vec3f, d: vec3f) {
  let inv = 1.0 / select(d, vec3f(1e-9), abs(d) < vec3f(1e-9)); var stack: array<u32, 40>; var top = 0u; var at = 0u;
  loop {
    let n = nodes[at];
    if (n.count > 0u) {
      for (var i = n.first; i < n.first + n.count; i++) {
        let a = tris[3u * i]; let e1 = tris[3u * i + 1u].xyz; let e2 = tris[3u * i + 2u].xyz; let p = cross(d, e2); let det = dot(e1, p); if (abs(det) < 1e-9) { continue; }
        let f = 1.0 / det; let s = o - a.xyz; let u = f * dot(s, p); if (u < 0.0 || u > 1.0) { continue; }
        let q = cross(s, e1); let v = f * dot(d, q); if (v < 0.0 || u + v > 1.0) { continue; }
        let t = f * dot(e2, q); if (t > 0.02 && t < hitT) { hitT = t; hitI = i; hitBack = det < 0.0; }
      }
    } else {
      let l = nodes[n.first]; let r = nodes[n.first + 1u]; let l0 = (l.lo - o) * inv; let l1 = (l.hi - o) * inv; let r0 = (r.lo - o) * inv; let r1 = (r.hi - o) * inv;
      let la = min(l0, l1); let lb = max(l0, l1); let ra = min(r0, r1); let rb = max(r0, r1);
      let ln = max(max(la.x, la.y), max(la.z, 0.0)); let lf = min(min(lb.x, lb.y), min(lb.z, hitT)); let rn = max(max(ra.x, ra.y), max(ra.z, 0.0)); let rf = min(min(rb.x, rb.y), min(rb.z, hitT));
      let goL = ln <= lf; let goR = rn <= rf;
      if (goL && goR) { let nearL = ln <= rn; stack[top] = select(n.first, n.first + 1u, nearL); top++; at = select(n.first + 1u, n.first, nearL); continue; }
      if (goL) { at = n.first; continue; } if (goR) { at = n.first + 1u; continue; }
    }
    if (top == 0u) { break; } top--; at = stack[top];
  }
}
fn floorAt(p: vec2f) -> f32 {
  let n = vec2i(i32(run[1].x), i32(run[1].y)); let q = (p - G.xy) / (G.zw - G.xy) * vec2f(n) - 0.5; if (any(q < vec2f(0.0)) || any(q > vec2f(n - 1))) { return 1.0; }
  let i = vec2i(floor(q)); let f = fract(q); let j = min(i + 1, n - 1);
  return mix(mix(ground[i.y * n.x + i.x], ground[i.y * n.x + j.x], f.x), mix(ground[j.y * n.x + i.x], ground[j.y * n.x + j.x], f.x), f.y);
}
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= run[0].y) { return; }
  let k = run[0].x + id.x; let s = sites[k]; let all = run[0].w == 1u; let up = normalize(s.up); let side = select(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 0.0, 1.0), abs(up.z) < 0.9); let T = normalize(cross(side, up)); let B = cross(up, T);
  let r1 = f32(s.seed & 0xffffu) / 65536.0; let r2 = f32(s.seed >> 16u) / 65536.0; let n = run[0].z; var sum = 0.0; var way = vec3f(0.0); var back = 0.0;
  for (var i = 0u; i < n; i++) {
    let u = fract((f32(i) + 0.5) / f32(n) + r1); let phi = 6.283185307 * fract(f32(reverseBits(i)) * 2.3283064365386963e-10 + r2); var d: vec3f;
    if (all) { let y = 1.0 - 2.0 * u; let r = sqrt(max(0.0, 1.0 - y * y)); d = vec3f(r * cos(phi), y, r * sin(phi)); } else { let r = sqrt(u); d = r * cos(phi) * T + r * sin(phi) * B + sqrt(max(0.0, 1.0 - u)) * up; }
    hitT = 1e9; hitBack = false; meet(s.at, d); var L = 1.0;
    if (hitT < 1e8) { L = glow[hitI]; if (hitBack) { back += 1.0; } } else if (d.y < -0.001) { let t = (${FLOOR.toFixed(1)} - f32(run[1].z) - s.at.y) / d.y; if (t > 0.0) { L = floorAt((s.at + d * t).xz); } }
    sum += L; way += L * d;
  }
  told[2u * k] = vec4f(way / f32(n), sum / f32(n)); told[2u * k + 1u] = vec4f(back / f32(n), 0.0, 0.0, 0.0);
}`;

let card = null, pipe = null;
export async function open() {
  card = await openCard(); const module = card.device.createShaderModule({ code: CODE }), bad = (await module.getCompilationInfo()).messages.filter(m => m.type === 'error'); if (bad.length) throw new Error('the card does not take the program: ' + bad.map(m => `${m.lineNum}: ${m.message}`).join(' | '));
  pipe = await card.device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'main' } }); return card.name;
}
const seedOf = (n) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };
const U = () => globalThis.GPUBufferUsage;
const make = (data, more = 0) => { const b = card.device.createBuffer({ size: Math.max(64, data.byteLength), usage: U().STORAGE | U().COPY_DST | more }); card.device.queue.writeBuffer(b, 0, data.buffer, data.byteOffset, data.byteLength); return b; };
/** sites: Float32Array, 8 numbers each. Returns 8 numbers each: way (3), sum, share that met the inner side of something. */
async function follow(scene, sites, rays, all = false) {
  const { device } = card, n = sites.length / 8, t0 = performance.now(), S = make(sites), glow = make(scene.glow), ground = make(scene.ground), run = device.createBuffer({ size: 32, usage: U().UNIFORM | U().COPY_DST }), told = device.createBuffer({ size: 32 * n, usage: U().STORAGE | U().COPY_SRC }), back = device.createBuffer({ size: 32 * n, usage: U().MAP_READ | U().COPY_DST });
  const group = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [scene.nodesOn, scene.trisOn, glow, S, told, ground, run].map((buffer, binding) => ({ binding, resource: { buffer } })) });
  // the desktop is drawn by the same card: no piece of work may hold it for long
  const step = Math.max(64, Math.min(64 * 60000, Math.ceil(6e7 / rays / 64) * 64));
  for (let from = 0; from < n; from += step) {
    const count = Math.min(step, n - from); device.queue.writeBuffer(run, 0, new Uint32Array([from, count, rays, all ? 1 : 0, ...GROUND.n, scene.drop, 0])); const e = device.createCommandEncoder(), p = e.beginComputePass(); p.setPipeline(pipe); p.setBindGroup(0, group); p.dispatchWorkgroups(Math.ceil(count / 64)); p.end(); device.queue.submit([e.finish()]); await device.queue.onSubmittedWorkDone(); if (card.lost.why) throw new Error('the graphics card gave up: ' + card.lost.why);
  }
  const e = device.createCommandEncoder(); e.copyBufferToBuffer(told, 0, back, 0, 32 * n); device.queue.submit([e.finish()]); await back.mapAsync(globalThis.GPUMapMode.READ); const out = new Float32Array(back.getMappedRange().slice(0)); for (const b of [S, glow, ground, run, told, back]) b.destroy();
  card.rays += rays * n; card.ms += performance.now() - t0; return out;
}

/** One state of the truck: which meshes stand there, and which of them are to be worked out. `parts` holds what is known of each mesh so far. */
async function state(parts, stands, wanted, rays, bounces, ground, { drop = 0, warm = false } = {}) {
  // the triangles that stand in the way, each with the mesh and corners it came from
  const occ = stands.filter(p => !SEEN_THROUGH.test(p.mat) && !FINE.test(p.key)); let n = 0; for (const p of occ) for (let i = 0; i < p.tri.length; i += 3) if (stops(p, i)) n += p.at.length;
  const V = new Float32Array(9 * n), from = new Uint32Array(n), who = new Uint16Array(n); let t = 0;
  for (const p of occ) for (const E of p.at) for (let i = 0; i < p.tri.length; i += 3) { if (!stops(p, i)) continue; from[t] = i; who[t] = occ.indexOf(p); for (let k = 0; k < 3; k++) { const v = 3 * p.tri[i + k], x = p.pos[v], y = p.pos[v + 1], z = p.pos[v + 2]; for (let a = 0; a < 3; a++) V[9 * t + 3 * k + a] = E[a] * x + E[4 + a] * y + E[8 + a] * z + E[12 + a]; } t++; }
  const { nodes, order } = plant(V), T = new Float32Array(12 * n); for (let i = 0; i < n; i++) { const q = 9 * order[i]; for (let a = 0; a < 3; a++) { T[12 * i + a] = V[q + a]; T[12 * i + 4 + a] = V[q + 3 + a] - V[q + a]; T[12 * i + 8 + a] = V[q + 6 + a] - V[q + a]; } }
  const scene = { nodesOn: make(nodes), trisOn: make(T), glow: new Float32Array(n), ground, drop };
  const shine = () => { for (let i = 0; i < n; i++) { const q = order[i], p = occ[who[q]], f = from[q]; scene.glow[i] = p.val ? (GIVES[p.mat] ?? 0.05) * (p.val[p.weld[p.tri[f]]] + p.val[p.weld[p.tri[f + 1]]] + p.val[p.weld[p.tri[f + 2]]]) / 3 : 0; } };
  // spots on what is to be worked out
  const sets = wanted.map(p => spots(p)), all = sets.reduce((s, q) => s + q.n, 0), sites = new Float32Array(8 * all), W = new Uint32Array(sites.buffer); { let o = 0; for (const q of sets) { sites.set(q.sites, 8 * o); const p = wanted[sets.indexOf(q)]; for (let i = 0; i < q.n; i++) W[8 * (o + i) + 3] = seedOf(p.seed + i); o += q.n; } }     // by the mesh's own number, so that the same mesh gets the same rays whatever else stands there
  const G = new Float32Array(8 * GROUND.n[0] * GROUND.n[1]), GW = new Uint32Array(G.buffer), [gx, gz] = GROUND.n, B = GROUND.box; for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) { const o = 8 * (j * gx + i); G[o] = B[0] + (i + 0.5) / gx * (B[2] - B[0]); G[o + 1] = FLOOR - drop + 0.5; G[o + 2] = B[1] + (j + 0.5) / gz * (B[3] - B[1]); GW[o + 3] = seedOf(o); G[o + 5] = 1; }
  for (let b = 0; b <= bounces; b++) {
    shine(); { const r = await follow(scene, G, 2048); for (let i = 0; i < gx * gz; i++) scene.ground[i] = r[8 * i + 3]; }
    const r = await follow(scene, sites, b === bounces ? rays : rays >> 1); let o = 0; for (let i = 0; i < wanted.length; i++) { solve(wanted[i], sets[i], r, o); o += sets[i].n; }
  }
  shine(); const done = () => { scene.nodesOn.destroy(); scene.trisOn.destroy(); }; return { scene, done, spots: all, triangles: n };
}
/** Spots spread over a mesh's triangles, by area, on each of the places where the mesh stands. */
function spots(p) {
  const L = [], who = [], bary = [], w = [], m = p.tri.length / 3, inward = p.mat === 'lining' ? -1 : 1, lift = 0.6 * inward;
  for (let t = 0; t < m; t++) {
    const [a, b, c] = [0, 1, 2].map(k => p.tri[3 * t + k]), P = (v, k) => p.pos[3 * v + k], N = (v, k) => p.nor[3 * v + k], e = [0, 1, 2].map(k => P(b, k) - P(a, k)), f = [0, 1, 2].map(k => P(c, k) - P(a, k)), x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], A = Math.hypot(...x) / 2; if (!(A > 1e-6)) continue; const face = x.map(v => v / 2 / A), long = Math.max(Math.hypot(...e), Math.hypot(...f), Math.hypot(...e.map((v, k) => v - f[k]))), n = Math.max(long * long > 14 * A ? 8 : WIDE.test(p.mat) ? 3 : 1, Math.min(MOST, Math.ceil(A / SPOT)));       // a long thin triangle needs several, or it stands out as a streak
    for (const E of p.at) for (let i = 0; i < n; i++) {
      let u = (i + 0.5) / n, v = ((i * 0.6180339887498949) + 0.5 + t * 0.7548776662) % 1; u = Math.sqrt(u); const q = [1 - u, u * (1 - v), u * v], at = [0, 0, 0], up = [0, 0, 0];
      for (let k = 0; k < 3; k++) { at[k] = q[0] * P(a, k) + q[1] * P(b, k) + q[2] * P(c, k); up[k] = q[0] * N(a, k) + q[1] * N(b, k) + q[2] * N(c, k); } const s = Math.sign(up[0] * face[0] + up[1] * face[1] + up[2] * face[2]) || 1; for (let k = 0; k < 3; k++) at[k] += face[k] * s * lift;
      for (let k = 0; k < 3; k++) L.push(E[k] * at[0] + E[4 + k] * at[1] + E[8 + k] * at[2] + E[12 + k]); L.push(0); for (let k = 0; k < 3; k++) L.push(inward * (E[k] * up[0] + E[4 + k] * up[1] + E[8 + k] * up[2])); L.push(0); who.push(t); bary.push(...q); w.push(A / n);
    }
  }
  return { n: who.length, sites: new Float32Array(L), who, bary, w };
}
/** The corners' values that fit the spots best (least squares, by conjugate gradients), with a light pull that evens out what no spot tells of. */
function solve(p, q, r, o) {
  const m = p.tri.length / 3, n = p.welds, A = new Float64Array(6 * m), R = new Float64Array(n), x = new Float64Array(n), D = new Float64Array(n); let sum = 0, all = 0;
  for (let i = 0; i < q.n; i++) { const buried = r[8 * (o + i) + 4], w = q.w[i] * (buried > 0.82 ? 0.02 : 1), t = q.who[i], [a, b, c] = [q.bary[3 * i], q.bary[3 * i + 1], q.bary[3 * i + 2]], e = Math.min(1, r[8 * (o + i) + 3]), k = 6 * t; A[k] += w * a * a; A[k + 1] += w * b * b; A[k + 2] += w * c * c; A[k + 3] += w * a * b; A[k + 4] += w * b * c; A[k + 5] += w * a * c; R[p.weld[p.tri[3 * t]]] += w * a * e; R[p.weld[p.tri[3 * t + 1]]] += w * b * e; R[p.weld[p.tri[3 * t + 2]]] += w * c * e; sum += w * e; all += w; }
  const mean = all ? sum / all : 1; for (let t = 0; t < m; t++) { const k = 6 * t, g = (WIDE.test(p.mat) ? 0.16 : 0.06) * (A[k] + A[k + 1] + A[k + 2]) + 1e-7; A[k] += g; A[k + 1] += g; A[k + 2] += g; A[k + 3] -= g / 2; A[k + 4] -= g / 2; A[k + 5] -= g / 2; for (let j = 0; j < 3; j++) D[p.weld[p.tri[3 * t + j]]] += A[k + j]; }
  const mul = (v, y) => { y.fill(0); for (let t = 0; t < m; t++) { const a = p.weld[p.tri[3 * t]], b = p.weld[p.tri[3 * t + 1]], c = p.weld[p.tri[3 * t + 2]], k = 6 * t, va = v[a], vb = v[b], vc = v[c]; y[a] += A[k] * va + A[k + 3] * vb + A[k + 5] * vc; y[b] += A[k + 3] * va + A[k + 1] * vb + A[k + 4] * vc; y[c] += A[k + 5] * va + A[k + 4] * vb + A[k + 2] * vc; } };
  x.set(p.val || new Float64Array(n).fill(mean)); const y = new Float64Array(n), d = new Float64Array(n), s = new Float64Array(n), z = new Float64Array(n); mul(x, y); let rz = 0; for (let i = 0; i < n; i++) { s[i] = R[i] - y[i]; z[i] = s[i] / (D[i] || 1); d[i] = z[i]; rz += s[i] * z[i]; } const stop = rz * 1e-9;
  for (let it = 0; it < 80 && rz > stop && rz > 0; it++) { mul(d, y); let dy = 0; for (let i = 0; i < n; i++) dy += d[i] * y[i]; if (!(dy > 0)) break; const a = rz / dy; let rz2 = 0; for (let i = 0; i < n; i++) { x[i] += a * d[i]; s[i] -= a * y[i]; z[i] = s[i] / (D[i] || 1); rz2 += s[i] * z[i]; } const b = rz2 / rz; rz = rz2; for (let i = 0; i < n; i++) d[i] = z[i] + b * d[i]; }
  if (!Number.isFinite(rz) || x.some(v => !Number.isFinite(v))) throw new Error(`no light can be worked out for ${p.key}: ${q.w.filter(v => !Number.isFinite(v)).length} of ${q.n} spots have no size, ${Array.from({ length: q.n }, (_, i) => r[8 * (o + i) + 3]).filter(v => !Number.isFinite(v)).length} no light`);
  for (let i = 0; i < n; i++) x[i] = Math.max(0, Math.min(1, x[i])); p.val = x;
}
/** Corners at one place that look the same way count as one, so that no seam shows between two pieces of a part. */
function weld(p) { const M = new Map(), n = p.pos.length / 3, w = new Uint32Array(n); let c = 0; for (let i = 0; i < n; i++) { const k = 3 * i, key = `${Math.round(p.pos[k] * 20)},${Math.round(p.pos[k + 1] * 20)},${Math.round(p.pos[k + 2] * 20)},${Math.round(p.nor[k] * 12)},${Math.round(p.nor[k + 1] * 12)},${Math.round(p.nor[k + 2] * 12)}`; let q = M.get(key); if (q === undefined) M.set(key, q = c++); w[i] = q; } p.weld = w; p.welds = c; }

/** The truck's meshes as the bake wants them; `val` is not known yet. */
/** Earth thins out at its border until nothing of it is drawn (earth.js): there it throws no shade on the floor. */
const stops = (p, i) => !p.rim || Math.max(p.rim[2 * p.tri[i]], p.rim[2 * p.tri[i + 1]], p.rim[2 * p.tri[i + 2]]) > 0.17;
function partsOf(root) {
  return meshesOf(root).map(({ key, o }) => { const g = o.geometry, x = g.index, pos = g.attributes.position.array, at = []; if (o.isInstancedMesh) { const m = new THREE.Matrix4(), n = o.instanceMatrix.count; for (let i = 0; i < n; i++) { o.getMatrixAt(i, m); at.push(m.premultiply(o.matrixWorld).toArray()); } } else at.push(o.matrixWorld.toArray()); let seed = 7; for (const c of key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0; const linked = o.isSkinnedMesh ? Gear.still(o) : null, p = { key, print: printOf(g), mat: o.material.name, pos: linked ? linked.pos : pos, nor: linked ? linked.nor : g.attributes.normal.array, tri: x ? x.array : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i), at, seed, val: null, rim: /^(dirt|sand)$/.test(o.material.name) ? g.attributes.uv.array : null }; weld(p); return p; });
}
const stand = (L) => { const notes = [], M = new Proxy({}, { get: (c, n) => (typeof n === 'string' ? c[n] ||= Object.assign(new THREE.MeshStandardMaterial(), { name: n }) : undefined) }), how = { fine: L.fine, near: L.reach > 0, most: 256, note: (s) => notes.push(s) }; detail.k = L.detail; const truck = buildTruck(M, how), say = () => { if (notes.some(s => /failed/.test(s))) throw new Error(notes.join(' | ')); }; say(); truck.updateMatrixWorld(true); return { truck, M, how, say }; };
/** A shape with a plain cut for tires some way off: the full cut stands first, the plain one is worked out after it, in its place. */
const ROOM = /^(cabin|door-cards|top-lining)(-low)?$/, isFar = (p) => / far#/.test(p.key), hasFar = (all) => { const L = new Set(all.filter(isFar).map(p => p.key.replace(' far#', '#'))); const rooms = new Set(all.filter(isFar).map(p => p.key.split('/')[0]).filter(n => ROOM.test(n))); return (p) => L.has(p.key) || (!isFar(p) && rooms.has(p.key.split('/')[0])); };      // the cabin's plain cut lies other materials together, so all of the full one makes way for it
/** The air round the truck: how much light passes each place, and from which way, for what is mirrored. */
async function airOf(scene, body = null) {
  // the air is known in the truck's own frame, which leans and rises with it
  const E = body ? matrix(body) : null, Q = body ? matrix(undo(body)) : null, by = (m, x, y, z, w) => [0, 1, 2].map(r => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r] * w);
  const [nx, ny, nz] = AIR.n, [x0, y0, z0, x1, y1, z1] = AIR.box, A = new Float32Array(8 * nx * ny * nz * 2), AW = new Uint32Array(A.buffer); { let o = 0; for (const s of [1, -1]) for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o += 8) { A[o] = x0 + (i + 0.5) / nx * (x1 - x0); A[o + 1] = y0 + (j + 0.5) / ny * (y1 - y0); A[o + 2] = s * (z0 + (k + 0.5) / nz * (z1 - z0)); AW[o + 3] = seedOf(o); A[o + 5] = 1; if (E) A.set(by(E, A[o], A[o + 1], A[o + 2], 1), o); } }
  const air = await follow(scene, A, 2048, true); if (Q) for (let o = 0; o < air.length; o += 8) air.set(by(Q, air[o], air[o + 1], air[o + 2], 0), o);
  const half = nx * ny * nz, vol = new Float32Array(4 * half), good = new Float32Array(half);
  for (let q = 0; q < half; q++) for (const [s, o] of [[1, 8 * q], [-1, 8 * (q + half)]]) { const w = air[o + 4] > 0.55 ? 0 : 1; good[q] += w; vol[4 * q] += w * air[o]; vol[4 * q + 1] += w * air[o + 1]; vol[4 * q + 2] += w * s * air[o + 2]; vol[4 * q + 3] += w * air[o + 3]; }
  for (let q = 0; q < half; q++) if (good[q]) for (let k = 0; k < 4; k++) vol[4 * q + k] /= good[q]; // a place inside a solid tells nothing: it takes after its neighbours
  for (let round = 0; round < 6; round++) { const g2 = good.slice(), v2 = vol.slice(); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = (k * ny + j) * nx + i; if (good[q]) continue; let n = 0; const s = [0, 0, 0, 0]; for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const I = i + a, J = j + b, K = k + c; if (I < 0 || J < 0 || K < 0 || I >= nx || J >= ny || K >= nz) continue; const w = (K * ny + J) * nx + I; if (!good[w]) continue; n++; for (let e = 0; e < 4; e++) s[e] += vol[4 * w + e]; } if (n) { for (let e = 0; e < 4; e++) v2[4 * q + e] = s[e] / n; g2[q] = 1; } } good.set(g2); vol.set(v2); }
  const out = new Uint8Array(4 * half); for (let q = 0; q < half; q++) { for (let k = 0; k < 3; k++) out[4 * q + k] = byte((3 * vol[4 * q + k] + 2) / 4); out[4 * q + 3] = byte(vol[4 * q + 3]); } return out;
}
const byte = (v) => Math.max(0, Math.min(255, Math.round(255 * v))), told = (p) => Uint8Array.from(p.weld, (w) => byte(Math.sqrt(p.val[w])));
/** Written: a header, the air, the floor, then one number a corner, mesh after mesh. */
function written(head, chunks) {
  const h = new TextEncoder().encode(JSON.stringify({ format: FORMAT, ...head, air: AIR, ground: GROUND, floor: FLOOR })), size = 4 + h.length + chunks.reduce((s, v) => s + v.length, 0), out = new Uint8Array(size); new DataView(out.buffer).setUint32(0, h.length, true); let o = 4; for (const b of [h, ...chunks]) { out.set(b, o); o += b.length; }
  let text = ''; for (let i = 0; i < out.length; i += 32768) text += String.fromCharCode(...out.subarray(i, i + 32768)); return btoa(text);
}
const report = (one, two, t0, built) => ({ triangles: one.triangles, spots: one.spots + (two?.spots || 0), rays: card.rays, cardMs: Math.round(card.ms), builtMs: Math.round(built), allMs: Math.round(performance.now() - t0) });

export async function bake(level, { rays = 1024 } = {}) {
  const t0 = performance.now(); card.rays = card.ms = 0; const { truck } = stand(LEVELS[level]), built = performance.now() - t0, parts = partsOf(truck), swapped = hasFar(parts), first = (p) => !isFar(p) || !parts.some(swapped), ground = new Float32Array(GROUND.n[0] * GROUND.n[1]).fill(1);
  const one = await state(parts, parts.filter(first), parts.filter(first), rays, 3, ground), air = await airOf(one.scene); one.done();
  const later = parts.filter(p => !first(p)), two = later.length ? await state(parts, parts.filter(p => !swapped(p)), later, rays, 1, ground.slice()) : null; two?.done();
  const values = parts.map(told), mid = (name) => { const p = parts.find(q => q.key.startsWith(name)); return p ? +(p.val.reduce((s, v) => s + v, 0) / p.val.length).toFixed(3) : null; }, cell = (x, z) => ground[Math.floor((z - GROUND.box[1]) / (GROUND.box[3] - GROUND.box[1]) * GROUND.n[1]) * GROUND.n[0] + Math.floor((x - GROUND.box[0]) / (GROUND.box[2] - GROUND.box[0]) * GROUND.n[0])];
  return { bytes: written({ level, meshes: parts.map(p => [p.key, ...p.print]) }, [air, Uint8Array.from(ground, byte), ...values]), corners: values.reduce((s, v) => s + v.length, 0), meshes: parts.length, ...report(one, two, t0, built), told: { 'floor under the middle, at a tire, beside': [cell(1500, 0), cell(0, 940), cell(1500, 1500)].map(v => +v.toFixed(3)), hood: mid('body/hood#'), liner: mid('under/under liner'), tread: mid('tire ko2/tire tread'), seat: mid('cabin/cabin seat') } };
}
/** One part put on in place of the truck's own: its corners, and what it changes on everything else. `base` is the truck's own file, unpacked, in base 64.
 *  A suspension or a ground also changes how the truck stands; on a ground every tire has a shape of its own, worked out for both sizes of tire. */
export async function bakePart(level, name, base, { rays = 1024 } = {}) {
  const t0 = performance.now(); card.rays = card.ms = 0; const B = readBake(Uint8Array.from(atob(base), c => c.charCodeAt(0))), L = LEVELS[level], extra = EXTRAS.find(e => e.name === name), { truck, M, how, say } = stand(L); how.gear = truck.userData.gear; const group = await makePart(M, extra, how); say();
  const land = group.userData.scene || null, root = new THREE.Group(); root.add(truck); (land ? root : truck).add(group); const worn = extra.slot.id === 'add' ? {} : { [extra.slot.id]: extra.item.id }, pose = stanceOf(worn, land); truck.userData.strike(pose); root.updateMatrixWorld(true); const built = performance.now() - t0;
  const known = (all, gone, mine) => { const list = meshesOf(root); all.forEach((p, i) => { p.gone = gone.has(list[i].o); p.mine = mine.has(list[i].o); }); const parts = all.filter(p => !p.gone);
    // what is known already is where the light starts from, so fewer bounces are needed to come to rest
    for (const p of parts) { const v = B.lit.get(p.key); if (p.mine) { p.val = new Float64Array(p.welds).fill(0.4); continue; } if (!v || v.length !== p.weld.length) throw new Error(`the truck's light does not know ${p.key}: work that out first`); p.val = new Float64Array(p.welds); p.weld.forEach((w, i) => { p.val[w] = (v[i] / 255) ** 2; }); } return parts; };
  const gone = new Set(), mine = new Set(), shod = (o) => { if (!land) return; o.traverse(q => { if (/ shod$/.test(q.name)) { for (const c of q.parent.children) if (c !== q) gone.add(c); q.traverse(c => mine.add(c)); } }); };
  truck.traverse((o) => { if (isStock(extra.slot, o)) o.traverse(q => gone.add(q)); }); group.traverse(q => mine.add(q)); shod(truck); const parts = known(partsOf(root), gone, mine), swapped = hasFar(parts), some = parts.some(swapped), first = (p) => !isFar(p) || !some;
  const ground = Float32Array.from(B.floor, v => v / 255), opt = { drop: land ? 0 : extra.item.drop || 0 }, one = await state(parts, parts.filter(first), parts.filter(first), rays, land ? 2 : 1, ground, opt), air = await airOf(one.scene, pose.body); one.done();
  const later = parts.filter(p => !first(p)), two = later.length ? await state(parts, parts.filter(p => !swapped(p)), later, rays, 1, ground.slice(), opt) : null; two?.done(); const own = parts.filter(p => p.mine);
  // the other size of tire on the same ground
  if (land) {
    const big = EXTRAS.find(e => e.name === 'tire-grappler'), G2 = await makePart(M, big, how); say(); truck.add(G2); truck.userData.strike(stanceOf({ ...worn, tire: 'grappler' }, land)); root.updateMatrixWorld(true); const gone2 = new Set(), mine2 = new Set(), was = new Map(parts.map(p => [p.key, Float64Array.from(p.weld, w => p.val[w])]));
    truck.traverse((o) => { if (isStock(big.slot, o)) o.traverse(q => gone2.add(q)); }); group.traverse(q => mine2.add(q)); G2.traverse((q) => { if (/ shod$/.test(q.name)) { for (const c of q.parent.children) if (c !== q) gone2.add(c); q.traverse(c => mine2.add(c)); } });
    // what the first size left is taken over corner by corner: in another stance other corners fall together
    const P2 = known(partsOf(root), gone2, mine2); for (const p of P2) if (was.has(p.key)) { const v = was.get(p.key); p.val = new Float64Array(p.welds); p.weld.forEach((w, i) => { p.val[w] = v[i]; }); } const fresh = P2.filter(p => / shod\//.test(p.key)), far = hasFar(P2), ones = fresh.filter(p => !isFar(p)), rest = fresh.filter(isFar), has = ones.length > 0, a = await state(P2, P2.filter(p => !isFar(p) || !P2.some(far)), has ? ones : fresh, rays, 1, ground.slice(), opt); a.done();
    if (has && rest.length) { const b = await state(P2, P2.filter(p => !far(p)), rest, rays, 1, ground.slice(), opt); b.done(); } own.push(...fresh);
  }
  // the difference, one byte round 256; what is less than the grain of the rays is none. A ground's light changes nearly every corner: it is kept in steps
  // of a few parts in 255, which the eye does not tell and which halve the file. Where the sky comes in the light grows by more than a byte holds: steps of two
  const wide = /^(doors|top)-/.test(name) ? 2 : 1, less = (now, was, least = 3, step = 1) => Uint8Array.from(now, (v, i) => { const d = Math.round((v - was[i]) / wide / step) * step; return Math.abs(v - was[i]) < least ? 0 : (Math.max(-127, Math.min(127, d)) + 256) % 256; }), even = (v) => (land ? v.map(q => Math.min(255, Math.round(q / 3) * 3)) : v), coarse = land ? 4 : 1, moved = [], chunks = [];
  for (const p of parts) if (!p.mine) { const d = less(told(p), B.lit.get(p.key), 3, coarse); let n = 0; for (const v of d) if (v) n++; if (n > d.length * 0.004) { moved.push([p.key, d.length]); chunks.push(d); } }
  return { bytes: written({ level, part: name, base: nameOf(B.head.meshes), ...(wide > 1 ? { step: wide } : {}), stance: standing(pose), meshes: own.map(p => [p.key, ...p.print]), moved }, [less(air, B.air, 3, coarse), less(Uint8Array.from(ground, byte), B.floor), ...own.map(p => even(told(p))), ...chunks]), corners: own.reduce((s, p) => s + p.weld.length, 0), meshes: own.length, ...report(one, two, t0, built), told: { 'changed on the truck': moved.length, travel: pose.stance.travel.map(Math.round).join(' ') } };
}
