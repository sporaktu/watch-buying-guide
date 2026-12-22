// The day dial at 9 of the GM-2110D-2B: a sunk navy disc with fine rings and six strokes, a black ring with the days over its right
// half, the raised navy collar outside that, and the black faceted hand that points at the day. Sizes from dims.js; [R] read off FRONT
// (turned square, 107.8 px a mm), [E] estimate. The left half of the seat is dial.js's own field.
import * as THREE from '../../vendor/three.module.js';
import { lathe, flatRing } from '../../kit/geo.js';
import { finishMaterial } from '../../kit/finishes.js';
import { D } from './dims.js';
import { COL, seen } from './finish.js';
import { STYLE, word, move } from './letters.js';

const RAD = Math.PI / 180;
const DISC_Z = 6.12;                      // NOT IN DIMS: [E] the disc, under the dial's floor
const RING_Z = 6.56, COLLAR_Z = 6.72;     // NOT IN DIMS: [E] the black ring; the collar's top round it
const SEAT = 3.62, GROOVE = 0.142;        // [R] the wall round the disc; one groove's width: 24 rings from 0 to 3.4
const COLLAR = [5.12, 5.55, 5.92];        // [R] the collar's flat, then its slope down to the dial
/** The days: the angle clockwise from 12 at which the hand stands for day k, 0 being Sunday [R]. The letters read outwards. */
export const dayAngle = (k) => 13.5 + 25.5 * k;
const DAYS = ['SU', 'M', 'T', 'W', 'T', 'F', 'S'], DAY_R = 4.36, DAY_CAP = 0.78;   // [R]
const STROKE = { r0: 2.36, r1: 3.2, w: 0.2 };                                      // [R]
// The hand, [across, along]: half its outline from the tip to the tail, and the edges of its flat top between two sloping sides [R]
const HAND = { tip: 3.2, tipHalf: [0.2, 0.36], shoulder: 3.02, tail: -2.35, tailHalf: 1.62, end: -2.8, endHalf: 1.2, flat: [0.24, 0.72], line: { r0: 1.65, r1: 3.12, w: 0.2 }, pin: 0.38 };
const LEAN = 2.4;   // the slopes are lit as if this much steeper, as in hands.js

/** The hand as facets: a flat top, a slope down either side, an upright skirt. */
function handGeo(z0, z1) {
  const low = z0 + 0.07, H = HAND, p = [], quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  const flatAt = (y) => H.flat[1] + (H.flat[0] - H.flat[1]) * (y - H.end) / (H.tip - H.end);
  const rim = [[H.tipHalf[0], H.tip], [H.tipHalf[1], H.shoulder], [H.tailHalf, H.tail], [H.endHalf, H.end]];
  for (const s of [1, -1]) {
    const q = (a, b, c, d) => (s > 0 ? quad(a, b, c, d) : quad(d, c, b, a)), top = (y) => [s * flatAt(y), y, z1], out = ([x, y], z) => [s * x, y, z];
    for (let i = 0; i < 3; i++) {
      q(top(rim[i + 1][1]), out(rim[i + 1], low), out(rim[i], low), top(rim[i][1]));
      q(out(rim[i + 1], low), out(rim[i + 1], z0), out(rim[i], z0), out(rim[i], low));
    }
    q([0, H.end, z1], top(H.end), top(H.tip), [0, H.tip, z1]);
    q([0, H.end, z0], out(rim[3], z0), out(rim[3], low), [0, H.end, low]); q([0, H.end, low], out(rim[3], low), top(H.end), [0, H.end, z1]);
    q(out(rim[0], z0), [0, H.tip, z0], [0, H.tip, low], out(rim[0], low)); q(out(rim[0], low), [0, H.tip, low], [0, H.tip, z1], top(H.tip));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  const n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); if (v.z > 0.5) v.set(v.x * LEAN, v.y * LEAN, v.z).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

const plate = (list, z) => {
  const shapes = list.map(({ outer, holes }) => { const s = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x, y))); s.holes = holes.map(h => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))); return s; });
  return new THREE.ShapeGeometry(shapes, 1).translate(0, 0, z);
};

