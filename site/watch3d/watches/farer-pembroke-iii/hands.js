// The hands: the pointer date (an ivory needle carrying a red "A"), the navy sword hour and minute hands with their
// lume panels, the navy seconds needle with its lume disc and blue tip, and the navy pin on top of the stack.
// Every hand is drawn pointing at 12 (+Y) and turned about Z. Heights come from dims.js (each is the hand's
// underside); the outlines were measured on the maker's front render (25.6 px a mm, each hand turned upright and
// read every 0.2 mm), and where that disagrees with dims.js by more than 3 per cent the figure here is marked
// NOT IN DIMS. The time comes from the Date passed to tick(); nothing here moves by dt.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, arc, roundPoly, insetPoly, polyArea, merge, xform } from '../../kit/geo.js';
import { D, ringZ, dateAngle } from './dims.js';

const BEAT = 8;            // SW221, 28,800 an hour: eight steps of the seconds hand a second
const EASE = 0.035;        // the lacquer's rounded top edge on the hour and minute hands
const LUME_DOWN = 0.02;    // the lume panels lie this far below the frame's top
const STEM = 0.28;         // half-width of the hour and minute hands' stems (0.56 across on the render)

// NOT IN DIMS: the hour hand's tip is at 9.28 from the centre on the render (it touches the 0 of the 10); D.hourLen
// is 8.9, 4.5% short.
const HOUR_LEN = 9.3;
// NOT IN DIMS: both hands WIDEN from the shoulders to the corners below the point (they are not parallel). Hour:
// 1.24 across at the shoulders to 1.69 at 7.07 (D.hourW 1.43 is its mean). Minute: 1.25 to 1.66 at 11.44
// (D.minuteW is 1.24, the width at its root only).
// Right-hand edge of each hand from the hub outward, [x, y, corner radius]; the left edge is its mirror image.
const HOUR = {
  edge: [[STEM, 0.3, 0], [STEM, 1.75, 0.14], [0.622, 2.12, 0.05], [0.843, 7.07, 0.05], [0.2, 7.82, 0.25], [0.058, HOUR_LEN, 0.05]],
  panel: [[0, 2.34], [0.36, 2.65], [0.53, 6.93], [0, 7.52]],
  hubR: 1.22,              // NOT IN DIMS: the hour and minute hubs show as a ring 2.44 across round the seconds hub
};
const MINUTE = {
  edge: [[STEM, 0.3, 0], [STEM, 1.75, 0.14], [0.624, 2.15, 0.05], [0.83, 11.44, 0.05], [0.19, 12.26, 0.25], [0.058, D.minuteLen, 0.05]],
  panel: [[0, 2.43], [0.34, 2.72], [0.53, 11.3], [0, 11.9]],
  hubR: 1.2,
};
const SECONDS = {
  ringOuter: 0.81,         // NOT IN DIMS: the ring is 1.62 to 1.66 across on the render (D.lolliOuter 0.7)
  ringInner: 0.57,         // NOT IN DIMS: its lume disc 1.12 to 1.17 across (D.lolliInner 0.45)
  tail: 3.73,              // NOT IN DIMS: the counterweight's blunt end is 3.73 from the centre (D.secondsTail 3.3)
  tailW: 0.9,              // NOT IN DIMS: and 0.9 wide (0.75 in the brief), 0.4 where it leaves the hub
  blue: 1.85,              // NOT IN DIMS: the blue paint is 1.84 to 1.9 long on the render (D.secondsBlue 1.7)
  // half-width of the needle by distance from the centre
  needle: [[1.0, 0.2], [2, 0.2], [4, 0.18], [6, 0.165], [8, 0.15]],
  fine: [0.12, 0.105],     // beyond the ring: at the ring, and at the tip
};
const DATE = {
  // NOT IN DIMS: the A on the render runs from 12.26 to 14.64 from the centre and is 2.56 across its feet
  // (D.dateApexR 11.9, D.dateFeetR 14.0, D.dateTipW 2.2: 12% shorter and 15% narrower). The feet here stop at 14.36,
  // the furthest the A's flat underside clears the foot of the sloped ring by 0.05 (the dial's edge is D.dialR).
  apex: 12.1, feet: 14.36, wide: 2.5,
  blunt: 0.1,              // half-width of the A's cut-off point
  leg: 0.44,               // width of a leg, measured across the A: the same from its point to its feet
  // The crossbar, as fractions of the A's height from its point: the flat side of the triangular counter below it
  // (its middle, which dips a little, and its ends), and the shallow chevron above it, between the feet (its
  // middle, and where it meets the legs).
  counter: [0.55, 0.575],
  notch: [0.723, 0.81],
  needle: 0.09,            // half-width of the ivory needle
};
const PIN_R = 0.38;        // the navy pin, 0.76 across on the render, with a dimple 0.18 across

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
};

