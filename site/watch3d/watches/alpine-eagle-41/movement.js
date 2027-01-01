// Chopard's Calibre 01.01-C as the sapphire back shows it: rhodium-plated bridges with a snailed grain, sunk violet-red
// jewels and black-filled engraving, the circular-grained mainplate under them, the barrel and the gilt wheels, the
// balance under its cock, and the rotor with its fluted sector.
//
// Where everything lies: movement-parts.js, traced on Chopard's pictures. This file gives the outlines their heights,
// edges and finishes. Built facing +Z in a group turned half a turn about Y, so x is right and y up as the back shows
// it (12 up, crown on the left). Heights: one is measured (the outer plates 0.87 under the bridges); the others are
// estimates that keep the order the pictures' shadows show, inside D.rotorZ and D.movementZ.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, insetPoly, polyArea, merge, flatRing } from '../../kit/geo.js';
import { makeFinishes, plate, gearOutline, jewel, screw, centred, hairspring, beat, rotorSwing, ringPts } from '../../kit/finishes.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import * as P from './movement-parts.js';

// heights toward the glass (the world's z is the negative of these)
const Z_TOP = -D.rotorZ;             // the rotor's raised band: nothing stands nearer the glass
const Z_FACE = -D.movementZ;         // the bridges
const Z_COCK = Z_FACE - 0.37;        // the balance cock (the press picture's visible wall, 0.36)
const Z_PLATE = Z_FACE - 0.87;       // the outer plates (measured, see movement-parts.js)
const Z_LEDGE = Z_FACE - 0.3;        // the cock at the lower left and the floor of the channel
const Z_FLOOR = Z_FACE - 2.6;        // the mainplate's grained face
const Z_BACK = -(D.dateZ - 0.08);    // the mainplate's far side: under the date disc, which the calibre's 4.95 mm includes
const BODY1 = Z_TOP - 0.1, BODY0 = Z_FACE + 0.33;      // the rotor's inner disc
const RIM0 = Z_PLATE + 0.38;         // the underside of its heavy rim, which passes over the outer plates only
const RIM_IN = P.mm(12.2);           // and that rim's inner wall, clear of the bridges and the regulator's index
const AMPLITUDE = 4.4;               // the balance's swing either way, radians (about 250 degrees)
const CASTS = /bridge|plate|^rotor$|rotor-polished|balance|edge|satin/;   // the parts big enough to throw a shadow worth its draw call
const SPOKES = [152, 243, 326];      // where the balance's arms stand at rest, degrees
const PUSH = 20;                     // rad/s, when spin() is called without a speed

// The studio's lamps behind the watch are a little blue; the picture's rhodium is neutral. So the plated parts and the
// rotor are a warm shade of the rhodium plating (#dcdcda), which comes out neutral on screen.
const PLATE = 0xe5dfd3;

const loose = (g) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', 'finCentre'].includes(k)) o.deleteAttribute(k);
  if (!o.attributes.uv) o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2));
  return o;
};
const buffer = (p, n) => {
  const g = new THREE.BufferGeometry(), u = [];
  for (let i = 0; i < p.length; i += 3) u.push(p[i], p[i + 1]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return g;
};
const ccw = (l) => (polyArea(l) < 0 ? l.slice().reverse() : l);

/** A flat face at height z: a loop with holes in it, facing the glass. */
function face(outline, holes, z) {
  const v = [outline, ...holes].map(l => l.map(p => new THREE.Vector2(p[0], p[1]))), all = [outline, ...holes].flat(), p = [], n = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) {
    const A = all[a], B = all[b], C = all[c], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    for (const q of up ? [A, B, C] : [A, C, B]) { p.push(q[0], q[1], z); n.push(0, 0, 1); }
  }
  return buffer(p, n);
}
/** The wall and polished bevel of one loop, from z0 up to z1. `inside`: the loop is a hole. Smooth along curves. */
function rim(loop, z0, z1, b, inside = false) {
  const l = inside ? ccw(loop).slice().reverse() : ccw(loop), n = l.length, top = b > 0 ? insetPoly(l, b) : l, p = [], nn = [];
  const out = l.map((a, i) => { const q = l[(i + 1) % n], d = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1; return [(q[1] - a[1]) / d, (a[0] - q[0]) / d]; });
  const soft = (a, c) => { if (a[0] * c[0] + a[1] * c[1] < 0.75) return a; const d = Math.hypot(a[0] + c[0], a[1] + c[1]); return [(a[0] + c[0]) / d, (a[1] + c[1]) / d]; };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, na = soft(out[i], out[(i + n - 1) % n]), nb = soft(out[i], out[j]);
    const quad = (A, B, C, E, za, zb, lo, hi) => {
      const put = (q, z, m, t) => { p.push(q[0], q[1], z); nn.push(m[0] * Math.cos(t), m[1] * Math.cos(t), Math.sin(t)); };
      put(A, za, na, lo); put(B, za, nb, lo); put(C, zb, nb, hi); put(A, za, na, lo); put(C, zb, nb, hi); put(E, zb, na, hi);
    };
    quad(l[i], l[j], l[j], l[i], z0, z1 - b, 0, 0);
    if (b > 0) quad(l[i], l[j], top[j], top[i], z1 - b, z1, 28 * DEG, 62 * DEG);
  }
  return buffer(p, nn);
}
/**
 * A bridge: { top, edge, ink }. holes: [{ loop, b }] openings with their own bevels. words: engraving from P.INK, cut
 * through the top as real letters with a black floor just under the surface; the eyes of O, P, A stay standing.
 */
