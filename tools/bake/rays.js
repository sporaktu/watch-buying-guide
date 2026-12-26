// Casts the rays of tools/bake.mjs on the graphics card (WebGPU compute), or, for --cpu, the same rays in plain script. Runs in the page.
//
// A site is a spot on a face and the directions it looks in: { at, face (the face's own normal), up (the normal it is lit by) }. For each it
// returns how much of the light is kept from it (0 to 1, by the cosine rule about `up`), how many of its directions lead out of the face, and
// how many met the inner side of something, which tells a spot buried in another part from one in its shade.

/** Something met nearer than NEAR mm shades in full, past FAR not at all: a room, not a fog, and a band 40 mm off does not matter. */
export const NEAR = 4, FAR = 14;
export const SITE = 16;      // numbers a site takes: at, seed | face, first direction | up, how many | tree of its own, the part not to meet, step between directions, place in `moves`

const COMMON = `
struct Node { lo: vec3f, first: u32, hi: vec3f, count: u32 }
struct Site { at: vec3f, seed: u32, face: vec3f, start: u32, up: vec3f, count: u32, own: u32, skip: u32, step: u32, back: u32 }
@group(0) @binding(0) var<storage, read> nodes: array<Node>;
@group(0) @binding(1) var<storage, read> tris: array<vec4f>;      // three a triangle: corner and flags (1: seen from both sides); side and part; side
@group(0) @binding(2) var<storage, read> sites: array<Site>;
@group(0) @binding(3) var<storage, read_write> told: array<vec4f>;
@group(0) @binding(4) var<storage, read> moves: array<mat4x4f>;
@group(0) @binding(5) var<uniform> run: vec4u;                      // first site, how many, all the directions
const NEAR = ${NEAR.toFixed(1)}; const FAR = ${FAR.toFixed(1)};
var<private> hitT: f32; var<private> hitBack: bool;
fn meet(root: u32, o: vec3f, d: vec3f, skip: u32) {
  let inv = 1.0 / select(d, vec3f(1e-9), abs(d) < vec3f(1e-9));
  var stack: array<u32, 40>; var top = 0u; var at = root;
  loop {
    let n = nodes[at];
    if (n.count > 0u) {
      for (var i = n.first; i < n.first + n.count; i++) {
        let a = tris[3u * i]; let b = tris[3u * i + 1u]; let e2 = tris[3u * i + 2u].xyz; let e1 = b.xyz;
        let p = cross(d, e2); let det = dot(e1, p);
        if (abs(det) < 1e-12) { continue; }
        let f = 1.0 / det; let s = o - a.xyz; let u = f * dot(s, p);
        if (u < 0.0 || u > 1.0) { continue; }
        let q = cross(s, e1); let v = f * dot(d, q);
        if (v < 0.0 || u + v > 1.0) { continue; }
        let t = f * dot(e2, q);
        if (t > 0.0 && t < hitT && bitcast<u32>(b.w) != skip) { hitT = t; hitBack = det < 0.0 && a.w < 0.5; }
      }
    } else {
      let l = nodes[n.first]; let r = nodes[n.first + 1u];
      let l0 = (l.lo - o) * inv; let l1 = (l.hi - o) * inv; let r0 = (r.lo - o) * inv; let r1 = (r.hi - o) * inv;
      let la = min(l0, l1); let lb = max(l0, l1); let ra = min(r0, r1); let rb = max(r0, r1);
      let ln = max(max(la.x, la.y), max(la.z, 0.0)); let lf = min(min(lb.x, lb.y), min(lb.z, hitT));
      let rn = max(max(ra.x, ra.y), max(ra.z, 0.0)); let rf = min(min(rb.x, rb.y), min(rb.z, hitT));
      let goL = ln <= lf; let goR = rn <= rf;
      if (goL && goR) { let nearL = ln <= rn; stack[top] = select(n.first, n.first + 1u, nearL); top++; at = select(n.first + 1u, n.first, nearL); continue; }
      if (goL) { at = n.first; continue; }
      if (goR) { at = n.first + 1u; continue; }
    }
    if (top == 0u) { break; }
    top--; at = stack[top];
  }
}
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= run.y) { return; }
  let s = sites[run.x + id.x];
  let up = normalize(s.up); let side = select(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 0.0, 1.0), abs(up.z) < 0.9);
  let T = normalize(cross(side, up)); let B = cross(up, T);
  let r1 = f32(s.seed & 0xffffu) / 65536.0; let r2 = f32(s.seed >> 16u) / 65536.0;
  var kept = 0.0; var all = 0.0; var inner = 0.0;
  for (var k = 0u; k < s.count; k++) {
    let i = s.start + k * s.step;
    let u = fract((f32(i) + 0.5) / f32(run.z) + r1); let v = fract(f32(reverseBits(i)) * 2.3283064365386963e-10 + r2);
    let r = sqrt(u); let phi = 6.283185307 * v;
    let d = r * cos(phi) * T + r * sin(phi) * B + sqrt(max(0.0, 1.0 - u)) * up;
    if (dot(d, s.face) <= 0.01) { continue; }
    all += 1.0; hitT = FAR; hitBack = false;
    meet(0u, s.at, d, s.skip);
    if (s.own > 0u) { let m = moves[s.back]; meet(s.own, (m * vec4f(s.at, 1.0)).xyz, (m * vec4f(d, 0.0)).xyz, 0xffffffffu); }
    if (hitT < FAR) { kept += 1.0 - smoothstep(NEAR, FAR, hitT); if (hitBack) { inner += 1.0; } }
  }
  told[run.x + id.x] = vec4f(kept, all, inner, 0.0);
}`;

