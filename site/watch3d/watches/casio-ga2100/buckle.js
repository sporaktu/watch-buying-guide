// The steel buckle: a plain frame with no words on it [R: Directness's picture of the closed buckle, 12.7 px a mm]. Its broad far bar and
// round corners are flat and satin on top with polished edges; the arms sweep in and down from there, polished and rounder, to
// the bar the short piece is folded round. One broad flat tang turns on that bar, comes up through the long piece's hole and lies in a
// notch cut in the far bar.
// Drawn in the buckle's own axes and then laid on the strap (band.js solveStrap().buckle): x across, a along the strap from the bar P
// towards the far bar F, o outward. The strap is straight and level there.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, lathe, merge, xform } from '../../kit/geo.js';
import { solveStrap, STRAP } from './band.js';

// NOT IN DIMS, all [R] off that picture, good to about 0.3 mm
const ARM_END = 10.55;       // the arms' middle, this far from the strap's middle at P; STRAP.frame.out gives the far bar's end of them
const CORNER = 3.5;          // the corners' radius along the middle of the bar
const EDGE = 0.42;           // how far the polished edge reaches in on the far bar; on the arms it widens until the satin runs out in a point
const NOTCH = { half: 1.93, long: 1.8, floor: 0.82 };   // half its width, how far it reaches in from the bar's inner edge, its depth [E]
const TANG = { t: 0.88, edge: 0.16 };                 // [E] thickness
// the middle of the tang from under the bar to its tip, [a, o]: under the long piece, up through its hole, over into the notch
const TANG_LINE = [[0, -0.84], [2.2, -0.84], [4.6, -0.84], [6.7, -0.83], [7.75, -0.6], [8.4, 0.1], [8.85, 1.1], [9.4, 2.05], [10.4, 2.72], [11.5, 2.93], [13.1, 2.93]];

const HALF_PI = Math.PI / 2, lerp = (a, b, t) => a + (b - a) * t, range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** A surface from a grid of points, turned so that it faces away from `core(i)`, the middle of the bar at row i. */
function surface(rows, core, uv) {
  const make = (flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { [o[0], o[1], o[2]] = rows[i][j]; }, (i, j, o) => { [o[0], o[1]] = uv(i, j); }, { flip });
  const g = make(false), p = g.attributes.position, n = g.attributes.normal, w = rows[0].length; let s = 0;
  for (let i = 0; i < p.count; i++) { const c = core(Math.floor(i / w)); s += (p.getX(i) - c[0]) * n.getX(i) + (p.getY(i) - c[1]) * n.getY(i) + (p.getZ(i) - c[2]) * n.getZ(i); }
  return s >= 0 ? g : make(true);
}

/** The bar's section from its top's inner edge round the outside, underneath and back up: [across, up], round and polished. */
function around(hw, hh, e, up = e * 0.62) {
  const q = (cx, cy, rx, ry, from, n) => range(n, k => { const f = from - HALF_PI * k / (n - 1); return [cx + rx * Math.cos(f), cy + ry * Math.sin(f)]; }), b = Math.min(0.5, hh * 0.6);
  return [...q(hw - e, hh - up, e, up, HALF_PI, 7), ...q(hw - b, -hh + b, b, b, 0, 6), ...q(-hw + b, -hh + b, b, b, -HALF_PI, 6), ...q(-hw + e, hh - up, e, up, Math.PI, 7)];
}

