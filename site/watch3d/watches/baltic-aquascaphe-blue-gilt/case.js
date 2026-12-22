// The mid-case: a 38 mm drum that runs out into four lugs, tops and undersides brushed slantwise, flanks brushed along the
// case, a hair-thin bright break on every edge, lug holes drilled right through, the round step the bezel sits on, and the crown.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, gridGeo, lathe, merge, polyNormals, rng } from '../../kit/geo.js';
import { domed, plate } from '../../kit/finishes.js';
import { mmCanvas } from '../../kit/type.js';
import { D, edgeZ, flankX, underZ } from './dims.js';
import { lit } from './finish.js';
import { crownB } from './glyphs.js';
import { alike, buffer, canvasTexture, circle, laid, part } from './shapes.js';

// this part only: all read off maker/side.png (16.65 px/mm) unless said otherwise
const LOW = 0.3;                                   // the flank's lower edge stands this high at 3 and runs down to the lugs' underside by y = 16
const RING = { r: 18.72, z: 4.33, wall: 18.98, seat: 3.35 };   // the lower, wider step seen between the lugs; its seat is hidden by the end link
const TURN = { r0: 17.75, r1: 18.7, z: -0.1 };     // the turned ring under the case, round the screwed back (maker/back.png)
const B = { h: 2.95, narrow: 0.83, right: 0.2 };   // the crown's B: 1.85 wide for 3.0 high, a little to the right of the middle
// the crown's outer end on maker/front-beads-of-rice.png (26 px/mm), counted back from its tip: the teeth stand full to 1.04 short of it and
// run to points on a smooth ring that rounds off from radius 3.15 at 0.85 short to 2.75 at 0.45; the grained disc sits in it, slightly domed
const END = { tooth: 1.04, tip: 0.78, r: 3.1, disc: 0.28 };
const IN = 18.3, DRILL = 19, SLOT_IN = Math.sqrt(IN ** 2 - D.slotX ** 2), TIP = 23.5, HAIR = 0.08, SLOT_HAIR = 0.06, RIM = 0.07;

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
/** The outline's slope, taken over 2.4 mm: the table's small kinks would show as creases in the brushing. */
const slope = (y) => { const a = Math.max(-TIP, y - 1.2), b = Math.min(TIP, y + 1.2); return (flankX(b) - flankX(a)) / (b - a); };
const low = (y) => underZ(y) + LOW * (1 - smooth((Math.abs(y) - 9) / 7));

/** The case seen from 3 o'clock, anticlockwise with 12 to the right: [{ y, z, n, c, lean, top }]. c is how far the edge is broken
 *  there, lean how much of the tops' rise toward the middle counts (none where the lug's end turns under). */
function profile() {
  const along = (f, a, b, step) => {               // even steps along the line, so that the curled end is cut as fine as it is steep
    const N = 600, L = [0]; for (let i = 1; i <= N; i++) { const p = a + (b - a) * (i - 1) / N, q = a + (b - a) * i / N; L.push(L[i - 1] + Math.hypot(q - p, f(q) - f(p))); }
    const n = Math.max(1, Math.round(L[N] / step)), out = []; let k = 0;
    for (let i = 0; i < n; i++) { while (L[k + 1] < L[N] * i / n) k++; const y = a + (b - a) * k / N; out.push([y, f(y)]); }
    return out;
  };
  // as far as the drilled ends the upper and lower lines step alike, so that the flank is a plain grid between them
  const even = (f) => [[0, SLOT_IN, 20], [SLOT_IN, DRILL, 5]].flatMap(([a, b, n]) => Array.from({ length: n }, (_, i) => a + (b - a) * i / n)).map(y => [y, f(y)]);
  const half = [
    ...[...even(low), ...along(low, DRILL, 23.3, 0.7)].map(p => [...p, 0, false]),
    [23.36, -1.42, 0, true], [23.45, -1.375, 0.4, true], [23.49, -1.29, 0.75, true],
    ...[[TIP, edgeZ(TIP)], ...along(edgeZ, DRILL, TIP, 0.24).reverse(), ...even(edgeZ).reverse()].map(p => [...p, 1, true]),
  ];
  const back = half.slice(1, -1).reverse().map(([y, z, l, t]) => [-y, z, l, t]), all = [...half, ...back], nor = polyNormals(all);
  return all.map(([y, z, lean, top], i) => ({
    y, z, n: nor[i], lean, top,
    c: HAIR + (top && z > -1.25 ? 0.13 * smooth((Math.abs(y) - 22) / 0.8) * smooth((z + 1.2) / 0.3) : 0),      // the lug's end is rounded a little more
  }));
}