export async function buildSubdial({ F }) {
  const group = new THREE.Group(), dial = new THREE.Group(), own = [], keep = (x) => { own.push(x); return x; };
  dial.position.set(D.sub[0], D.sub[1], 0);
  group.add(dial);
  const add = (g, m, to = dial) => { const mesh = new THREE.Mesh(keep(g), m); to.add(mesh); return mesh; };
  // Fine concentric grooves, each a hollow band. They are laid by position, so no uv.
  const rings = (color, o) => { const m = keep(finishMaterial('circular', { metalness: 0.7, roughness: 0.34, anisotropy: 0.6, measures: [GROOVE, 0, 0.16, 0.62], relief: 0.02, tone: 0.05, envMapIntensity: 0.8, glare: 0.5, ...o })); m.color.copy(seen(color)); return m; };
  const navy = keep(F.dial.clone()), deep = keep(F.dial.clone());
  navy.color.copy(seen(COL.step)); deep.color.copy(seen(COL.dial)).multiplyScalar(0.55);
  const half = { phi0: -Math.PI / 2, phiLen: Math.PI };

  // seat and disc
  add(flatRing(0, 3.42, DISC_Z, { segs: 96 }), rings(COL.step));
  add(lathe([[[3.42, DISC_Z], [3.5, DISC_Z - 0.04], [SEAT, DISC_Z - 0.04]], [[SEAT, DISC_Z - 0.04], [SEAT, D.dialZ + 0.02]]], { segs: 96 }), deep);
  add(plate([1, 2, 3, 4, 5, 6].flatMap(k => move([{ outer: [[-STROKE.w / 2, STROKE.r0], [STROKE.w / 2, STROKE.r0], [STROKE.w / 2, STROKE.r1], [-STROKE.w / 2, STROKE.r1]], holes: [] }], 0, 0, dayAngle(k))), DISC_Z + 0.03), F.print);

  // the black ring with the days, and the collar
  add(lathe([[[COLLAR[0], RING_Z], [SEAT - 0.02, RING_Z]]], { segs: 96, ...half }), rings(COL.black, { metalness: 0.35, roughness: 0.4, measures: [0.125, 0, 0.2, 0.62] }));
  add(lathe([[[SEAT - 0.02, DISC_Z], [SEAT - 0.02, RING_Z]]], { segs: 64, ...half }), F.black);
  add(lathe([[[COLLAR[2], D.dialZ - 0.05], [COLLAR[1], COLLAR_Z]], [[COLLAR[1], COLLAR_Z], [COLLAR[0], COLLAR_Z]], [[COLLAR[0], COLLAR_Z], [COLLAR[0] - 0.03, RING_Z]]], { segs: 96, ...half }), navy);
  // the two cut ends of ring and collar, at 12 and 6
  for (const s of [1, -1]) {
    const y = (r) => s * r, face = [[y(SEAT - 0.02), D.dialZ - 0.1], [y(COLLAR[2]), D.dialZ - 0.1], [y(COLLAR[1]), COLLAR_Z], [y(COLLAR[0]), COLLAR_Z], [y(COLLAR[0]), RING_Z], [y(SEAT - 0.02), RING_Z]];
    const g = new THREE.ShapeGeometry(new THREE.Shape((s > 0 ? face.slice().reverse() : face).map(p => new THREE.Vector2(...p)))), a = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < a.count; i++) { a.setXYZ(i, 0, a.getX(i), a.getY(i)); n.setXYZ(i, -1, 0, 0); }
    if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const [p, q, r] = [ix[i], ix[i + 1], ix[i + 2]].map(k => [a.getY(k), a.getZ(k)]), area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]); if (area > 0) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; } }
    add(g, navy);
  }
  add(plate(DAYS.flatMap((t, k) => { const a = dayAngle(k); return move(word(t, { ...STYLE.small, w: t === 'M' || t === 'W' ? 0.98 : 0.84, cap: DAY_CAP, gap: 0.12 }), DAY_R * Math.sin(a * RAD), DAY_R * Math.cos(a * RAD), a - 90); }), RING_Z + 0.03), F.print);

  // the hand
  const hand = new THREE.Group(), [z0, z1] = D.dayHandZ, satin = keep(new THREE.MeshPhysicalMaterial({ color: 0x3a393f, metalness: 0.6, roughness: 0.4 }));
  hand.name = 'day hand';
  dial.add(hand);
  add(handGeo(z0, z1), satin, hand);
  const L = HAND.line, line = keep(new THREE.MeshStandardMaterial({ color: 0xe8ebec, roughness: 0.6 }));
  add(plate([{ outer: [[-L.w / 2, L.r0], [L.w / 2, L.r0], [L.w / 2, L.r1], [-L.w / 2, L.r1]], holes: [] }], z1 + 0.02), line, hand);
  add(lathe([[[HAND.pin + 0.09, z1 - 0.05], [HAND.pin + 0.09, z1 + 0.05]], [[HAND.pin + 0.09, z1 + 0.05], [HAND.pin, z1 + 0.05]], [[HAND.pin, z1 + 0.05], [HAND.pin, z1 + 0.02]]], { segs: 40 }), F.black, hand);
  add(lathe([[[HAND.pin, z1 + 0.03], [0, z1 + 0.03]]], { segs: 40 }), keep(new THREE.MeshPhysicalMaterial({ color: 0x8d9698, metalness: 1, roughness: 0.38 })), hand);
  add(lathe([[[0.3, DISC_Z], [0.3, z0 + 0.1]]], { segs: 24 }), F.black);   // the pin under it

  return {
    group,
    tick(date, dt, camera, state) { hand.rotation.z = -dayAngle(state.day) * RAD; },
    dispose() { own.forEach(o => o.dispose()); },
  };
}
