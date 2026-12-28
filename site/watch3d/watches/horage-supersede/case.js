// The mid-case with its four lugs, the polished chamfers and the lug screws; the crown guards and the crown are in
// case-guards.js, the end links in endlinks.js. Outline, top and chamfer come from dims.js (flankX, topZ, chamfer).
// Every face is its own strip or polygon, so every edge stays sharp; faces are drawn for one quarter and mirrored by point.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, BRUSH_TILE, DEG } from '../../kit/geo.js';
import { mesher, flat, walls, circle } from './solids.js';
import { D, flankX, topZ, chamfer } from './dims.js';
import { guards, crown } from './case-guards.js';
import { endLinks } from './endlinks.js';

const BREAK = 0.08;          // [E] polished break on the lower edges
const ROLL = 0.04;           // [R] half the bright line along the crease (maker's front picture: about 0.1 wide in all)
const TIP = 0.04;            // [E] break along the lug tip's upper edge
const STRIP_Z = 3.7, STRIP_Y = 19.5;   // [E] height of the strip between the lugs, a little under their tops; [R] its end
const GRAIN = 28 * DEG;      // [R] the tops' brushing falls towards 3 and 9 by this much, mirrored lug to lug
const Y = D.creaseY, TIP_Y = D.lugTipY, RO = D.caseHoleR;

export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
/** Height of the lug's underside at |y|: level, a sweep down, then the slanted end face up to the tip. */
export function under(y) {
  if (y <= D.footSweepY) return 0;
  if (y >= D.lugFootY) return D.lugFootZ + (D.lugTipZ - D.lugFootZ) * (y - D.lugFootY) / (TIP_Y - D.lugFootY);
  const t = (y - D.footSweepY) / (D.lugFootY - D.footSweepY);
  return D.lugFootZ * t * t * (3 - 2 * t);
}
/** Give a geometry brushing whose [along, across] in mm is fn(x, y, z). */
export function grain(g, fn, jitter = [0, 0]) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const q = fn(p.getX(i), p.getY(i), p.getZ(i)); uv.setXY(i, q[0] / BRUSH_TILE + jitter[0], q[1] / BRUSH_TILE + jitter[1]); }
  return g;
}

const SWEEP = range(D.footSweepY, D.lugFootY, 18);
const EDGE = [12, 14, 16, 18, Y - ROLL, Y + ROLL, 21, 22, TIP_Y - TIP];   // where the chamfer's two edges have points
const T0 = 0.004;            // the chamfer starts as a hair, so its first normal is a real one
const cut = (y) => Math.max(T0, chamfer(y));
const N = [D.lugTipY - D.flankY, D.flankX - D.lugTipX].map((v, _, a) => v / Math.hypot(...a));   // the straight flank's outward normal
const flankNormal = (x, y) => (y < D.flankY ? [(x + D.flankCx) / D.flankR, y / D.flankR, 0] : [N[0], N[1], 0]);

