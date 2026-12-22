// The bezel and all it holds: the brushed cushion with its bevel and wall, the polished lip of its opening, the flat crystal
// with its bevelled edge, the bright seat under that edge, and the polished frame between the cushion and the dial's round ring.
// Everything is a band between two offsets of one outline (D.bezelIn), so the lines run even all round.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, TAU } from '../../kit/geo.js';
import { D, cushion, grow, deck } from './dims.js';
import { lifted } from './finish.js';

const EDGE = 0.07;                  // [E] the crisp polished line on every edge of the brushed steel
const SEAT = [-0.62, 8.2];          // a bright line 0.2 wide just inside the crystal's bevel, retro-01 at 1:30 and retro-02; its height [E]
// The wall's foot follows the deck down at 12 and 6 (retro-04, site-05), a black seam a tenth above it (site-19).
const foot = (y) => deck(y) + 0.11;
const GLASS = { top: 0.13, inner: 0.07 };                   // [E] reflection of the two faces; the photographs show the dial clear
const STEPS = [36, 30], up = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** The outline moved out by d, closed (the first point again at the end), with the length run so far along the opening. */
const line = (d) => { const p = cushion(grow(D.bezelIn, d), ...STEPS); return [...p, p[0]]; };
const ROUND = (() => { const p = line(D.bezelBevelOut); let s = 0; const l = p.map((q, i) => (i ? (s += Math.hypot(q.x - p[i - 1].x, q.y - p[i - 1].y)) : 0)), k = Math.round(s / BRUSH_TILE) * BRUSH_TILE / s; return l.map(v => v * k); })();   // whole tiles, so the grain closes

function build(cols, rows, at, normal, uv, shade) {
  const P = [], N = [], U = [], C = [], idx = [], v = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), O = new THREE.Vector3();
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const p = at(i, j), t = uv ? uv(p, i, j) : [0, 0], s = shade ? shade(p, i, j) : 1; v.set(...normal(i, j, p)).normalize();
    P.push(...p); N.push(v.x, v.y, v.z); U.push(t[0] / BRUSH_TILE, t[1] / BRUSH_TILE); C.push(s, s, s);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
  const tri = (a, b, c) => {
    O.fromArray(P, 3 * a); A.fromArray(P, 3 * b).sub(O); B.fromArray(P, 3 * c).sub(O); A.cross(B);
    v.fromArray(N, 3 * a).add(O.fromArray(N, 3 * b)).add(O.fromArray(N, 3 * c));
    if (A.dot(v) >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < cols - 1; i++) for (let j = 0; j < rows - 1; j++) { const k = i * rows + j; tri(k, k + rows, k + 1); tri(k + rows, k + rows + 1, k + 1); }
  return g.setIndex(idx);
}
/** A band round the opening. rows: [out from the opening, z or z at y, normal outwards, normal upwards]. */
function band(rows, uv, shade) {
  const l = rows.map(r => line(r[0]));
  return build(l[0].length, rows.length, (i, j) => { const p = l[j][i], z = rows[j][1]; return [p.x, p.y, typeof z === 'function' ? z(p.y) : z]; }, (i, j) => [l[j][i].nx * rows[j][2], l[j][i].ny * rows[j][2], rows[j][3]], uv, shade);
}
/** A flat face across the whole opening, for the crystal. */
const pane = (d, z, s) => { const p = line(d); return build(p.length, 2, (i, j) => (j ? [0, 0, z] : [p[i].x, p[i].y, z]), () => [0, 0, s]); };
/** A rounded edge from [d, z] to [d, z], turning from the normal of one face to that of the next. */
const turn = (a, b, na, nb, n = 4) => up(0, 1, n).map(t => {
  const m = [na[0] + (nb[0] - na[0]) * t, na[1] + (nb[1] - na[1]) * t], l = Math.hypot(...m), bulge = 0.2 * EDGE * Math.sin(Math.PI * t);
  return [a[0] + (b[0] - a[0]) * t + bulge * m[0] / l, a[1] + (b[1] - a[1]) * t + bulge * m[1] / l, m[0] / l, m[1] / l];
});

