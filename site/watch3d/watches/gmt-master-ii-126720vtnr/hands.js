// Hands for the Rolex GMT-Master II "Sprite", ref. 126720VTNR:
// 4-hand stack, bottom to top (verified on front.png central pinion):
//   1. 24-hour GMT hand (lowest): wide polished rhodium hub, green-lacquered shaft (finish.gmtGreen),
//      bold white-gold-framed triangular arrow tip with Chromalight lume pad (tracks UTC, 15 deg/hr).
//   2. Mercedes local hour hand: polished rhodium beveled blade, 3-spoke circle + stem & tip Chromalight lume (12h).
//   3. Sword/baton minute hand: polished rhodium beveled blade with long Chromalight lume strip (60m).
//   4. Lollipop seconds hand (topmost): tapered rhodium needle, tail counterweight, lollipop Chromalight dome dot,
//      and turned polished central cap with recessed dark pinhole (8 beats/sec, Calibre 3285).
// Plus a static dark cannon post rising from the dial into the GMT hand hub.
//
// All 4 hands are built pointing toward 12 o'clock (+Y) and rotated via rotation.z = -degrees * DEG.
// tick(now) reads ONLY the Date passed to it (nothing moves by dt, so frozen renders are deterministic).
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, arc, merge, xform } from '../../kit/geo.js';
import { D } from './dims.js';

const THICK = 0.11;      // [E] hand blade thickness, top face to underside (mm)
const PROUD = 0.02;      // [E] Chromalight lume pad proud of metal top face (mm)
const BEAT = 8;          // [P] Calibre 3285, 28,800 vph (4 Hz): 8 steps per second
const MIN_AIR = 0.05;    // minimum clearance before raising a report warning (mm)

// Hand geometry measured on front.png (scale 47.95 px/mm, hand pivot (1985, 2945) px, scaled by
// dialR/rawDialR = 13.95/13.37 = 1.0434 to align with dims.js dial radii) and verified against
// dial-macro.jpg, three-quarter.jpg and lume.jpg.
// NOTE: front.png raw hour hand reads 7.75 mm (8.09 mm scaled) vs D.hourLen = 8.55 mm; we use D.hourLen
// from dims.js and proportion the Mercedes circle and tip cleanly to it.
const GMT = {
  hub: 1.38,             // [R] widest lowest turned hub radius (mm)
  shaftStart: 0.85,      // [E] tucked cleanly inside GMT hub
  shaftHalf0: 0.24,      // [R] green shaft half-width near hub (0.48 mm wide)
  shaftHalf1: 0.19,      // [R] green shaft half-width at triangle base (0.38 mm wide)
  triBase: 10.35,        // [R] triangle base radius (front.png 9.95 * 1.043 = 10.38 mm)
  triHalf: 1.50,         // [R] triangle base half-width (3.00 mm base; front.png 2.90 * 1.043 = 3.03 mm)
  rim: 0.26,             // [R] perpendicular metal border width around triangular lume pad
};

const HOUR = {
  stem: 0.55,            // [R] half-width of the stem (1.10 mm across on front.png)
  ringY: 5.05,           // [R] centre of the Mercedes circle (front.png 4.80 * 1.043 = 5.01 mm)
  ringR: 1.66,           // [R] outer radius of the Mercedes circle (front.png 1.65 mm raw)
  rim: 0.26,             // [R] width of the outer rhodium rim round the circular lume
  bar: 0.13,             // [R] half-width of each of the three Mercedes spokes (0.26 mm across)
  tipHalf: 0.78,         // [R] half-width where the pointed tip leaves the Mercedes circle
  stemLume: [1.42, 3.28, 0.27],   // [R] stem lume strip: [y0, y1, halfWidth]
  tipLume: [6.96, 7.92, 0.31],    // [R] tip lume triangle: [baseY, apexY, baseHalfWidth]
  hub: 1.18,             // [R] hour hand hub radius (front.png 1.15 mm scaled)
};

const MINUTE = {
  half: 0.61,            // [R] blade half-width (1.22 mm across; front.png 1.18 * 1.043 = 1.23 mm)
  neck: 0.43,            // [R] narrowed neck half-width leaving the hub
  neckEnd: 1.05,         // [R] end of narrow neck before flaring to full blade width
  full: 1.90,            // [R] blade reaches full width here
  shoulder: 10.65,       // [R] edges taper from here to sharp point at D.minuteLen (13.20)
  lume: [2.05, 10.45, 0.29],      // [R] long lume strip: [y0, y1, halfWidth]
  hub: 1.00,             // [R] minute hand hub radius (front.png 0.98 mm scaled)
};

