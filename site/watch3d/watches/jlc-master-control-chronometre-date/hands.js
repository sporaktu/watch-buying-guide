// Hands of the Jaeger-LeCoultre Master Control Chronometre Date: two polished dauphine hands, each a long tapered
// blade with a ridge down its middle and a short pointed tail, a thin seconds needle with a long counterweight that
// widens to a blunt end, and the polished end of the centre post in the middle of the seconds hand's hub. All
// rhodium-finish metal; nothing glows.
// Every hand is drawn pointing at 12 (+Y) and turned about Z. The group holds one child a hand, each with everything
// that turns with it (boss, pipe), because the flat dial bakes each child as one picture and turns it
// (site/watch3d/flat.js); the post's end comes last and stays still. The time comes from the Date passed to tick();
// nothing moves by dt.
// Shapes are read off JLC's front picture (press-front-orig.png, 73.0 px/mm) about the hands' own pivot (3250, 2797).
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, roundPoly, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const BEAT = 8;            // 28,800 beats an hour: eight steps of the seconds hand a second

// Heights. Tops come from dims.js (D.hourZ, D.minuteZ, D.secondsZ, D.capZ).
const THICK = 0.25;        // hour and minute hands, ridge to underside (dims.js)
const RIDGE = 0.17;        // of which the two facets fall this much from the ridge to the edges, at the root
const ROUGH = 0.2;         // the hands' own roughness (M.rhodium has 0.045): see the material below
const NEEDLE = 0.14;       // the seconds hand (dims.js)

// ASK: dims.js has one handTail, 2.3, for both hands. On the picture the hour hand's tail ends 2.2 from the pivot
// (1.03 wide at 1.2, 0.59 at 1.6, 0.2 at 2.0) and the minute hand's 2.58 (0.67 wide at 1.2, narrowing by 0.5 a mm).
// Wanted in dims.js: hourTail 2.2 and minuteTail 2.58 in place of handTail.
// The blades, measured across both facets every 0.4 mm along each hand. Both taper in straight lines, the hour hand
// by 0.152 a mm and the minute hand by 0.083, to a narrow end that closes in a short point.
const HOUR = {
  from: 0.85, half0: 0.76,     // widest from here back across the centre, 1.52 (D.hourW 1.5 at 1.0)
  neck: 0.15, halfN: 0.1,      // 0.2 wide this far short of the tip, where the point begins
  tail: 2.2, tailFrom: 0.7, tailHalf: 0.73,
  bossR: 0.75, pipeR: 0.55,
};
const MINUTE = {
  from: 0.65, half0: 0.645,    // 1.29 wide (D.minuteW 1.3)
  neck: 0.22, halfN: 0.12,
  tail: 2.58, tailFrom: 0.7, tailHalf: 0.47,
  bossR: 0.75, pipeR: 0.4,
};

// ASK: dims.js has secondsTail 4.2. On the picture (the seconds hand stands at 217.3 degrees, its counterweight
// across the printed name) the counterweight ends 5.95 from the pivot: 0.38 wide at 1.5, 0.49 at 3, 0.62 at 5 and
// 0.67 at its square end. Wanted in dims.js: secondsTail 5.95.
const SECONDS_TAIL = 5.95;
const SECONDS = {
  tip: 0.19,                   // the needle's width near its tip (D.secondsW, 0.24, as far as 8 mm out)
  tail0: 0.36, tail1: 0.67,    // the counterweight's width by the hub and at its end
  hubR: 0.57, pipeR: 0.2,      // the hub is 1.1 to 1.2 across on the picture
  bevel: 0.03,
};

// ASK: dims.js has capR 0.75 for a domed cap. The picture shows no cap over the seconds hand: its hub (1.14 across,
// built here as part of the seconds hand) has the centre post's polished end in its middle, 0.5 across with a small
// dark bore. Wanted in dims.js: capR 0.26, described as the post's end; capZ stays.
const CAP_R = 0.26;
const BORE_R = 0.1;

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** Triangles as a geometry with flat normals: the facets of a dauphine hand are true planes. */
function soup(P) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
const bare = (g) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
  return n;
};

