// Hands of the Farer Resolute III: two gloss black pencil hands with a long strip of lume each, and the burnt orange
// seconds needle with Farer's black "A" at its tip, on their centre stack (the hour hand's boss, the minute hand's
// boss, the orange hub with its small dark hole).
// Every hand is drawn pointing at 12 (+Y) and turned about Z. The group holds exactly three children, one a hand,
// each with everything that turns with it (boss, pipe, lume, hub), because the flat dial bakes each child as one
// picture and turns it (site/watch3d/flat.js). The time comes from the Date passed to tick(); nothing moves by dt.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, arc, insetPoly, roundPoly, polyArea } from '../../kit/geo.js';
import { D, glassInner } from './dims.js';

const BEAT = 8;            // 28,800 beats an hour: eight steps of the seconds hand a second

// LOCAL lengths, measured on the front picture from the hands' own pivot, which is at (1024.4, 1007.0) px there and
// not at the case centre (1022, 1022) the figures in dims.js were read from (see the final report).
const HOUR_LEN = D.hourLen;       // 9.5, measured from the hands' own pivot in the picture
const HAND_TAIL = D.handTail;     // 2.55
const SECONDS_LEN = D.secondsLen; // 15.45: in the picture the A's point just reaches the track's dashes

// Heights. Tops come from dims.js (D.hourZ, D.minuteZ, D.secondsZ, D.capZ).
const THICK = 0.2;         // hour and minute blades, top face to underside (dims.js: "0.2 thick")
const NEEDLE = 0.12;       // the seconds needle, top face to underside (estimate)
const PROUD = 0.025;       // lume above the black round it
const BOSS_UP = 0.03;      // a boss stands this far above its blade (estimate)
const A_UP = 0.05;         // the A's face above the needle's (estimate; never coplanar with it)
const A_THICK = 0.2;

// Shapes, measured on the front picture at 25.77 px/mm (half-widths; lengths along the hand from the pivot).
const HOUR = {
  half0: 0.57, half1: 0.53, // by the centre and at the shoulder: a very slight taper
  tip: 0.78,                // the pointed tip, shoulder to point (a half-angle of 34 degrees)
  lumeHalf: 0.33, lume0: 2.66, lumeGap: 0.07, // the strip ends this far short of the shoulder
  bossR: 1.15, pipeR: 0.7,
};
const MINUTE = {
  half0: 0.56, half1: 0.555,
  tip: 0.85,
  lumeHalf: 0.295, lume0: 2.64, lumeGap: 0.05,
  bossR: 1.0, pipeR: 0.5,
};
const TAIL_POINT = 0.31;   // the tails end in a very shallow point this long, blunted at its end
const BEVEL = 0.07, DROP = 0.05; // the diamond-cut edge of the black blades (estimate: a thin highlight in the picture)
const SECONDS = {
  half: 0.165,             // the needle is 0.33 wide from its tail to the A
  hubR: 0.86, hubDeep: 0.39, // the hub's underside is D.capZ - hubDeep (estimate)
  dome: 0.03,              // its top falls this far from the countersink to the rounded edge (estimate)
  sinkR: 0.3, holeR: 0.14, sink: 0.07, // the countersink round the dark hole at the hub's centre
  pipeR: 0.25,
};
// Farer's A, as [x, distance back from its point], right-hand half; the left is its mirror image.
const A = {
  foot: [1.19, 2.33],      // outer end of a foot: the A is 2.38 wide
  heel: [0.82, 2.40],      // inner end of a foot: the A is 2.40 long
  arch: [[0.485, 1.86], [0.26, 1.735]], // the underside, up from the heel towards the notch
  notch: 1.685,            // the notch the needle runs into
  windowTop: 0.77, windowCorner: [0.4, 1.36], windowNotch: 1.26, // the open triangle
  bevel: 0.03,
};

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
};