const SECONDS = {
  // NOT IN DIMS: front.png reads lollipop dot centre at 6.95 mm raw (7.25 mm scaled to dialR = 13.95);
  // using 7.45 mm keeps the 0.85 mm ring (top 8.30) cleanly inside the 12 triangle tip (8.45) and 3/6 batons (8.75).
  dotY: 7.45,            // [R] centre of the lollipop lume dot
  dotR: 0.60,            // [R] radius of the Chromalight dome dot
  ringR: 0.85,           // [R] outer radius of the polished lollipop ring
  weightY: 4.55,         // [R] centre of the round tail counterweight (front.png 4.45 * 1.043 = 4.64 mm)
  weightR: 0.55,         // [R] counterweight disc radius
  hub: 0.80,             // [R] seconds hand hub radius (front.png 0.76..0.80 mm)
  capR: 0.26,            // [R] central polished cap outer radius
  pinR: 0.11,            // [R] dark recessed central pinhole radius (visible on front.png & dial-macro.jpg)
};

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
};

/** Build a closed symmetric 2D outline from its right-hand edge (tail to tip). */
function mirrored(right) {
  const out = right.map(p => [p[0], p[1]]);
  for (let i = right.length - 1; i >= 0; i--) {
    if (right[i][0] > 1e-6) out.push([-right[i][0], right[i][1]]);
  }
  return out;
}

/** Turned circular boss with chamfered top edge, from z0 to z1, centred on (0, y). */
function boss(r, z0, z1, { chamfer = 0.04, segs = 64, y = 0 } = {}) {
  const g = lathe([
    [[0, z0], [r, z0]],
    [[r, z0], [r, z1 - chamfer]],
    [[r, z1 - chamfer], [r - chamfer, z1]],
    [[r - chamfer, z1], [0, z1]],
  ], { segs });
  return y ? xform(g, { t: [0, y, 0] }) : g;
}

/** Beveled Chromalight lume pad sitting PROUD above the hand metal at z. */
const pad = (outline, z) => bevelPlate(outline, z - 0.03, z + PROUD, 0.02, { drop: 0.012 });

// Concentric hub Z extents: each hub starts 0.02 mm inside the top of the hub below so no side slit appears,
// while staying >= 0.15 mm below the underside of the next hand blade above.
const HUB = {
  gmt:     [D.gmtZ - THICK - 0.03, D.gmtZ + 0.04],
  hour:    [D.gmtZ + 0.02,         D.hourZ + 0.04],
  minute:  [D.hourZ + 0.02,        D.minuteZ + 0.04],
  seconds: [D.minuteZ + 0.02,      D.secondsZ + 0.03],
};

function gmtHand(M, finish) {
  const g = new THREE.Group();
  g.name = 'gmt hand';
  const z1 = D.gmtZ, z0 = z1 - THICK;
  const { hub, shaftStart, shaftHalf0, shaftHalf1, triBase, triHalf, rim } = GMT;

  // Wide lowest turned rhodium hub.
  const hubGeo = boss(hub, HUB.gmt[0], HUB.gmt[1], { chamfer: 0.05 });

  // Bold white-gold-framed triangular arrow tip (beveled rhodium plate).
  const triOutline = [[-triHalf, triBase], [triHalf, triBase], [0, D.gmtLen]];
  const triGeo = bevelPlate(triOutline, z0, z1, 0.07, { drop: 0.045, under: true });
  const rhodiumParts = [hubGeo, triGeo].map(geo => (geo.index ? geo.toNonIndexed() : geo));
  g.add(mesh(merge(rhodiumParts), M.rhodium, 'gmt hand metal'));

  // Green-lacquered straight tapering shaft: inset 0.01 mm in Z relative to the rhodium triangle
  // so the 0.20 mm overlap into the triangle base and hub has zero coplanar faces.
  const shaftOutline = mirrored([
    [shaftHalf0, shaftStart],
    [shaftHalf1, triBase + 0.20],
  ]);
  const shaftGeo = bevelPlate(shaftOutline, z0 + 0.01, z1 - 0.01, 0.035, { drop: 0.025, under: true });
  g.add(mesh(shaftGeo, finish.gmtGreen, 'gmt hand shaft'));

  // Triangular Chromalight lume pad inset by uniform perpendicular rim on all three sides.
  const h = D.gmtLen - triBase;
  const sinHalfApex = triHalf / Math.hypot(triHalf, h);
  const baseAngle = Math.atan2(h, triHalf);
  const lumeBaseY = triBase + rim;
  const lumeTipY = D.gmtLen - rim / sinHalfApex;
  const lumeHalf = triHalf - rim / Math.tan(baseAngle / 2);
  const lumeTri = [[-lumeHalf, lumeBaseY], [lumeHalf, lumeBaseY], [0, lumeTipY]];
  g.add(mesh(pad(lumeTri, z1), M.lume, 'gmt hand lume', false));

  return g;
}