function bridge(outline, { holes = [], words = [], z0, z1, bevel = 0.07 }) {
  const o = ccw(outline), cut = holes.map(h => ({ l: ccw(h.loop).slice().reverse(), b: h.b ?? 0.04 }));
  const tops = [], edges = [rim(o, z0, z1, bevel)], ink = [], letters = words.flatMap(w => w.ink), eyes = words.flatMap(w => w.eyes);
  tops.push(face(insetPoly(o, bevel), [...cut.map(c => insetPoly(c.l, c.b)), ...letters], z1));
  for (const c of cut) edges.push(rim(c.l, z0, z1, c.b, true));
  for (const l of letters) ink.push(face(ccw(l), [], z1 - 0.035), rim(l, z1 - 0.04, z1, 0, true));
  for (const e of eyes) { tops.push(face(ccw(e), [], z1)); ink.push(rim(e, z1 - 0.04, z1, 0)); }
  return { tops, edges, ink, outline };
}
/** A turned part about `at`: profile [[radius, z], ...] from the middle outward, faces up and out. */
function turned(at, profile, segs = 40) {
  const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])).reverse(), segs);
  g.rotateX(Math.PI / 2); g.translate(at[0], at[1], 0);
  return g;
}
const circle = (at, r, n = 40) => ringPts(r, n, at[0], at[1]);
/** An opening of radius r at `at`, run out through the plate's edge in the direction deg, as a U. */
const slotOut = (at, r, deg, far) => {
  const a = deg * DEG, c = [Math.cos(a), Math.sin(a)], pts = [];
  for (let i = 0; i <= 28; i++) { const t = a + Math.PI / 2 + Math.PI * i / 28; pts.push([at[0] + r * Math.cos(t), at[1] + r * Math.sin(t)]); }
  pts.push([at[0] + r * c[1] + far * c[0], at[1] - r * c[0] + far * c[1]], [at[0] - r * c[1] + far * c[0], at[1] + r * c[0] + far * c[1]]);
  return pts;
};
/** Cut a U that is open at the edge out of an outline: the outline's points inside it give way to the U's own arc. */
function notch(outline, u) {
  const o = ccw(outline), inside = (p) => { let c = false; for (let i = 0, j = u.length - 1; i < u.length; j = i++) if ((u[i][1] > p[1]) !== (u[j][1] > p[1]) && p[0] < (u[j][0] - u[i][0]) * (p[1] - u[i][1]) / (u[j][1] - u[i][1]) + u[i][0]) c = !c; return c; };
  // finer steps first, so that the cut ends where the U crosses the edge
  const fine = [];
  o.forEach((p, i) => { const q = o[(i + 1) % o.length], k = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05)); for (let j = 0; j < k; j++) fine.push([p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k, j === 0]); });
  const flag = fine.map(inside), n = fine.length, first = flag.findIndex((f, i) => f && !flag[(i + n - 1) % n]);
  if (first < 0) return o;
  let len = 0; while (flag[(first + len) % n]) len++;
  const out = [];
  for (let i = len; i < n; i++) { const p = fine[(first + i) % n]; if (p[2] || i === len || i === n - 1) out.push([p[0], p[1]]); }
  // the outline is walked anticlockwise and the U's arc runs anticlockwise about its own middle: go round it backwards
  const arc = u.slice(0, 29).reverse();
  const end = out[out.length - 1], d = (q) => Math.hypot(q[0] - end[0], q[1] - end[1]);
  return [...out, ...(d(arc[0]) < d(arc[28]) ? arc : arc.reverse())];
}
/** Rings of the rotor between its two ends. prof: [[r, z, yLeft, yRight], ...] from the middle outward. */
function sector(prof, n = 150) {
  const ends = prof.map(([r, , l, q]) => [Math.PI + Math.asin(-l / r), TAU - Math.asin(-q / r)]);
  const list = [];
  for (let k = 0; k + 1 < prof.length; k++) {
    list.push(loose(gridGeo(2, n + 1, (i, j, o) => { const [r, z] = prof[k + i], [a, b] = ends[k + i], t = a + (b - a) * j / n; o[0] = r * Math.cos(t); o[1] = r * Math.sin(t); o[2] = z; }, (i, j, u) => { u[0] = j; u[1] = i; })));
  }
  return list;
}
/** The two end faces of a sector whose profile is a closed ring of points. */
function caps(prof) {
  const p = [], n = [];
  for (const side of [0, 1]) {
    const q = prof.map(([r, z, l, e]) => { const y = side ? e : l; return [(side ? 1 : -1) * Math.sqrt(r * r - y * y), y, z]; });
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(prof.map(v => new THREE.Vector2(v[0], v[1])), [])) {
      const A = new THREE.Vector3(...q[a]), B = new THREE.Vector3(...q[b]), C = new THREE.Vector3(...q[c]);
      const m = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)).normalize();
      const t = m.y < 0 ? [A, C, B] : [A, B, C]; if (m.y < 0) m.negate();
      for (const v of t) { p.push(v.x, v.y, v.z); n.push(m.x, m.y, m.z); }
    }
  }
  return buffer(p, n);
}