/** A closed outline from its right-hand edge, listed from the tail to the tip: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => p.slice());
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], right[i][1], right[i][2]]);
  return out;
}

/** A turned disc from z0 to z1 with a chamfered top edge (and a small one underneath). */
function boss(r, z0, z1, chamfer = 0.05, segs = 72) {
  const c = chamfer, u = 0.03;
  return lathe([
    [[0, z0], [r - u, z0]],
    [[r - u, z0], [r, z0 + u]],
    [[r, z0 + u], [r, z1 - c]],
    [[r, z1 - c], [r - c, z1]],
    [[r - c, z1], [0, z1]],
  ], { segs });
}

/** A plain tube wall from z0 to z1: the pipe a hand rides on, down into the hand below. */
const pipe = (r, z0, z1) => lathe([[[r, z0], [r, z1]]], { segs: 32 });

/**
 * bevelPlate with one hole: the outline and the hole ([x, y]) rise as walls from z0, then chamfer by `bevel` (the
 * outline inwards, the hole outwards) to a flat top at z1. Flat shaded, with the underside.
 */
function holedPlate(outline, hole, z0, z1, bevel, drop = bevel) {
  const ccw = (pts) => { const p = pts.map(q => [q[0], q[1]]); if (polyArea(p) < 0) p.reverse(); return p; };
  const out = ccw(outline), cut = ccw(hole);
  const outTop = insetPoly(out, bevel), cutTop = insetPoly(cut, -bevel);
  const zs = z1 - drop;
  const P = [];
  const tri = (a, b, c) => { for (const v of [a, b, c]) P.push(v[0], v[1], v[2]); };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const at = (p, z) => [p[0], p[1], z];
  for (let i = 0, n = out.length; i < n; i++) {
    const p = out[i], q = out[(i + 1) % n], s = outTop[i], t = outTop[(i + 1) % n];
    quad(at(p, z0), at(q, z0), at(q, zs), at(p, zs));
    quad(at(p, zs), at(q, zs), at(t, z1), at(s, z1));
  }
  for (let i = 0, n = cut.length; i < n; i++) {
    const p = cut[i], q = cut[(i + 1) % n], s = cutTop[i], t = cutTop[(i + 1) % n];
    quad(at(q, z0), at(p, z0), at(p, zs), at(q, zs));
    quad(at(q, zs), at(p, zs), at(s, z1), at(t, z1));
  }
  const cap = (rim, inner, z, up) => {
    const v2 = (pts) => pts.map(p => new THREE.Vector2(p[0], p[1]));
    const all = rim.concat(inner);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(rim), [v2(inner)])) {
      const A0 = all[a], B = all[b], C = all[c];
      const anti = (B[0] - A0[0]) * (C[1] - A0[1]) - (C[0] - A0[0]) * (B[1] - A0[1]) > 0;
      if (anti === up) tri(at(A0, z), at(B, z), at(C, z)); else tri(at(A0, z), at(C, z), at(B, z));
    }
  };
  cap(outTop, cutTop, z1, true);
  cap(out, cut, z0, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}

/** A pencil hand: the black blade with its boss and pipe, and the lume strip let into it. */
function pencilHand(name, S, len, zTop, pipeFrom, F) {
  const hand = new THREE.Group();
  hand.name = `${name} hand`;
  const z0 = zTop - THICK, shoulder = len - S.tip;
  const blade = mirrored([
    [0.07, -HAND_TAIL], [S.half0, -HAND_TAIL + TAIL_POINT], [S.half0, 1.5], [S.half1, shoulder], [0, len],
  ]);
  hand.add(mesh(bevelPlate(blade, z0, zTop, BEVEL, { drop: DROP, under: true }), F.black, `${name} hand blade`));
  // The boss starts inside the blade and stands a little above it, so no two faces share a plane.
  hand.add(mesh(boss(S.bossR, z0 + 0.02, zTop + BOSS_UP), F.black, `${name} hand boss`));
  hand.add(mesh(pipe(S.pipeR, pipeFrom, z0 + 0.05), F.black, `${name} hand pipe`));
  const l1 = shoulder - S.lumeGap;
  const strip = roundPoly([[S.lumeHalf, S.lume0], [S.lumeHalf, l1], [-S.lumeHalf, l1], [-S.lumeHalf, S.lume0]], 0.06, 4);
  hand.add(mesh(bevelPlate(strip, zTop - 0.03, zTop + PROUD, 0.02, { drop: 0.012 }), F.lume, `${name} hand lume`, false));
  return hand;
}

