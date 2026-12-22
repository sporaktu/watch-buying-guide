// The hands of the Black Bay 58 GMT: from the dial up the 24-hour hand with its small snowflake, the snowflake hour
// hand, the straight minute hand and the seconds hand with its lume dot, on a stack of turned hubs.
// Millimetres. Every hand is drawn pointing at 12 (+Y) and turned about Z; lengths and heights come from dims.js.
// The outlines were read off the maker's front picture and carry the same depth factor as the lengths in dims.js.
// The time comes from the Date given to tick(); nothing here moves by dt.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, arc, roundPoly, insetPoly, polyArea, merge, xform } from '../../kit/geo.js';
import { D, dialTop, glassUnder } from './dims.js';

const BEAT = 8;                    // MT5450-U: 28,800 beats an hour, eight steps of the seconds hand a second
const K = 1.01;                    // depth factor for sizes read off the picture, as in dims.js
const BEVEL = D.handBevel, LIP = D.handLip;             // polished bevel outside, finer one round the lume
const SUNK = D.lumeSunk, DOME = D.lumeDome;             // the lume lies in the frame, its middle higher than its edge
const CROWN = D.handCrown, CROWN_SLIM = D.handCrownSlim; // [fall, width]: part of a face always catches light
const SECONDS_THICK = D.secondsThick;
const HUB = { hour: D.hubHourR, minute: D.hubMinuteR, gmt: D.hubGmtR };
const CAP = D.capR, POST = D.postR;
const AIR = 0.1;                   // least distance between hands, over the markers and under the crystal

// Right-hand edges, tail to tip, as read [x, y]. `lume` is the opening in the frame.
const HOUR = {
  edge: [[0.6, 5.0], [2.0, 6.35], [0.6, 7.7], [0.6, 8.7]],
  lume: [[0.26, 1.77], [0.26, 5.07], [1.55, 6.35], [0.27, 7.63], [0.27, 8.4]],
};
const MINUTE = {
  edge: [[0.25, 1.3], [0.5, 2.3], [0.475, 12.47], [0, 13.05]],
  lume: [[0.3, 2.4], [0.295, 12.38], [0, 12.78]],
};
const GMT = {
  edge: [[0.21, 10.9], [1.42, 12.1], [0.39, 13.12], [0.39, 13.6]],
  lume: [[0, 10.98], [1.1, 12.1], [0.135, 13.06], [0.135, 13.44]],
};
const SECONDS = { half: [0.115, 0.1, 0.075], dotY: 8.05, dotR: 0.7, dotLume: 0.52, tailY: 4.49, tailR: 0.5 };

const scaled = pts => pts.map(([x, y]) => [x * K, y * K]);

/** A closed anticlockwise outline from its right-hand edge: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => [...p]);
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], right[i][1]]);
  return out;
}

const uvGeo = (P, N) => {
  const g = new THREE.BufferGeometry(), U = [];
  for (let i = 0; i < P.length; i += 3) U.push(P[i], P[i + 1]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
};

/**
 * Walls and bevels: a profile of [inset, z] swept round an outline, given as a function of the inset. Corners of the outline stay sharp and
 * round parts of it smooth. `soft` rounds the profile too, ending face up (the lume's dome).
 */
function sweep(ring, profile, soft = false) {
  const poly = ring(0), n = poly.length, P = [], N = [];
  const edge = poly.map((p, i) => { const q = poly[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
  const share = (a, b) => (a[0] * b[0] + a[1] * b[1] > 0.88 ? [a[0] + b[0], a[1] + b[1]] : b);     // under 28 degrees: one curve
  const unit = (v, no, nz) => { const l = Math.hypot(v[0], v[1]), m = Math.hypot(no, nz); return [v[0] / l * no / m, v[1] / l * no / m, nz / m]; };
  const rings = profile.map(([d]) => ring(d));
  const slope = profile.slice(1).map((b, k) => [b[1] - profile[k][1], b[0] - profile[k][0]]);         // outward, up
  for (let k = 0; k < slope.length; k++) {
    const next = slope[k + 1], last = slope[k - 1], s = slope[k];
    const lo = soft && last ? [s[0] + last[0], s[1] + last[1]] : s, hi = soft ? (next ? [s[0] + next[0], s[1] + next[1]] : [0, 1]) : s;
    const z0 = profile[k][1], z1 = profile[k + 1][1];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = rings[k][i], b = rings[k][j], c = rings[k + 1][j], d = rings[k + 1][i];
      const from = share(edge[(i + n - 1) % n], edge[i]), to = share(edge[j], edge[i]);
      const A = [a[0], a[1], z0, ...unit(from, ...lo)], B = [b[0], b[1], z0, ...unit(to, ...lo)];
      const C = [c[0], c[1], z1, ...unit(to, ...hi)], E = [d[0], d[1], z1, ...unit(from, ...hi)];
      for (const v of [A, B, C, A, C, E]) { P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); }
    }
  }
  return uvGeo(P, N);
}

/**
 * An anticlockwise outline as a function of its inset, always with the same count of points. Points with a third number
 * are rounded to that radius. The radius shrinks inward on an outer corner and grows on an inner one, so an inset wider
 * than the radius ends in a sharp corner; insetting the rounded points themselves would fold the outline over there.
 */
function outlineOf(pts) {
  const n = pts.length, turnOf = i => {
    const a = pts[(i + n - 1) % n], p = pts[i], b = pts[(i + 1) % n];
    return Math.sign((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]));
  };
  return d => roundPoly(insetPoly(pts, d).map((p, i) => [...p, pts[i][2] ? Math.max(1e-4, pts[i][2] - turnOf(i) * d) : 0]), 0, 5);
}

