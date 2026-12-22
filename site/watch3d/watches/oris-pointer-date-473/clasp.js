// The bracelet's butterfly clasp, closed, as on the maker's pictures of the 8 19 06 bracelet: the cover link A with the
// polished ORIS plate and a push-button in each flank, the other half's end B, and under them the blade frame with its two
// folded arms. From outside the closed clasp is a run of the bracelet: only the button and one straight seam tell it apart.
//
// THE CLASP'S FRAME: x across as in the watch, u along the chain with 0 at the seam between A and B, n outward (away from
// the wrist). u runs from the 12 o'clock half (negative: short link, B) to the 6 o'clock half (positive: A). The plate over
// joint -11.4 and the short link itself are bracelet.js's, and so is the plate over joint +11.4.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { BAND as B, solveBand, plateTop, topAt } from './band.js';
import { clamp, mix, span, surf, deep, darkBox, outline, hLink, plate } from './links.js';
import { filler, jointPlate, lists } from './bracelet.js';
import { orisAt, orisPath } from './emblem.js';

export const CLASP = {
  from: -(B.head - B.shortLink), to: B.head,   // [R] B is 6.4 long, A 11.4
  crown: 2.5, up: 2.02, R: 50,                 // [R] A and B together make one long gentle arch; [E] its height and radius
  plate: [-0.45, 5.75],                        // [R] the ORIS plate: fixed to A, reaching a little into B
  barA: [5.97, 8.1], barB: [-3.1, -0.66],      // [R] crossbars
  oris: 1.86,                                  // [R] cap height of the engraved name: 6.9 wide on a 9.35 plate
  button: { u: 2.45, n: -0.2, len: 4.2, high: 1.5, out: 0.85 },   // [R] oval push-button
  recess: { u: 2.72, n: 0.0, len: 5.0, high: 2.06, deep: 0.6 },   // [R] dark recess round it, wider on the far side
  pinsB: [[-1.35, -0.25, 0.42], [-4.95, -0.02, 0.48]],            // [R]
  blade: { half: 18.5, w: 7.1, rail: 2.3, thick: 1.0, top: -1.32, R: 63 },   // [R] about 37 long; [E] height, radius
  arm: { from: 1.0, w: 4.7, thick: 0.8 },      // [R] the folded arms fill the frame
  cross: { plate: 4.6, bar: 1.75, reach: 5.95 },   // [R] half lengths of the thin plate and the bar across the frame's middle, and how far the bar reaches over the rails
};
const C = CLASP, topAB = (u) => C.up - (C.R - Math.sqrt(C.R * C.R - (u - C.crown) ** 2));
export const stadium = (u, n, len, high, m = 12) => { const r = high / 2, h = len / 2 - r, P = []; for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + Math.PI * i / m; P.push([u + h + r * Math.cos(a), n + r * Math.sin(a), Math.cos(a), Math.sin(a)]); } for (let i = 0; i <= m; i++) { const a = Math.PI / 2 + Math.PI * i / m; P.push([u - h + r * Math.cos(a), n + r * Math.sin(a), Math.cos(a), Math.sin(a)]); } return P; };
/** A point of a blade: s along its arc from the middle, h above its top line. Returns [u, n, slope angle]. */
const bendOf = ({ R, top }) => (s, h) => { const f = s / R; return [(R + h) * Math.sin(f), top - R + (R + h) * Math.cos(f), f]; };

