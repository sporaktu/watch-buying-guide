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

const D = Math.PI / 180, STEP = 0.1, FINE = 0.05, GRID = 0.07, MANY = 3;
export const SIZE = 320, WIDE = 1.3;                    // the table: cells a side, and how far it reaches, in radii of the crystal. Coarser than this (192) loses the bright line along the lit disc's edge
/** How much sapphire bends light, and acrylic, which is what a crystal is whose material says so (`ior`). */
const SAPPHIRE = 1.77, ACRYLIC = 1.49;
/** A crystal that falls less than this from its middle to 0.85 of its radius is flat, and has no table. In mm. */
export const FLAT = 0.12;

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
export function round({ top, low, bezel, dial, n = SAPPHIRE }) {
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
  const R = out * FINE, W = wall * FINE, topS = slope(top, out), lowS = slope(low, wall), at = (f, r, end) => { const x = Math.min(r / FINE, end - 1e-3), j = x | 0; return f[j] + (f[Math.min(j + 1, end)] - f[j]) * (x - j); };
  return { round: true, R, W, n, bezel, dial, high: top[0], edge: top[out], drop: top[0] - at(top, 0.85 * R, out),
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
  const reach = Math.max(all.max.x, all.max.y, -all.min.x, -all.min.y) + 0.2, clear = corners(glass, toWatch), cuts = [17, 62, 107].map((a) => section(clear, a * D, reach)), ends = cuts.map(({ top }) => { let j = top.length - 1; while (j > 0 && top[j] < -100) j--; return j * FINE; });
  // the dial and what holds the crystal, by what stands highest at some spots within its outline and just past it
  const spot = (r) => (a) => [r * Math.cos(a * D), r * Math.sin(a * D)], R = Math.min(...ends), within = [0.35, 0.5, 0.62].flatMap((k) => [23, 97, 141, 203, 262, 319].map(spot(k * R))), past = [17, 62, 107, 197, 287].map(spot(Math.max(...ends) + 0.35));
  const z = heights(corners(rest.filter((o) => { box.setFromObject(o).applyMatrix4(toWatch); return box.max.z > 1 && box.min.x < reach && box.max.x > -reach && box.min.y < reach && box.max.y > -reach; }), toWatch), [...within, ...past]), middle = (l) => { const k = l.filter((v) => v !== null).sort((x, y) => x - y); return k.length ? k[k.length >> 1] : null; };
  const dial = middle(z.slice(0, within.length)), bezel = middle(z.slice(within.length));
  if (dial === null) return null;
  const given = { bezel: bezel === null ? all.min.z : bezel, dial, n: glass.some((o) => matOf(o).ior === ACRYLIC) ? ACRYLIC : SAPPHIRE }, isRound = Math.max(...ends) - R < 0.35;
  const made = isRound ? round({ ...cuts[0], ...given }) : shaped(clear, { reach, ...given });
  return any || (made.drop >= FLAT && made.high > dial + 0.5) ? made : null;
}

// ---- The light through it ------------------------------------------------------------------------------------------
/** What part is thrown back where light meets the glass: ci is the cosine it comes in at, k the bend from this side to that. */
function thrown(ci, k) { const s2 = k * k * (1 - ci * ci); if (s2 >= 1) return 1; const ct = Math.sqrt(1 - s2), a = (k * ci - ct) / (k * ci + ct), b = (k * ct - ci) / (k * ct + ci); return (a * a + b * b) / 2; }
/** Bends d where it meets a face whose normal n looks back at it. False where all of it is thrown back. */
function bend(d, n, k) { const c = -d.dot(n), q = 1 - k * k * (1 - c * c); if (q < 0) return false; const s = k * c - Math.sqrt(q); d.set(k * d.x + s * n.x, k * d.y + s * n.y, k * d.z + s * n.z); return true; }

const su = new Float32Array(4), sv = new Float32Array(4), spread = (f, w) => { const g = 1 - f; w[0] = g * g * g / 6; w[1] = (3 * f * f * f - 6 * f * f + 4) / 6; w[2] = (3 * g * g * g - 6 * g * g + 4) / 6; w[3] = f * f * f / 6; };
/** What an upright side passes on: it is ground, not polished like the faces, so it scatters most of what meets it and spreads the rest (SPREAD, in mm on the dial).
 *  The faint second arc outside the shade is what gets through. */
const EDGE = 0.4, SPREAD = 0.7, upright = (n) => Math.abs(n.z) < 0.3;
/** How bright the dial is under a light that stands `high` degrees over it and is `wide` degrees across: SIZE × SIZE cells about the
 *  crystal's axis with the light along +x, 1 where a flat pane would leave it as it is. turn: where the light stands, for a crystal that is not round. */
export function trace(c, high, wide, turn = 0, grid = GRID) {
  const h = Math.max(high, 2) * D, Lx = Math.cos(h), Lz = Math.sin(h), W = WIDE * c.R, cell = 2 * W / SIZE, out = new Float32Array(SIZE * SIZE), loose = new Float32Array(SIZE * SIZE), d = new THREE.Vector3(), n = new THREE.Vector3();
  const ct = Math.cos(turn), st = Math.sin(turn), whole = !c.round, X = (x, y) => (whole ? x * ct - y * st : x), Y = (x, y) => (whole ? x * st + y * ct : y), back = (v) => (whole ? v.set(v.x * ct + v.y * st, -v.x * st + v.y * ct, v.z) : v);
  const topAt = (x, y) => c.top(X(x, y), Y(x, y)), lowAt = (x, y) => c.low(X(x, y), Y(x, y)), glassy = (x, y) => (whole ? topAt(x, y) > -100 : Math.hypot(x, y) < c.R);
  // Each ray is named by the spot of the dial it would reach if there were no glass, so that without any every cell gets the same.
  // Each row begins a little further on than the one before, or the rays' rows and the table's make a pattern of their own.
  // The shoulder of a round crystal fans its light out, so the rays stand close there (grid) and, where the dome is calm, only one in MANY each way.
  const many = whole ? 1 : grid > 0.12 ? 1 : MANY, step = whole ? grid * 1.4 : grid, even = 0.6 * step * many;      // even, in mm: smoothed by less than this, the rays show one by one
  for (let y = whole ? -W + step / 2 : step / 2, row = 0; y < W; y += step, row++) for (let col = 0, x = -W - 3 + step * many * ((Math.floor(row / many) * 0.618034) % 1); x < W + 3; x += step, col++) {
    let share = 1;
    if (many > 1) {
      const r = Math.hypot(x + Lx * (c.high - c.dial) / Lz, y) / c.R, k = Math.min(1, Math.max(0, (r - 0.72) / 0.12)), mid = 1 - k * k * (3 - 2 * k);
      share = 1 - mid; if (row % many === 1 && col % many === 1) share += mid * many * many; if (share <= 0) continue;
    }
    let s = (c.high + 0.01 - c.dial) / Lz, px = x + Lx * s, py = y, pz = c.high + 0.01, power = share;
    if (!whole) {
      if (Math.abs(y) >= c.R) continue;
      const side = Math.sqrt(c.R * c.R - y * y); if (px > side) { s = (side - x) / Lx; px = side - 1e-4; pz = c.dial + Lz * s; }
      if (px < -side || pz < c.bezel) continue;
    }
    let wall = !whole && pz < c.edge;
    if (!wall) {
      let t = 0; for (; t < 60; t += STEP) { const z = pz - Lz * STEP, u = px - Lx * STEP; if (glassy(u, py) && z <= topAt(u, py)) { if (whole && !glassy(px, py) && pz - topAt(u, py) < -STEP) t = 99; break; } px = u; pz = z; if (z < c.bezel && !glassy(u, py)) { t = 99; break; } }
      if (t >= 60) continue;      // past it, or stopped by what holds it
      let a = 0, b = STEP; for (let i = 0; i < 7; i++) { const k = (a + b) / 2; if (pz - Lz * k <= topAt(px - Lx * k, py)) b = k; else a = k; }
      px -= Lx * b; pz -= Lz * b;
    }
    d.set(-Lx, 0, -Lz); let side = false;
    if (wall) n.set(px / c.R, py / c.R, 0); else back(c.topN(X(px, py), Y(px, py), n));
    let ci = -d.dot(n); if (ci <= 0.001) continue;
    if (upright(n)) { side = true; power *= EDGE; } power *= 1 - thrown(ci, 1 / c.n); if (!bend(d, n, 1 / c.n)) continue;
    // through the glass to its underside or its inner wall
    let done = false, inner = false;
    for (let t = 0; t < 40; t += STEP) {
      const u = px + d.x * STEP, v = py + d.y * STEP, z = pz + d.z * STEP, low = lowAt(u, v);
      if (low > -100 && z <= low) { inner = !whole && Math.hypot(px, py) > c.W; let a = 0, b = STEP; for (let i = 0; i < 7; i++) { const k = (a + b) / 2, l = lowAt(px + d.x * k, py + d.y * k); if (l > -100 && pz + d.z * k <= l) b = k; else a = k; } px += d.x * b; py += d.y * b; pz += d.z * b; done = true; break; }
      if (!glassy(u, v) || (t > STEP && z > topAt(u, v) + 0.02) || (z < c.bezel && low < -100)) break;
      px = u; py = v; pz = z;
    }
    if (!done) continue;
    if (inner) { const r = Math.hypot(px, py); n.set(px / r, py / r, 0); } else back(c.lowN(X(px, py), Y(px, py), n));
    ci = -d.dot(n); if (ci <= 0.001) continue;
    if (upright(n)) { side = true; power *= EDGE; } power *= 1 - thrown(ci, c.n); if (!bend(d, n, c.n) || d.z > -0.02) continue;
    const t = (pz - c.dial) / -d.z, u = (px + d.x * t + W) / cell - 0.5, v0 = (py + d.y * t + W) / cell - 0.5;
    for (const v of whole ? [v0] : [v0, SIZE - 1 - v0]) {
      const a = Math.floor(u), b = Math.floor(v), to = side ? loose : out; if (!(a > 0 && b > 0 && a < SIZE - 2 && b < SIZE - 2)) continue;
      spread(u - a, su); spread(v - b, sv);      // over four cells a side: over two, the rays' own rows show
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) to[(b + j - 1) * SIZE + a + i - 1] += power * su[i] * sv[j];
    }
  }
  // the light's own width, as far off as the glass is: it widens every edge, more so along the light when that is low
  const over = Math.max(0.3, c.low(0, 0) - c.dial), soft = wide * D * 0.29 * over;
  // A ray that the glass's shoulder has sent off alone lands as a speck, where in truth its light is spread thin: no cell is brighter than the brightest of those half a millimetre off.
  const calm = out.slice(); for (let y = 4; y < SIZE - 4; y++) for (let x = 4; x < SIZE - 4; x++) {
    const i = y * SIZE + x, a = Math.max(out[i - 4], out[i + 4], out[i - 4 * SIZE], out[i + 4 * SIZE], out[i - 3 - 3 * SIZE], out[i + 3 - 3 * SIZE], out[i - 3 + 3 * SIZE], out[i + 3 + 3 * SIZE]); if (out[i] > a) calm[i] = a;
  }
  const along = Math.min(6, soft / (Lz * Lz)), across = Math.min(6, soft / Lz), wider = smear(smear(loose, 1, Math.hypot(along, SPREAD) / cell), SIZE, Math.hypot(across, SPREAD) / cell);
  const seen = smear(smear(calm, 1, Math.max(along, even) / cell), SIZE, Math.max(across, even) / cell);
  // 1 is what a flat pane of the same glass would let through: the lamps are set by eye for a watch whose glass takes nothing.
  const flat = (1 - thrown(Lz, 1 / c.n)) ** 2 * (cell / step) ** 2;
  for (let i = 0; i < seen.length; i++) seen[i] = Math.min(3, (seen[i] + wider[i]) / flat);
  return seen;
}
/** `f` smoothed along its rows (step 1) or its columns (step SIZE), sigma in cells; never less than one cell. */
function smear(f, step, sigma) {
  const s = Math.max(sigma, 1), r = Math.ceil(s * 2.6), w = Array.from({ length: r + 1 }, (_, i) => Math.exp(-i * i / (2 * s * s))), all = w.reduce((a, b, i) => a + (i ? 2 * b : b), 0), out = new Float32Array(f.length), other = step === 1 ? SIZE : 1;
  for (let row = 0; row < SIZE; row++) for (let i = 0; i < SIZE; i++) { let sum = 0; for (let k = -r; k <= r; k++) { const j = Math.max(0, Math.min(SIZE - 1, i + k)); sum += f[row * other + j * step] * w[Math.abs(k)]; } out[row * other + i * step] = sum / all; }
  return out;
}

