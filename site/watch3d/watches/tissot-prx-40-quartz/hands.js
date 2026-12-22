// The hands: two hexagonal bars with wide polished bevels, a brushed flat along the top and a lume slot let into it, and the needle
// of the seconds hand with its bar-shaped counterweight. Each is drawn pointing at 12 and turns only about z. Outlines are [R] off
// FRONT, each hand turned upright; sections and heights are [E], after CROWN and Time+Tide's close picture.
import * as THREE from '../../vendor/three.module.js';
import { TAU, arc, bevelPlate, flatRing, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { brushedFlat, polish, whiteLume } from './dial.js';

// NOT IN DIMS: [R] FRONT, across and along each hand: half the flat's width, half the lume's, half the width of the cut ends, and how
// far from each end the cut starts.
const FLAT = 0.31, SLOT = 0.24, NOSE = 0.42;
const CUT = { hour: { tip: 0.58, tail: 0.45 }, minute: { tip: 0.37, tail: 0.45 } };
const BOSS = { hour: 1.35, minute: 1.11, seconds: 0.57 };   // NOT IN DIMS: [R] FRONT: the round bosses, one over the other
const FALL = 0.15, SUNK = 0.05;                              // [E] the bevels' fall, and the lume's depth under the flat
const STEP = 0.04;                                          // [E] each boss stands this far over its hand's flat
const EDGE = 0.03;                                          // [E] the thin bevel round the flat's ends and the slot

/** Faces with a normal of their own where one is given: a bevel a centimetre long that mirrors one single spot looks like painted card, so
 *  along its length the normal swings by BOW each way. A STATED TRICK: it stands for the slight bow every polished bevel has. */
const BOW = 0.05;
function sheet() {
  const P = [], N = [], U = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const tri = (p, q, r, bow = null) => {
    a.set(...p); b.set(...q).sub(a); c.set(...r).sub(a); b.cross(c).normalize();
    for (const v of [p, q, r]) { P.push(...v); U.push(v[1] / 9, v[0] / 9); c.copy(b); if (bow) { c.y += BOW * bow(v[1]); c.normalize(); } N.push(c.x, c.y, c.z); }
  };
  return {
    tri, quad(p, q, r, s, bow) { tri(p, q, r, bow); tri(p, r, s, bow); },
    geometry() { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return g; },
  };
}

/** A round boss, its upper edge rounded so that a line of light runs all the way round it. */
const disc = (r, z0, z1, e = 0.05, segs = 96) => lathe([[[r, z0], [r, z1 - e]], arc(r - e, z1 - e, e, 0, Math.PI / 2, 4), [[r - e, z1], [0, z1]]], { segs }).toNonIndexed();

/** An hour or minute hand: { steel, satin, lume }. */
function bar({ len, tail, w, z, t, slot: [s0, s1], cut, boss }) {
  const steel = sheet(), satin = sheet(), lume = sheet(), h = w / 2, zf = z - t, zs = z - FALL, y0 = -tail, y1 = len, c0 = y0 + cut.tail, c1 = y1 - cut.tip;
  const bow = (y) => 2 * (y - y0) / (y1 - y0) - 1;
  for (const s of [1, -1]) {
    const q = (a, b, c, d, bend) => (s > 0 ? steel.quad(a, b, c, d, bend) : steel.quad(d, c, b, a, bend)), tr = (a, b, c) => (s > 0 ? steel.tri(a, b, c) : steel.tri(c, b, a));
    const X = s * h, E = s * NOSE, I = s * FLAT, P = 10;
    for (let i = 0; i < P; i++) {                                                       // the long bevel, from its outer edge up to the flat
      const o = (k) => c0 + (c1 - c0) * k / P, f = (k) => y0 + EDGE + (y1 - y0 - 2 * EDGE) * k / P;
      q([X, o(i), zs], [X, o(i + 1), zs], [I, f(i + 1), z], [I, f(i), z], bow);
    }
    tr([X, c1, zs], [E, y1, zs], [I, y1 - EDGE, z]); tr([E, y0, zs], [X, c0, zs], [I, y0 + EDGE, z]);   // the facets of the cut corners
    for (const [a, b] of [[[E, y0], [X, c0]], [[X, c0], [X, c1]], [[X, c1], [E, y1]]]) q([...a, zf], [...b, zf], [...b, zs], [...a, zs]);   // the upright edge
  }
  for (const [y, e, s] of [[y1, -EDGE, 1], [y0, EDGE, -1]]) {
    const q = (a, b, c, d) => (s > 0 ? steel.quad(a, b, c, d) : steel.quad(d, c, b, a));
    q([NOSE, y, zf], [-NOSE, y, zf], [-NOSE, y, zs], [NOSE, y, zs]); q([NOSE, y, zs], [-NOSE, y, zs], [-FLAT, y + e, z], [FLAT, y + e, z]);
  }
  const under = [[-NOSE, y0], [NOSE, y0], [h, c0], [h, c1], [NOSE, y1], [-NOSE, y1], [-h, c1], [-h, c0]];
  for (let i = 1; i < 7; i++) steel.tri([...under[0], zf], [...under[i + 1], zf], [...under[i], zf]);

  // the flat, round the slot: its corners are rounded, so the frame is laid ring by ring
  const f0 = y0 + EDGE, f1 = y1 - EDGE, r = 0.09, hole = [];
  for (const [cx, cy, a] of [[SLOT - r, s1 - r, 0], [-SLOT + r, s1 - r, 90], [-SLOT + r, s0 + r, 180], [SLOT - r, s0 + r, 270]]) for (let k = 0; k <= 5; k++) { const g = (a + 18 * k) * Math.PI / 180; hole.push([cx + r * Math.cos(g), cy + r * Math.sin(g)]); }
  const rim = hole.map(([x, y]) => [Math.sign(x) * FLAT, y > s1 - r - 1e-6 ? s1 + EDGE : y < s0 + r + 1e-6 ? s0 - EDGE : y]);
  satin.quad([-FLAT, f0, z], [FLAT, f0, z], [FLAT, s0 - EDGE, z], [-FLAT, s0 - EDGE, z]);
  satin.quad([-FLAT, s1 + EDGE, z], [FLAT, s1 + EDGE, z], [FLAT, f1, z], [-FLAT, f1, z]);
  const deep = z - SUNK, mid = [0, (s0 + s1) / 2, deep];
  hole.forEach((p, i) => {
    const j = (i + 1) % hole.length, q = hole[j];
    satin.quad([...p, z], [...rim[i], z], [...rim[j], z], [...q, z]);
    steel.quad([...q, z], [...q, deep], [...p, deep], [...p, z]);
    lume.tri(mid, [...p, deep], [...q, deep]);
  });
  return { steel: merge([steel.geometry(), disc(boss, zf, z + STEP)]), satin: satin.geometry(), lume: lume.geometry() };
}

/** The seconds hand's outline: counterweight, a flare into the hub, the hub's round, and the needle. Anticlockwise. */
function needle() {
  const R = BOSS.seconds, w = D.secondsW / 2, right = [[0.21, -D.secondsTail], [0.2, -1.15], [0.23, -0.85], [0.3, -0.62]];   // NOT IN DIMS: [R] the counterweight is 0.42 wide
  for (let a = -52; a <= 66; a += 6) right.push([R * Math.cos(a * Math.PI / 180), R * Math.sin(a * Math.PI / 180)]);
  right.push([0.15, 0.68], [0.105, 0.95], [w, 1.4], [w * 0.8, D.secondsLen]);
  return [...right, ...right.map(([x, y]) => [-x, y]).reverse()];
}

export async function buildHands({ M, F, frozen }) {
  const group = new THREE.Group(), flat = brushedFlat(M, F), bright = polish(F), white = whiteLume(F);
  const add = (to, geo, mat, name, casts = false) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = casts; m.receiveShadow = true; to.add(m); };
  const hand = (name) => { const g = new THREE.Group(); g.name = name; group.add(g); return g; };
  const hour = hand('hour'), minute = hand('minute'), seconds = hand('seconds'), post = hand('post');
  for (const [g, spec] of [
    [hour, { len: D.hourLen, tail: D.hourTail, w: D.hourW, z: D.hourZ, t: D.hourT, slot: D.hourLume, cut: CUT.hour, boss: BOSS.hour }],
    [minute, { len: D.minuteLen, tail: D.minuteTail, w: D.minuteW2, z: D.minuteZ, t: D.minuteT, slot: D.minuteLume, cut: CUT.minute, boss: BOSS.minute }],
  ]) {
    const { steel, satin, lume } = bar(spec);
    add(g, steel, bright, `${g.name} hand`, true);
    add(g, satin, flat, `${g.name} hand flat`);
    add(g, lume, white, `${g.name} lume`);
  }
  const z = D.secondsZ, low = z - D.secondsT;
  add(seconds, merge([
    bevelPlate(needle(), low, z, 0.035, { drop: 0.045, under: true }), disc(BOSS.seconds - 0.02, D.minuteZ + STEP + 0.02, low + 0.02, 0.01),   // the hub is a drum; hand and drum share one flat top (CROWN)
    // the pin: a small tube, its bore dark because it is deep
    lathe([[[0.2, z], [0.2, D.capZ - 0.05]], [[0.2, D.capZ - 0.05], [0.15, D.capZ], [0.1, D.capZ]], [[0.1, D.capZ], [0.07, z + 0.04]]], { segs: 48 }).toNonIndexed(),
  ]), bright, 'seconds hand', true);
  // what they turn on stands still: the cannon under the hour hand and the thin tubes between the bosses
  add(post, merge([disc(0.8, D.dialZ - 0.1, D.hourZ - 0.1, 0.02), disc(0.62, D.hourZ - 0.1, D.minuteZ - 0.1, 0.02), disc(0.42, D.minuteZ - 0.1, low + 0.03, 0.02),
    // the line of shadow round the foot of each boss, which parts three pale discs lying on each other [R] FRONT
    flatRing(BOSS.seconds - 0.06, BOSS.seconds + 0.045, D.minuteZ + STEP + 0.012, { segs: 96 }).toNonIndexed(), flatRing(BOSS.minute - 0.06, BOSS.minute + 0.045, D.hourZ + STEP + 0.012, { segs: 96 }).toNonIndexed()]), F.gap, 'cannon');

  // Quartz: one step a second. The step takes 0.12 s and ends with a small shake, but only on a running clock.
  let shown = null, age = 1;
  return {
    group,
    tick(date, dt = 0) {
      const s = date.getSeconds(), m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
      if (s !== shown) { age = !frozen && dt > 0 && shown !== null && (s - shown + 60) % 60 === 1 ? 0 : 1; shown = s; } else if (dt > 0) age = Math.min(1, age + dt / 0.12);
      const at = s - (age < 1 ? Math.cos(age * 9.42) * Math.exp(-4 * age) * (1 - age) : 0);
      seconds.rotation.z = -TAU * at / 60; minute.rotation.z = -TAU * m / 60; hour.rotation.z = -TAU * h / 12;
    },
    dispose() { flat.dispose(); bright.dispose(); white.dispose(); },
  };
}
