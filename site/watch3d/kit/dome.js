/** What a domed crystal does to a hard light: a bright disc on the dial, pushed away from the light, with a dark crescent on the
 *  light's own side and, outside that, a fainter bright line along the rim.
 *
 *  Nothing here is painted. The crystal's section is read once from the meshes the watch is built of (`read`), a parallel beam is
 *  sent through it by the laws of refraction (`trace`), and where the rays land on the dial is kept in a small table, one channel
 *  for each lamp. The dial, the hands and the markers look their place up in it, so it costs one lookup a lamp and no pass.
 *
 *  Why it looks as it does: the dome's middle hardly bends light, but its edge does. What comes in at the glass's upright wall meets
 *  the underside too flat and is thrown back inside, and what comes in at the shoulder meets the inner wall and goes down it. Both are
 *  missing on the dial some millimetres in from the rim, which is the crescent. Every lamp has a pattern of the same kind about the
 *  crystal's own axis, turned to that lamp and only as sharp as the lamp is small. */
import * as THREE from '../vendor/three.module.js';

const D = Math.PI / 180, STEP = 0.1, FINE = 0.05;
/** Over how many mm the polish of a crystal eases from its dome into its shoulder: what gathers the bright line along the lit disc's edge. */
const EASE = 0.25;
export const SIZE = 768, WIDE = 1.3;                    // the table: the most cells a side, and how far it reaches, in radii of the crystal
/** How much each kind of crystal bends light. A watch says which it has in about.crystal; without a word it is sapphire. */
export const GLASS = { sapphire: 1.77, mineral: 1.52, acrylic: 1.49 };
/** A crystal that falls less than this from its middle to 0.85 of its radius is flat, and has no table. In mm. */
export const FLAT = 0.12;
/** From so many degrees across a light draws no edge finer than a third of the beams can: a window, a photographer's box. */
const BROAD = 10;

// ---- The crystal ---------------------------------------------------------------------------------------------------
const pathOf = (o, top) => { const p = []; for (; o && o !== top; o = o.parent) if (o.name) p.unshift(o.name); return p.join('/'); };
const matOf = (o) => [].concat(o.material || [])[0];
const isClear = (o, top) => { const m = matOf(o), p = pathOf(o, top); return !!m && (m.transparent || m.transmission > 0) && /crystal|glass/i.test(p) && !/back|seat|gasket|seal|movement|cyclops|lens/i.test(p); };

