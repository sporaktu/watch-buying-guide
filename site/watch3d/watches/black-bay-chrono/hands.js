// Hands: the "Snowflake" hour hand, the minute hand and the central chronograph seconds hand with its red tip, on
// stacked bosses under a pivot cap; the running-seconds hand of the sub-dial at 9 and the 45-minute counter's at 3.
// Every hand is drawn pointing at 12 (+Y) and turned about Z; heights and lengths come from dims.js.
// The time comes from the Date passed to tick(), the stopwatch's angles from setChrono(); nothing here moves by dt.
import * as THREE from '../../vendor/three.module.js';
import { lathe, bevelPlate, insetPoly, roundPoly, merge, xform } from '../../kit/geo.js';
import { D, DEG, subFloor } from './dims.js';

const PROUD = 0.02;      // lume above the metal it sits in
const RED = 0x9c1018;    // the lacquered tip of the chronograph seconds hand
const BEAT = 8;          // calibre MT5813, 28,800 beats an hour: eight steps of the running seconds a second

// Shapes read from the photographs (ref-01b, ref-01c, ref-02c); the lengths are D.hourLen, D.minuteLen and so on.
const HOUR = {
  stem: 0.52,            // half-width of the stem
  mid: 6.9,              // centre of the square, from the pivot
  half: 1.88,            // half its diagonal: 3.76 across the corners, the lume inside 3.1
  neck: 0.52,            // half-width of the drawn-out far corner
  frame: 0.22,           // metal round the lume
  lume0: 1.9,            // the lume starts this far from the pivot
  hub: 1.4,
};
const MINUTE = { half: 0.52, point: 1.15, frame: 0.17, lume0: 1.9, hub: 1.2 };
const SECONDS = { root: 0.14, tip: 0.06, weightR: 0.48, head: 1.15, headHalf: 0.27, hub: 1.0, pin: 0.17 };
const SUB = { root: 0.17, capR: 0.6, pin: 0.1, post: 0.2 };

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
};

const flat = (g) => (g.index ? g.toNonIndexed() : g);
const join = (list) => merge(list.map(flat));

/** A closed outline from its right-hand edge, listed from the tail to the tip: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => [p[0], p[1]]);
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], right[i][1]]);
  return out;
}

/**
 * A turned disc with a chamfered top edge, from z0 to z1, centred on (0, y); `dome` lifts its centre above z1.
 * It has no underside: each one stands on, or a little inside, the part below it.
 */
function boss(r, z0, z1, { chamfer = 0.04, dome = 0, segs = 64, y = 0 } = {}) {
  const top = [[r - chamfer, z1]];
  for (let i = 1; i <= 6; i++) { const u = i / 6, rr = (r - chamfer) * (1 - u); top.push([rr, z1 + dome * (1 - (rr / (r - chamfer)) ** 2)]); }
  const g = lathe([
    [[r, z0], [r, z1 - chamfer]],
    [[r, z1 - chamfer], [r - chamfer, z1]],
    top,
  ], { segs });
  return y ? xform(g, { t: [0, y, 0] }) : g;
}

/** A hand's blade: a plate with diamond-cut edges and an underside. */
const blade = (outline, z1, bevel) => bevelPlate(outline, z1 - D.handThick, z1, bevel, { drop: bevel * 0.6, under: true });

/** A lume pad: a low plate with a softened edge, its top PROUD above the metal at z. */
const pad = (outline, z) => bevelPlate(outline, z - 0.03, z + PROUD, 0.02, { drop: 0.012 });

/** The Snowflake's right-hand edge from the pivot end `y0` to the tip: stem, square on its corner, neck, point. */
function snowflake(y0) {
  const { stem, mid, half, neck } = HOUR;
  return [
    [stem, y0],
    [stem, mid - half + stem],
    [half, mid],
    [neck, mid + half - neck],
    [neck, D.hourLen - neck],
    [0, D.hourLen],
  ];
}

function hourHand(M) {
  const g = new THREE.Group();
  g.name = 'hour hand';
  const z1 = D.hourZ;
  const metal = roundPoly(mirrored(snowflake(-0.6)), 0.05, 3);
  g.add(mesh(join([
    blade(metal, z1, 0.06),
    boss(HOUR.hub, z1 - D.handThick - 0.04, z1 + 0.05, { chamfer: 0.05 }),
  ]), M.rhodium, 'hour hand'));
  // One lume field: the strip in the stem runs on into the square and out into the neck, as on the watch.
  const field = insetPoly(mirrored(snowflake(HOUR.lume0 - HOUR.frame)), HOUR.frame);
  g.add(mesh(pad(roundPoly(field, 0.04, 2), z1), M.white, 'hour hand lume', false));
  return g;
}

function minuteHand(M) {
  const g = new THREE.Group();
  g.name = 'minute hand';
  const z1 = D.minuteZ;
  const { half, point, frame, lume0, hub } = MINUTE;
  const edge = (y0) => [[half, y0], [half, D.minuteLen - point], [0, D.minuteLen]];
  g.add(mesh(join([
    blade(roundPoly(mirrored(edge(-0.6)), 0.04, 3), z1, 0.06),
    boss(hub, D.hourZ + 0.04, z1 + 0.05, { chamfer: 0.05 }),
  ]), M.rhodium, 'minute hand'));
  const field = insetPoly(mirrored(edge(lume0 - frame)), frame);
  g.add(mesh(pad(roundPoly(field, 0.03, 2), z1), M.white, 'minute hand lume', false));
  return g;
}