function hourHand(M) {
  const g = new THREE.Group();
  g.name = 'hour hand';
  const z1 = D.hourZ, z0 = z1 - THICK;
  const { stem, ringY, ringR, rim, bar, tipHalf, stemLume, tipLume, hub } = HOUR;

  // Continuous outline: straight stem merges into the Mercedes circle, then pointed tip leaves at +-tipHalf.
  const a0 = Math.atan2(-Math.sqrt(ringR * ringR - stem * stem), stem);
  const a1 = Math.acos(tipHalf / ringR);
  const right = [[stem, -0.5], ...arc(0, ringY, ringR, a0, a1, 56), [0, D.hourLen]];
  g.add(mesh(bevelPlate(mirrored(right), z0, z1, 0.06, { drop: 0.04, under: true }), M.rhodium, 'hour hand blade'));
  g.add(mesh(boss(hub, HUB.hour[0], HUB.hour[1], { chamfer: 0.05 }), M.rhodium, 'hour hand hub'));

  // Chromalight lume: 3 Mercedes sectors (one spoke points back to pivot at 270 deg), stem strip, and tip triangle.
  const lume = [];
  const rl = ringR - rim;
  const swing = Math.asin(bar / rl);
  const d = bar / Math.sin(60 * DEG);
  for (const mid of [90, 210, 330]) {
    const m = mid * DEG;
    lume.push(pad([
      [d * Math.cos(m), ringY + d * Math.sin(m)],
      ...arc(0, ringY, rl, m - 60 * DEG + swing, m + 60 * DEG - swing, 28),
    ], z1));
  }
  const [s0, s1, sw] = stemLume;
  const [t0, t1, tw] = tipLume;
  lume.push(pad([[-sw, s0], [sw, s0], [sw, s1], [-sw, s1]], z1));
  lume.push(pad([[-tw, t0], [tw, t0], [0, t1]], z1));
  g.add(mesh(merge(lume), M.lume, 'hour hand lume', false));

  return g;
}

function minuteHand(M) {
  const g = new THREE.Group();
  g.name = 'minute hand';
  const z1 = D.minuteZ, z0 = z1 - THICK;
  const { half, neck, neckEnd, full, shoulder, lume, hub } = MINUTE;

  const right = [
    [neck, -0.6],
    [neck, neckEnd],
    [half, full],
    [half, shoulder],
    [0, D.minuteLen],
  ];
  g.add(mesh(bevelPlate(mirrored(right), z0, z1, 0.07, { drop: 0.04, under: true }), M.rhodium, 'minute hand blade'));
  g.add(mesh(boss(hub, HUB.minute[0], HUB.minute[1], { chamfer: 0.05 }), M.rhodium, 'minute hand hub'));

  const [l0, l1, lw] = lume;
  g.add(mesh(pad([[-lw, l0], [lw, l0], [lw, l1], [-lw, l1]], z1), M.lume, 'minute hand lume', false));

  return g;
}

function secondsHand(M) {
  const g = new THREE.Group();
  g.name = 'seconds hand';
  const z1 = D.secondsZ, z0 = z1 - THICK;
  const { dotY, dotR, ringR, weightY, weightR, hub, capR, pinR } = SECONDS;

  // Slender tapered needle from counterweight through hub & lollipop ring to tip; circular bosses are turned.
  const needle = mirrored([
    [0.12, -weightY],
    [0.13, -0.3],
    [0.13, 0.4],
    [0.10, dotY],
    [0.05, D.secondsLen],
  ]);
  const metal = [
    bevelPlate(needle, z0, z1, 0.025, { drop: 0.03, under: true }),
    boss(ringR, z0 - 0.02, z1 + 0.02, { chamfer: 0.035, y: dotY }),
    boss(weightR, z0 - 0.02, z1 + 0.02, { chamfer: 0.04, y: -weightY }),
    boss(hub, HUB.seconds[0], HUB.seconds[1], { chamfer: 0.045 }),
  ];
  g.add(mesh(merge(metal.map(geo => (geo.index ? geo.toNonIndexed() : geo))), M.rhodium, 'seconds hand'));

  // Turned Chromalight dome dot inside the lollipop ring.
  const dot = lathe([
    [[dotR, z1], [dotR, z1 + 0.028]],
    [[dotR, z1 + 0.028], [dotR - 0.03, z1 + 0.038], [dotR - 0.12, z1 + 0.02 + PROUD], [0, z1 + 0.02 + PROUD]],
  ], { segs: 64 });
  g.add(mesh(xform(dot, { t: [0, dotY, 0] }), M.lume, 'seconds hand lume', false));

  // Turned polished central cap rising to D.capZ with recessed pinhole ring (matches front.png & dial-macro.jpg).
  const c0 = HUB.seconds[1] - 0.01, c1 = D.capZ;
  const pinDepth = 0.095;
  const cap = lathe([
    [[capR, c0], [capR, c1 - 0.055]],
    [[capR, c1 - 0.055], [capR - 0.025, c1 - 0.020], [capR - 0.065, c1]],
    [[capR - 0.065, c1], [pinR + 0.025, c1]],
    [[pinR + 0.025, c1], [pinR, c1 - 0.025], [pinR, c1 - pinDepth]],
  ], { segs: 48 });
  g.add(mesh(cap, M.polished, 'centre cap'));

  // Dark recessed pinhole floor + tiny inner pivot glint inside the hollow cap.
  const pinhole = lathe([
    [[pinR + 0.005, c1 - pinDepth + 0.005], [0, c1 - pinDepth + 0.005]],
  ], { segs: 32 });
  g.add(mesh(pinhole, M.dark, 'centre cap pinhole', false));

  return g;
}