/** The corners of the triangles of `meshes`, in the watch's own axes: nine numbers a triangle. */
function corners(meshes, toWatch) {
  const m = new THREE.Matrix4(), all = [];
  for (const o of meshes) {
    const at = o.geometry.attributes.position, ix = o.geometry.index, count = ix ? ix.count : at.count, e = m.multiplyMatrices(toWatch, o.matrixWorld).elements, own = new Float32Array(at.count * 3), out = new Float32Array(count - (count % 3) || 0);
    for (let i = 0; i < at.count; i++) { const x = at.getX(i), y = at.getY(i), z = at.getZ(i); own[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; own[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; own[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    const t = new Float32Array(out.length * 3); for (let i = 0; i < out.length; i++) { const j = (ix ? ix.getX(i) : i) * 3; t[i * 3] = own[j]; t[i * 3 + 1] = own[j + 1]; t[i * 3 + 2] = own[j + 2]; }
    all.push(t);
  }
  return all;
}
/** The section of those triangles by the half plane at the angle a: for every FINE mm out from the axis the highest and the lowest glass. */
function section(solid, a, reach) {
  const n = Math.ceil(reach / FINE) + 1, top = new Float32Array(n).fill(-1e3), low = new Float32Array(n).fill(1e3), c = Math.cos(a), s = Math.sin(a), cut = [0, 0, 0, 0];
  for (const t of solid) for (let i = 0; i < t.length; i += 9) {
    const d0 = t[i + 1] * c - t[i] * s, d1 = t[i + 4] * c - t[i + 3] * s, d2 = t[i + 7] * c - t[i + 6] * s; if (d0 < 0 === d1 < 0 && d1 < 0 === d2 < 0) continue;
    let k = 0; const edge = (p, q, dp, dq) => { if (dp < 0 === dq < 0) return; const u = dp / (dp - dq), x = t[p] + (t[q] - t[p]) * u, y = t[p + 1] + (t[q + 1] - t[p + 1]) * u; cut[k++] = x * c + y * s; cut[k++] = t[p + 2] + (t[q + 2] - t[p + 2]) * u; };
    edge(i, i + 3, d0, d1); edge(i + 3, i + 6, d1, d2); edge(i + 6, i, d2, d0);
    const [r0, z0, r1, z1] = cut[0] < cut[2] ? cut : [cut[2], cut[3], cut[0], cut[1]]; if (r1 < 0) continue;
    for (let j = Math.max(0, Math.ceil(r0 / FINE)); j <= Math.min(n - 1, Math.floor(r1 / FINE)); j++) {
      const z = r1 - r0 < 1e-6 ? Math.max(z0, z1) : z0 + (z1 - z0) * (j * FINE - r0) / (r1 - r0); if (z > top[j]) top[j] = z; if (z < low[j]) low[j] = z;
    }
  }
  return { top, low };
}
/** What stands highest over each of the spots [x, y], or null: in one walk over the triangles, as a phone is slow to cast rays at a whole watch. */
function heights(solid, spots) {
  const z = spots.map(() => null);
  for (const t of solid) for (let i = 0; i < t.length; i += 9) {
    const ax = t[i], ay = t[i + 1], bx = t[i + 3], by = t[i + 4], cx = t[i + 6], cy = t[i + 7];
    for (let k = 0; k < spots.length; k++) {
      const x = spots[k][0], y = spots[k][1]; if ((x < ax && x < bx && x < cx) || (x > ax && x > bx && x > cx) || (y < ay && y < by && y < cy) || (y > ay && y > by && y > cy)) continue;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(area) < 1e-9) continue;
      const p = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area, q = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area; if (p < 0 || q < 0 || p + q > 1) continue;
      const h = t[i + 2] * p + t[i + 5] * q + t[i + 8] * (1 - p - q); if (z[k] === null || h > z[k]) z[k] = h;
    }
  }
  return z;
}
/** What the equations in the rows of A come to. */
function solved(A) {
  const n = A.length;
  for (let i = 0; i < n; i++) { let m = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r; [A[i], A[m]] = [A[m], A[i]]; for (let r = 0; r < n; r++) if (r !== i) { const q = A[r][i] / A[i][i]; for (let k = i; k <= n; k++) A[r][k] -= q * A[i][k]; } }
  return A.map((r, i) => r[n] / r[i]);
}
/** The even curve a + b x² + c x⁴ + d x⁶ nearest to f from the axis (x = 0) to its place `to` (x = 1), and its slope. */
function curve(f, to) {
  const A = Array.from({ length: 4 }, () => new Float64Array(5));
  for (let j = 0; j <= to; j += 2) { const x = (j / to) ** 2, p = [1, x, x * x, x ** 3]; for (let r = 0; r < 4; r++) { for (let k = 0; k < 4; k++) A[r][k] += p[r] * p[k]; A[r][4] += p[r] * f[j]; } }
  const [a, b, c, d] = solved(A);
  return { z: (x) => a + x * x * (b + x * x * (c + x * x * d)), s: (x) => x * (2 * b + x * x * (4 * c + x * x * 6 * d)) };
}
/** A round crystal from its section: how high its outside and its underside are at every distance from the axis.
 *  bezel: how high what holds it stands; dial: the dial's height. */
export function round({ top, low, bezel, dial, n = GLASS.sapphire }) {
  let out = top.length - 1; while (out > 0 && top[out] < -100) out--;
  let inn = out; while (inn > 0 && top[inn] - low[inn] < 0.25) inn--;
  const first = top.findIndex((z) => z > -100); for (let j = 0; j < first; j++) { top[j] = top[first]; low[j] = low[first]; }      // a lathe may leave its very middle out
  for (let j = 1; j <= out; j++) if (top[j] < -100) top[j] = top[j - 1];
  for (let j = 1; j <= inn; j++) if (low[j] > 100 || top[j] - low[j] < 0.25) low[j] = low[j - 1];
  // Many a dome was built over an underside left as a plain flat disc or guessed at, as nobody sees it. Light does: at a low sun that is
  // a burning glass, and a watch crystal is of much the same thickness all over. So an underside falls at least nearly as far as its dome.
  { const z = low[0]; for (let j = 0; j <= inn; j++) low[j] = Math.min(low[j], z - 0.94 * (top[0] - top[j])); }
  // where the underside turns down into an inner wall
  let wall = inn; for (let j = Math.floor(inn * 0.8); j <= inn; j++) if (low[j - 1] - low[j] > FINE * 2.5) { wall = j - 1; break; }
  // The meshes are made of short straight pieces, and light through straight pieces falls in rings: as far out as one smooth curve
  // follows the glass closely (a fiftieth of a millimetre, or a sixteenth for a dome drawn by hand), that curve is taken for it, and past that the slope as it is, over half a millimetre.
  const slope = (f, end) => {
    const raw = Float32Array.from({ length: end + 1 }, (_, j) => { const a = Math.max(0, j - 2), b = Math.min(end, j + 2); return (f[b] - f[a]) / ((b - a) * FINE); });
    const own = raw.map((s, j) => { let sum = 0, all = 0; for (let k = -10; k <= 10; k++) { const i = Math.abs(j + k); if (i > end) continue; const v = j + k < 0 ? -raw[i] : raw[i], w = Math.exp(-(((v - s) / 0.07) ** 2) - (k / 6) ** 2); sum += v * w; all += w; } return sum / all; });
    for (const [near, least] of [[0.02, 0.7], [0.06, 0.3]]) for (let to = end; to > end * least; to -= 8) {
      const k = curve(f, to); let far = 0; for (let j = 0; j <= to; j += 2) far = Math.max(far, Math.abs(k.z(j / to) - f[j])); if (far > near) continue;
      for (let j = 0; j <= to; j++) { f[j] = k.z(j / to); own[j] = k.s(j / to) / (to * FINE); } return own;
    }
    return own;
  };
  const eased = (s, end) => s.map((_, j) => { let sum = 0, all = 0; const g = EASE / FINE; for (let k = -Math.ceil(3 * g); k <= 3 * g; k++) { const i = j + k, w = Math.exp(-k * k / (2 * g * g)); sum += (i < 0 ? -s[-i] : s[Math.min(i, end)]) * w; all += w; } return sum / all; });
  const R = out * FINE, W = wall * FINE, topS = eased(slope(top, out), out), lowS = slope(low, wall), at = (f, r, end) => { const x = Math.min(r / FINE, end - 1e-3), j = x | 0; return f[j] + (f[Math.min(j + 1, end)] - f[j]) * (x - j); };
  // where the underside leaves the dome's own curve to round down into its wall: at the latest CORNER before that wall
  let corner = Math.floor((W - CORNER) / FINE), k = Math.round(0.8 * wall); const own = Math.abs(lowS[k]) / k;
  for (let j = wall - 1; j > k && Math.abs(lowS[j]) > own * j + 0.08; j--) if (Math.abs(lowS[j]) > Math.abs(topS[Math.min(j, out)]) + 0.08) corner = Math.min(corner, j);
  return { round: true, R, W, n, corner: corner * FINE, bezel, dial, high: top[0], edge: top[out], drop: top[0] - at(top, 0.85 * R, out),
    top: (x, y) => { const r = Math.hypot(x, y); return r > R ? -1e3 : at(top, r, out); }, low: (x, y) => { const r = Math.hypot(x, y); return r > W ? -1e3 : at(low, r, wall); },
    topN: (x, y, v) => { const r = Math.hypot(x, y) || 1, s = at(topS, Math.min(r, R), out) / r; return v.set(-s * x, -s * y, 1).normalize(); },
    lowN: (x, y, v) => { const r = Math.hypot(x, y) || 1, s = at(lowS, Math.min(r, W), wall) / r; return v.set(-s * x, -s * y, 1).normalize(); } };
}
/** The surface of the fourth degree in x and y nearest to the heights f, where `inside` lets it look. */
function sheet(f, inside, at, N, R) {
  const P = []; for (let i = 0; i <= 4; i++) for (let j = 0; i + j <= 4; j++) P.push([i, j]);
  const n = P.length, A = P.map(() => new Float64Array(n + 1)), term = (x, y) => P.map(([i, j]) => x ** i * y ** j);
  for (let j = 0; j < N * N; j++) if (inside(j)) { const [x, y] = at(j), p = term(x / R, y / R); for (let r = 0; r < n; r++) { for (let k = 0; k < n; k++) A[r][k] += p[r] * p[k]; A[r][n] += p[r] * f[j]; } }
  for (let i = 0; i < n; i++) A[i][i] += 1e-7;      // a narrow one does not settle every term
  const c = solved(A);
  return { z: (x, y) => { const p = term(x / R, y / R); let z = 0; for (let k = 0; k < n; k++) z += c[k] * p[k]; return z; },
    normal: (x, y, v) => { x /= R; y /= R; let a = 0, b = 0; for (let k = 0; k < n; k++) { const [i, j] = P[k]; if (i) a += c[k] * i * x ** (i - 1) * y ** j; if (j) b += c[k] * j * x ** i * y ** (j - 1); } return v.set(-a / R, -b / R, 1).normalize(); } };
}
/** One of another outline: its heights on a grid. Its rim is taken as held by the bezel all the way up, so only its faces bend light. */
function shaped(solid, { reach, bezel, dial, n }) {
  const G = 0.25, N = 2 * Math.ceil(reach / G) + 1, half = (N - 1) / 2, top = new Float32Array(N * N).fill(-1e3), low = new Float32Array(N * N).fill(1e3);
  for (const t of solid) for (let i = 0; i < t.length; i += 9) {
    const ax = t[i], ay = t[i + 1], bx = t[i + 3], by = t[i + 4], cx = t[i + 6], cy = t[i + 7], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(area) < 1e-9) continue;
    const lo = (a, b, c) => Math.max(0, Math.ceil(Math.min(a, b, c) / G + half)), hi = (a, b, c) => Math.min(N - 1, Math.floor(Math.max(a, b, c) / G + half));
    for (let v = lo(ay, by, cy); v <= hi(ay, by, cy); v++) for (let u = lo(ax, bx, cx); u <= hi(ax, bx, cx); u++) {
      const x = (u - half) * G, y = (v - half) * G, p = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area, q = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area;
      if (p < -1e-4 || q < -1e-4 || p + q > 1.0001) continue;
      const z = t[i + 2] * p + t[i + 5] * q + t[i + 8] * (1 - p - q), j = v * N + u; if (z > top[j]) top[j] = z; if (z < low[j]) low[j] = z;
    }
  }
  const cell = (x, y) => { const u = Math.round(x / G + half), v = Math.round(y / G + half); return u < 1 || v < 1 || u > N - 2 || v > N - 2 ? -1 : v * N + u; };
  const good = (j) => j >= 0 && top[j] - low[j] > 0.25 && top[j] > -100;
  const smooth = (f, x, y) => { const j = cell(x, y); if (!good(j)) return -1e3; const u = x / G + half, v = y / G + half, a = Math.floor(u), b = Math.floor(v), q = b * N + a; if (![q, q + 1, q + N, q + N + 1].every(good)) return f[j]; const s = u - a, t = v - b; return (f[q] * (1 - s) + f[q + 1] * s) * (1 - t) + (f[q + N] * (1 - s) + f[q + N + 1] * s) * t; };
  let R = 0, high = -1e3, z0 = 1e3, z1 = -1e3; for (let j = 0; j < N * N; j++) if (good(j)) { z0 = Math.min(z0, low[j]); z1 = Math.max(z1, low[j]); R = Math.max(R, Math.hypot((j % N) - half, Math.floor(j / N) - half) * G); high = Math.max(high, top[j]); }
  let drop = 0; for (let a = 0; a < 360; a += 15) { let r = R; while (r > 1 && !good(cell(r * Math.cos(a * D), r * Math.sin(a * D)))) r -= G; r *= 0.85; drop = Math.max(drop, high - smooth(top, r * Math.cos(a * D), r * Math.sin(a * D))); }
  for (let j = 0; j < N * N; j++) if (good(j)) low[j] = Math.min(low[j], z1 - 0.94 * (high - top[j]), top[j] - 0.3);      // as for a round one
  // Each face is taken for one smooth surface, from what lies a millimetre in from the rim: the rim's own rounding is under the bezel, or too fine for this grid.
  const inside = (j) => good(j) && [4, -4, 4 * N, -4 * N, 3 + 3 * N, 3 - 3 * N, -3 + 3 * N, -3 - 3 * N].every((k) => good(j + k)), at = (j) => [((j % N) - half) * G, (Math.floor(j / N) - half) * G];
  const [topN, lowN] = [top, low].map((f) => {
    const k = sheet(f, inside, at, N, R); for (let j = 0; j < N * N; j++) if (good(j)) low === f ? (f[j] = Math.min(k.z(...at(j)), top[j] - 0.3)) : (f[j] = Math.max(k.z(...at(j)), low[j] + 0.3));
    return k.normal;
  });
  return { round: false, R, W: R, n, bezel, dial, high, edge: high, drop, top: (x, y) => smooth(top, x, y), low: (x, y) => smooth(low, x, y), topN, lowN };
}
/** The lens over the date, from its own meshes: { x, y, base, top, k, edge, inside, z, N }, or null. It stands on the glass at `base`, `edge` is how far
 *  its outline lies from its middle at each of 180 angles, and its top is a cap, highest in the middle, that falls by k times the square of the way out. */
function magnifier(group, toWatch, base) {
  const parts = []; group.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; for (let p = o; p && p !== group; p = p.parent) if (!p.visible) return;
    if (/cyclops|lens/i.test(o.name) && !/veil|shade|line|magnified/i.test(o.name) && matOf(o) && matOf(o).transparent) parts.push(o);
  });
  if (!parts.length) return null;
  const at = [], m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const o of parts) { const p = o.geometry.attributes.position; m.multiplyMatrices(toWatch, o.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); if (v.z > base - 0.1) at.push([v.x, v.y, v.z]); } }
  if (at.length < 30) return null;
  const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]), least = (l) => l.reduce((a, b) => Math.min(a, b)), most = (l) => l.reduce((a, b) => Math.max(a, b)), x = (least(xs) + most(xs)) / 2, y = (least(ys) + most(ys)) / 2, high = most(at.map((p) => p[2]));
  // its outline from above is bowed outwards everywhere: the string round all its corners
  const dots = at.map(([a, b]) => [a - x, b - y]).sort((p, q) => p[0] - q[0] || p[1] - q[1]), turns = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && turns(h[h.length - 2], h[h.length - 1], p) <= 1e-7) h.pop(); h.push(p); } h.pop(); return h; };
  const string = [...half(dots), ...half(dots.reverse())], edge = new Float32Array(361), most_ = most(string.map((p) => Math.hypot(...p)));
  for (let i = 0; i <= 360; i++) { const c = Math.cos(i * D), q = Math.sin(i * D); for (let k = 0; k < string.length; k++) { const a = string[k], b = string[(k + 1) % string.length], da = a[1] * c - a[0] * q, db = b[1] * c - b[0] * q; if (da > 0 || db <= 0) continue; const t = da / (da - db); edge[i] = (a[0] + (b[0] - a[0]) * t) * c + (a[1] + (b[1] - a[1]) * t) * q; } }
  const reach = (a) => { const t = (a / D + 360) % 360, i = t | 0, f = t - i; return edge[i] * (1 - f) + edge[i + 1] * f; };
  // the cap through the corners of its top: the highest at each distance, within what its rounded or bevelled edge leaves
  let a0 = 0, a1 = 0, a2 = 0, b0 = 0, b1 = 0; for (const [px, py, pz] of at) { const q = (px - x) ** 2 + (py - y) ** 2, r = Math.sqrt(q); if (r > 0.86 * reach(Math.atan2(py - y, px - x)) || pz < base + 0.35 * (high - base)) continue; a0++; a1 += q; a2 += q * q; b0 += pz; b1 += q * pz; }
  const k = -(a0 * b1 - a1 * b0) / (a0 * a2 - a1 * a1), top = (b0 + k * a1) / a0; if (!(k > 0) || !(top > base)) return null;
  return { x, y, base, top, k, reach: most_, inside: (u, w) => { const p = u - x, q = w - y; return Math.hypot(p, q) < reach(Math.atan2(q, p)); }, z: (u, w) => top - k * ((u - x) ** 2 + (w - y) ** 2), N: (u, w, n) => n.set(2 * k * (u - x), 2 * k * (w - y), 1).normalize() };
}
/** The crystal of a watch, or null where it has none that can be read or it is flat. */
export function read(group, any = false) {
  group.updateMatrixWorld(true);
  const toWatch = group.matrixWorld.clone().invert(), glass = [], rest = [], box = new THREE.Box3(), all = new THREE.Box3();
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    for (let p = o; p && p !== group; p = p.parent) if (!p.visible) return;
    if (isClear(o, group)) { box.setFromObject(o).applyMatrix4(toWatch); if (box.max.z > 1) { glass.push(o); all.union(box); } } else if (matOf(o) && !matOf(o).transparent) rest.push(o);
  });
  if (!glass.length) return null;
  const reach = Math.max(all.max.x, all.max.y, -all.min.x, -all.min.y) + 0.2, clear = corners(glass, toWatch), cuts = [17, 45, 62, 107].map((a) => section(clear, a * D, reach * Math.SQRT2)), ends = cuts.map(({ top }) => { let j = top.length - 1; while (j > 0 && top[j] < -100) j--; return j * FINE; });
  // the dial and what holds the crystal, by what stands highest at some spots within its outline and just past it
  const spot = (r) => (a) => [r * Math.cos(a * D), r * Math.sin(a * D)], R = Math.min(...ends), within = [0.35, 0.5, 0.62].flatMap((k) => [23, 97, 141, 203, 262, 319].map(spot(k * R))), past = [17, 62, 107, 197, 287].map(spot(Math.max(ends[0], ends[2], ends[3]) + 0.35));
  const z = heights(corners(rest.filter((o) => { box.setFromObject(o).applyMatrix4(toWatch); return box.max.z > 1 && box.min.x < reach && box.max.x > -reach && box.min.y < reach && box.max.y > -reach; }), toWatch), [...within, ...past]), middle = (l) => { const k = l.filter((v) => v !== null).sort((x, y) => x - y); return k.length ? k[k.length >> 1] : null; };
  const dial = middle(z.slice(0, within.length)), bezel = middle(z.slice(within.length));
  if (dial === null) return null;
  const given = { bezel: bezel === null ? all.min.z : bezel, dial, n: GLASS[group.userData.crystal] || GLASS.sapphire };
  // round: as far to its edge every way, a cushion's corner too, and as high (a round one can still be bent from 12 to 6 only, with its case)
  const isRound = Math.max(...ends) - R < 0.35 && [0.45, 0.7, 0.88].every((k) => { const h = cuts.map(({ top }) => top[Math.round(k * R / FINE)]); return Math.max(...h) - Math.min(...h) < 0.05; });
  const made = isRound ? round({ ...cuts[0], ...given }) : shaped(clear, { reach, ...given, bezel: all.min.z });      // light comes in over the whole face of that one: an arched glass stands lower at its ends than the bezel beside it
  made.lens = magnifier(group, toWatch, made.top(0, 0)); made.flat = !(made.drop >= FLAT && made.high > dial + 0.5);
  return any || made.lens || !made.flat ? made : null;
}

