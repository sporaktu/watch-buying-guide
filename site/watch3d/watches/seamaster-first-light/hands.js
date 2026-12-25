// Hands of the Seamaster Diver 300M Chronograph "007 First Light". Time: the skeleton hour and minute hands of the Diver 300M,
// rhodium-plated and filled with white lume [M], and the small seconds at 9 o'clock. Stopwatch: the central seconds hand in
// PVD bronze gold [M] with a lume disc, and, at 3 o'clock, the 60-minute and 12-hour counters' two hands on one pivot.
// The hour and minute hands are the 007 Edition's (watches/seamaster-007/hands.js: the same Diver 300M hands), the minute
// hand drawn longer, as this watch's is. Every hand is drawn pointing at 12 (+Y) and turned about Z.
// Units: the head's (dims.js); heights before RAISE.
//
// What turns at a steady rate is in the group `hands` (hour, minute, small seconds). The stopwatch's three hands are not:
// they are in `chrono hands`, and index.js sets them from the stopwatch (chrono.js) with setChrono().
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, lathe } from '../../kit/geo.js';
import { D, DIAL, PLAN, glassUnderZ } from './dims.js';
import { heap, plate, face, oval, bend, lumeSkin, LUME_TILE } from './script.js';

const BEAT = 7;           // calibre 9900, 25,200 beats an hour: seven steps of a seconds hand a second [P]
const SLOPE = 0.036;      // the halves fall 2 degrees from the ridge [E]
const SINK = 0.05;        // the lume lies this far below the metal [E]
const LEAN = 6 * DEG;     // the brushing's lean along the hand [R], as on the 007 Edition's
const FINE = 2.4;
const MIN_AIR = 0.1;
const real = (mm) => mm / PLAN;

// [R] on the 007 Edition's front picture; this watch's hour hand is 9.3 real long, the same once scaled
const HOUR = {
  hub: 1.07, stem: 0.28, root: [0.76, 1.61], shoulder: [1.43, 7.91], tip: 8.88,
  gap: { y0: 2.2, half0: 0.16, y1: 6.14, half1: 0.49 },
  strip: { y0: 2.2, in0: 0.405, out0: 0.6, y1: 6.09, in1: 0.72, out1: 1.0 },
  disc: { y: 7.28, r: 0.875 },
};
// The minute hand: the 007 Edition's outline drawn out along its length to this watch's 14.65 real [R].
const STRETCH = D.minuteLen / 13.04;
const MINUTE = {
  hub: 0.84, stem: 0.28, root: [0.68, 1.61], shoulder: [1.73, 10.5 * STRETCH], tip: 13.04 * STRETCH,
  gap: { y0: 2.35, half0: 0.145, y1: 10.1 * STRETCH, half1: 0.57 },
  strip: { y0: 2.7, in0: 0.39, out0: 0.575, y1: 10.09 * STRETCH, in1: 0.89, out1: 1.39 },
  triangle: { base: 10.74 * STRETCH, half: 1.03, apex: 12.32 * STRETCH },
};
// The chronograph seconds hand [R], portrait 1 (78.6 px/mm): a needle that narrows to a lume disc in a bronze ring, a finer
// tip beyond it, and behind the hub a thin neck that carries a long flat rectangle, the counterweight.
const CHRONO = {
  hub: real(0.66), needle: [real(0.19), real(0.15)], disc: { y: real(10.17), ring: real(0.885), r: real(0.65) }, tip: D.chronoLen, tipHalf: real(0.11),
  tail: { neck: real(0.18), y0: real(2.32), y1: real(5.5), half: real(0.345) },
};
// The subdials' hands [R], front picture, each laid straight at 240 px/mm: a broad bar with a ridge down its middle and a
// pointed end, a round hub, and a slot: filled with lume, or in the counter's hour hand open right through.
const SMALL = { hub: real(0.65), half: real(0.34), shoulder: real(3.73), tip: real(4.06), slot: [real(0.93), real(3.77)], slotHalf: real(0.135), filled: true };
const COUNT_MIN = { hub: real(0.61), half: real(0.36), shoulder: real(3.71), tip: real(4.02), slot: [real(0.96), real(3.79)], slotHalf: real(0.145), filled: true };
const COUNT_HOUR = { hub: real(0.7), half: real(0.39), shoulder: real(2.65), tip: real(3.0), slot: [real(1.0), real(2.62)], slotHalf: real(0.115), filled: false };
const SUB_SLOPE = 0.09;   // [E] their halves fall 5 degrees from the ridge
const PIN = { r: 0.29, crown: 0.235, end: 0.17 };

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
};
const cosL = Math.cos(LEAN), sinL = Math.sin(LEAN);
// On an upright wall and on the eased edge above it the grain runs straight along; carried over from the top it crossed them
// aslant, as dots.
const brushed = (x, y, z, nz) => [(y * cosL + x * sinL) / BRUSH_TILE, (Math.abs(nz) < 0.95 ? z : x * cosL - y * sinL + z) * FINE / BRUSH_TILE];
const grit = (x, y) => [x / LUME_TILE, y / LUME_TILE];
const tagged = (loop, tag) => loop.map(p => [p[0], p[1], tag]);

