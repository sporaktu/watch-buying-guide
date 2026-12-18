// Hands: the "Mercedes" hour hand, the sword minute hand and the seconds hand with its lume dot and round
// counterweight, each on its own hub, with a small polished cap over the pivot. Polished white gold, white lume.
// Every hand is drawn pointing at 12 (+Y) and turned about Z; heights and lengths come from dims.js.
// The time comes from the Date passed to tick(); nothing here moves by dt, so a frozen clock needs no special case.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, arc, merge, xform } from '../../kit/geo.js';
import { D } from './dims.js';

const THICK = 0.11;      // every hand, top face to underside (estimate)
const PROUD = 0.02;      // lume above the metal it sits in
const BEAT = 8;          // calibre 3230, 28,800 beats an hour: eight steps of the seconds hand a second
const MIN_AIR = 0.05;    // a warning is raised when two things that pass each other are closer than this

// Shapes measured on the two square-on front photographs (front-2.jpg at 56 px/mm, front-7-full-bracelet.jpg at
// 51 px/mm), from the pivot. Where the two differ the mean is used; they agree within 0.1 mm on every figure.
const HOUR = {
  stem: 0.47,            // half-width of the stem: 0.93 and 0.94 across
  ringY: 4.86,           // centre of the circle: 0.586 of the hand's length on both photographs
  ringR: 1.58,           // its outer radius: 3.2 and 3.1 across
  rim: 0.31,             // width of the rim round the lume
  bar: 0.13,             // half-width of each of the three spokes: 0.26 to 0.27 across on front-2.jpg at 3x
  tipHalf: 0.7,          // half-width of the pointed tip where it leaves the circle
  stemLume: [1.05, 3.15, 0.19],  // the strip on the stem: from, to, half-width
  tipLume: [6.52, 7.2, 0.25],    // the small triangle in the tip: base, point, half-width of the base
  hub: 1.14,             // radius of the hub: the outermost ring seen round the pivot
};
const MINUTE = {
  half: 0.57,            // half-width of the blade: 1.14 across
  neck: 0.4,             // half-width where it leaves the hub
  full: 1.9,             // the blade reaches its full width here
  shoulder: 10.8,        // the edges turn in to the point from here
  lume: [2.1, 10.2, 0.24],
  hub: 1.0,              // estimate: hidden between the hour hub and the seconds hub
};
const SECONDS = {
  dotY: 7.6,             // centre of the lume dot: 7.61 and 7.54 on the two photographs. the research file's first figure, 6.9, was a rough reading
  dotR: 0.56,            // the lume: 0.58 and 0.55
  ringR: 0.81,           // the polished ring round it: 0.81 on both
  weightY: 4.85,         // centre of the round counterweight on the tail: 4.86 and 4.82
  weightR: 0.49,         // its radius: 0.52 and 0.46
  hub: 0.82,             // the disc at the pivot: 0.77 and 0.88
  capR: 0.26,            // the small cap in its middle
};

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
};

/** A closed outline from its right-hand edge, listed from the tail to the tip: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => [p[0], p[1]]);
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], right[i][1]]);
  return out;
}

/** A disc with a chamfered top edge, from z0 to z1, centred on (0, y). Round parts are turned, so they never facet. */
function boss(r, z0, z1, { chamfer = 0.04, segs = 64, y = 0 } = {}) {
  const g = lathe([
    [[0, z0], [r, z0]],
    [[r, z0], [r, z1 - chamfer]],
    [[r, z1 - chamfer], [r - chamfer, z1]],
    [[r - chamfer, z1], [0, z1]],
  ], { segs });
  return y ? xform(g, { t: [0, y, 0] }) : g;
}

/** A lume pad: a low plate with a softened edge, its top PROUD above the metal at z. */
const pad = (outline, z) => bevelPlate(outline, z - 0.03, z + PROUD, 0.02, { drop: 0.012 });

// Heights of the three hubs. Each starts inside the top of the one below, so no slit shows between them from the side.
const HUB = {
  hour: [D.hourZ - THICK - 0.02, D.hourZ + 0.04],
  minute: [D.hourZ + 0.02, D.minuteZ + 0.04],
  seconds: [D.minuteZ + 0.02, D.secondsZ + 0.03],
};

function hourHand(M) {
  const g = new THREE.Group();
  g.name = 'hour hand';
  const z1 = D.hourZ, z0 = z1 - THICK;
  const { stem, ringY, ringR, rim, bar, tipHalf, stemLume, tipLume, hub } = HOUR;
  // One outline: the stem runs into the circle, and the tip's straight edges leave it at +-tipHalf.
  const a0 = Math.atan2(-Math.sqrt(ringR * ringR - stem * stem), stem);
  const a1 = Math.acos(tipHalf / ringR);
  const right = [[stem, -0.5], ...arc(0, ringY, ringR, a0, a1, 56), [0, D.hourLen]];
  g.add(mesh(bevelPlate(mirrored(right), z0, z1, 0.06, { drop: 0.04, under: true }), M.rhodium, 'hour hand blade'));
  g.add(mesh(boss(hub, HUB.hour[0], HUB.hour[1], { chamfer: 0.05 }), M.rhodium, 'hour hand hub'));

  // Lume laid on the metal: three windows between the spokes (one spoke points back at the pivot), the strip on the
  // stem and the triangle in the tip. The metal left showing between them is the rim and the spokes.
  const lume = [];
  const rl = ringR - rim, swing = Math.asin(bar / rl);
  for (const mid of [90, 210, 330]) {
    const m = mid * DEG, d = bar / Math.sin(60 * DEG);
    lume.push(pad([[d * Math.cos(m), ringY + d * Math.sin(m)], ...arc(0, ringY, rl, m - 60 * DEG + swing, m + 60 * DEG - swing, 28)], z1));
  }
  const [s0, s1, sw] = stemLume, [t0, t1, tw] = tipLume;
  lume.push(pad([[-sw, s0], [sw, s0], [sw, s1], [-sw, s1]], z1));
  lume.push(pad([[-tw, t0], [tw, t0], [0, t1]], z1));
  g.add(mesh(merge(lume), M.lume, 'hour hand lume', false));
  return g;
}