/** A strip of steel bent along the blade's arc: x0..x1 across, s0..s1 along, h0..h1 in height, all its long edges rounded by e. */
export function slab(b, x0, x1, s0, s1, h0, h1, e, list, { top = 0.3, under = 0.92, side = 0.7 } = {}) {
  const S = [], bend = bendOf(b);
  for (const [cx, ch, a0] of [[x1 - e, h0 + e, -90], [x1 - e, h1 - e, 0], [x0 + e, h1 - e, 90], [x0 + e, h0 + e, 180]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i * 22.5) * Math.PI / 180; S.push([cx + e * Math.cos(a), ch + e * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const g = (nx, nh) => (nh > 0.6 ? top : nh < -0.6 ? under : side), at = (p, s) => { const [u, n, f] = bend(s, p[1]); return [p[0], u, n, f]; };
  const ss = span(s0, s1, Math.max(2, Math.round((s1 - s0) / 1.4)));
  list.push(surf(ss.length, S.length + 1, (i, j) => { const p = S[j % S.length], [x, u, n, f] = at(p, ss[i]); return [x, u, n, p[2], p[3] * Math.sin(f), p[3] * Math.cos(f), ss[i], p[0] + p[1], g(p[2], p[3])]; }));
  for (const [s, q] of [[s0, -1], [s1, 1]]) list.push(surf(2, S.length + 1, (i, j) => { const p = i ? S[j % S.length] : [(x0 + x1) / 2, (h0 + h1) / 2], [x, u, n, f] = at(p, s); return [x, u, n, 0, q * Math.cos(f), -q * Math.sin(f), 0, 0, side * 0.8]; }));
}
/** A round bar across the clasp at arc s, height h. dome: how far its ends stand out as pin heads. */
export function rod(b, xa, xb, s, h, r, list, { dome = 0, grey = 0.8 } = {}) {
  const [u, n] = bendOf(b)(s, h), m = 22, rows = [];
  if (dome) for (let i = 4; i >= 1; i--) { const a = i * Math.PI / 8; rows.push([xa - dome * Math.sin(a), r * Math.cos(a), -Math.sin(a), Math.cos(a)]); }
  else rows.push([xa, 0.001, -1, 0], [xa, r, -1, 0]);
  rows.push([xa, r, 0, 1], [xb, r, 0, 1]);
  if (dome) for (let i = 1; i <= 4; i++) { const a = i * Math.PI / 8; rows.push([xb + dome * Math.sin(a), r * Math.cos(a), Math.sin(a), Math.cos(a)]); }
  else rows.push([xb, r, 1, 0], [xb, 0.001, 1, 0]);
  list.push(surf(rows.length, m + 1, (i, j) => { const a = 2 * Math.PI * j / m, [x, q, nx, nr] = rows[i]; return [x, u + q * Math.cos(a), n + q * Math.sin(a), nx, nr * Math.cos(a), nr * Math.sin(a), 0, 0, grey]; }));
}

/** A low block with rounded corners and a rounded rim on the blade's wrist side: half long along it, wide across, high. */
function pad(b, long, wide, high, corner, list) {
  const P = [], bend = bendOf(b), e = 0.22;
  for (const [s, x, a0] of [[long - corner, wide - corner, 0], [corner - long, wide - corner, 90], [corner - long, corner - wide, 180], [long - corner, corner - wide, 270]]) for (let i = 0; i <= 6; i++) { const a = (a0 + i * 15) * Math.PI / 180; P.push([s + corner * Math.cos(a), x + corner * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const rows = [[-0.05, 0, 0]]; for (let i = 0; i <= 4; i++) { const a = i * Math.PI / 8; rows.push([high - e + e * Math.sin(a), e * (1 - Math.cos(a)), a]); }
  const at = (p, d, inset, a, grey) => { const s = p[0] - p[2] * inset, [u, n, f] = bend(s, -b.thick - d), side = Math.cos(a), out = Math.sin(a); return [p[1] - p[3] * inset, u, n, side * p[3], side * p[2] * Math.cos(f) - out * Math.sin(f), -side * p[2] * Math.sin(f) - out * Math.cos(f), 0, 0, grey]; };
  list.push(surf(rows.length, P.length + 1, (i, j) => at(P[j % P.length], ...rows[i], i ? 0.9 : 0.4)));
  const n = 9;   // the face, in strips along the bar's length across the clasp
  list.push(surf(n, 2, (i, j) => { const s = mix(-long + e, long - e, i / (n - 1)), edge = Math.max(0, Math.abs(s) - (long - corner)), x = wide - corner + Math.sqrt(Math.max(0, (corner - e) ** 2 - edge * edge)); return at([s, j ? x : -x, 0, 0], high, 0, Math.PI / 2, 1); }));
}

/** The push-buttons and the recesses they stand in. */
export function buttons(half, out, b = C.button, r = C.recess) {
  const P = stadium(b.u, b.n, b.len, b.high), Q = stadium(r.u, r.n, r.len, r.high);
  for (const s of [1, -1]) {
    out.dark.push(surf(2, Q.length + 1, (i, j) => { const p = Q[j % Q.length]; return [s * (half - (i ? r.deep : 0)), p[0], p[1], 0, -p[2], -p[3], 0, 0, 1]; }));
    out.dark.push(surf(2, Q.length + 1, (i, j) => { const p = Q[j % Q.length]; return [s * (half - r.deep), i ? p[0] : r.u, i ? p[1] : r.n, s, 0, 0, 0, 0, 1]; }));
    // the button: straight sides, a round rim, a gently domed face. Rows: [distance out, inset, normal out, normal side]
    const k = b.high / 2, rows = [[-r.deep, 0, 0, 1], [b.out - 0.42, 0, 0, 1]];
    for (const a of [15, 30, 45, 58]) { const t = a * Math.PI / 180; rows.push([b.out - 0.42 + 0.3 * Math.sin(t), 0.3 * (1 - Math.cos(t)), Math.sin(t), Math.cos(t)]); }
    rows.push([b.out - 0.1, 0.24, 0.93, 0.36], [b.out - 0.03, 0.45, 0.985, 0.17], [b.out, k - 0.02, 1, 0]);
    out.polished.push(surf(rows.length, P.length + 1, (i, j) => { const p = P[j % P.length], [d, inset, no, ns] = rows[i]; return [s * (half + d), p[0] - p[2] * inset, p[1] - p[3] * inset, s * no, p[2] * ns, p[3] * ns, 0, 0, d < 0 ? 0.1 : clamp(0.45 + d)]; }));
  }
}

/** A narrow dark line on a flank, along a path of [u, n]: where two parts meet. */
export function seamLine(path, half, w, out) {
  for (const s of [1, -1]) out.dark.push(surf(path.length, 2, (i, j) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (j ? 1 : -1) * w / 2;
    return [s * (half + 0.012), path[i][0] - (b[1] - a[1]) / l * k, path[i][1] + (b[0] - a[0]) / l * k, s, 0, 0, 0, 0, 1];
  }));
}

/** The engraved name on the ORIS plate: its letters as thin faces that follow the plate's top. */
function nameOnPlate(top, mid) {
  const list = [];
  for (const { outer, holes } of orisAt(C.oris)) {
    const shape = new THREE.Shape(outer.map(p => new THREE.Vector2(...p)));
    shape.holes = holes.map(h => new THREE.Path(h.map(p => new THREE.Vector2(...p))));
    const g = new THREE.ShapeGeometry(shape), P = g.attributes.position, N = g.attributes.normal;
    // the letters' tops point to the 12 o'clock half; seen from outside with 12 o'clock up, right is the watch's -x
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), u = mid - y; P.setXYZ(i, -x, u, top(u) + 0.012); N.setXYZ(i, 0, 0, 1); }
    list.push(g);
  }
  return merge(list);
}

/** What is engraved inside, on A's folded arm [R]: ORIS 07 8 19 06 over STAINLESS STEEL, read from the wrist. */
function insideText(F) {
  const { c, x } = mmCanvas(1024, 5);
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  orisPath(x, 1.05, -4.1 + 1.93, 1.2); x.fill('evenodd');
  const line = (str, at, y, cap, wide) => { x.save(); x.translate(at, y); x.scale(1, -1); x.font = `400 ${cap / 0.7}px Jost, sans-serif`; const w = x.measureText(str).width; x.scale(wide / w, 1); x.fillText(str, 0, 0); x.restore(); };
  line('07 8 19 06', 0.15, 0.68, 1.05, 4.0);
  line('STAINLESS STEEL', -4.1, -1.1, 1.0, 8.25);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  const m = F.engrave.clone(); m.alphaMap = t; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide;
  // the canvas's right runs from the hinge to the middle (-u), its up to -x; 10 mm square, trimmed to the arm
  const mid = 12.9, bend = bendOf(C.blade), h = -0.1 - C.arm.thick - 0.012, g = surf(12, 2, (i, j) => { const a = mix(-4.9, 4.9, i / 11), b = j ? 2.6 : -2.2, [u, n, f] = bend(mid - a, h); return [-b, u, n, 0, -Math.sin(f), -Math.cos(f), 0, 0, 1]; });
  const uv = g.attributes.uv; for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) uv.setXY(i * 2 + j, (mix(-4.9, 4.9, i / 11) + 5) / 10, ((j ? 2.6 : -2.2) + 5) / 10);
  return new THREE.Mesh(g, m);
}

/** The blade must pass under the links with a little air, and stay thin enough to wear. */
export function checkClasp(L) {
  const bad = [], b = C.blade, seam = L.seam[1];
  const inFrame = (p) => [Math.abs(p[0]), seam - p[1]];   // [|u|, n]
  let least = 9;
  for (let k = B.segments - 2; k < B.segments; k++) for (const y of span(B.gap / 2 + 0.5, B.pitch - 0.5, 24)) {
    const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]), z = -B.down, [u, n] = inFrame([L.pins[k][0] + y * c - z * s, L.pins[k][1] + y * s + z * c]);
    if (u < b.half + 0.6) least = Math.min(least, n - (b.top - b.R + Math.sqrt(b.R * b.R - u * u)));
  }
  if (least < 0.05) bad.push(`the blade runs ${(-least).toFixed(2)} into the links above it`);
  if (least > 0.9) bad.push(`the blade hangs ${least.toFixed(2)} below the links`);
  if (-B.down - b.top < 0.05) bad.push('the blade touches the cover link');
  const gap = C.barA[0] - C.plate[1], after = C.to - B.plateLen / 2 - C.barA[1];
  if (gap < 0.1 || after < 0.1) bad.push(`A's crossbar is ${gap.toFixed(2)} and ${after.toFixed(2)} from the plates beside it`);
  if (C.from + B.plateLen / 2 > C.barB[0] - 0.1 || C.barB[1] > C.plate[0] - 0.1) bad.push("B's crossbar touches a plate");
  if (C.recess.n - C.recess.high / 2 < -B.down + 0.12) bad.push('the button breaks out of the flank');
  const step = topAB(C.from) - topAt(B.pitch - 0.05);
  if (Math.abs(step) > 0.4) bad.push(`B's end stands ${step.toFixed(2)} off the line of a link's end`);
  return { failures: bad, bladeAir: +least.toFixed(2), thickness: +(C.up - b.top + b.thick).toFixed(2) };
}