let faults = [];                   // faces whose triangles do not add up to their outline; read by buildHands

/** A flat face at z inside an outline, with an optional opening. */
function face(poly, z, hole = null, up = true) {
  const v = p => new THREE.Vector2(p[0], p[1]), all = hole ? [...poly, ...hole] : poly, P = [], N = [];
  const want = polyArea(poly) - (hole ? polyArea(hole) : 0);
  let area = 0;
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(poly.map(v), hole ? [hole.map(v)] : [])) {
    const A = all[a], B = all[b], C = all[c];
    const ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    area += Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2;
    for (const q of ccw === up ? [A, B, C] : [A, C, B]) { P.push(q[0], q[1], z); N.push(0, 0, up ? 1 : -1); }
  }
  if (Math.abs(area - want) > 0.01) faults.push(`hands: a face at z ${z.toFixed(2)} covers ${area.toFixed(2)} mm2, not ${want.toFixed(2)}`);
  return uvGeo(P, N);
}

/** A flat-topped hand with bevelled edges, from z0 to z1, and its lume lying in an opening of the frame. */
function plate(outline, z0, z1, { opening = null, bevel = BEVEL, dome = 0.2, crown = CROWN } = {}) {
  const [fall, wide] = crown, ring = outlineOf(outline), top = ring(bevel + wide), rim = z1 - fall;
  const edges = [sweep(ring, [[0, z0], [0, rim - bevel * 0.8], [bevel, rim]]), face(ring(0), z0, null, false)];
  const brow = sweep(ring, [[bevel, rim], [bevel + wide / 3, rim + fall * 5 / 9], [bevel + wide * 2 / 3, rim + fall * 8 / 9], [bevel + wide, z1]], true);
  if (!opening) return { edges, top: merge([brow, face(top, z1)]) };
  const low = z1 - SUNK, hole = outlineOf(opening);
  edges.push(sweep(hole, [[-LIP, z1], [0, z1 - LIP], [0, low - 0.02]]));
  const rise = [[-0.005, low]];                                    // a hair into the wall, so no gap shows
  for (let i = 1; i <= 5; i++) { const u = 1 - i / 5; rise.push([dome * i / 5, low + DOME * (1 - u * u)]); }
  return { edges, top: merge([brow, face(top, z1, hole(-LIP))]), lume: merge([sweep(hole, rise, true), face(hole(dome), low + DOME)]) };
}

/** Turned disc with a bevelled rim, r across its half, from z0 to z1, centred on (0, y): its edge and its flat top. */
function disc(r, z0, z1, { bevel = 0.05, y = 0, r0 = 0, segs = 72 } = {}) {
  const at = g => xform(g, { t: [0, y, 0] }).toNonIndexed();
  return {
    edges: [at(lathe([[[0, z0], [r, z0]], [[r, z0], [r, z1 - bevel * 0.8]], [[r, z1 - bevel * 0.8], [r - bevel, z1]]], { segs }))],
    top: at(lathe([[[r - bevel, z1], [r0, z1]]], { segs })),
  };
}

/** Collects a hand's pieces into one mesh for each material. */
function hand(name, F, M, pieces) {
  const g = new THREE.Group();
  g.name = name;
  const add = (list, mat, part, cast) => {
    if (!list.length) return;
    const m = new THREE.Mesh(merge(list), mat);
    m.name = `${name} ${part}`; m.castShadow = cast; m.receiveShadow = true;
    g.add(m);
  };
  add(pieces.flatMap(p => p.edges || []), F.gilt, 'edges', true);
  add(pieces.flatMap(p => p.top || []), F.handFace, 'face', true);
  add(pieces.flatMap(p => p.lume || []), M.lume, 'lume', false);
  return g;
}