// ---- The light through it ------------------------------------------------------------------------------------------
/** What part is thrown back where light meets the glass: ci is the cosine it comes in at, k the bend from this side to that. */
function thrown(ci, k) { const s2 = k * k * (1 - ci * ci); if (s2 >= 1) return 1; const ct = Math.sqrt(1 - s2), a = (k * ci - ct) / (k * ci + ct), b = (k * ct - ci) / (k * ct + ci); return (a * a + b * b) / 2; }
/** Bends d where it meets a face whose normal n looks back at it. False where all of it is thrown back. */
function bend(d, n, k) { const c = -d.dot(n), q = 1 - k * k * (1 - c * c); if (q < 0) return false; const s = k * c - Math.sqrt(q); d.set(k * d.x + s * n.x, k * d.y + s * n.y, k * d.z + s * n.z); return true; }

/** What an upright side passes on: it is ground, not polished like the faces, so it scatters most of what meets it and spreads the rest (SPREAD, in mm on the dial).
 *  So does the underside where it rounds down into its wall, the last CORNER mm at least, which is ground with it. */
const EDGE = 0.4, SPREAD = 0.7, COARSE = 192, LONG = 24, LOOSE = 256, CORNER = 0.5, THIN = [0.1, 0.5], upright = (n) => Math.abs(n.z) < 0.3;
/** How much of what meets the shoulder at this slope goes the same way as at an upright side: a real shoulder is rounded and polished by hand, and what it throws on the dial is a soft light, without the fine lines a perfect one would draw. */
const rounded = (n) => { const t = Math.max(0, Math.min(1, (n.z - 0.9) / 0.08)); return 1 - t * t * (3 - 2 * t); };
/** How bright the dial is under a light that stands `high` degrees over it and is `wide` degrees across: { n, data }, n × n cells about the
 *  crystal's axis, the light coming from +x; 1 is what a flat pane lets through. turn: which way the light stands, for a crystal that is not round. size: the most cells
 *  a side; loosely: with fewer beams, while the light is on its way.
 *
 *  The edge of the lit disc is a tenth of a millimetre wide, with a bright line along it, and single rays cannot draw that. So the light goes in beams: the glass is
 *  divided into small patches, the corners of each are followed to the dial, and what came in through the patch lies evenly on the area between them. */