/** The card. Throws in plain words when it is not a real one. */
export async function openCard({ software = false } = {}) {
  if (!navigator.gpu) throw new Error('this browser has no WebGPU');
  let adapter = null;
  for (let i = 0; i < 8 && !adapter; i++) { adapter = await navigator.gpu.requestAdapter({}); if (!adapter) await new Promise((r) => setTimeout(r, 250)); }
  if (!adapter) throw new Error('the browser finds no graphics card for WebGPU');
  const a = adapter.info, name = [a.vendor, a.architecture, a.device, a.description].filter(Boolean).join(' '), soft = adapter.isFallbackAdapter || a.isFallbackAdapter || /swiftshader|llvmpipe|software/i.test(name);
  if (soft && !software) throw new Error(`WebGPU would run in software (${name}), not on the graphics card`);
  const L = adapter.limits, device = await adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: Math.min(L.maxStorageBufferBindingSize, 2147483644), maxBufferSize: Math.min(L.maxBufferSize, 2147483648) } });
  const lost = { why: '' }; device.lost.then((l) => { lost.why = l.message || l.reason; });
  const pipe = await device.createComputePipelineAsync({ layout: 'auto', compute: { module: device.createShaderModule({ code: COMMON }), entryPoint: 'main' } });
  return { name, device, lost, pipe, peak: 0, held: 0, rays: 0, ms: 0 };
}

const EACH = 64 * 60000;      // the most sites one dispatch can take
/** trees: { nodes, tris (12 numbers each) } joined; sites: ArrayBuffer of SITE numbers each. Returns Float32Array, 4 numbers a site. */
export async function cast(card, scene, sites, moves, total) {
  const { device, pipe } = card, U = globalThis.GPUBufferUsage, n = sites.byteLength / (4 * SITE); if (!n) return new Float32Array(0);
  const make = (data, usage) => { const b = device.createBuffer({ size: Math.max(64, data.byteLength), usage: usage | U.COPY_DST }); device.queue.writeBuffer(b, 0, data.buffer || data, data.byteOffset || 0, data.byteLength); return b; };
  const t0 = performance.now();
  if (!scene.nodesOn) { scene.nodesOn = make(scene.nodes, U.STORAGE); scene.trisOn = make(scene.tris, U.STORAGE); }
  const S = make(sites, U.STORAGE), M = make(moves, U.STORAGE), run = device.createBuffer({ size: 16, usage: U.UNIFORM | U.COPY_DST });
  const told = device.createBuffer({ size: 16 * n, usage: U.STORAGE | U.COPY_SRC }), back = device.createBuffer({ size: 16 * n, usage: U.MAP_READ | U.COPY_DST });
  card.peak = Math.max(card.peak, scene.nodesOn.size + scene.trisOn.size + S.size + M.size + told.size + back.size);
  const group = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [scene.nodesOn, scene.trisOn, S, told, M, run].map((buffer, binding) => ({ binding, resource: { buffer } })) });
  const counts = new Uint32Array(sites.buffer || sites); let rays = 0; for (let i = 0; i < n; i++) rays += counts[SITE * i + 11];
  // The desktop is drawn by the same card: no piece of work may hold it for long, so about a hundred million rays at a time.
  const step = Math.max(64, Math.min(EACH, Math.ceil(1e8 / (rays / n))));
  for (let from = 0; from < n; from += step) {
    const count = Math.min(step, n - from); device.queue.writeBuffer(run, 0, new Uint32Array([from, count, total, 0]));
    const e = device.createCommandEncoder(), p = e.beginComputePass(); p.setPipeline(pipe); p.setBindGroup(0, group); p.dispatchWorkgroups(Math.ceil(count / 64)); p.end();
    device.queue.submit([e.finish()]); 
    let late; const over = await Promise.race([device.queue.onSubmittedWorkDone(), new Promise((r) => { late = setTimeout(() => r('late'), 30000); })]); clearTimeout(late);
    if (over === 'late') throw new Error('the graphics card gave up: no answer in 30 s');
    if (card.lost.why) throw new Error(`the graphics card gave up: ${card.lost.why}`);
  }
  const e = device.createCommandEncoder(); e.copyBufferToBuffer(told, 0, back, 0, 16 * n); device.queue.submit([e.finish()]);
  await back.mapAsync(globalThis.GPUMapMode.READ); const out = new Float32Array(back.getMappedRange().slice(0)); back.unmap();
  for (const b of [S, M, run, told, back]) b.destroy();
  card.rays += rays; card.ms += performance.now() - t0;
  return out;
}
export function drop(scene) { for (const k of ['nodesOn', 'trisOn']) if (scene[k]) { scene[k].destroy(); scene[k] = null; } }

