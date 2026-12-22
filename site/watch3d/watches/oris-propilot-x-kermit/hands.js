// The hands: hour and minute as brushed titanium frames round a sunk white fill, the seconds hand a plain needle with a
// pointed tail, on a stack of round hubs with a hollow pin. Outlines read off the maker's straight-on picture, each hand
// turned upright (measured from the pin, which stands higher than the dial and so a little off the print's centre).
// Every hand is one child of the group and turns about the axis alone. Grain runs along each hand: u = y / BRUSH_TILE.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, insetPoly, lathe, merge, polyArea } from '../../kit/geo.js';
import { D } from './dims.js';

// NOT IN DIMS: half widths and corners. `side` runs up the right-hand side from the stub tail to the tip: [x, y, how far
// the face has fallen there]. `fill` is the right-hand side of the lume, bottom to top. `hub` is the round's radius.
const FALL = 0.03;         // [E] the borders lean outward a little: the two sides of a hand differ in tone
const HOUR = {
  z: D.hourZ, hub: 1.2,
  side: [[0.42, -1.45, 0], [0.45, 0, 0], [0.48, 1.78, 0], [0.85, 2.12, FALL], [0.85, 2.36, FALL], [0.53, 7.95, FALL], [0.03, D.hourLen, FALL]],
  fill: [[0.3, 2.05], [0.46, 2.2], [0.51, 2.45], [0.17, 7.72], [0.12, 7.95], [0.04, 8.06]],
};
const MINUTE = {
  z: D.minuteZ, hub: 0.86,
  side: [[0.42, -1.5, 0], [0.42, 0, 0], [0.42, 1.74, 0], [0.78, 2.1, FALL], [0.77, 2.34, FALL], [0.32, 12.88, FALL], [0.03, D.minuteLen, FALL]],
  fill: [[0.24, 2.02], [0.39, 2.14], [0.45, 2.42], [0.1, 10.45], [0.07, 10.56], [0.03, 10.6]],
};
const SECOND = {
  z: D.secondZ, hub: 0.73,
  side: [[0.13, -D.secondTail], [0.32, -2.5], [0.32, -0.3], [0.255, 0.6], [0.245, 1.5], [0.17, 10], [0.12, 12.5], [0.05, D.secondLen]],
};
const LIP = 0.05, SINK = 0.07;      // [E] the bevel round the fill, and how deep the fill lies
const BEAT = 8;

/** Flat facets, each with its own normal; coordinates along the hand (faces) or along the edge (walls). */
function facets() {
  const P = [], U = [];
  const tri = (a, b, c, ua, ub, uc) => { P.push(...a, ...b, ...c); U.push(...ua, ...ub, ...uc); };
  const face = (a, b, c) => tri(a, b, c, ...[a, b, c].map(p => [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE]));
  const wall = (a, b, z0) => {     // from the edge a-b down to z0
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / BRUSH_TILE, t = BRUSH_TILE, A = [a[0], a[1], z0], B = [b[0], b[1], z0];
    tri(A, B, b, [0, 0], [l, 0], [l, (b[2] - z0) / t]); tri(A, b, a, [0, 0], [l, (b[2] - z0) / t], [0, (a[2] - z0) / t]);
  };
  const cap = (outer, holes, up) => {
    const all = [outer, ...holes].flat(), V = [outer, ...holes].map(c => c.map(p => new THREE.Vector2(p[0], p[1])));
    for (const f of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) {
      const [a, b, c] = f.map(i => all[i]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
      if (ccw === up) face(a, b, c); else face(a, c, b);
    }
  };
  const done = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeVertexNormals();
    return g;
  };
  return { face, wall, cap, done };
}

/** Right-hand side, bottom to top, to a closed anticlockwise outline. */
const mirror = side => { const p = [...side, ...side.slice().reverse().map(([x, ...r]) => [-x, ...r])]; return polyArea(p) < 0 ? p.reverse() : p; };

/** A round of the stack: its top brushed the same way as the hand, its edge eased, its side a true cylinder. */
function round(r, z0, z1, ease = 0.03) {
  const side = lathe([[[r, z0], [r, z1 - ease]], [[r, z1 - ease], [r - ease, z1]]], { segs: 72 }).toNonIndexed();
  const G = facets(), n = 72, at = i => [(r - ease) * Math.cos(TAU * i / n), (r - ease) * Math.sin(TAU * i / n), z1];
  G.cap(Array.from({ length: n }, (_, i) => at(i)), [], true);
  return [side, G.done()];
}