export function trace(...how) { const run = traced(...how); for (;;) { const { done, value } = run.next(); if (done) return value; } }
/** The same in short steps, for a page that must not be held: it pauses after every row of beams. */
export function* traced(c, high, wide, turn = 0, size = SIZE, loosely = false) {
  if (c.lens) return magnified(c, high, wide, turn, size, loosely);
  const h = Math.max(high, 2) * D, Lx = Math.cos(h), Lz = Math.sin(h), W = WIDE * c.R, whole = !c.round, ct = Math.cos(turn), st = Math.sin(turn);
  // the light's own width, as far off as the glass is: it widens every edge, more so along the light when that is low. In mm; the cells are no finer than that needs
  const over = Math.max(0.3, c.low(0, 0) - c.dial), soft = wide * D * 0.29 * over, own = whole ? 0.35 : 0, along = Math.min(6, Math.hypot(own, soft / (Lz * Lz))), across = Math.min(6, Math.hypot(own, soft / Lz));      // one that is not round is known only on a grid of quarter millimetres, and its edges no better than that
  const n = Math.max(96, Math.min(size, Math.ceil(2 * W / (across / 2.5) / 32) * 32)), cell = 2 * W / n, out = new Float32Array(n * n), loose = new Float32Array(COARSE * COARSE), d = new THREE.Vector3(), N = new THREE.Vector3();
  const X = (x, y) => (whole ? x * ct - y * st : x), Y = (x, y) => (whole ? x * st + y * ct : y), back = (v) => (whole ? v.set(v.x * ct + v.y * st, -v.x * st + v.y * ct, v.z) : v);
  const topAt = (x, y) => c.top(X(x, y), Y(x, y)), lowAt = (x, y) => c.low(X(x, y), Y(x, y)), flat = (1 - thrown(Lz, 1 / c.n)) ** 2;
  /** Follows the light that meets the glass at a spot of its outside. way: 0 lost, else by which faces it went; from: the spot of the dial it would reach with no glass; u, v: the one it reaches. */
  const ray = (px, py, pz, wall) => {
    const e = { way: 0, x: px - Lx * (pz - c.dial) / Lz, y: py, u: 0, v: 0, power: 0, soft: 0, px, off: pz < -100 }; if (pz < c.bezel || pz < -100) return e;
    d.set(-Lx, 0, -Lz); if (wall) N.set(px / c.R, py / c.R, 0); else back(c.topN(X(px, py), Y(px, py), N));
    let ci = -d.dot(N), side = false, power = 1; if (ci <= 1e-4) return e; e.soft = rounded(N);
    if (upright(N)) { side = true; power *= EDGE; } power *= 1 - thrown(ci, 1 / c.n); if (!bend(d, N, 1 / c.n)) return e;
    // through the glass to its underside or its inner wall
    let done = false, inner = false;
    for (let t = 0; t < 40; t += STEP) {
      const u = px + d.x * STEP, v = py + d.y * STEP, z = pz + d.z * STEP, low = lowAt(u, v);
      if (low > -100 && z <= low) { inner = !whole && Math.hypot(px, py) > c.W; let a = 0, b = STEP; for (let i = 0; i < 12; i++) { const k = (a + b) / 2, l = lowAt(px + d.x * k, py + d.y * k); if (l > -100 && pz + d.z * k <= l) b = k; else a = k; } px += d.x * b; py += d.y * b; pz += d.z * b; done = true; break; }
      const up = topAt(u, v); if (up < -100 || (t > STEP && z > up + 0.02) || (z < c.bezel && low < -100)) break;
      px = u; py = v; pz = z;
    }
    if (!done) return e;
    if (inner) { const r = Math.hypot(px, py); N.set(px / r, py / r, 0); } else if (!whole) { const t = Math.min(1, Math.max(0, (Math.hypot(px, py) - c.corner) / 0.15)); e.soft = Math.max(e.soft, t); }
    if (!inner) back(c.lowN(X(px, py), Y(px, py), N));
    ci = -d.dot(N); if (ci <= 1e-4) return e;
    if (upright(N)) { side = true; power *= EDGE; } power *= 1 - thrown(ci, c.n); if (!bend(d, N, c.n) || d.z > -0.02) return e;
    const t = (pz - c.dial) / -d.z; e.u = px + d.x * t; e.v = py + d.y * t; e.power = power / flat; e.way = 1 + (inner ? 1 : 0) + (side ? 2 : 0); return e;
  };
  /** Puts `sum` (light, in square mm of an even beam) down at one spot, over the four cells about it. */
  const drop = (to, m, u, v, sum) => {
    const k = m / (2 * W), x = (u + W) * k - 0.5, y = (v + W) * k - 0.5, a = Math.floor(x), b = Math.floor(y), s = x - a, t = y - b; if (!(a >= 0 && b >= 0 && a < m - 1 && b < m - 1)) return;
    const q = b * m + a, w = sum * k * k; to[q] += w * (1 - s) * (1 - t); to[q + 1] += w * s * (1 - t); to[q + m] += w * (1 - s) * t; to[q + m + 1] += w * s * t;
  };
  const long = (a, b) => Math.hypot(a.u - b.u, a.v - b.v) / cell;
  /** One patch of the glass by its corners a b / c d, at(i, k) for more of it inside. Where they go different ways it is divided further. */
  const patch = (at, i0, k0, i1, k1, a, b, e, f, deep) => {
    if (!a.way && !b.way && !e.way && !f.way) return;
    const came = Math.abs((f.x - a.x) * (e.y - b.y) - (e.x - b.x) * (f.y - a.y)) / 2;
    if (a.way !== b.way || a.way !== e.way || a.way !== f.way) {
      const im = (i0 + i1) / 2, km = (k0 + k1) / 2, m = at(im, km); if (!deep) { if (m.way) { const by = m.px - m.x, [ax, bx, ex, fx] = [a, b, e, f].map((q) => (q.off ? q.px - by : q.x)), came = Math.abs((fx - ax) * (e.y - b.y) - (ex - bx) * (f.y - a.y)) / 2; /* a corner beside the glass has no height of its own */ const rough = m.way > 2 || m.soft > 0; drop(rough ? loose : out, rough ? COARSE : n, m.u, m.v, came * m.power * (m.way > 2 ? 1 : 1 - (1 - EDGE) * m.soft)); } return; }
      const ab = at(i0, km), ef = at(i1, km), ae = at(im, k0), bf = at(im, k1);
      patch(at, i0, k0, im, km, a, ab, ae, m, deep - 1); patch(at, i0, km, im, k1, ab, b, m, bf, deep - 1); patch(at, im, k0, i1, km, ae, m, e, ef, deep - 1); patch(at, im, km, i1, k1, m, bf, ef, f, deep - 1); return;
    }
    // across the line where the polish ends a patch would be half of each
    const down = Math.max(Math.abs(a.soft - e.soft), Math.abs(b.soft - f.soft)), over = Math.max(Math.abs(a.soft - b.soft), Math.abs(e.soft - f.soft));
    if (deep && Math.max(down, over) > 0.34) {
      if (down >= over) { const im = (i0 + i1) / 2, ae = at(im, k0), bf = at(im, k1); patch(at, i0, k0, im, k1, a, b, ae, bf, deep - 1); patch(at, im, k0, i1, k1, ae, bf, e, f, deep - 1); }
      else { const km = (k0 + k1) / 2, ab = at(i0, km), ef = at(i1, km); patch(at, i0, k0, i1, km, a, ab, e, ef, deep - 1); patch(at, i0, km, i1, k1, ab, b, ef, f, deep - 1); }
      return;
    }
    const power = (a.power + b.power + e.power + f.power) / 4 * came; if (!(power > 0)) return;
    if (a.way > 2) { drop(loose, COARSE, (a.u + b.u + e.u + f.u) / 4, (a.v + b.v + e.v + f.v) / 4, power); return; }
    if (Math.min(a.u, b.u, e.u, f.u) > W || Math.max(a.u, b.u, e.u, f.u) < -W || Math.min(a.v, b.v, e.v, f.v) > W || Math.max(a.v, b.v, e.v, f.v) < -W) return;
    const soft = (a.soft + b.soft + e.soft + f.soft) / 4;
    const wide1 = long(a, b), wide2 = long(e, f), deep1 = long(a, e), deep2 = long(b, f), wide = Math.max(wide1, wide2), far = Math.max(deep1, deep2), bright = power / Math.max(1e-9, (wide1 + wide2) * (deep1 + deep2) / 4 * cell * cell), t0 = Math.max(0, Math.min(1, (bright - THIN[0]) / (THIN[1] - THIN[0]))), clear = t0 * t0 * (3 - 2 * t0), gap = clear > 0 ? 0.7 : 0.7 * n / COARSE, kk = Math.max(1, Math.ceil(wide / gap)), ii = Math.max(1, Math.ceil(far / gap));      // the thinner it is spread the more softly it goes down: an edge in it nobody could see
    if (deep && (kk > LONG || ii > LONG)) {      // drawn out over the dial: follow it more closely
      const im = ii > LONG ? (i0 + i1) / 2 : i1, km = kk > LONG ? (k0 + k1) / 2 : k1, ef = km < k1 ? at(i1, km) : f, bf = im < i1 ? at(im, k1) : f, ab = km < k1 ? at(i0, km) : b, ae = im < i1 ? at(im, k0) : e, m = km < k1 && im < i1 ? at(im, km) : km < k1 ? ef : bf;
      patch(at, i0, k0, im, km, a, ab, ae, m, deep - 1); if (km < k1) patch(at, i0, km, im, k1, ab, b, m, bf, deep - 1); if (im < i1) patch(at, im, k0, i1, km, ae, m, e, ef, deep - 1); if (km < k1 && im < i1) patch(at, im, km, i1, k1, m, bf, ef, f, deep - 1); return;
    }
    if (soft > 0) { for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const s = i / 2, t = k / 2, w = [(1 - s) * (1 - t), (1 - s) * t, s * (1 - t), s * t]; drop(loose, COARSE, a.u * w[0] + b.u * w[1] + e.u * w[2] + f.u * w[3], a.v * w[0] + b.v * w[1] + e.v * w[2] + f.v * w[3], power * soft * EDGE / 9); } if (soft >= 1) return; }
    // evenly over what it came through, which is wider at one end than at the other
    const w1 = Math.hypot(a.x - b.x, a.y - b.y), w2 = Math.hypot(e.x - f.x, e.y - f.y), all = (w1 + w2) / 2 * ii * kk / (1 - soft);
    for (let i = 0; i < ii; i++) {
      const s = (i + 0.5) / ii, one = power * (w1 + (w2 - w1) * s) / all, u0 = a.u + (e.u - a.u) * s, v0 = a.v + (e.v - a.v) * s, u1 = b.u + (f.u - b.u) * s, v1 = b.v + (f.v - b.v) * s;
      for (let k = 0; k < kk; k++) { const t = (k + 0.5) / kk; const u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t; if (clear > 0) drop(out, n, u, v, one * clear); if (clear < 1) drop(loose, COARSE, u, v, one * (1 - clear)); }
    }
  };
  /** All patches between the lines `is` and `ks`. */
  const sweep = function* (at, is, ks, deep) {
    let was = ks.map((k) => at(is[0], k));
    for (let i = 1; i < is.length; i++) { const now = ks.map((k) => at(is[i], k)); for (let k = 1; k < ks.length; k++) patch(at, is[i - 1], ks[k - 1], is[i], ks[k], was[k - 1], was[k], now[k - 1], now[k], deep); was = now; yield; }
  };
  const steps = (a, b, by) => { const m = Math.max(1, Math.ceil((b - a) / by - 1e-6)); return Array.from({ length: m + 1 }, (_, i) => a + (b - a) * i / m); }, few = wide >= BROAD ? (whole ? 2 : 3) : loosely ? 2 : 1;
  if (whole) { const g = steps(-c.R - 0.3, c.R + 0.3, 0.25 * few); yield* sweep((y, x) => ray(x, y, topAt(x, y), false), g, g, 3); }
  else {      // half of it, and the other half is the same: rings that stand close on the shoulder, which fans its light out, and the wall
    const round = steps(0, Math.PI, 1.5 * D * few), rim = c.R - 1e-4, calm = 0.88 * c.R;
    yield* sweep((r, a) => ray(r * Math.cos(a), r * Math.sin(a), topAt(r * Math.cos(a), r * Math.sin(a)), false), [...steps(1e-3, calm, 0.5 * few), ...steps(calm, rim, 0.025 * few).slice(1)], round, 4);
    if (c.edge > c.bezel + 0.02) yield* sweep((z, a) => ray(rim * Math.cos(a), rim * Math.sin(a), z, true), steps(c.bezel + 1e-3, c.edge - 1e-3, 0.1 * few), round.filter((a) => a < Math.PI / 2 + 0.03), 3);
    for (const [f, m] of [[out, n], [loose, COARSE]]) for (let y = 0; y < m >> 1; y++) for (let x = 0; x < m; x++) { const p = y * m + x, q = (m - 1 - y) * m + x; f[p] = f[q] = f[p] + f[q]; }
  }
  yield; const seen = smear(smear(out, n, 1, Math.max(along / cell, 0.6)), n, n, Math.max(across / cell, 0.6)), rough = 2 * W / COARSE, wider = smear(smear(loose, COARSE, 1, Math.hypot(along, SPREAD) / rough), COARSE, COARSE, Math.hypot(across, SPREAD) / rough);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; seen[i] = Math.min(3, seen[i] + between(wider, COARSE, (x + 0.5) / n, (y + 0.5) / n)); }
  return { n, data: seen };
}
/** The same where a lens stands over the date: what the glass by itself gives, less the light the lens catches, and that light where the lens sends it: drawn
 *  together under its middle, which leaves a dark edge round a brighter patch, both pushed away from the light. */
