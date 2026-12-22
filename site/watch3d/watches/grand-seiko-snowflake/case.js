// The Snowflake's mid-case with its four lugs, the ledge under the bezel, the spring bars and the screw-down crown.
//
// The case is a quarter, mirrored: from 3 o'clock along one lug to its tip (the crown's hollow is cut only into the two
// quarters on its side). Along the quarter run three edge lines from dims.js, B (brushed top / mirror shoulder), C
// (shoulder / flank) and F (flank / underside), and the lug's inner edge I. At the tip each line turns down and runs to
// the underside, so the brushed top rolls over the lug's end and the shoulder goes round its outer corner, as on the
// maker's side-crown picture. Every face is its own sheet of points with normals worked out from the lines, never from
// the mesh, and the faces meet in bevels 0.07 wide that catch the light. The shoulder is straight across, and each line
// across it has ONE normal: it mirrors like a plane, bent only along its length.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, arc, merge } from '../../kit/geo.js';
import { D, lineB, lineC, lineF, lugEndY, smoothRun } from './dims.js';
import { GS_DIAL, markShapes } from './letters.js';

const EASE = 0.035;           // half the width of the bevel between two faces
// NOT IN DIMS: the case's outline, x of line C against |y|. Read off the silhouette of the maker's cut-out picture
// (product-head-sbga211-1050.png) after solving for its tilt; its four lugs agree to 0.05. It swings in to 21.6 degrees
// by |y| 10 and is nearly straight from there. lineC lies up to 0.24 outside it at 9 to 10, which put a dent in the
// flank that every reflection showed. Lines B and F keep the distance from C that dims.js gives them, smoothed (within
// 0.06), and all heights are those of dims.js.
const OUTLINE = smoothRun([[0, 20.5], [2, 20.4], [4, 20.1], [6, 19.64], [8, 18.97], [10, 18.185], [12, 17.395], [14, 16.6], [16, 15.81], [18, 15.0], [20, 14.18], [22, 13.36], [24.2, 12.43]]);
const TO_B = smoothRun([[0, 1.38], [5, 1.28], [8, 1.17], [10.5, 1.06], [13.1, 0.95], [16, 0.77], [19.6, 0.44], [22.2, 0.28], [24.2, 0.19]]);
const TO_F = smoothRun([[0, 1.3], [4.9, 1.27], [8.9, 1.2], [12.5, 1.02], [15.5, 0.85], [18, 0.67], [20, 0.55], [22, 0.42], [24.2, 0.32]]);
// The lines run through points read off photographs, and their slope wavers a little between the points. A mirror shows
// that, so the lines are faired: averaged over FAIR mm. That moves them 0.05 at most.
const FAIR = 1.5;
const LINE_END = 23.8;        // past here a line runs on straight (dims.js holds it level, which would kink the tip)
const BULGE = 0.07;           // [E] the flank's bow outwards at its middle, over its full 5.9 mm of height
// NOT IN DIMS: the lug's end. side-crown-wornandwound-2 and the maker's side-crown picture: about 1.4 round.
const TIP_C = 23.72;          // where the shoulder's outer line goes down, |y|
const TIP_ROLL = 0.42;        // length of lug, before its end, in which a line turns down
const TIP_LEAN = 0.14;        // the shoulder's inner line leans in this much a mm on its way down
const MAIN_END = 22.75;       // up to here all lines are cut at the same |y|
const RAKE = 10 * DEG;        // the hairlines lean in with the lug's taper: half way between its two edges
const CHAMFER = 0.42;         // the lug's inner top edge: 0.42 each way is 0.6 on the slant, at the root
// NOT IN DIMS: the case's outside between the lugs, seen between bezel and end link (side-crown-1500, ledge of
// threequarter-wornandwound-1, both by the bezel's 2.6 mm cone): a dark recess, then a polished band, nearly upright.
const NECK_R = 18.85, NECK_Z = 6.12, BAND_TOP_R = 19.0, BAND_LOW_R = 19.3, BAND_LOW_Z = 3.1;
const TOP_IN_R = 18.7;        // the brushed top is carried in to here, under the bezel
const UNDER_IN_R = D.backR - 0.2;
// Crown. Ratios to its 5.94 mm read on crown-wornandwound-1, side-wornandwound-1 and side-crown-1500.
const BORE_R = 3.12, BORE_X = 19.2, BORE_LIP = 0.11;   // the hollow it sits in: 0.15 of air round it
const FLUTE_DEPTH = 0.2, FLUTE_SHARE = 0.88;           // [E] read by eye off side-crown-1500: deep hollows, thin lands
const RIM_R = 2.55, GROUND_R = 2.2, GROUND_DROP = 0.17, GROUND_COL = 0x86827c, GS_W = 3.16;
const HOLE_LIP = 0.1;         // [E] countersink of the lug's drilled hole

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const facing = (n, way) => (dot(n, way) < 0 ? [-n[0], -n[1], -n[2]] : n);

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// ------------------------------------------------------------------------------------------------ the lines, faired
const H = 0.05;
function fair(line) {
  const slope = line(LINE_END) - line(LINE_END - 1);
  const raw = (y) => { const a = Math.abs(y); return a <= LINE_END ? line(a) : line(LINE_END) + slope * (a - LINE_END); };
  const n = Math.ceil(4 * FAIR / H), w = Array.from({ length: 2 * n + 1 }, (_, k) => Math.exp(-0.5 * ((k - n) * H / FAIR) ** 2));
  const total = w.reduce((s, v) => s + v, 0);
  const table = (f) => {                       // values every H, read back with a smooth curve through them
    const T = [];
    for (let i = -1; i <= 28 / H; i++) { let s = 0; for (let k = -n; k <= n; k++) s += w[k + n] * f((i + k) * H); T.push(s / total); }
    return (y) => {
      const u = Math.min(Math.abs(y) / H, T.length - 4), i = Math.floor(u), t = u - i, p = T[i], q = T[i + 1], r = T[i + 2], s = T[i + 3];
      return q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)));
    };
  };
  const once = table(raw), twice = table((y) => (Math.abs(y) < 27 ? once(y) : raw(y)));
  return (y) => 2 * once(y) - twice(y);        // twice over gives back most of what averaging takes off a bend
}
const bx = fair((a) => OUTLINE(a) - TO_B(a)), bz = fair((a) => lineB(a).z), cx = fair(OUTLINE), cz = fair((a) => lineC(a).z);
const fx = fair((a) => OUTLINE(a) - TO_F(a)), fz = fair((a) => lineF(a).z);
const slopeOf = (f, a) => (f(a + H) - f(a - H)) / (2 * H);

