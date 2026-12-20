// Rolex Oyster Perpetual 41 (ref. 124300-0005) hands:
// Straight parallel-sided baton hour and minute hands with short solid rectangular counter-tails,
// bevelled edges, and inset Chromalight lume strips (M.lume); slender tapered unlumed seconds hand
// with a straight flat-ended tail (NO lollipop, NO round counterweight, NO lume anywhere).
// Each hand is drawn pointing at 12 (+Y) and rotated clockwise about Z by -degrees * DEG.
// tick(now) computes angles purely from the Date passed in (zero dt state) with seconds stepping
// at 8 beats/sec (calibre 3230, 28,800 vph).

import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const THICK = 0.10;      // metal blade thickness, top face to underside (mm, estimate)
const PROUD = 0.02;      // lume pad height above hand blade top (mm, estimate)
const BEAT = 8;          // calibre 3230: 28,800 vph = 8 beats/second
const MIN_AIR = 0.05;    // minimum allowed air gap before pushing a warning (mm)

// Measured against ref/gassan_124300_0005_upright.png, crop_pw_dial.png, and timeandtide_124300_lume_macro.jpg:
// Wide parallel-sided white-gold batons with broad Chromalight lume strips, squared tips, and short tails hidden
// beneath the round hubs (no cross behind the pivot). Seconds hand: slender polished needle with short tail.
const HOUR = {
  len: D.hourLen,        // 9.20 mm (reaches inner end of single batons)
  tail: 0.72,            // short tail hidden inside hub (1.05 mm radius)
  half: 0.72,            // 1.44 mm wide polished white-gold baton
  bevel: 0.055,          // crisp bevel along parallel edges and squared tip
  lume: [1.75, 8.45, 0.44], // broad 0.88 mm white Chromalight strip (0.28 mm polished rim each side)
  hub: 1.05,             // round hub radius (mm)
};

const MINUTE = {
  len: D.minuteLen,      // 14.30 mm (reaches cleanly onto the minute track 14.21-14.97 mm)
  tail: 0.65,            // short tail hidden inside hub (0.92 mm radius)
  half: 0.62,            // 1.24 mm wide baton (sleeker than hour)
  bevel: 0.05,           // crisp bevel along edges and squared tip
  lume: [1.80, 13.65, 0.36], // broad 0.72 mm white Chromalight strip (0.26 mm polished rim each side)
  hub: 0.92,             // round hub radius (mm)
};

const SECONDS = {
  len: D.secondsLen,     // 14.75 mm (from dims.js)
  tail: 2.85,            // short clean counterweight tail behind pivot (mm)
  tailHalf: 0.22,        // half-width of tail at its flat rear end (0.44 mm)
  pivotHalf: 0.18,       // half-width where tail meets hub (0.36 mm)
  baseHalf: 0.15,        // half-width where forward needle leaves hub (0.30 mm)
  tipHalf: 0.06,         // half-width at flat needle tip (0.12 mm)
  hub: 0.80,             // round hub radius (mm)
  capR: 0.26,            // polished centre cap radius (mm)
};

// Stacked hub heights: each begins inside the top of the hub below so no seam shows from the side,
// while leaving >= 0.10 mm vertical air clearance under the next hand blade.
const HUB = {
  hour: [D.hourZ - THICK - 0.02, D.hourZ + 0.02],
  minute: [D.hourZ + 0.01, D.minuteZ + 0.02],
  seconds: [D.minuteZ + 0.01, D.secondsZ + 0.025],
};

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
};

/** Closed outline built from its right-hand edge (tail to tip); left edge is mirrored. */
function mirrored(right) {
  const out = right.map(p => [p[0], p[1]]);
  for (let i = right.length - 1; i >= 0; i--) {
    if (right[i][0] > 1e-6) out.push([-right[i][0], right[i][1]]);
  }
  return out;
}

/** Turned disc with chamfered top edge from z0 to z1. */
function boss(r, z0, z1, { chamfer = 0.035, segs = 64 } = {}) {
  return lathe([
    [[0, z0], [r, z0]],
    [[r, z0], [r, z1 - chamfer]],
    [[r, z1 - chamfer], [r - chamfer, z1]],
    [[r - chamfer, z1], [0, z1]],
  ], { segs });
}

/** Inset Chromalight lume pad with softened top edge, proud of metal top z. */
const pad = (l0, l1, lw, z) =>
  bevelPlate([[-lw, l0], [lw, l0], [lw, l1], [-lw, l1]], z - 0.03, z + PROUD, 0.02, { drop: 0.012 });

/** Slight outward tilt on top normals of flat blades so they catch bright studio light in hero as well as front. */
function softenTopNormals(g, tilt = 0.18) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    if (n.getZ(i) > 0.85) {
      const sx = p.getX(i) >= 0 ? 1 : -1;
      const nx = sx * tilt, ny = -0.14, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      n.setXYZ(i, nx / l, ny / l, nz / l);
    }
  }
  return g;
}

function batonHand(mat, lumeMat, name, spec, z1, hubRange) {
  const g = new THREE.Group();
  g.name = name;
  const z0 = z1 - THICK;
  const { len, tail, half, bevel, lume, hub } = spec;
  const outline = mirrored([[half, -tail], [half, len]]);
  const blade = softenTopNormals(bevelPlate(outline, z0, z1, bevel, { drop: 0.04, under: true }), 0.22);
  g.add(mesh(blade, mat, `${name} blade`));
  g.add(mesh(softenTopNormals(boss(hub, hubRange[0], hubRange[1], { chamfer: 0.04 }), 0.14), mat, `${name} hub`));
  const [l0, l1, lw] = lume;
  g.add(mesh(pad(l0, l1, lw, z1), lumeMat, `${name} lume`, false));
  return g;
}

