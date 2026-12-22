// The folding clasp of the SeaQ, closed: a bowed brushed cover with the polished double-G plaque and a pusher on each
// side; on the wrist side the folding blade with its winged latch over the toothed rack of the eight-step adjuster;
// toward 6 o'clock the two arms that take the bracelet's last pin.
//
// It is drawn straightened out: x across, s along the band toward 12 o'clock, h away from the wrist, h = 0 on the pin
// line. bend() rolls that onto the clasp's own arc (BAND.claspR), the one band.js puts the last pins on.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, outerBow } from './band.js';
import { doubleG } from './logo.js';
import { Soup, sheet, wall, edgeSteps, plate, bar, box, screw, circle, dense, roundPoly, triangles, meshes } from './bracelet.js';

const STEP = 2.5;                    // long faces are cut this often, so that they follow the bow

export async function buildClasp({ M = {}, F = {}, report } = {}) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const o = BAND, { L } = solveBand();
  if (!L) return { group };
  const warn = (t) => { if (report) (report.warnings = report.warnings || []).push(`clasp: ${t}`); };
  group.position.set(0, L.seam[0], L.seam[1]);

  const S = { brushed: new Soup(), polished: new Soup(), satin: new Soup(), shadow: new Soup(), grain: new Soup(), plaque: new Soup() };
  const E = o.claspLen / 2, X = o.widthClasp / 2, t = o.thickness / 2, xc = o.centreClasp / 2;

  /** Straight clasp to place: rolled on the arc, then turned over, since the clasp faces away from the dial. side = -1 mirrors. */
  const bend = (side) => (p, n) => {
    const a = p[1] / o.claspR, c = Math.cos(a), s = Math.sin(a), r = o.claspR + p[2];
    return [[-p[0] * side, r * s, o.claspR - r * c], [-n[0] * side, n[1] * c + n[2] * s, n[1] * s - n[2] * c]];
  };
  const T = bend(1), both = [bend(1), bend(-1)];
  const cuts = []; for (let s = -E - 5; s < E; s += STEP) cuts.push(s);
  const rect = (x0, x1, s0, s1) => [[x0, s0], [x1, s0], [x1, s1], [x0, s1]];
  const soft = (x0, x1, s0, s1, r) => dense(roundPoly(rect(x0, x1, s0, s1), r, 5), STEP);
  const deep = (h) => Math.max(0.22, Math.min(1, 0.92 - 0.24 * (h + t)));     // less light the further in from the wrist
  const inside = (h) => ({ grey: () => deep(h), sideGrey: (x, s, z = h) => deep(z) * 0.8, cuts });
  const dark = { skin: () => S.shadow, end0: S.shadow, end1: S.shadow };

  // -------------------------------------------------------------- the cover: one skin from rail to rail
  const top = t + 0.9, under = t + 0.06, foot = -t;      // the links stand 0.9 lower than the cover
  const RIM = 0.5, FOOT = 0.18, END = 0.28;              // rounding of the long edges, of the rails' feet; bevel of the ends
  const pushS = E - 4.5, pushL = 4.6, slotTop = 0.1;     // pushers: middle, length, and how far up their slots go
  const skin = [];
  for (let k = 0; k <= 3; k++) { const a = Math.PI / 2 * (k / 3 - 1); skin.push([X - FOOT + FOOT * Math.cos(a), foot + FOOT + FOOT * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  skin.push([X, slotTop, 1, 0]);
  for (let k = 0; k <= 5; k++) { const a = Math.PI / 2 * k / 5; skin.push([X - RIM + RIM * Math.cos(a), top - RIM + RIM * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const stations = [-E + END, ...cuts.filter(s => s > -E + 1 && s < E - 1), E - END, pushS - pushL / 2 + 0.25, pushS + pushL / 2 - 0.25].sort((a, b) => a - b);
  const along = [0]; for (let j = 1; j < skin.length; j++) along.push(along[j - 1] + Math.hypot(skin[j][0] - skin[j - 1][0], skin[j][1] - skin[j - 1][1]));
  const ring = (j, s, d, lean) => { const [x, h, nx, nh] = skin[j], c = Math.cos(lean);
    return { p: [x - nx * d, s, h - nh * d], n: [nx * c, Math.sin(lean), nh * c], t: [s / 9, along[j] / 9], g: 1 }; };
  for (const Ts of both) {
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i], slot = Math.abs((a + b) / 2 - pushS) < pushL / 2 - 0.25;
      for (let j = 1; j < skin.length; j++) if (!slot || j > 4) S.brushed.quad(Ts, ring(j - 1, a, 0, 0), ring(j, a, 0, 0), ring(j, b, 0, 0), ring(j - 1, b, 0, 0));
    }
    for (const e of [-1, 1]) {
      const A = Math.PI / 4 * e, s0 = e * (E - END), s1 = e * E;
      for (let j = 1; j < skin.length; j++) S.polished.quad(Ts, ring(j - 1, s0, 0, A), ring(j, s0, 0, A), ring(j, s1, END, A), ring(j - 1, s1, END, A));
      const c = Math.SQRT1_2, P = (x, s, h) => ({ p: [x, s, h], n: [0, c * e, c], t: [x / 9, s / 9], g: 1 });
      S.polished.quad(Ts, P(0, s0, top), P(X - RIM, s0, top), P(X - RIM, s1, top - END), P(0, s1, top - END));
      // the end face, open in the middle where the bracelet runs in
      const xi = e > 0 ? X - 3 : X - 0.95;
      const face = [[xi, foot + END], ...skin.map(([x, h, nx, nh]) => [x - nx * END, h - nh * END]), [0, top - END], [0, under], [xi, under]];
      for (const tri of triangles(face, [])) S.brushed.tri(Ts, ...tri.map(([x, h]) => ({ p: [x, s1, h], n: [0, e, 0], t: [x / 9, h / 9], g: h < t ? 0.55 : 0.95 })));
    }
  }
  const PW = 5.3, PL = 3.7, plaque = (d) => soft(-PW - d, PW + d, -PL - d, PL + d, 1.05 + d);
  const xt = X - RIM, st = E - END;
  sheet(T, S.brushed, rect(-xt, xt, -st, st), [plaque(0.08)], top, { cuts });
  wall(T, S.shadow, plaque(0.08), [[{ d: 0, z: top - 0.3, a: 0 }, { d: 0, z: top, a: 0 }]], { hole: true });

  // -------------------------------------------------------------- the plaque
  const G = doubleG(4.26).map(l => dense(l, STEP)), sunk = top - 0.17;
  plate(T, { face: S.plaque }, plaque(0), G, sunk, top + 0.03, { r: 0.06, n: 2, cuts, sideGrey: () => 0.5 });
  for (const l of G) sheet(T, S.grain, l, [], sunk + 0.02, { cuts, grey: () => 0.42 });

  // -------------------------------------------------------------- the inside of the cover, with a recess in its floor
  const xi = X - 3, wide = X - 0.95, scoopS = -E * 0.34, inner = E - 3.3, floor = t - 0.15;
  const recess = soft(-xi + 0.7, xi - 0.7, 1.2, inner - 3.2, 1.6);
  sheet(T, S.satin, rect(-wide - 0.1, wide + 0.1, -E + 0.2, inner), [recess], floor, { up: -1, cuts, grey: (x, s) => 0.42 + 0.16 * Math.min(1, Math.abs(x) / 6) });
  wall(T, S.satin, recess, [[{ d: 0, z: under, a: 0 }, { d: 0, z: floor, a: 0 }]], { hole: true, up: -1, grey: () => 0.25 });
  sheet(T, S.satin, rect(-xi, xi, 0.5, inner), [], under, { up: -1, cuts, grey: () => 0.34 });
  sheet(T, S.shadow, rect(-xi - 0.1, xi + 0.1, inner - 0.1, E - 0.04), [], under, { up: -1, cuts });
  bar(T, box(inner - 0.02, inner, floor, under), -xi, xi, { skin: () => S.shadow });

  // -------------------------------------------------------------- rails, corner plates, pushers
  const pinS = 1.7, plateX0 = xi - 0.8, plateX1 = X - 1.1, plateL = 3.0, slot = [pushS - pushL / 2 + 0.25, pushS + pushL / 2 - 0.25];
  const xf = X - FOOT;
  const round = (cx, cs, r, a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cs + r * Math.sin(a)]; });
  const rail = dense([[xf, -E + END], [xf, slot[0]], [X - 1.7, slot[0]], [X - 1.7, slot[1]], [xf, slot[1]], [xf, E - END], [xi, E - END],
    // room for the corner plate and its screw
    [xi, pinS + 1.25], [X - 1.4, pinS + 1.25], [X - 1.4, pinS - 1.25], [xi, pinS - 1.25],
    ...round(xi + 0.6, scoopS + 0.6, 0.6, Math.PI, Math.PI * 1.5), ...round(wide - 1.4, scoopS - 1.4, 1.4, Math.PI / 2, 0), [wide, -E + END]], STEP);
  const holeAt = [(plateX0 + plateX1) / 2 + 0.1, pinS];
  const plug = (d) => soft(plateX0 - d, plateX1 + d, pinS - plateL / 2 - d, pinS + plateL / 2 + d, 0.6 + d);
  const cap = dense(roundPoly([[X - 0.5, pushS - pushL / 2, 0.05], [X + 0.35, pushS - pushL / 2, 0.3],
    ...Array.from({ length: 9 }, (_, i) => { const k = i / 4 - 1; return [X + 1.1 - 0.42 * k * k, pushS + k * (pushL / 2 - 0.35), 0]; }),
    [X + 0.35, pushS + pushL / 2, 0.3], [X - 0.5, pushS + pushL / 2, 0.05]], 0, 4), STEP);
  for (const Ts of both) {
    const nearCap = (x, s) => (x > X - 2 && Math.abs(s - pushS) < pushL / 2 + 0.3 ? 0.8 : 1);
    sheet(Ts, S.brushed, rail, [], foot, { up: -1, cuts, grey: nearCap });
    wall(Ts, S.brushed, rail, [[{ d: 0, z: under, a: 0 }, { d: 0, z: 0, a: 0 }], [{ d: 0, z: 0, a: 0 }, { d: 0, z: foot, a: 0 }]],
      { up: -1, grey: (x, s, h) => deep(h) * 0.85, only: (p, q) => !(Math.abs(p[0] - xf) < 1e-6 && Math.abs(q[0] - xf) < 1e-6) });
    // the slot's roof, the pusher's stem in it, and the pusher
    sheet(Ts, S.shadow, rect(X - 1.7, X - 0.02, ...slot), [], slotTop, { up: -1 });
    const Tx = (p, n) => Ts([p[2], p[0], p[1]], [n[2], n[0], n[1]]);
    wall(Tx, S.polished, circle(pushS, -0.72, 0.46, 16), [[{ d: 0, z: X - 1.75, a: 0 }, { d: 0, z: X - 0.4, a: 0 }]], { grey: () => 0.6 });
    plate(Ts, { face: S.brushed, side: S.polished, edge: S.polished }, cap, [], -0.4, foot + 0.12, { r: 0.16, n: 3 });
    plate(Ts, { face: S.polished }, cap, [], -0.4, 0.95, { r: 0.45, n: 5 });
    // the corner plate over the end of the cross bar, a hairline round it, its screw
    sheet(Ts, S.shadow, plug(0.06), [circle(...holeAt, 0.95, 24)], foot - 0.02, { up: -1 });
    plate(Ts, { face: S.brushed }, plug(0), [circle(...holeAt, 0.84, 24)], foot + 0.55, foot - 0.07, { r: 0.07, n: 2, dv: 0.37, sideGrey: () => 0.7 });
    screw(Ts, S, ...holeAt, foot - 0.07, -1, { r: 0.8, collar: false, slot: 0.12, turn: 0.75 });
  }

  // -------------------------------------------------------------- cross bar with its two pin marks
  const crossH = -0.82, marks = [-1, 1].map(k => circle(k * (xi - 1.35), pinS, 0.52, 20));
  plate(T, { face: S.satin }, soft(-xi - 0.2, xi + 0.2, pinS - 0.95, pinS + 0.95, 0.12), marks, 0.3, crossH, { r: 0.08, n: 2, ...inside(crossH) });
  for (const m of [-1, 1]) {
    sheet(T, S.shadow, circle(m * (xi - 1.35), pinS, 0.54, 20), [], crossH + 0.12, { up: -1 });
    plate(T, { face: S.satin }, circle(m * (xi - 1.35), pinS, 0.44, 20), [], crossH + 0.12, crossH - 0.01, { ...inside(crossH) });
  }

  // -------------------------------------------------------------- the carriage: frame, eight-step rack, arms with hooks
  const c0 = -E - 0.08, c1 = -E + 3.0, rack0 = c1 + 2.1, pitch = 0.78, rackL = 8 * pitch;
  const frame = soft(-4.75, 4.75, c1 - 0.3, rack0 + rackL + 0.9, 0.9);
  plate(T, { face: S.satin }, frame, [soft(-3.75, 3.75, rack0 - 0.7, rack0 + rackL + 0.2, 0.8)], 0.75, 0.05, { r: 0.08, n: 2, ...inside(-0.4) });
  const teeth = [[rack0 + rackL, 0.9], [rack0, 0.9]];
  for (let k = 0; k < 8; k++) teeth.push([rack0 + k * pitch + 0.03, -0.7], [rack0 + (k + 0.3) * pitch, -0.7], [rack0 + (k + 1) * pitch, -0.12]);
  bar(T, teeth, -3.2, 3.2, { r0: 0.06, skin: () => S.satin, end0: S.satin, end1: S.satin, grey: (i) => (i > 1 && (i - 2) % 3 === 2 ? 0.12 : 0.85), grey0: () => 0.6 });
  for (const Ts of both) {
    const arm = dense(roundPoly([[5.15, c1 - 0.3, 0.05], [6.3, c1 - 0.3, 0.1], [6.3, c1 + 1.1, 0.2], [5.95, c1 + 1.1, 0.05], [5.95, c1 + 0.7, 0.1], [5.8, c1 + 0.7, 0.1], [5.8, c1 + 4.2, 0.3], [5.15, c1 + 4.2, 0.1]], 0.1, 3), STEP);
    plate(Ts, { face: S.satin }, arm, [], 0.7, -0.35, { r: 0.07, n: 2, ...inside(-0.6) });
  }

  // the clasp's end piece: a bar inside the cover's edge, a polished nose, and the two arms for the last pin
  const lastS = -(E + o.claspOut), tip = lastS - o.pinA + t;       // middle of the arms' round ends
  const flat = (s0, s1, h0, h1, r) => dense(roundPoly([[s0, h0], [s1, h0], [s1, h1], [s0, h1]], r, 3), STEP);
  bar(T, flat(c0, c1, foot, floor - 0.02, 0.14), -wide + 0.12, wide - 0.12, { r0: 0.1, skin: () => S.brushed, end0: S.brushed, end1: S.brushed, grey: (i) => 0.9, grey0: () => 0.4 });
  plate(T, { face: S.brushed }, soft(-4.5, 4.5, c1 - 0.4, c1 + 0.55, 0.15), [], floor, foot + 0.75, { r: 0.1, n: 2, ...inside(-0.7) });
  const nose = [], noseR = 1.6, noseC = lastS + t + 0.12 + noseR;
  for (let i = 0; i <= 18; i++) { const a = Math.PI / 2 + Math.PI * i / 18; nose.push([noseC + noseR * Math.cos(a), noseR * Math.sin(a)]); }
  nose.push([c0 + 0.6, -noseR], [c0 + 0.6, noseR]);
  bar(T, nose, -xc + 0.06, xc - 0.06, { r0: 0.1, skin: (i) => (i > 13 ? S.brushed : S.polished), grey: (i) => (i > 7 && i < 14 ? 0.45 : 1), end0: S.brushed, end1: S.brushed, grey0: () => 0.3 });
  const arm = [];
  for (let i = 0; i <= 18; i++) { const a = Math.PI / 2 + Math.PI * i / 18; arm.push([tip + t * Math.cos(a), t * Math.sin(a)]); }
  arm.push(...round(c0 - 0.25, -t + 0.25, 0.25, -Math.PI / 2, 0, 3), ...round(c0 - 0.25, t - 0.25, 0.25, 0, Math.PI / 2, 3));
  const eye = circle(lastS, 0, 0.62, 24);
  for (const Ts of both) {
    bar(Ts, arm, xc + o.rowGap, X, { r0: 0.13, skin: () => S.brushed, grey: (i) => (i > 5 && i < 13 ? 0.6 : 1), end0: S.brushed, end1: S.brushed, grey0: () => 0.3, grey1: () => 1, holes1: [eye] });
    const Tx = (p, n) => Ts([p[2], p[0], p[1]], [n[2], n[0], n[1]]);
    wall(Tx, S.brushed, eye, [[{ d: 0, z: X - 0.6, a: 0 }, { d: 0, z: X, a: 0 }]], { hole: true, grey: () => 0.3 });
    sheet(Tx, S.shadow, circle(lastS, 0, 0.64, 20), [], X - 0.5, {});
    plate(Tx, { face: S.polished }, circle(lastS, 0, 0.5, 20), [], X - 0.5, X - 0.14, { r: 0.1, n: 2 });
    // dark behind the seams: arm to nose, arm to cover, cover to the 12 o'clock links, arm to the 6 o'clock ones
    bar(Ts, box(lastS - 1.3, c0 + 0.4, -0.42, 0.42), xc - 0.3, xc + 0.4, dark);
    bar(Ts, box(c0 - 0.5, c0 + 0.6, -1.1, 1.15), xc + 0.3, wide - 0.3, dark);
    bar(Ts, box(tip - t - 1.2, tip - t + 1.1, -0.42, 0.42), xc - 0.25, X - 0.35, dark);
  }
  bar(T, [[E - 0.4, -0.55], [E + 0.65, -0.55], [E + 0.65, 0.2], [E + 0.12, 0.8], [E + 0.12, 1.5], [E - 0.4, 1.5]], -X + 0.35, X - 0.35, dark);
  bar(T, box(noseC - noseR - 0.8, noseC - noseR + 0.7, -0.42, 0.42), -xc + 0.1, xc - 0.1, dark);

  // -------------------------------------------------------------- the folding blade, over all that, level with the links
  const b0 = foot + 0.78, latchS = pushS, wing = 4;
  wall((p, n) => T([p[2], p[0], p[1]], [n[2], n[0], n[1]]), S.polished, circle(latchS, -0.62, 0.62, 20), [[{ d: 0, z: -xi - 0.1, a: 0 }, { d: 0, z: xi + 0.1, a: 0 }]], { grey: () => 0.8 });
  const head = [latchS - 3.0, latchS + 1.05], well = dense(roundPoly([[-2.9, latchS - 1.7, 0.5], [-1.0, latchS - 1.7, 0.3], [-0.75, latchS - 2.2, 0.2], [0.75, latchS - 2.2, 0.2], [1.0, latchS - 1.7, 0.3], [2.9, latchS - 1.7, 0.5],
    [2.9, latchS + 0.6, 0.45], [1.0, latchS + 0.6, 0.3], [0.7, latchS + 0.25, 0.2], [-0.7, latchS + 0.25, 0.2], [-1.0, latchS + 0.6, 0.3], [-2.9, latchS + 0.6, 0.45]], 0.3, 4), STEP);
  plate(T, { face: S.brushed }, soft(-wing, wing, ...head, 0.35), [well], 0.3, foot, { r: 0.12, n: 3, cuts, sideGrey: (x, s, h = foot) => deep(h) * 0.7, dv: 0.21 });
  sheet(T, S.shadow, rect(-3.1, 3.1, latchS - 2.4, latchS + 0.8), [], -0.1, { up: -1 });
  // the latch: two wings on a small axle, and its spring either side
  const half = [[0.42, -0.75, 0.15], [0.75, -0.2, 0.1], [2.1, -1.0, 0.25], [2.45, -0.55, 0.15], [1.5, 0.3, 0.3], [0.5, 0.42, 0.15]];
  const wings = dense(roundPoly([...half, ...half.map(([x, s, r]) => [-x, s, r]).reverse()].map(([x, s, r]) => [x, latchS - 0.7 + s, r]), 0.1, 3), STEP);
  plate(T, { face: S.polished }, wings, [], -0.7, foot + 0.2, { r: 0.09, n: 2, sideGrey: () => 0.55 });
  plate(T, { face: S.brushed, side: S.polished }, circle(0, latchS - 0.85, 0.3, 16), [], foot + 0.3, foot + 0.12, { r: 0.05, n: 2 });
  const hinge = -1.35;
  plate(T, { face: S.brushed }, dense(rect(-wing + 0.15, wing - 0.15, hinge, head[0] + 0.02), STEP), [], b0, foot + 0.03, { r: 0.1, n: 3, cuts, sideGrey: () => 0.5, dv: 0.63 });
  const knuckle = circle(hinge, foot + 0.74, 0.72, 24, 0.1);
  const roll = { r0: 0.08, skin: () => S.brushed, end0: S.brushed, end1: S.brushed, grey: (i) => (Math.sin(0.1 + i / 24 * 2 * Math.PI) > 0.3 ? 0.4 : 1), grey0: () => 0.5 };
  bar(T, knuckle, -wing + 0.15, wing - 0.15, roll);
  for (const Ts of both) bar(Ts, knuckle, wing - 0.1, xi - 0.75, roll);
  // the second leaf is a frame: the rack shows through its window
  const f0 = c1 + 0.95, f1 = hinge - 0.72, win = soft(-3.45, 3.45, rack0 - 0.35, Math.min(rack0 + rackL + 0.35, f1 - 0.9), 0.7);
  plate(T, { face: S.brushed }, soft(-xi + 0.75, xi - 0.75, f0, f1, 0.5), [win], b0, foot + 0.03, { r: 0.12, n: 3, cuts, sideGrey: (x, s, h = foot) => 0.6, dv: 0.11 });
  for (const Ts of both) plate(Ts, { face: S.brushed }, dense(rect(wing - 0.1, xi - 0.75, f1 - 0.4, hinge), 1), [], b0, foot + 0.04, { r: 0.05, n: 2, sideGrey: () => 0.6, dv: 0.11 });

  // -------------------------------------------------------------- the bracelet's ends must meet the clasp without a hole or a clash
  const endOf = (H) => { const q = H.outer[H.outer.length - 1], u = o.outerLen - t - o.pinB, h = outerBow(o.outerLen - t, o), c = Math.cos(q.h), s = Math.sin(q.h);
    const y = q.b[0] + u * c - h * s - H.seam[0], z = q.b[1] + u * s + h * c - H.seam[1];      // middle of the last link's round end
    const r = Math.hypot(y, o.claspR - z); return [r * Math.asin(y / r), r - o.claspR]; };
  if (L.halves.length === 2) {
    const [a, b] = L.halves.map(endOf), at12 = a[0] - t - E, at6 = Math.hypot(b[0] + tip, b[1]) - 2 * t;
    for (const [g, where] of [[at12, "the 12 o'clock links and the cover"], [at6, "the 6 o'clock links and the clasp's arms"]]) if (!(g > 0.02 && g < 0.45)) warn(`${where} stand ${g.toFixed(2)} apart`);
  }

  // the adjuster and the cover's floor are blasted, with no grain
  const matte = M.satin ? M.satin.clone() : undefined;
  if (matte) { matte.vertexColors = true; matte.map = matte.normalMap = null; matte.anisotropy = 0; matte.roughness = 0.46; }
  const letters = F.grain ? F.grain.clone() : undefined;      // sunk, so less light reaches it than the plaque round it
  if (letters) { letters.vertexColors = true; letters.color.set(0xacafb3); }
  // The plaque is polished, but a true mirror here shows only the page's dark or grey: softened, it stays the
  // brightest thing on the cover, as in the photographs, and the letters stand dark in it.
  const plate2 = M.polishedAO ? M.polishedAO.clone() : undefined;
  if (plate2) { plate2.roughness = 0.24; plate2.color.setScalar(1); }
  const made = meshes('clasp', [['brushed', S.brushed, M.brushedAO], ['polished', S.polished, M.polishedAO], ['plaque', S.plaque, plate2], ['inside', S.satin, matte], ['shadow', S.shadow, F.shadow], ['letters', S.grain, letters]]);
  group.add(...made);
  if (report) report.clasp = { triangles: Object.values(S).reduce((n, s) => n + s.triangles, 0), drawCalls: made.length, coverLength: o.claspLen };
  return { group, dispose: () => { for (const m of made) m.geometry.dispose(); for (const m of [matte, letters]) if (m) m.dispose(); } };
}