/** Outline of a hand that grows out of its round hub: the shaft leaves the circle at half-width `half`. */
function withHub(right, r, half) {
  const a = Math.asin(half / r);
  const hub = arc(0, 0, r, -Math.PI / 2, Math.PI / 2 - a, 48).slice(1);
  return mirrored([[0, -r], ...hub, ...right]);
}

// The corners of the frames are a little rounded; the minute hand's point is sharp, and the hub's circle is left as it is.
const eased = (outline, corners, r) => outline.map(p => [p[0], p[1], corners.some(c => Math.abs(Math.abs(p[0]) - c[0]) < 1e-9 && Math.abs(p[1] - c[1]) < 1e-9) ? r : 0]);

function hourHand(F, M) {
  const z1 = D.hourZ, edge = scaled(HOUR.edge);
  edge[3][1] = D.hourLen;
  const outline = eased(withHub(edge, HUB.hour, edge[0][0]), edge, 0.07);
  return hand('hour hand', F, M, [plate(outline, z1 - D.handThick, z1, { opening: mirrored(scaled(HOUR.lume)) })]);
}

function minuteHand(F, M) {
  const z1 = D.minuteZ, edge = scaled(MINUTE.edge);
  edge[3][1] = D.minuteLen;
  const outline = eased(withHub(edge.slice(1), HUB.minute, edge[0][0]), edge.slice(1, 3), 0.07);
  return hand('minute hand', F, M, [plate(outline, z1 - D.handThick, z1, { opening: mirrored(scaled(MINUTE.lume)), crown: CROWN_SLIM })]);
}

function gmtHand(F, M) {
  const z1 = D.gmtZ, edge = scaled(GMT.edge);
  edge[3][1] = D.gmtLen;
  const outline = eased(withHub(edge, HUB.gmt, edge[0][0]), edge, 0.06);
  return hand('GMT hand', F, M, [plate(outline, z1 - D.handThick, z1, { opening: mirrored(scaled(GMT.lume)), dome: 0.1, crown: CROWN_SLIM })]);
}

function secondsHand(F, M) {
  const z1 = D.secondsZ, z0 = z1 - SECONDS_THICK, { half, dotY, dotR, dotLume, tailY, tailR } = SECONDS;
  // Needle in two lengths, so that it stops inside the lollipop's ring and never crosses the lume.
  const y0 = (dotY - dotR + 0.08) * K, y1 = (dotY + dotR - 0.08) * K, tail = -(tailY - tailR + 0.1) * K;
  const w = half.map(v => v * K), mid = w[1] - 0.012;
  const bar = pts => plate(mirrored(pts), z0, z1, { bevel: 0.03, crown: [0.012, 0.03] });
  const g = (r) => r * K;
  // Lollipop: a turned ring standing a hair over the needle, its lume dished inside it.
  const hi = z1 + 0.02, lo = z0 - 0.01, a = g(dotR), b = g(dotLume), low = hi - SUNK, at = q => xform(q, { t: [0, g(dotY), 0] }).toNonIndexed();
  const dome = [];
  for (let i = 0; i <= 6; i++) { const u = 1 - i / 6; dome.push([(b + 0.005) * u, low + DOME * (1 - u * u)]); }
  const dot = {
    edges: [at(lathe([[[0, lo], [a, lo]], [[a, lo], [a, hi - 0.04]], [[a, hi - 0.04], [a - 0.045, hi]], [[b + LIP, hi], [b, hi - LIP]], [[b, hi - LIP], [b, low - 0.02]]], { segs: 64 }))],
    top: at(lathe([[[a - 0.045, hi], [b + LIP, hi]]], { segs: 64 })),
    lume: at(lathe([dome], { segs: 64 })),
  };
  // Cap: a plain disc with a bevelled rim, and the pin sunk in a dark hole in the middle.
  const cap = disc(CAP, z0, D.capZ, { r0: 0.17 });
  const pin = { edges: [lathe([[[0.17, D.capZ], [0.155, D.capZ - 0.015]], [[0.095, D.capZ - 0.08], [0.095, D.capZ - 0.03], [0.07, D.capZ - 0.012], [0, D.capZ - 0.004]]], { segs: 32 }).toNonIndexed()] };
  const hand4 = hand('seconds hand', F, M, [
    bar([[w[0], tail], [w[0], 0], [w[1], 0.2], [mid, y0]]),
    bar([[mid, y1], [w[2], D.secondsLen - 0.06], [w[2] - 0.008, D.secondsLen]]),
    disc(D.secondsTail - g(tailY), z0 - 0.01, z1 + 0.02, { y: -g(tailY), segs: 56 }),
    dot, cap, pin,
  ]);
  const hole = new THREE.Mesh(lathe([[[0.155, D.capZ - 0.015], [0.155, D.capZ - 0.08]], [[0.155, D.capZ - 0.08], [0, D.capZ - 0.08]]], { segs: 32 }), M.dark);
  hole.name = 'pin hole';
  hand4.add(hole);
  return hand4;
}

