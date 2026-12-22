// The bracelet: the end bars between the lugs and every whole link of the three rows, from solveBand() (band.js). The half
// links beside the clasp's cover, the cover and the blades are clasp.js's; it uses steel() and addLink() from here.
//
// A link is one closed body: its side profile (pieceProfile) swept across its row, split into strips by finish. Normals are
// worked out, not averaged from triangles, so a flat stays flat right up to its round edge. Links share no corners, so that
// the wrist view can take one out or copy it (kit/wrist.js finds pieces by their shared corners).
// Runs in node without M or F (tools/watch3d-loopcheck.mjs): no canvas, and the meshes then have no material.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';
import { normals2, roundCorners } from '../../kit/link.js';
import { D } from './dims.js';
import { solveBand, widthsAt, pieceProfile, overhang, BAND } from './band.js';

// A copy: the loop check changes a figure here for a trial, and solveBand compares it with BAND as written.
export const BRACELET = { ...BAND };

const N = 10;                // steps in each of a profile's six runs
const LOOK = {
  flankR: 0.32,              // NOT IN DIMS: [R] the long edges' round, 0.3 to 0.4 wide on 78122 and 78123 enlarged
  hairR: 0.07,               // the edges beside the hairline between two rows
  seamIn: 0.40,              // NOT IN DIMS: [R] the folded edge's oval lies this far inside the outline (78123: 0.35 to 0.45)
  seamW: 0.09, seamDeep: 0.03,   // [E] shallow, so that it stays one line from a low angle too
  foldAt: 0.38,              // NOT IN DIMS: [R] the butt joint across the wrist side, share of the link from the watch's end (78122)
  crownMid: 0.03, domeMid: 0.07, rollMid: 0.09, lean: 0.32, // [E] a mirror is never dead flat: how far its normals lean at its edges
  crownOuter: 0.03,
};

/** Collects swept steel by name; meshes(materials) makes one mesh a name. A name is 'row finish': the finish is its last word. */
export function steel() {
  const bags = {};
  const bag = (name) => bags[name] || (bags[name] = { P: [], N: [], U: [], I: [] });
  const api = {
    /** A grid of columns (x growing) by rows; at(row, column) gives { p, n, u }. */
    grid(name, rows, cols, at, m) {
      const b = bag(name), base = b.P.length / 3, v = new THREE.Vector3(), q = m && new THREE.Matrix3().setFromMatrix4(m);
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
        const { p, n, u } = at(i, j);
        v.fromArray(p); if (m) v.applyMatrix4(m); b.P.push(v.x, v.y, v.z);
        v.fromArray(n); if (q) v.applyMatrix3(q); v.normalize(); b.N.push(v.x, v.y, v.z);
        b.U.push(u[0], u[1]);
      }
      const same = (a, c) => Math.abs(b.P[3 * a] - b.P[3 * c]) + Math.abs(b.P[3 * a + 1] - b.P[3 * c + 1]) + Math.abs(b.P[3 * a + 2] - b.P[3 * c + 2]) < 1e-6;
      for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) {
        const a = base + i * cols + j, c = a + cols;
        if (!same(a, c)) b.I.push(a, c, a + 1);
        if (!same(c + 1, a + 1)) b.I.push(c, c + 1, a + 1);
      }
      return api;
    },
    add(name, g, m) {
      if (m) g.applyMatrix4(m);
      const b = bag(name), base = b.P.length / 3, { position, normal, uv } = g.attributes;
      for (let i = 0; i < position.count; i++) {
        b.P.push(position.getX(i), position.getY(i), position.getZ(i)); b.N.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        b.U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      }
      const at = (i) => base + (g.index ? g.index.getX(i) : i), v = (i) => new THREE.Vector3().fromArray(b.P, 3 * i);
      for (let i = 0, n = g.index ? g.index.count : position.count; i < n; i += 3) {
        const [p, q, r] = [at(i), at(i + 1), at(i + 2)], o = v(p);
        if (v(q).sub(o).cross(v(r).sub(o)).length() > 1e-6) b.I.push(p, q, r);   // not the empty ones at a lathe's pole
      }
      g.dispose();
      return api;
    },
    meshes(F) {
      const group = new THREE.Group();
      for (const [name, b] of Object.entries(bags)) {
        const g = new THREE.BufferGeometry(), finish = name.split(' ').pop();
        if (F && !F[finish]) throw new Error(`no material for the finish "${finish}"`);
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2));
        g.setIndex(b.I);
        const mesh = new THREE.Mesh(g, F ? F[finish] : undefined);
        mesh.name = name; group.add(mesh);
      }
      return group;
    },
  };
  return api;
}