/** One quarter of the mid-case. add(name, geometry) files a finished geometry. */
function quarter(sx, sy, add) {
  const at = (x, y, z, s) => (s == null ? [sx * x, sy * y, z] : [sx * x, sy * y, z, s]), to = (x, y, z) => [sx * x, sy * y, z];
  const j = [0.37 * sx + 0.21 * sy, 0.13 * sy - 0.29 * sx], m = mesher(), top = mesher(), side = mesher(), sole = mesher();
  const inX = (y) => D.lugInX, edge = (y) => flankX(y) - cut(y);

  // The level top, from the bore out to the flank and the chamfer, and the fall.
  const arc = range(0, Math.acos(D.lugInX / RO), 16).map(a => at(RO * Math.cos(a), RO * Math.sin(a), D.caseZ1)).reverse();
  top.poly('brushed', [...arc.slice(0, -1), at(RO, 0, D.caseZ1), ...range(0, 12, 14).slice(0, -1).map(y => at(flankX(y), y, D.caseZ1)),
    ...EDGE.slice(0, 5).map(y => at(edge(y), y, D.caseZ1)), at(inX(Y), Y - ROLL, D.caseZ1)], [0, 0, 1]);
  const a = Y + ROLL, b = TIP_Y - TIP, fall = to(0, Math.sin(D.fall), Math.cos(D.fall));
  m.set(new THREE.Matrix4(), j);
  m.poly('brushed', [at(inX(a), a, topZ(a)), ...EDGE.slice(5).map(y => at(edge(y), y, topZ(y))), at(inX(b), b, topZ(b))], fall, 1);
  m.strip('polished', [at(inX(Y), Y - ROLL, D.caseZ1), at(edge(Y - ROLL), Y - ROLL, D.caseZ1)], [at(inX(Y), a, topZ(a)), at(edge(a), a, topZ(a))], to(0, 0.4, 1));

  // The polished chamfer: one strip from the bezel over the crease to the tip, its normals running on along it.
  const tipZ = topZ(TIP_Y) - TIP, inner = EDGE.map(y => at(edge(y), y, topZ(y))), outer = EDGE.map(y => at(flankX(y), y, topZ(y) - cut(y)));
  inner.push(at(edge(TIP_Y), TIP_Y, tipZ)); outer.push(at(flankX(TIP_Y), TIP_Y, topZ(TIP_Y) - cut(TIP_Y)));
  // finer along its length, so the reflection bends evenly
  const fine = (l) => l.flatMap((p, i) => (i && Math.abs(p[1] - l[i - 1][1]) > 0.5 ? range(0, 1, 6).slice(1).map(t => l[i - 1].map((v, k) => v + (p[k] - v) * t)) : [p]));
  m.strip('bright', fine(inner), fine(outer), to(0.7, 0.3, 0.7), { crease: 60 });

  // The flank: curved to y 12, then one flat face with the screw's hole in it. Then its lower break.
  const ys = range(0, 12, 20), low = (y) => under(y) + BREAK;
  side.strip('brushed', ys.map(y => at(flankX(y), y, D.caseZ1)), ys.map(y => at(flankX(y), y, BREAK)), (p) => to(...flankNormal(Math.abs(p[0]), Math.abs(p[1]))));
  const S = D.lugScrewR, hole = circle(S, 36).map(([u, v]) => { const y = D.lugScrewY + u * N[0]; return at(flankX(y), y, D.lugScrewZ + v); });
  side.poly('brushed', [...EDGE.map(y => at(flankX(y), y, topZ(y) - (y > 12 ? cut(y) : 0))), at(flankX(TIP_Y), TIP_Y, topZ(TIP_Y) - cut(TIP_Y)), at(flankX(TIP_Y), TIP_Y, low(TIP_Y)),
    ...SWEEP.slice().reverse().map(y => at(flankX(y), y, low(y))), at(flankX(12), 12, BREAK)], to(N[0], N[1], 0), 1, [hole]);
  const foot = [...ys, 14, ...SWEEP, TIP_Y];
  m.strip('polished', foot.map(y => at(flankX(y), y, low(y))), foot.map(y => at(flankX(y) - BREAK, y, under(y))), to(0.7, 0.2, -0.7), { crease: 50 });

  // The tip, the slanted end face, the swept underside and the level one.
  const x1 = flankX(TIP_Y), e1 = edge(TIP_Y);
  m.strip('polished', [at(inX(b), b, topZ(b)), at(edge(b), b, topZ(b))], [at(inX(b), TIP_Y, tipZ), at(e1, TIP_Y, tipZ)], to(0, 1, 0.8));
  m.poly('brushed', [at(D.lugInX, TIP_Y, tipZ), at(e1, TIP_Y, tipZ), at(x1, TIP_Y, topZ(TIP_Y) - cut(TIP_Y)), at(x1, TIP_Y, low(TIP_Y)), at(x1 - BREAK, TIP_Y, D.lugTipZ), at(D.lugInX, TIP_Y, D.lugTipZ)], to(0, 1, 0), 0);
  const out = (y) => at(flankX(y) - BREAK, y, under(y)), into = (y) => at(D.lugInX, y, under(y));
  m.poly('brushed', [into(TIP_Y), out(TIP_Y), out(D.lugFootY), into(D.lugFootY)], to(0, 0.72, -0.7), 1);
  sole.strip('brushed', SWEEP.map(into), SWEEP.map(out), to(0, -0.3, -1));
  const bore = range(0, Math.PI / 2, 20).map(q => at(RO * Math.cos(q), RO * Math.sin(q), 0)).reverse();
  m.poly('brushed', [...bore, ...[...ys, 14, 16].map(y => at(flankX(y) - BREAK, y, 0)), at(D.lugInX, 16, 0), at(D.lugInX, STRIP_Y, 0), at(0, STRIP_Y, 0)], [0, 0, -1], 1);
  // The lug's inner wall: in the end link's shade, more open towards the wrist.
  const dark = (z) => 0.2 + 0.5 * Math.min(1, Math.max(0, (1 - z) / 2.5)), w = (y, z) => at(D.lugInX, y, z, dark(z));
  m.poly('brushedAO', [w(14, D.caseZ1), w(Y - ROLL, D.caseZ1), w(a, topZ(a)), w(b, topZ(b)), w(TIP_Y, tipZ), w(TIP_Y, D.lugTipZ), ...SWEEP.slice().reverse().map(y => w(y, under(y))), w(14, 0)], [-sx, 0, 0], 1);

  // The strip between the lugs, dark where it runs in under the bezel, its polished edge and the wall behind the end link.
  const xs = range(0, D.lugInX + 0.02, 8), rows = [16.4, 18.4, 18.9, 19.3, STRIP_Y - 0.05];
  const lit = (x, y) => { const t = Math.min(1, Math.max(0, (Math.hypot(x, y) - 19.35) / 0.7)); return 0.3 + 0.7 * t; };
  for (let k = 1; k < rows.length; k++) for (let i = 1; i < xs.length; i++) {
    const p = (x, y) => at(x, y, STRIP_Z, lit(x, y));
    m.poly('brushedAO', [p(xs[i - 1], rows[k - 1]), p(xs[i], rows[k - 1]), p(xs[i], rows[k]), p(xs[i - 1], rows[k])], [0, 0, 1], 1);
  }
  const X = D.lugInX + 0.02;
  m.strip('polished', [at(0, STRIP_Y - 0.05, STRIP_Z), at(X, STRIP_Y - 0.05, STRIP_Z)], [at(0, STRIP_Y, STRIP_Z - 0.05), at(X, STRIP_Y, STRIP_Z - 0.05)], to(0, 1, 1));
  m.poly('shadow', [at(0, STRIP_Y, STRIP_Z - 0.05), at(X, STRIP_Y, STRIP_Z - 0.05), at(X, STRIP_Y, 0), at(0, STRIP_Y, 0)], to(0, 1, 0), 0);

  const c = Math.cos(GRAIN), s = Math.sin(GRAIN);
  add('brushed', grain(top.geometries().brushed, (x, y) => [x * sx * c - y * sy * s, x * sx * s + y * sy * c], j));
  add('brushed', grain(side.geometries().brushed, (x, y, z) => [y * 1.08, z], [j[1], j[0]]));
  add('brushed', grain(sole.geometries().brushed, (x, y) => [y, x], j));   // running on from the level underside
  for (const [k, g] of Object.entries(m.geometries())) add(k, g);
  screw(sx, sy, add);
}

