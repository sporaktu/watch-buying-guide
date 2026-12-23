// Hands: the "Mercedes" hour hand, the minute hand, the seconds hand with its lume dot, and the red 24-hour hand
// with its triangular tip, on a stepped centre boss under a polished cap.
// Every hand is drawn pointing at 12 (+Y) and turned about Z; heights and lengths come from dims.js.
// The time comes from the Date passed to tick(); nothing here moves by dt.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, arc, insetPoly, roundPoly, merge, xform } from '../../kit/geo.js';
import { D } from './dims.js';

const THICK = 0.12;      // every hand, top face to underside
const PROUD = 0.02;      // lume above the metal it sits in
const LUME = 0xd4d6d2;   // the same near white as the dial's markers
const BEAT = 8;          // calibre 3285, 28,800 beats an hour: eight steps of the seconds hand a second

// Shapes read from the front picture (P2); the lengths are D.hourLen, D.minuteLen, D.secondsLen and D.gmtLen.
const HOUR = {
  stem: 0.5,             // half-width of the stem
  ringY: 4.8,            // centre of the circle
  ringR: 1.3,            // its outer radius: LOCAL, the research's "2.2 across" fits the lume inside the rim (see report)
  rim: 0.15,             // width of the rim round the lume
  bar: 0.13,             // half-width of each bar of the Y
  tipY: 5.75, tipHalf: 0.75, // where the pointed tip leaves the circle
};
const MINUTE = { half: 0.6, taper: 10.3 };
const SECONDS = { dotY: 6.9, dotR: 0.625, ringR: 0.8, tail: 4.5, weightR: 0.6 };
const GMT = { stem: 0.15, long: 3.4, half: 1.6, frame: 0.3 };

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
function boss(r, z0, z1, { chamfer = 0.04, segs = 48, y = 0 } = {}) {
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

function hourHand(M) {
  const g = new THREE.Group();
  g.name = 'hour hand';
  const z1 = D.hourZ, z0 = z1 - THICK;
  const { stem, ringY, ringR, rim, bar, tipY, tipHalf } = HOUR;
  // Where the tip's edge, from (tipHalf, tipY) to the point, leaves the circle.
  const ax = -tipHalf, ay = D.hourLen - tipY, bx = tipHalf, by = tipY - ringY;
  const qa = ax * ax + ay * ay, qb = 2 * (ax * bx + ay * by), qc = bx * bx + by * by - ringR * ringR;
  const t = (-qb + Math.sqrt(qb * qb - 4 * qa * qc)) / (2 * qa);
  const a1 = Math.atan2(by + ay * t, bx + ax * t);
  const a0 = Math.atan2(-Math.sqrt(ringR * ringR - stem * stem), stem);
  const right = [[stem, -0.45], ...arc(0, ringY, ringR, a0, a1, 40), [0, D.hourLen]];
  g.add(mesh(bevelPlate(mirrored(right), z0, z1, 0.06, { drop: 0.04, under: true }), M.rhodium, 'hour hand blade'));
  g.add(mesh(boss(1.05, z0 - 0.02, z1 + 0.05, { chamfer: 0.05 }), M.rhodium, 'hour hand hub'));

  // Lume: three windows between the bars of the Y (one bar points back at the centre), the stem and the tip.
  const lume = [];
  const rl = ringR - rim, swing = Math.asin(bar / rl);
  for (const mid of [90, 210, 330]) {
    const m = mid * DEG, d = bar / Math.sin(60 * DEG);
    lume.push(pad([[d * Math.cos(m), ringY + d * Math.sin(m)], ...arc(0, ringY, rl, m - 60 * DEG + swing, m + 60 * DEG - swing, 16)], z1));
  }
  lume.push(pad([[-0.27, 1.3], [0.27, 1.3], [0.27, 3.38], [-0.27, 3.38]], z1));
  lume.push(pad([[-0.31, 6.3], [0.31, 6.3], [0, 6.98]], z1));
  g.add(mesh(merge(lume), M.white, 'hour hand lume', false));
  return g;
}

function minuteHand(M) {
  const g = new THREE.Group();
  g.name = 'minute hand';
  const z1 = D.minuteZ, z0 = z1 - THICK;
  const { half, taper } = MINUTE;
  const blade = bevelPlate(mirrored([[half, -0.5], [half, taper], [0, D.minuteLen]]), z0, z1, 0.07, { drop: 0.04, under: true });
  g.add(mesh(blade, M.rhodium, 'minute hand blade'));
  g.add(mesh(boss(0.86, z0 - 0.05, z1 + 0.05, { chamfer: 0.05 }), M.rhodium, 'minute hand hub'));
  g.add(mesh(pad([[-0.31, 2.2], [0.31, 2.2], [0.31, 10.12], [-0.31, 10.12]], z1), M.white, 'minute hand lume', false));
  return g;
}

function secondsHand(M) {
  const g = new THREE.Group();
  g.name = 'seconds hand';
  const z1 = D.secondsZ, z0 = z1 - THICK;
  const { dotY, dotR, ringR, tail, weightR } = SECONDS;
  // One thin blade from the counterweight to the tip; the two round parts are turned and laid over it.
  const needle = mirrored([[0.12, -(tail - weightR)], [0.12, -0.3], [0.105, 0.4], [0.07, dotY], [0.035, D.secondsLen]]);
  const metal = [
    bevelPlate(needle, z0, z1, 0.025, { drop: 0.03, under: true }),
    boss(ringR, z0 - 0.02, z1 + 0.02, { chamfer: 0.035, y: dotY }),
    boss(weightR, z0 - 0.02, z1 + 0.02, { chamfer: 0.04, y: -(tail - weightR) }),
    boss(0.55, z0 - 0.05, z1 + 0.05, { chamfer: 0.05 }),
  ];
  g.add(mesh(merge(metal.map(m => m.index ? m.toNonIndexed() : m)), M.rhodium, 'seconds hand'));
  const dot = lathe([
    [[dotR, z1], [dotR, z1 + 0.028]],
    [[dotR, z1 + 0.028], [dotR - 0.03, z1 + 0.038], [dotR - 0.12, z1 + 0.02 + PROUD], [0, z1 + 0.02 + PROUD]],
  ], { segs: 40 });
  g.add(mesh(xform(dot, { t: [0, dotY, 0] }), M.white, 'seconds hand lume', false));
  // Polished cap over the pivot, its top at D.capZ.
  const c0 = z1 + 0.02, c1 = D.capZ;
  const cap = lathe([
    [[0.33, c0], [0.33, c1 - 0.09]],
    [[0.33, c1 - 0.09], [0.3, c1 - 0.04], [0.2, c1 - 0.008], [0, c1]],
  ], { segs: 40 });
  g.add(mesh(cap, M.polished, 'centre cap'));
  return g;
}

function gmtHand(M, red) {
  const g = new THREE.Group();
  g.name = '24-hour hand';
  const z1 = D.gmtZ, z0 = z1 - THICK;
  const { stem, long, half, frame } = GMT;
  const base = D.gmtLen - long;
  // The red stem is a hair thinner than the frame it runs under, so their faces never share a plane.
  g.add(mesh(bevelPlate([[-stem, -0.4], [stem, -0.4], [stem, base + 0.25], [-stem, base + 0.25]], z0 + 0.008, z1 - 0.012, 0.03, { drop: 0.03, under: true }), red, '24-hour hand stem'));
  // its hub is a little smaller than the minute hand's above it, so no red ring shows from the front
  g.add(mesh(boss(0.8, z0 - 0.05, z1 + 0.05, { chamfer: 0.05 }), red, '24-hour hand hub'));
  const tri = [[-half, base], [half, base], [0, D.gmtLen]];
  g.add(mesh(bevelPlate(roundPoly(tri, 0.07, 4), z0, z1, 0.06, { drop: 0.04, under: true }), M.rhodium, '24-hour hand frame'));
  g.add(mesh(pad(roundPoly(insetPoly(tri, frame), 0.05, 3), z1), M.white, '24-hour hand lume', false));
  return g;
}

// The 24-hour hand's stem, by the bezel: in gold on the gold and two-tone watches and in white gold on the green dial, else lacquered.
const STEM = { blro: 0xb0121a, blnr: 0x0a55b5, grnr: 0x04642f, vtnr: 0x04642f };

/** The hands are in the second metal, G: gold on a two-tone watch. On steel they are white gold, the kit's rhodium. */
export function buildHands({ G: M, frozen = false, report, model }) {
  const group = new THREE.Group();
  group.name = 'hands';

  // Gloss lacquer: strong and a little dark.
  const red = model.material !== 'steel' ? M.rhodium : new THREE.MeshPhysicalMaterial({ color: STEM[model.bezel], metalness: 0, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.07 });
  if (red !== M.rhodium) red.name = model.bezel === 'blro' ? 'red lacquer' : '24-hour hand lacquer';

  // Near white lume, as dial.js makes it for the markers (the kit's is cream).
  const white = M.lume.clone();
  white.color.set(LUME);
  const mats = { rhodium: M.rhodium, polished: M.polished, white };
  const hour = hourHand(mats), gmt = gmtHand(mats, red), minute = minuteHand(mats), seconds = secondsHand(mats);
  // The cannon the hands ride on, from the dial up into the hour hand's hub.
  const post = mesh(lathe([[[0.5, D.dialZ - 0.05], [0.5, D.hourZ - THICK]]], { segs: 24 }), M.dark, 'hand post');
  group.add(hour, gmt, minute, seconds, post);

  const stack = [D.markerTop, D.hourZ - THICK, D.hourZ + PROUD, D.gmtZ - THICK, D.gmtZ + PROUD, D.minuteZ - THICK, D.minuteZ + PROUD, D.secondsZ - THICK, D.capZ, D.glassUnder];
  for (let i = 1; i < stack.length; i++) if (stack[i] <= stack[i - 1]) report.warnings.push(`hands: the stack is out of order at z ${stack[i]}`);

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;
  const round = (v) => Math.round(v * 1e4) / 1e4;
  const shown = { hour: 0, minute: 0, seconds: 0, gmt: 0 };
  report.hands = shown;

  /** Local time on the hour, minute and seconds hands; UTC on the 24-hour hand, once round a day with 24 at the top. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    const u = now.getUTCHours() + now.getUTCMinutes() / 60 + (now.getUTCSeconds() + now.getUTCMilliseconds() / 1000) / 3600;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(step(s) * 6); shown.gmt = round(u * 15);
    turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds); turn(gmt, shown.gmt);
  }
  void frozen;

  return { group, tick, hands: { hour, minute, seconds, gmt } };
}