/**
 * Sweeps a closed profile [y, z] (anticlockwise seen from +X) from x0(y) to x1(y).
 * skins: [[name, i0, i1]], which rows of the profile (i1 may pass the end and wrap) take which finish. a, b: the sides at x0 and x1:
 * { r: edge radius, n: steps, edge, face: names, dark: name for the inside of a face in a hairline, seam: draws the folded oval }.
 * mid(i): the point of the middle line the side faces close on. crown: the skin's fall to its edges, mm; dome: extra lean of
 * its normals there, radians; roll: the same towards the piece's two ends. uv: { u, v } added, mm; the grain's U runs along the profile, 0 at uMid; across: it runs from x0 to x1.
 */
export function sweep(S, { prof, mid, x0, x1, a, b, skins, crown = 0, dome = 0, roll = 0, nTop = 2, uv = { u: 0, v: 0 }, uMid = 0, across = false }, m) {
  const n = prof.length, nor = normals2(prof), len = [0];
  for (let i = 1; i <= 2 * n; i++) { const p = prof[(i - 1) % n], q = prof[i % n]; len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const ys = prof.map(p => p[0]), lo = Math.min(...ys), hi = Math.max(...ys), T = BRUSH_TILE;
  // one corner: `d` inside the outline, at x; nn along the profile's normal, nx along x; lean: a face's slight dome
  const point = (i, x, d, nn, nx, lean = 0) => {
    const k = i % n, p = prof[k], q = nor[k], y = p[0] - q[0] * d, z = p[1] - q[1] * d;
    return { p: [x, y, z], n: [nx, q[0] * nn + lean * (2 * (y - lo) / (hi - lo) - 1), q[1] * nn], u: across ? [(uv.v + x) / T, (len[i] + uv.u) / T] : [(uv.u - (len[i] - uMid)) / T, (uv.v + x) / T] };
  };
  // the skin
  for (const [name, i0, i1] of skins) {
    S.grid(name, i1 - i0 + 1, nTop + 1, (r, j) => {
      const i = i0 + r, y = prof[i % n][0], A = x0(y) + a.r, B = x1(y) - b.r, t = j / nTop, f = 2 * t - 1;
      return point(i, A + (B - A) * t, crown * f * f, 1, f * (dome + 4 * crown / (B - A)), roll);
    }, m);
  }
  // the sides
  for (const [s, e, at] of [[-1, a, x0], [1, b, x1]]) {
    const strip = (name, cols) => {
      const list = s < 0 ? cols.slice().reverse() : cols;
      S.grid(name, n + 1, list.length, (i, j) => {
        const c = list[j], y = prof[i % n][0];
        if (c.mid) {
          const [my, mz] = mid(i % n);
          return { p: [at(my), my, mz], n: [s, (c.lean || 0) * (2 * (my - lo) / (hi - lo) - 1), 0], u: [my / T, mz / T] };
        }
        return point(i, at(y) - s * c.dx, c.d + crown, c.nn, s * c.nx, c.lean);
      }, m);
    };
    strip(e.edge, Array.from({ length: e.n + 1 }, (_, k) => { const f = Math.PI / 2 * k / e.n; return { dx: e.r * (1 - Math.sin(f)), d: e.r * (1 - Math.cos(f)), nn: Math.cos(f), nx: Math.sin(f) }; }));
    const flat = (d, nn = 0.11) => ({ dx: 0, d, nn, nx: 1, lean: LOOK.lean });
    if (e.seam) {
      const q = LOOK.seamIn, w = LOOK.seamW, g = LOOK.seamDeep;
      strip(e.face, [flat(e.r), flat(q)]);
      strip(e.seam, [{ dx: 0, d: q, nn: -0.8, nx: 0.6 }, { dx: g, d: q + 0.02, nn: -0.8, nx: 0.6 }]);
      strip(e.seam, [{ dx: g, d: q + 0.02, nn: 0, nx: 1 }, { dx: g, d: q + w - 0.02, nn: 0, nx: 1 }]);
      strip(e.seam, [{ dx: g, d: q + w - 0.02, nn: 0.8, nx: 0.6 }, { dx: 0, d: q + w, nn: 0.8, nx: 0.6 }]);
      strip(e.face, [flat(q + w, 0.04), { mid: true, lean: LOOK.lean }]);
    } else if (e.dark) {
      strip(e.face, [flat(e.r), flat(0.3)]);
      strip(e.dark, [flat(0.3), { mid: true }]);
    } else strip(e.face, [flat(e.r), { mid: true, lean: LOOK.lean }]);
  }
}

/** A piece's own frame (y along it from its first pin, z out of the band) as a matrix in the watch's axes. */
export const frameOf = (p, down) => {
  const m = new THREE.Matrix4().makeTranslation(0, p.at[0], p.at[1]).multiply(new THREE.Matrix4().makeRotationX(p.heading));
  return down ? new THREE.Matrix4().makeRotationZ(Math.PI).multiply(m) : m;
};
/** A dark block, hidden in the steel behind a gap. */
export const dark = (S, x0, x1, y0, y1, z0, z1, m) => S.add('gap dark', new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m);

/** pieceProfile with its ends made clean: where the band bends, the round from below and the roll from above overlap by up to
 *  0.07 half-way up an end, and the outline would fold back on itself there. They meet at the middle instead. */
export function linkProfile(p, n = N) {
  const prof = pieceProfile(p.y0, p.y1, p.bend, BRACELET, n);
  for (const [i, j] of [[2 * n, 2 * n + 1], [5 * n + 2, 5 * n + 1]]) {   // [the lower round's last point, the roll's]
    if (prof[j][1] - prof[i][1] < 0.04) { const z = (prof[i][1] + prof[j][1]) / 2; prof[i][1] = z - 0.02; prof[j][1] = z + 0.02; }
  }
  return prof;
}

/** One piece of a row (both sides' links for the outer rows). H: its half of the band. narrow: taken off the band's flank, mm. */
export function addLink(S, p, H, down, { narrow = 0 } = {}) {
  const o = BRACELET, m = frameOf(p, down), n = N, prof = linkProfile(p, n), row = p.row, isMid = row === 'mid';
  const k = p.bend / (p.y1 - p.y0), ym = (p.y0 + p.y1) / 2, sag = (y) => -k * (y - ym) ** 2 / 2 + k * (o.pitch / 2) ** 2 / 2;
  // the line a side face closes on, in even steps (fewer on the short pieces), so that its upper and lower halves share the same corners
  const steps = p.rigid ? 3 : n, mid = (i) => { const a = p.y0 + 1, b = p.y1 - 1, y = a + (b - a) * Math.round(steps * Math.min(1, Math.max(0, (prof[i][0] - a) / (b - a)))) / steps; return [y, sag(y)]; };
  const at = (y) => widthsAt(p.s + y, H.length, o), i0 = n + n / 2, i1 = 5 * n + 2 + n / 2;
  // which rows: pieceProfile's six runs, in order: wrist face, corner, end, outer face, end, corner
  const skins = [[isMid ? 'mid polished' : 'outer brushed', i0, i1], [`${row} satin`, i1, prof.length + i0]];
  let uMid = 0; for (let i = 1; i <= 3 * n + 1 + n / 2; i++) uMid += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]);
  const hair = { r: LOOK.hairR, n: 2, edge: `${row} polished`, face: `${row} polished`, dark: 'side dark' };
  const flank = { r: LOOK.flankR, n: 6, edge: 'outer polished', face: 'outer polished', seam: 'side dark' };
  const fold = p.y0 + (p.y1 - p.y0) * LOOK.foldAt;
  // each link was brushed by itself: its grain starts somewhere else
  const uv = (x) => ({ u: p.pin * 5.3 + (down ? 2.1 : 0), v: p.pin * 3.7 + x * 1.9 + (down ? 4.3 : 0) });
  const seam = (a, b) => { if (!p.rigid) S.add('side dark', new THREE.PlaneGeometry(b - a - 0.24, 0.035).rotateX(Math.PI).translate((a + b) / 2, fold, -o.thicknessDown + sag(fold) - 0.02), m); };
  if (isMid) {
    const w = (y) => at(y).mid / 2;
    sweep(S, { prof, mid, x0: y => -w(y), x1: w, a: hair, b: hair, skins, crown: LOOK.crownMid, dome: LOOK.domeMid, roll: LOOK.rollMid, nTop: 6, uv: uv(0), uMid }, m);
    seam(-w(fold), w(fold));
    return;
  }
  const inner = (y) => at(y).mid / 2 + o.rowGap, outer = (y) => at(y).band / 2 - narrow;
  sweep(S, { prof, mid, x0: inner, x1: outer, a: hair, b: flank, skins, crown: LOOK.crownOuter, nTop: 4, uv: uv(1), uMid }, m);
  sweep(S, { prof, mid, x0: y => -outer(y), x1: y => -inner(y), a: flank, b: hair, skins, crown: LOOK.crownOuter, nTop: 4, uv: uv(-1), uMid }, m);
  seam(inner(fold), outer(fold)); seam(-outer(fold), -inner(fold));
}