/** An upright round wall, for the parts of the hubs that show between two hands. */
function collar(H, r, z0, z1, n = 40) {
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => [Math.cos(k / n * 2 * Math.PI), Math.sin(k / n * 2 * Math.PI)]), A = [...a, 0], B = [...b, 0];
    H.quad([a[0] * r, a[1] * r, z0], [b[0] * r, b[1] * r, z0], [b[0] * r, b[1] * r, z1], [a[0] * r, a[1] * r, z1], A, B, B, A);
  }
}

/** A skeleton hand: its right half as one plate, up the outer edge and down the middle line, then mirrored. */
function broadHand(h, [z0, z1], under, metal, lumeMat, name) {
  const H = heap(), L = heap(), open = Math.acos(h.stem / h.hub) / DEG;
  // the lume of the head: its edge from the top of the middle line round to the bottom
  const head = h.disc ? oval(0, h.disc.y, h.disc.r, h.disc.r, 90, -90, 32)
    : bend([[0, h.triangle.apex], [h.triangle.half, h.triangle.base, 0.05], [0, h.triangle.base]]);
  const headLast = head[head.length - 1], g = h.gap, s = h.strip;
  const outline = [
    ...oval(0, 0, h.hub, h.hub, -90, open, 28),
    ...bend([[h.stem, h.hub], [h.stem, h.root[1], 0.05], [...h.root, 0.06], [...h.shoulder, 0.05], [0.045, h.tip - 0.02]]).slice(1),
    [0, h.tip, 'axis'],
    ...tagged(head.slice(0, -1), 'well'), [...headLast.slice(0, 2), 'axis'],
    ...bend([[0, g.y1], [g.half1, g.y1, 0.03], [g.half0, g.y0, 0.03], [0, g.y0]]).slice(0, -1), [0, g.y0, 'axis'],
  ];
  const strip = bend([[s.in0, s.y0, 0.09], [s.out0, s.y0, 0.09], [s.out1, s.y1, 0.03], [s.in1, s.y1, 0.03]], { closed: true });
  plate(H, outline, [tagged(strip, 'well')], z0, z1, { bevel: 0.035, slope: SLOPE, well: z1 - SINK - 0.07, under: true });
  face(H, [[...head].reverse()], () => z0, [0, 0, -1]);       // closes the head underneath, for its shadow
  const l = Math.hypot(SLOPE, 1), up = [SLOPE / l, 0, 1 / l], bed = x => z1 - SINK - SLOPE * x;
  face(L, [strip], bed, up);
  face(L, [[...head].reverse()], bed, up);
  H.mirror(); L.mirror();
  collar(H, under.r, under.z, z0 + 0.01);
  const group = new THREE.Group(); group.name = `${name} hand`;
  group.add(mesh(H.build(brushed), metal, `${name} hand`), mesh(L.build(grit), lumeMat, `${name} hand lume`, false));
  return group;
}