function chronoHand(M, red) {
  const g = new THREE.Group();
  g.name = 'chronograph seconds hand';
  const z1 = D.secondsZ, z0 = z1 - D.handThick;
  const { root, tip, weightR, head, headHalf, hub, pin } = SECONDS;
  const wy = -(D.secondsTail - weightR), hy = D.secondsLen - head;
  // One thin blade from the counterweight to under the red head; the round parts are turned and laid over it.
  const needle = mirrored([[root * 0.9, wy], [root, -0.4], [root, 0.4], [tip, hy + 0.3]]);
  const top = z1 + 0.12;   // the hand's own boss; the pivot's pin stands on it and ends at D.capZ
  g.add(mesh(join([
    bevelPlate(needle, z0, z1, 0.035, { drop: 0.03, under: true }),
    boss(weightR, z0 - 0.015, z1 + 0.015, { chamfer: 0.04, y: wy, segs: 48 }),
    boss(hub, D.minuteZ + 0.04, top, { chamfer: 0.05, dome: 0.015 }),
    boss(pin, top, D.capZ - 0.025, { chamfer: 0.03, dome: 0.025, segs: 32 }),
  ]), M.rhodium, 'chronograph seconds hand'));
  // The red tip: a small arrow-head with swept-back barbs, lacquered, so thicker than the needle and ridged.
  const arrow = roundPoly(mirrored([[0.09, hy - 0.1], [headHalf, hy - 0.02], [0, D.secondsLen]]), 0.03, 2);
  g.add(mesh(bevelPlate(arrow, z0 - 0.012, z1 + 0.05, 0.11, { drop: 0.085, under: true }), red, 'chronograph seconds tip'));
  return g;
}

function subHand(M, name) {
  const g = new THREE.Group();
  g.name = name;
  const z1 = D.subHandZ;
  const { root, capR, pin } = SUB;
  const needle = mirrored([[root, -0.35], [root, 0.3], [0.035, D.subLen - 0.12], [0, D.subLen]]);
  g.add(mesh(join([
    blade(needle, z1, 0.035),
    boss(capR, z1 - D.handThick - 0.03, D.subCapZ - 0.03, { chamfer: 0.045, segs: 48 }),
    boss(pin, D.subCapZ - 0.03, D.subCapZ - 0.012, { chamfer: 0.01, dome: 0.012, segs: 24 }),
  ]), M.polished, name));
  return g;
}

/** look: the dial's row of finish.js, for the lume (matt, held under pure white so it does not clip) and the sub-dials' hands. gold: on steel and gold, all else. */
export async function buildHands({ M, gold, look, frozen = false, report }) {
  const group = new THREE.Group();
  group.name = 'hands';

  const red = new THREE.MeshPhysicalMaterial({ color: RED, metalness: 0, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.08 });
  red.name = 'red lacquer';
  const white = M.lume.clone();
  white.name = 'hand lume';
  white.color.set(look.handLume);
  const metal = gold || M, mats = { rhodium: metal.rhodium, polished: metal.polished, white };
  if (look.subHand === 'black') mats.polished = Object.assign(new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, metalness: 0, roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.2 }), { name: 'black lacquer' });
  else if (look.subHand === 'steel') mats.polished = M.polished;

  const hour = hourHand(mats), minute = minuteHand(mats), chrono = chronoHand(mats, red);
  const running = subHand(mats, 'running seconds hand'), counter = subHand(mats, '45-minute counter hand');
  running.position.x = -D.subX;
  counter.position.x = D.subX;

  // What the hands ride on: the cannon at the centre, from the dial up into the hour hand's boss, and a post in
  // each sub-dial from its floor up into the hand's cap.
  const floor = subFloor(), postTop = D.subHandZ - D.handThick;
  const post = (r, za, zb, x) => xform(lathe([[[r, za], [r, zb]]], { segs: 24 }), { t: [x, 0, 0] });
  const posts = mesh(join([
    post(0.6, D.dialZ - 0.05, D.hourZ - D.handThick, 0),
    post(SUB.post, floor - 0.02, postTop, -D.subX),
    post(SUB.post, floor - 0.02, postTop, D.subX),
  ]), M.dark, 'hand posts');
  group.add(hour, minute, chrono, running, counter, posts);

  const stack = [floor, D.subHandZ - D.handThick, D.subCapZ, D.hourZ - D.handThick - 0.04, D.hourZ + 0.05, D.minuteZ - D.handThick, D.minuteZ + 0.05, D.secondsZ - D.handThick, D.capZ];
  for (let i = 1; i < stack.length; i++) if (stack[i] <= stack[i - 1]) report.warnings.push(`hands: the stack is out of order at z ${stack[i]}`);
  if (D.capZ > D.glassTop - D.glassThick - 0.2) report.warnings.push('hands: the pivot is too near the crystal');

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;
  const round = (v) => Math.round(v * 1e4) / 1e4;
  const shown = { hour: 0, minute: 0, seconds: 0, chronoSeconds: 0, chronoMinutes: 0 };
  report.hands = shown;

  /** The stopwatch's two hands, degrees clockwise from 12 of their scales. Both stand at 0 until told otherwise. */
  function setChrono(secondsDeg, minutesDeg) {
    shown.chronoSeconds = round(secondsDeg); shown.chronoMinutes = round(minutesDeg);
    turn(chrono, secondsDeg); turn(counter, minutesDeg);
  }

  /** The time on the hour and minute hands, both creeping, and on the running seconds at 9 in eighths of a second. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(step(s) * 6);
    turn(hour, shown.hour); turn(minute, shown.minute); turn(running, shown.seconds);
  }
  void frozen;   // nothing here moves by dt: every angle is set outright from the date or by setChrono

  return { group, tick, setChrono };
}