// The end bar's section (y, z), from the maker's front picture (2.1 seen from the front, a dark gap of 0.35 to the notch above it)
// and picture 78123 (its face runs a little under the lug's). NOT IN DIMS: read at 38.7 px/mm; the depth is an estimate.
const BAR = { half: D.notchX - 0.05, y0: 18.35, front: [18.35, 1.62], low: [20.28, -0.02], under: [19.12, -1.05], back: [18.35, -1.05], bulge: 0.17 };
function addEndBar(S, down) {
  const m = down ? new THREE.Matrix4().makeRotationZ(Math.PI) : null, { front: A, low: B, under: C, back: E } = BAR;
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (A[1] - B[1]) / L, nz = (B[0] - A[0]) / L, face = [];
  for (let i = 1; i < 12; i++) { const t = i / 12, h = BAR.bulge * 4 * t * (1 - t); face.push([B[0] + (A[0] - B[0]) * t + nx * h, B[1] + (A[1] - B[1]) * t + nz * h]); }
  const prof = roundCorners([[E[0], E[1], 0.4, 6], [C[0], C[1], 0.5, 6], [B[0], B[1], 0.14, 6], ...face, [A[0], A[1], 0.14, 6]]);
  const c = prof.reduce((s, p) => [s[0] + p[0] / prof.length, s[1] + p[1] / prof.length], [0, 0]);
  // the wrist side satin: the rows whose normal looks down
  const nor = normals2(prof), under = nor.findIndex((q, i) => i > 4 && q[1] > -0.6), end = { r: 0.1, n: 3, edge: 'bar polished', face: 'bar polished' };
  sweep(S, { prof, mid: () => c, x0: () => -BAR.half, x1: () => BAR.half, a: end, b: end, skins: [['bar satin', 0, under], ['bar polished', under, prof.length]], dome: 0.06, nTop: 10 }, m);
  // no daylight between the bar and the case
  dark(S, -8.9, 8.9, 17.8, 18.7, -0.7, -0.3, m);
  // the spring bar's quick-release knob in its slot, on the wrist side near one end (78122: 2.2 from the lug, 1.7 across)
  const kx = D.notchX - 2.2, ky = 18.95, z = -1.05;
  dark(S, kx - 0.2, 8.85, ky - 0.42, ky + 0.42, z - 0.03, z + 0.3, m);
  S.add('bar polished', new THREE.CylinderGeometry(0.3, 0.3, 8.9 - kx, 20).rotateZ(Math.PI / 2).translate((8.9 + kx) / 2, ky, z - 0.08), m);
  const knob = [[0, -0.52], [0.35, -0.5], [0.6, -0.42], [0.74, -0.3], [0.78, -0.16], [0.78, 0.2]].map(([r, h]) => new THREE.Vector2(r, h));
  S.add('bar polished', new THREE.LatheGeometry(knob, 28).rotateX(Math.PI / 2).translate(kx, ky, z - 0.02), m);
}