function minuteHand(M) {
  const g = new THREE.Group();
  g.name = 'minute hand';
  const z1 = D.minuteZ, z0 = z1 - THICK;
  const { half, neck, full, shoulder, lume, hub } = MINUTE;
  const right = [[neck, -0.6], [neck, 0.9], [half, full], [half, shoulder], [0, D.minuteLen]];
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
  const { dotY, dotR, ringR, weightY, weightR, hub, capR } = SECONDS;
  // One thin blade from the counterweight to the tip, 0.26 across at the pivot and 0.1 at the point (measured); the
  // round parts are turned and laid over it.
  const needle = mirrored([[0.12, -weightY], [0.13, -0.3], [0.13, 0.4], [0.1, dotY], [0.05, D.secondsLen]]);
  const metal = [
    bevelPlate(needle, z0, z1, 0.025, { drop: 0.03, under: true }),
    boss(ringR, z0 - 0.02, z1 + 0.02, { chamfer: 0.035, y: dotY }),
    boss(weightR, z0 - 0.02, z1 + 0.02, { chamfer: 0.04, y: -weightY }),
    boss(hub, HUB.seconds[0], HUB.seconds[1], { chamfer: 0.05 }),
  ];
  g.add(mesh(merge(metal.map(m => (m.index ? m.toNonIndexed() : m))), M.rhodium, 'seconds hand'));
  const dot = lathe([
    [[dotR, z1], [dotR, z1 + 0.028]],
    [[dotR, z1 + 0.028], [dotR - 0.03, z1 + 0.038], [dotR - 0.12, z1 + 0.02 + PROUD], [0, z1 + 0.02 + PROUD]],
  ], { segs: 64 });
  g.add(mesh(xform(dot, { t: [0, dotY, 0] }), M.lume, 'seconds hand lume', false));
  // Polished cap over the pivot, its top at D.capZ.
  const c0 = HUB.seconds[1] - 0.01, c1 = D.capZ;
  const cap = lathe([
    [[capR, c0], [capR, c1 - 0.07]],
    [[capR, c1 - 0.07], [capR - 0.03, c1 - 0.03], [capR - 0.1, c1 - 0.006], [0, c1]],
  ], { segs: 48 });
  g.add(mesh(cap, M.polished, 'centre cap'));
  return g;
}

/**
 * The air between things that pass each other, from the real undersides and tops (lume and hubs included).
 * Each entry is [what, gap in mm].
 */
function airGaps() {
  const under = (z) => z - THICK;
  return [
    // The hour hand ends at hourLen, inside the markers' inner ends, so this is the gap it would have, not one it uses.
    ['hour hand over the markers', under(D.hourZ) - D.markerTop],
    ['minute hand over the markers', under(D.minuteZ) - D.markerTop],
    ['minute hand over the hour hand\'s lume', under(D.minuteZ) - (D.hourZ + PROUD)],
    ['minute hand over the hour hub', under(D.minuteZ) - HUB.hour[1]],
    ['seconds hand over the minute hand\'s lume', under(D.secondsZ) - 0.02 - (D.minuteZ + PROUD)],
    ['seconds hand over the minute hub', under(D.secondsZ) - HUB.minute[1]],
    ['centre cap under the crystal', D.glassUnder - D.capZ],
    ['seconds lume under the crystal', D.glassUnder - (D.secondsZ + 0.02 + PROUD)],
  ];
}

export function buildHands({ M, renderer, frozen = false, report }) {
  const group = new THREE.Group();
  group.name = 'hands';

  // Lume: the kit's own off-white (M.lume), the same material the dial's markers are asked to use.
  const hour = hourHand(M), minute = minuteHand(M), seconds = secondsHand(M);
  // The cannon the hands ride on, from the dial up into the hour hand's hub.
  const post = mesh(lathe([[[0.5, D.dialZ - 0.05], [0.5, HUB.hour[0] + 0.02]]], { segs: 32 }), M.dark, 'hand post');
  group.add(hour, minute, seconds, post);

  const round = (v) => Math.round(v * 1e4) / 1e4;
  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  const shown = {
    hour: 0, minute: 0, seconds: 0,
    triangles,
    thickness: THICK,
    gaps: Object.fromEntries(airGaps().map(([what, gap]) => [what, round(gap)])),
    measured: { hour: HOUR, minute: MINUTE, seconds: SECONDS },
  };
  if (report) {
    report.hands = shown;
    for (const [what, gap] of airGaps()) if (gap < MIN_AIR) report.warnings.push(`hands: ${what}: ${round(gap)} mm, under ${MIN_AIR}`);
    if (HOUR.ringY + HOUR.ringR >= D.hourLen) report.warnings.push('hands: the hour hand\'s circle reaches past its tip');
    if (SECONDS.dotY + SECONDS.ringR >= D.secondsLen) report.warnings.push('hands: the seconds hand\'s ring reaches past its tip');
  }

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;

  /** The reader's local time: hour and minute hands move smoothly, the seconds hand in eighths of a second. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(step(s) * 6);
    turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds);
  }
  void renderer; void frozen;

  return { group, tick, hands: { hour, minute, seconds } };
}