/** The same in plain script, a spot at a time: slow, for a PC without a card, and to check the card's answer against. */
export function castHere(scene, sites, moves, total) {
  const F = new Float32Array(sites), W = new Uint32Array(sites), n = F.length / SITE, out = new Float32Array(4 * n), N = scene.nodes, NW = new Uint32Array(N.buffer, N.byteOffset, N.length), Q = scene.tris, QW = new Uint32Array(Q.buffer, Q.byteOffset, Q.length);
  const stack = new Uint32Array(64), f = Math.fround, hit = { t: 0, back: false };
  const meet = (root, ox, oy, oz, dx, dy, dz, skip) => {
    const ix = 1 / (Math.abs(dx) < 1e-9 ? 1e-9 : dx), iy = 1 / (Math.abs(dy) < 1e-9 ? 1e-9 : dy), iz = 1 / (Math.abs(dz) < 1e-9 ? 1e-9 : dz); let top = 0; stack[top++] = root;
    while (top) {
      const o = 8 * stack[--top], a = (N[o] - ox) * ix, b = (N[o + 4] - ox) * ix, c = (N[o + 1] - oy) * iy, d = (N[o + 5] - oy) * iy, e = (N[o + 2] - oz) * iz, g = (N[o + 6] - oz) * iz;
      if (Math.max(Math.min(a, b), Math.min(c, d), Math.min(e, g), 0) > Math.min(Math.max(a, b), Math.max(c, d), Math.max(e, g), hit.t)) continue;
      const first = NW[o + 3], count = NW[o + 7];
      if (!count) { stack[top++] = first; stack[top++] = first + 1; continue; }
      for (let i = 12 * first; i < 12 * (first + count); i += 12) {
        const ax = Q[i + 4], ay = Q[i + 5], az = Q[i + 6], bx = Q[i + 8], by = Q[i + 9], bz = Q[i + 10], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz;
        if (Math.abs(det) < 1e-12) continue;
        const k = 1 / det, sx = ox - Q[i], sy = oy - Q[i + 1], sz = oz - Q[i + 2], u = k * (sx * px + sy * py + sz * pz); if (u < 0 || u > 1) continue;
        const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = k * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue;
        const t = k * (bx * qx + by * qy + bz * qz); if (t > 0 && t < hit.t && QW[i + 7] !== skip) { hit.t = t; hit.back = det < 0 && Q[i + 3] < 0.5; }
      }
    }
  };
  for (let s = 0; s < n; s++) {
    const o = SITE * s, seed = W[o + 3], r1 = (seed & 65535) / 65536, r2 = (seed >>> 16) / 65536; let ux = F[o + 8], uy = F[o + 9], uz = F[o + 10]; const l = Math.hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l;
    let tx, ty, tz; if (Math.abs(uz) < 0.9) { tx = -uy; ty = ux; tz = 0; } else { tx = 0; ty = -uz; tz = uy; } const q = Math.hypot(tx, ty, tz); tx /= q; ty /= q; tz /= q;
    const bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx; let kept = 0, all = 0, inner = 0;
    for (let k = 0; k < W[o + 11]; k++) {
      let i = W[o + 7] + k * W[o + 14], rev = 0; const u = ((i + 0.5) / total + r1) % 1; for (let b = 0, j = i; b < 32; b++, j >>>= 1) rev = rev * 2 + (j & 1);
      const v = (rev / 4294967296 + r2) % 1, r = Math.sqrt(u), c = r * Math.cos(2 * Math.PI * v), e = r * Math.sin(2 * Math.PI * v), z = Math.sqrt(1 - u);
      const dx = f(c * tx + e * bx + z * ux), dy = f(c * ty + e * by + z * uy), dz = f(c * tz + e * bz + z * uz);
      if (dx * F[o + 4] + dy * F[o + 5] + dz * F[o + 6] <= 0.01) continue;
      all++; hit.t = FAR; hit.back = false; const x = F[o], y = F[o + 1], w = F[o + 2]; meet(0, x, y, w, dx, dy, dz, W[o + 13]);
      if (W[o + 12]) { const m = 16 * W[o + 15], M = moves; meet(W[o + 12], M[m] * x + M[m + 4] * y + M[m + 8] * w + M[m + 12], M[m + 1] * x + M[m + 5] * y + M[m + 9] * w + M[m + 13], M[m + 2] * x + M[m + 6] * y + M[m + 10] * w + M[m + 14],
        M[m] * dx + M[m + 4] * dy + M[m + 8] * dz, M[m + 1] * dx + M[m + 5] * dy + M[m + 9] * dz, M[m + 2] * dx + M[m + 6] * dy + M[m + 10] * dz, 0xffffffff); }
      if (hit.t < FAR) { const p = Math.max(0, Math.min(1, (hit.t - NEAR) / (FAR - NEAR))); kept += 1 - p * p * (3 - 2 * p); if (hit.back) inner++; }
    }
    out[4 * s] = kept; out[4 * s + 1] = all; out[4 * s + 2] = inner;
  }
  return out;
}
