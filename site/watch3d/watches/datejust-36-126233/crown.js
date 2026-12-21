// The Twinlock winding crown, 18 ct yellow gold, axis along +X. Read from ref/_c-crown.png (grip), the end-on crown
// picture case-side-crown-profile-5.jpg (end face, coronet, mark) and the gold crowns of caseback-1/2 and bezel-crown-1.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { lathe } from '../../kit/geo.js';
import { coronet, coronetSolid, smoothed } from './coronet.js';
import { D } from './dims.js';

const DEPTH = 0.32;      // NOT IN DIMS: flute depth, from the toothed outline of the end-on picture
const END = 0.36;        // NOT IN DIMS: length of the rounded end of a ridge (front crop)
const FACE_R = 2.27;     // NOT IN DIMS: end face, 0.77 of the grip's diameter (end-on picture)
const CORONET_H = 2.9;   // NOT IN DIMS: 0.64 of the end face (end-on picture)
const CORONET_DZ = -0.4; // NOT IN DIMS: its middle sits toward the case back of the axis
const BALL_R = 0.23;     // NOT IN DIMS: the crown's coronet has fuller balls than the dial's (0.5 mm across, end-on picture)
const DOT_Z = 1.6;       // NOT IN DIMS: the mark, toward the dial (where the steel crown has its bar)

/** The fluted grip, built about +Z: flat tops, sloping flanks, flat valleys, ridge ends coming to a point. */
function grip() {
  const R = D.crownR, Ri = R - DEPTH, n = D.crownFlutes, pitch = 2 * Math.PI * R / n;
  // One flute, [offset round the grip in mm, radius]: half a valley, edge bevel, flank, edge bevel, top, and back.
  const half = [[-pitch / 2, Ri], [-0.285, Ri], [-0.262, Ri + 0.035], [-0.135, R - 0.035], [-0.108, R]];
  const flute = [...half, [0, R], ...half.slice(1).reverse().map(([u, r]) => [-u, r])];
  const flat = flute.map((_, i) => [0, 2, 4, 5, 7, 9].includes(i)); // which segment (from point i) is a flat
  const prof = [];
  for (let k = 0; k < n; k++) flute.forEach(([u, r], i) => prof.push({ a: (k * pitch + u) / R, u: Math.abs(u), r, flat: flat[i] }));
  const drop = (d) => (d <= 0 ? 0 : d < 0.15 ? d * d / 0.3 : d - 0.075);
  const at = (p, x) => {
    const d = Math.max(x - (D.crownX1 - END), D.crownX0 + END - x) + 0.7 * p.u;
    const r = Math.min(p.r, R - drop(d));
    return { p: [r * Math.cos(p.a), r * Math.sin(p.a), x], cut: r < p.r - 1e-4 };
  };
  const NX = 24, tris = [], isFlat = [];
  const tri = (a, b, c, f) => { tris.push(a, b, c); isFlat.push(f); };
  for (let j = 0; j < prof.length; j++) {
    const a = prof[j], b = prof[(j + 1) % prof.length];
    for (let i = 0; i < NX; i++) {
      const x = D.crownX0 + (D.crownX1 - D.crownX0) * i / NX, y = D.crownX0 + (D.crownX1 - D.crownX0) * (i + 1) / NX;
      const q = [at(a, x), at(b, x), at(b, y), at(a, y)], f = a.flat && !q.some(v => v.cut);
      tri(q[0].p, q[1].p, q[2].p, f); tri(q[0].p, q[2].p, q[3].p, f);
    }
    // the two ends, filled in to just under the valleys
    for (const [x, out] of [[D.crownX0, false], [D.crownX1, true]]) {
      const o = at(a, x).p, p = at(b, x).p, ri = Ri - 0.12;
      const io = [ri * Math.cos(a.a), ri * Math.sin(a.a), x], ip = [ri * Math.cos(b.a), ri * Math.sin(b.a), x];
      if (out) { tri(o, p, ip, false); tri(o, ip, io, false); } else { tri(p, o, io, false); tri(p, io, ip, false); }
    }
  }
  const g = smoothed(tris, 30);
  const pick = (want) => {
    const out = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) {
      const src = g.getAttribute(name), size = src.itemSize * 3, data = [];
      isFlat.forEach((f, t) => { if (f === want) data.push(...src.array.subarray(t * size, (t + 1) * size)); });
      out.setAttribute(name, new THREE.Float32BufferAttribute(data, src.itemSize));
    }
    return out;
  };
  return { flats: pick(true), edges: pick(false) };
}

export function buildCrown({ F, report }) {
  const group = new THREE.Group();
  const { flats, edges } = grip();
  const Ri = D.crownR - DEPTH, x1 = D.crownX1, xd = D.crownDomeX;
  // the domed polished ring from the valleys in to the end face
  const ring = [[Ri - 0.14, x1 - 0.02], [Ri - 0.03, x1 - 0.01]];
  for (let i = 0; i <= 12; i++) { const t = Math.PI / 2 * i / 12; ring.push([FACE_R + (Ri - 0.02 - FACE_R) * Math.cos(t), x1 + (xd - x1) * Math.sin(t)]); }
  const round = lathe([ring, [[0, D.crownX0 + 0.02], [Ri - 0.1, D.crownX0 + 0.02]]], { segs: 144 });
  const face = lathe([[[FACE_R, xd], [0, xd]]], { segs: 144 });
  // two small dots under the coronet's foot, the mark of an 18 ct crown
  const dot = [[0.17, xd - 0.02], [0.165, xd + 0.03], [0.14, xd + 0.08], [0.09, xd + 0.11], [0, xd + 0.125]];
  const dots = [-0.3, 0.3].map(y => lathe([dot], { segs: 28 }).translate(-DOT_Z, y, 0));

  // fuller balls over the coronet's own
  const ball = [[BALL_R, xd - 0.02], [BALL_R * 0.95, xd + 0.05], [BALL_R * 0.78, xd + 0.11], [BALL_R * 0.45, D.crownMarkX - 0.015], [0, D.crownMarkX]];
  const balls = coronet(CORONET_H).balls.map(([x, y]) => lathe([ball], { segs: 32 }).translate(y - CORONET_DZ, -x, 0));

  // to the watch's axes: +Z of the lathe becomes +X, and its -X becomes the dial side
  const place = (g) => (g.index ? g.toNonIndexed() : g).rotateY(Math.PI / 2).translate(0, 0, D.crownZ);

  // coronet: out along +X, balls toward the case back, as the end-on picture has it with the dial up
  const ballTop = 0.38 * (0.98 * 0.19 * CORONET_H / 3.42);
  const crest = coronetSolid({ h: CORONET_H, z0: -0.03, z1: D.crownMarkX - 0.02 - xd - ballTop, n: 10 });
  crest.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0)));
  crest.translate(xd, 0, D.crownZ + CORONET_DZ);

  const gold = mergeGeometries([place(edges), place(round), ...dots.map(place), ...balls.map(place), crest]);
  const mirror = mergeGeometries([place(flats), place(face)]);
  if (!gold || !mirror) (report.warnings ||= []).push('crown: merge failed');
  else group.add(new THREE.Mesh(gold, F.gold), new THREE.Mesh(mirror, F.goldMirror));
  return { group };
}