/** Slantwise brushing, mirrored from lug to lug: 45 degrees, as measured on the front and the back (38 to 47). */
const slant = (g) => {
  const p = g.attributes.position, u = g.attributes.uv, k = 1 / (BRUSH_TILE * Math.SQRT2);
  for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)), y = Math.abs(p.getY(i)); u.setXY(i, (x - y) * k, (x + y) * k); }
  return g;
};
/** From a crown drawn along +Z to one that points at 3: its x is the watch's +y, its y the watch's +z. */
const TO_X = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
const alongX = (g, y, z) => g.applyMatrix4(TO_X.clone().setPosition(0, y, z));

function midCase() {
  const tops = [], satin = [], bright = [], holes = [], P = profile(), n = P.length;
  const first = P.findIndex(p => p.top), last = n - 1 - [...P].reverse().findIndex(p => p.top);
  const upper = P.slice(first, last + 1), under = [...P.slice(last), ...P.slice(0, first + 1)];
  const inner = (y) => (Math.abs(y) < SLOT_IN - 1e-6 ? Math.sqrt(IN ** 2 - y * y) : D.slotX + SLOT_HAIR);
  const rise = (p, x) => D.topLean * p.lean * (flankX(p.y) - x);

  for (const s of [1, -1]) {
    // tops and undersides: rows along the profile, columns from the slot (or from inside the step) out to the edge
    const sheet = (rows, cols, flip) => slant(gridGeo(rows.length, cols + 1, (i, j, o) => {
      const p = rows[i], a = inner(p.y), x = a + (flankX(p.y) - p.c - a) * j / cols;
      o[0] = s * x; o[1] = p.y; o[2] = p.z + rise(p, x);
    }, (i, j, o) => { o[0] = o[1] = 0; }, { flip }));
    tops.push(sheet(upper, 5, s < 0)); satin.push(sheet(under, 4, s < 0));

    // the flank, drilled at both ends, and the break round it
    const face = (y) => unit([s, -slope(y), 0]);
    const cut = (list) => list.map(p => [p.y - p.n[0] * p.c, p.z - p.n[1] * p.c]), mid = (p) => Math.abs(p.y) < DRILL + 1e-6, by = (a, b) => a[0] - b[0];
    const lo = cut(P.filter(p => !p.top && mid(p))).sort(by), hi = cut(P.filter(p => p.top && mid(p))).sort(by);
    satin.push(gridGeo(lo.length, 2, (i, j, o) => { const [y, z] = (j ? hi : lo)[i]; o[0] = s * flankX(y); o[1] = y; o[2] = z; }, (i, j, o) => { const [y, z] = (j ? hi : lo)[i]; o[0] = y / BRUSH_TILE; o[1] = z / BRUSH_TILE; }, { flip: s < 0 }));
    { const g = satin.at(-1), a = g.attributes; for (let i = 0; i < a.position.count; i++) a.normal.setXYZ(i, ...face(a.position.getY(i))); }
    for (const q of [1, -1]) satin.push(laid(cut(P.filter(p => q * p.y >= DRILL - 1e-6)), [circle(D.holeR + RIM, 36, q * D.barY, D.barZ)], (y, z) => [s * flankX(y), y, z, ...face(y)], { max: 0.9, grain: 'x', down: s < 0 }));
    const strip = (rows, side, x0, c, closed) => {            // a quarter round from a wall (side: which way it faces) to the sheet beside it
      const K = 3, V = [];
      for (const p of rows) for (let k = 0; k <= K; k++) {
        const f = k / K * 90 * DEG, co = Math.cos(f), si = Math.sin(f), w = c(p), y = p.y - p.n[0] * w * (1 - co), X = x0(y), x = X - side * w * (1 - si);
        const wall = side > 0 ? face(y) : [-s, 0, 0], flat = unit([s * D.topLean * p.lean * p.n[1], p.n[0], p.n[1]]);
        V.push([s * x, y, p.z - p.n[1] * w * (1 - co) + rise(p, x), ...unit(flat.map((v, i) => v * co + wall[i] * si))]);
      }
      const A = [], N = [], U = [], m = rows.length, put = (v) => { A.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); U.push(v[1] / BRUSH_TILE, v[2] / BRUSH_TILE); };
      for (let i = 0; i < (closed ? m : m - 1); i++) for (let k = 0; k < K; k++) {
        const a = V[i * (K + 1) + k], b = V[((i + 1) % m) * (K + 1) + k], d = V[i * (K + 1) + k + 1], e = V[((i + 1) % m) * (K + 1) + k + 1];
        for (const t of [[a, b, e], [a, e, d]]) facing(t).forEach(put);
      }
      bright.push(buffer(A, N, U));
    };
    strip(P, 1, flankX, p => p.c, true);

    for (const q of [1, -1]) {
      // the slot's inner face
      const rows = P.filter(p => q * p.y >= SLOT_IN - 1e-6);
      const wall = rows.map(p => [p.y - p.n[0] * SLOT_HAIR, p.z - p.n[1] * SLOT_HAIR + rise(p, D.slotX)]);
      satin.push(laid(wall, [circle(D.holeR + RIM, 36, q * D.barY, D.barZ)], (y, z) => [s * D.slotX, y, z, -s, 0, 0], { max: 1.2, grain: 'x', down: s > 0 }));
      strip(rows, -1, () => D.slotX, () => SLOT_HAIR, false);
      // the hole: a bright rim at both mouths, dark steel between
      const ring = (list, shade) => {
        const at = (i, j, o) => { const a = TAU * j / 36, [r, x] = list[i], y = q * D.barY + r * Math.cos(a), z = D.barZ + r * Math.sin(a); o[0] = s * (x < 0 ? flankX(y) + x + 1 : x); o[1] = y; o[2] = z; };
        return gridGeo(list.length, 36, at, (i, j, o) => { o[0] = j / 36; o[1] = i; }, { closedJ: true, flip: s > 0, color: shade ? (i, j, o) => { o[0] = o[1] = o[2] = shade[i]; } : null });
      };
      // list: [radius, x], where x below 0 counts from the flank's face (-1 is the face itself)
      bright.push(ring([[D.holeR + RIM, -1], [D.holeR, -1 - RIM]]), ring([[D.holeR, D.slotX + RIM], [D.holeR + RIM, D.slotX]]));
      holes.push(ring([[D.holeR, -1 - RIM], [D.holeR, -1.35], [D.holeR, 11.3], [D.holeR, 10.5], [D.holeR, D.slotX + RIM]], [0.8, 0.35, 0.12, 0.25, 0.7]));
      // the round corner where the slot meets the case
      const R = D.slotR, cx = D.slotX - R, cy = Math.sqrt((RING.wall + R) ** 2 - cx * cx), a1 = Math.atan2(-cy, -cx), nc = 7;
      const cp = Array.from({ length: nc + 1 }, (_, i) => { const a = a1 * i / nc; return [cx + R * Math.cos(a), cy + R * Math.sin(a), Math.cos(a), Math.sin(a)]; });
      const topAt = (y) => edgeZ(y) + D.topLean * (flankX(y) - D.slotX) - 0.04, A = [], N = [], U = [];
      const put = (v) => { A.push(v[0] * s, v[1] * q, v[2]); N.push(v[3] * s, v[4] * q, v[5]); U.push((v[0] - v[1]) / 12.7, v[2] / BRUSH_TILE); };
      const X1 = D.slotX + 0.02, corner = [X1, Math.sqrt((RING.wall - 0.1) ** 2 - X1 * X1)], end = cp.at(-1);
      for (let i = 0; i < nc; i++) {
        const [a, b] = [cp[i], cp[i + 1]], za = topAt(a[1]), zb = topAt(b[1]), la = low(a[1]) + 0.01, lb = low(b[1]) + 0.01, na = [-a[2], -a[3], 0], nb = [-b[2], -b[3], 0], flip = s * q < 0;
        for (const t of [[[a[0], a[1], la, ...na], [b[0], b[1], lb, ...nb], [b[0], b[1], zb, ...nb]], [[a[0], a[1], la, ...na], [b[0], b[1], zb, ...nb], [a[0], a[1], za, ...na]],
          [[a[0], a[1], za, 0, 0, 1], [b[0], b[1], zb, 0, 0, 1], [...corner, za, 0, 0, 1]], [[a[0], a[1], la, 0, 0, -1], [b[0], b[1], lb, 0, 0, -1], [...corner, la, 0, 0, -1]]]) {
          const f = facing(t); (flip ? [f[0], f[2], f[1]] : f).forEach(put);
        }
      }
      { // its side toward the middle, seen across the groove from above and below
        const m = [-Math.sin(29 * DEG), -Math.cos(29 * DEG), 0], z0 = Math.min(low(end[1]), low(corner[1])) + 0.01, a = (p, z) => [p[0], p[1], z, ...m], za = topAt(end[1]);
        for (const t of [[a(end, z0), a(corner, z0), a(corner, za)], [a(end, z0), a(corner, za), a(end, za)]]) { const f = facing(t); (s * q < 0 ? [f[0], f[2], f[1]] : f).forEach(put); }
      }
      satin.push(buffer(A, N, U));
    }
  }
  return { tops, satin, bright, holes };
}
/** A triangle of [x, y, z, nx, ny, nz], turned to face the way its normals point. */
function facing([a, b, c]) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const d = (u[1] * v[2] - u[2] * v[1]) * (a[3] + b[3] + c[3]) + (u[2] * v[0] - u[0] * v[2]) * (a[4] + b[4] + c[4]) + (u[0] * v[1] - u[1] * v[0]) * (a[5] + b[5] + c[5]);
  return d < 0 ? [a, c, b] : [a, b, c];
}