/** The seconds hand: needle, hub with its dark hole, and the A at the tip. */
function secondsHand(F, pipeFrom) {
  const hand = new THREE.Group();
  hand.name = 'seconds hand';
  const S = SECONDS, L = SECONDS_LEN, zTop = D.secondsZ, z0 = zTop - NEEDLE;
  const back = (d) => L - d; // y of a point d back from the A's point

  // The needle widens a little where it runs into the A's notch, and ends inside the A's crossbar.
  const needle = mirrored([
    [S.half, -D.secondsTail], [S.half, back(A.notch + 0.17)], [0.29, back(A.notch + 0.09)], [0.29, back(A.notch - 0.2)],
  ]);
  hand.add(mesh(bevelPlate(needle, z0, zTop, 0.03, { drop: 0.025, under: true }), F.orange, 'seconds hand needle'));

  // The hub: a turned disc with a rounded top edge, a countersink and a bore with a dark floor.
  const zt = D.capZ, zb = zt - S.hubDeep, R = S.hubR, e = 0.12, ze = zt - S.dome;
  const edge = arc(R - e, ze - e, e, 0, Math.PI / 2, 8);
  const top = [];
  for (let i = 1; i <= 6; i++) { const t = 1 - i / 6; top.push([S.sinkR + (R - e - S.sinkR) * t, zt - S.dome * t * t]); }
  hand.add(mesh(lathe([
    [[0, zb], [R - 0.04, zb]],
    [[R - 0.04, zb], [R, zb + 0.04]],
    [[R, zb + 0.04], [R, ze - e]],
    [[R, ze - e - 0.01], ...edge, ...top],
    [[S.sinkR, zt], [S.holeR, zt - S.sink]],
    [[S.holeR, zt - S.sink], [S.holeR, zt - S.sink - 0.16]],
  ], { segs: 72 }), F.orange, 'seconds hand hub'));
  const floorZ = zt - S.sink - 0.12;
  hand.add(mesh(lathe([[[S.holeR + 0.03, floorZ], [0, floorZ]]], { segs: 24 }), F.ink, 'seconds hand hub hole', false));
  hand.add(mesh(pipe(S.pipeR, pipeFrom, zb + 0.05), F.black, 'seconds hand pipe'));

  // The A: an outlined arrowhead with an open triangular window and two swept feet.
  // Its corners are rounded, which takes a little off each: the corner points are set out by as much, so that the
  // rounded point is at SECONDS_LEN and the feet are as wide and as far back as measured.
  const POINT_R = 0.04, pointCut = POINT_R * (1 / Math.sin(Math.atan2(A.foot[0], A.foot[1])) - 1);
  const outline = roundPoly(mirrored([
    [0, back(A.notch), 0.04], [A.arch[1][0], back(A.arch[1][1]), 0.25], [A.arch[0][0], back(A.arch[0][1]), 0.3],
    [A.heel[0], back(A.heel[1] + 0.02), 0.09], [A.foot[0] + 0.03, back(A.foot[1] + 0.03), 0.07], [0, L + pointCut, POINT_R],
  ]), 0.05, 5);
  const windowHole = roundPoly(mirrored([
    [0, back(A.windowNotch), 0], [A.windowCorner[0], back(A.windowCorner[1]), 0.06], [0, back(A.windowTop), 0.05],
  ]), 0.05, 4);
  const aTop = zTop + A_UP;
  hand.add(mesh(holedPlate(outline, windowHole, aTop - A_THICK, aTop, A.bevel), F.black, 'seconds hand A'));
  return hand;
}

