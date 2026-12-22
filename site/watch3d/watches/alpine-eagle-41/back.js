// The Alpine Eagle's back: the barrel's brushed underside, the polished round rim under it, the screwed back ring with
// its engraving, eight slotted screws, the satin collar and the sapphire over the movement (movement.js builds that).
// Read on Chopard's back picture (b-chopard-04.jpg, 39.1 px a mm, ring centre 1645, 2371) and, for the heights, on the
// side picture (c-chopard-05.jpg). Built facing +Z in a group turned half a turn about Y, so x is the picture's right and
// heights here are h = -z. All the engraving is cut for real: holes in the ring's face, walls, and a dark floor below.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge, BRUSH_TILE } from '../../kit/geo.js';
import { screw } from '../../kit/finishes.js';
import { D, caseEdgeX, caseUnderAt } from './dims.js';
import { ALPINE, onArc, rose, SCRIPT } from './logo.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const FACE = -D.backRimZ, CUT = 0.09;          // the brushed face, and how deep the lettering is cut [E]
const LETTER_R = 16.67, CAP = 1.55;            // [R] ALPINE and EAGLE: 15.90 to 17.45
const LIP = 14.15;                              // [R] the opening's edge: the fine bright line at 14.1 to 14.3 all round
const ROSE_R = 16.72, SCRIPT_R = 17.0, SCRIPT_DEG = 270.7;   // [R]
// [R] The screws, degrees clockwise from 12 as seen from behind, and each slot's lean from upright (clockwise). They
// stand as they were left on Chopard's own watch, no two alike.
const SCREWS = [[-12.4, 0], [12.4, 0], [77.5, -20], [102.5, 36], [167.6, -39], [192.4, 57], [257.5, -41], [282.4, 12]];

const at = (r, deg) => [r * Math.sin(deg * RAD), r * Math.cos(deg * RAD)];
/** Contours turned to stand on the ring at deg, tops outward. */
const stand = (list, r, deg) => { const [cx, cy] = at(r, deg), c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), f = ([x, y]) => [cx + x * c + y * s, cy - x * s + y * c]; return list.map(k => ({ outer: k.outer.map(f), holes: k.holes.map(h => h.map(f)) })); };
const V = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
/** A flat face with holes, grain 12 to 6. */
function flat(outer, holes, h, tile = BRUSH_TILE) {
  const s = new THREE.Shape(V(outer)); s.holes = holes.map(k => new THREE.Path(V(k)));
  const g = new THREE.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getY(i) / tile, p.getX(i) / tile); p.setZ(i, h); }
  return g.index ? g.toNonIndexed() : g;
}
/** Upright walls round closed outlines, seen from inside the cut (or from outside a raised island). */
function walls(rings, h0, h1, inward) {
  const pos = [], uv = [];
  for (const r of rings) {
    const ccw = r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0;
    const pts = ccw === inward ? r.slice().reverse() : r;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (const [a, z] of [[p, h0], [q, h0], [q, h1], [p, h0], [q, h1], [p, h1]]) { pos.push(a[0], a[1], z); uv.push(z / BRUSH_TILE, i / 9); } });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}
const circle = (r, n, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i * TAU / n), cy + r * Math.sin(i * TAU / n)]);

/** The script Chopard as flat ribbons a hair over the face: its hairlines cross, so it is laid on rather than cut. */
function script(h) {
  const pos = [], tri = (a, b, c) => pos.push(a[0], a[1], h, b[0], b[1], h, c[0], c[1], h);
  for (const s of SCRIPT) {
    const P = [], k = (i) => s[Math.min(s.length - 1, Math.max(0, i))];
    for (let i = 0; i < s.length - 1; i++) for (let j = 0; j < 8 || (i === s.length - 2 && j === 8); j++) {
      const t = j / 8, [a, b, c, d] = [k(i - 1), k(i), k(i + 1), k(i + 2)];
      P.push([0, 1, 2].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)));
    }
    const side = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * p[2] / 2, (b[0] - a[0]) / l * p[2] / 2]; });
    for (let i = 1; i < P.length; i++) {
      const [p, q, m, n] = [P[i - 1], P[i], side[i - 1], side[i]], A = [p[0] - m[0], p[1] - m[1]], B = [q[0] - n[0], q[1] - n[1]], C = [q[0] + n[0], q[1] + n[1]], E = [p[0] + m[0], p[1] + m[1]];
      tri(A, B, C); tri(A, C, E);
    }
    for (const p of [P[0], P[P.length - 1]]) { const ring = circle(p[2] / 2, 14, p[0], p[1]); ring.forEach((r, i) => tri(p, r, ring[(i + 1) % 14])); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.computeVertexNormals();
  const [x, y] = at(SCRIPT_R, SCRIPT_DEG);
  g.rotateZ(-SCRIPT_DEG * RAD); g.translate(x, y, 0);
  return g;
}

/** The barrel's underside from the rim out to its thin bevel, the slot for the case's centre cap left free. */
function underside() {
  const list = [], ys = [];
  for (let y = 7; y < 18.6; y += 0.6) ys.push(y);
  for (let y = 18.6; y <= D.endUnderY + 1e-6; y += 0.15) ys.push(Math.min(y, D.endUnderY));
  const r = D.rimR - 0.15, x0 = (y) => Math.max(D.notchX, Math.sqrt(Math.max(0, r * r - y * y))), x1 = (y) => caseEdgeX(y) - D.underChamfer + 0.005;
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const nx = 12, X = (i, j) => x0(ys[i]) + (x1(ys[i]) - x0(ys[i])) * j / (nx - 1);
    list.push(gridGeo(ys.length, nx, (i, j, o) => { o[0] = sx * X(i, j); o[1] = sy * ys[i]; o[2] = -caseUnderAt(ys[i]); }, (i, j, o) => { o[0] = ys[i] / BRUSH_TILE; o[1] = X(i, j) / BRUSH_TILE; }, { flip: sx * sy > 0 }));
  }
  return merge(list);
}