/** The crown along +Z, its axis at the origin: bodies of revolution, the pointed teeth, and the raised B. */
function crown() {
  const root = D.crownRoot, R = D.crownR, x0 = D.coneX, X = D.crownX1, tooth = X - END.tooth, tip = X - END.tip, rim = X - END.disc;
  const body = lathe([
    [[D.tubeR, D.crownX0 - 0.15], [D.tubeR, x0]],
    [[2.52, D.crownX0], [2.9, D.crownX0 + 0.42], [root - 0.06, x0], [root + 0.01, x0 + 0.09]],      // held under the bezel's teeth, which pass just above
    [[root, x0 + 0.07], [root, tooth + 0.07]],
    [[root, tooth + 0.07], [3.16, X - 0.86], [3.06, X - 0.74], [2.92, X - 0.59], [2.76, X - 0.45], [2.64, X - 0.34], [D.crownDiscR + 0.04, rim + 0.03]],     // one smooth polished ring
    [[D.crownDiscR + 0.04, rim + 0.03], [D.crownDiscR, rim + 0.01], [D.crownDiscR, rim - 0.05]],
  ], { segs: 96 });
  const dark = lathe([[[1.8, D.crownX0 + 0.01], [2.53, D.crownX0 + 0.01]]], { segs: 48 });
  // teeth: two flat faces each, running to a point at both ends; dark at the root
  const lev = [[x0 + 0.07, root, root], [D.knurlX0, R, root], [tooth, R, root], [tip, END.r, END.r - 0.04]], P = [], U = [], C = [], T = D.crownTeeth;
  const at = (k, [z, crest, valley], v) => { const a = (k + 0.25) / T * TAU, r = v ? crest : valley - 0.01; return [r * Math.cos(a), r * Math.sin(a), z, v ? 1 : 0.4]; };
  const tri = (...t) => { for (const v of t) { P.push(v[0], v[1], v[2]); U.push(v[2] / BRUSH_TILE, v[1] / BRUSH_TILE); C.push(v[3], v[3], v[3]); } };
  for (let k = 0; k < T; k++) for (const [p, q, a, b] of [[k - 0.5, k - 0.03, 0, 1], [k - 0.03, k + 0.03, 1, 1], [k + 0.03, k + 0.5, 1, 0]]) for (let i = 0; i < 3; i++) {
    const A = at(p, lev[i], a), B2 = at(q, lev[i], b), E = at(q, lev[i + 1], b), G = at(p, lev[i + 1], a);
    tri(A, B2, E); tri(A, E, G);
  }
  const letter = plate(crownB(B.h)[0].map(shift), { holes: crownB(B.h).slice(1).map(h => h.map(shift)), z0: rim, z1: X - 0.02, bevel: 0.05 });
  const face = gridGeo(8, 64, (i, j, o) => { const r = (D.crownDiscR + 0.02) * i / 7, a = TAU * j / 64; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = rim + 0.13 * (1 - (i / 7) ** 2); },
    (i, j, o) => { const r = i / 14, a = TAU * j / 64; o[0] = 0.5 + r * Math.cos(a); o[1] = 0.5 + r * Math.sin(a); }, { closedJ: true });
  return { body, dark, teeth: buffer(P, null, U, C), letter: [domed(letter.top, [0, 0], 1.5, 0.22), letter.edge], face };
}
const shift = ([a, b]) => [a * B.narrow + B.right, b];