/** A subdial's hand: its right half as one plate, up the outer edge and down the ridge, then mirrored. */
function subHand(h, [z0, z1], metal, lumeMat, name) {
  const H = heap(), L = heap(), open = Math.acos(h.half / h.hub) / DEG, [s0, s1] = h.slot, w = h.slotHalf;
  const slot = bend([[0, s1], [w, s1 - w * 0.9, 0.02], [w, s0, 0.03], [0, s0]]), tag = h.filled ? 'well' : undefined;
  const outline = [
    ...oval(0, 0, h.hub, h.hub, -90, open, 28), [h.half, h.shoulder], [0, h.tip, 'axis'],
    ...tagged(slot.slice(0, -1), tag), [0, s0, 'axis'],
  ];
  plate(H, outline, [], z0, z1, { bevel: 0.025, slope: SUB_SLOPE, well: z1 - 0.09, under: true });
  if (h.filled) {
    const back = [...slot].reverse();
    face(H, [back], () => z0, [0, 0, -1]);                    // closes the slot underneath, for its shadow
    face(L, [back], () => z1 - 0.05, [0, 0, 1]);
  }
  H.mirror(); L.mirror();
  plate(H, oval(0, 0, 0.1, 0.1, 0, 360, 20), [], z1 - 0.03, z1 + 0.02, { bevel: 0.02 });       // the end of its pin
  collar(H, h.hub * 0.6, D.subZ, z0 + 0.01, 24);
  const group = new THREE.Group(); group.name = name;
  group.add(mesh(H.build(brushed), metal, name));
  if (h.filled) group.add(mesh(L.build(grit), lumeMat, `${name} lume`, false));
  return group;
}

/** The chronograph seconds hand, in bronze. */
function chronoHand(M, F) {
  const H = heap(), Lm = heap(), h = CHRONO, [z0, z1] = D.chronoZ, d = h.disc, t = h.tail, o = { bevel: 0.025, under: true };
  const bar = (w0, w1, a, b, r = 0) => bend([[-w0, a], [w0, a], [w1, b], [-w1, b]], { closed: true, r });
  plate(H, bar(...h.needle, 0, d.y - d.r - 0.05), [], z0, z1, o);
  plate(H, bar(h.tipHalf, h.tipHalf * 0.8, d.y + d.r + 0.05, h.tip, 0.02), [], z0, z1, o);
  // neck and flag, one outline: square shoulders where the neck meets the rectangle
  plate(H, bend([[t.neck, 0], [-t.neck, 0], [-t.neck, -t.y0, 0.03], [-t.half, -t.y0 - 0.05, 0.05], [-t.half, -t.y1, 0.05], [t.half, -t.y1, 0.05], [t.half, -t.y0 - 0.05, 0.05], [t.neck, -t.y0, 0.03]], { closed: true }), [], z0, z1, o);
  plate(H, oval(0, 0, h.hub, h.hub, 0, 360, 56), [], z0, z1, o);
  plate(H, oval(0, d.y, d.ring, d.ring, 0, 360, 56), [tagged(oval(0, d.y, d.r, d.r, 0, 360, 56), 'well')], z0, z1, { ...o, well: z0 });
  collar(H, 0.45, D.minuteZ[1] - 0.06, z0 + 0.01);
  face(Lm, [oval(0, d.y, d.r, d.r, 0, 360, 56)], () => z1 - 0.035, [0, 0, 1]);
  const c = D.capZ, pin = lathe([
    [[PIN.r, z1 - 0.03], [PIN.r, c - 0.04]], [[PIN.r, c - 0.04], [PIN.r - 0.02, c - 0.012], [PIN.crown, c], [PIN.end + 0.02, c - 0.02], [PIN.end, c - 0.07]],
    [[PIN.end, c - 0.068], [PIN.end * 0.6, c - 0.06], [0, c - 0.057]],
  ], { segs: 40, shade: () => 1 });
  const group = new THREE.Group(); group.name = 'chronograph seconds hand';
  group.add(mesh(H.build(brushed), F.bronzeHand, 'chronograph seconds hand'), mesh(Lm.build(grit), lumeSkin(M, F.lume), 'chronograph seconds hand lume', false),
    mesh(pin, F.bronzeHand, 'centre pin', false));
  return group;
}