export async function buildBack({ M, F, report }) {
  const group = new THREE.Group(), inner = new THREE.Group();
  inner.rotation.y = Math.PI;
  group.add(inner);
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); if (name) m.name = name; inner.add(m); return m; };

  // Lettering first: it decides the holes in the face.
  const cuts = [];
  for (const [word, mid] of [['ALPINE', -37.95], ['EAGLE', 36.05]]) for (const l of onArc(ALPINE, word, CAP, LETTER_R, mid)) cuts.push(...stand(l.contours, LETTER_R, l.deg));
  cuts.push(...stand(rose(1.15), ROSE_R, 0));
  const spots = SCREWS.map(([deg, lean]) => ({ p: at(D.backScrewR, deg), lean })), holeR = D.backScrewHeadR + 0.03;
  const face = [flat(circle(D.backFlatR, 200), [circle(D.backGlassR, 160), ...cuts.map(c => c.outer), ...spots.map(s => circle(holeR, 48, s.p[0], s.p[1]))], FACE)];
  for (const c of cuts) for (const isle of c.holes) face.push(flat(isle, [], FACE));
  add(merge(face), F.brushed, 'back ring');
  add(merge([...cuts.map(c => flat(c.outer, [], FACE - CUT)), walls(cuts.map(c => c.outer), FACE - CUT, FACE, true), walls(cuts.flatMap(c => c.holes), FACE - CUT, FACE, false), script(FACE + 0.008)]), F.engrave, 'engraving');

  // Edge, rim and collar, all turned. Runs are [radius, height], smooth inside a run and creased between runs.
  add(merge([
    lathe([[[D.backR, -0.1], [D.backR, 0.14]], [[D.backR, 0.14], [18.84, 0.58], [D.backFlatR, FACE]]], { segs: 200 }),                   // the ring's polished slope
    lathe([[[D.rimR, 0.95 * -1], [D.rimR, -0.16]], [[D.rimR, -0.16], [D.rimR - 0.05, -0.07], [D.rimR - 0.14, -0.04]], [[D.rimR - 0.14, -0.04], [D.rimR - 0.24, -0.08], [D.rimR - 0.26, -0.2]]], { segs: 200 }),
    lathe([[[LIP + 0.19, 1.2], [LIP + 0.12, 1.19], [LIP + 0.02, 1.13]], [[LIP + 0.02, 1.13], [LIP, 1.0], [LIP, 0.25]]], { segs: 160 }),     // the lip round the glass and its wall
    lathe([[[D.backGlassR, FACE - 0.05], [D.backGlassR - 0.05, FACE + 0.1]]], { segs: 160 }),
  ]), F.polished, 'back edge');
  // The collar is turned in two steps with a fine groove between them.
  add(lathe([[[D.backGlassR - 0.05, FACE + 0.1], [D.backGlassR - 0.12, 1.12], [14.8, 1.15]], [[14.8, 1.15], [14.77, 1.08], [14.71, 1.08]], [[14.71, 1.08], [14.68, 1.17], [LIP + 0.19, 1.2]]], { segs: 160 }), F.satin, 'back collar');
  add(lathe([[[D.rimR - 0.2, -0.12], [D.backR - 0.05, -0.12]]], { segs: 120 }), F.shadow, 'back joint');
  add(underside(), F.brushed, 'underside');

  // Screws: polished flat heads in a fine dark ring, flush with the face.
  const heads = [], floors = [], wells = [];
  for (const { p, lean } of spots) {
    const s = screw(p, D.backScrewHeadR - 0.03, FACE - 0.5, FACE + 0.015, 90 - lean, { slot: 0.18, bevel: 0.035 });
    heads.push(s.head); floors.push(s.slot); wells.push(circle(holeR, 48, p[0], p[1]));
  }
  add(merge(heads.map(g => (g.index ? g.toNonIndexed() : g))), F.polished, 'back screws');
  add(merge(floors.map(g => (g.index ? g.toNonIndexed() : g))), F.satin, 'back screw slots');
  add(merge([walls(wells, FACE - 0.5, FACE, true), ...wells.map(w => flat(w, [], FACE - 0.45))]), F.shadow, 'back screw wells');

  // Sapphire: two thin additive shells, as on the front.
  // A flat glass mirrors a whole lamp at once and veiled half the movement, so its reflections are kept as faint as the
  // front's (bezel.js).
  const glass = -D.backGlassZ, R = LIP, quiet = (m, v) => { const c = m.clone(); c.specularIntensity = v; return c; };
  add(lathe([[[R, glass - 0.02], [R - 0.1, glass]], [[R - 0.1, glass], [0, glass]]], { segs: 96 }), quiet(M.crystal, 0.03), 'crystal back');
  const under = add(new THREE.CircleGeometry(R, 96), quiet(M.crystalInner, 0.015), 'crystal back inner'); under.position.z = glass - D.backGlassThick;
  if (D.backZ > -1.2 + 1e-9) report.warnings.push('back: the collar is not the lowest point');
  return { group };
}
