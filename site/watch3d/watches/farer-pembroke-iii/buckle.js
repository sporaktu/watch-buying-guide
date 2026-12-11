// The steel pin buckle. No picture of this watch's buckle exists (the press says only "pin buckle"), so this is a
// plain one of the usual form, with no engraving: a frame of two arms and a far bar, bent from one bar of steel with
// a brushed top and sides and polished chamfers, the arms' rounded ends drilled for the pivot bar the strap's short
// piece is folded round, and a polished tang hinged on that bar, which passes up through the long piece's hole and
// rests in a notch filed across the far bar.
// Built in the buckle's own frame and then laid on the strap from solveStrap(): x runs across the strap, `a` along it
// from the pivot bar towards the far bar, `o` outward (away from the wrist). All sizes not in band.js are estimates.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, arc, merge, xform } from '../../kit/geo.js';
import { STRAPS, solveStrap } from './band.js';

const AIR = 0.3;              // between the strap's edge and an arm's inner face
const ARM_W = 2.0;            // an arm's width in plan
const BAR_W = 2.4;            // the far bar's width in plan
const CORNER = 1.75;          // radius of the frame's corners, on the bar's centre line
const ARM_BACK = 0.35;        // the arms run this far behind the pivot bar's axis before their rounded ends begin
const CHAMFER = 0.38;         // the polished chamfers along both top edges
const ROUND = 0.3;            // the underside's rounded edges
const CROWN = 0.05;           // the brushed top is bowed by this much, and the chamfers and sides by BOW and BULGE,
const BOW = 0.03;             // so that no face is dead flat and each takes the room's light unevenly
const BULGE = 0.035;
const SINK = 0.04;            // the frame beds this far into the strap it rests on
const NOTCH = [0.4, 0.75, 1.1]; // the tang's notch across the far bar: depth, half-width of its floor and of its mouth
const TANG_R = 0.75;          // the tang's radius where it leaves the hinge...
const TANG_HOLE_R = 0.7;      // ...where it passes through the strap's hole...
const TIP_R = 0.55;           // ...and at its rounded tip
const LOOP_R = 1.5;           // the tang's eye round the pivot bar
const LOOP_HALF = 0.8;        // half its width
const MAX_TRIANGLES = 20000;

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = true; m.receiveShadow = true; return m; };
const smooth = t => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const triangles = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

/** Point and direction on a cubic Bezier curve. */
function bezier(p, t) {
  const u = 1 - t;
  const f = k => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k];
  const d = k => 3 * u * u * (p[1][k] - p[0][k]) + 6 * u * t * (p[2][k] - p[1][k]) + 3 * t * t * (p[3][k] - p[2][k]);
  return { at: [f(0), f(1)], dir: [d(0), d(1)] };
}

// The frame's cross-section as six faces, each a run of points [across, up] for a half-width hw, a half-height hh
// and a scale k (1 along the frame, falling to 0 over an arm's rounded end). Across runs from the frame's inside
// (-hw, the strap's side) to its outside (+hw). Each face is its own surface, so the edges between them are crisp.
const shoulder = (hh, k) => hh - (CROWN + CHAMFER) * k;      // where a side meets its chamfer
const foot = (hh, k) => -hh - SINK * k;                      // the underside
const chamfer = (t, hw, hh, k) => { const c = CHAMFER * k, b = BOW * k * Math.sin(Math.PI * t) * Math.SQRT1_2; return [hw - c + c * t + b, hh - CROWN * k - c * t + b]; };
const side = (t, hw, hh, k) => [hw + BULGE * k * Math.sin(Math.PI * t), shoulder(hh, k) + (foot(hh, k) + ROUND * k - shoulder(hh, k)) * t];
const FACES = [
  { name: 'top', finish: 'brushed', n: 9, at: (t, hw, hh, k) => { const s = 2 * t - 1; return [(hw - CHAMFER * k) * s, hh - CROWN * k * s * s]; } },
  { name: 'outer chamfer', finish: 'polished', n: 5, at: chamfer },
  { name: 'outer side', finish: 'brushed', n: 5, at: side },
  {
    name: 'underside', finish: 'satin', n: 13, at: (t, hw, hh, k) => {
      const j = t * 12, r = ROUND * k, z = foot(hh, k);
      if (j <= 4) { const f = -(Math.PI / 2) * j / 4; return [hw - r + r * Math.cos(f), z + r + r * Math.sin(f)]; }
      if (j >= 8) { const f = -(Math.PI / 2) * (1 + (j - 8) / 4); return [-hw + r + r * Math.cos(f), z + r + r * Math.sin(f)]; }
      return [(hw - r) * (1 - (j - 4) / 2), z];
    },
  },
  { name: 'inner side', finish: 'brushed', n: 5, at: (t, hw, hh, k) => { const p = side(1 - t, hw, hh, k); return [-p[0], p[1]]; } },
  { name: 'inner chamfer', finish: 'polished', n: 5, at: (t, hw, hh, k) => { const p = chamfer(1 - t, hw, hh, k); return [-p[0], p[1]]; } },
];

