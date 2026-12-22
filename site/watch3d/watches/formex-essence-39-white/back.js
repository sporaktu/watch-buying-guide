// The back: the angular plate with its circular brushing, four slotted screws and four pins, the matt lettered ring that
// rises as a cone to the glass, the flat sapphire, and the Sellita under it with Formex's rotor (movement.js).
//
// The map from the flattened picture (ref/rectback.png, 36.9 px/mm, middle at (960, 960)) to the watch. This file builds as
// you look at the back with 12 up, x to the right, y up, z toward you, in a group turned half a turn about Y:
//   x here = (px - 960) / 36.9 = minus the watch's x      y here = (960 - py) / 36.9 = the watch's y      z here = -(the watch's z)
// So picture left is the crown's side (3 o'clock), picture right 9 o'clock, and the balance, up, is at 12. What stands above or
// below the plate is shifted in that picture; the ring's places were read at its own height on three pictures at once.
//
// The ring's letters are raised and polished on a sand-matt ground. Opposite the crown each watch carries its own serial
// number: that place is left plain.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, roundPoly, rng } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { D, backOutline } from './dims.js';
import { textLine, textRing } from './letters.js';
import { MARK } from './logo.js';
import { buildMovement, calm, domedScrew, join, reaches, strips } from './movement.js';
import { ring } from './movement-shapes.js';

const FACE = -D.backPlateZ, RING = D.backRingZ.map(z => -z), GLASS = -D.backGlassZ;
// NOT IN DIMS: the rise from the plate to the ring begins here (unrolled Monochrome 6: the bright band outside the ring)
const RISE_R = 14.55;
// The rotor's boss appears 0.43 above the plate in all three pictures; what a flat sapphire lifts is 0.43 of its thickness,
// so the boss stands about level with the plate
const GLASS_IN = -D.backGlassIn, GLASS_R = 11.98;
const SLOTS = [[-1, 1, -33], [1, 1, -50], [-1, -1, -25], [1, -1, 42]];      // corner, and the slot's angle on Monochrome 6
const SCREW_R = 0.88, SCREW_HOLE = 0.99, PIN_R = 0.33, PIN_HOLE = 0.5;      // [R]

/** The plate's edge as seen from behind: the outline mirrored, anticlockwise. */
const outline = (d) => backOutline(d).map(([x, y]) => [-x, y]).reverse();

const CONE = Math.atan2(RING[1] - RING[0], D.backRingR - D.backRingIn);
const coneZ = (r) => RING[0] + (D.backRingR - r) * Math.tan(CONE);
/** Lays a flat piece (x, y, height) on the ring's cone. */
function onCone(g) {
  const p = g.attributes.position, n = g.attributes.normal, s = Math.sin(CONE), c = Math.cos(CONE);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), h = p.getZ(i), r = Math.hypot(x, y), u = x / r, v = y / r, a = n.getX(i), b = n.getY(i), d = n.getZ(i);
    p.setXYZ(i, x + u * s * h, y + v * s * h, coneZ(r) + c * h);
    const out = a * u + b * v, round = b * u - a * v, R = out * c + d * s;       // the outward part tips with the cone
    n.setXYZ(i, R * u - round * v, R * v + round * u, d * c - out * s);
  }
  return g;
}

