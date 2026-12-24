// The 5172G's fluted crown with the Calatrava cross in relief on its end, and its two round pump pushers, whose ends are cut in thirty rays.
// Lengths run along each part's own axis from the middle of the watch. Everything is relief: flutes, cross and rays have their own normals.
import * as THREE from '../../vendor/three.module.js';
import { sheet, refine, score, mirror, join, geometry, outline, curve, unit, cross, pusherAxis, CASE } from './case.js';

const mix = (a, b, t) => a + (b - a) * t, span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)), TAU = 2 * Math.PI;
/** NOT IN DIMS, or put right here: read off the maker's front picture (74.1 px a mm) and its 3 o'clock picture with the perspective taken out. */
export const CROWN = {
  teeth: 22, tip: 2.93, root: 2.68, from: 19.75, to: 22.36, face: 2.42, top: 22.5,      // front: 2.92 either side of the axis, 19.75 to 22.4, the end's crown at 22.61 with the cross on it
  relief: 0.075, px: 258,                                                             // [E] height of the cross; its picture's pixels a mm
};
export const PUSH = { stem: 1.42, cap: 1.97, inner: 21.31, edge: 23.75, rim: 24.1, disc: 1.68, rays: 30, dot: 0.2, tip: 24.5 };   // front picture; the rays counted on maker-001-crown-01 and the 3 o'clock picture

/** A grid of points turned into a surface with normals from its own slopes; it closes on itself along j. */
function grid(rows) {
  const n = rows[0].length, m = rows.length, less = (a, b) => a.map((c, k) => c - b[k]);
  return sheet(rows.map((row, i) => row.map((p, j) => { const a = less(row[(j + 1) % n], row[(j + n - 1) % n]), b = less(rows[Math.min(m - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]); return [p, cross(a, b)]; })), true);
}
const round = (line, n) => sheet(line.map(([r, z, nr, nz]) => span(0, TAU, n).slice(0, n).map((a) => [[r * Math.cos(a), r * Math.sin(a), z], [nr * Math.cos(a), nr * Math.sin(a), nz]])), true);

// The cross, off maker-001-lugs-01: one arm's right half in that picture's pixels from the cross's middle (across, along); the rest is its mirror.
// The band runs between an outer line and, in each quarter, a sunk panel; the two meet at the quarter's diagonal.
const ARM = [[137, 137], [138, 155], [147, 176], [163, 205], [184, 232], [199, 266], [202, 303], [191, 344], [167, 382], [133, 410], [100, 420], [68, 414], [44, 399]], FLEUR = [[44, 399], [37, 420], [44, 444], [54, 470], [48, 498], [28, 524], [0, 552]];
const PANEL = [[27, 27], [29, 90], [31, 170], [34, 250], [40, 300], [56, 333], [82, 344], [108, 335], [124, 311], [127, 276], [116, 240], [105, 210], [104, 184], [112, 158], [128, 133]];
const mm = (l) => l.map(([x, y]) => [x / CROWN.px, y / CROWN.px]), swap = (l) => l.map(([x, y]) => [y, x]);
function segments() {
  const half = [...curve(mm(ARM), false, 0.05), ...curve(mm(FLEUR), false, 0.04)], panel = curve(mm(PANEL), false, 0.05), out = [], pan = [];
  const lines = (l, to) => { for (let i = 0; i + 1 < l.length; i++) if (Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]) > 1e-6) to.push([...l[i], ...l[i + 1]]); };
  lines(half, out); lines(swap(half), out); lines([...panel, ...swap(panel).reverse()], pan); return { out, pan };       // one quarter, x and y positive
}
/** Distance to a closed quarter outline and whether the point lies inside it (the outer line is closed along the two axes). */
function side(list, x, y, axes) {
  let d = 1e9, wind = 0;
  for (const [a, b, c, e] of list) { const p = c - a, q = e - b, t = Math.min(1, Math.max(0, ((x - a) * p + (y - b) * q) / (p * p + q * q))), l = (x - a - p * t) ** 2 + (y - b - q * t) ** 2; if (l < d) d = l; if ((b > y) !== (e > y) && x < a + (y - b) / (e - b) * p) wind ^= 1; }
  return [Math.sqrt(d), axes ? 0 : wind];
}