/** A framed hand: { frame, fill } geometries. */
function framed({ z, hub, side, fill }) {
  const G = facets(), top = z + D.handT;
  const outer = mirror(side).map(([x, y, fall]) => [x, y, top - fall]);
  const hole = mirror(fill).map(([x, y]) => [x, y, top]);
  // the lip slopes from the frame's inner edge down to the fill
  const foot = insetPoly(hole.map(p => [p[0], p[1]]), 0.02).map(p => [p[0], p[1], top - SINK]);
  const wide = insetPoly(hole.map(p => [p[0], p[1]]), 0.02 - LIP).map(p => [p[0], p[1], top]);
  G.cap(outer, [wide.slice().reverse()], true);
  for (let i = 0; i < wide.length; i++) {
    const j = (i + 1) % wide.length;
    G.face(wide[i], wide[j], foot[j]); G.face(wide[i], foot[j], foot[i]);
  }
  for (let i = 0; i < outer.length; i++) G.wall(outer[i], outer[(i + 1) % outer.length], z);
  G.cap(outer.map(([x, y]) => [x, y, z]), [], false);
  const L = facets();
  // the fill runs 0.02 under the lip's foot
  const pad = insetPoly(foot.map(p => [p[0], p[1]]), -0.02).map(p => [p[0], p[1], top - SINK + 0.004]);
  L.cap(pad, [], true);
  return { frame: [G.done(), ...round(hub, z - 0.05, top)], fill: L.done() };
}

export async function buildHands({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const hand = (name, ...meshes) => { const g = new THREE.Group(); g.name = name; g.add(...meshes); group.add(g); return g; };
  const mesh = (list, mat) => new THREE.Mesh(merge(list), mat);

  const h = framed(HOUR), m = framed(MINUTE);
  // Under each hub a slimmer pipe carries it: the hour's stands on the dial, the minute's on the hour's.
  const hour = hand('hour', mesh([...h.frame, ...round(0.95, D.dialZ - 0.2, D.hourZ, 0.01)], F.ti), new THREE.Mesh(h.fill, F.lume));
  const minute = hand('minute', mesh([...m.frame, ...round(0.62, D.hourZ, D.minuteZ, 0.01)], F.ti), new THREE.Mesh(m.fill, F.lume));

  const G = facets(), top = D.secondZ + D.handT, out = mirror(SECOND.side), inner = insetPoly(out, 0.02).map(p => [...p, top]);
  const rim = out.map(p => [...p, top - 0.02]);
  G.cap(inner, [], true);
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    G.face(rim[i], rim[j], inner[j]); G.face(rim[i], inner[j], inner[i]);
    G.wall(rim[i], rim[j], D.secondZ);
  }
  G.cap(rim.map(([x, y]) => [x, y, D.secondZ]), [], false);
  // The pin: a rounded collar with a hole down its middle, dark at the bottom.
  const c = D.capTop, pin = lathe([[[0.25, top - 0.05], [0.25, c - 0.05], [0.235, c - 0.02], [0.2, c], [0.17, c - 0.015], [0.15, c - 0.05], [0.15, top - 0.05]]], { segs: 40 });
  const floor = new THREE.CircleGeometry(0.16, 24);
  floor.translate(0, 0, top + 0.03);
  const second = hand('second', mesh([G.done(), ...round(SECOND.hub, D.secondZ, top, 0.02), ...round(0.36, D.minuteZ, D.secondZ, 0.01)], F.ti), new THREE.Mesh(pin, F.blast), new THREE.Mesh(floor, M.dark));

  if (D.capTop > D.glassIn - 0.2) report.warnings.push('hands: the pin is less than 0.2 under the crystal');

  group.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  // The time alone sets every hand, so nothing here ever moves by dt.
  const tick = (date) => {
    const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEAT + 1e-6) / BEAT;
    const min = date.getMinutes() + s / 60, hr = date.getHours() % 12 + min / 60;
    second.rotation.z = -s * 6 * DEG;
    minute.rotation.z = -min * 6 * DEG;
    hour.rotation.z = -hr * 30 * DEG;
  };
  return { group, tick };
}