export async function buildHands({ F, frozen = false, report }) {
  const group = new THREE.Group();
  group.name = 'hands';

  // The stack, upwards: each hand's lowest and highest face.
  const hourTop = D.hourZ + BOSS_UP, minuteTop = D.minuteZ + BOSS_UP;
  const hubUnder = D.capZ - SECONDS.hubDeep, aTop = D.secondsZ + A_UP, aUnder = aTop - A_THICK;
  const secondsUnder = Math.min(hubUnder, aUnder, D.secondsZ - NEEDLE);

  const hour = pencilHand('hour', HOUR, HOUR_LEN, D.hourZ, D.dialZ - 0.05, F);
  const minute = pencilHand('minute', MINUTE, D.minuteLen, D.minuteZ, D.hourZ - 0.1, F);
  const seconds = secondsHand(F, D.minuteZ - 0.1);
  group.add(hour, minute, seconds);

  // Checks.
  const warn = (line) => report.warnings.push(`hands: ${line}`);
  const mm = (v) => Math.round(v * 1000) / 1000;
  const EPS = 1e-6;
  const air = [
    ['the dial and the hour hand', D.hourZ - THICK - D.dialZ],
    ['the hour and minute hands', D.minuteZ - THICK - Math.max(hourTop, D.hourZ + PROUD)],
    ['the minute and seconds hands', secondsUnder - Math.max(minuteTop, D.minuteZ + PROUD)],
  ];
  for (const [what, gap] of air) if (gap < 0.1 - EPS) warn(`only ${mm(gap)} mm of air between ${what} (0.1 wanted)`);
  const under = [
    ['the hub', D.capZ, 0],
    ['the hour hand\'s tip', D.hourZ + PROUD, HOUR_LEN],
    ['the minute hand\'s tip', D.minuteZ + PROUD, D.minuteLen],
    ['the seconds hand\'s A', aTop, SECONDS_LEN],
  ];
  for (const [what, z, r] of under) {
    const gap = glassInner(r) - z;
    if (gap < 0.2 - EPS) warn(`${what} is ${mm(gap)} mm under the crystal (0.2 wanted)`);
  }
  const reach = [
    ['hour', HOUR_LEN, D.numeralR - D.numeralH / 2, 'the numerals\' inner edge'],
    ['minute', D.minuteLen, D.trackR1, 'the minute track\'s outer edge'],
    ['seconds', SECONDS_LEN, D.trackR0 + 0.2, 'just inside the minute track\'s inner edge'],
  ];
  for (const [what, len, most, where] of reach) if (len > most + EPS) warn(`the ${what} hand is ${mm(len)} long, past ${where} at ${mm(most)}`);

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;
  const round = (v) => Math.round(v * 1e4) / 1e4;
  const shown = { hour: 0, minute: 0, seconds: 0 };

  /** The hour hand includes the minutes and seconds, the minute hand the seconds; the seconds hand steps 8 a second. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(step(s) * 6);
    turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds);
  }
  tick(new Date(2026, 10, 26, 10, 8, 30)); // a sensible pose before the first tick
  void frozen;

  let triangles = 0;
  const geometries = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    geometries.push(o.geometry);
    triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  report.hands = {
    shown, triangles,
    hourLen: HOUR_LEN, minuteLen: D.minuteLen, secondsLen: SECONDS_LEN, tail: HAND_TAIL, secondsTail: D.secondsTail,
    hourWidth: HOUR.half0 * 2, minuteWidth: MINUTE.half0 * 2, needleWidth: SECONDS.half * 2,
    a: { wide: A.foot[0] * 2, long: A.heel[1] },
    air: Object.fromEntries(air.map(([what, gap]) => [what, mm(gap)])),
    underCrystal: Object.fromEntries(under.map(([what, z, r]) => [what, mm(glassInner(r) - z)])),
  };

  return { group, tick, dispose() { for (const g of geometries) g.dispose(); } };
}