export async function buildBuckle({ M, report }) {
  const group = new THREE.Group(), S = solveStrap(), B = S.buckle, O = STRAP.frame, at = S.loop(B.uP); group.name = 'buckle';
  const add = (g, material, name) => { const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); };

  // ---- the frame: stations along its middle, from an arm's end at P to the middle of the far bar, then mirrored
  const half = [], hF = O.t / 2, xArm = O.out - O.arm / 2 + 0.05, turn = O.long - CORNER, back = 0.35, endR = 0.85;
  const arm = (a) => { const hw = lerp(O.armEnd / 2, O.arm / 2, smooth((a - 1) / (turn - 1.5))); return { x: lerp(ARM_END, xArm, smooth((a - 0.5) / (turn - 0.5))), a, hw, hh: lerp(0.86, hF, smooth(a / turn)), o: lerp(0.05, B.offF, smooth((a - 0.6) / (turn + 0.6))), e: lerp(hw * 0.99, EDGE, smooth((a - turn + 6) / 6)), k: 1 }; };
  for (let i = 0; i <= 7; i++) { const f = HALF_PI * (1 - i / 7); half.push({ ...arm(-back - endR * Math.sin(f)), k: Math.max(0.02, Math.cos(f)) }); }
  for (let i = 1; i <= 20; i++) half.push(arm(-back + (turn + back) * i / 20));
  const c0 = arm(turn);
  for (let i = 1; i <= 24; i++) { const f = HALF_PI * i / 24, w = smooth(i / 24); half.push({ x: xArm - CORNER + CORNER * Math.cos(f), a: turn + CORNER * Math.sin(f), hw: lerp(c0.hw, O.bar / 2, w), hh: hF, o: lerp(c0.o, B.offF, smooth(i / 10)), e: EDGE, k: 1 }); }
  const x0 = xArm - CORNER; for (let i = 1; i <= 8; i++) half.push({ ...half.at(-1), x: lerp(x0, NOTCH.half, i / 8) });
  const across = (list) => list.map((s, i) => { const p = list[Math.max(0, i - 1)], q = list[Math.min(list.length - 1, i + 1)], dx = q.x - p.x, da = q.a - p.a, l = Math.hypot(dx, da); return { ...s, nx: da / l, na: -dx / l }; });
  const point = (s, [c, v]) => [s.x + s.nx * c * s.k, s.a + s.na * c * s.k, s.o + v * s.k], tops = [], rest = [];
  const right = across(half); right.at(-1).nx = 0; right.at(-1).na = 1;
  const flatFrom = right.findIndex(s => s.a > turn - 6);          // the satin flat starts here, in a point; the arms are polished all round
  let run = 0; const runs = right.map((s, i) => (i ? run += Math.hypot(s.x - right[i - 1].x, s.a - right[i - 1].a, s.o - right[i - 1].o) : 0));
  for (const m of [1, -1]) {
    const st = right.map(s => ({ ...s, x: s.x * m, nx: s.nx * m })), core = (list) => (i) => [list[i].x, list[i].a, list[i].o];
    const top = (list) => surface(list.map(s => range(5, k => point(s, [lerp(-1, 1, k / 4) * (s.hw - s.e), s.hh]))), (i) => [list[i].x, list[i].a, list[i].o - 5], (i, j) => { const p = point(list[i], [lerp(-1, 1, j / 4) * (list[i].hw - list[i].e), 0]); return [p[0] / BRUSH_TILE, p[1] / BRUSH_TILE]; });   // brushed straight across, as a flat plate is
    tops.push(top(st.slice(flatFrom))); rest.push(top(st.slice(0, flatFrom + 1)));
    const sec = st.map(s => around(s.hw, s.hh, s.e)); let l = 0; const v = sec[20].map((p, j) => (j ? l += Math.hypot(p[0] - sec[20][j - 1][0], p[1] - sec[20][j - 1][1]) : 0));
    rest.push(surface(st.map((s, i) => sec[i].map(p => point(s, p))), core(st), (i, j) => [runs[i] / BRUSH_TILE, v[j] / BRUSH_TILE]));
  }
  // the far bar's middle, with the notch: its section is the same but for the piece cut out from the inner edge to `stop`
  const H = NOTCH.half, hb = O.bar / 2, stop = -hb + NOTCH.long, floor = hF - NOTCH.floor, full = around(hb, hF, EDGE), cut = full.findIndex((p, i) => i >= 19 && p[1] > floor), low = [...full.slice(0, cut), [-hb, floor]];
  const bar = (pts) => [H, 0, -H].map(x => pts.map(([c, v]) => [x, O.long + c, B.offF + v])), uvOf = (pts) => (i, j) => [(H - i * H) / BRUSH_TILE, (O.long + pts[j][0]) / BRUSH_TILE], mid = (c, v) => () => [0, O.long + c, B.offF + v];
  tops.push(surface(bar([[stop + 0.1, hF], [hb - EDGE, hF]]), mid(0, -5), uvOf([[stop + 0.1], [hb - EDGE]])));
  rest.push(surface(bar(low), mid(0, 0), uvOf(low)));
  const lip = [[stop, floor], [stop, hF - 0.1]], ease = [[stop, hF - 0.1], [stop + 0.03, hF - 0.03], [stop + 0.1, hF]], bed = [[-hb, floor], [stop, floor]];
  rest.push(surface(bar(bed), mid(0, -5), uvOf(bed)), surface(bar(lip), mid(5, 0), uvOf(lip)), surface(bar(ease), mid(5, -5), uvOf(ease)));
  // its two side walls
  const wall = [[-hb, floor], ...full.slice(cut), [stop, hF], [stop, floor]];
  for (const m of [1, -1]) {
    const pts = wall.map(p => new THREE.Vector2(...p)), g = new THREE.BufferGeometry(), P = [], N = [], U = [];
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) { const [a, b, c] = t.map(i => pts[i]), up = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0; for (const p of up === (m < 0) ? [a, b, c] : [a, c, b]) { P.push(m * H, O.long + p.x, B.offF + p.y); N.push(-m, 0, 0); U.push(p.x / BRUSH_TILE, p.y / BRUSH_TILE); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); rest.push(g);
  }
  const loose = (list) => merge(list.map(g => (g.index ? g.toNonIndexed() : g)));
  add(loose(tops), M.satin, 'buckle frame'); add(loose(rest), M.polished, 'buckle frame edges');
  add(xform(lathe([[[O.pivotR, -ARM_END], [O.pivotR, ARM_END]]], { segs: 28 }), { ry: HALF_PI }), M.satin, 'buckle bar');

  // ---- the tang: a flat strip along its line, its edges eased, its eye round the bar
  const curve = new THREE.SplineCurve(TANG_LINE.map(p => new THREE.Vector2(...p))), n = 56, W = STRAP.tangW / 2, e = TANG.edge, th = TANG.t / 2;
  const sec = [[-W + e, th], [W - e, th], ...range(4, k => { const f = HALF_PI * (1 - (k + 1) / 5); return [W - e + e * Math.cos(f), th - e + e * Math.sin(f)]; }), [W, th - e], [W, -th + e], ...range(4, k => { const f = -HALF_PI * (k + 1) / 5; return [W - e + e * Math.cos(f), -th + e + e * Math.sin(f)]; }), [W - e, -th]];
  const loop = [...sec, ...sec.slice(1).map(([x, o]) => [-x, -o])];                        // once round, the first corner again at the end
  const rows = range(n + 4, i => {
    const t = Math.min(1, i / n), p = curve.getPointAt(t), d = curve.getTangentAt(t), f = Math.max(0, i - n) / 3, r = e * (1 - Math.cos(HALF_PI * f)), more = e * Math.sin(HALF_PI * f);   // the last rows round off the tip
    return loop.map(([x, o]) => { const X = Math.sign(x) * (Math.abs(x) - r), v = Math.sign(o) * (Math.abs(o) - r); return [X, p.x + d.x * more - d.y * v, p.y + d.y * more + d.x * v]; });
  });
  const line = range(n + 4, i => curve.getPointAt(Math.min(1, i / n))), long = curve.getLength(), girth = [0];
  for (let j = 1; j < loop.length; j++) girth.push(girth[j - 1] + Math.hypot(loop[j][0] - loop[j - 1][0], loop[j][1] - loop[j - 1][1]));
  const strip = (from, to) => surface(rows.map(r => r.slice(from, to + 1)), (i) => [0, line[i].x, line[i].y], (i, j) => [i / n * long / BRUSH_TILE, girth[from + j] / BRUSH_TILE]);
  const h = loop.length / 2 | 0, faces = [strip(0, 1), strip(h, h + 1)], sides = [strip(1, h), strip(h + 1, loop.length - 1)];
  const eyeR = 1.27, eye = xform(lathe([[[eyeR - e, -W], [eyeR - e * 0.3, -W + e * 0.3], [eyeR, -W + e], [eyeR, W - e], [eyeR - e * 0.3, W - e * 0.3], [eyeR - e, W]], [[O.pivotR - 0.02, -W], [eyeR - e, -W]], [[eyeR - e, W], [O.pivotR - 0.02, W]]], { segs: 36 }), { ry: HALF_PI });
  // the tip's flat, and a sliver inside the steel that makes tang and eye one piece for the wrist view
  const tip = rows.at(-1), foot = rows[0], tris = [...range(loop.length - 3, k => [tip[0], tip[k + 1], tip[k + 2], [0, 1, 0]]), [foot[2], foot[3], [W - e, eyeR * Math.sin(0), -eyeR], [0, 0, -1]]], ends = new THREE.BufferGeometry();
  ends.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap(t => t.slice(0, 3).flat()), 3)); ends.setAttribute('normal', new THREE.Float32BufferAttribute(tris.flatMap(t => [t[3], t[3], t[3]].flat()), 3));
  ends.setAttribute('uv', new THREE.Float32BufferAttribute(tris.flatMap(t => t.slice(0, 3).flatMap(p => [p[2] / BRUSH_TILE, p[0] / BRUSH_TILE])), 2));
  add(loose([...faces, ...sides, eye, ends]), M.satin, 'buckle tang');

  // ---- checks, in the buckle's own axes
  const warn = (t) => report.warnings.push(`buckle: ${t}`), under = (a) => S.long.lift(B.sP - a) - STRAP.thick / 2, inner = -STRAP.thick / 2;
  let deep = 9, clash = 9; for (const r of rows.slice(0, n)) for (const [, a, o] of r) { deep = Math.min(deep, o); if (a < STRAP.tangBack - STRAP.holeL / 2) clash = Math.min(clash, under(a) - o); }
  if (deep < inner - 0.005 || -eyeR < inner) warn(`the tang lies ${(inner - deep).toFixed(2)} further in than the strap`);
  if (clash < -0.12) warn(`the tang cuts ${(-clash).toFixed(2)} into the long piece's underside`);
  if (under(0) < eyeR) warn('the tang\'s eye touches the long piece');
  if (B.offF - hF < STRAP.thick / 2) warn('the far bar cuts into the strap');
  const armIn = Math.min(...right.filter(s => s.a < turn).map(s => s.x - s.hw)); if (armIn < STRAP.half.at(-1)[1] + 0.1) warn(`the arms stand ${(armIn - STRAP.half.at(-1)[1]).toFixed(2)} from the strap's edges`);

  const place = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, at.ty, at.tz), new THREE.Vector3(0, at.ny, at.nz)); place.setPosition(0, B.P[0], B.P[1]);
  for (const m of group.children) m.geometry.applyMatrix4(place);
  report.buckle = { triangles: Object.fromEntries(group.children.map(m => [m.name, (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3])), tangUnder: +clash.toFixed(2), arms: +armIn.toFixed(2) };
  return { group };
}