// ---- In the watch's own shaders --------------------------------------------------------------------------------------
const chunk = THREE.ShaderChunk, INFO = 'getDirectionalLightInfo( directionalLight, directLight );';
chunk.lights_pars_begin += `
#ifdef DOME_LENS
	uniform sampler2D domeMap; uniform mat4 domeFrom;   // the table; from what the eye sees to the watch's own axes
	uniform vec4 domeSize;                              // how wide it is under the glass, how high, the dial's height, half the table's width
	uniform vec4 domeLamp[ 3 ];                         // the way to each lamp in those axes, and whether it has a table
	float domeLens( const in int lamp, const in vec3 seen ) {
		vec4 L = domeLamp[ lamp ];
		if ( L.w == 0.0 ) return 1.0;
		vec3 p = ( domeFrom * vec4( seen, 1.0 ) ).xyz;
		if ( length( p.xy ) > domeSize.x || p.z > domeSize.y || p.z < domeSize.z - 4.0 ) return 1.0;
		p.xy -= L.xy * ( p.z - domeSize.z ) / L.z;        // where its light would have met the dial
		vec2 way = normalize( L.xy + vec2( 1e-6, 0.0 ) );
		return mix( 1.0, texture2D( domeMap, vec2( dot( p.xy, way ), way.x * p.y - way.y * p.x ) / ( 2.0 * domeSize.w ) + 0.5 )[ lamp ], L.w );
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

/** The lens of the watch that is worn. frozen: the clock is held, for pictures: nothing is left for later.
 *  ready: told when its shaders have been built, as a frame must then be drawn. fine: how far apart the rays are, in mm. */
export function makeDome({ renderer, scene, camera, frozen, ready, fine = GRID }) {
  const given = blank(), { domeMap, domeFrom, domeSize, domeLamp } = given, half = new Uint16Array(SIZE * SIZE * 4), inv = new THREE.Matrix4(), v = new THREE.Vector3();
  let group = null, glass, under = null, ties = new Map(), on = false, building = null, cost = 0, last = 0, has = ['', '', ''], tables = [null, null, null];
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
      let is = !!o.isInstancedMesh; const at = o.geometry.attributes.position, e = m4.multiplyMatrices(inv, o.matrixWorld).elements;
      for (let i = 0; i < at.count && !is; i++) { const x = at.getX(i), y = at.getY(i), z = at.getZ(i); is = lies(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); }
      if (is) list.forEach((m, i) => { if (m.isMeshStandardMaterial && !found.has(m)) found.set(m, [o, i]); });
    });
    return found;
  }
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
  /** What each lamp's light does under this glass, as far as it is not known yet. passing: the lamps are on their way, and it may be a little behind. */
  function work(lamps, passing) {
    let fresh = false; const now = performance.now(), wait = passing && now - last < cost * 8;
    lamps.forEach(({ dir, share, wide }, k) => {
      const w = domeLamp.value[k]; v.set(...dir).transformDirection(inv); const high = Math.asin(v.z) / D;
      if (!(share > 0) || !wide || high < 2) { w.set(0, 0, 1, 0); return; }
      const turn = glass.round ? 0 : Math.atan2(v.y, v.x), key = `${high.toFixed(passing ? 0 : 1)}|${wide}|${(turn / D).toFixed(0)}|${passing && has[k] ? 0.14 : fine}`;
      w.set(v.x, v.y, v.z, 1);
      if (key === has[k] || (wait && has[k])) return;
      const t0 = performance.now(); tables[k] = trace(glass, high, wide, turn, Number(key.split('|')[3])); has[k] = key; fresh = true; last = performance.now(); cost = last - t0;
      for (let i = 0, t = tables[k]; i < t.length; i++) half[i * 4 + k] = THREE.DataUtils.toHalfFloat(t[i]);
    });
    if (!domeMap.value) { domeMap.value = new THREE.DataTexture(half, SIZE, SIZE, THREE.RGBAFormat, THREE.HalfFloatType); domeMap.value.minFilter = domeMap.value.magFilter = THREE.LinearFilter; }
    if (fresh) domeMap.value.needsUpdate = true;
  }
  return {
    wear(g) { this.bare(); group = g; glass = undefined; },
    bare() { shorten(); for (const [m, u] of ties) if (u) Object.assign(u, blank()); ties = new Map(); under = null; group = null; has = ['', '', '']; },
    /** Before every frame. lamps: the stage's three in their order, each { dir, share, wide }: the way to it in the scene, how strong it
     *  is, and how many degrees across; or null in a light that is too soft or too even for any of this. */
    before(lamps, passing) {
      if (!lamps || !group) { if (on) shorten(); return; }
      if (glass === undefined) { glass = read(group); if (glass) { under = find(); ties = new Map([...under.keys()].map((m) => [m, null])); } }
      if (!glass) return;
      inv.copy(group.matrixWorld).invert(); camera.updateMatrixWorld(); domeFrom.value.multiplyMatrices(inv, camera.matrixWorld);
      domeSize.value.set(glass.W + 0.4, glass.low(0, 0), glass.dial, WIDE * glass.R);
      work(lamps, passing);
      if (!on) { on = true; if (frozen) for (const [m, at] of under) lengthen(m, at); else build(); }
      for (const [m, had] of ties) { const u = renderer.properties.get(m).uniforms; if (u && u !== had) { Object.assign(u, given); ties.set(m, u); } }
    },
    /** For the checks: null where the crystal is flat; else how much it falls, and for each lamp the darkest and the brightest it leaves on the dial within 0.9 of the glass. */
    get now() {
      if (!group || !glass) return null;
      return { drop: glass.drop, round: glass.round, on: on && !building, lamps: domeLamp.value.map((w, k) => { if (!w.w || !tables[k]) return null; let a = 9, b = 0; const c = WIDE * glass.R / SIZE * 2; for (let i = 0; i < SIZE * SIZE; i++) { const r = Math.hypot((i % SIZE + 0.5) * c - WIDE * glass.R, (Math.floor(i / SIZE) + 0.5) * c - WIDE * glass.R); if (r < 0.9 * glass.W) { a = Math.min(a, tables[k][i]); b = Math.max(b, tables[k][i]); } } return { high: +(Math.asin(w.z) / D).toFixed(1), way: +(Math.atan2(w.x, w.y) / D).toFixed(1), least: +a.toFixed(3), most: +b.toFixed(3) }; }) };
    },
    dispose() { this.bare(); if (domeMap.value) domeMap.value.dispose(); domeMap.value = null; },
  };
}