/** The tubes the hubs sit on, standing still: a turned post with a groove in each gap between two hands. */
function post(F) {
  const runs = [], z0 = D.dialZ - 0.05, top = D.secondsZ - SECONDS_THICK + 0.02;
  const foot = 1.12, footTop = D.dialZ + 0.2;
  runs.push([[foot, z0], [foot, footTop - 0.05]], [[foot, footTop - 0.05], [foot - 0.05, footTop]], [[foot - 0.05, footTop], [POST + 0.16, footTop]]);
  runs.push([[POST + 0.16, footTop], [POST + 0.16, D.gmtZ - 0.05]], [[POST, D.gmtZ - 0.05], [POST, top]]);
  const m = new THREE.Mesh(lathe(runs, { segs: 64 }), F.gilt);
  m.name = 'hand post'; m.castShadow = m.receiveShadow = true;
  return m;
}

/** Heights of what was really built, outside the hubs, and its least distance from the crystal. */
function measure(group) {
  const out = { low: Infinity, high: -Infinity, reach: 0, glass: Infinity };
  group.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getY(i)), z = p.getZ(i);
      out.glass = Math.min(out.glass, glassUnder(r) - z);
      out.reach = Math.max(out.reach, r);
      if (r > HUB.hour + 0.05) { out.low = Math.min(out.low, z); out.high = Math.max(out.high, z); }
    }
  });
  return out;
}

export function buildHands({ M, F: finish, report }) {
  faults = [];
  // The faces' own gilt: softer than F.giltSoft and lifted, so the shafts stay gold on the black dial when tipped.
  const handFace = finish.giltSoft.clone();
  handFace.name = 'hand faces'; handFace.roughness = 0.5; handFace.envMapIntensity = 2.2;
  const F = { ...finish, handFace };
  const group = new THREE.Group();
  group.name = 'hands';
  const gmt = gmtHand(F, M), hour = hourHand(F, M), minute = minuteHand(F, M), seconds = secondsHand(F, M);
  group.add(gmt, hour, minute, seconds, post(F));

  // The stack, from the shapes themselves: the markers' tops, each hand over the one below, the crystal over all.
  report.warnings.push(...faults);
  let below = dialTop(D.triTip) + D.markerRise, under = 'markers';
  const air = {};
  for (const [name, h, len] of [['GMT', gmt, D.gmtLen], ['hour', hour, D.hourLen], ['minute', minute, D.minuteLen], ['seconds', seconds, D.secondsLen]]) {
    const m = measure(h);
    air[name] = [m.low - below, m.glass].map(v => +v.toFixed(3));
    if (m.low - below < AIR - 1e-6) report.warnings.push(`hands: the ${name} hand is only ${(m.low - below).toFixed(3)} above the ${under}`);
    if (m.glass < AIR) report.warnings.push(`hands: the ${name} hand is only ${m.glass.toFixed(3)} under the crystal`);
    if (Math.abs(m.reach - len) > 0.03) report.warnings.push(`hands: the ${name} hand reaches ${m.reach.toFixed(2)}, not ${len}`);
    below = m.high; under = `${name} hand`;
  }

  const turn = (h, degrees) => { h.rotation.z = -degrees * DEG; };
  const round = v => Math.round(v * 1e4) / 1e4;
  const shown = { hour: 0, minute: 0, seconds: 0, gmt: 0, air };
  report.hands = shown;

  /** Local time on the hour, minute and seconds hands; UTC on the GMT hand, once round in 24 hours with 0 h at the top. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000, m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60;
    const u = now.getUTCHours() + now.getUTCMinutes() / 60 + s / 3600;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.gmt = round(u * 15);
    shown.seconds = round(Math.floor(s * BEAT + 1e-6) / BEAT * 6);
    turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds); turn(gmt, shown.gmt);
  }

  return { group, tick, hands: { hour, minute, seconds, gmt } };
}