export async function buildBuckle({ M, F, renderer, frozen, report, look }) {
  void F; void renderer; void frozen;
  const warn = msg => report.warnings.push(`buckle: ${msg}`);
  const O = STRAPS[look] || STRAPS.sailcloth;
  const strap = solveStrap(O);
  const B = strap.buckle, L = strap.loop(B.uP);
  // the strap's own frame at the pivot bar: along the strap, and outward
  const local = p => {
    const dy = p[0] - B.P[0], dz = p[1] - B.P[1];
    return [dy * L.ty + dz * L.tz, dy * L.ny + dz * L.nz];
  };
  const farBar = local(B.F);
  if (Math.abs(farBar[0] - O.frameLen) > 0.01) warn(`the far bar is ${farBar[0].toFixed(2)} from the pivot bar, not the frame's length ${O.frameLen}`);

  // ------------------------------------------------------------------------------------------ the frame
  const IN_X = O.widthBuckle / 2 + AIR, MID_X = IN_X + ARM_W / 2, OUT_X = IN_X + ARM_W;
  const AF = farBar[0], OF = farBar[1], HH = O.frameBarR, HB = BAR_W / 2;
  const TOP = OF + HH;                                // the far bar's crest
  const TURN = AF - CORNER;                           // where an arm gives way to its corner
  // An arm lies level at the pivot bar and rises in a slow S to the far bar, which stands on the long piece.
  const rise = a => OF * smooth((a - 0.8) / (TURN - 0.8));
  const notch = x => NOTCH[0] * (1 - smooth((Math.abs(x) - NOTCH[1]) / (NOTCH[2] - NOTCH[1])));

  // Stations along the right-hand half of the frame's centre line, from the arm's end to the middle of the far bar:
  // the centre in plan, the direction across (pointing away from the strap), the section's size and its height.
  const half = [];
  for (let i = 0; i <= 8; i++) {                      // the arm's rounded end
    const psi = (Math.PI / 2) * (1 - i / 8);
    half.push({ x: MID_X, a: -ARM_BACK - HH * Math.sin(psi), nx: 1, na: 0, hw: ARM_W / 2, o: 0, k: Math.max(1e-3, Math.cos(psi)), bar: 0 });
  }
  for (let i = 1; i <= 14; i++) {                     // the arm
    const a = -ARM_BACK + (TURN + ARM_BACK) * i / 14;
    half.push({ x: MID_X, a, nx: 1, na: 0, hw: ARM_W / 2, o: rise(a), k: 1, bar: 0 });
  }
  for (let i = 1; i <= 12; i++) {                     // the corner
    const f = (Math.PI / 2) * i / 12;
    half.push({ x: MID_X - CORNER + CORNER * Math.cos(f), a: TURN + CORNER * Math.sin(f), nx: Math.cos(f), na: Math.sin(f), hw: ARM_W / 2 + (HB - ARM_W / 2) * smooth(i / 12), o: OF, k: 1, bar: 0 });
  }
  // the far bar, with stations close together across the notch
  const X0 = MID_X - CORNER, fine = NOTCH[2] + 0.16;
  const xs = [];
  for (let i = 1; i <= 20; i++) xs.push(X0 - (X0 - fine) * i / 20);
  for (let i = 1; i <= 18; i++) xs.push(fine * (1 - i / 18));
  for (const x of xs) half.push({ x, a: AF, nx: 0, na: 1, hw: HB, o: OF, k: 1, bar: 1 });
  const stations = half.concat(half.slice(0, -1).reverse().map(s => ({ ...s, x: -s.x, nx: -s.nx })));
  let run = 0;
  stations.forEach((s, i) => { if (i) run += Math.hypot(s.x - stations[i - 1].x, s.a - stations[i - 1].a, s.o - stations[i - 1].o); s.run = run; });

  /** A point of one face at one station. */
  const point = (face, i, j, out) => {
    const s = stations[i], hh = HH * s.k;
    const [u, v] = face.at(j / (face.n - 1), s.hw * s.k, hh, s.k);
    out[0] = s.x + s.nx * u; out[1] = s.a + s.na * u;
    // the notch lowers the top and the chamfers whole, and squeezes the sides below them
    const cut = s.bar ? notch(out[0]) * Math.min(1, Math.max(0, (v + 0.1) / (shoulder(hh, s.k) + 0.1))) : 0;
    out[2] = s.o + v - cut;
    return [u, v];
  };
  const faces = {};
  for (const face of FACES) {
    const make = flip => gridGeo(stations.length, face.n, (i, j, out) => { point(face, i, j, out); }, (i, j, out) => {
      // the grain runs along the bar: U along the frame, V round its section
      const t = j / (face.n - 1), [u, v] = face.at(t, stations[i].hw, HH, 1);
      out[0] = stations[i].run / BRUSH_TILE; out[1] = (face.name === 'top' || face.name === 'underside' ? u : v) / BRUSH_TILE;
    }, { flip });
    // which way round a face is listed decides its normals: test one on the middle of the right arm against the
    // direction it should face, and turn the face over when it is wrong
    let g = make(false);
    const k = 16 * face.n + Math.floor(face.n / 2), p = [0, 0, 0];
    const [u, v] = point(face, 16, Math.floor(face.n / 2), p), s = stations[16];
    const want = new THREE.Vector3(s.nx * u, s.na * u, v).normalize();
    if (new THREE.Vector3().fromBufferAttribute(g.attributes.normal, k).dot(want) < 0) { g.dispose(); g = make(true); }
    (faces[face.finish] = faces[face.finish] || []).push(g);
  }

  /** The far bar's top surface at a point in plan, or -Infinity off the bar: what the tang's tip comes down on. */
  const barTop = (x, a) => {
    const d = Math.abs(a - AF);
    if (d > HB || Math.abs(x) > MID_X - CORNER) return -Infinity;
    const flat = HB - CHAMFER;
    return TOP - (d <= flat ? CROWN * (d / flat) * (d / flat) : CROWN + (d - flat)) - notch(x);
  };

  // the pivot bar between the arms, its ends inside them, and its two pivots showing in the arms' outer faces
  const turned = (runs, x) => xform(lathe(runs, { segs: 40 }), { ry: Math.PI / 2, t: [x, 0, 0] });
  const pivot = turned([[[O.barR, -IN_X - 0.4], [O.barR, IN_X + 0.4]]], 0);
  const pivotEnd = side => xform(lathe([[[0.42, 0], [0.42, 0.09], [0.36, 0.12], [0, 0.12]]], { segs: 28 }), { ry: side * Math.PI / 2, t: [side * (OUT_X - 0.02), 0, 0] });

  // --------------------------------------------------------------------------------------------- the tang
  // it leaves the hinge along the strap, turns up through the hole square to the strap, and comes over in a curve
  // to rest its tip in the far bar's notch
  const sHole = B.tangS, hole = strap.long.centre(sHole), holeAt = local([hole.y, hole.z]);
  const holeN = [hole.ny * L.ty + hole.nz * L.tz, hole.ny * L.ny + hole.nz * L.nz];
  const reach = strap.long.thick(sHole) / 2 + 0.5;
  const enter = [holeAt[0] - reach * holeN[0], holeAt[1] - reach * holeN[1]];
  const leave = [holeAt[0] + reach * holeN[0], holeAt[1] + reach * holeN[1]];
  const TIP_A = AF + 0.25;
  /** The tang's centre line as stations { at, dir, r }, for a given height of its tip. */
  const tangLine = tipO => {
    const out = [];
    const up = [[0.4, 0], [1.9, 0.05], [enter[0] - 1.1 * holeN[0], enter[1] - 1.1 * holeN[1]], enter];
    for (let k = 0; k < 28; k++) { const b = bezier(up, k / 28); out.push({ ...b, r: TANG_R + (TANG_HOLE_R - TANG_R) * smooth(k / 28) }); }
    for (let k = 0; k < 8; k++) out.push({ at: [enter[0] + (leave[0] - enter[0]) * k / 8, enter[1] + (leave[1] - enter[1]) * k / 8], dir: holeN, r: TANG_HOLE_R });
    const over = [leave, [leave[0] + 0.8 * holeN[0], leave[1] + 0.8 * holeN[1]], [TIP_A - 3.2, tipO + 1.1], [TIP_A, tipO]];
    for (let k = 0; k <= 52; k++) {
      const t = k / 52, b = bezier(over, t);
      out.push({ ...b, r: TANG_HOLE_R + 0.04 * smooth(t / 0.2) - (0.04 + TANG_HOLE_R - TIP_R) * smooth((t - 0.3) / 0.7) });
    }
    // the rounded tip
    const end = out[out.length - 1], l = Math.hypot(end.dir[0], end.dir[1]);
    for (let k = 1; k <= 8; k++) {
      const psi = (Math.PI / 2) * k / 8;
      out.push({ at: [end.at[0] + end.dir[0] / l * TIP_R * Math.sin(psi), end.at[1] + end.dir[1] / l * TIP_R * Math.sin(psi)], dir: end.dir, r: Math.max(1e-4, TIP_R * Math.cos(psi)) });
    }
    return out;
  };
  const TUBE = 24;
  const tangPoint = (st, j, out) => {
    const l = Math.hypot(st.dir[0], st.dir[1]), ta = st.dir[0] / l, to = st.dir[1] / l;
    const c = Math.cos(TAU * j / TUBE), s = Math.sin(TAU * j / TUBE);
    out[0] = st.r * c; out[1] = st.at[0] - st.r * s * to; out[2] = st.at[1] + st.r * s * ta;
    return out;
  };
  /** The least gap between the tang and the far bar's top. */
  const tangGap = line => {
    let gap = Infinity;
    const p = [0, 0, 0];
    for (const st of line) for (let j = 0; j < TUBE; j++) {
      tangPoint(st, j, p);
      const top = barTop(p[0], p[1]);
      if (top > -Infinity) gap = Math.min(gap, p[2] - top);
    }
    return gap;
  };
  // lower the tip until it rests in its notch
  let lo = TOP - 1.5, hi = TOP + 2.5;
  for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (tangGap(tangLine(mid)) > 0.01) hi = mid; else lo = mid; }
  const line = tangLine(hi);
  const tang = gridGeo(line.length, TUBE, (i, j, out) => { tangPoint(line[i], j, out); }, (i, j, out) => { out[0] = -1; out[1] = -1; }, { closedJ: true });
  // its eye round the pivot bar
  const eye = turned([[
    [O.barR + 0.02, -LOOP_HALF],
    ...arc(LOOP_R - 0.25, -LOOP_HALF + 0.25, 0.25, -Math.PI / 2, 0, 6),
    ...arc(LOOP_R - 0.25, LOOP_HALF - 0.25, 0.25, 0, Math.PI / 2, 6),
    [O.barR + 0.02, LOOP_HALF],
  ]], 0);

  // -------------------------------------------------------------------------------------------- checks
  const long = a => {
    const s = 2 * strap.half - (B.uP + a);
    return { s, lift: strap.long.lift(s), thick: strap.long.thick(s), half: strap.long.width(s) / 2 };
  };
  // the arms stand clear of the strap's edges; the far bar beds a hair into the long piece it rests on
  let armClear = Infinity, barGap = Infinity;
  for (const g of Object.values(faces).flat()) {
    const fp = g.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x = fp.getX(i), a = fp.getY(i), o = fp.getZ(i), lp = long(a);
      if (a < AF - HB - 0.3) armClear = Math.min(armClear, Math.abs(x) - Math.max(lp.half, O.widthBuckle / 2));
      else if (Math.abs(x) < lp.half) barGap = Math.min(barGap, o - (lp.lift + lp.thick / 2));
    }
  }
  if (armClear < 0.15) warn(`the arms stand only ${armClear.toFixed(2)} clear of the strap's edges`);
  if (barGap < -0.1) warn(`the far bar passes ${(-barGap).toFixed(3)} into the long piece`);
  if (barGap > 0) warn(`the far bar floats ${barGap.toFixed(3)} off the long piece`);
  // the tang's tip is in the notch, on the far bar
  const tipGap = tangGap(line), tip = line[line.length - 9].at;
  if (tipGap > 0.05 || tipGap < -0.005 || Math.abs(tip[0] - AF) > HB || tip[1] > TOP + TIP_R - NOTCH[0] / 2) warn(`the tang's tip misses its notch (gap ${tipGap.toFixed(2)} at ${tip[0].toFixed(2)}, ${tip[1].toFixed(2)})`);
  const bandTip = local(B.tang.tip);
  if (Math.hypot(tip[0] - bandTip[0], tip[1] - bandTip[1]) > 0.6) warn(`the tang's tip is ${Math.hypot(tip[0] - bandTip[0], tip[1] - bandTip[1]).toFixed(2)} from where band.js puts it`);
  // the tang goes through the long piece only inside its hole
  const table = [];
  for (let a = 0; a <= 14; a += 0.05) {
    const lp = long(a), c = strap.long.centre(lp.s), at = local([c.y, c.z]);
    const prev = table[table.length - 1];
    table.push({ at, n: [c.ny * L.ty + c.nz * L.tz, c.ny * L.ny + c.nz * L.nz], thick: lp.thick, run: prev ? prev.run + Math.hypot(at[0] - prev.at[0], at[1] - prev.at[1]) : 0 });
  }
  let holeRun = 0, best = Infinity;
  for (const row of table) { const d = Math.hypot(row.at[0] - holeAt[0], row.at[1] - holeAt[1]); if (d < best) { best = d; holeRun = row.run; } }
  let poke = 0;
  const tp = tang.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), a = tp.getY(i), o = tp.getZ(i);
    let near = table[0], dist = Infinity;
    for (const row of table) { const d = Math.hypot(row.at[0] - a, row.at[1] - o); if (d < dist) { dist = d; near = row; } }
    const off = (a - near.at[0]) * near.n[0] + (o - near.at[1]) * near.n[1];
    if (Math.abs(off) < near.thick / 2 - 0.02) poke = Math.max(poke, Math.hypot(near.run - holeRun, x) - O.holeR);
  }
  if (poke > 0.02) warn(`the tang cuts ${poke.toFixed(2)} into the strap beside its hole`);
  if (LOOP_R > B.foldR) warn(`the tang's eye (r ${LOOP_R}) is larger than the strap's fold (r ${B.foldR})`);
  if (O.barR + 0.25 > HH) warn('the pivot bar does not fit inside the arms');

  // ------------------------------------------------------------------------------------------- assembly
  const group = new THREE.Group();
  group.name = 'buckle';
  group.add(mesh(merge(faces.brushed), M.brushed, 'buckle-frame-brushed'));
  group.add(mesh(merge(faces.polished), M.polished, 'buckle-frame-chamfers'));
  group.add(mesh(merge(faces.satin), M.satin, 'buckle-frame-underside'));
  group.add(mesh(merge([pivot, pivotEnd(1), pivotEnd(-1)]), M.satin, 'buckle-pivot-bar'));
  group.add(mesh(merge([tang, eye]), M.polished, 'buckle-tang'));

  let count = 0;
  group.traverse(o => { if (o.isMesh) count += triangles(o.geometry); });
  if (count > MAX_TRIANGLES) warn(`${Math.round(count)} triangles, over ${MAX_TRIANGLES}`);
  report.buckle = {
    triangles: Math.round(count), look: STRAPS[look] ? look : 'sailcloth',
    inside: [+(2 * IN_X).toFixed(2), +(AF - HB).toFixed(2)], outside: [+(2 * OUT_X).toFixed(2), +(AF + HB + ARM_BACK + HH).toFixed(2)],
    armClear: +armClear.toFixed(3), barGap: +barGap.toFixed(3), tipGap: +tipGap.toFixed(3), poke: +poke.toFixed(3),
  };

  // lay it on the strap: x across, then along the strap, then outward
  const place = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, L.ty, L.tz), new THREE.Vector3(0, L.ny, L.nz));
  place.setPosition(0, B.P[0], B.P[1]);
  group.applyMatrix4(place);
  group.updateMatrixWorld(true);
  const where = new THREE.Vector3(0, farBar[0], farBar[1]).applyMatrix4(group.matrixWorld);
  if (Math.hypot(where.y - B.F[0], where.z - B.F[1]) > 1e-6) warn('the frame does not land on the strap\'s far bar');
  return { group };
}