export async function buildMovement({ M, F, frozen = false, report }) {
  const group = new THREE.Group(), mv = new THREE.Group();
  mv.name = 'calibre 01.01-C'; mv.rotation.y = Math.PI; group.add(mv);
  const K = makeFinishes(M);

  // ---- the finishes. The snailing: every line leaves the movement's centre and bends clockwise on its way out. The angle
  // it makes with the radius was measured patch by patch on the picture (10 degrees at 4 mm, 25 at 10; on the outer
  // plates 48 at 12), which is one spiral, tan(angle) = 2 pi r twist / arms, the same for all three bridges.
  const mat = {
    bridge: K.snail({ color: PLATE, arms: 330, twist: 2.41, dish: 0.17, roughness: 0.34, anisotropy: 0.7, tone: 0.2, envMapIntensity: 1.15 }),
    plate: K.snail({ color: PLATE, arms: 420, twist: 5.97, dish: 0.17, roughness: 0.34, anisotropy: 0.7, tone: 0.2, envMapIntensity: 1.15 }),
    perlage: K.perlage({ color: 0x8f887e, pitch: 0.72, spot: 0.86, dish: 0.035, relief: 0.03, tone: 0.16, roughness: 0.4 }),
    holder: F.satin.clone(),
    brushed: K.brushed({ color: PLATE, angle: -4 * DEG, fine: 0.05 }),
    cover: K.brushed({ color: 0xe0dbd1, angle: 8 * DEG, fine: 0.03, tone: 0.05, relief: 0.03, roughness: 0.46, anisotropy: 0.3 }),
    turned: K.grain({ color: 0xdcd7cd, ownCentre: true, fine: 0.04 }),
    satin: new THREE.MeshPhysicalMaterial({ color: 0xdcd7cd, metalness: 1, roughness: 0.3 }),
    slot: new THREE.MeshStandardMaterial({ color: 0x77787a, metalness: 1, roughness: 0.5 }),
    gilt: K.grain({ color: 0xf2bf62, ownCentre: true, fine: 0.05, roughness: 0.36, tone: 0.18, envMapIntensity: 1.2 }),
    deep: new THREE.MeshPhysicalMaterial({ color: 0x8a6430, metalness: 1, roughness: 0.4 }),   // gilt wheels far down, in shade
    jewel: K.ruby.clone(),
    edge: F.polished, shadow: F.shadow,
    ink: new THREE.MeshStandardMaterial({ color: 0x070708, metalness: 0, roughness: 0.55 }),
  };
  mat.holder.color.setHex(0x77777a); mat.holder.roughness = 0.5;
  mat.jewel.color.setHex(0x58203f); mat.jewel.emissive.setHex(COL.jewel); mat.jewel.emissiveIntensity = 0.06; mat.jewel.envMapIntensity = 0.9; mat.jewel.specularIntensity = 1;
  const bag = {};
  // the gilt parts are grained round their own middles: a part that names none takes its box's
  const middle = (g) => { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); return centred(g, [c.x, c.y]); };
  const add = (key, ...gs) => { for (const g of gs) { const o = loose(g); (bag[key] ||= []).push(key === 'gilt' ? middle(o) : o); } };
  const addBridge = (key, b) => { add(key, ...b.tops); add('edge', ...b.edges); if (b.ink.length) add('ink', ...b.ink); };

  // ---- small parts let into a face at height z
  const sinkAt = (at, r, R, z, down = 0.12) => add('edge', turned(at, [[r, z - down], [R - 0.05, z - down * 0.8], [R, z - 0.015]]));
  const setJewel = (j, z) => {
    const [r, R] = j.r, g = jewel(j.at, r, z - 0.07);
    add('jewel', g.stone); add('edge', g.pivot); sinkAt(j.at, r * 0.99, R, z);
    return { loop: circle(j.at, R), b: 0.03 };
  };
  const setScrew = (s, z, stand = 0.02) => {
    const [r, R] = s.r, g = screw(s.at, r, z - 0.3, z + stand, s.deg, { slot: 0.13, bevel: 0.05 });
    add('satin', g.head); add('slot', g.slot);
    add('shadow', turned(s.at, [[r * 0.9, z - 0.16], [R + 0.01, z - 0.15]], 32));
    return { loop: circle(s.at, R), b: 0.035 };
  };
  const setPin = (p, z, up = 0.1) => {   // a domed steel pin standing in a dark hole
    const [r, R] = p.r;
    add('edge', turned(p.at, [[0, z + up], [r * 0.45, z + up - r * 0.1], [r * 0.8, z + up - r * 0.35], [r, z + up - r * 0.8], [r, z - 0.3]], 24));
    add('shadow', turned(p.at, [[0, z - 0.25], [R + 0.01, z - 0.24]], 24));
    return { loop: circle(p.at, R, 32), b: 0.03 };
  };

  // ---- the three bridges
  const autoHoles = P.PINS.slice(1).map(p => setPin(p, Z_FACE, 0.06));
  {
    // the post in its wide polished dish, the violet ring round a broad pivot, and the slot with the lever in it
    const [r, R] = P.PINS[0].r, a = P.PINS[0].at;
    autoHoles.push({ loop: circle(a, R), b: 0.05 });
    add('edge', turned(a, [[r * 1.35, Z_FACE - 0.1], [R * 0.72, Z_FACE - 0.02], [R * 0.85, Z_FACE - 0.03], [R, Z_FACE - 0.1]]), turned(a, [[0, Z_FACE + 0.08], [r * 0.6, Z_FACE + 0.05], [r, Z_FACE - 0.08], [r, Z_FACE - 0.3]], 24));
    add('shadow', turned(a, [[0, Z_FACE - 0.2], [r * 1.4, Z_FACE - 0.19]], 24));
    const j = P.RINGJEWEL, [jr, jR, jp] = j.r;
    autoHoles.push({ loop: circle(j.at, jR), b: 0.04 });
    sinkAt(j.at, jr * 0.99, jR, Z_FACE);
    add('jewel', turned(j.at, [[jp, Z_FACE - 0.12], [jp * 1.12, Z_FACE - 0.07], [jr * 0.85, Z_FACE - 0.06], [jr, Z_FACE - 0.12]], 36));
    add('satin', turned(j.at, [[0, Z_FACE - 0.02], [jp * 0.85, Z_FACE - 0.03], [jp, Z_FACE - 0.07], [jp, Z_FACE - 0.3]], 32));
    autoHoles.push({ loop: P.SLOT, b: 0.04 });
    add('shadow', face(ccw(insetPoly(ccw(P.SLOT), -0.03)), [], Z_FACE - 0.62));
    const lever = plate(P.LEVER, { z0: Z_FACE - 0.6, z1: Z_FACE - 0.42, bevel: 0.03 });
    add('slot', lever.top); add('edge', lever.edge);
    const lp = P.LEVERPIN;
    add('edge', turned(lp.at, [[0, Z_FACE - 0.03], [lp.r[0] * 0.6, Z_FACE - 0.07], [lp.r[0], Z_FACE - 0.18], [lp.r[0], Z_FACE - 0.5]], 24));
  }
  addBridge('bridge', bridge(P.BRIDGES.auto, { holes: autoHoles, z0: Z_FACE - 0.95, z1: Z_FACE }));

  const mainHoles = [...P.JEWELS.slice(0, 3).map(j => setJewel(j, Z_FACE)), ...P.SCREWS.bridge.map(s => setScrew(s, Z_FACE))];
  for (const t of P.TUBES) {
    const [r, R] = t.r;
    mainHoles.push({ loop: circle(t.at, R), b: 0.04 });
    add('satin', turned(t.at, [[r * 1.35, Z_FACE - 0.02], [R * 0.76, Z_FACE - 0.02]], 36));
    add('edge', turned(t.at, [[r, Z_FACE - 0.12], [r * 1.35, Z_FACE - 0.02]], 32), turned(t.at, [[R * 0.76, Z_FACE - 0.02], [R * 0.8, Z_FACE - 0.1], [R, Z_FACE - 0.11]], 36));
    add('ink', turned(t.at, [[0, Z_FACE - 0.4], [r * 0.98, Z_FACE - 0.39], [r * 1.01, Z_FACE - 0.12]], 32));
  }
  {
    const [r, R] = P.POST.r, a = P.POST.at, z = Z_FACE;      // a steel bush with a ball in its middle
    mainHoles.push({ loop: circle(a, R), b: 0.04 });
    add('satin', turned(a, [[r * 1.5, z + 0.0], [R * 0.78, z + 0.0]], 36));
    add('edge', turned(a, [[r * 1.15, z - 0.12], [r * 1.5, z]], 32), turned(a, [[R * 0.78, z], [R * 0.82, z - 0.1], [R, z - 0.11]], 36), turned(a, [[0, z + 0.08], [r * 0.6, z + 0.04], [r, z - 0.1], [r, z - 0.2]], 24));
    add('ink', turned(a, [[r * 0.9, z - 0.14], [r * 1.16, z - 0.13]], 24));
    const [s, S] = P.STUD.r, c = P.STUD.at;                  // the winding wheel's stud, its top turned
    mainHoles.push({ loop: circle(c, S), b: 0.04 });
    add('turned', centred(loose(turned(c, [[0, z + 0.015], [s * 0.93, z + 0.015]], 48)), c));
    add('edge', turned(c, [[s * 0.93, z + 0.015], [s, z - 0.04], [s, z - 0.3]], 48));
    add('shadow', turned(c, [[s * 0.95, z - 0.12], [S + 0.01, z - 0.11]], 40));
  }
  const W = P.INK;
  addBridge('bridge', bridge(P.BRIDGES.main, { holes: mainHoles, words: [W.chopard, W.thirty, W.jewels, W.n31, W.cal], z0: Z_FACE - 0.95, z1: Z_FACE }));

  const trainHoles = P.JEWELS.slice(3).map(j => setJewel(j, Z_FACE));
  {
    const c = P.CHATON, g = jewel(c.at, c.r[0], Z_FACE - 0.05, { pivot: false });
    add('jewel', g.stone, turned(c.at, [[0, Z_FACE - 0.12], [c.r[0] * 0.3, Z_FACE - 0.1]], 20));
    add('gilt', turned(c.at, [[c.r[0] * 0.98, Z_FACE - 0.12], [c.r[0] * 1.03, Z_FACE - 0.02], [c.r[1], Z_FACE - 0.02]], 36));
    trainHoles.push({ loop: circle(c.at, c.r[1]), b: 0.04 });
  }
  addBridge('bridge', bridge(P.BRIDGES.train, { holes: trainHoles, z0: Z_FACE - 0.95, z1: Z_FACE }));

  // every picture draws a dark line round the bridges, where they stand over what lies beneath: a strip in shadow, just
  // wide enough to be seen from straight on
  const line = (loop, w, z) => face(insetPoly(ccw(loop), -w), [insetPoly(ccw(loop), 0.1)], z);
  add('shadow', line(P.BRIDGES.auto, 0.075, Z_LEDGE + 0.03), line(P.BRIDGES.main, 0.045, Z_LEDGE + 0.05), line(P.BRIDGES.train, 0.05, Z_LEDGE + 0.05));

  // ---- the outer plates, with the clamps that hold the movement in the case
  for (const [name, line] of Object.entries(P.PLATES)) {
    let o = line;
    const holes = P.SCREWS.plate[name].map(s => setScrew(s, Z_PLATE, 0.03));
    if (name === 'low') holes.push(...P.LOWPINS.map(p => setPin(p, Z_PLATE, 0.05)));
    if (name === 'left') holes.push({ loop: P.SIDESLOT, b: 0.03 });
    for (const c of P.CLAMPS.filter(k => k.plate === name)) {
      o = notch(o, slotOut(c.at, c.recess, c.deg, 6));
      const reach = P.mm(13.6) - Math.hypot(...c.at), tab = plate(slotOut(c.at, c.r, c.deg, reach), { z0: Z_PLATE - 0.45, z1: Z_PLATE - 0.12, bevel: 0.07 });
      add('satin', tab.top); add('edge', tab.edge);
      const s = screw(c.at, c.screw, Z_PLATE - 0.2, Z_PLATE + 0.1, c.slot, { slot: 0.13, bevel: 0.09 });
      add('edge', s.head); add('slot', s.slot);
      add('shadow', turned(c.at, [[c.screw * 0.95, Z_PLATE - 0.105], [c.screw + 0.035, Z_PLATE - 0.1]], 40), face(ccw(slotOut(c.at, c.recess + 0.05, c.deg, reach)), [], Z_PLATE - 0.7));
    }
    for (const c of [P.RECESS, P.BACKRECESS].filter(k => k.plate === name)) {
      o = notch(o, slotOut(c.at, c.r, c.deg, 6));
      add('shadow', face(ccw(slotOut(c.at, c.r + 0.05, c.deg, P.mm(1.6))), [], Z_PLATE - 0.95));
      const s = screw(c.screw.at, c.screw.r[0], Z_PLATE - 1, Z_PLATE - 0.6, c.slot, { slot: 0.14 });
      add('satin', s.head); add('slot', s.slot);
    }
    addBridge('plate', bridge(o, { holes, z0: Z_PLATE - 1.0, z1: Z_PLATE, bevel: 0.06 }));
  }
  add('shadow', face(ccw(insetPoly(ccw(P.SIDESLOT), -0.05)), [], Z_PLATE - 0.6));

  // ---- the cock at the lower left with its raised bar, the star and the blade spring; the ledge in the channel
  {
    const bar = P.BARPIN, st = P.STAR, zb = Z_LEDGE + 0.12;
    const low = bridge(P.STARCOCK, { z0: Z_FACE - 0.95, z1: Z_LEDGE, bevel: 0.05 }), up = bridge(P.STARBAR, { holes: [setPin(bar, zb, 0.18)], z0: Z_LEDGE - 0.1, z1: zb, bevel: 0.03 });
    addBridge('brushed', low); addBridge('brushed', up);
    const ledge = plate(P.LEDGE, { z0: Z_FACE - 0.9, z1: Z_LEDGE - 0.02, bevel: 0.03 }); add('satin', ledge.top); add('edge', ledge.edge);
    // the star: a round head with five hollows, as the picture shows it
    const pts = [];
    for (let i = 0; i < 120; i++) {
      const a = TAU * i / 120; let r = st.r;
      for (const k of st.notch) { const d = Math.atan2(Math.sin(a - k), Math.cos(a - k)) / 0.36; if (Math.abs(d) < 1) r -= st.r * 0.2 * Math.cos(d * Math.PI / 2) ** 0.8; }
      pts.push([st.at[0] + r * Math.cos(a), st.at[1] + r * Math.sin(a)]);
    }
    const s = plate(pts, { holes: [circle(st.pin.at, st.pin.r[1])], z0: zb + 0.02, z1: Z_FACE + 0.04, bevel: 0.05 });
    add('turned', centred(loose(s.top), st.at)); add('edge', s.edge);
    setPin(st.pin, Z_FACE - 0.05, 0.08);
    add('slot', turned(st.at, [[st.r * 0.5, zb + 0.03], [st.r * 1.03, zb + 0.03]], 48));
    const blade = plate(P.BLADE, { z0: Z_LEDGE - 0.3, z1: Z_LEDGE + 0.12, bevel: 0.04 }); add('satin', blade.top); add('edge', blade.edge);
  }

  // ---- the barrel under the automatic bridge, the gilt wheels, the mainplate and the ring that holds it all
  const gear = (w, z0, z1, depth, key = 'gilt') => {
    const g = plate(gearOutline(w.r, w.teeth, depth, { phase: w.phase || 0 }), { z0, z1, bevel: 0 });
    for (const q of [g.top, g.edge]) { q.translate(w.at[0], w.at[1], 0); add(key, q); }
  };
  gear(P.BARREL, Z_FACE - 1.75, Z_FACE - 1.4, 0.24);
  add('cover', turned(P.BARREL.at, [[0, Z_FACE - 1.1], [P.BARREL.cover - 0.1, Z_FACE - 1.1]], 120));
  add('edge', turned(P.BARREL.at, [[P.BARREL.cover - 0.1, Z_FACE - 1.1], [P.BARREL.cover - 0.07, Z_FACE - 1.14], [P.BARREL.cover - 0.03, Z_FACE - 1.14], [P.BARREL.cover, Z_FACE - 1.19], [P.BARREL.cover, Z_FACE - 1.5]], 120));
  gear(P.WINDING, Z_FACE - 0.62, Z_FACE - 0.42, 0.3);
  add('slot', turned(P.WINDING.at, [[P.WINDING.r * 0.6, Z_FACE - 0.68], [P.WINDING.r + 0.35, Z_FACE - 0.67]], 60));   // the bed its teeth turn over
  gear(P.CENTRE, Z_FACE - 2.35, Z_FACE - 2.15, 0.3, 'deep');
  gear(P.THIRD, Z_FACE - 1.55, Z_FACE - 1.35, 0.27);
  add('perlage', turned([0, 0], [[0, Z_FLOOR], [P.mm(13.4), Z_FLOOR]], 120));
  add('shadow', turned([0, 0], [[D.movementR, Z_FLOOR], [D.movementR, Z_BACK]], 90), loose(flatRing(0.01, D.movementR, Z_BACK, { down: true, segs: 90 })));
  // The bridges stand close together, and the gaps between them are black in every picture: a dark sheet under them,
  // cut away where the mainplate does show (round the barrel's teeth and round the balance).
  add('shadow', face(ccw([[-8, 1.2], [-2, 1], [4, 2], [11.6, 2.4], [11.2, -1.2], [4.6, -1.9], [2.2, -3.0], [1.2, -4.4], [-4, -6], [-9, -7], [-11, -2]].map(q => q.map(P.mm))), [], Z_FACE - 2.05));
  for (const gap of [[[4.7, 9.6], [6.2, 8], [7, 8.2], [9.4, 9.2], [9.1, 10]], [[10.6, 0.6], [13.5, 1.5], [13.4, 2.3], [10.6, 1.6]], [[-8, -6], [-8.4, -7], [-11.2, -8.2], [-11.4, -7.2]]]) add('shadow', face(ccw(gap.map(q => q.map(P.mm))), [], Z_PLATE - 0.95));
  // the foot of the main bridge's wall over the balance (press picture): it hides the rim just where the back picture is black
  add('shadow', face(ccw([[5.0, -0.9], [8.5, -0.7], [8.6, -1.4], [7.8, -1.62], [6.6, -1.66], [5.4, -1.8]].map(q => q.map(P.mm))), [], Z_FACE - 0.98));
  // the holding ring: grey metal in the shade of the back's lip, from the outer plates' edge on; it closes the case to radius 16.
  // The balance's rim reaches out to 14.0, so the ring's wall stands just outside that
  add('holder', turned([0, 0], [[P.mm(13.3), Z_FLOOR + 0.03], [P.mm(13.57), Z_FLOOR + 0.03], [P.mm(13.57), Z_PLATE - 0.26], [16, Z_PLATE - 0.26], [16, Z_FLOOR]], 120));

  // ---- the balance cock and the regulator over the balance
  const B = P.BALANCE, R = P.REG;
  addBridge('bridge', bridge(P.COCK, { z0: Z_FACE - 0.98, z1: Z_COCK, bevel: 0.08 }));
  {
    const top = Z_FACE - 0.02;
    const ring = plate(circle(B.at, R.ring, 64), { holes: [circle(B.at, R.bore, 56)], z0: Z_COCK - 0.2, z1: top, bevel: 0.05 });
    const index = plate(R.index, { holes: [circle(R.block.at, R.block.r[0] * 1.25, 24)], z0: Z_COCK, z1: top - 0.03, bevel: 0.04 });
    const stud = plate(R.stud, { z0: Z_COCK - 0.15, z1: top - 0.1, bevel: 0.04 });
    add('satin', ring.top, index.top, stud.top); add('edge', ring.edge, index.edge, stud.edge);
    // the gilt cap plate with the shock spring's lyre cut in it, round the balance's jewel
    const lyre = []; for (let i = 0; i < 60; i++) { const a = TAU * i / 60, r = R.stone * (1.12 + 0.28 * Math.max(0, Math.cos(3 * a)) ** 2); lyre.push([B.at[0] + r * Math.cos(a), B.at[1] + r * Math.sin(a)]); }
    const gold = plate(circle(B.at, R.gold, 56), { holes: [lyre], z0: Z_COCK - 0.1, z1: top - 0.1, bevel: 0.03 });
    add('gilt', gold.top, gold.edge);
    add('shadow', turned(B.at, [[0, top - 0.24], [R.gold, top - 0.24]], 40));
    const j = jewel(B.at, R.stone, top - 0.08, { pivot: false }); add('jewel', j.stone, turned(B.at, [[0, top - 0.13], [R.stone * 0.3, top - 0.12]], 16));
    for (const p of R.pins) add('gilt', turned(p.at, [[0, top - 0.05], [p.r[0], top - 0.06], [p.r[0], top - 0.2]], 20));
    add('gilt', turned(R.block.at, [[0, top - 0.06], [R.block.r[0] * 0.6, top - 0.06], [R.block.r[0] * 0.6, top - 0.4]], 4));
    add('edge', turned(R.disc.at, [[0, top - 0.015], [R.disc.r[0], top - 0.015], [R.disc.r[0], top - 0.1]], 24));
    const s = screw(R.screw.at, R.screw.r[0], Z_FLOOR, Z_FLOOR + 0.55, R.screw.deg); add('satin', s.head); add('slot', s.slot);
  }
  const fixed = new THREE.Group(); fixed.name = 'movement-still';
  const mesh = (list, m, name) => { const o = new THREE.Mesh(merge(list.map(loose)), m); o.name = name; o.receiveShadow = true; o.castShadow = CASTS.test(name); return o; };
  mv.add(fixed);

  const rose = new THREE.MeshPhysicalMaterial({ color: 0xf0b792, metalness: 1, roughness: 0.32 });
  const balance = new THREE.Group(); balance.name = 'balance'; balance.position.set(B.at[0], B.at[1], 0);
  {
    // Chopard says three spokes. The press picture shows them 91 and 83 degrees apart, not 120 (the rest of the turn is
    // under the cock), so they stand so here; turned to where the back picture has the one that shows, at 152 degrees.
    const z1 = Z_FACE - 1.1, r0 = B.r * 0.2, r1 = B.r - B.rim, half = B.r * 0.075, at = SPOKES.map(d => d * DEG), holes = [];
    at.forEach((a, k) => {
      const b = at[(k + 1) % 3] + (k === 2 ? TAU : 0), h = [], n = Math.ceil((b - a) / 0.09);
      // each arm widens where it runs into the rim
      for (let i = 0; i <= n; i++) { const lo = a + half * 1.9 / r1, hi = b - half * 1.9 / r1, t = lo + (hi - lo) * i / n; h.push([r1 * Math.cos(t), r1 * Math.sin(t)]); }
      for (const r of [r1 * 0.86, r1 * 0.5]) { const t = b - half / r; h.push([r * Math.cos(t), r * Math.sin(t)]); }
      for (let i = 0; i <= 10; i++) { const lo = b - half * 1.1 / r0, hi = a + half * 1.1 / r0, t = lo + (hi - lo) * i / 10; h.push([r0 * Math.cos(t), r0 * Math.sin(t)]); }
      for (const r of [r1 * 0.5, r1 * 0.86]) { const t = a + half / r; h.push([r * Math.cos(t), r * Math.sin(t)]); }
      holes.push(h);
    });
    const w = plate(ringPts(B.r, 110), { holes, z0: z1 - 0.32, z1, bevel: 0.05 });
    const lip = plate(ringPts(B.r, 110), { holes: [ringPts(B.r - B.rim * 0.52, 100)], z0: z1 - 0.45, z1: z1 + 0.05, bevel: 0.03 });   // the rim's brighter outer half stands a little higher
    balance.add(mesh([w.top, w.edge, lip.top, lip.edge], rose, 'balance wheel'));
  }
  const spring = hairspring({ r0: R.spring[0], r1: R.spring[1], turns: 11, width: 0.035, height: 0.12, z: Z_FACE - 0.92, color: 0xa9acb2 });
  spring.position.set(B.at[0], B.at[1], 0);
  mv.add(balance, spring);

  // ---- the rotor
  const Q = P.ROTOR, H = Q.hub, rotor = new THREE.Group(); rotor.name = 'rotor';
  {
    const steel = K.sunburst({ color: PLATE, rays: 1500, roughness: 0.34, anisotropy: 0.7, envMapIntensity: 1.2 });
    const ridge = new THREE.MeshPhysicalMaterial({ color: 0xf0eadf, metalness: 1, roughness: 0.3, envMapIntensity: 1.2 });
    // the bevel is brushed across and reads dark in every picture; it is a darker steel here, since the studio has no black wall low down
    const slope = K.sunburst({ color: 0x676562, rays: 1500, roughness: 0.34, anisotropy: 0.75, glare: 0.3 });
    const angle = (r, side) => (side ? TAU - Math.asin(-Q.endR / r) : Math.PI + Math.asin(-Q.endL / r));
    const arcAt = (r, back) => Array.from({ length: 121 }, (_, i) => { const t = angle(r, 0) + (angle(r, 1) - angle(r, 0)) * (back ? 120 - i : i) / 120; return [r * Math.cos(t), r * Math.sin(t)]; });
    const body = bridge([...arcAt(Q.flat), ...P.ROTOR.neck.slice(1, -1)], { holes: [{ loop: Q.window, b: 0.1 }, { loop: ringPts(H.race1, 72), b: 0.02 }], z0: BODY0, z1: BODY1, bevel: 0.05 });
    const band = bridge([...arcAt(Q.band1), ...arcAt(Q.band0, true)], { words: [W.rotor], z0: BODY0, z1: Z_TOP, bevel: 0.03 });
    const lev = (r, z, l = Q.endL, e = Q.endR) => [r, z, l, e];
    const bed = Z_TOP - 0.38, ridgeZ = Z_TOP - 0.18;
    const rimProf = [lev(Q.band1 - 0.03, Z_TOP - 0.03), lev(Q.rim, Z_TOP - 1.0, Q.rimEndL, Q.rimEndR), lev(Q.rim, RIM0, Q.rimEndL, Q.rimEndR)];
    // slopes beside the fluted sector: down from the disc, and up to the band
    const slopes = [...sector([lev(Q.flat - 0.04, BODY1 - 0.03), lev(Q.flute0, ridgeZ - 0.03)]), ...sector([lev(Q.flute1, ridgeZ - 0.03), lev(Q.band0 - 0.09, ridgeZ - 0.03), lev(Q.band0 + 0.01, Z_TOP - 0.03)])];
    const under = sector([lev(Q.rim, RIM0, Q.rimEndL, Q.rimEndR), lev(RIM_IN, RIM0), lev(RIM_IN, BODY0), lev(Q.flat, BODY0 + 0.01)]);
    const end = caps([lev(Q.band1 - 0.05, Z_TOP - 0.03), lev(Q.rim, Z_TOP - 1.0, Q.rimEndL, Q.rimEndR), lev(Q.rim, RIM0, Q.rimEndL, Q.rimEndR), lev(RIM_IN, RIM0), lev(RIM_IN, BODY0)].reverse());
    const mid = caps([lev(Q.flat - 0.05, BODY0), lev(Q.band0 + 0.05, BODY0), lev(Q.band0 + 0.05, Z_TOP - 0.05), lev(Q.flute1, ridgeZ - 0.03), lev(Q.flute0, ridgeZ - 0.03), lev(Q.flat - 0.05, BODY1 - 0.03)]);
    // the flutes: 56 grooves of even width between flat ridges, each ridge a little crowned so that it catches its own light
    const flutes = [], dark = [], step = (Q.groove1 - Q.groove0) / (Q.grooves - 1);
    for (let k = 0; k <= Q.grooves; k++) {
      const a = Q.groove0 + step * (k - 1), b = a + step, first = k === 0, last = k === Q.grooves, w = Q.grooveW / 2, foot = w * 0.45;
      const cols = [[0, bed], [1, ridgeZ - 0.01], [2, ridgeZ], [3, ridgeZ], [4, ridgeZ - 0.01], [5, bed]];
      flutes.push(...cols.slice(1).map((_, c) => loose(gridGeo(2, 2, (i, j, o) => {
        const r = i ? Q.flute1 + 0.02 : Q.flute0 - 0.02, [q, z] = cols[c + j];
        const lo = first ? angle(r, 0) + 0.004 - TAU : a + (q === 0 ? foot : w) / r, hi = last ? angle(r, 1) - 0.004 - TAU : b - (q === 5 ? foot : w) / r;
        const t = q <= 1 ? lo : q >= 4 ? hi : lo + (hi - lo) * (q === 2 ? 0.22 : 0.78);
        o[0] = r * Math.cos(t); o[1] = r * Math.sin(t); o[2] = z;
      }, (i, j, u) => { u[0] = i; u[1] = j; }))));
    }
    dark.push(...sector([lev(Q.flute0 - 0.1, bed + 0.01), lev(Q.flute1 + 0.1, bed + 0.01)]));
    dark.push(line(body.outline, 0.05, BODY0 + 0.01), face(ccw(Q.window), [insetPoly(ccw(Q.window), 0.06)], BODY0 + 0.01));
    // the bearing: the outer race turns with the rotor, dashes of dark round it where it is staked
    const o = [0, 0], thin = (r0, r1, z, a0, a1, n) => loose(gridGeo(2, n + 1, (i, j, q) => { const r = i ? r1 : r0, t = a0 + (a1 - a0) * j / n; q[0] = r * Math.cos(t); q[1] = r * Math.sin(t); q[2] = z; }, null));
    for (let k = 0; k < 18; k++) { const a = TAU * k / 18 + 0.09, long = [0.24, 0.16, 0.2][k % 3]; dark.push(thin(H.lip - 0.1, H.lip - 0.035, BODY1 + 0.022, a, a + long, 6)); }
    dark.push(thin(H.line - 0.012, H.line + 0.012, BODY1 + 0.02, 0, TAU, 96));
    const race = turned(o, [[H.race0, BODY1 - 0.3], [H.race0, BODY1 + 0.02], [H.race0 + 0.03, BODY1 + 0.05], [H.race1 - 0.03, BODY1 + 0.05], [H.race1, BODY1 + 0.01]], 90);
    const balls = []; for (let k = 0; k < H.balls; k++) { const a = H.ball0 + TAU * k / H.balls, b = new THREE.SphereGeometry(H.ballR, 12, 8); b.translate(H.ballAt * Math.cos(a), H.ballAt * Math.sin(a), BODY1 - 0.1); balls.push(b); balls.push(thin(H.cage0 + 0.02, H.cage1, BODY1 - 0.06, a + 0.14, a + TAU / H.balls - 0.14, 14)); }
    rotor.add(
      mesh([...body.tops, ...band.tops, ...slopes], steel, 'rotor'),
      mesh([...band.ink, ...dark], mat.ink, 'rotor-ink'),
      mesh(flutes, ridge, 'rotor-flutes'),
      mesh(sector(rimProf.slice(0, 2)), slope, 'rotor-bevel'),
      mesh([...body.edges, ...band.edges, ...sector(rimProf.slice(1)), ...under, end, mid, race, ...balls], F.polished, 'rotor-polished'),
    );
    // the middle stands still: the inner race, the frosted plate and its three screws, the dark hole
    add('shadow', turned(o, [[H.plate, BODY1 - 0.32], [H.race0 + 0.05, BODY1 - 0.31]], 72));
    add('edge', turned(o, [[H.plate, BODY1 - 0.12], [H.plate + 0.02, BODY1 - 0.07], [H.cage0 - 0.02, BODY1 + 0.01], [H.cage0, BODY1 - 0.02], [H.cage0, BODY1 - 0.3]], 80));
    add('frost', turned(o, [[H.hole, BODY1 - 0.1], [H.plate + 0.01, BODY1 - 0.1]], 72));
    add('ink', turned(o, [[0, BODY1 - 0.45], [H.hole, BODY1 - 0.44], [H.hole + 0.005, BODY1 - 0.1]], 40));
    for (const s of H.screws) { const g = screw(s.at, s.r[0], BODY1 - 0.12, BODY1 + 0.03, s.deg, { slot: 0.15, bevel: 0.03 }); add('satin', g.head); add('slot', g.slot); }
  }
  mv.add(rotor);
  mat.frost = new THREE.MeshPhysicalMaterial({ color: PLATE, metalness: 1, roughness: 0.48 });
  for (const [k, list] of Object.entries(bag)) fixed.add(mesh(list, mat[k], `movement-${k}`));

  // ---- the checks
  const warn = (t) => report && report.warnings && report.warnings.push(`movement: ${t}`);
  const span = (list, test = () => true) => { let lo = 1e9, hi = -1e9, far = 0, tris = 0; for (const o of list) { const a = o.geometry.attributes.position; tris += a.count / 3; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), r = Math.hypot(x, y); if (!test(r)) continue; lo = Math.min(lo, z); hi = Math.max(hi, z); far = Math.max(far, r); } } return { lo, hi, far, tris }; };
  const all = []; mv.traverse(m => { if (m.isMesh) all.push(m); });
  const whole = span(all), below = span(fixed.children, r => r > H.race1 + 0.1), outer = span(fixed.children, r => r > RIM_IN - 0.05), turn = span(rotor.children, r => r > H.race1 + 0.1);
  if (whole.hi > Z_TOP + 1e-4) warn(`stands ${whole.hi.toFixed(3)} high, over the rotor's face at ${Z_TOP}`);
  if (whole.lo < Z_BACK - 1e-4) warn(`goes up to z ${(-whole.lo).toFixed(3)} toward the dial, into the date disc's room above ${(-Z_BACK).toFixed(3)}`);
  if (below.hi > BODY0 - 0.02) warn(`a part ${below.hi.toFixed(3)} high is in the rotor's way at ${BODY0.toFixed(3)}`);
  if (outer.hi > RIM0 - 0.02) warn(`a part ${outer.hi.toFixed(3)} high is in the way of the rotor's rim at ${RIM0.toFixed(3)}`);
  if (all.some(m => m.geometry.attributes.position.array.some(Number.isNaN))) warn('a part has points that are not numbers');
  if (report) report.movement = { triangles: Math.round(whole.tris), meshes: all.length, highest: +whole.hi.toFixed(3), underRotor: +below.hi.toFixed(3), underRim: +outer.hi.toFixed(3), rotorR: +turn.far.toFixed(3) };

  // ---- the motion: the balance keeps the clock's time at 4 Hz; the rotor hangs, and swings back to rest when pushed
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 30, drag: 1.6, rotor, clear: 233, bare: [] });
  const tick = (date, dt, camera) => {
    const s = AMPLITUDE * beat(date, 4).swing;
    balance.rotation.z = s; spring.userData.wind(s);
    rotor.rotation.z = hang.step(dt, camera, mv, frozen);
  };
  const spin = (v = PUSH) => { if (!frozen) hang.kick(v); };
  const own = new Set(all.map(m => m.material)); for (const m of Object.values(F)) own.delete(m);
  return { group, tick, spin, dispose() { for (const m of own) m.dispose(); }, moving: { rotor, balance, spring } };
}