export async function buildBezel({ M, F }) {
  const group = new THREE.Group(), add = (list, material, name, shadow = true) => {
    const m = new THREE.Mesh(list.length > 1 ? mergeGeometries(list, false) : list[0], material); m.name = name; m.castShadow = m.receiveShadow = shadow; group.add(m); return m;
  };
  const top = D.bezelTop, dx = D.bezelBevelOut - D.bezelFlat, dz = top - D.bezelBevelZ, l = Math.hypot(dx, dz), slope = [dz / l, dx / l], e = EDGE / 2;
  const wall = [1, 0], b0 = [D.bezelFlat + dx * e / l, top - dz * e / l], b1 = [D.bezelBevelOut - dx * e / l, D.bezelBevelZ + dz * e / l], w0 = [D.bezelBevelOut + 0.002, D.bezelBevelZ - e];
  // The top's grain runs straight from 12 to 6. On the bevel and the wall it runs over the edge, square to the outline all round.
  add([
    band([[EDGE, top, 0, 1], [D.bezelFlat - e, top, 0, 1]], ([x, y]) => [y, x]),
    band([[...b0, ...slope], [...b1, ...slope]], (p, i, j) => [j * (l - EDGE), ROUND[i]]),
    band([[...w0, ...wall], [D.bezelBevelOut + 0.04, (y) => foot(y) + 0.45, ...wall], [D.bezelWall, foot, ...wall]], (p, i) => [l + w0[1] - p[2], ROUND[i]], (p, i, j) => (j === 2 ? 0.65 : 1)),   // darker by the seam
  ], F.brushedAO, 'bezel brushed');
  add([
    band(turn([D.bezelFlat - e, top], b0, [0, 1], slope)),
    band(turn(b1, w0, slope, wall)),
    band(turn([EDGE, top], [0, top - EDGE], [0, 1], [-1, 0])),
    band([[0, top - EDGE, -1, 0], [0, 8.0, -1, 0]]),
    // the bright seat round the frame, seen through the crystal
    band([[0.05, SEAT[1], 0, 1], [SEAT[0] + EDGE, SEAT[1], -0.12, 1]]),
    band(turn([SEAT[0] + EDGE, SEAT[1]], [SEAT[0], SEAT[1] - EDGE], [-0.12, 1], [-1, 0.3])),
  ], F.polished, 'bezel polished');

  // A mirror: 16 to 100 of 255 on retro-02, 20 to 130 on site-16, light grey on the Steel Dial's wrist picture. So dark, never black.
  // Its strength in the display case is set so that the floor counts in full there; one floor then serves both lights.
  const mirror = lifted(F.plate.clone(), 0.065, 0.065); mirror.color.multiplyScalar(0.42); mirror.vertexColors = true;
  mirror.userData.sparkle = { room: 'sharp', strength: 3 };
  // The frame: from under the seat, level with it all round, falling a little to the circle where the ring begins.
  const o = line(SEAT[0] - 0.02), zo = D.flangeOutZ - 0.03, lip = 0.05, circle = (i, r, z) => { const a = Math.atan2(o[i].y, o[i].x); return [r * Math.cos(a), r * Math.sin(a), z]; };
  const plate = build(o.length, 9, (i, j) => { const c = circle(i, D.flangeInR + lip, D.flangeInZ), t = (j / 8) ** 2; return [o[i].x + (c[0] - o[i].x) * t, o[i].y + (c[1] - o[i].y) * t, zo + (D.flangeInZ - zo) * t]; },
    (i, j, p) => { const r = Math.hypot(p[0], p[1]); return [-0.06 * p[0] / r, -0.06 * p[1] / r, 1]; },
    null, (p, i) => 1 - 0.5 * Math.exp(-Math.hypot(p[0] - o[i].x, p[1] - o[i].y) / 0.4));       // the bezel's shadow along its outer edge, as on retro-01
  const rows = up(0, 1, 4).map(t => [D.flangeInR + lip * (1 - Math.sin(t * Math.PI / 2)), D.flangeInZ - lip * (1 - Math.cos(t * Math.PI / 2)), t]).concat([[D.flangeInR, 7.7, 1]]);
  add([plate, build(o.length, rows.length, (i, j) => circle(i, rows[j][0], rows[j][1]), (i, j, p) => { const r = Math.hypot(p[0], p[1]), a = rows[j][2] * Math.PI / 2; return [-Math.sin(a) * p[0] / r, -Math.sin(a) * p[1] / r, Math.cos(a)]; })], mirror, 'bezel frame');

  // Dark: the line between bezel and crystal, the closed underside, and what lies behind the frame.
  const g = -D.crystalGap, zb = D.crystalTop - D.crystalBevel * 0.8, dark = (r) => band(r);
  add([
    dark([[g - 0.1, zb - 0.08, 0, 1], [0.03, zb - 0.08, 0, 1]]),
    dark([[D.bezelWall, foot, 0, -1], [D.bezelWall - 0.05, foot, 0, -1]]), dark([[D.bezelWall - 0.05, foot, 1, 0], [D.bezelWall - 0.05, (y) => deck(y) - 0.05, 1, 0]]),
    dark([[D.bezelWall - 0.05, D.bezelFoot + 0.01, 0, -1], [0.05, D.bezelFoot + 0.01, 0, -1]]),
    dark([[0.05, D.bezelFoot, -1, 0], [0.05, 8.05, -1, 0]]),
    build(97, 2, (i, j) => { const a = TAU * (i % 96) / 96, r = j ? D.flangeInR + 0.3 : D.ringOut - 0.05; return [r * Math.cos(a), r * Math.sin(a), 7.68]; }, () => [0, 0, 1]),
  ], M.gasket, 'gasket seat', false);
  // The crystal's bevelled edge throws light back from inside, which additive shells cannot do: it is drawn as steel in shadow.
  add([band([[g, zb - 0.15, 1, 0], [g, zb, 1, 0]]), band([[g, zb, 0.62, 0.78], [g - D.crystalBevel, D.crystalTop, 0.62, 0.78]])], M.rehaut, 'gasket edge', false);

  M.crystal.specularIntensity = GLASS.top; M.crystalInner.specularIntensity = GLASS.inner;     // this watch's own set, so the glass may be set here
  const under = add([pane(g - 0.05, D.crystalTop - D.crystalThick, -1)], M.crystalInner, 'crystal underside', false), glass = add([pane(g - D.crystalBevel, D.crystalTop, 1)], M.crystal, 'crystal', false);
  under.renderOrder = 18; glass.renderOrder = 20;
  return { group, dispose() { mirror.dispose(); } };
}