function magnified(c, high, wide, turn, size, loosely) {
  const h = Math.max(high, 2) * D, Lx = Math.cos(h), Lz = Math.sin(h), ct = Math.cos(turn), st = Math.sin(turn), g = c.lens, X = (x, y) => x * ct - y * st, Y = (x, y) => x * st + y * ct, W = WIDE * c.R;
  const plain = c.flat ? null : trace({ ...c, lens: null }, high, wide, turn, size, loosely), soft = wide * D * 0.29 * Math.max(0.3, c.low(g.x, g.y) - c.dial), along = Math.min(6, Math.max(0.05, soft / (Lz * Lz))), across = Math.min(6, Math.max(0.05, soft / Lz));
  const n = plain ? plain.n : Math.max(96, Math.min(size, Math.ceil(2 * W / (across / 2.5) / 32) * 32)), cell = 2 * W / n, more = new Float32Array(n * n), d = new THREE.Vector3(), N = new THREE.Vector3(), base = g.base, under = c.low(g.x, g.y), flat = (1 - thrown(Lz, 1 / c.n)) ** 2;
  const gx = g.x * ct + g.y * st, gy = -g.x * st + g.y * ct, inside = (x, y) => g.inside(X(x, y), Y(x, y)), z = (x, y) => g.z(X(x, y), Y(x, y));
  const drop = (u, v, sum) => { const x = (u + W) / cell - 0.5, y = (v + W) / cell - 0.5, a = Math.floor(x), b = Math.floor(y), s = x - a, t = y - b; if (!(a >= 0 && b >= 0 && a < n - 1 && b < n - 1)) return; const q = b * n + a, w = sum / (cell * cell); more[q] += w * (1 - s) * (1 - t); more[q + 1] += w * s * (1 - t); more[q + n] += w * (1 - s) * t; more[q + n + 1] += w * s * t; };
  // the light in thin beams side by side: s and y are where one would reach the glass's top if nothing stood on it
  const tall = (g.top - base) * Lx / Lz, by = Math.max(0.07, Math.min(0.2, across / 1.6)) * (loosely ? 2 : 1), one = by * by, bent = Lx / c.n, slant = bent / Math.sqrt(1 - bent * bent), past = slant * (base - under) + (under - c.dial) * Lx / Lz;
  const rows = Math.ceil((2 * g.reach + 2 * by) / by), cols = Math.ceil((2 * g.reach + tall + 2 * by) / by), lands = new Float32Array((cols + 1) * 3), before = new Float32Array((cols + 1) * 3), steps = Math.ceil(tall / 0.12) + 1, rise = g.top - base;
  const caught = (x, y, up) => inside(x + up * Lx / Lz, y) && base + up <= z(x + up * Lx / Lz, y);
  for (let r = 0; r <= rows; r++) {
    const y = gy - g.reach - by + r * by; before.set(lands); lands.fill(0);
    for (let i = 0; i <= cols; i++) {
      const x = gx - g.reach - tall - by + i * by; let up = -1;
      for (let k = steps; k >= 0; k--) if (caught(x, y, rise * k / steps)) { up = rise * k / steps; if (k < steps) { let a = up, b = rise * (k + 1) / steps; for (let q = 0; q < 10; q++) { const m = (a + b) / 2; if (caught(x, y, m)) a = m; else b = m; } up = a; } break; }
      if (up < 0) continue;
      if (x * x + y * y < c.R * c.R) for (let k = 0; k < 4; k++) drop(x - past + (k & 1 ? by : -by) / 4, y + (k & 2 ? by : -by) / 4, -one / 4);
      // through its top (its upright side is ground, and scatters what meets it), down through the glass under it and out
      let px = x + up * Lx / Lz, py = y; const pz = base + up; if (pz < z(px, py) - 0.02) continue;
      g.N(X(px, py), Y(px, py), N); N.set(N.x * ct + N.y * st, -N.x * st + N.y * ct, N.z); d.set(-Lx, 0, -Lz); const ci = -d.dot(N); if (ci <= 1e-3) continue; let power = 1 - thrown(ci, 1 / c.n); if (!bend(d, N, 1 / c.n)) continue;
      const a = (pz - base) / -d.z; if (!inside(px + d.x * a, py + d.y * a)) continue;      // out through its side
      const b = (pz - under) / -d.z; px += d.x * b; py += d.y * b; if (px * px + py * py > c.W * c.W) continue; N.set(0, 0, 1); power *= 1 - thrown(-d.dot(N), c.n); if (!bend(d, N, c.n) || d.z > -0.02) continue;
      const e = (under - c.dial) / -d.z; lands[i * 3] = px + d.x * e; lands[i * 3 + 1] = py + d.y * e; lands[i * 3 + 2] = one * power / flat;
    }
    if (r) for (let i = 1; i <= cols; i++) {      // what came in between four of them lies evenly between where the four land
      const q = [[before, i * 3 - 3], [before, i * 3], [lands, i * 3 - 3], [lands, i * 3]].map(([f, k]) => [f[k], f[k + 1], f[k + 2]]), [a, b, e, f] = q, sum = (a[2] + b[2] + e[2] + f[2]) / 4; if (!(sum > 0)) continue;
      if (q.some((p) => !p[2])) { for (const p of q) if (p[2]) drop(p[0], p[1], p[2] / 4); continue; }
      const wide_ = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(e[0] - f[0], e[1] - f[1])) / cell, deep = Math.max(Math.hypot(a[0] - e[0], a[1] - e[1]), Math.hypot(b[0] - f[0], b[1] - f[1])) / cell, kk = Math.min(40, Math.max(2, Math.ceil(wide_ / 0.7))), ii = Math.min(40, Math.max(2, Math.ceil(deep / 0.7)));
      for (let m = 0; m < ii; m++) for (let k = 0; k < kk; k++) { const v = (m + 0.5) / ii, u = (k + 0.5) / kk; drop((a[0] * (1 - u) + b[0] * u) * (1 - v) + (e[0] * (1 - u) + f[0] * u) * v, (a[1] * (1 - u) + b[1] * u) * (1 - v) + (e[1] * (1 - u) + f[1] * u) * v, sum / (ii * kk)); }
    }
  }
  const data = smear(smear(more, n, 1, Math.max(along, by * 0.6) / cell), n, n, Math.max(across, by * 0.6) / cell); for (let i = 0; i < n * n; i++) data[i] = Math.max(0, Math.min(3, data[i] + (plain ? plain.data[i] : 1)));
  return { n, data };
}
/** The table f, m × m, at a place in it from 0 to 1 each way. */
function between(f, m, x, y) { const u = Math.max(0, Math.min(m - 1.001, x * m - 0.5)), v = Math.max(0, Math.min(m - 1.001, y * m - 0.5)), a = u | 0, b = v | 0, s = u - a, t = v - b, i = b * m + a; return (f[i] * (1 - s) + f[i + 1] * s) * (1 - t) + (f[i + m] * (1 - s) + f[i + m + 1] * s) * t; }
/** f, m × m, smoothed along its rows (step 1) or its columns (step m), sigma in cells. */
function smear(f, m, step, sigma) {
  const r = Math.ceil(sigma * 2.6), w = Array.from({ length: r + 1 }, (_, i) => Math.exp(-i * i / (2 * sigma * sigma))), all = w.reduce((a, b, i) => a + (i ? 2 * b : b), 0), out = new Float32Array(f.length), other = step === 1 ? m : 1;
  for (let row = 0; row < m; row++) for (let i = 0; i < m; i++) { let sum = 0; for (let k = -r; k <= r; k++) sum += f[row * other + Math.max(0, Math.min(m - 1, i + k)) * step] * w[Math.abs(k)]; out[row * other + i * step] = sum / all; }
  return out;
}

