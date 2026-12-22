// The three hands. Hour and minute are roofs of one width from a square tail to a short chisel tip, each with a square-ended slot of
// lume let into its ridge; the seconds hand is a needle, a low roof too, with a pointed tail and no lume. Each carries its own hub, a flat disc,
// and the pipe down to the hub below it; the seconds hand has the small open tube on top. Drawn pointing at 12, turned about Z only.
// Shapes are read off the straightened front (ref/crops/front-mm.png, 60 px/mm) and the macros tbz_1 and tbz_3.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { faceOf } from './faces.js';
import { keepRooms, windowed, COOL } from './dial.js';

const BEATS = 2 * D.beatHz;     // steps a second: 21,600 an hour
const EDGE = 0.08;              // [E] height of a hand's upright sides: the roof falls from handT to this
const CHISEL = 0.25;            // [R] front: the tip's corners lie this far behind its point, on both hands
const LEAN = 0.06;              // [E] the two tip facets lean back by this much from foot to roof (they flash on tbz_1)
const PROUD = 0.012;            // [E] the lume over the metal at the slot's sides
const TAIL_W = 0.34, TAIL_POINT = 0.36;   // [R] front: the seconds hand's tail is as wide as this, its point as long
const TUBE_R = 0.25, HOLE_R = 0.135;      // [R] front: the tube on the seconds hub and the dark hole in it
const TUBE_H = 0.11;            // [E]

/** Collects flat faces, corners anticlockwise from outside; no corner is shared, so every crease stays sharp. */
function faces() {
  const P = [], tri = (...p) => { for (const q of p) P.push(...q); };
  return {
    tri, quad: (a, b, c, d) => { tri(a, b, c); tri(a, c, d); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2));
      g.computeVertexNormals();
      return g;
    },
  };
}

/** Hour or minute hand: ridge along x = 0 at z0 + handT. */
function roof({ len, tail, w, z: z0, lume: [l0, l1] }) {
  const m = faces(), W = w / 2, lw = D.lumeW / 2, top = z0 + D.handT, fall = (D.handT - EDGE) / W, at = (x, y) => [x, y, top - fall * Math.abs(x)];
  const corner = len - CHISEL;
  for (const s of [1, -1]) {
    // one half of the hand; the other is its mirror image, so its corners are taken the other way round
    const quad = (a, b, c, d) => (s > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a)), tri = (a, b, c) => (s > 0 ? m.tri(a, b, c) : m.tri(c, b, a));
    const p = (x, y) => at(s * x, y), foot = (x, y) => [s * x, y, z0];
    quad(p(0, -tail), p(W, -tail), p(W, l0), p(0, l0));
    quad(p(lw, l0), p(W, l0), p(W, l1), p(lw, l1));
    quad(p(0, l1), p(W, l1), p(W, corner - LEAN), p(0, corner - LEAN));
    tri(p(0, corner - LEAN), p(W, corner - LEAN), p(0, len - LEAN));
    quad(foot(W, -tail), foot(W, corner), p(W, corner - LEAN), p(W, -tail));          // side
    quad(foot(W, corner), foot(0, len), p(0, len - LEAN), p(W, corner - LEAN));       // tip facet
    quad(foot(0, -tail), foot(W, -tail), p(W, -tail), p(0, -tail));                   // tail's end
    quad(foot(W, -tail), foot(0, -tail), foot(0, corner), foot(W, corner)); tri(foot(W, corner), foot(0, corner), foot(0, len));   // underside: it throws the shadow
    tri(p(0, l0), p(lw, l0), [0, l0, at(lw, 0)[2]]); tri(p(lw, l1), p(0, l1), [0, l1, at(lw, 0)[2]]);   // the ridge's cut ends in the slot
  }
  return m.geometry();
}
/** The lume in the slot: flat, square ended, its sides running down inside the hand. */
function slot({ w, z: z0, lume: [l0, l1] }) {
  const m = faces(), lw = D.lumeW / 2, fall = (D.handT - EDGE) / (w / 2), zt = z0 + D.handT - fall * lw + PROUD, zb = zt - 0.06;
  const r = (z) => [[lw, l0, z], [lw, l1, z], [-lw, l1, z], [-lw, l0, z]], a = r(zb), b = r(zt);
  for (let k = 0; k < 4; k++) m.quad(a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]);
  m.quad(...b);
  return m.geometry();
}
/** The seconds hand: [y, half width] from its pointed tail to its tip. */
function needle(z0) {
  const pts = [[-D.secondTail, 0.02], [-D.secondTail + TAIL_POINT, TAIL_W / 2], [0, D.secondW0 / 2], [D.secondL, D.secondW1 / 2]];
  const m = faces(), top = z0 + D.secondT, rise = D.secondT * 0.6;
  for (let i = 0; i + 1 < pts.length; i++) for (const s of [1, -1]) {
    const [ya, a] = pts[i], [yb, b] = pts[i + 1], quad = (...q) => (s > 0 ? m.quad(...q) : m.quad(...q.reverse()));
    const [A, B] = [[s * a, ya, top - rise], [s * b, yb, top - rise]];
    quad([0, ya, top], A, B, [0, yb, top]);
    quad([s * a, ya, z0], [s * b, yb, z0], B, A);
    quad([s * a, ya, z0], [0, ya, z0], [0, yb, z0], [s * b, yb, z0]);
    if (i === 0) quad([0, ya, z0], [s * a, ya, z0], A, [0, ya, top]);
    if (i === pts.length - 2) quad([s * b, yb, z0], [0, yb, z0], [0, yb, top], B);
  }
  return m.geometry();
}
/** A turned part from its section, listed from the bottom outside to the top middle; every corner a crease. */
const turned = (pts, segs = 72) => lathe(pts.slice(1).map((p, i) => [pts[i], p]), { segs }).toNonIndexed();
/** A hub's disc with a fine chamfer; it stands on its pipe. */
const disc = (r, z0, z1) => turned([[0, z0], [r, z0], [r, z1 - 0.03], [r - 0.03, z1], [0, z1]]);
const pipe = (r, z0, z1) => turned([[r, z0], [r, z1]], 48);