/** The crown's grained disc: pale fine sand, its worm-like pits about a tenth of a millimetre long. */
function grain(M) {
  const { c, x } = mmCanvas(1024, D.crownDiscR), r = rng(41), w = D.crownDiscR;
  x.fillStyle = '#dfe0e2'; x.fillRect(-w, -w, 2 * w, 2 * w); x.lineCap = 'round';
  for (let i = 0; i < 19000; i++) {
    const a = r() * TAU, px = (r() * 2 - 1) * w, py = (r() * 2 - 1) * w, l = 0.025 + 0.055 * r(), up = r() > 0.52;
    x.strokeStyle = up ? 'rgba(255,255,255,.3)' : 'rgba(128,128,128,.15)'; x.lineWidth = 0.018 + 0.018 * r();
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l * Math.cos(a), py + l * Math.sin(a), px + l * 1.6 * Math.cos(a + 0.7), py + l * 1.6 * Math.sin(a + 0.7)); x.stroke();
  }
  return canvasTexture(c, M);
}

export function buildCase({ M, F }) {
  const group = new THREE.Group(); group.name = 'case';
  const { tops, satin, bright, holes } = midCase(), W = 34 * DEG;
  // the round parts: the step under the bezel all the way round, the wall behind the end links only between the lugs
  satin.push(lathe([[[RING.r, RING.seat], [RING.r, RING.z - 0.04]], [[RING.r - 0.04, RING.z], [D.stepR, RING.z + 0.01]], [[D.stepR, RING.z], [D.stepR, D.stepZ1 - 0.05]], [[D.stepR - 0.05, D.stepZ1], [D.boreR, D.stepZ1]],
    [[TURN.r0, TURN.z], [TURN.r1, TURN.z]], [[RING.wall - 0.03, 0.18], [RING.wall - 0.03, 0.5]]], { segs: 360 }));       // fine, or every piece shows as a wedge in the round brushing
  for (const a of [90, 270]) satin.push(lathe([[[RING.wall, 0.26], [RING.wall, RING.seat]], [[RING.wall, RING.seat], [RING.r - 0.05, RING.seat]]], { segs: 68, phi0: a * DEG - W, phiLen: 2 * W }));
  bright.push(lathe([[[RING.r, RING.z - 0.04], [RING.r - 0.04, RING.z]], [[D.stepR, D.stepZ1 - 0.05], [D.stepR - 0.05, D.stepZ1]],
    [[TURN.r1, TURN.z], [TURN.r1 + 0.13, TURN.z + 0.07], [TURN.r1 + 0.23, TURN.z + 0.21], [RING.wall, 0.26]]], { segs: 360 }));
  // shadow: the groove round the screwed back, the bore, and a floor in case nothing stands on it
  const gap = [lathe([[[TURN.r0, 0.3], [TURN.r0, TURN.z]], [[16.8, 0.28], [TURN.r0 + 0.02, 0.28]], [[D.boreR, D.stepZ1], [D.boreR, 3]], [[D.boreR, 3], [0.002, 3]]], { segs: 360 })];
  // spring bars, their thin ends in the lug holes
  const bars = [1, -1].map(q => alongX(lathe([[[0.01, -11], [0.3, -10.98], [0.4, -10.88]], [[0.4, -10.88], [0.4, -9.75]], [[0.4, -9.75], [0.7, -9.7]], [[0.7, -9.7], [0.7, 9.7]], [[0.7, 9.7], [0.4, 9.75]], [[0.4, 9.75], [0.4, 10.88]], [[0.4, 10.88], [0.3, 10.98], [0.01, 11]]], { segs: 24 }), q * D.barY, D.barZ));
  const K = crown(), turn = (g) => alongX(g, 0, D.crownZ), map = grain(M);
  const disc = new THREE.MeshPhysicalMaterial({ color: '#efeeec', metalness: 1, roughness: 0.45, map, bumpMap: map, bumpScale: 0.2 });
  lit(disc, F.broad, 0.95, 0.95, 'soft');
  const letter = F.bevel.clone(); letter.color.set('#f1f2f3');        // it stands out from the pale disc by being lighter still
  // the flanks, slots and undersides mirror the broad white room: in the kit's dark studio they went slate blue toward 6
  const flank = lit(F.satin.clone(), F.broad, 0.95, 0.8);
  const all = (list, keep) => merge(alike(list, keep));
  group.add(
    part(all(tops), F.satin, 'lug tops', { cast: false }),          // lit at a glancing angle, they would shade themselves in shreds
    part(all(satin), flank, 'case'),
    part(all(bright), F.bevel, 'case edges', { cast: false }),
    part(all(K.letter.map(turn)), letter, 'crown letter', { cast: false }),
    part(all([...bars, turn(K.body)]), F.polished, 'crown and bars'),
    part(turn(K.teeth), F.bead, 'crown teeth'),
    part(turn(K.face), disc, 'crown disc', { cast: false }),
    part(all(holes, ['position', 'normal', 'uv', 'color']), F.core, 'lug holes', { cast: false }),
    part(all([...gap, turn(K.dark)]), F.gap, 'case shadow', { cast: false }),
  );
  return { group, dispose() { map.dispose(); disc.dispose(); letter.dispose(); flank.dispose(); } };
}