// ---- In the watch's own shaders --------------------------------------------------------------------------------------
const chunk = THREE.ShaderChunk, INFO = 'getDirectionalLightInfo( directionalLight, directLight );';
chunk.lights_pars_begin += `
#ifdef DOME_LENS
	uniform sampler2D domeMap; uniform mat4 domeFrom;   // the table, and in its fourth part the outline of a glass that is not round; from what the eye sees to the watch's own axes
	uniform vec4 domeSize;                              // how wide it is under the glass (less than nothing: see its outline), how high, the dial's height, half the table's width
	uniform vec4 domeLamp[ 3 ];                         // the way to each lamp in those axes, and whether it has a table
	float domeLens( const in int lamp, const in vec3 seen ) {
		vec4 L = domeLamp[ lamp ];
		if ( L.w == 0.0 ) return 1.0;
		vec3 p = ( domeFrom * vec4( seen, 1.0 ) ).xyz;
		if ( length( p.xy ) > abs( domeSize.x ) || p.z > domeSize.y || p.z < domeSize.z - 4.0 ) return 1.0;
		float much = domeSize.x < 0.0 ? L.w * texture2D( domeMap, p.xy / ( 2.0 * domeSize.w ) + 0.5 ).a : L.w;
		p.xy -= L.xy * ( p.z - domeSize.z ) / L.z;        // where its light would have met the dial
		vec2 way = normalize( L.xy + vec2( 1e-6, 0.0 ) );
		return mix( 1.0, texture2D( domeMap, vec2( dot( p.xy, way ), way.x * p.y - way.y * p.x ) / ( 2.0 * domeSize.w ) + 0.5 )[ lamp ], much );
	}
#endif
`;
if (chunk.lights_fragment_begin.includes(INFO)) chunk.lights_fragment_begin = chunk.lights_fragment_begin.replace(INFO, `${INFO}
		#ifdef DOME_LENS
			directLight.color *= domeLens( UNROLLED_LOOP_INDEX, geometryPosition );
		#endif`);