export async function buildHands({ F, report, model }) {
  const group = new THREE.Group(), face = faceOf(model);
  report.warnings = report.warnings || [];
  const lumed = F.lumeHand.clone();        // cloned with its tag, for the night
  if (face.lume) lumed.color.set(face.lume);
  lumed.color.lerp(F.lume.color, face.lume ? 0 : 0.6).multiply(COOL);      // [R] front: hardly warmer than the bars'
  const light = { uWindow: { value: 1 } }, steel = windowed(F, F.hand, light);
  const child = (name) => { const g = new THREE.Group(); g.name = name; group.add(g); return g; };
  const mesh = (to, geo, mat, name) => {
    const o = new THREE.Mesh(geo, mat);
    o.name = name; o.castShadow = true;    // no shadow falls on the metal: the shadow map is too coarse for faces 0.5 wide
    to.add(o);
    return o;
  };
  const hour = child('hour'), minute = child('minute'), second = child('second');
  const H = { len: D.hourL, tail: D.hourTail, w: D.hourW, z: D.hourZ, lume: D.hourLume }, M = { len: D.minuteL, tail: D.minuteTail, w: D.minuteW, z: D.minuteZ, lume: D.minuteLume };
  // A hub's flat top lies just under the roof's lower edges, so both faces run on over it to the next hub, as on the front.
  const flat = EDGE - 0.022, metal = [];
  metal.push([mesh(hour, merge([roof(H), disc(D.hourHub, D.hourZ - 0.02, D.hourZ + flat), pipe(0.8, D.dialZ - 0.05, D.hourZ)]), steel, 'hour hand'), steel]);
  mesh(hour, slot(H), lumed, 'hour lume');
  mesh(minute, merge([roof(M), disc(D.minuteHub, D.minuteZ - 0.02, D.minuteZ + flat), pipe(0.62, D.hourZ, D.minuteZ)]), steel, 'minute hand');
  mesh(minute, slot(M), lumed, 'minute lume');
  const s0 = D.secondZ, s1 = s0 + D.secondT - 0.02, t1 = s0 + D.secondT + TUBE_H;
  mesh(second, merge([needle(s0), disc(D.secondHub, s0 - 0.02, s1), pipe(0.35, D.minuteZ, s0),
    turned([[TUBE_R, s1 - 0.02], [TUBE_R, t1 - 0.03], [TUBE_R - 0.03, t1], [HOLE_R + 0.02, t1], [HOLE_R, t1 - 0.02], [HOLE_R, s1]], 48)]), steel, 'second hand');
  mesh(second, turned([[HOLE_R + 0.01, s1 + 0.02], [0, s1 + 0.02]], 32), F.shadow, 'second tube hole').castShadow = false;
  hour.add(keepRooms(metal, (showcase, day, wrist) => { light.uWindow.value = wrist ? 0 : day; }));              // see dial.js; the group itself may hold nothing but its three hands

  const tick = (date) => {
    const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEATS + 1e-6) / BEATS;
    const m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60;
    hour.rotation.z = -h * 30 * DEG; minute.rotation.z = -m * 6 * DEG; second.rotation.z = -s * 6 * DEG;
  };

  // Checks: the three children, the angles at 10:08:30, air over the seconds hand's tube, the budget.
  const bad = (t) => report.warnings.push(`hands: ${t}`);
  tick(new Date(2026, 10, 26, 10, 8, 30, 170));      // 170 ms: the first of six beats has passed
  const turns = group.children.map((o) => +(-o.rotation.z / DEG).toFixed(3));
  if (group.children.map((o) => o.name).join() !== 'hour,minute,second') bad(`children ${group.children.map((o) => o.name).join()}`);
  [304.2514, 51.0167, 181].forEach((a, i) => { if (Math.abs(turns[i] - a) > 0.002) bad(`${group.children[i].name} stands at ${turns[i]}, not ${a}, at 10:08:30.17`); });
  if (D.glassUnder - t1 < 0.2) bad(`the tube comes within ${(D.glassUnder - t1).toFixed(2)} of the crystal`);
  let triangles = 0, meshes = 0;
  group.traverse((o) => { if (o.isMesh) { meshes++; triangles += (o.geometry.index || o.geometry.attributes.position).count / 3; } });
  report.hands = { triangles, meshes };
  return { group, tick };
}
