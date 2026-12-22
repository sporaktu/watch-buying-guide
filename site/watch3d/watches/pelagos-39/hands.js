// Hands: the "snowflake" hour hand, the pointed baton minute hand and the seconds hand with its small diamond. Each is an
// off-white frame whose inner edge slopes down to a sunken bed of lume. The hubs, the short bases next to them and the
// seconds hand's counterweight are black, so the light parts seem to float; a small ringed steel pin sits in the middle.
// Every hand is drawn pointing at 12 (+Y) and turned about Z. Outlines and heights come from dims.js.
// The time comes from the Date passed to tick(); nothing here moves by dt, so a frozen clock needs no special case.
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, lathe, bevelPlate, insetPoly, roundPoly, polyArea, merge } from '../../kit/geo.js';
import { D, HANDS } from './dims.js';

const BEAT = 8;           // MT5400, 28,800 beats an hour: eight steps of the seconds hand a second [M]
const SINK = 0.11;        // the lume lies this far below the frame's top face [E]
const EDGE = 0.045;       // small bevel round the frame's outer edge [E]
const MIN_AIR = 0.1;      // a warning is raised when two things that pass each other are closer than this
// The three hubs, stacked like steps: radii off the macro photographs, the seconds hand's the smallest [R].
const HUB = { hour: 1.6, minute: 1.42, seconds: 1.2 };
const PIN = { ring: 0.3, pin: 0.12 };

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
};

/** A closed outline from its right-hand edge, listed from the tail to the tip: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => [...p]);
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], ...right[i].slice(1)]);
  return out;
}

/** The outline moved inwards by d, every corner rounded by r, always with the same number of points. */
function ringAt(outline, d, r) {
  const sharp = outline.map(p => [p[0], p[1]]);
  if (polyArea(sharp) < 0) sharp.reverse();
  return roundPoly(insetPoly(sharp, d), r, 4);
}

