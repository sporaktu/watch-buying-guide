// The steel pin buckle: a polished frame with two end-blocks on the pivot bar, a far bar that is rounded in
// plan and falls away to its outer edge, IWC engraved on it, and the tang.
// Built in the buckle's own frame and then laid on the strap from solveStrap(): x runs across the strap,
// `a` along it from the pivot bar towards the far bar, `o` outward (away from the wrist).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, arc, roundPoly, merge, xform } from '../../kit/geo.js';
import { soft } from '../../kit/soft.js';
import { STRAP, solveStrap } from './band.js';

const ARM_W = 1.5;            // an arm's width in plan
const ARMS_OUT = 21.1;        // across the outsides of the two arms
const BLOCKS_OUT = 24.1;      // across the outsides of the two end-blocks
const BAR_W = 2.85;           // the far bar's width in plan at its middle
const BAR_ARC = 19;           // radius of the far bar's outer edge in plan
const RIDGE = 1.2;            // the far bar's crest, measured from its inner edge
const SQUARE = 5;             // how square the frame's section is (2 would be an ellipse)
const TANG_R = 0.8;           // the tang's radius where it leaves the hinge
const TANG_HOLE_R = 0.72;     // and where it passes through the strap's hole
const LETTER_A = 0.6;         // the lettering's middle, beyond the middle of the far bar
const DECAL = [5.12, 1.28];   // the patch of the far bar that the lettering's canvas covers, mm

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const smooth = t => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const triangles = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

/** A polyline resampled to n + 1 points evenly spaced along its length. */
function resample(poly, n) {
  const len = [0];
  for (let i = 1; i < poly.length; i++) len.push(len[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
  const out = [];
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const want = len[len.length - 1] * i / n;
    while (k < poly.length - 2 && len[k + 1] < want) k++;
    const t = (want - len[k]) / (len[k + 1] - len[k] || 1);
    out.push([poly[k][0] + (poly[k + 1][0] - poly[k][0]) * t, poly[k][1] + (poly[k + 1][1] - poly[k][1]) * t]);
  }
  return out;
}

/** Point and direction on a cubic Bezier curve. */
function bezier(p, t) {
  const u = 1 - t;
  const f = k => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k];
  const d = k => 3 * u * u * (p[1][k] - p[0][k]) + 6 * u * t * (p[2][k] - p[1][k]) + 3 * t * t * (p[3][k] - p[2][k]);
  return { at: [f(0), f(1)], dir: [d(0), d(1)] };
}

/** IWC in serif capitals as filled shapes (the page carries no serif face), `cap` tall and centred on the origin. */
function serifIWC(x, cap, gap) {
  const poly = pts => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
  const serif = (cx, y, w) => poly([[cx - w / 2, y], [cx + w / 2, y], [cx + w / 2, y + 0.07], [cx - w / 2, y + 0.07]]);
  // a slanted stroke between the baseline and the cap line, `w` wide measured across the page
  const stroke = (x0, x1, w) => poly([[x0 - w / 2, 1], [x0 + w / 2, 1], [x1 + w / 2, 0], [x1 - w / 2, 0]]);
  const wI = 0.44, wW = 1.3, wC = 0.92, total = wI + wW + wC + 2 * gap;
  x.save();
  x.scale(cap, cap);
  x.translate(-total / 2, -0.5);
  // I
  stroke(wI / 2, wI / 2, 0.19); serif(wI / 2, 0, wI); serif(wI / 2, 0.93, wI);
  // W: thick strokes fall, thin strokes rise
  x.translate(wI + gap, 0);
  stroke(0.2, 0.44, 0.19); stroke(0.66, 0.44, 0.08); stroke(0.66, 0.9, 0.19); stroke(1.12, 0.9, 0.08);
  serif(0.2, 0.93, 0.4); serif(0.66, 0.93, 0.36); serif(1.12, 0.93, 0.34);
  // C: a ring that is heavy on the left and thins to its two ends, with a beak on the upper one
  x.translate(wW + gap, 0);
  const cOut = [], cIn = [];
  for (let i = 0; i <= 40; i++) {
    const a = (42 + 276 * i / 40) * DEG;
    cOut.push([0.5 + 0.5 * Math.cos(a), 0.5 + 0.52 * Math.sin(a)]);
    cIn.push([0.54 + 0.34 * Math.cos(a), 0.5 + 0.44 * Math.sin(a)]);
  }
  poly([...cOut, ...cIn.reverse()]);
  poly([[0.8, 0.62], [0.88, 0.62], [0.88, 0.93], [0.8, 0.8]]);
  x.restore();
}