/** Strokes as raised bars: flat bright tops, a hair domed, and sloping sides. half: half the top's width. */
function raised(lines, { half = 0.066, slope = 0.034, tall = 0.075 } = {}) {
  const P = [], N = [], U = [];
  const put = (q, n) => { const l = Math.hypot(...n); P.push(...q); N.push(n[0] / l, n[1] / l, n[2] / l); U.push(q[0], q[1]); };
  for (const l of lines) {
    const p = l.filter((q, i) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-5), n = p.length, closed = Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < 1e-4;
    const dir = (i) => { const a = p[i], b = p[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
    const [first, last] = closed ? [0, 0] : reaches(p, (half + slope) * 0.75, half + slope, 0.1);
    const node = p.map((q, i) => {
      const a = i ? dir(i - 1) : (closed ? dir(n - 2) : dir(0)), b = i < n - 1 ? dir(i) : (closed ? dir(0) : dir(n - 2)), m = [-(a[1] + b[1]), a[0] + b[0]], k = 2 / Math.max(0.5, m[0] ** 2 + m[1] ** 2);
      const e = closed ? 0 : i === 0 ? -first : i === n - 1 ? last : 0, c = [q[0] + a[0] * e, q[1] + a[1] * e], w = Math.hypot(...m);
      const o = (d, h) => [c[0] + m[0] * k * d, c[1] + m[1] * k * d, h];
      return { p: [o(half + slope, 0), o(half, tall), o(0, tall + 0.004), o(-half, tall), o(-half - slope, 0)], s: [m[0] / w, m[1] / w], a, c };
    });
    const lean = [[1, 0.62], [1, 0.62], [0.09, 1], [0, 1], [-0.09, 1], [-1, 0.62], [-1, 0.62]], rows = [[0, 1, 0, 1], [1, 2, 2, 3], [2, 3, 3, 4], [3, 4, 5, 6]];
    for (let i = 0; i + 1 < n; i++) for (const [u, v, a, b] of rows) {
      const A = node[i], B = node[i + 1], nn = (k, t) => [k.s[0] * lean[t][0], k.s[1] * lean[t][0], lean[t][1]];
      for (const [k, q, t] of [[A, u, a], [A, v, b], [B, v, b], [A, u, a], [B, v, b], [B, u, a]]) put(k.p[q], nn(k, t));
    }
    if (!closed) for (const [k, e] of [[node[0], -1], [node[n - 1], 1]]) {
      const f = [k.p[0], k.p[4]].map(q => [q[0] + k.a[0] * slope * e, q[1] + k.a[1] * slope * e, 0]), nn = [k.a[0] * e, k.a[1] * e, 0.62], quad = [k.p[1], k.p[3], f[1], f[0]], fan = [[0, 1, 2], [0, 2, 3], [4, 5, 6], [7, 8, 9]];
      const all = [...quad, k.p[0], k.p[1], f[0], k.p[3], k.p[4], f[1]];
      for (const t of fan) for (const j of e > 0 ? t.slice().reverse() : t) put(all[j], nn);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  return g;
}
/** Every triangle turned to face the way its normals say. */
function facing(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let t = 0; t < p.length; t += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.subarray(t, t + 9), u = [bx - ax, by - ay, bz - az], v = [cx - ax, cy - ay, cz - az];
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (m[0] * (n[t] + n[t + 3] + n[t + 6]) + m[1] * (n[t + 1] + n[t + 4] + n[t + 7]) + m[2] * (n[t + 2] + n[t + 5] + n[t + 8]) < 0) for (const l of [p, n]) for (let k = 0; k < 3; k++) [l[t + 3 + k], l[t + 6 + k]] = [l[t + 6 + k], l[t + 3 + k]];
  }
  return g;
}

/** The even pits of the sand-matt ground, as a tileable normal map. */
function sand(size = 256) {
  const r = rng(39), h = Float32Array.from({ length: size * size }, () => r() + r() - 1), d = new Uint8Array(size * size * 4), H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = (H(x + 1, y) - H(x - 1, y)) * 0.3, b = (H(x, y + 1) - H(x, y - 1)) * 0.3, l = Math.hypot(a, b, 1), k = (y * size + x) * 4;
    d[k] = (-a / l * 0.5 + 0.5) * 255; d[k + 1] = (-b / l * 0.5 + 0.5) * 255; d[k + 2] = (0.5 / l + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/** The plate's face and its eased edge, column by column out to the outline. */
function plateGeo() {
  const inner = outline(-D.backSeam / 2 - 0.07), outer = outline(-D.backSeam / 2), cols = [];
  // the outline's own points, and more between them where they lie far apart, so that the brushing's curve stays round
  inner.forEach((p, i) => { const q = inner[(i + 1) % inner.length], a = outer[i], b = outer[(i + 1) % inner.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.35)); for (let k = 0; k < n; k++) { const t = k / n, mix = (u, v) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; cols.push([mix(p, q), mix(a, b)]); } });
  const N = cols.length, ang = cols.map(([p]) => Math.atan2(p[1], p[0]));
  for (let j = 1; j < N; j++) while (ang[j] < ang[j - 1]) ang[j] += TAU;
  const turn = (j) => (j >= N ? ang[0] + TAU : ang[j]) / TAU * 13;
  const from = RISE_R - 0.03;          // a little over the rise: the two are divided differently round the circle
  const face = gridGeo(8, N, (i, j, o) => { const p = cols[j][0], R = Math.hypot(...p), r = from + (R - from) * i / 7; o[0] = p[0] / R * r; o[1] = p[1] / R * r; o[2] = FACE; }, (i, j, o) => { const R = Math.hypot(...cols[j % N][0]); o[0] = turn(j); o[1] = (from + (R - from) * i / 7) / BRUSH_TILE; }, { closedJ: true });
  const prof = [[1, FACE - 0.07], [0.72, FACE - 0.026], [0.36, FACE - 0.006], [-0.02, FACE + 0.0005]];
  const edge = gridGeo(prof.length, N, (i, j, o) => { const [p, q] = cols[j], [t, z] = prof[i]; o[0] = p[0] + (q[0] - p[0]) * t; o[1] = p[1] + (q[1] - p[1]) * t; o[2] = z; }, (i, j, o) => { o[0] = turn(j); o[1] = i / 20; }, { closedJ: true, flip: true });
  // the wall below the eased edge is dark: polished, it lit up inside the seam and drew a bright line where the watch has a black one
  const wall = gridGeo(2, N, (i, j, o) => { const q = cols[j][1]; o[0] = q[0]; o[1] = q[1]; o[2] = i ? FACE - 0.07 : -0.6; }, (i, j, o) => { o[0] = turn(j); o[1] = i / 20; }, { closedJ: true, flip: true });
  return { face, edge, wall };
}

export async function buildBack({ M, F, frozen, report }) {
  const group = new THREE.Group(); group.name = 'back'; group.rotation.y = Math.PI;
  const own = [], add = (geo, mat, name, { cast = false, receive = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = receive; group.add(m); own.push(geo); return m; };
  const brushed = [], polished = [], bright = [], gap = [], segs = 224, [z0, z1] = RING, rIn = D.backRingIn;

  // ---- the plate, and its hollow rise to the ring
  const p = plateGeo(); brushed.push(p.face); polished.push(p.edge); gap.push(p.wall);
  const rise = Array.from({ length: 7 }, (_, i) => { const a = Math.PI / 2 * i / 6; return [RISE_R - 0.36 * Math.sin(a), FACE + (z0 - FACE) * (1 - Math.cos(a))]; });
  brushed.push(lathe([rise], { segs })); polished.push(lathe([[[14.19, z0], [14.17, z0 + 0.012], [14.14, z0 + 0.005]]], { segs }));
  gap.push(lathe([[[14.15, z0 + 0.004], [14.11, z0 - 0.05], [D.backRingR - 0.01, z0 + 0.002]]], { segs }));

  // ---- the ring: matt cone, polished inner rim, the seat under the glass
  const lip = rIn + 0.14;
  const ground = lathe([[[D.backRingR, z0], [13.4, coneZ(13.4)], [12.8, coneZ(12.8)], [lip, coneZ(lip)]]], { segs, tile: 4 });
  polished.push(lathe([[[lip, coneZ(lip)], [lip - 0.03, coneZ(lip) + 0.018], [rIn + 0.05, z1 + 0.01], [rIn, z1 - 0.03], [rIn, z1 - 0.2]]], { segs }));
  gap.push(lathe([[[rIn + 0.01, z1 - 0.12], [GLASS_R - 0.03, z1 - 0.12]]], { segs }));
  brushed.push(lathe([[[GLASS_R, z1 - 0.2], [11.72, 0.78], [D.backGlassR + 0.06, GLASS_IN + 0.1], [D.backGlassR, GLASS_IN - 0.02]]], { segs })); polished.push(lathe([[[D.backGlassR, GLASS_IN - 0.02], [D.backGlassR + 0.01, 0.2]]], { segs }));
  gap.push(lathe([[[D.backGlassR + 0.01, 0.21], [11.8, 0.0], [11.8, -3.6]]], { segs: 96 }));

  // ---- lettering. Angles are clockwise from 12 as you look at the back; [R] on the ring unrolled at its own height
  const CAP = 0.84, R = 13.22, W = 1.2;
  const words = [['SAPPHIRE', 220.45, 9.58, W], ['CRYSTAL', 175.9, 8.4, W], ['STAINLESS', 379.85, 10.6, W], ['STEEL', 330.1, 5.77, W], ['100M', 129.4, 4.8, 1.24]];
  const lines = words.flatMap(([t, mid, width, wide]) => textRing(t, CAP, R, 90 - mid, { wide, width }));
  lines.push(...textLine('ESSENCE', CAP, { wide: 1.16, width: 7.27 }).strokes.map(s => s.map(([x, y]) => [x + 0.02, y - 12.94])));      // this one stands on a straight line
  for (const r of [13.59, 13.22, 12.85]) lines.push(Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = (148.7 - 5.7 * t) * DEG, q = r + 0.105 * Math.cos(Math.PI * (1.25 * t - 0.1)); return [q * Math.cos(a), q * Math.sin(a)]; }));     // the waves
  bright.push(onCone(facing(raised(lines))));
  const k = 0.66, m = plate(roundPoly(MARK.map(([x, y, r]) => [x * k, y * k + R, r * k]), 0, 4), { z0: 0, z1: 0.075, bevel: 0.034 });
  bright.push(onCone(m.top), onCone(m.edge));
  const number = strips(textRing('0339.1.6613', 0.66, 15.8, 90 - 179.8, { wide: 1.02, width: 6.29 }), 0.095, FACE + 0.02);

  // ---- screws and pins stand in dark rings
  for (const [x, y, deg] of SLOTS) {
    const c = [x * D.backScrew, y * D.backScrew], q = [x * D.backPin, y * D.backPin], s = domedScrew(c, SCREW_R, FACE + 0.024, deg, { slot: 0.13, rise: 0.034, tall: 0.03 });      // nearly flat: 0.03 high in the middle
    gap.push(plate(ring(SCREW_HOLE, c, 48), { z0: 0, z1: FACE + 0.02, bevel: 0 }).top, plate(ring(PIN_HOLE - 0.04, q, 36), { z0: 0, z1: FACE + 0.02, bevel: 0 }).top, s.floor); bright.push(s.head);
    const pin = lathe([[[PIN_R, FACE + 0.02], [PIN_R - 0.012, FACE + 0.045], [PIN_R - 0.045, FACE + 0.055]], [[PIN_R - 0.045, FACE + 0.055], [0.15, FACE + 0.062], [0, FACE + 0.064]]], { segs: 36 });
    const rim = lathe([[[PIN_HOLE, FACE + 0.002], [PIN_HOLE - 0.03, FACE + 0.012], [PIN_HOLE - 0.06, FACE + 0.021]]], { segs: 36 });
    pin.translate(q[0], q[1], 0); rim.translate(q[0], q[1], 0); bright.push(pin); brushed.push(rim);
  }

  // ---- the movement; its polished edges and dark places go into the back's own meshes
  const movement = buildMovement({ M, F, frozen, into: { polished, bright, gap } });
  group.add(movement.group);

  const pits = sand(); pits.anisotropy = M.maxAniso || 8; pits.repeat.set(0.7, 0.7);
  const matt = new THREE.MeshPhysicalMaterial({ color: 0xbfc0c1, metalness: 1, roughness: 0.5, normalMap: pits, normalScale: new THREE.Vector2(0.4, 0.4) });
  const engraved = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, metalness: 0, roughness: 0.6 });
  // The small flat heads, pins and letters: a true mirror this size shows one dark corner of the room and goes black. This steel
  // is a little softer, so that it gathers more of the room, and stays bright from every side.
  const light = calm(new THREE.MeshPhysicalMaterial({ color: 0xe2e4e7, metalness: 1, roughness: 0.2 }), { gain: 1.35, knee: 0.5, room: 0.35 });
  add(join(brushed), M.brushed, 'case back plate', { cast: true }); add(join(polished), M.polished, 'case back polished parts'); add(join(bright), light, 'case back bright heads and letters'); add(join(gap), F.gap, 'case back gaps', { receive: false });
  add(ground, matt, 'case back ring'); add(number, engraved, 'case back reference');

  // A flat pane mirrors the whole soft box behind the watch at once and hides what is under it: this one keeps less of it.
  const glass = M.crystal.clone(); glass.specularIntensity = 0.045;
  add(lathe([[[GLASS_R, z1 - 0.12], [GLASS_R, GLASS - 0.13]], [[GLASS_R, GLASS - 0.13], [GLASS_R - 0.13, GLASS]], [[GLASS_R - 0.13, GLASS], [6, GLASS], [0, GLASS]]], { segs: 160 }), glass, 'crystal-back', { receive: false }).renderOrder = 20;

  if (report) {
    let meshes = 0, tris = 0, bad = 0, thin = 0;
    group.traverse(o => { if (!o.isMesh) return; meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; for (const a of ['position', 'normal']) for (const v of g.attributes[a].array) if (!Number.isFinite(v)) bad++; const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) > 0.05) thin++; });
    report.back = { triangles: Math.round(tris), meshes };
    if (bad) report.warnings.push(`back: ${bad} broken coordinates`);
    if (thin) report.warnings.push(`back: ${thin} normals are not of length 1`);
    if (tris > 160000 || meshes > 26) report.warnings.push(`back: over budget, ${Math.round(tris)} triangles in ${meshes} meshes`);
    const box = new THREE.Box3(), part = new THREE.Box3();               // in the back's own frame
    movement.group.traverse(o => { if (o.isMesh && !o.parent.position.lengthSq()) { o.geometry.computeBoundingBox(); box.union(part.copy(o.geometry.boundingBox)); } });
    if (box.min.z < -D.movementZ[1] || box.max.z > GLASS_IN - 0.1) report.warnings.push(`back: the movement runs from ${box.min.z.toFixed(2)} to ${box.max.z.toFixed(2)}, outside its room`);
    const w = outline(0).map(q => q[0]); if (Math.abs(Math.min(...w) + D.backPlateCut) > 0.01) report.warnings.push('back: the plate\'s straight cut is not on the crown\'s side');
  }
  return { group, tick: (date, dt, camera) => movement.tick(date, dt, camera, group), dispose: () => { own.forEach(g => g.dispose()); glass.dispose(); matt.dispose(); engraved.dispose(); light.dispose(); pits.dispose(); movement.dispose(); }, moving: movement.moving };
}