else console.warn('watch3d: this three.js words its lamps in another way; a domed crystal shows no lens (kit/dome.js)');
const blank = () => ({ domeMap: { value: null }, domeFrom: { value: new THREE.Matrix4() }, domeSize: { value: new THREE.Vector4() }, domeLamp: { value: [0, 1, 2].map(() => new THREE.Vector4()) } });
Object.assign(THREE.ShaderLib.physical.uniforms, blank());

/** When the page has a moment free. */
export const soon = (f) => { if (typeof requestIdleCallback === 'function') requestIdleCallback(f, { timeout: 500 }); else setTimeout(f, 60); };
const FADE = 500;      // it comes in over half a second where it was not there before
/** Runs a generator in slices of 5 ms, each in a free moment, and hands on what it made; nothing when it is no longer wanted. */
const sliced = (run, wanted, done) => soon(function slice() {
  if (!wanted()) { done(null); return; }
  for (const until = performance.now() + 5; performance.now() < until;) { const { done: made, value } = run.next(); if (made) { done(value); return; } }
  soon(slice);
});

/** The lens of the watch that is worn. frozen: the clock is held, for pictures: nothing is left for later.
 *  ready: told when its shaders have been built, as a frame must then be drawn. size: the most cells a side of its table. */
/** What the stage's key lamp does under a domed crystal in the watch-only view (kit/stage.js) and in the comparison (kit/bench.js): about as soft as
 *  the shadows it throws. The room's many small lamps and its windows add nothing: from all sides at once, what one takes from a place another gives back. */
export const keyOnly = (key, since = 0, much = 1) => [{ dir: key.position.clone().sub(key.target.position).toArray(), share: 1, wide: 4, much: much * Math.min(1, Math.max(0.01, (performance.now() - since) / FADE)) }, NONE, NONE];
const NONE = { dir: [0, 0, 1], share: 0, wide: 0 };
export const CASE = 384;      // cells a side for that lamp: it never moves against the watch, so its table is made once

/** gently: a lamp's first table under a glass is made in slices of a few milliseconds, and what it does then comes in slowly: the view that opens is not held for it.
 *  domes: only what a domed crystal does, and nothing for a magnifier on a flat one.
 *  whole(): whether the crystal is where it belongs, over the dial. It is never read while it is not. */
