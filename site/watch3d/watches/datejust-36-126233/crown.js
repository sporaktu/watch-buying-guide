// The Twinlock winding crown, 18 ct yellow gold, axis along +X. Read from ref/_c-crown.png (grip), the end-on crown
// picture case-side-crown-profile-5.jpg (end face, coronet, mark) and the gold crowns of caseback-1/2 and bezel-crown-1.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, lathe, planarUV } from '../../kit/geo.js';
import { coronet, coronetSolid, smoothed } from './coronet.js';
import { D } from './dims.js';

const DEPTH = 0.32;      // NOT IN DIMS: flute depth, from the toothed outline of the end-on picture
const END = 0.25;        // NOT IN DIMS: how far a ridge stops short of the grip's ends (front picture: ridges 1.2, valleys 1.65 long)
const RIDGE = 0.05;      // NOT IN DIMS: half the narrow flat along a ridge (front picture)
const FACE_R = 2.27;     // NOT IN DIMS: end face, 0.77 of the grip's diameter (end-on picture)
const CORONET_H = 2.9;   // NOT IN DIMS: 0.64 of the end face (end-on picture)
const CORONET_DZ = -0.4; // NOT IN DIMS: its middle sits toward the case back of the axis
const BALL_R = 0.23;     // NOT IN DIMS: the crown's coronet has fuller balls than the dial's (0.5 mm across, end-on picture)
const DOT_Z = 1.6;       // NOT IN DIMS: the mark, toward the dial (where the steel crown has its bar)

/** The fluted grip, built about +Z: pointed ridges, sharp valleys, and the ends cut to a cone, so every face is a flat facet. */
function grip() {
  const R = D.crownR, Ri = R - DEPTH, n = D.crownFlutes, x0 = D.crownX0, x1 = D.crownX1, tris = [];
  const at = (a, r, x) => [r * Math.cos(a), r * Math.sin(a), x];
  const quad = (a, b, c, d) => tris.push(a, b, c, a, c, d);
  for (let k = 0; k < n; k++) {
    const m = 2 * Math.PI * k / n, h = Math.PI / n, w = RIDGE / R;
    const P = [[m - h, Ri, 0], [m - w, R, END], [m + w, R, END], [m + h, Ri, 0]];      // valley, ridge, ridge, valley
    const lo = P.map(([a, r, e]) => at(a, r, x0 + e)), hi = P.map(([a, r, e]) => at(a, r, x1 - e));
    for (let i = 0; i < 3; i++) quad(lo[i], lo[i + 1], hi[i + 1], hi[i]);
    quad(hi[0], hi[1], hi[2], hi[3]);                                                   // the pointed end facets
    quad(lo[3], lo[2], lo[1], lo[0]);
    const ri = Ri - 0.12, i0 = at(m - h, ri, x0), i1 = at(m + h, ri, x0), o0 = at(m - h, ri, x1), o1 = at(m + h, ri, x1);
    quad(hi[0], hi[3], o1, o0); quad(lo[3], lo[0], i0, i1);                             // filled in to under the valleys
  }
  return smoothed(tris, 1);
}

export function buildCrown({ F, report }) {
  const group = new THREE.Group();
  const Ri = D.crownR - DEPTH, x1 = D.crownX1, xd = D.crownDomeX;
  // the domed polished ring from the valleys in to the end face
  const ring = [[Ri - 0.14, x1 - 0.02], [Ri - 0.03, x1 - 0.01]];
  for (let i = 0; i <= 12; i++) { const t = Math.PI / 2 * i / 12; ring.push([FACE_R + (Ri - 0.02 - FACE_R) * Math.cos(t), x1 + (xd - x1) * Math.sin(t)]); }
  const round = lathe([ring, [[0, D.crownX0 + 0.02], [Ri - 0.1, D.crownX0 + 0.02]]], { segs: 144 });
  const face = planarUV(lathe([[[FACE_R, xd], [0, xd]]], { segs: 144 }), BRUSH_TILE / 2);   // straight satin grain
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
  const crest = coronetSolid({ h: CORONET_H, z0: -0.03, z1: D.crownMarkX - 0.02 - xd - ballTop, shoulder: 0.1, grow: 0.06, n: 10 });
  crest.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0)));
  crest.translate(xd, 0, D.crownZ + CORONET_DZ);

  const gold = mergeGeometries([place(round), ...dots.map(place), ...balls.map(place), crest]);
  if (!gold) (report.warnings ||= []).push('crown: merge failed');
  else group.add(new THREE.Mesh(gold, F.gold), new THREE.Mesh(place(grip()), F.goldMirror), new THREE.Mesh(place(face), F.goldSatin));
  return { group };
}
