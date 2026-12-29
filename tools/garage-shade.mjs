// node tools/garage-shade.mjs [directions]: works out the truck's own shade and writes site/garage/bronco-raptor/shade.bin.
// From each of some 300 directions the truck is drawn flat (depth only); a place is lit from that way if nothing stands in front of it. A way
// that points down sees the floor, as bright as the light that reaches it there. Run again when a large part changes shape.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), THREE = await import(root + 'site/watch3d/vendor/three.module.js'), { buildTruck } = await import(root + 'site/garage/bronco-raptor/truck.js');
const N = +(process.argv[2] || 300), t0 = performance.now(), named = new Proxy({}, { get: (c, n) => c[n] || (c[n] = Object.assign(new THREE.MeshBasicMaterial(), { name: String(n) })) });
const G = buildTruck(named, { shade: true }); G.updateMatrixWorld(true);
const T = []; { const v = new THREE.Vector3(); G.traverse(o => { if (!o.isMesh || /glass|tint|lens|glow/.test(o.material.name)) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, many = o.isInstancedMesh ? o.count : 1, m = new THREE.Matrix4(), q = new THREE.Matrix4(); for (let k = 0; k < many; k++) { m.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, q); m.multiply(q); } for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); T.push(v.x, v.y, v.z); } } }); }
const V = new Float32Array(T), tris = V.length / 9, X0 = -1000, X1 = 4300, Y0 = -435, Y1 = 1540, HZ = 1300, nx = 128, ny = 50, nz = 34, fx = 256, fz = 160, FAR = 1700, FX0 = X0 - FAR, FX1 = X1 + FAR, FZ = HZ + FAR;
const RES = 12, C = [1650, 500, 0], R = 3900, S = Math.ceil(2 * R / RES);
function depthFrom(d) {           // looking along -d: the highest place along d in each cell
  const a = Math.abs(d[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0], u = norm(cross(a, d)), w = cross(d, u), D = new Float32Array(S * S).fill(-1e9), P = new Float32Array(9);
  for (let t = 0; t < tris; t++) {
    for (let k = 0; k < 3; k++) { const i = t * 9 + k * 3, x = V[i] - C[0], y = V[i + 1] - C[1], z = V[i + 2] - C[2]; P[k * 3] = (x * u[0] + y * u[1] + z * u[2] + R) / RES; P[k * 3 + 1] = (x * w[0] + y * w[1] + z * w[2] + R) / RES; P[k * 3 + 2] = x * d[0] + y * d[1] + z * d[2]; }
    const A = (P[3] - P[0]) * (P[7] - P[1]) - (P[4] - P[1]) * (P[6] - P[0]), x0 = Math.max(0, Math.floor(Math.min(P[0], P[3], P[6]))), x1 = Math.min(S - 1, Math.floor(Math.max(P[0], P[3], P[6]))), y0 = Math.max(0, Math.floor(Math.min(P[1], P[4], P[7]))), y1 = Math.min(S - 1, Math.floor(Math.max(P[1], P[4], P[7])));
    if (Math.abs(A) < 1e-6) continue;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const X = i + 0.5, Y = j + 0.5, a1 = ((P[3] - X) * (P[7] - Y) - (P[4] - Y) * (P[6] - X)) / A, b1 = ((P[6] - X) * (P[1] - Y) - (P[7] - Y) * (P[0] - X)) / A, c1 = 1 - a1 - b1; if (a1 < -0.02 || b1 < -0.02 || c1 < -0.02) continue; const z = a1 * P[2] + b1 * P[5] + c1 * P[8], q = j * S + i; if (z > D[q]) D[q] = z; }
  }
  return (x, y, z, slack) => { x -= C[0]; y -= C[1]; z -= C[2]; const i = Math.floor((x * u[0] + y * u[1] + z * u[2] + R) / RES), j = Math.floor((x * w[0] + y * w[1] + z * w[2] + R) / RES); if (i < 0 || j < 0 || i >= S || j >= S) return 1; return D[j * S + i] > x * d[0] + y * d[1] + z * d[2] + slack ? 0 : 1; };
}
function norm(a) { const l = Math.hypot(...a); return a.map(x => x / l); }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
const dirs = Array.from({ length: N }, (_, i) => { const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); return [r * Math.cos(a), y, r * Math.sin(a)]; });
// the floor first
const F = new Float32Array(fx * fz), Fw = new Float32Array(fx * fz), up = dirs.filter(d => d[1] > 0.02);
for (const d of up) { const see = depthFrom(d); for (let j = 0; j < fz; j++) for (let i = 0; i < fx; i++) { const q = j * fx + i; F[q] += d[1] * see(FX0 + (i + 0.5) / fx * (FX1 - FX0), Y0 + 2, -FZ + (j + 0.5) / fz * 2 * FZ, 6); Fw[q] += d[1]; } }
for (let q = 0; q < F.length; q++) F[q] /= Fw[q];
for (let n = 0; n < 4; n++) { const W = F.slice(); for (let j = 1; j < fz - 1; j++) for (let i = 1; i < fx - 1; i++) { const q = j * fx + i; F[q] = W[q] * 0.25 + (W[q - 1] + W[q + 1] + W[q - fx] + W[q + fx]) * 0.125 + (W[q - fx - 1] + W[q - fx + 1] + W[q + fx - 1] + W[q + fx + 1]) * 0.0625; } }   // the ways are few; even out their steps
const floorAt = (x, z) => { const i = Math.floor((x - FX0) / (FX1 - FX0) * fx), j = Math.floor((z + FZ) / (2 * FZ) * fz); return i < 0 || j < 0 || i >= fx || j >= fz ? 1 : F[j * fx + i]; };
// then the air; both sides of the truck are taken together
const A = new Float32Array(nx * ny * nz * 4);
for (const d of dirs) {
  const see = depthFrom(d); let q = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q += 4) {
    const x = X0 + (i + 0.5) / nx * (X1 - X0), y = Y0 + (j + 0.5) / ny * (Y1 - Y0), z = (k + 0.5) / nz * HZ;
    for (const s of [1, -1]) { let v = see(x, y, s * z, 14); if (v && d[1] < -0.02) { const t = (y - Y0) / -d[1]; v = floorAt(x + d[0] * t, s * z + d[2] * t); } A[q] += v * d[0]; A[q + 1] += v * d[1]; A[q + 2] += v * d[2] * s; A[q + 3] += v; }
  }
}
const head = new Int16Array([nx, ny, nz, fx, fz, Y0, Y1, X0, X1, HZ, FAR]), vol = new Uint8Array(nx * ny * nz * 4), flo = new Uint8Array(fx * fz), clamp = (x) => Math.max(0, Math.min(255, Math.round(x)));
for (let q = 0; q < vol.length; q += 4) { const m = 1 / (2 * N); for (let k = 0; k < 3; k++) vol[q + k] = clamp(((3 * A[q + k] * m) + 2) / 4 * 255); vol[q + 3] = clamp(A[q + 3] * m * 255); }
for (let q = 0; q < flo.length; q++) flo[q] = clamp(F[q] * 255);
writeFileSync(root + 'site/garage/bronco-raptor/shade.bin', Buffer.concat([Buffer.from(head.buffer), vol, flo]));
console.log(`${tris} triangles, ${N} directions, ${((performance.now() - t0) / 1000).toFixed(0)} s, ${(22 + vol.length + flo.length)} bytes; under the middle ${floorAt(1500, 0).toFixed(2)}, beside it ${floorAt(1500, 1500).toFixed(2)}`);