/** The flank as a field: how far out it stands at (|y|, z). */
function flankX(a, z) {
  const top = cz(a), h = top - fz(a), v = (top - z) / h;
  return cx(a) + (fx(a) - cx(a)) * v + BULGE * (h / 5.9) ** 2 * 4 * v * (1 - v);
}
const flankN = (a, z) => { const e = 0.02; return unit([1, -(flankX(a + e, z) - flankX(a - e, z)) / (2 * e), -(flankX(a, z + e) - flankX(a, z - e)) / (2 * e)]); };

/** Half width of the chamfer on the lug's inner edge, and that edge's x. */
const chamfer = (a) => Math.max(0.03, CHAMFER * clamp01((24 - a) / (24 - 15.8)));
const innerX = (a) => Math.max(D.lugInnerX + chamfer(a), Math.sqrt(Math.max(0, TOP_IN_R * TOP_IN_R - a * a)));

/**
 * One line from 3 o'clock to the tip, round it and down. x(a, z) places it; z(a) is its height along the lug. at(station)
 * gives the point p [x, |y|, z] and the direction t it runs in there.
 */
function edgeLine(x, z, aEnd, zEnd) {
  const a0 = aEnd - TIP_ROLL, s = slopeOf(z, a0), th0 = Math.atan(s), turn = th0 + Math.PI / 2;
  const reach = TIP_ROLL * Math.hypot(1, s), R = reach / Math.tan(turn / 2);
  const c = [a0 + R * Math.sin(th0), z(a0) - R * Math.cos(th0)], z1 = c[1];
  const run = (a, h, da, dz) => { const e = 0.01; return { p: [x(a, h), a, h], t: unit([(x(a + da * e, h + dz * e) - x(a - da * e, h - dz * e)) / (2 * e), da, dz]) }; };
  return (st) => {
    if (st.k === 'main' || st.k === 'slide') { const a = st.k === 'main' ? st.a : lerp(MAIN_END, a0, st.f); return run(a, z(a), 1, slopeOf(z, a)); }
    if (st.k === 'turn') { const th = th0 - turn * st.f; return run(c[0] - R * Math.sin(th), c[1] + R * Math.cos(th), Math.cos(th), Math.sin(th)); }
    return run(aEnd, lerp(z1, zEnd, st.f), 0, -1);
  };
}
const END_B = lugEndY(bx(23.95));
const CORNER = fz(TIP_C);
const LINE = {
  I: edgeLine((a) => innerX(a), bz, D.lugTipY, fz(D.lugTipY)),
  B: edgeLine((a, z) => bx(a) - TIP_LEAN * (bz(a) - z), bz, END_B, fz(END_B)),
  C: edgeLine((a, z) => flankX(a, z), cz, TIP_C, CORNER),
};

