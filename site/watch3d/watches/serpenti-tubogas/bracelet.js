// The Tubogas bracelet: the steel ring behind the neck, two strips wound round the tube side by side, the pin that holds them, and
// the rounded end. All of it is drawn flat (u across, s along, v out from the wrist) and bent by the kit's coil, which also lays it
// round the arm. band.js has its measurements.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge } from '../../kit/geo.js';
import { coilMesh } from '../../kit/coil.js';
import { BANDS, RIB } from './band.js';

const { PI, cos, sin, min, max, sqrt } = Math;
const FACE = 12, BEND = 4, SIDE = 3, ROUND = 2 * (FACE + SIDE) + 4 * BEND;        // points round the tube

/** The tube's cross-section, w wide and h thick, `out` mm larger all round: point j of ROUND, from the elbow side of the outer face
 *  over to the hand side, down, and back along the inner face. Returns [u, v, share of the way round]. */
function section(j, w, h, out, r = RIB.round) {
  const a = w / 2 + out, b = h / 2 + out, drop = RIB.crown * w; r = min(r + out, b - drop * 0.8 - 0.05);
  const face = (x) => b - drop * (x / a) * (x / a), edge = a - r, low = face(edge), len = 2 * edge, q = PI * r / 2, side = 2 * (low - r), all = 2 * (len + side) + 4 * q;
  let k = ((j % ROUND) + ROUND) % ROUND, s = 0; const flip = k >= ROUND / 2; if (flip) { k -= ROUND / 2; s = all / 2; }
  let u, v;
  if (k <= FACE) { const t = k / FACE; u = edge - len * t; v = face(u); s += len * t; }
  else if (k <= FACE + BEND) { const t = (k - FACE) / BEND, f = t * PI / 2; u = -edge - r * sin(f); v = low - r + r * cos(f); s += len + q * t; }
  else if (k <= FACE + BEND + SIDE) { const t = (k - FACE - BEND) / SIDE; u = -a; v = (low - r) * (1 - 2 * t); s += len + q + side * t; }
  else { const t = (k - FACE - BEND - SIDE) / BEND, f = t * PI / 2; u = -edge - r * cos(f); v = -(low - r) - r * sin(f); s += len + q + side + q * t; }
  return flip ? [-u, -v, s / all] : [u, v, s / all];
}

// One rib from the watch's side to the tail's, [share of the pitch, height]: a quick rounded rise, the flat, the step down to a ledge.
const S = RIB.step, F = RIB.flat;
const PROFILE = [[0, -S], [0.012, -S + 0.1], [0.03, -0.15], [0.06, -0.06], [0.1, -0.016], [0.16, 0], [F - 0.06, 0], [F - 0.025, -0.016], [F - 0.008, -0.05], [F, -0.11], [F + 0.004, -S + 0.06], [F + 0.02, -S], [1, -S]];
const shadeOf = (h) => 0.34 + 0.66 * min(1, max(0, (h + S) / S)) ** 0.8;

/** One strip, wound from the ring to the end: `lead` mm behind the ring its first lap starts. */
function strip(band, lead, from, to) {
  const P = RIB.pitch, first = Math.floor((from - lead) / (2 * P)) - 1, laps = Math.ceil((to - lead) / (2 * P)) + 1 - first, cols = laps * ROUND + 1;
  const at = (i, j, out) => {
    const lap = first + Math.floor(j / ROUND), k = j % ROUND, [t, h] = PROFILE[i], base = min(to, max(from, lead + P * (2 * lap + 1))), w = band.widthAt(base);
    const turn = section(k, w, band.thickAt(base), 0)[2], raw = lead + P * (2 * (lap + turn) + t), s = min(to, max(from, raw)), p = section(k, band.widthAt(s), band.thickAt(s), h);
    out[0] = p[0]; out[1] = s; out[2] = p[1];
  };
  const g = gridGeo(PROFILE.length, cols, at, null, { flip: false, color: (i, j, out) => { out[0] = out[1] = out[2] = shadeOf(PROFILE[i][1]); } });
  return trimmed(g);
}

/** Without the triangles that have no area: a strip is cut square at both ends, and what lies beyond is pressed flat there. */
function trimmed(g) {
  const p = g.getAttribute('position'), q = g.index.array, keep = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < q.length; i += 3) { a.fromBufferAttribute(p, q[i]); b.fromBufferAttribute(p, q[i + 1]).sub(a); c.fromBufferAttribute(p, q[i + 2]).sub(a); if (b.cross(c).lengthSq() > 1e-10) keep.push(q[i], q[i + 1], q[i + 2]); }
  g.setIndex(keep); return g;
}