/** A closed outline from its right-hand edge, listed from the hub to the tip: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => p.slice());
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], ...right[i].slice(1)]);
  return out;
}

/** A closed polygon without repeated points, anticlockwise (or clockwise when ccw is false). */
function wound(poly, ccw) {
  const out = [];
  for (const p of poly) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-5) out.push([p[0], p[1]]);
  }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= 1e-5) out.pop();
  if ((polyArea(out) > 0) !== ccw) out.reverse();
  return out;
}

/** Extra points a little way in from both ends of every long edge, so a corner's normal does not shade along the whole edge. */
function densify(poly, d) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    out.push(a);
    if (l > 4 * d) for (const t of [d / l, 1 - d / l]) out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/** For each point of a closed loop: the unit normal to the right of travel, and the mitre that keeps an inset parallel. */
function loopNormals(poly) {
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n], p = poly[i], b = poly[(i + 1) % n];
    let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
    ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    let nx = uy + vy, ny = -(ux + vx);
    const l = Math.hypot(nx, ny) || 1;
    nx /= l; ny /= l;
    out.push([nx, ny, 1 / Math.max(0.5, nx * uy - ny * ux)]);
  }
  return out;
}

/**
 * A lacquered plate from z0 to z1: an outline with windows, its top edges rounded over by `ease` with true normals
 * (so the lacquer takes a highlight along every edge), flat on top, closed underneath.
 *   through  the windows go right through (an open letter); otherwise their walls stop at `floor`, where a panel lies
 */