/** A lug screw: a dished polished hole sunk in the flank with a hex-socket head in it. Local axes: z out of the flank, 0 at its face. */
function screw(sx, sy, add) {
  const n = new THREE.Vector3(sx * N[0], sy * N[1], 0), up = new THREE.Vector3(0, 0, 1), across = new THREE.Vector3().crossVectors(up, n);
  const M = new THREE.Matrix4().makeBasis(across, up, n).setPosition(sx * flankX(D.lugScrewY), sy * D.lugScrewY, D.lugScrewZ);
  const S = D.lugScrewR, hex = circle(0.27, 6), head = 0.51, z = -0.17;       // [E] head, socket and depths; W&W no. 2 shows the kind
  const list = {
    polished: [lathe([[[S + 0.004, 0], [S - 0.05, -0.06], [S - 0.1, -0.15], [S - 0.13, -0.27]]], { segs: 40 })],
    shadow: [lathe([[[S - 0.1, -0.27], [head - 0.05, -0.27]]], { segs: 40 }), flat(hex, [], z - 0.26), walls([hex], z - 0.27, z - 0.05, true)],
    spark: [lathe([[[head + 0.05, -0.3], [head + 0.05, z - 0.07]], [[head + 0.05, z - 0.07], [head - 0.02, z]]], { segs: 40 }), flat(circle(head - 0.02, 40), [hex], z), walls([hex], z - 0.06, z, true)],
  };
  for (const [k, gs] of Object.entries(list)) for (const g of gs) add(k, g.applyMatrix4(M));
}

/** One set of attributes for all, so any two geometries merge. */
export function plain(g) {
  const o = g.index ? g.toNonIndexed() : g, n = o.attributes.position.count;
  if (!o.attributes.uv) o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  if (!o.attributes.color) o.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  // Triangles with no area (where a corner closes to a point) are dropped: they have no normal.
  const p = o.attributes.position, nor = o.attributes.normal, D0 = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), keep = [];
  for (let i = 0; i < n; i += 3) {
    A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A);
    if (B.cross(C).length() > 1e-8 && [0, 1, 2].every(k => D0.fromBufferAttribute(nor, i + k).lengthSq() > 0.5)) keep.push(i, i + 1, i + 2);
  }
  if (keep.length === n) return o;
  o.setIndex(keep);
  return o.toNonIndexed();
}

/** ends: false leaves the end links out, for a watch that builds its own. */
export async function buildCase({ F, report, ends = true }) {
  const lists = {}, add = (k, g) => (lists[k] || (lists[k] = [])).push(plain(g));
  for (const sx of [1, -1]) for (const sy of [1, -1]) quarter(sx, sy, add);
  // The bore's wall, seen from inside, and a dark neck in the hairline under the bezel.
  add('shadow', lathe([[[RO, D.caseZ1], [RO, -0.2]]], { segs: 80 }));
  add('shadow', lathe([[[18.5, D.caseZ1 - 0.05], [18.5, D.bezelZ0 + 0.2]]], { segs: 120 }));
  guards(add); crown(add); if (ends) endLinks(add);
  const group = new THREE.Group();
  let triangles = 0;
  for (const [k, list] of Object.entries(lists)) {
    const mesh = new THREE.Mesh(merge(list), F[k]);
    mesh.name = `case ${k}`; mesh.castShadow = mesh.receiveShadow = true;
    triangles += mesh.geometry.attributes.position.count / 3;
    group.add(mesh);
  }
  report.case = { triangles, meshes: group.children.length };
  if (triangles > 90000) report.warnings.push(`case: ${triangles} triangles, over 90000`);
  return { group };
}
