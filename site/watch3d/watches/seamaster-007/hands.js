// Hands: two skeleton "broad" hands and the seconds hand with its lume disc and red tip. The hour and minute hands are
// darkened, brushed plates with a slight ridge down the middle, so their two halves catch the light differently; a stem
// opens into two arms with a sunken strip of lume in each and an open gap between them, joined at a pointed head with a
// round (hour) or three-cornered (minute) lume. The seconds hand is a flat needle with a broad counterweight. In the
// middle the three round hubs stand on one another like steps under a small pin: a bright ring round a brown end.
// Every hand is drawn pointing at 12 (+Y) and turned about Z. The time comes from the Date passed to tick(); nothing here
// moves by dt, so a frozen clock needs no special case.
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, lathe } from '../../kit/geo.js';
import { D, DIAL, glassUnderZ } from './dims.js';
import { heap, plate, face, oval, bend, lumeSkin, LUME_TILE } from './script.js';

const BEAT = 7;           // calibre 8806, 25,200 beats an hour: seven steps of the seconds hand a second [M]
const SLOPE = 0.036;      // the halves fall 2 degrees from the ridge [E], from the two tones on the front picture
const SINK = 0.05;        // the lume lies this far below the metal [E]
const LEAN = 6 * DEG;     // the brushing runs along the hand, its top leaning a little to the right (0 to 6 degrees on Time+Tide's
                          // macro), so it crosses the spreading arms aslant [R]
const FINE = 2.4;         // the scratches are this much finer than the case's [R]
const MIN_AIR = 0.1;      // a warning is raised when two things that pass each other are closer than this

// NOT IN DIMS: every figure of the outlines, read on Omega's front picture turned upright about each hand's own pivot
// (the camera is tipped, so the higher a hand, the further up its pivot shows): the hour hand is 8.88 long (dims 9.35),
// the minute hand 13.04 (dims 13.6), the seconds hand 14.7 (dims 14.2), each the place along the hand's middle line where
// the metal's brightness gives way to the dial's.
const HOUR = {
  hub: 1.07, stem: 0.28, root: [0.76, 1.61], shoulder: [1.43, 7.91], tip: 8.88,
  gap: { y0: 2.2, half0: 0.16, y1: 6.14, half1: 0.49 },
  strip: { y0: 2.2, in0: 0.405, out0: 0.6, y1: 6.09, in1: 0.72, out1: 1.0 },
  disc: { y: 7.28, r: 0.875 },
};
const MINUTE = {
  hub: 0.84, stem: 0.28, root: [0.68, 1.61], shoulder: [1.73, 10.5], tip: 13.04,
  gap: { y0: 2.35, half0: 0.145, y1: 10.1, half1: 0.57 },
  strip: { y0: 2.7, in0: 0.39, out0: 0.575, y1: 10.09, in1: 0.89, out1: 1.39 },
  triangle: { base: 10.74, half: 1.03, apex: 12.32 },
};
const SECONDS = {
  hub: 0.66, needle: 0.135, disc: { y: 9.07, ring: 0.94, r: 0.7 }, red: 0.115, tip: 14.7,
  tail: { half: 0.15, bar: 0.305, y0: 2.33, y1: 5.53 },
};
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