function plate(outline, windows, z0, z1, ease, { floor = z0, through = false, steps = 3 } = {}) {
  const P = [], N = [], U = [], I = [];
  const add = (x, y, z, nx, ny, nz) => { P.push(x, y, z); N.push(nx, ny, nz); U.push(x, y); return P.length / 3 - 1; };
  const wall = (poly, ccw, zb) => {
    const pts = densify(wound(poly, ccw), 0.05), nor = loopNormals(pts), n = pts.length, rows = [];
    const row = (inset, z, c, s) => rows.push(pts.map((p, i) => add(p[0] - nor[i][0] * nor[i][2] * inset, p[1] - nor[i][1] * nor[i][2] * inset, z, nor[i][0] * c, nor[i][1] * c, s)));
    row(0, zb, 1, 0);
    for (let k = 0; k <= steps; k++) { const f = (Math.PI / 2) * k / steps; row(ease * (1 - Math.cos(f)), z1 - ease + ease * Math.sin(f), Math.cos(f), Math.sin(f)); }
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) {
      const a = rows[r][i], b = rows[r][(i + 1) % n], c = rows[r + 1][(i + 1) % n], d = rows[r + 1][i];
      I.push(a, b, c, a, c, d);
    }
    const top = rows[rows.length - 1];
    return { base: pts, idx: top, top: top.map(k => [P[k * 3], P[k * 3 + 1]]) };
  };
  const v2 = p => new THREE.Vector2(p[0], p[1]);
  /** Triangles of a face with holes, as indices into `idx`, facing up or down. */
  const cap = (loops, idx, up) => {
    const flat = loops.flat();
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(loops[0].map(v2), loops.slice(1).map(l => l.map(v2)))) {
      const A = flat[a], B = flat[b], C = flat[c];
      const ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      if (ccw === up) I.push(idx[a], idx[b], idx[c]); else I.push(idx[a], idx[c], idx[b]);
    }
  };
  const out = wall(outline, true, z0);
  const holes = windows.map(w => wall(w, false, through ? z0 : floor));
  cap([out.top, ...holes.map(h => h.top)], [...out.idx, ...holes.flatMap(h => h.idx)], true);
  const under = [out.base, ...(through ? holes.map(h => h.base) : [])];
  cap(under, under.flat().map(p => add(p[0], p[1], z0, 0, 0, -1)), false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

/** A flat face at z, facing up: a panel of lume lying in its window. */
function face(poly, z) {
  const pts = wound(poly, true), P = [], N = [], U = [], I = [];
  for (const p of pts) { P.push(p[0], p[1], z); N.push(0, 0, 1); U.push(p[0], p[1]); }
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), [])) {
    const A = pts[a], B = pts[b], C = pts[c];
    if ((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0) I.push(a, b, c); else I.push(a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

/**
 * A turned disc from z0 to z1 with a rounded top edge, centred on (0, y); with pipeR, a pipe below it down to pipeZ
 * (the tube a hand is pressed on by), and with holeR, an open middle whose wall goes down to holeZ.
 */
function disc(r, z0, z1, { c = 0.03, y = 0, segs = 64, pipeR = 0, pipeZ = z0, holeR = 0, holeZ = z0 } = {}) {
  const runs = [];
  if (pipeR) runs.push([[pipeR, pipeZ], [pipeR, z0]]);
  runs.push([[pipeR, z0], [r, z0]]);
  runs.push([[r, z0], ...arc(r - c, z1 - c, c, 0, Math.PI / 2, 4)]);
  if (holeR) {
    runs.push([[r - c, z1], [holeR + c, z1]]);
    runs.push([...arc(holeR + c, z1 - c, c, Math.PI / 2, Math.PI, 4), [holeR, holeZ]]);
  } else runs.push([[r - c, z1], [0, z1]]);
  const g = lathe(runs, { segs });
  return y ? xform(g, { t: [0, y, 0] }) : g;
}

/** An hour or minute hand: the navy frame and hub as one mesh, the lume panel as another. */
function sword(name, S, z0, F) {
  const g = new THREE.Group();
  g.name = name;
  const z1 = z0 + D.handThick;
  const window = roundPoly(mirrored(S.panel), 0.04, 4);
  const frame = plate(roundPoly(mirrored(S.edge), 0, 6), [window], z0, z1, EASE, { floor: z1 - 0.06 });
  const hub = disc(S.hubR, z0 - 0.03, z1 + 0.04, { c: 0.04, pipeR: S.pipeR, pipeZ: S.pipeZ });
  g.add(mesh(merge([frame, hub]), F.navyHand, `${name} frame`));
  // the panel reaches a little under the frame all round, so no line of light shows at its edge
  g.add(mesh(face(insetPoly(wound(window, true), -0.03), z1 - LUME_DOWN), F.handLume, `${name} lume`, false));
  return g;
}

function secondsHand(F) {
  const g = new THREE.Group();
  g.name = 'seconds hand';
  const z0 = D.secondsZ, z1 = z0 + D.secondsThick;
  const { ringOuter, ringInner, tail, tailW, needle, fine } = SECONDS;
  const y0 = D.lolliR - ringOuter + 0.1, y1 = D.lolliR + ringOuter - 0.1, blue = D.secondsLen - SECONDS.blue;
  // The counterweight and the needle as far as the ring; the needle from the ring towards the tip, ending a little
  // way inside the blue paint.
  const inner = mirrored([[tailW / 2, -tail, 0.04], [0.2, -1.0, 0], ...needle.map(p => [p[1], p[0], 0]), [0.125, y0, 0]]);
  const outer = [[-fine[0], y1], [fine[0], y1], [fine[1], blue + 0.25], [-fine[1], blue + 0.25]];
  const navy = [
    plate(roundPoly(inner, 0, 4), [], z0, z1, 0.025),
    plate(outer, [], z0, z1, 0.025),
    // the ring: a turned band round the lume disc, closed underneath
    // (a hair thicker than the needle that runs into it, so their faces never share a plane)
    disc(ringOuter, z0 - 0.01, z1 + 0.02, { c: 0.03, y: D.lolliR, segs: 56, holeR: ringInner, holeZ: z1 - 0.04 }),
    disc(D.hubR, z0 - 0.03, z1 + 0.03, { c: 0.035, pipeR: 0.34, pipeZ: D.minuteZ + D.handThick + 0.02 }),
  ];
  g.add(mesh(merge(navy), F.navyHand, 'seconds hand needle'));
  // The blue tip: a coat of paint round the needle's end, 0.02 thicker than the needle on every side.
  const w = fine[1] + 0.02;
  g.add(mesh(plate(roundPoly([[-w, blue, 0], [w, blue, 0], [w, D.secondsLen, 0.045], [-w, D.secondsLen, 0.045]], 0, 4), [], z0 - 0.01, z1 + 0.02, 0.03), F.tipBlue, 'seconds hand blue tip'));
  // The lume disc lies in the ring a hair below its top, its edge tucked under the ring's inner wall.
  const lume = lathe([[[ringInner + 0.03, z1], [0, z1]]], { segs: 48 });
  g.add(mesh(xform(lume, { t: [0, D.lolliR, 0] }), F.discLume, 'seconds hand lume', false));
  return g;
}

/** The A's outline and its counter, the point towards the centre. */
function letterA() {
  const { apex, feet, wide, blunt, leg, notch, counter } = DATE, h = feet - apex, half = wide / 2;
  const slope = (half - blunt) / h;                        // of a leg's outer edge
  const inner = f => blunt + slope * f * h - leg;          // a leg's inner edge, parallel to it
  const y = f => apex + f * h;
  const outline = [
    [-blunt, apex], [blunt, apex], [half, feet], [half - leg, feet], [inner(notch[1]), y(notch[1])], [0, y(notch[0])],
    [-inner(notch[1]), y(notch[1])], [-(half - leg), feet], [-half, feet],
  ];
  const hole = [[0, apex + (leg - blunt) / slope], [inner(counter[1]), y(counter[1])], [0, y(counter[0])], [-inner(counter[1]), y(counter[1])]];
  return { outline: roundPoly(outline, 0.05, 4), hole: roundPoly(hole, 0.025, 3) };
}

function dateHand(F, A) {
  const g = new THREE.Group();
  g.name = 'date hand';
  const z0 = D.dateZ, z1 = z0 + D.dateThick, n = DATE.needle;
  // The needle starts under the washer's top and ends inside the A, a hair thinner than either. Its top is rounded
  // right over, like a wire: it is the dial's own colour, and shows only by the light and shade along its sides.
  const needle = plate([[-n, D.dateHubR - 0.4], [n, D.dateHubR - 0.4], [n, DATE.apex + 0.3], [-n, DATE.apex + 0.3]], [], z0 + 0.005, z1 - 0.01, 0.06, { steps: 4 });
  const washer = disc(D.dateHubR, z0, z1, { c: 0.035, segs: 72, pipeR: 0.6, pipeZ: D.dialZ - 0.05 });
  g.add(mesh(merge([needle, washer]), F.ivoryHand, 'date hand needle'));
  g.add(mesh(plate(A.outline, [A.hole], z0, z0 + D.dateTipThick, 0.035, { through: true }), F.tipRed, 'date hand A'));
  return g;
}

function centrePin(F, M) {
  const g = new THREE.Group();
  g.name = 'centre pin';
  const z0 = D.secondsZ + D.secondsThick, z1 = D.capZ;
  // a low navy boss with a rounded shoulder and a dimple in its top
  const pin = lathe([
    [[PIN_R, z0], [PIN_R, z1 - 0.06], [PIN_R - 0.012, z1 - 0.03], [PIN_R - 0.045, z1 - 0.008], [PIN_R - 0.1, z1]],
    [[PIN_R - 0.1, z1], [0.12, z1]],
    [[0.12, z1], [0.105, z1 - 0.012], [0.085, z1 - 0.045], [0.04, z1 - 0.07], [0, z1 - 0.075]],
  ], { segs: 48 });
  g.add(mesh(pin, F.navyHand, 'centre pin top'));
  // the arbor the stack turns on, from the dial up into the pin: steel, seen only edge-on between the hubs
  g.add(mesh(lathe([[[0.26, D.dialZ - 0.05], [0.26, z1 - 0.1]]], { segs: 24 }), M.satin, 'centre pin arbor'));
  return g;
}

export async function buildHands({ M, F, renderer, frozen, report }) {
  void renderer; void frozen;
  const warn = msg => report.warnings.push(`hands: ${msg}`);
  const group = new THREE.Group();
  group.name = 'hands';

  // Each hand's hub stands on a pipe that reaches down to the hand below, as the hands are pressed on their tubes.
  const A = letterA();
  const date = dateHand(F, A);
  const hour = sword('hour hand', { ...HOUR, pipeR: 0.52, pipeZ: D.dateZ + D.dateThick - 0.02 }, D.hourZ, F);
  const minute = sword('minute hand', { ...MINUTE, pipeR: 0.42, pipeZ: D.hourZ + D.handThick + 0.02 }, D.minuteZ, F);
  const seconds = secondsHand(F);
  const pin = centrePin(F, M);
  group.add(hour, minute, seconds, pin);
  // The date hand is not one of 'hands'. The flat dial (watch3d/flat.js) and its still take each child of 'hands' as
  // a hand that turns steadily with the time; this one jumps once a day. Outside the group it is baked into the flat
  // dial's base, as a date disc is, and baked again when the day changes. It is the lowest hand, so nothing is lost.
  const below = new THREE.Group();
  below.name = 'date pointer';
  below.add(date);

  // ----------------------------------------------------------------------------------------------- checks
  // The stack, from the dial up: each hand's underside (its hub's, which is lower) and its top.
  const stack = [
    ['the dial', D.dialZ, D.dialZ],
    ['the date hand', D.dateZ, D.dateZ + D.dateTipThick],
    ['the hour hand', D.hourZ - 0.03, D.hourZ + D.handThick + 0.04],
    ['the minute hand', D.minuteZ - 0.03, D.minuteZ + D.handThick + 0.04],
    ['the seconds hand', D.secondsZ - 0.03, D.secondsZ + D.secondsThick + 0.03],
  ];
  for (let i = 1; i < stack.length; i++) {
    const air = stack[i][1] - stack[i - 1][2];
    if (air < 0.1 - 1e-9) warn(`only ${air.toFixed(2)} mm of air between ${stack[i - 1][0]} and ${stack[i][0]}`);
  }
  if (D.capZ < stack[4][2] - 1e-9) warn('the centre pin does not stand above the seconds hand');
  if (D.glassUnder - D.capZ < 0.2 - 1e-9) warn(`only ${(D.glassUnder - D.capZ).toFixed(2)} mm between the centre pin and the crystal`);
  // The A's flat underside over the foot of the sloped date ring.
  let ringAir = Infinity;
  for (const p of A.outline) ringAir = Math.min(ringAir, D.dateZ - ringZ(Math.hypot(p[0], p[1])));
  if (ringAir < 0.03) warn(`the date hand's A clears the sloped ring by only ${ringAir.toFixed(3)} mm`);
  if (D.minuteLen >= D.dialR || D.secondsLen >= D.dialR) warn('a hand reaches the sloped ring');
  if (HOUR_LEN >= D.numeralR) warn('the hour hand covers the numerals\' centres');
  // Every part of the stack is inside its own height band (a hand passing through another would show here).
  group.updateMatrixWorld(true);
  below.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const bands = [[date, D.dialZ - 0.06, stack[1][2]], [hour, D.dateZ + D.dateThick - 0.03, stack[2][2]], [minute, stack[2][2] - 0.03, stack[3][2]], [seconds, stack[3][2] - 0.03, stack[4][2]]];
  for (const [hand, lo, hi] of bands) {
    box.setFromObject(hand);
    if (box.min.z < lo - 1e-4 || box.max.z > hi + 1e-4) warn(`${hand.name} runs from z ${box.min.z.toFixed(3)} to ${box.max.z.toFixed(3)}, outside ${lo.toFixed(3)} to ${hi.toFixed(3)}`);
  }
  box.setFromObject(pin);
  if (Math.abs(box.max.z - D.capZ) > 1e-4) warn(`the centre pin's top is at ${box.max.z.toFixed(3)}, not ${D.capZ}`);
  for (const [hand, len] of [[hour, HOUR_LEN], [minute, D.minuteLen], [seconds, D.secondsLen], [date, DATE.feet]]) {
    box.setFromObject(hand);
    if (Math.abs(box.max.y - len) > 0.01) warn(`${hand.name} ends at ${box.max.y.toFixed(3)}, not ${len}`);
  }
  // Only the panels and the disc glow, each its own mesh.
  const lume = [];
  let triangles = 0;
  for (const g of [below, group]) g.traverse(o => {
    if (!o.isMesh) return;
    triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    if (o.material.userData && o.material.userData.lume) lume.push(o.name);
  });
  if (lume.join() !== 'hour hand lume,minute hand lume,seconds hand lume') warn(`the glowing meshes are ${lume.join(', ') || 'none'}`);

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;
  const round = (v) => Math.round(v * 1e4) / 1e4;
  const shown = { hour: 0, minute: 0, seconds: 0, date: 0, triangles: Math.round(triangles), ringAir: +ringAir.toFixed(3), lume };
  report.hands = shown;

  /**
   * Local time: the hour and minute hands move smoothly, the seconds hand in eight steps a second, and the date
   * hand points at the day of the month, jumping at midnight. All of it is read from the Date, so a pinned time
   * stands still.
   */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(step(s) * 6); shown.date = round(dateAngle(now.getDate()));
    turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds); turn(date, shown.date);
  }

  return { group, below, tick, hands: { date, hour, minute, seconds } };
}