/** The lettering on the far bar, for colour (dark in the cut) and for depth. */
function lettering(aniso) {
  const draw = (base, ink, blur) => {
    const k = 400, c = document.createElement('canvas');
    c.width = DECAL[0] * k; c.height = DECAL[1] * k;
    // drawn by the processor, as the back's canvases are
    const x = soft(c.getContext('2d', { willReadFrequently: true }));
    x.fillStyle = base; x.fillRect(0, 0, c.width, c.height);
    x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
    if (blur) x.filter = `blur(${blur}px)`;
    x.fillStyle = ink;
    serifIWC(x, 0.8, 0.68);
    return c;
  };
  const tex = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = aniso;
    return t;
  };
  return { map: tex(draw('#ffffff', '#2a2b2e', 0), true), bump: tex(draw('#ffffff', '#000000', 3), false) };
}

export async function buildBuckle({ M, F, renderer, frozen, report }) {
  void F; void renderer; void frozen;
  const warn = msg => report.warnings.push(`buckle: ${msg}`);
  const strap = solveStrap();
  const B = strap.buckle, L = strap.loop(B.uP);
  // the strap's own frame at the pivot bar: along the strap, and outward
  const local = p => {
    const dy = p[0] - B.P[0], dz = p[1] - B.P[1];
    return [dy * L.ty + dz * L.tz, dy * L.ny + dz * L.nz];
  };
  const farBar = local(B.F);
  if (Math.abs(farBar[0] - STRAP.frameLen) > 0.01) warn(`the far bar is ${farBar[0].toFixed(2)} from the pivot bar, not the frame's length ${STRAP.frameLen}`);

  // ------------------------------------------------------------------------------------------ the frame
  const OUT_X = ARMS_OUT / 2, IN_X = OUT_X - ARM_W;
  const BAR_IN = farBar[0] - BAR_W / 2 + 0.03, APEX = BAR_IN + BAR_W;
  const TOP = farBar[1] + STRAP.frameBarR;            // the far bar's crest
  const UNDER = farBar[1] - STRAP.frameBarR + 0.02;   // its underside, a hair off the leather
  const DEEP = TOP - UNDER;
  const ARM_END = BAR_IN - 1.5;                       // where the arms give way to the corners
  // the arms run straight down from the far bar to the blocks on the pivot bar, easing level into the corners
  const EASE = [ARM_END - 1.4, BAR_IN + 0.2], DROP = UNDER + STRAP.frameBarR;
  const slope = DROP / ((EASE[0] + EASE[1]) / 2);
  const sink = a => (a < EASE[0] ? slope * ((EASE[0] + EASE[1]) / 2 - a) : slope * Math.pow(Math.max(0, EASE[1] - a), 2) / (2 * (EASE[1] - EASE[0])));
  const outerA = x => APEX - (BAR_ARC - Math.sqrt(BAR_ARC * BAR_ARC - x * x));

  // how far the top has fallen at distance d from the bar's inner edge: a short facet towards the
  // opening, a long slope to the outer edge, meeting in a soft crest
  const fall = d => (d < RIDGE ? 0.24 * Math.pow((RIDGE - d) / RIDGE, 1.5) : 1.25 * Math.pow((d - RIDGE) / (BAR_W - RIDGE), 1.5));
  // the seat for the tang's tip, worn into the inner half of the bar at its middle
  const seat = (x, d) => 0.42 * Math.exp(-(x / 0.9) * (x / 0.9)) * (1 - smooth((d - 1.0) / 0.7));
  /** Height of the frame's surface at one station: u runs -1..1 from inner to outer edge, v -1..1 from under to top. */
  const height = (under, bar, wide, x, u, v) => {
    const d = (u + 1) / 2 * wide;
    const top = under + DEEP - bar * (fall(d) + seat(x, d));
    return under + (v + 1) / 2 * (top - under);
  };
  /** The far bar's top surface at a point in plan, or -Infinity off the bar. */
  const barTop = (x, a) => {
    const wide = outerA(x) - BAR_IN, u = 2 * (a - BAR_IN) / wide - 1;
    if (Math.abs(u) >= 1) return -Infinity;
    return height(UNDER, 1, wide, x, u, Math.pow(1 - Math.pow(Math.abs(u), SQUARE), 1 / SQUARE));
  };

  // stations along the right-hand arm and corner: the inner edge, the outer edge, the underside's height
  // and how much of the far bar's shape has come in
  const stations = [];
  const ARM_N = 12, CORNER_N = 22, BAR_N = 80, BAR_X = 8;
  for (let k = 0; k < ARM_N; k++) {
    const a = ARM_END * k / ARM_N;
    stations.push({ i: [IN_X, a], o: [OUT_X, a], under: UNDER - sink(a), bar: 0 });
  }
  const innerCorner = resample([
    [IN_X, ARM_END], ...arc(IN_X - 0.35, BAR_IN - 0.35, 0.35, 0, Math.PI / 2, 8), [BAR_X, BAR_IN],
  ], CORNER_N);
  const outerMeet = outerA(OUT_X);   // where the bar's outer arc would meet the arm's outer face
  const outerCorner = resample(roundPoly([
    [OUT_X, ARM_END, 0], [OUT_X, outerMeet, 1.5], [9.0, outerA(9.0), 0], [8.5, outerA(8.5), 0], [BAR_X, outerA(BAR_X), 0],
  ], 0, 10), CORNER_N);
  for (let k = 0; k < CORNER_N; k++) stations.push({ i: innerCorner[k], o: outerCorner[k], under: UNDER - sink((innerCorner[k][1] + outerCorner[k][1]) / 2), bar: smooth(k / CORNER_N) });
  const right = stations.slice();
  for (let k = 0; k <= BAR_N; k++) {
    const x = BAR_X - 2 * BAR_X * k / BAR_N;
    stations.push({ i: [x, BAR_IN], o: [x, outerA(x)], under: UNDER, bar: 1 });
  }
  for (const s of right.reverse()) stations.push({ i: [-s.i[0], s.i[1]], o: [-s.o[0], s.o[1]], under: s.under, bar: s.bar });

  // the section is walked by angle, so its points are spread evenly round a rounded rectangle
  const ROUND = 80;
  const section = j => {
    const phi = TAU * j / ROUND, c = Math.cos(phi), s = Math.sin(phi);
    const rho = Math.pow(Math.pow(Math.abs(c), SQUARE) + Math.pow(Math.abs(s), SQUARE), -1 / SQUARE);
    return [rho * c, rho * s];
  };
  const letterA = farBar[0] + LETTER_A;
  const frame = gridGeo(stations.length, ROUND, (i, j, out) => {
    const st = stations[i], [u, v] = section(j);
    const cx = (st.i[0] + st.o[0]) / 2, ca = (st.i[1] + st.o[1]) / 2;
    const hx = (st.o[0] - st.i[0]) / 2, ha = (st.o[1] - st.i[1]) / 2;
    out[0] = cx + hx * u; out[1] = ca + ha * u;
    out[2] = height(st.under, st.bar, 2 * Math.hypot(hx, ha), out[0], u, v);
  }, (i, j, out) => {
    const st = stations[i], [u, v] = section(j % ROUND);
    // the lettering is laid on from above; the underside is kept clear of it
    out[0] = 0.5 + ((st.i[0] + st.o[0]) / 2 + (st.o[0] - st.i[0]) / 2 * u) / DECAL[0];
    out[1] = v >= -1e-9 ? 0.5 + ((st.i[1] + st.o[1]) / 2 + (st.o[1] - st.i[1]) / 2 * u - letterA) / DECAL[1] : (u > 0 ? 2 : -1);
  }, { closedJ: true });

  // the end-blocks that carry the pivot bar: rounded blocks, wider than the arms
  const BLOCK = [(BLOCKS_OUT / 2 - IN_X + 0.02) / 2, 1.3, 1.3];
  const block = side => xform(gridGeo(25, 36, (i, j, out) => {
    const lat = (-90 + 180 * i / 24) * DEG, lon = TAU * j / 36;
    const pw = t => Math.sign(t) * Math.pow(Math.abs(t), 0.6);
    out[0] = BLOCK[0] * pw(Math.cos(lat)) * pw(Math.cos(lon));
    out[1] = BLOCK[1] * pw(Math.cos(lat)) * pw(Math.sin(lon));
    out[2] = BLOCK[2] * pw(Math.sin(lat));
  }, (i, j, out) => { out[0] = -1; out[1] = -1; }, { closedJ: true, flip: true }), { t: [side * (IN_X - 0.02 + BLOCK[0]), 0, 0] });

  // the pivot bar between the blocks
  const pivot = xform(lathe([[[STRAP.barR, -IN_X - 0.3], [STRAP.barR, IN_X + 0.3]]], { segs: 40 }), { ry: Math.PI / 2 });

  // --------------------------------------------------------------------------------------------- the tang
  // it leaves the hinge along the strap, turns up through the hole square to the leather, and comes
  // over in a curve to rest its tip in the far bar's seat
  const sHole = B.tangS, hole = strap.long.centre(sHole), holeAt = local([hole.y, hole.z]);
  const holeN = [hole.ny * L.ty + hole.nz * L.tz, hole.ny * L.ny + hole.nz * L.nz];
  const reach = strap.long.thick(sHole) / 2 + 0.5;
  const enter = [holeAt[0] - reach * holeN[0], holeAt[1] - reach * holeN[1]];
  const leave = [holeAt[0] + reach * holeN[0], holeAt[1] + reach * holeN[1]];
  const TIP_A = BAR_IN + 0.7, TIP_R = 0.62;
  /** The tang's centre line as stations { at, dir, r }, for a given height of its tip. */
  const tangLine = tipO => {
    const out = [];
    const rise = [[0.4, 0], [1.8, 0.1], [enter[0] - holeN[0], enter[1] - holeN[1]], enter];
    for (let k = 0; k < 28; k++) { const b = bezier(rise, k / 28); out.push({ ...b, r: TANG_R + (TANG_HOLE_R - TANG_R) * smooth(k / 28) }); }
    for (let k = 0; k < 8; k++) out.push({ at: [enter[0] + (leave[0] - enter[0]) * k / 8, enter[1] + (leave[1] - enter[1]) * k / 8], dir: holeN, r: TANG_HOLE_R });
    const over = [leave, [leave[0] + 0.7 * holeN[0], leave[1] + 0.7 * holeN[1]], [TIP_A - 2.8, tipO + 1.35], [TIP_A, tipO]];
    for (let k = 0; k <= 52; k++) {
      const t = k / 52, b = bezier(over, t);
      out.push({ ...b, r: TANG_HOLE_R + 0.06 * smooth(t / 0.2) - (0.06 + TANG_HOLE_R - TIP_R) * smooth((t - 0.3) / 0.7) });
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
  // lower the tip until it rests in its seat
  let lo = TOP - 1.5, hi = TOP + 2.5;
  for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (tangGap(tangLine(mid)) > 0.01) hi = mid; else lo = mid; }
  const line = tangLine(hi);
  const tang = gridGeo(line.length, TUBE, (i, j, out) => tangPoint(line[i], j, out), (i, j, out) => { out[0] = -1; out[1] = -1; }, { closedJ: true });
  // its loop round the pivot bar
  const LOOP_R = 1.6, LOOP_HALF = 0.85;
  const loop = xform(lathe([[
    [STRAP.barR + 0.02, -LOOP_HALF],
    ...arc(LOOP_R - 0.25, -LOOP_HALF + 0.25, 0.25, -Math.PI / 2, 0, 6),
    ...arc(LOOP_R - 0.25, LOOP_HALF - 0.25, 0.25, 0, Math.PI / 2, 6),
    [STRAP.barR + 0.02, LOOP_HALF],
  ]], { segs: 48 }), { ry: Math.PI / 2 });

  // -------------------------------------------------------------------------------------------- checks
  const half = STRAP.widthBuckle / 2;
  const long = a => {
    const s = 2 * strap.half - (B.uP + a);
    return { s, lift: strap.long.lift(s), thick: strap.long.thick(s), half: strap.long.width(s) / 2 };
  };
  // the arms and blocks stand clear of the strap's edges; the far bar rests on the long piece
  const fp = frame.attributes.position;
  let armClear = Infinity, barGap = Infinity;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), a = fp.getY(i), o = fp.getZ(i), lp = long(a);
    if (a < BAR_IN - 0.4) armClear = Math.min(armClear, Math.abs(x) - half);
    else if (Math.abs(x) < lp.half) barGap = Math.min(barGap, o - (lp.lift + lp.thick / 2));
  }
  armClear = Math.min(armClear, IN_X - 0.02 - half);
  if (armClear < 0) warn(`the arms cut ${(-armClear).toFixed(2)} into the strap's edges`);
  if (barGap < 0) warn(`the far bar passes ${(-barGap).toFixed(3)} into the long piece`);
  if (barGap > 0.08) warn(`the far bar floats ${barGap.toFixed(2)} off the long piece`);
  // the tang's tip is on the far bar
  const tipGap = tangGap(line), tip = line[line.length - 9].at;
  if (tipGap > 0.05 || tipGap < -0.005 || tip[0] < BAR_IN || tip[0] > APEX) warn(`the tang's tip misses the far bar (gap ${tipGap.toFixed(2)} at ${tip[0].toFixed(2)})`);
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
    if (Math.abs(off) < near.thick / 2 - 0.02) poke = Math.max(poke, Math.hypot(near.run - holeRun, x) - STRAP.holeR);
  }
  if (poke > 0.02) warn(`the tang cuts ${poke.toFixed(2)} into the leather beside its hole`);
  if (LOOP_R > B.foldR) warn(`the tang's loop (r ${LOOP_R}) is larger than the strap's fold (r ${B.foldR})`);

  // ------------------------------------------------------------------------------------------- assembly
  const group = new THREE.Group();
  group.name = 'buckle';
  const tex = lettering(M.maxAniso);
  const lettered = M.polished.clone();
  lettered.map = tex.map; lettered.bumpMap = tex.bump; lettered.bumpScale = 0.1;
  group.add(mesh(frame, lettered, 'buckle-frame'));
  group.add(mesh(merge([block(1), block(-1), pivot, tang, loop].map(loose)), M.polished, 'buckle-blocks-bar-tang'));

  let count = 0;
  group.traverse(o => { if (o.isMesh) count += triangles(o.geometry); });
  report.buckle = { triangles: Math.round(count), armClear: +armClear.toFixed(3), barGap: +barGap.toFixed(3), tipGap: +tipGap.toFixed(3) };

  // lay it on the strap: x across, then along the strap, then outward
  const place = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, L.ty, L.tz), new THREE.Vector3(0, L.ny, L.nz));
  place.setPosition(0, B.P[0], B.P[1]);
  group.applyMatrix4(place);
  group.updateMatrixWorld(true);
  const where = new THREE.Vector3(0, farBar[0], farBar[1]).applyMatrix4(group.matrixWorld);
  if (Math.hypot(where.y - B.F[0], where.z - B.F[1]) > 1e-6) warn('the frame does not land on the strap\'s far bar');
  return { group };
}