function secondsHand(mat, capMat) {
  const g = new THREE.Group();
  g.name = 'seconds hand';
  const z1 = D.secondsZ, z0 = z1 - THICK;
  const { len, tail, tailHalf, pivotHalf, baseHalf, tipHalf, hub, capR } = SECONDS;

  // Slender tapered needle with a short straight flat-ended tail — NO M.lume anywhere.
  const needle = mirrored([
    [tailHalf, -tail],
    [pivotHalf, -0.35],
    [baseHalf, 0.35],
    [tipHalf, len],
  ]);
  const metal = [
    softenTopNormals(bevelPlate(needle, z0, z1, 0.025, { drop: 0.03, under: true }), 0.28),
    softenTopNormals(boss(hub, HUB.seconds[0], HUB.seconds[1], { chamfer: 0.04 }), 0.16),
  ];
  g.add(mesh(merge(metal.map(m => (m.index ? m.toNonIndexed() : m))), mat, 'seconds hand metal'));

  // Smooth polished centre cap over the pivot reaching D.capZ (clears D.glassUnder by >= 0.2 mm).
  const c0 = HUB.seconds[1] - 0.01, c1 = D.capZ;
  const cap = lathe([
    [[capR, c0], [capR, c1 - 0.065]],
    [[capR, c1 - 0.065], [capR - 0.03, c1 - 0.028], [capR - 0.09, c1 - 0.005], [0, c1]],
  ], { segs: 48 });
  g.add(mesh(cap, capMat, 'centre cap'));
  return g;
}

/** Air clearances between stacked hands, lume, hubs, markers, and sapphire underside. */
function airGaps() {
  const under = (z) => z - THICK;
  return [
    ['hour hand over markers', under(D.hourZ) - D.markerTop],
    ['minute hand over markers', under(D.minuteZ) - D.markerTop],
    ['minute hand over hour lume', under(D.minuteZ) - (D.hourZ + PROUD)],
    ['minute hand over hour hub', under(D.minuteZ) - HUB.hour[1]],
    ['seconds hand over minute lume', under(D.secondsZ) - (D.minuteZ + PROUD)],
    ['seconds hand over minute hub', under(D.secondsZ) - HUB.minute[1]],
    ['centre cap under crystal', D.glassUnder - D.capZ],
    ['seconds hand under crystal', D.glassUnder - D.secondsZ],
  ];
}

export function buildHands({ M, renderer, frozen = false, report }) {
  const group = new THREE.Group();
  group.name = 'hands';

  // Clone M.rhodium with slightly softer roughness so white-gold hands gleam bright across front & hero
  // instead of mirroring env.js's black flag straight behind the camera.
  const handMetal = M.rhodium.clone();
  handMetal.name = 'handRhodium';
  handMetal.color.set(0xf2f4f7);
  handMetal.roughness = 0.16;

  const hour = batonHand(handMetal, M.lume, 'hour hand', HOUR, D.hourZ, HUB.hour);
  const minute = batonHand(handMetal, M.lume, 'minute hand', MINUTE, D.minuteZ, HUB.minute);
  const seconds = secondsHand(handMetal, handMetal);
  const post = mesh(lathe([[[0.48, D.dialZ - 0.05], [0.48, HUB.hour[0] + 0.02]]], { segs: 32 }), M.dark, 'hand post');
  group.add(hour, minute, seconds, post);

  const round = (v) => Math.round(v * 1e4) / 1e4;
  let triangles = 0;
  group.traverse((o) => {
    if (o.isMesh) {
      triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    }
  });

  const gaps = airGaps();
  const shown = {
    hour: 0,
    minute: 0,
    seconds: 0,
    triangles,
    thickness: THICK,
    gaps: Object.fromEntries(gaps.map(([what, gap]) => [what, round(gap)])),
    measured: { hour: HOUR, minute: MINUTE, seconds: SECONDS },
  };
  if (report) {
    report.hands = shown;
    for (const [what, gap] of gaps) {
      if (gap < MIN_AIR) report.warnings.push(`hands: ${what}: ${round(gap)} mm, under ${MIN_AIR}`);
    }
    if (D.glassUnder - D.capZ < 0.2) {
      report.warnings.push(`hands: centre cap under crystal: ${round(D.glassUnder - D.capZ)} mm, under 0.2`);
    }
    if (HOUR.lume[1] >= HOUR.len) report.warnings.push('hands: hour lume reaches past tip');
    if (MINUTE.lume[1] >= MINUTE.len) report.warnings.push('hands: minute lume reaches past tip');
  }

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;

  /** Local time from Date only (no dt state); seconds steps in 1/8 s beats (calibre 3230). */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    shown.hour = round(h * 30);
    shown.minute = round(m * 6);
    shown.seconds = round(step(s) * 6);
    turn(hour, shown.hour);
    turn(minute, shown.minute);
    turn(seconds, shown.seconds);
  }

  void renderer;
  void frozen;

  return { group, tick, hands: { hour, minute, seconds } };
}