export function buildClasp({ M = {}, F = {}, report } = {}) {
  const { L } = solveBand(), W = B.openW / 2, PW = B.plateW / 2, half = B.widthClasp / 2, H = () => half, out = lists();
  const check = checkClasp(L);
  if (report) { report.clasp = check; (report.warnings ||= []).push(...check.failures.map(f => `clasp: ${f}`)); }

  // the cover link A and the other half's end B; they meet in a plain straight seam
  const A = outline(topAB, { a: 0.03, b: C.to - B.gap / 2, rn: 0.05, rf: B.endR, down: B.down, hn: 0.1, hf: B.heelR });
  const Q = stadium(C.recess.u, C.recess.n, C.recess.len, C.recess.high).map(p => [p[0], p[1]]).reverse();
  hLink({ O: A, half: H, open: W, bar: C.barA, holes: [[C.to - B.holeY - 0.1, B.holeZ - 0.1, B.holeR, true]], cuts: [Q], u0: 3, out });
  const E = outline(topAB, { a: C.from + B.gap / 2, b: -0.03, rn: B.endR, rf: 0.05, down: B.down, hn: 0.8, hf: 0.1 });
  hLink({ O: E, half: H, open: W, bar: C.barB, holes: C.pinsB, u0: 40, out });
  buttons(half, out);
  // below the straight seam B's hook reaches under A: the line steps back and runs down to the button
  const hook = [[0, 0.62], [0.02, 0.5], [0.1, 0.42], [0.35, 0.32], [0.55, 0.2], [0.62, 0.02], [0.55, -0.2], [0.42, -0.4], [0.36, -0.7], [0.36, -1.1]];
  seamLine(hook, half, 0.09, out);
  out.dark.push(darkBox(-half + 0.1, half - 0.1, -0.04, 0.04, -B.down + 0.05, topAB(0) - 0.12));

  // the ORIS plate, and the plate between the short link and B, which meets its neighbour over the short link's middle
  const topP = (u) => topAB(2.65) + 0.05 - (u - 2.65) ** 2 / 90;
  plate({ top: topP, from: C.plate[0], to: C.plate[1], half: PW, thick: B.plateThick, out, clip: 0.02, r: 0.12 });
  out.dark.push(darkBox(-W - 0.2, W + 0.2, C.plate[0] - 0.6, C.plate[1] + 0.6, -0.42, -0.12));
  const joint = lists(), from = -B.shortLink / 2 + 0.09;
  jointPlate(joint, { from, u0: 50, clip: 0.02, blockFrom: -B.shortLink / 2 + 0.4 }); filler(joint, half, -B.shortLink / 2);
  for (const k of Object.keys(joint)) for (const g of joint[k]) out[k].push(g.translate(0, C.from, 0));

  // the blade frame: two rails, hinges with domed pin heads, the crosspiece, and the two arms folded into it
  const b = C.blade, a = C.arm;
  for (const s of [1, -1]) {
    const x = [b.w - b.rail, b.w].map(v => v * s).sort((p, q) => p - q);
    slab(b, x[0], x[1], -b.half, b.half, -b.thick, 0, 0.28, out.polished);
    rod(b, -b.w + 0.02, b.w - 0.02, s * b.half, -b.thick / 2, 0.55, out.small, { dome: 0.34 });
    const arm = [a.from, b.half - 0.35].map(v => v * s).sort((p, q) => p - q);
    slab(b, -a.w, a.w, arm[0], arm[1], -0.1 - a.thick, -0.1, 0.12, out.polished, { under: 0.8 });
  }
  slab(b, -b.w + b.rail - 0.1, b.w - b.rail + 0.1, -C.cross.plate, C.cross.plate, -b.thick - 0.32, -b.thick + 0.05, 0.08, out.polished, { under: 0.86 });
  pad(b, C.cross.bar, C.cross.reach, 0.75, 0.55, out.polished);
  // the slot and its round hole in B's arm, from the crosspiece to where the arm's spring is held
  const bend = bendOf(b), inlay = (P, h) => { const g = surf(P.length, 2, (i, j) => { const [u, n, f] = bend(P[i][0], h); return [j ? P[i][2] : P[i][1], u, n, 0, -Math.sin(f), -Math.cos(f), 0, 0, 1]; }); out.dark.push(g); };
  inlay(span(-11.9, -4.4, 6).map(s => [s, -0.18, 0.18]), -0.1 - a.thick - 0.01);
  inlay(span(-Math.PI / 2, Math.PI / 2, 12).map(t => [-11.9 + 0.55 * Math.sin(t), -0.55 * Math.cos(t), 0.55 * Math.cos(t)]), -0.1 - a.thick - 0.012);

  const group = new THREE.Group();
  group.rotation.x = Math.PI; group.position.set(0, 0, L.seam[1]);   // u = -y, n = -z
  for (const [k, mat] of [['brushed', M.brushedAO], ['polished', M.polishedAO], ['small', F.small], ['dark', F.dark]]) {
    const m = new THREE.Mesh(merge(out[k]), mat); m.name = `clasp-${k}`; m.castShadow = m.receiveShadow = k !== 'dark'; group.add(m);
  }
  const name = new THREE.Mesh(nameOnPlate(topP, 2.65), F.engrave); name.name = 'clasp-oris'; group.add(name);
  if (typeof document !== 'undefined' && F.engrave) { const t = insideText(F); t.name = 'clasp-inside'; group.add(t); }
  const wrap = new THREE.Group(); wrap.add(group);
  return { group: wrap };
}