/** The air between things that pass each other: [what, mm, the least it may be]. */
const airGaps = () => [
  ['hour hand over the markers', D.hourZ[0] - D.markerTop, MIN_AIR],
  ['hour hand over the subdials\' hands', D.hourZ[0] - D.subHandZ2[1] - 0.02, MIN_AIR],
  ['counter minutes over counter hours', D.subHandZ2[0] - D.subHandZ[1] - 0.02, 0.03],
  ['subdials\' hands over their floor', D.subHandZ[0] - D.subZ, MIN_AIR],
  ['minute hand over the hour hand', D.minuteZ[0] - D.hourZ[1], MIN_AIR],
  ['chronograph hand over the minute hand', D.chronoZ[0] - D.minuteZ[1], MIN_AIR],
  ['centre pin under the crystal', D.glassUnder - D.capZ, 0.2],
  ['chronograph hand\'s tip under the crystal', glassUnderZ(CHRONO.tip) - D.chronoZ[1], 0.2],
  ['chronograph hand\'s tip inside the wall', D.dialR - CHRONO.tip, 0.1],
  ['minute hand\'s tip inside the track', DIAL.track.r1 - MINUTE.tip, 0.1],
  ['small seconds hand inside its subdial', DIAL.sub.R - SMALL.tip, 0.2],
  ['counter hand inside the bronze ring', DIAL.counter.outer - COUNT_MIN.tip, 0.2],
];

export async function buildHands({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const lume = lumeSkin(M, F.lume);
  const hour = broadHand(HOUR, D.hourZ, { r: 0.8, z: D.dialZ - 0.05 }, F.hand, lume, 'hour');
  const minute = broadHand(MINUTE, D.minuteZ, { r: 0.62, z: D.hourZ[1] - 0.08 }, F.hand, lumeSkin(M, F.lumeGreen || F.lume), 'minute');
  const small = new THREE.Group(); small.name = 'small seconds hand'; small.position.set(-DIAL.sub.x, 0, 0);
  small.add(subHand(SMALL, D.subHandZ, F.hand, lume, 'small seconds'));
  group.add(hour, minute, small);

  // the stopwatch's hands, outside `hands`
  const chrono = new THREE.Group(); chrono.name = 'chrono hands';
  const sweep = chronoHand(M, F);
  const counter = new THREE.Group(); counter.name = 'counter hands'; counter.position.set(DIAL.sub.x, 0, 0);
  const cMin = subHand(COUNT_MIN, D.subHandZ2, F.hand, lume, 'counter minutes');
  const cHour = subHand(COUNT_HOUR, D.subHandZ, F.hand, lume, 'counter hours');
  counter.add(cHour, cMin);
  chrono.add(sweep, counter);

  const round = v => Math.round(v * 1e4) / 1e4;
  const shown = { hour: 0, minute: 0, seconds: 0, chrono: [0, 0, 0], triangles: 0, gaps: Object.fromEntries(airGaps().map(([k, v]) => [k, round(v)])) };
  for (const g of [group, chrono]) g.traverse((o) => { if (o.isMesh) shown.triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (report) {
    report.hands = shown;
    for (const [what, gap, least] of airGaps()) if (gap < least - 1e-6) report.warnings.push(`hands: ${what}: ${round(gap)} mm, under ${least}`);
    if (shown.triangles > 40000) report.warnings.push(`hands: ${shown.triangles} triangles, over 40000`);
  }

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  /** The reader's local time: hour and minute hands move smoothly, the small seconds in sevenths of a second. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(Math.floor(s * BEAT + 1e-6) / BEAT * 6);
    turn(hour, shown.hour); turn(minute, shown.minute); turn(small, shown.seconds);
  }
  /** The stopwatch's hands: degrees clockwise from the top of each scale. */
  function setChrono(seconds, minutes, hours) {
    shown.chrono = [round(seconds), round(minutes), round(hours)];
    turn(sweep, seconds); turn(cMin, minutes); turn(cHour, hours);
  }
  return { group, chrono, tick, setChrono };
}