/** Air clearances between moving layers and crystal underside, in mm. */
function airGaps() {
  const under = (z) => z - THICK;
  return [
    ['gmt hand over the markers', under(D.gmtZ) - D.markerTop],
    ['hour hand over the gmt hand\'s lume', under(D.hourZ) - (D.gmtZ + PROUD)],
    ['hour hand over the gmt hub', under(D.hourZ) - HUB.gmt[1]],
    ['minute hand over the markers', under(D.minuteZ) - D.markerTop],
    ['minute hand over the hour hand\'s lume', under(D.minuteZ) - (D.hourZ + PROUD)],
    ['minute hand over the hour hub', under(D.minuteZ) - HUB.hour[1]],
    ['seconds hand over the minute hand\'s lume', (under(D.secondsZ) - 0.02) - (D.minuteZ + PROUD)],
    ['seconds hand over the minute hub', under(D.secondsZ) - HUB.minute[1]],
    ['centre cap under the crystal', D.glassUnder - D.capZ],
    ['seconds lume under the crystal', D.glassUnder - (D.secondsZ + 0.02 + PROUD)],
  ];
}

export function buildHands({ M, finish, renderer, frozen = false, report }) {
  const group = new THREE.Group();
  group.name = 'hands';

  const gmt = gmtHand(M, finish);
  const hour = hourHand(M);
  const minute = minuteHand(M);
  const seconds = secondsHand(M);

  // Static dark cannon post from dial up into the lowest (GMT) hand hub.
  const post = mesh(
    lathe([[[0.58, D.dialZ - 0.05], [0.58, HUB.gmt[0] + 0.03]]], { segs: 32 }),
    M.dark,
    'hand post',
  );

  // Direct children of 'hands' MUST only be steady-rate hands or static post (flat-stills.mjs contract).
  group.add(gmt, hour, minute, seconds, post);

  const round = (v) => Math.round(v * 1e4) / 1e4;
  let triangles = 0;
  group.traverse((o) => {
    if (o.isMesh) {
      triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    }
  });

  const gaps = airGaps();
  const shown = {
    gmt: 0,
    hour: 0,
    minute: 0,
    seconds: 0,
    triangles,
    thickness: THICK,
    gaps: Object.fromEntries(gaps.map(([what, gap]) => [what, round(gap)])),
    measured: { gmt: GMT, hour: HOUR, minute: MINUTE, seconds: SECONDS },
  };

  if (report) {
    report.hands = shown;
    for (const [what, gap] of gaps) {
      if (gap < MIN_AIR) report.warnings.push(`hands: ${what}: ${round(gap)} mm, under ${MIN_AIR}`);
    }
    if (GMT.triBase >= D.gmtLen) report.warnings.push('hands: GMT triangle base reaches past tip');
    if (HOUR.ringY + HOUR.ringR >= D.hourLen) report.warnings.push('hands: hour Mercedes circle reaches past tip');
    if (SECONDS.dotY + SECONDS.ringR >= D.secondsLen) report.warnings.push('hands: seconds lollipop ring reaches past tip');
    if (triangles > 35000) report.warnings.push(`hands: triangle count ${triangles} exceeds 35000 budget`);
  }

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;

  /** Deterministic time update from Date only: UTC 24h GMT, local 12h hour, 60m minute, 8 bps seconds. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    const utcH = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;

    shown.gmt = round(utcH * 15);
    shown.hour = round(h * 30);
    shown.minute = round(m * 6);
    shown.seconds = round(step(s) * 6);

    turn(gmt, shown.gmt);
    turn(hour, shown.hour);
    turn(minute, shown.minute);
    turn(seconds, shown.seconds);
  }

  void renderer;
  void frozen;

  return { group, tick, hands: { gmt, hour, minute, seconds } };
}