export function buildBracelet({ F, report }) {
  const o = BRACELET;
  let B;
  try { B = solveBand(o); } catch (err) { B = { failures: [err.message], summary: { failures: [err.message], pin0: [...o.pin0] } }; }
  if (report) {
    report.bracelet = B.summary;
    (report.warnings || (report.warnings = [])).push(...B.failures.map(f => `bracelet: ${f}`));
  }
  if (!B.up) return { group: new THREE.Group() };
  const S = steel(), P = o.pitch, over = overhang(o);
  for (const [H, down] of [[B.up, false], [B.down, true]]) {
    for (const p of H.pieces) {
      if (p.rigid === 'clasp') continue;
      addLink(S, p, H, down);
      if (p.rigid) continue;
      // Behind the gaps: the other row's gap lies over the middle of this piece, and the hairlines run along both its sides.
      const w = widthsAt(p.s + P / 2, H.length, o), m = frameOf(p, down), x = w.mid / 2, g = P / 2 - over + 0.45;
      if (p.row === 'mid') for (const s of [-1, 1]) { // thin near the flank, where a deep block would cut across the round ends seen from the side
        const u = s * (x - 0.3), v = s * (w.band / 2 - 0.45), d = s * (w.band / 2 - 1.3);
        dark(S, Math.min(u, v), Math.max(u, v), P / 2 - g, P / 2 + g, -0.05, 0.03, m); dark(S, Math.min(u, d), Math.max(u, d), P / 2 - g, P / 2 + g, -0.5, 0.02, m);
      }
      else dark(S, -x - 0.3, x + 0.3, P / 2 - g, P / 2 + g, -0.5, 0.04, m);
      for (const s of [-1, 1]) dark(S, s * (x + 0.05) - 0.2, s * (x + 0.05) + 0.2, -0.1, P + 0.1, -0.45, 0.4, m);
    }
    addEndBar(S, down);
  }
  return { group: S.meshes(F) };
}