export function makeDome({ renderer, scene, camera, frozen, ready, size = SIZE, gently = false, domes = false, whole = () => true }) {
  const given = blank(), { domeMap, domeFrom, domeSize, domeLamp } = given, inv = new THREE.Matrix4(), v = new THREE.Vector3();
  let half = null, across = 0, outlined = null, group = null, glass, under = null, ties = new Map(), on = false, building = null, cost = 0, last = 0, has = ['', '', ''], tables = [null, null, null], coming = ['', '', ''], born = [0, 0, 0], come = false, rising = 0;
  const long = (m) => !!m.defines && 'DOME_LENS' in m.defines;
  const compile = (o, i, m) => {      // m on that part alone, in the light of the whole scene
    const was = o.material; o.material = Array.isArray(was) ? was.map((x, k) => (k === i ? m : x)) : m;
    try { renderer.compile({ traverse: (f) => f(o), traverseVisible() {} }, camera, scene); } finally { o.material = was; }
  };
  /** The materials of what lies under the glass, and for each one part that has it on. */
  function find() {
    const found = new Map(), m4 = new THREE.Matrix4(), box = new THREE.Box3(); group.updateMatrixWorld(true); inv.copy(group.matrixWorld).invert();
    const lies = (x, y, z) => x * x + y * y < glass.W * glass.W && z > glass.dial - 1 && z < glass.high;
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry.attributes.position) return; const list = [].concat(o.material || []); if (!list.some((m) => m.isMeshStandardMaterial && !found.has(m))) return;
      box.setFromObject(o).applyMatrix4(inv); if (box.max.z < glass.dial - 1 || box.min.z > glass.high || box.min.x > glass.W || box.max.x < -glass.W || box.min.y > glass.W || box.max.y < -glass.W || isClear(o, group)) return;
      let is = !!o.isInstancedMesh; const at = o.geometry.attributes.position, index = o.geometry.index, e = m4.multiplyMatrices(inv, o.matrixWorld).elements;
      const has = (x, y, z) => lies(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      for (let i = 0; i < at.count && !is; i++) is = has(at.getX(i), at.getY(i), at.getZ(i));
      // a square dial without a hole in it has all its corners outside the circle: the middle of a face tells
      if (!glass.round) for (let i = 0, n = index ? index.count : at.count; i + 2 < n && !is; i += 3) { const [a, b, c] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2]; is = has((at.getX(a) + at.getX(b) + at.getX(c)) / 3, (at.getY(a) + at.getY(b) + at.getY(c)) / 3, (at.getZ(a) + at.getZ(b) + at.getZ(c)) / 3); }
      if (is) list.forEach((m, i) => { if (m.isMeshStandardMaterial && !found.has(m)) found.set(m, [o, i]); });
    });
    return found;
  }
  /** Reads the crystal and finds what lies under it. */
  function study() { if (!group || glass !== undefined || !whole()) return; glass = read(group); if (domes && glass && glass.flat) glass = null; if (glass) { under = find(); ties = new Map([...under.keys()].map((m) => [m, null])); } }
  const lengthen = (m, [o, i]) => { if (long(m)) return; m.defines = { ...m.defines, DOME_LENS: '' }; m.needsUpdate = true; compile(o, i, m); };
  /** The longer shaders, each built on a stand-in for its material while the picture goes on (as in kit/sharp.js). */
  function build() {
    const mine = building = { twins: [], timer: 0 };
    for (const [m, [o, i]] of under) if (!long(m)) {
      const twin = Object.create(m); Object.defineProperty(twin, '_listeners', { value: {}, writable: true }); twin.defines = { ...m.defines, DOME_LENS: '' };
      compile(o, i, twin); mine.twins.push([m, twin, Object.keys(twin.defines).length]);
    }
    const until = performance.now() + 20000;
    const look = () => {
      if (building !== mine) return;
      const done = ([, twin]) => { const p = renderer.properties.get(twin).currentProgram; return !p || p.isReady(); };
      if (!mine.twins.every(done) && performance.now() < until) { mine.timer = setTimeout(look, 8); return; }
      const anew = mine.twins.some(([m, , n]) => Object.keys(m.defines || {}).length + 1 !== n);      // it took another shader meanwhile
      if (!anew) for (const [m, at] of under) lengthen(m, at);
      cancel(); if (anew) build(); else ready();
    };
    look();
  }
  function cancel() { if (!building) return; const { twins, timer } = building; building = null; clearTimeout(timer); for (const [, t] of twins) t.dispose(); }
  function shorten() { cancel(); if (under) for (const m of under.keys()) if (long(m)) { m.defines = { ...m.defines }; delete m.defines.DOME_LENS; m.needsUpdate = true; } on = false; }
  /** One lamp's table in free moments. It is dropped when another is asked for meanwhile, or the watch is taken off. */
  function slowly(k, key, how) {
    if (coming[k] === key) return; coming[k] = key;
    sliced(traced(...how), () => coming[k] === key, (made) => { if (!made) return; tables[k] = made; has[k] = key; coming[k] = ''; born[k] = performance.now(); come = true; ready(); });
  }
  /** What each lamp's light does under this glass, as far as it is not known yet. passing: the lamps are on their way, and it may be a little behind. */
  function work(lamps, passing) {
    let fresh = come, young = false; come = false; const now = performance.now(), wait = passing && now - last < cost * 8;
    lamps.forEach(({ dir, share, wide, much = 1 }, k) => {
      const w = domeLamp.value[k]; v.set(...dir).transformDirection(inv); const high = Math.asin(v.z) / D;
      if (!(share > 0) || !wide || high < 2) { w.set(0, 0, 1, 0); return; }
      const turn = glass.round && !glass.lens ? 0 : Math.atan2(v.y, v.x), key = `${high.toFixed(passing ? 0 : 1)}|${wide}|${(turn / D).toFixed(0)}|${passing && has[k] ? 'loosely' : ''}`;
      const rise = born[k] ? Math.min(1, Math.max(0.01, (now - born[k]) / FADE)) : 1; w.set(v.x, v.y, v.z, much * rise); young ||= rise < 1;
      if (gently && !frozen && !has[k]) { w.w = 0; slowly(k, key, [glass, high, wide, turn, size, false]); return; }
      coming[k] = '';
      if (key === has[k] || (wait && has[k])) return;
      const t0 = performance.now(); tables[k] = trace(glass, high, wide, turn, key.endsWith('loosely') ? LOOSE : size, key.endsWith('loosely')); has[k] = key; fresh = true; last = performance.now(); cost = last - t0;
    });
    if (young && !rising) rising = setTimeout(() => { rising = 0; ready(); }, 16);      // the picture goes on until it is all there, on a watch that stands still too
    if (!fresh && domeMap.value) return;
    // all of them in one picture, as large as the finest of them
    const n = Math.max(96, ...tables.map((t, k) => (t && domeLamp.value[k].w ? t.n : 0)));
    if (n !== across) { across = n; half = new Uint16Array(n * n * 4); if (domeMap.value) domeMap.value.dispose(); domeMap.value = new THREE.DataTexture(half, n, n, THREE.RGBAFormat, THREE.HalfFloatType); domeMap.value.minFilter = domeMap.value.magFilter = THREE.LinearFilter; outlined = null; }
    if (!glass.round && outlined !== glass) {      // what stands beside it may be lower than its middle, on an arched case, and is not under it
      outlined = glass; const w = WIDE * glass.R, at = (i) => ((i + 0.5) / n * 2 - 1) * w, [is, not] = [1, 0].map(THREE.DataUtils.toHalfFloat);
      for (let y = 0, i = 3; y < n; y++) for (let x = 0; x < n; x++, i += 4) half[i] = glass.low(at(x), at(y)) > -100 ? is : not;
    }
    tables.forEach((t, k) => { if (t) for (let y = 0, i = k; y < n; y++) for (let x = 0; x < n; x++, i += 4) half[i] = THREE.DataUtils.toHalfFloat(t.n === n ? t.data[y * n + x] : between(t.data, t.n, (x + 0.5) / n, (y + 0.5) / n)); });
    domeMap.value.needsUpdate = true;
  }
  return {
    wear(g) { this.bare(); group = g; glass = undefined; if (gently) study(); },
    bare() { shorten(); for (const [m, u] of ties) if (u) Object.assign(u, blank()); ties = new Map(); under = null; group = null; has = ['', '', '']; tables.fill(null); coming = ['', '', '']; born = [0, 0, 0]; clearTimeout(rising); rising = 0; },
    /** Reads the crystal, finds what lies under it and makes one lamp's table, all in free moments: before() then finds it made. done: when it is, or when there is
     *  nothing to make, or the watch was taken off meanwhile. */
    prepare([lamp], done) {
      const mine = group, same = () => !!mine && group === mine;
      soon(() => {
        if (same()) study(); if (!same() || !glass) { done(); return; }
        soon(() => {
          if (!same() || !glass) { done(); return; }
          inv.copy(group.matrixWorld).invert(); const way = new THREE.Vector3(...lamp.dir).transformDirection(inv), high = Math.asin(way.z) / D, turn = glass.round && !glass.lens ? 0 : Math.atan2(way.y, way.x);
          sliced(traced(glass, high, lamp.wide, turn, size, false), () => same() && glass, (made) => { if (made) { tables[0] = made; has[0] = `${high.toFixed(1)}|${lamp.wide}|${(turn / D).toFixed(0)}|`; } done(); });
        });
      });
    },
    /** Instead of before(), while the crystal is off the dial: nothing of it is seen, and all is kept for when it is back. */
    rest() { for (const w of domeLamp.value) w.w = 0; },
    /** Before every frame. lamps: the stage's three in their order, each { dir, share, wide }: the way to it in the scene, how strong it
     *  is, and how many degrees across; or null in a light that is too soft or too even for any of this. */
    before(lamps, passing) {
      if (!lamps || !group) { if (on) shorten(); return; }
      study(); if (!glass) return;
      inv.copy(group.matrixWorld).invert(); camera.updateMatrixWorld(); domeFrom.value.multiplyMatrices(inv, camera.matrixWorld);
      domeSize.value.set(glass.round ? glass.W + 0.4 : -glass.W - 0.4, glass.low(0, 0), glass.dial, WIDE * glass.R);
      work(lamps, passing);
      if (!on) {
        on = true;
        // what has never been drawn takes the longer shader as its first, and the view opens with the one set
        for (const m of under.keys()) if (!long(m) && !renderer.properties.get(m).currentProgram) { m.defines = { ...m.defines, DOME_LENS: '' }; m.needsUpdate = true; }
        if (frozen) for (const [m, at] of under) lengthen(m, at); else if ([...under.keys()].some((m) => !long(m))) build();
      }
      for (const [m, had] of ties) { const u = renderer.properties.get(m).uniforms; if (u && u !== had) { Object.assign(u, given); ties.set(m, u); } }
    },
    /** For the checks: null where the crystal is flat; else how much it falls, and for each lamp the darkest and the brightest it leaves on the dial within 0.9 of the glass. */
    get now() {
      if (!group || !glass) return null;
      return { drop: glass.drop, round: glass.round, flat: !!glass.flat, magnifier: glass.lens ? [glass.lens.x, glass.lens.y] : null, on: on && !building && !coming.some(Boolean), lamps: domeLamp.value.map((w, k) => { if (!w.w || !tables[k]) return null; let a = 9, b = 0; const { n, data } = tables[k], c = WIDE * glass.R / n * 2; for (let i = 0; i < n * n; i++) { const r = Math.hypot((i % n + 0.5) * c - WIDE * glass.R, (Math.floor(i / n) + 0.5) * c - WIDE * glass.R); if (r < 0.9 * glass.W) { a = Math.min(a, data[i]); b = Math.max(b, data[i]); } } return { high: +(Math.asin(w.z) / D).toFixed(1), way: +(Math.atan2(w.x, w.y) / D).toFixed(1), least: +a.toFixed(3), most: +b.toFixed(3) }; }) };
    },
    dispose() { this.bare(); if (domeMap.value) domeMap.value.dispose(); domeMap.value = null; },
  };
}