/**
 * A dauphine hand pointing at +Y, its ridge at z = top over the root. Each side of the blade is one flat facet from
 * the ridge down to the edge, so the ridge falls gently towards the tip as the blade narrows; the short point at the
 * end and the tail behind the centre are faceted the same way. Walls stand under the edges, and the underside is
 * closed so the hand throws a whole shadow.
 */
function dauphine(S, len, tail, top) {
  const under = top - THICK, edge = top - RIDGE;
  const P = [];
  const tri = (p, q, r) => P.push(...p, ...q, ...r);
  const quad = (p, q, r, s) => { tri(p, q, r); tri(p, r, s); };
  const yN = len - S.neck;
  // the ridge's height over the edges falls with the blade's half width measured square to the edge
  const zN = edge + RIDGE * (S.halfN / S.half0);
  const zT = edge + RIDGE * (S.tailHalf / S.half0);
  const L0 = [-S.half0, S.from, edge], R0 = [S.half0, S.from, edge], LN = [-S.halfN, yN, edge], RN = [S.halfN, yN, edge];
  const tip = [0, len, edge], c0 = [0, S.from, top], cN = [0, yN, zN];
  quad(R0, RN, cN, c0);                     // the facet towards 3
  quad(LN, L0, c0, cN);                     // the facet towards 9
  tri(RN, tip, cN); tri(tip, LN, cN);       // the point
  const TL = [-S.tailHalf, -S.tailFrom, edge], TR = [S.tailHalf, -S.tailFrom, edge], tEnd = [0, -tail, edge], tc = [0, -S.tailFrom, zT];
  quad(TR, R0, c0, tc); quad(L0, TL, tc, c0);   // across the centre, where the hand is widest
  tri(tEnd, TR, tc); tri(TL, tEnd, tc);
  const foot = (p) => [p[0], p[1], under];
  const wall = (loop) => {
    for (let i = 0; i < loop.length; i++) { const p = loop[i], q = loop[(i + 1) % loop.length]; quad(foot(p), foot(q), q, p); }
    for (let i = 1; i < loop.length - 1; i++) tri(foot(loop[0]), foot(loop[i + 1]), foot(loop[i]));
  };
  wall([tEnd, TR, R0, RN, tip, LN, L0, TL]);
  return soup(P);
}

/** A hand's boss: a disc with a small chamfer round its top, standing from z0 to z1. */
const boss = (r, z0, z1, chamfer = 0.03, segs = 56) => bare(lathe([
  [[r, z0], [r, z1 - chamfer]], [[r, z1 - chamfer], [r - chamfer, z1]], [[r - chamfer, z1], [1e-4, z1]],
], { segs }));
/** The tube a hand rides on, down into the part below. */
const pipe = (r, z0, z1) => bare(lathe([[[r, z0], [r, z1]]], { segs: 32 }));