/** Flat-faced strips between neighbouring rings. rows: [[distance in from the outline, z, corner radius], ...]. */
function strips(outline, rows) {
  const P = [], U = [];
  const rings = rows.map(([d, z, r]) => ringAt(outline, d, r).map(p => [p[0], p[1], z]));
  const put = (p) => { P.push(p[0], p[1], p[2]); U.push(p[1] / BRUSH_TILE, (p[0] + p[2]) / BRUSH_TILE); };
  for (let k = 0; k + 1 < rings.length; k++) {
    const a = rings[k], b = rings[k + 1], n = a.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      put(a[i]); put(a[j]); put(b[j]); put(a[i]); put(b[j]); put(b[i]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/** The frame: outer wall, small bevel, flat top, then the slope down to the bed. */
const frameGeo = (outline, [z0, z1], frame, flat) => strips(outline, [
  [0.03, z0, 0.05], [0, z0 + 0.03, 0.08], [0, z1 - EDGE, 0.08], [EDGE, z1, 0.05], [flat, z1, 0.03], [frame, z1 - SINK, 0.02], [frame + 0.02, z1 - SINK - 0.04, 0.02],
]);
/** The bed of lume inside the frame, and the plate that closes the hand underneath. */
const bedGeo = (outline, z1, frame) => bevelPlate(ringAt(outline, frame - 0.02, 0.02), z1 - SINK - 0.05, z1 - SINK + 0.004, 0);
const underGeo = (outline, z0) => bevelPlate(ringAt(outline, 0.03, 0.05), z0, z0 + 0.03, 0, { under: true });

/** A round black hub with a softened top edge. */
const hubGeo = (r, z0, z1) => lathe([
  [[0, z0], [r, z0]], [[r, z0], [r, z1 - 0.05]], [[r, z1 - 0.05], [r - 0.05, z1]], [[r - 0.05, z1], [0, z1]],
], { segs: 72 });

/** The black base that joins a light part to its hub: as wide as the hand, covering the frame's open end. */
const baseGeo = (half, to, [z0, z1]) => bevelPlate([[-half, 0], [half, 0], [half, to], [-half, to]], z0 - 0.01, z1 + 0.015, 0.04);

const flat = (list) => merge(list.map(g => (g.index ? g.toNonIndexed() : g)));

function hourHand(F) {
  const h = HANDS.hour, half = h.width / 2, z = D.hourZ;
  // The frame runs on under the black base: on the watch it is open at that end, with no light edge across it.
  const outline = mirrored([[half, h.r0 - 0.7], [half, h.wide0], [h.half, h.wideR], [half, h.wide1], [half, h.tip]]);
  const g = new THREE.Group(); g.name = 'hour hand';
  g.add(mesh(flat([frameGeo(outline, z, h.frame, h.frame * 0.5), underGeo(outline, z[0])]), F.frame, 'hour hand frame'));
  g.add(mesh(bedGeo(outline, z[1], h.frame), F.lume, 'hour hand lume', false));
  g.add(mesh(flat([baseGeo(half + 0.01, h.r0, z), hubGeo(HUB.hour, z[0] - 0.06, z[1] + 0.03)]), F.black, 'hour hand hub'));
  return g;
}

function minuteHand(F) {
  const h = HANDS.minute, half = h.width / 2, z = D.minuteZ;
  const outline = mirrored([[half, h.r0 - 0.7], [half, h.point], [0.08, h.tip]]);
  const g = new THREE.Group(); g.name = 'minute hand';
  g.add(mesh(flat([frameGeo(outline, z, h.frame, h.frame * 0.5), underGeo(outline, z[0])]), F.frame, 'minute hand frame'));
  g.add(mesh(bedGeo(outline, z[1], h.frame), F.lume, 'minute hand lume', false));
  g.add(mesh(flat([baseGeo(half + 0.01, h.r0, z), hubGeo(HUB.minute, D.hourZ[1] + 0.02, z[1] + 0.03)]), F.black, 'minute hand hub'));
  return g;
}

function secondsHand(F) {
  const h = HANDS.seconds, half = h.width / 2, [z0, z1] = D.secondsZ;
  const g = new THREE.Group(); g.name = 'seconds hand';
  // The diamond stands a hair above the two halves of the blade, so their flat tops never share a plane.
  const y0 = h.diamond - h.along, y1 = h.diamond + h.along;
  const diamond = [[0, y0], [h.across, h.diamond], [0, y1], [-h.across, h.diamond]];
  const blade = (a, b, r) => bevelPlate(roundPoly([[-half, a, 0.01], [half, a, 0.01], [half, b, r], [-half, b, r]], r, 4), z0, z1, 0.05, { drop: 0.035, under: true });
  const top = z1 + 0.02, frame = 0.2;
  g.add(mesh(flat([
    blade(h.r0 - 0.5, y0 + 0.35, 0.01), blade(y1 - 0.35, h.tip, 0.12),
    strips(diamond, [[0.02, z0, 0.03], [0, z0 + 0.02, 0.04], [0, top - 0.035, 0.04], [0.035, top, 0.03], [frame * 0.6, top, 0.02], [frame, top - 0.05, 0.015], [frame + 0.01, top - 0.08, 0.015]]),
    bevelPlate(ringAt(diamond, 0.02, 0.03), z0, z0 + 0.02, 0, { under: true }),
  ]), F.frame, 'seconds hand'));
  g.add(mesh(bevelPlate(ringAt(diamond, frame - 0.015, 0.015), top - 0.09, top - 0.045, 0), F.lume, 'seconds hand lume', false));
  // Counterweight: a plain black bar, a little narrower at its end (0.8 to 0.72 on the macro photograph).
  const tail = bevelPlate([[-0.36, -h.tail], [0.36, -h.tail], [0.4, 0], [-0.4, 0]], z0, z1 + 0.01, 0.04, { under: true });
  g.add(mesh(flat([tail, baseGeo(half + 0.01, h.r0, [z0, z1]), hubGeo(HUB.seconds, D.minuteZ[1] + 0.02, z1 + 0.03)]), F.black, 'seconds hand hub'));
  // The pin the seconds hand is pressed on: a thin steel ring, a dark groove and the pin's end.
  const h0 = z1 + 0.02, c = D.capZ;
  g.add(mesh(lathe([
    [[PIN.ring, h0], [PIN.ring, c - 0.05]], [[PIN.ring, c - 0.05], [PIN.ring - 0.05, c - 0.02], [PIN.ring - 0.1, c - 0.05]],
    [[PIN.pin, h0 + 0.02], [PIN.pin, c - 0.03]], [[PIN.pin, c - 0.03], [PIN.pin - 0.04, c], [0, c]],
  ], { segs: 40 }), F.ti, 'centre pin'));
  return g;
}

/** The air between things that pass each other: [what, mm]. */
const airGaps = () => [
  ['hour hand over the markers', D.hourZ[0] - 0.06 - D.markerTop],
  ['minute hand over the hour hand', D.minuteZ[0] - 0.01 - (D.hourZ[1] + 0.015)],
  ['seconds hand over the minute hand', D.secondsZ[0] - (D.minuteZ[1] + 0.015)],
  ['centre pin under the crystal', D.glassUnder - D.capZ],
];

export async function buildHands({ F, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const hour = hourHand(F), minute = minuteHand(F), seconds = secondsHand(F);
  const post = mesh(lathe([[[0.6, D.dialZ - 0.05], [0.6, D.hourZ[0]]]], { segs: 32 }), F.black, 'hand post');
  group.add(hour, minute, seconds, post);

  const round = (v) => Math.round(v * 1e4) / 1e4;
  const shown = { hour: 0, minute: 0, seconds: 0, gaps: Object.fromEntries(airGaps().map(([k, v]) => [k, round(v)])) };
  if (report) {
    report.hands = shown;
    for (const [what, gap] of airGaps()) if (gap < MIN_AIR - 1e-6) report.warnings.push(`hands: ${what}: ${round(gap)} mm, under ${MIN_AIR}`);
  }

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  /** The reader's local time: hour and minute hands move smoothly, the seconds hand in eighths of a second. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(Math.floor(s * BEAT + 1e-6) / BEAT * 6);
    turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds);
  }
  return { group, tick, hands: { hour, minute, seconds } };
}