// ------------------------------------------------------------------------------------------------ sheets of points
/** A sheet from rows of { p, n, uv?, s? }: exactly those normals, wound to suit them. s is a grey for vertex colours. */
function sheet(rows) {
  const nj = rows[0].length, P = [], N = [], U = [], C = [], idx = [], shaded = rows[0][0].s !== undefined;
  for (const row of rows) for (const v of row) { P.push(...v.p); N.push(...v.n); U.push(...(v.uv || [0, 0])); if (shaded) C.push(v.s, v.s, v.s); }
  const at = (k) => [P[3 * k], P[3 * k + 1], P[3 * k + 2]], nor = (k) => [N[3 * k], N[3 * k + 1], N[3 * k + 2]];
  const tri = (a, b, c) => {
    const g = cross(sub(at(b), at(a)), sub(at(c), at(a)));
    if (Math.hypot(...g) < 1e-9) return;       // rows that meet in a point
    if (dot(g, nor(a)) + dot(g, nor(b)) + dot(g, nor(c)) < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < nj; j++) {
    const a = i * nj + j, b = a + nj; tri(a, b, a + 1); tri(b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (shaded) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(idx);
  return g;
}

/** A strip between two edges that lie on each other but have their points in different places. along(q) orders them. */
function stitch(A, B, along, n) {
  const rows = [], v = (q) => ({ p: q.p, n, uv: [q.p[1] / BRUSH_TILE, q.p[0] / BRUSH_TILE] });
  let i = 0, j = 0;
  rows.push([v(A[0]), v(B[0])]);
  while (i < A.length - 1 || j < B.length - 1) {
    if (j === B.length - 1 || (i < A.length - 1 && along(A[i + 1]) <= along(B[j + 1]))) i++; else j++;
    rows.push([v(A[i]), v(B[j])]);
  }
  return sheet(rows);
}

/** The narrow rounded bevel from a (one face's last point) to b (the next face's first) round the corner e. */
const ease = (a, e, b, m = 4) => Array.from({ length: m + 1 }, (_, k) => {
  const u = k / m, p = [0, 1, 2].map((i) => (1 - u) * (1 - u) * a.p[i] + 2 * u * (1 - u) * e[i] + u * u * b.p[i]);
  return { p, n: unit(mix3(a.n, b.n, u)) };
});

/** A copy of a quarter's geometry on another side: sx, sy are +1 or -1. */
function turned(g, sx, sy) {
  const o = g.clone(), P = o.attributes.position, N = o.attributes.normal;
  for (let i = 0; i < P.count; i++) { P.setXY(i, sx * P.getX(i), sy * P.getY(i)); N.setXY(i, sx * N.getX(i), sy * N.getY(i)); }
  if (sx * sy < 0) { const d = o.index.array; for (let i = 0; i < d.length; i += 3) { const t = d[i + 1]; d[i + 1] = d[i + 2]; d[i + 2] = t; } }
  return o;
}

/** The stations of a quarter, close together where a hole is cut so that its circle is round. */
function stations(bored) {
  const R = BORE_R + BORE_LIP, r = D.holeR + HOLE_LIP, list = [], push = (a) => list.push({ k: 'main', a });
  const span = (a, b, step) => { const n = Math.ceil((b - a) / step); for (let i = 1; i <= n; i++) push(lerp(a, b, i / n)); };
  push(0);
  let crease = 0;
  if (bored) {
    let lo = 0, hi = R;                        // where the hollow's circle crosses the crease C
    for (let i = 0; i < 40; i++) { crease = (lo + hi) / 2; if (D.crownZ + Math.sqrt(R * R - crease * crease) > cz(crease)) lo = crease; else hi = crease; }
    const n = 26, ph = Math.asin(crease / R) / (Math.PI / 2), nLow = Math.round(n * ph);
    for (let i = 1; i <= n; i++) push(i === nLow ? crease : R * Math.sin((Math.PI / 2) * (i < nLow ? ph * i / nLow : lerp(ph, 1, (i - nLow) / (n - nLow)))));
    span(R, D.barY - r, 0.3);
  } else span(0, D.barY - r, 0.3);
  for (let i = 1; i <= 14; i++) push(D.barY - r * Math.cos(Math.PI * i / 14));
  span(D.barY + r, MAIN_END, 0.1);
  for (let i = 1; i <= 3; i++) list.push({ k: 'slide', f: i / 3 });
  for (let i = 1; i <= 10; i++) list.push({ k: 'turn', f: i / 10 });
  for (let i = 1; i <= 4; i++) list.push({ k: 'down', f: i / 4 });
  return { list, crease };
}

/** One quarter of the case (x > 0, y > 0). bored: with the crown's hollow. Returns lists of geometries by finish. */
function quarter(bored) {
  const { list, crease } = stations(bored), out = { mirror: [], satin: [], bore: [], deep: [], dark: [], bar: [] };
  const R = BORE_R + BORE_LIP, r = D.holeR + HOLE_LIP, zc = D.crownZ, tail = list.filter((s) => s.k !== 'main').length;
  const top = [], shoulder = [], flank = [], under = [], cham = [], inner = [], bevB = [], bevC = [], bevF = [];
  let lenI = 0, lenB = 0, lastI = null, lastB = null, late = 0;
  const grain = (x, s, rake) => [(s * Math.cos(rake) - x * Math.sin(rake)) / BRUSH_TILE, (x * Math.cos(rake) + s * Math.sin(rake)) / BRUSH_TILE];
  // the flank's columns are parted at one share of its height; at the holes' sides that is the hole's middle
  const share = (a, z) => (cz(a) - z) / (cz(a) - fz(a));
  const partAt = [[R, share(R, zc)], [D.barY - r, share(D.barY - r, D.barZ)], [D.barY + r, share(D.barY + r, D.barZ)]];
  const parting = (a) => (a <= partAt[0][0] ? partAt[0][1] : a >= partAt[2][0] ? partAt[2][1] : a <= partAt[1][0]
    ? lerp(partAt[0][1], partAt[1][1], (a - partAt[0][0]) / (partAt[1][0] - partAt[0][0])) : partAt[1][1]);

  for (const st of list) {
    const I = LINE.I(st), B = LINE.B(st), C = LINE.C(st), main = st.k === 'main';
    if (!main) late++;
    // --- the brushed top, and round the lug's end
    const across = sub(B.p, I.p), wide = Math.hypot(...across), up = [0, 0.5, 1];
    const nI = facing(unit(cross(across, I.t)), up), nB = facing(unit(cross(across, B.t)), up);
    if (lastI) { lenI += Math.hypot(I.p[1] - lastI[1], I.p[2] - lastI[2]); lenB += Math.hypot(B.p[1] - lastB[1], B.p[2] - lastB[2]); }
    lastI = I.p; lastB = B.p;
    const rowT = Array.from({ length: 8 }, (_, j) => {
      const f = (j / 7) * (1 - EASE / wide), p = mix3(I.p, B.p, f);
      return { p, n: unit(mix3(nI, nB, f)), uv: grain(p[0], lerp(lenI, lenB, f), RAKE) };
    });
    top.push(rowT);
    // --- the chamfer on the lug's inner edge, and the inner face
    if (I.p[1] > 14.5 || !main) {
      const c = chamfer(I.p[1]), d = unit([0, I.t[2], -I.t[1]]);                // inwards, square to the lug's top
      const low = [D.lugInnerX, I.p[1] + d[1] * c, I.p[2] + d[2] * c], n = unit([-1, -d[1], -d[2]]);
      cham.push([{ p: I.p, n }, { p: low, n }]);
      if (st.k !== 'down') inner.push(Array.from({ length: 7 }, (_, j) => {
        const z = lerp(low[2], fz(low[1]), j / 6);
        return { p: [D.lugInnerX, low[1], z], n: [-1, 0, 0], uv: [low[1] / BRUSH_TILE, z / BRUSH_TILE] };
      }));
    }
    // --- the shoulder: straight across, one normal a row
    const fall = sub(C.p, B.p), drop = Math.hypot(...fall), wS = Math.min(0.4, EASE / drop), wayS = [1, 0.4, 0.4];
    const nS = unit(mix3(facing(unit(cross(fall, B.t)), wayS), facing(unit(cross(fall, C.t)), wayS), 0.5));
    const cut = bored && main && st.a < crease - 1e-6;
    const stop = cut ? (B.p[2] - (zc + Math.sqrt(R * R - st.a * st.a))) / (B.p[2] - C.p[2]) : 1 - wS;
    const rowS = Array.from({ length: 5 }, (_, j) => ({ p: mix3(B.p, C.p, lerp(wS, stop, j / 4)), n: nS }));
    shoulder.push(rowS);
    bevB.push(ease(rowT[7], B.p, rowS[0]));
    // --- the flank, from C to F, in an upper and a lower part that open round a hole
    const aF = main ? st.a : lerp(MAIN_END, TIP_C, late / tail), F = [fx(aF), aF, fz(aF)];
    const high = Math.hypot(...sub(F, C.p)), wF = high > 1e-6 ? Math.min(0.4, EASE / high) : 0.4;
    const onFlank = (v) => { const a = lerp(C.p[1], aF, v), z = lerp(C.p[2], F[2], v); return { p: [flankX(a, z), a, z], n: flankN(a, z) }; };
    let v0 = parting(main ? st.a : MAIN_END), v1 = v0;
    const open = (radius, y, z) => { const h2 = radius * radius - (st.a - y) * (st.a - y); if (h2 > 1e-9) { const h = Math.sqrt(h2); v0 = share(st.a, z + h); v1 = share(st.a, z - h); } };
    if (main) { if (bored) open(R, 0, zc); open(r, D.barY, D.barZ); }
    const upper = Array.from({ length: 6 }, (_, j) => onFlank(lerp(wF, Math.max(wF, v0), j / 5)));
    const lower = Array.from({ length: 7 }, (_, j) => onFlank(lerp(v1, 1 - wF, j / 6)));
    flank.push([upper, lower]);
    if (!cut) bevC.push(ease(rowS[4], C.p, upper[0]));
    if (bored && main && st.a === crease) {      // the hollow cuts the bevel off square: close its end up to the hollow's lip
      const end = bevC[0], before = shoulder[shoulder.length - 2][4], tip = { p: C.p, n: nS };
      out.mirror.push(sheet([end, end.map((q) => ({ p: C.p, n: q.n }))]), sheet([[before, rowS[4]], [tip, tip]]));
    }
    // --- the underside, level across; at the tip its rows turn to lie along the lug's slanting end
    const s = main ? 0 : late / tail, xi = Math.max(D.lugInnerX, Math.sqrt(Math.max(0, UNDER_IN_R * UNDER_IN_R - aF * aF)));
    const corner = LINE.B({ k: 'down', f: 1 }).p, fB = (F[0] - lerp(F[0], corner[0], 1)) / (F[0] - xi);
    const rowU = [0, 1, 2, 3, 4, 5].map((j) => {
      const f = j === 0 ? 0 : lerp(clamp01(main ? 0.15 : fB), 1, (j - 1) / 4), x = lerp(F[0], xi, f);
      const end = x >= corner[0] ? lerp(TIP_C, corner[1], (F[0] - x) / Math.max(1e-6, F[0] - corner[0])) : lerp(corner[1], D.lugTipY - chamfer(D.lugTipY), (corner[0] - x) / (corner[0] - D.lugInnerX));
      const a = main ? st.a : lerp(MAIN_END, end, s), z = fz(a);
      return { p: [x, a, z], n: unit([0, slopeOf(fz, a), -1]), uv: [a / BRUSH_TILE, x / BRUSH_TILE] };
    });
    if (high > 0.1) {
      const w = Math.min(0.4, EASE / (F[0] - xi)), first = { ...rowU[0], p: mix3(rowU[0].p, rowU[5].p, w) };
      bevF.push(ease(lower[6], F, first));
      rowU[0] = { ...first, uv: [first.p[1] / BRUSH_TILE, first.p[0] / BRUSH_TILE] };
    } else bevF.push(ease(lower[6], F, rowU[0]));   // the lug's lowest corner: it closes to a point
    under.push(rowU);
  }
  // The underside is cut into points at other places than the end face and the inner face it meets, which leaves slits a
  // few thousandths wide. A strip of slivers from the points of one edge to those of the other closes them.
  const last = (rows) => rows[rows.length - 1], back = (row) => [...row].reverse(), foot = last(under);
  const endFace = [foot[0], ...back(last(bevC)), ...back(last(shoulder)), ...back(last(bevB)), ...back(last(top)), last(cham)[1]];
  const side = under.map((row) => row[5]).filter((q) => q.p[1] > inner[0][6].p[1] - 0.5);
  out.satin.push(stitch(endFace, foot, (q) => -q.p[0], foot[2].n), stitch(inner.map((row) => row[6]), side, (q) => q.p[1], foot[2].n));
  out.satin.push(sheet(top), sheet(under), sheet(inner));
  out.mirror.push(sheet(shoulder), sheet(flank.map((f) => f[0])), sheet(flank.map((f) => f[1])), sheet(cham), sheet(bevB), sheet(bevC), sheet(bevF));

  // --- the drilled hole: a polished countersink, a dark bore, the spring bar's end just inside
  const round = (n, f) => Array.from({ length: n + 1 }, (_, k) => f(Math.sin(TAU * k / n), Math.cos(TAU * k / n)));
  const rim = round(28, (s, c) => { const a = D.barY + r * s, z = D.barZ + r * c; return { a, z, x: flankX(a, z), s, c }; });
  const mid = flankX(D.barY, D.barZ);
  out.mirror.push(sheet(rim.map((q) => {
    const n = unit([1, -q.s, -q.c]), deep = [flankX(D.barY + D.holeR * q.s, D.barZ + D.holeR * q.c) - HOLE_LIP, D.barY + D.holeR * q.s, D.barZ + D.holeR * q.c];
    return [{ p: [q.x, q.a, q.z], n }, { p: deep, n }];
  })));
  out.dark.push(sheet(rim.map((q) => [mid + 0.3, mid - 1.1].map((x, k) => ({ p: [k ? x : flankX(D.barY + D.holeR * q.s, D.barZ + D.holeR * q.c) - HOLE_LIP, D.barY + D.holeR * q.s, D.barZ + D.holeR * q.c], n: [0, -q.s, -q.c] })))),
    sheet(rim.map((q) => [D.holeR + 0.02, 0].map((h) => ({ p: [mid - 1.0, D.barY + h * q.s, D.barZ + h * q.c], n: [1, 0, 0] })))));
  out.bar.push(sheet(rim.map((q) => [[mid - 1.0, 0.36, 0], [mid - 0.5, 0.36, 0], [mid - 0.5, 0.36, 1], [mid - 0.44, 0.3, 1], [mid - 0.44, 0, 1]].map(([x, h, f]) => ({ p: [x, D.barY + h * q.s, D.barZ + h * q.c], n: f ? [1, 0, 0] : [0, q.s, q.c] })))));

  // --- the crown's hollow: a bright lip, a wall darkening inwards, a dark floor
  if (bored) {
    const skin = (a, z) => {
      const f = (bz(a) - z) / (bz(a) - cz(a));
      if (f >= 1) return { x: flankX(a, z), n: flankN(a, z) };
      const w = [cx(a) - bx(a), 0, cz(a) - bz(a)];
      return { x: lerp(bx(a), cx(a), f), n: facing(unit(cross(w, [slopeOf(bx, a), 1, slopeOf(bz, a)])), [1, 0, 1]) };
    };
    const angles = Array.from({ length: 73 }, (_, k) => Math.PI * k / 72), turnAt = Math.asin(crease / R);
    angles[angles.reduce((b, v, k) => (Math.abs(v - turnAt) < Math.abs(angles[b] - turnAt) ? k : b), 0)] = turnAt;
    const lip = [], wall = [], floor = [];
    for (const ph of angles) {
      const s = Math.sin(ph), c = Math.cos(ph), a = R * s, z = zc + R * c, q = skin(a, z), n = [0, -s, -c];
      const corner = skin(BORE_R * s, zc + BORE_R * c).x, x1 = Math.max(BORE_X, corner - BORE_LIP);
      const e = { p: [x1, BORE_R * s, zc + BORE_R * c], n };
      lip.push(ease({ p: [q.x, a, z], n: q.n }, [corner, BORE_R * s, zc + BORE_R * c], e, 6));
      wall.push([0, 0.35, 1].map((t) => ({ p: [lerp(x1, BORE_X - 0.05, t), e.p[1], e.p[2]], n, s: lerp(0.95, 0.3, Math.sqrt(t)) })));
      floor.push([BORE_R + 0.02, 1.5].map((h) => ({ p: [BORE_X, h * s, zc + h * c], n: [1, 0, 0], s: 0.14 })));
    }
    out.mirror.push(sheet(lip));
    out.bore.push(sheet(wall));
    out.deep.push(sheet(floor));
  }
  return out;
}

/** The case between the lugs, at 12 and at 6: the dark recess under the bezel, the polished band, and down to the back. */
function between() {
  const recess = lathe([[[NECK_R, NECK_Z - 0.3], [NECK_R, NECK_Z + 0.1], [NECK_R, D.bezelFootZ + 0.2]]], { segs: 200, shade: (r, z) => (z < NECK_Z + 0.2 ? 0.3 : 0.12) });
  const lean = Math.atan2(BAND_LOW_R - BAND_TOP_R, NECK_Z - BAND_LOW_Z), e = 0.07;
  const run = [
    [[NECK_R - 0.05, NECK_Z], [BAND_TOP_R - e, NECK_Z]],
    [...arc(BAND_TOP_R - e, NECK_Z - e, e, Math.PI / 2, lean, 5).reverse()],
    [[BAND_LOW_R - 0.09 + 0.09 * Math.cos(lean), BAND_LOW_Z - 0.01 + 0.09 * Math.sin(lean)], [BAND_TOP_R - e + e * Math.cos(lean), NECK_Z - e + e * Math.sin(lean)]],
    [...arc(BAND_LOW_R - 0.09, BAND_LOW_Z - 0.01, 0.09, lean, -Math.PI / 2, 6).reverse()],
    [[BAND_LOW_R - 0.35, BAND_LOW_Z - 0.1], [BAND_LOW_R - 0.09, BAND_LOW_Z - 0.1]],
    [[18.98, D.footZ + 0.06], [18.98, BAND_LOW_Z]],
    [[18.92, D.footZ], [18.98, D.footZ + 0.06]],
  ];
  run[0].reverse();
  const bands = [], floors = [];
  for (const mid of [90, 270]) {
    const o = { segs: 110, phi0: (mid - 50) * DEG, phiLen: 100 * DEG };
    bands.push(lathe(run, o));
    floors.push(lathe([[[UNDER_IN_R - 0.2, D.footZ], [18.92, D.footZ]]], o));
  }
  return { recess, band: merge(bands), floor: merge(floors) };
}

/** The dark plates that close the case inside: over the movement's edge, under the dial's, and just above the back. */
function closures() {
  const ring = (r0, r1, z) => lathe([[[r0, z - 0.1], [r1, z - 0.1]], [[r1, z + 0.1], [r0, z + 0.1]], [[r0, z + 0.1], [r0, z - 0.1]]], { segs: 96 });
  return merge([ring(D.movementR + 0.1, NECK_R - 0.05, D.movementTopZ - 0.35), ring(UNDER_IN_R - 0.2, NECK_R - 0.05, D.footZ + 0.15)]);
}

/** A spring bar across each pair of lugs, hidden by the end links: a tube with a narrower pin at each end. */
function springBars() {
  const half = D.lugInnerX + 0.4, q = 1.2, bars = [];
  for (const sy of [1, -1]) {
    const g = lathe([[[0.36, -half], [0.36, q - half]], [[0.36, q - half], [D.barR, q - half]], [[D.barR, q - half], [D.barR, half - q]], [[D.barR, half - q], [0.36, half - q]], [[0.36, half - q], [0.36, half]]], { segs: 28 });
    g.rotateY(Math.PI / 2); g.translate(0, sy * D.barY, D.barZ);
    bars.push(g);
  }
  return merge(bars);
}

/**
 * The crown, built along +Z from BORE_X and laid along +X: a neck, a taper hidden in the hollow, the fluted body whose
 * hollows run out into the outer chamfer (which draws their pointed ends), a smooth rim, and a matt ground with GS.
 * In its own plane x runs to 12 and y towards the dial's side: GS stands upright with the dial up, as on the maker's
 * side-crown picture. (A screwed crown stops anywhere; on side-crown-wornandwound-2 it lies on its back.)
 */
function crown(F) {
  const Rc = D.crownR, z0 = D.crownX0 - BORE_X, z1 = D.crownX1 - BORE_X, z2 = D.crownX2 - BORE_X, n = D.crownFlutes, low = Rc - FLUTE_DEPTH;
  // round one flute: the land's two edges close together so that they stay crisp, the hollow a shallow arc between
  const h = FLUTE_SHARE / 2, us = [-h - 0.012, -h, -h * 0.8, -h * 0.55, -h * 0.28, 0, h * 0.28, h * 0.55, h * 0.8, h, h + 0.012, 0.5], cols = [];
  for (let k = 0; k < n; k++) for (const u of us) cols.push([(k + u) * TAU / n, Math.abs(u) >= h ? Rc : Rc - FLUTE_DEPTH * (1 - Math.abs(u / h) ** 1.6)]);
  // Each column runs up its flute and stops exactly where the hollow leaves the turned blank, at both ends. So the arches
  // are clean curves with a crease along them, not steps of the grid.
  const c0 = z0 + 0.3, c1 = z1 - 0.5, drop = FLUTE_DEPTH + 0.02;
  const footAt = (r) => c0 - 0.3 * (Rc - r) / 0.42, archAt = (r) => c1 + 0.36 * (Rc - r) / drop;
  const ring = (rows, at, tone) => gridGeo(rows, cols.length, (i, j, o) => {
    const [r, z] = at(i / (rows - 1), cols[j][1]);
    o[0] = r * Math.cos(cols[j][0]); o[1] = r * Math.sin(cols[j][0]); o[2] = z;
  }, null, { closedJ: true, flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = tone((Rc - cols[j][1]) / FLUTE_DEPTH); } });
  const body = merge([
    ring(2, (t) => [lerp(2.18, Rc - 0.42, t), z0], () => 0.7),
    ring(2, (t, r) => [lerp(Rc - 0.42, r, t), lerp(z0, footAt(r), t)], () => 0.7),
    ring(4, (t, r) => [r, lerp(footAt(r), archAt(r), t)], (d) => 1 - 0.4 * d),
    ring(3, (t, r) => [lerp(r, low - 0.02, t), lerp(archAt(r), z1 - 0.14, t)], () => 1),
    ring(3, (t) => [lerp(low - 0.02, RIM_R - 0.06, t), lerp(z1 - 0.14, z1 + 0.02, t)], () => 1),
  ]);
  const e = 0.12, f = 0.05, zg = z2 - GROUND_DROP;
  const smooth = lathe([
    [[2.2, -0.1], [2.2, z0 + 0.02]],
    [[RIM_R - 0.05, z1 - 0.02], [RIM_R, z1 + 0.05], [RIM_R, z2 - e]],
    arc(RIM_R - e, z2 - e, e, 0, Math.PI / 2, 7),
    [[RIM_R - e, z2], [GROUND_R + f, z2]],
    arc(GROUND_R + f, z2 - f, f, Math.PI / 2, Math.PI, 4),
    [[GROUND_R, z2 - f], [GROUND_R, zg - 0.02]],
  ], { segs: 112 });
  const ground = lathe([[[GROUND_R + 0.02, zg], [GROUND_R / 2, zg], [0, zg]]], { segs: 72 });
  const k = GS_W / 2.82, relief = new THREE.ExtrudeGeometry(markShapes(GS_DIAL, k), { depth: GROUND_DROP - 0.09, bevelThickness: 0.06, bevelSize: 0.055, bevelOffset: -0.06, bevelSegments: 2, curveSegments: 1 });
  relief.translate(0, 0, zg - 0.01);
  // darker than the blasted metal elsewhere, as on both close pictures: the raised letters must stand out from it
  const matt = F.tiBlast.clone();
  matt.color.set(GROUND_COL);
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(body, F.tiMirrorAO, 'crown flutes'), part(smooth, F.tiMirror, 'crown rim'), part(ground, matt, 'crown ground'), part(relief, F.tiMirror, 'crown GS'));
  g.matrixAutoUpdate = false;
  g.matrix.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(BORE_X, 0, D.crownZ);
  return g;
}

export async function buildCase({ F, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const right = quarter(true), left = quarter(false), all = { mirror: [], satin: [], bore: [], deep: [], dark: [], bar: [] };
  for (const [q, sx] of [[right, 1], [left, -1]]) for (const sy of [1, -1]) for (const k in all) for (const g of q[k]) all[k].push(turned(g, sx, sy));
  const mid = between();
  group.add(
    part(merge(all.mirror), F.tiMirror, 'case shoulders and flanks'),
    part(merge([...all.satin, mid.floor]), F.tiSatin, 'case tops, undersides and lug insides'),
    part(merge(all.bore), F.tiMirrorAO, 'crown hollow'),
    part(merge([...all.deep, mid.recess]), F.dark, 'case recesses'),
    part(mid.band, F.tiMirror, 'case band between the lugs'),
    part(merge(all.dark), F.dark, 'lug holes'),
    part(merge([...all.bar]), F.steel, 'spring bar ends'),
    part(springBars(), F.steel, 'spring bars'),
    part(closures(), F.dark, 'case floor and ceiling', { cast: false }),
    crown(F),
  );
  group.updateMatrixWorld(true);

  // What was really built, against dims.js.
  if (report) {
    const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
    const box = new THREE.Box3().setFromObject(group.getObjectByName('case shoulders and flanks')), tops = new THREE.Box3().setFromObject(group.getObjectByName('case tops, undersides and lug insides'));
    const whole = new THREE.Box3().setFromObject(group);
    let triangles = 0, moved = 0, off = 0, crownT = 0;
    group.traverse((o) => { if (o.isMesh) { const t = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; triangles += t; if (o.name.startsWith('crown')) crownT += t; } });
    for (let a = 0; a <= LINE_END; a += 0.2) { const b = lineB(a), c = lineC(a), f = lineF(a); moved = Math.max(moved, Math.abs(bz(a) - b.z), Math.abs(cx(a) - OUTLINE(a)), Math.abs(cz(a) - c.z), Math.abs(fz(a) - f.z)); off = Math.max(off, Math.abs(bx(a) - b.x), Math.abs(cx(a) - c.x), Math.abs(fx(a) - f.x)); }
    report.case = { across: +(-2 * box.min.x).toFixed(3), lugToLug: +(tops.max.y - tops.min.y).toFixed(3), top: +tops.max.z.toFixed(3), low: +tops.min.z.toFixed(3), crownEnd: +whole.max.x.toFixed(3), linesMoved: +moved.toFixed(3), outlineOffDims: +off.toFixed(3), triangles, crown: crownT };
    const c = report.case;
    warn(Math.abs(c.across - 2 * D.caseR) < 0.08, `${c.across} across, not ${2 * D.caseR}`);
    warn(Math.abs(c.lugToLug - 2 * D.lugTipY) < 0.05, `the lugs are ${c.lugToLug} tip to tip`);
    warn(Math.abs(c.top - D.caseTopZ) < 0.04, `the brushed top is at ${c.top}`);
    warn(Math.abs(c.crownEnd - D.crownX2) < 0.02, `the crown ends at ${c.crownEnd}`);
    for (let a = 0; a <= 24; a += 0.5) {
      warn(cx(a) - bx(a) > 0.12 && bz(a) - cz(a) > 0.6, `the shoulder vanishes at y ${a}`);
      warn(cx(a) > fx(a) && cz(a) - fz(a) > 1.2, `the flank is upside down or too thin at y ${a}`);
      if (a < D.bezelR) warn(bx(a) >= Math.sqrt(D.bezelR ** 2 - a * a) - 0.001, `the brushed top runs in under the bezel at y ${a}`);
    }
    warn(moved < 0.06, `fairing moved a line by ${c.linesMoved}`);
    warn(off < 0.28, `the outline lies ${c.outlineOffDims} from dims.js`);
    warn(triangles <= 90000 && crownT <= 25000, `${triangles} triangles, ${crownT} in the crown`);
  }
  return { group };
}