export async function buildHands({ M, F, renderer, frozen, report }) {
  void F; void renderer; void frozen;
  const group = new THREE.Group();
  const geometries = [], warn = (w) => report.warnings.push(`hands: ${w}`);
  // The hands' own metal: M.rhodium with a softer reflection. As a perfect mirror the facet turned from the light
  // shows one dark point of the studio and goes near black; on the watch it is a mid grey beside a white one. A little
  // roughness lets each facet show the average of what is round that point. Still a polished metal.
  const metal = M.rhodium.clone();
  metal.name = 'hand rhodium';
  metal.roughness = ROUGH;
  const one = (list, name) => {
    const g = merge(list);
    for (const p of list) if (p !== g) p.dispose();
    geometries.push(g);
    return mesh(g, metal, name);
  };

  // --- the hour hand: its boss lies under the minute hand's, and its pipe goes down through the dial
  const hourUnder = D.hourZ - THICK;
  const hour = one([
    dauphine(HOUR, D.hourLen, HOUR.tail, D.hourZ),
    boss(HOUR.bossR, hourUnder, D.hourZ),
    pipe(HOUR.pipeR, D.dialZ - 0.3, hourUnder + 0.05),
  ], 'hour hand');

  // --- the minute hand
  const minuteUnder = D.minuteZ - THICK;
  const minute = one([
    dauphine(MINUTE, D.minuteLen, MINUTE.tail, D.minuteZ),
    boss(MINUTE.bossR, minuteUnder, D.minuteZ),
    pipe(MINUTE.pipeR, D.hourZ - 0.2, minuteUnder + 0.05),
  ], 'minute hand');

  // --- the seconds hand: a flat needle with a diamond-cut edge, its counterweight widening to a square end
  const secondsUnder = D.secondsZ - NEEDLE;
  const n0 = D.secondsW / 2, n1 = SECONDS.tip / 2, t0 = SECONDS.tail0 / 2, t1 = SECONDS.tail1 / 2;
  const needle = roundPoly([
    [-t1, -SECONDS_TAIL, 0.06], [t1, -SECONDS_TAIL, 0.06], [t0, -1.2, 0], [n0, 0.6, 0], [n0, 8, 0],
    [n1, D.secondsLen - 0.08, 0], [0.04, D.secondsLen, 0], [-0.04, D.secondsLen, 0], [-n1, D.secondsLen - 0.08, 0],
    [-n0, 8, 0], [-n0, 0.6, 0], [-t0, -1.2, 0],
  ], 0, 4);
  const seconds = one([
    bare(bevelPlate(needle, secondsUnder, D.secondsZ, SECONDS.bevel, { under: true })),
    boss(SECONDS.hubR, secondsUnder, D.secondsZ + 0.04),
    pipe(SECONDS.pipeR, D.minuteZ - 0.2, secondsUnder + 0.05),
  ], 'seconds hand');

  // --- the centre post's polished end, with its small bore. It does not turn.
  const capFrom = D.secondsZ - 0.1;
  const cap = one([bare(lathe([
    [[CAP_R, capFrom], [CAP_R, D.capZ - 0.04]], [[CAP_R, D.capZ - 0.04], [CAP_R - 0.04, D.capZ]],
    [[CAP_R - 0.04, D.capZ], [BORE_R + 0.015, D.capZ]], [[BORE_R + 0.015, D.capZ], [BORE_R, D.capZ - 0.015]],
    [[BORE_R, D.capZ - 0.015], [BORE_R, D.capZ - 0.14]], [[BORE_R, D.capZ - 0.14], [1e-4, D.capZ - 0.14]],
  ], { segs: 32 }))], 'centre post');

  group.add(hour, minute, seconds, cap);

  // --- motion. Clockwise is negative about +Z. The seconds hand moves in eight beats a second from the date's own
  // time, so a frozen clock gives a still hand.
  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;
  const round = (v) => Math.round(v * 1000) / 1000;
  const shown = { hour: 0, minute: 0, seconds: 0 };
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
  tick(new Date(2026, 10, 28, 10, 8, 30));

  // --- checks
  const air = { hourMinute: minuteUnder - D.hourZ, minuteSeconds: secondsUnder - D.minuteZ, glass: D.glassUnder - D.capZ };
  if (air.hourMinute < 0.1 - 1e-9) warn(`only ${air.hourMinute.toFixed(2)} mm between the hour and minute hands`);
  if (air.minuteSeconds < 0.1 - 1e-9) warn(`only ${air.minuteSeconds.toFixed(2)} mm between the minute and seconds hands`);
  if (air.glass < 0.2) warn(`the centre post is ${air.glass.toFixed(2)} mm under the crystal`);
  if (hourUnder - D.appliedTop < 0.15) warn('the hour hand does not clear the applied numerals');
  if (D.secondsZ + 0.04 > D.capZ - 0.02) warn('the seconds hand\'s hub stands as high as the centre post');
  if (SECONDS_TAIL > D.secondsLen) warn('the counterweight is longer than the needle');
  let triangles = 0;
  for (const g of geometries) triangles += g.attributes.position.count / 3;
  if (triangles > 4000) warn(`${triangles} triangles`);

  report.hands = {
    shown, triangles, drawCalls: 4, beat: BEAT,
    lengths: { hour: D.hourLen, minute: D.minuteLen, seconds: D.secondsLen, hourTail: HOUR.tail, minuteTail: MINUTE.tail, secondsTail: SECONDS_TAIL },
    widths: { hour: 2 * HOUR.half0, minute: 2 * MINUTE.half0, seconds: D.secondsW },
    air,
  };

  return { group, tick, dispose() { for (const g of geometries) g.dispose(); metal.dispose(); } };
}