function crownEnd() {
  const { out, pan } = segments();
  // inside the outer line: along the ray from the middle the line is crossed an odd number of times further out
  const inside = (x, y) => { let n = 0; const l = Math.hypot(x, y) || 1e-9, ux = x / l, uy = y / l; for (const [a, b, c, e] of out) { const s = a * uy - b * ux, t = c * uy - e * ux; if ((s > 0) === (t > 0)) continue; const h = s / (s - t); if ((a + (c - a) * h) * ux + (b + (e - b) * h) * uy > l) n ^= 1; } return n; };
  const edge = (x, y) => { x = Math.abs(x) + 1e-7; y = Math.abs(y) + 2e-7; const o = side(out, x, y, true)[0], [p, sunk] = side(pan, x, y); return Math.min(inside(x, y) ? o : -o, sunk ? -p : p); };
  const lift = (e) => { const t = Math.min(1, Math.max(0, (e + 0.012) / 0.085)); return CROWN.relief * Math.sin(t * Math.PI / 2) ** 1.3; };
  const dome = (r) => CROWN.top - (CROWN.top - CROWN.to - 0.02) * (r / CROWN.face) ** 2, z = (x, y) => dome(Math.hypot(x, y)) + lift(edge(x, y));
  const place = (p) => { const [x, y] = p, h = 0.008; return [[x, y, z(x, y)], unit([-(z(x + h, y) - z(x - h, y)) / (2 * h), -(z(x, y + h) - z(x, y - h)) / (2 * h), 1])]; };
  const flat = sheet([0.0001, 0.2, 0.45, 0.7, 0.95, 1.2, 1.45, 1.7, 1.95, 2.18, CROWN.face].map((r) => span(0, TAU / 4, 18).map((a) => place([r * Math.cos(a), r * Math.sin(a), 0]))));      // one quarter; the rest is its mirror
  let m = refine(flat, (p) => Math.max(0.085, (Math.abs(edge(p[0], p[1]) - 0.03) - 0.03) * 1.8), (p) => place(p), 5);
  m = score(m, (p) => edge(p[0], p[1]), [-0.03, 0.005, 0.035, 0.09]); m = { v: m.v.map(([p]) => place(p)), t: m.t }; return join([m, mirror(m, -1, 1), mirror(m, 1, -1), mirror(m, -1, -1)]);
}

/** The fluted body: 22 rounded ridges with a small flat in each valley, the flanks nearly straight. */
function flutes() {
  const n = CROWN.teeth, stops = [0, 0.035, 0.08, 0.16, 0.26, 0.35, 0.41, 0.46], fan = [];
  for (let k = 0; k < n; k++) for (const s of [...stops.slice(1).reverse().map((q) => -q), ...stops]) fan.push([(k + s) / n * TAU, s]);
  const blunt = (x, e) => Math.sqrt(x * x + e * e) - e, reach = (s) => { const t = Math.abs(s) * 2, h = blunt(t, 0.05) / 0.84; return CROWN.tip - (CROWN.tip - CROWN.root) * (1 - Math.log(1 + Math.exp((1 - h) * 14)) / 14); };
  const { from, to } = CROWN, rows = [];
  const ring = (z, less) => rows.push(fan.map(([a, s]) => { const full = reach(s), r = Math.min(full, CROWN.tip - less) - 0.0; return [r * Math.cos(a), r * Math.sin(a), z]; }));
  // the inner end is hollowed at 45 degrees, so the ridges run on further than the valleys
  rows.push(fan.map(([a]) => [1.85 * Math.cos(a), 1.85 * Math.sin(a), from + 0.95])); rows.push(fan.map(([a, s]) => { const r = reach(s) - 0.03; return [r * Math.cos(a), r * Math.sin(a), from + (CROWN.tip - r)]; }));
  for (const t of [0.02, 0.05, 0.4]) rows.push(fan.map(([a, s]) => { const r = reach(s) - (t < 0.03 ? 0.008 : 0); return [r * Math.cos(a), r * Math.sin(a), from + (CROWN.tip - r) + t]; }));
  ring(to - 0.5, 0); ring(to - 0.09, 0);
  for (const a of [0.25, 0.5, 0.75, 1]) rows.push(fan.map(([b, s]) => { const f = reach(s), r = f - 0.09 * (1 - Math.cos(a * Math.PI / 2)); return [r * Math.cos(b), r * Math.sin(b), to - 0.09 + 0.09 * Math.sin(a * Math.PI / 2)]; }));
  for (const [r, z] of [[CROWN.face, to + 0.019], [CROWN.face - 0.12, to + 0.012]]) rows.push(fan.map(([b]) => [r * Math.cos(b), r * Math.sin(b), z])); return grid(rows);
}