/** A sleeve round the tube with rounded lips: from s0 to s1, `up` mm over the ribs, open to the inside. */
function sleeve(band, s0, s1, up) {
  const lip = 0.16, run = [[s0, up - 0.5], [s0, up - lip], [s0 + 0.05, up - 0.05], [s0 + lip, up], [(s0 + s1) / 2, up], [s1 - lip, up], [s1 - 0.05, up - 0.05], [s1, up - lip], [s1, up - 0.5]];
  return gridGeo(run.length, ROUND, (i, j, out) => { const [s, h] = run[i], p = section(j, band.widthAt(s), band.thickAt(s), h); out[0] = p[0]; out[1] = s; out[2] = p[1]; }, null, { closedJ: true, color: (i, j, out) => { out[0] = out[1] = out[2] = run[i][1] < up - lip ? 0.4 : 1; } });
}

/** The rounded end: a tongue as wide as the band that closes in a half round. On its inner face it lies over a base piece, and its
 *  edge runs slantwise there. */
function tail(band) {
  const L = band.length, s0 = L - RIB.tail, w = band.widthAt(s0), h = band.thickAt(s0), N = 26, up = 0.12;
  const round = (q) => { const t = max(0, (q - 0.45) / 0.55), c = sqrt(max(0, 1 - t * t)); return [w * (0.02 + 0.98 * c) + 2 * up, (h * (1 - 0.22 * q) + 2 * up) * (0.08 + 0.92 * c ** 0.45)]; };
  const share = (i) => { const t = i / N; return t < 0.4 ? 0.45 * t / 0.4 : 0.45 + 0.55 * sin((t - 0.4) / 0.6 * PI / 2); };
  const startOf = (j) => { const [u, v] = section(j, w, h, 0); return v < 0 ? s0 + min(1, max(0, -v / (h / 2) * 1.6 - 0.6)) * (0.9 + 0.41 * (w / 2 - u)) : s0; };
  const tongue = gridGeo(N + 3, ROUND, (i, j, out) => {
    const q = share(max(0, i - 2)), from = startOf(j), s = i < 2 ? from : from + (L - from) * q, [a, b] = round((s - s0) / RIB.tail);
    const p = section(j, a, b, i === 0 ? -0.35 : i === 1 ? -0.05 : 0, 1.25 * min(1, b / h)); out[0] = p[0]; out[1] = s + (i === 1 ? 0 : i === 2 ? 0.05 : 0); out[2] = p[1];
  }, null, { closedJ: true, color: (i, j, out) => { out[0] = out[1] = out[2] = i === 0 ? 0.4 : 1; } });
  const base = gridGeo(5, ROUND, (i, j, out) => { const s = s0 + 1.25 * i, p = section(j, w, h, i ? -0.06 : -0.4); out[0] = p[0]; out[1] = s; out[2] = p[1]; }, null, { closedJ: true, color: (i, j, out) => { out[0] = out[1] = out[2] = 1; } });
  return merge([tongue, base]);
}

/** The head of the pin beside the first rib, on the hand's side. */
function pin(band) {
  const s = 3.75, v = -1.35, x = -band.widthAt(s) / 2, R = [[0.42, 0.1], [0.42, 0.02], [0.37, -0.05], [0.2, -0.08], [0, -0.085]];
  return gridGeo(R.length, 20, (i, j, out) => { const f = j / 20 * 2 * PI; out[0] = x + R[i][1]; out[1] = s + R[i][0] * cos(f); out[2] = v + R[i][0] * sin(f); }, null, { closedJ: true, color: (i, j, out) => { out[0] = out[1] = out[2] = i ? 1 : 0.4; } });
}

/** coil: 'single' or 'double'. trim: the metal of the first strip; the ring, the second strip and the end are steel. */
function buildBracelet({ model, steel, trim, report }) {
  const wraps = model && model.coil === 'double' ? 2 : 1, band = BANDS[wraps](), group = new THREE.Group(), P = RIB.pitch, end = band.length - RIB.tail;
  group.name = 'bracelet';
  const add = (g, m, name) => { const o = coilMesh(g, band, m, name); group.add(o); return o; };
  add(strip(band, RIB.cap - P, RIB.cap - 0.35, end + 0.35), (trim ? trim(model) : steel).coil, 'strip one');
  add(strip(band, RIB.cap, RIB.cap - 0.35, end + 0.35), steel.coil, 'strip two');
  add(merge([sleeve(band, 0, RIB.cap, 0.1), tail(band), pin(band)]), steel.coil, 'ring and end');
  report.bracelet = { coil: true, wraps, length: band.length, ribs: Math.round((end - RIB.cap) / P), clasp: 'none: a sprung coil' };
  return { group };
}
export default { buildBracelet };