function secondsHand(M, F) {
  const H = heap(), L = heap(), R = heap(), h = SECONDS, [z0, z1] = D.secondsZ, t = h.tail, d = h.disc, o = { bevel: 0.03, under: true };
  const bar = (w, a, b, r = 0) => bend([[-w, a], [w, a], [w, b], [-w, b]], { closed: true, r });
  plate(H, bar(h.needle, 0, d.y - d.r - 0.1), [], z0, z1, o);
  plate(H, bar(t.half, -t.y0 - 0.1, 0), [], z0, z1, o);
  plate(H, bar(t.bar, -t.y1, -t.y0, 0.07), [], z0, z1, o);
  plate(H, oval(0, 0, h.hub, h.hub, 0, 360, 56), [], z0, z1, o);
  plate(H, oval(0, d.y, d.ring, d.ring, 0, 360, 56), [tagged(oval(0, d.y, d.r, d.r, 0, 360, 56), 'well')], z0, z1, { ...o, well: z0 });
  collar(H, 0.45, D.minuteZ[1] - 0.06, z0 + 0.01);
  face(L, [oval(0, d.y, d.r, d.r, 0, 360, 56)], () => z1 - 0.035, [0, 0, 1]);
  plate(R, bar(h.red, d.y + d.r + 0.1, h.tip, 0.03), [], z0 + 0.01, z1 - 0.01, { bevel: 0.035, under: true });

  // The pin, its rim bright and its end brown: one lathe with the colour in the corners of its faces.
  const c = D.capZ, pin = lathe([
    [[PIN.r, z1 - 0.03], [PIN.r, c - 0.04]], [[PIN.r, c - 0.04], [PIN.r - 0.02, c - 0.012], [PIN.crown, c], [PIN.end + 0.02, c - 0.02], [PIN.end, c - 0.07]],
    [[PIN.end, c - 0.068], [PIN.end * 0.6, c - 0.06], [0, c - 0.057]],
  ], { segs: 40, shade: () => 1 });
  const p = pin.attributes.position, col = pin.attributes.color;
  for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getY(i)) < PIN.end - 1e-3 || Math.abs(p.getZ(i) - (c - 0.068)) < 1e-4) col.setXYZ(i, 0.2, 0.115, 0.06);

  const group = new THREE.Group(); group.name = 'seconds hand';
  group.add(mesh(H.build(brushed), F.hand, 'seconds hand'), mesh(L.build(grit), lumeSkin(M, F.lume), 'seconds hand lume', false),
    mesh(R.build(() => [0, 0]), F.red, 'seconds hand tip'), mesh(pin, M.polishedAO, 'centre pin', false));
  return group;
}

/** The air between things that pass each other: [what, mm, the least it may be]. */
const airGaps = () => [
  ['hour hand over the markers', D.hourZ[0] - D.markerTop, MIN_AIR],
  ['minute hand over the hour hand', D.minuteZ[0] - D.hourZ[1], MIN_AIR],
  ['seconds hand over the minute hand', D.secondsZ[0] - D.minuteZ[1], MIN_AIR],
  ['centre pin under the crystal', D.glassUnder - D.capZ, 0.2],
  ['seconds hand\'s tip under the crystal', glassUnderZ(SECONDS.tip) - D.secondsZ[1], 0.2],
  ['seconds hand\'s tip inside the wall', D.dialR - SECONDS.tip, 0.2],
  ['minute hand\'s tip inside the five-minute ticks\' outer end', DIAL.track.r1 - MINUTE.tip, 0.2],
];

export async function buildHands({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const hour = broadHand(HOUR, D.hourZ, { r: 0.8, z: D.dialZ - 0.05 }, F.hand, lumeSkin(M, F.lume), 'hour');
  const minute = broadHand(MINUTE, D.minuteZ, { r: 0.62, z: D.hourZ[1] - 0.08 }, F.hand, lumeSkin(M, F.lumeGreen), 'minute');
  const seconds = secondsHand(M, F);
  group.add(hour, minute, seconds);

  const round = v => Math.round(v * 1e4) / 1e4;
  const shown = { hour: 0, minute: 0, seconds: 0, triangles: 0, gaps: Object.fromEntries(airGaps().map(([k, v]) => [k, round(v)])) };
  group.traverse((o) => { if (o.isMesh) shown.triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (report) {
    report.hands = shown;
    for (const [what, gap, least] of airGaps()) if (gap < least - 1e-6) report.warnings.push(`hands: ${what}: ${round(gap)} mm, under ${least}`);
    if (shown.triangles > 25000) report.warnings.push(`hands: ${shown.triangles} triangles, over 25000`);
  }

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  /** The reader's local time: hour and minute hands move smoothly, the seconds hand in sevenths of a second. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(Math.floor(s * BEAT + 1e-6) / BEAT * 6);
    turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds);
  }
  return { group, tick, hands: { hour, minute, seconds } };
}