/** A pusher's cap end: thirty pleats rising to a polished dot, their outer ends rolled down inside the rim. */
function rays() {
  const { rays: n, disc, dot: d, tip, rim } = PUSH, fan = []; for (let k = 0; k < n; k++) for (const s of [-0.5, -0.43, -0.28, -0.08, 0, 0.08, 0.28, 0.43]) fan.push([(k + s) / n * TAU, s]);
  const foot = rim + 0.0, slope = (tip - 0.09 - foot) / (disc - d), pleat = (s) => { const t = Math.abs(s) * 2, e = 0.09; return 1 - (Math.sqrt(t * t + e * e) - e); };
  const rows = [disc, disc - 0.03, disc - 0.07, disc - 0.13, 1.35, 1.1, 0.85, 0.6, 0.42, 0.3, 0.23].map((r) => fan.map(([a, s]) => { const end = Math.min(1, (disc - r) / 0.13), deep = 0.155 * Math.min(1, r / disc) * Math.sin(end * Math.PI / 2) * Math.min(1, Math.max(0, (r - 0.23) / 0.15)); return [r * Math.cos(a), r * Math.sin(a), foot + (disc - r) * slope - 0.05 * (1 - end) ** 2 + deep * (pleat(s) - 0.55)]; }));
  const dot = outline([[0, tip], [d * 0.55, tip - 0.015, 0.2], [d + 0.04, tip - 0.1]], 6).map(([r, z, a, b]) => [Math.max(r, 1e-4), z, a, b]);
  return join([grid(rows), round(dot, 40)]);
}

export async function buildCrown({ F, report }) {
  const group = new THREE.Group(), pushers = {}, own = []; group.name = 'crown';
  const add = (to, name, m) => { const g = geometry(m), o = new THREE.Mesh(g, F.gold); o.name = name; o.receiveShadow = true;   // no shadow of its own: the lamp stands on the far side of the watch
     own.push(g); to.add(o); return o; };
  const toward = (g, at, dir, up = [0, 0, 1]) => { const z = new THREE.Vector3(...dir), y = new THREE.Vector3(...up), x = new THREE.Vector3().crossVectors(y, z); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.position.set(...at); };

  const crown = new THREE.Group(), turn = new THREE.Group(); toward(crown, [0, 0, CASE.crownZ], [1, 0, 0]); crown.userData.moving = turn; crown.add(turn); group.add(crown);
  add(turn, 'crown-body', [flutes(), crownEnd(), round(outline([[1.9, 20.6], [1.9, 19.2]]), 40)]);

  const p = PUSH, cap = outline([[p.disc - 0.02, p.rim - 0.07], [p.disc + 0.02, p.rim, 0.012], [p.cap - 0.14, p.rim - 0.02, 0.1], [p.cap, p.edge, 0.3], [p.cap, p.inner + 0.03, 0.1], [p.stem + 0.2, p.inner - 0.1, 0.12], [p.stem, p.inner - 0.32, 0.15], [p.stem, 19.5]], 5);
  const body = join([round(cap, 60), rays()]), shape = geometry(body); own.push(shape);
  for (const [key, k] of [['start', 1], ['reset', -1]]) {
    const g = new THREE.Group(), moving = new THREE.Group(), axis = pusherAxis(k); toward(g, axis.at, axis.dir); g.userData.moving = moving; g.add(moving); group.add(g); pushers[key] = g;
    const o = new THREE.Mesh(shape, F.gold); o.name = `pusher-${key}`; o.castShadow = o.receiveShadow = true; moving.add(o);
  }
  if (report && Math.abs(new THREE.Box3().setFromObject(crown).max.x - 22.6) > 0.1) report.warnings.push('crown: does not end where the maker\'s picture has it');
  return { group, pushers, dispose: () => own.forEach((g) => g.dispose()) };
}
