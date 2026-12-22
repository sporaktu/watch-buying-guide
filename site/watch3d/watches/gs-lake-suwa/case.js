// The case of the Lake Suwa: mid-case with its four lugs, crown, front crystal and the dark inside. Millimetres; shared
// sizes are dims.js's.
//
// The long faces (brushed flank, polished facet over it, brushed lug tops, polished slope under it) are each one sheet from
// the lug tip at 6 to the lug tip at 12, so that a reflection runs along the whole side without a seam. They hang on edge
// lines, [x, z] at a height y. Two planes end every lug: the end face, and the undercut below it. Each edge line is
// followed to the plane that cuts it. Between a brushed and a polished face stands a bright line EDGE wide.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE as T, gridGeo, lathe, merge, flatRing, rng } from '../../kit/geo.js';
import { D, halfX, flankTop, flankUnder, ridgeX, ridgeZ, lugTop, lugUnder, curve } from './dims.js';
import { GS, raisedMark } from './emblem.js';

const IN = D.lugGap / 2;
const EDGE = 0.045;         // [R] bright line along the long edges
const LIFT = 0.03;          // [E] the end faces stand this far out of their softened rims
const TIP = D.lugTipY - LIFT, OUT = D.lugTipOuterY - LIFT;
const LEAN = 0.2;           // [R] NOT IN DIMS: the end face leans back 0.2 in 1 going up (side-levelled.png, both ends)
const UNDER_IN = 1.0;       // [R] NOT IN DIMS: the slope under the flank is this wide in plan, back-angled picture
const UNDER_MIN = -2.62;    // NOT IN DIMS: the lugs' underside levels off here; lugUnder() run on would reach -3.2
const WEDGE = 0.6;          // [E] fall of the polished inner facet beside the end link, per mm across
const WALL_TOP = 6.92;      // top of the wall under the bezel, just below the collar
const CUFF = 18.6;          // [E] the dark groove under the bezel is this deep
const COLLAR_Y = 8.5;       // the ridge leaves the collar's height here (dims ridgeZ), and the lug's brushed top begins
const STRAIGHT = 18;        // rows lie square across the lug up to here; from here on they lean over to the end planes

const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const softMin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; };
const towards = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l]; };

// ---- the edge lines, for y >= 0 ----

const topZ = (x, y) => softMin(lugTop(x, y), D.collarZ, 0.12);
const underZ = (y) => -softMin(-lugUnder(y), -UNDER_MIN, 0.3);
// [R] the line between a lug's brushed top and the polished facet beside the end link, front picture
const wedge = curve([[13, 13.2], [15, 12.75], [18, 12.06], [21.2, 11.33], [22, 11]]);
const wedgeX = (y) => (y >= 22 ? IN : Math.max(IN, wedge(y)));
const wedgeFoot = (y) => topZ(wedgeX(y), y) - WEDGE * (wedgeX(y) - IN);
const flankHi = (y) => [halfX(y), flankTop(y)], ridge = (y) => [ridgeX(y), ridgeZ(y)];
const flankLo = (y) => [halfX(y), flankUnder(y)], sole = (y) => [halfX(y) - UNDER_IN, underZ(y)];
const L = {
  flankLo: (y) => [halfX(y), flankUnder(y) + EDGE], flankHi: (y) => [halfX(y), flankTop(y) - EDGE],
  facetLo: (y) => towards(flankHi(y), ridge(y), EDGE), facetHi: (y) => towards(ridge(y), flankHi(y), EDGE * 0.6),
  topOut: (y) => { const x = ridgeX(y) - EDGE * 0.6; return [x, topZ(x, y)]; },
  slopeOut: (y) => towards(flankLo(y), sole(y), EDGE), slopeIn: (y) => towards(sole(y), flankLo(y), EDGE),
  soleOut: (y) => [halfX(y) - UNDER_IN - EDGE, underZ(y)],
};

// ---- the two planes that end a lug ----

const across = (TIP - OUT) / (halfX(D.lugTipOuterY) - IN);
const endPlane = (x, z) => TIP - across * (x - IN) - LEAN * (z - D.lugTipZ);
const cutBack = (() => { const y = D.lugTipUnderY, x = halfX(y), z = flankUnder(y); return (TIP - across * (x - IN) - y) / (D.lugTipZ - z); })();
const cutPlane = (x, z) => TIP - across * (x - IN) - cutBack * (D.lugTipZ - z);
const END_N = unit([across, 1, LEAN]), CUT_N = unit([across, 1, -cutBack]);
function unit(v) { const l = Math.hypot(...v); return v.map(c => c / l); }
/** y at which an edge line runs into a plane. */
const stop = (line, plane) => { let a = 17, b = 25; for (let k = 0; k < 40; k++) { const y = (a + b) / 2, [x, z] = line(y); if (y < plane(x, z)) a = y; else b = y; } return a; };

// Rows, as a run from tip to tip: |u| up to STRAIGHT is y itself, then on to 1 more for the last stretch.
const ROWS = (() => { const h = []; for (let i = 0; i < 72; i++) h.push(i * STRAIGHT / 72); for (let i = 0; i <= 14; i++) h.push(STRAIGHT + i / 14); return [...h.slice(1).reverse().map(v => -v), ...h]; })();
const yAt = (u, end) => { const a = Math.abs(u); return a <= STRAIGHT ? a : mix(STRAIGHT, end, a - STRAIGHT); };

/**
 * A sheet through rows of points, turned to face `out`. `even` (mm) averages the normals along the rows over that
 * distance, so that a long mirror carries a reflection without ripples.
 */
function sheet(rows, uv, out, { even = 0, color = null } = {}) {
  const make = (flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { const p = rows[i][j]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; },
    (i, j, o) => { const t = uv(rows[i][j]); o[0] = t[0]; o[1] = t[1]; }, { flip, color: color ? (i, j, o) => { o[0] = o[1] = o[2] = color(rows[i][j]); } : null });
  let g = make(false), sum = 0;
  const N = g.attributes.normal, P = g.attributes.position;
  for (let k = 0; k < P.count; k++) { const d = out([P.getX(k), P.getY(k), P.getZ(k)]); sum += d[0] * N.getX(k) + d[1] * N.getY(k) + d[2] * N.getZ(k); }
  if (sum < 0) g = make(true);
  if (even) {
    const n = g.attributes.normal, w = rows[0].length, h = rows.length, old = Float32Array.from(n.array);
    for (let j = 0; j < w; j++) for (let i = 0; i < h; i++) {
      const y = rows[i][j][1], reach = even * 2, s = [0, 0, 0];
      for (const step of [-1, 1]) for (let k = step < 0 ? i : i + 1; k >= 0 && k < h; k += step) {
        const d = Math.abs(rows[k][j][1] - y); if (d > reach + 1e-9) break;
        const span = (Math.abs(rows[Math.min(h - 1, k + 1)][j][1] - rows[Math.max(0, k - 1)][j][1])) * Math.exp(-2 * (d / even) ** 2);
        for (let c = 0; c < 3; c++) s[c] += old[(k * w + j) * 3 + c] * span;
      }
      const l = Math.hypot(...s) || 1; n.setXYZ(i * w + j, s[0] / l, s[1] / l, s[2] / l);
    }
  }
  // where a sheet closes to nothing there is no normal to work out: it takes the way the sheet faces
  const n = g.attributes.normal, p = g.attributes.position;
  for (let k = 0; k < n.count; k++) if (Math.hypot(n.getX(k), n.getY(k), n.getZ(k)) < 0.5) n.setXYZ(k, ...unit(out([p.getX(k), p.getY(k), p.getZ(k)])));
  return g;
}

/** Triangles in a plane chart: loop (and holes) of [a, b], `lift` puts a chart point in space, `normal` its normal there. */
function patch(loop, holes, lift, normal, uv, color = null) {
  const v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  const pts = [loop, ...holes].flat(), P = pts.map(lift), N = P.map(normal), I = [];
  // Slivers along a bent edge have no sure direction of their own, so one answer, summed over all, turns every triangle.
  let sum = 0;
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(loop), holes.map(v2))) {
    const ccw = (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[c][0] - pts[a][0]) > 0, [e, f] = ccw ? [b, c] : [c, b];
    const u = P[e].map((v, k) => v - P[a][k]), w = P[f].map((v, k) => v - P[a][k]), n = N[a];
    sum += (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2];
    I.push(a, e, f);
  }
  if (sum < 0) for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]];
  return geometry(P, N, P.map(uv), I, color ? P.map(p => [0, 0, 0].fill(color(p))) : null);
}
function geometry(P, N, U, I, C = null) {
  const g = new THREE.BufferGeometry(), put = (name, l, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(l.flat(), n));
  put('position', P, 3); put('normal', N, 3); put('uv', U, 2); if (C) put('color', C, 3);
  g.setIndex(I);
  return g;
}

/** A flat polished face with a softened rim: the rim is the given loop, the face stands LIFT in front of it. */
function facet(loop, n, soft = 0.07) {
  const m = [0, 1, 2].map(c => loop.reduce((s, p) => s + p[c], 0) / loop.length), k = loop.length, P = [], N = [], I = [];
  const sub = (a, b) => a.map((v, c) => v - b[c]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const inward = loop.map((p, i) => { let e = cross(n, unit(sub(loop[(i + 1) % k], p))); if (dot(e, sub(m, p)) < 0) e = e.map(v => -v); return e; });
  const top = loop.map((p, i) => {                                    // where the two neighbouring edges, moved in, cross
    const a = inward[(i + k - 1) % k], b = inward[i], s = soft / Math.max(0.3, 1 + dot(a, b));
    return p.map((v, c) => v + (a[c] + b[c]) * s + n[c] * LIFT);
  });
  const tri = (a, b, c, na, nb, nc) => { const f = cross(sub(b, a), sub(c, a)), at = P.length; if (dot(f, f) < 1e-16) return; if (dot(f, n) > 0) { P.push(a, b, c); N.push(na, nb, nc); } else { P.push(a, c, b); N.push(na, nc, nb); } I.push(at, at + 1, at + 2); };
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k, side = unit(n.map((v, c) => 0.75 * v - 0.66 * inward[i][c]));
    if (i > 0 && j > 0) tri(top[0], top[i], top[j], n, n, n);
    tri(loop[i], loop[j], top[j], side, side, n); tri(loop[i], top[j], top[i], side, n, n);
  }
  return geometry(P, N, P.map(p => [p[1] / T, p[0] / T]), I);
}

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// ---- mid-case and lugs ----

function body(M, F) {
  const flanks = [], tops = [], polished = [], inner = [], bores = [], dark = [];
  const ends = Object.fromEntries(Object.entries(L).map(([k, line]) => [k, stop(line, /flankLo|slope|sole/.test(k) ? cutPlane : endPlane)]));
  const at = (k, y) => { const [x, z] = L[k](y); return [x, y, z]; }, tip = (k) => at(k, ends[k]);
  const flankSlope = (y) => { let s = 0; for (let k = -6; k <= 6; k++) { const a = y + k * 0.2; s += (halfX(a + 0.05) - halfX(a - 0.05)) / 0.1; } return s / 13; };   // evened, as `even`
  // The studio cannot show the crown in the flank behind it: a little shade stands in for that.
  const shade = (p) => { const d = Math.max(0, Math.hypot(p[1], p[2] - D.crownZ) - 3.0); return p[0] > 0 ? 1 - 0.6 * Math.exp(-d * d / 0.6) : 1; };

  // Columns of the lug's top, from the wall under the bezel or the wedge line out to the ridge.
  const COLS = 6, topAt = (y, f) => { const xi = Math.max(wedgeX(y), Math.sqrt(Math.max(0, CUFF * CUFF - y * y))), x = mix(xi, L.topOut(y)[0], f); return [x, topZ(x, y)]; };
  const topEnd = Array.from({ length: COLS + 1 }, (_, j) => stop((y) => topAt(y, j / COLS), endPlane));

  for (const sx of [1, -1]) {
    const side = (rows) => rows.map(r => r.map(p => [sx * p[0], p[1], p[2]]));
    const strip = (a, b, n = 1) => side(ROWS.map(u => { const s = u < 0 ? -1 : 1, p = at(a, yAt(u, ends[a])), q = at(b, yAt(u, ends[b])); return Array.from({ length: n + 1 }, (_, j) => { const r = mix3(p, q, j / n); return [r[0], s * r[1], r[2]]; }); }));
    const alongY = (p) => [p[1] / T, p[2] / T], flat = (p) => [p[1] / T, p[0] / T];
    const mid = ROWS.filter(u => Math.abs(u) <= STRAIGHT);
    flanks.push(sheet(mid.map(u => { const y = Math.abs(u), lo = at('flankLo', y), hi = at('flankHi', y); return Array.from({ length: 13 }, (_, j) => { const r = mix3(lo, hi, j / 12); return [sx * r[0], u, r[2]]; }); }), alongY, () => [sx, 0, 0], { even: 1, color: shade }));
    polished.push(
      sheet(strip('flankHi', 'facetLo'), alongY, () => [sx, 0, 0.6], { even: 1 }),
      sheet(strip('facetLo', 'facetHi', 6), flat, () => [sx, 0, 1], { even: 1.6 }),
      sheet(strip('facetHi', 'topOut'), flat, () => [0.3 * sx, 0, 1], { even: 1 }),
      sheet(strip('flankLo', 'slopeOut'), alongY, () => [sx, 0, -0.6], { even: 1 }),
      sheet(strip('slopeOut', 'slopeIn', 6), flat, () => [sx, 0, -1], { even: 1.6 }),
      sheet(strip('slopeIn', 'soleOut'), flat, () => [0.3 * sx, 0, -1], { even: 1 }),
    );
    // Hair along the lug, a little askew as in the front picture (between the outer edge and the end link).
    const hair = (p) => { const x = Math.abs(p[0]), y = Math.abs(p[1]); return [(y - 0.25 * x) / T, (x + 0.25 * y) / T]; };
    for (const sy of [1, -1]) {
      const put = (p) => [sx * p[0], sy * p[1], p[2]], quarter = (rows) => rows.map(r => r.map(put));
      const rows = ROWS.filter(u => u >= 0);
      // Beside 3 and 9 it is only the narrow collar under the bezel, which is polished; the hair begins where the lug does.
      const topRows = (l) => quarter(l.map(u => topEnd.map((e, j) => { const y = yAt(u, e), [x, z] = topAt(y, j / COLS); return [x, y, z]; })));
      tops.push(sheet(topRows(rows.filter(u => u >= COLLAR_Y)), hair, () => [0, 0, 1], { even: 0.8 }));
      polished.push(sheet(topRows(rows.filter(u => u <= COLLAR_Y)), flat, () => [0, 0, 1]));

      // The polished facet beside the end link: from the wedge line down to the lug's inner edge, starting inside the wall.
      const from = (f) => { let y = 15; for (let k = 0; k < 20; k++) y = Math.sqrt(18.7 ** 2 - mix(IN, wedgeX(y), f) ** 2); return y; }, WE = 21.99;
      polished.push(sheet(quarter(Array.from({ length: 25 }, (_, i) => [0, 0.5, 1].map(f => { const y = mix(from(f), WE, i / 24); return [mix(IN, wedgeX(y), f), y, mix(wedgeFoot(y), topZ(wedgeX(y), y), f)]; }))), flat, () => [-sx, 0, 1], { even: 0.6 }));

      // The lug's underside, from beside the back ring to the undercut.
      const R0 = D.underR, inX = (y) => Math.max(IN, Math.sqrt(Math.max(0, R0 * R0 - y * y)));
      const soleAt = (y, f) => [mix(inX(y), Math.max(inX(y), L.soleOut(y)[0]), f), underZ(y)], soleEnd = [0, 0.25, 0.5, 0.75, 1].map(f => stop((y) => soleAt(y, f), cutPlane));
      polished.push(sheet(quarter(ROWS.filter(u => u >= 0).map(u => soleEnd.map((e, j) => { const y = yAt(u, e), [x, z] = soleAt(y, j / 4); return [x, y, z]; }))), flat, () => [0, 0, -1], { even: 1 }));
      // and the dark step between it and the back ring
      dark.push(sheet(quarter(Array.from({ length: 25 }, (_, i) => { const y = mix(0, Math.sqrt(R0 * R0 - IN * IN), i / 24), x = Math.sqrt(R0 * R0 - y * y), k = (D.wallR - 0.03) / R0; return [[x, y, underZ(y)], [x, y, 0.05], [x * k, y * k, 0.05]]; })), flat, (p) => [-p[0], -p[1], -1]));

      // The two end faces.
      const topRow = topEnd.map((e, j) => { const [x, z] = topAt(e, j / COLS); return [x, e, z]; });
      const low = [IN, TIP, D.lugTipZ], corner = [halfX(OUT), endPlane(halfX(OUT), D.lugTipZ), D.lugTipZ];
      const n = (v) => put(v), soleRow = soleEnd.map((e, j) => { const [x, z] = soleAt(e, j / 4); return [x, e, z]; });
      polished.push(facet([low, corner, tip('flankHi'), tip('facetLo'), tip('facetHi'), ...[...topRow].reverse()].map(put), n(END_N)),
        facet([low, corner, tip('flankLo'), tip('slopeOut'), tip('slopeIn'), ...[...soleRow].reverse()].map(put), n(CUT_N)));

      // The flank's end with its drilled hole, then the lug's inner face with the same hole.
      const hole = Array.from({ length: 40 }, (_, k) => [D.holeY + D.holeR * Math.cos(TAU * k / 40), D.holeZ + D.holeR * Math.sin(TAU * k / 40)]);
      const last = ROWS.filter(u => u >= STRAIGHT), yz = (k) => last.map(u => { const y = yAt(u, ends[k]); return [y, L[k](y)[1]]; });
      const lo = yz('flankLo'), hi = yz('flankHi').reverse(), seam = Array.from({ length: 11 }, (_, i) => { const y = STRAIGHT; return [y, mix(L.flankHi(y)[1], L.flankLo(y)[1], (i + 1) / 12)]; });
      flanks.push(patch([...lo, [corner[1], corner[2]], ...hi, ...seam], [hole], ([y, z]) => put([halfX(y), y, z]), (p) => put(unit([1, -flankSlope(Math.abs(p[1])), 0])), alongY, shade));
      // below z = 0 it keeps outside the back ring; above, it runs on into the wall
      const y0 = Math.sqrt(18.75 ** 2 - IN * IN), yr = Math.sqrt(R0 * R0 - IN * IN), inHi = [], inLo = [[y0, 0.04], [yr, 0.04]], yb = soleRow[0][1];
      for (let i = 0; i <= 30; i++) { const a = mix(yr, yb, i / 30); inLo.push([a, underZ(a)]); }
      // its upper edge goes through the very points of the faces it meets, or slivers would show
      for (const u of [...rows].reverse()) { const y = yAt(u, topEnd[0]); if (y > WE + 0.02) inHi.push([y, topZ(IN, y)]); }
      for (let i = 24; i >= 0; i--) { const y = mix(from(0), WE, i / 24); inHi.push([y, wedgeFoot(y)]); }
      inner.push(patch([...inLo, [TIP, D.lugTipZ], ...inHi], [hole], ([y, z]) => put([IN, y, z]), () => [-sx, 0, 0], alongY));
      const ring = (x) => [...hole, hole[0]].map(([y, z]) => put([typeof x === 'number' ? x : x(y), y, z])), inwards = (p) => [0, sy * D.holeY - p[1], D.holeZ - p[2]];
      bores.push(sheet([ring(IN), ring((y) => halfX(y))], alongY, inwards), patch(hole, [], ([y, z]) => put([12.5, y, z]), () => [sx, 0, 0], alongY));
    }
  }

  // The wall between the lugs, all the way round: upright, hollow by 0.16, with a soft edge under the bezel.
  const hollow = Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [D.wallR - 0.16 * Math.sin(Math.PI * t), mix(1.6, WALL_TOP - 0.1, t)]; });
  polished.push(lathe([[[D.wallR, 0.01], [D.wallR, 1.6]], hollow, [[D.wallR, WALL_TOP - 0.1], [D.wallR - 0.03, WALL_TOP - 0.03], [D.wallR - 0.1, WALL_TOP]], [[D.wallR - 0.1, WALL_TOP], [CUFF - 0.05, WALL_TOP]]], { segs: 240 }));

  // Dark: the groove under the bezel, the inside from the back ring up to the dial, and behind the flange.
  dark.push(lathe([
    [[CUFF, 6.85], [CUFF, D.bezelZ0 + 0.1]], [[17.4, 0.02], [17.4, 5.6]], [[17.4, 5.6], [16.12, 5.6]], [[16.12, 5.6], [16.12, 7.58]], [[D.wallR - 0.02, 0.03], [17.4, 0.03]],
  ], { segs: 160 }));
  const inside = M.gasket.clone(); inside.name = 'case inside'; inside.side = THREE.DoubleSide;
  return [
    part(merge(flanks), M.brushedAO, 'case flanks'), part(merge(tops), M.brushed, 'lug tops'), part(merge(polished), F.zaratsu, 'case polish'),
    part(merge(inner), M.satin, 'lug inner faces'), part(merge([...dark, ...bores]), inside, 'case inside', { cast: false }),
  ];
}

// ---- crown ----

const LAND = 0.16, FLOOR = 0.07;   // [E] width of a tooth's flat crest and of the floor between two; narrow, as the front and end-on pictures show
const CONE = 0.45;                 // [R] length of the turned chamfer at each end of the teeth
const CONE_R = 2.95;               // [R] radius it comes down to
const FACE = D.crownX2 - 0.26;     // [E] the matt face lies this much inside the rim, which is the crown's outermost point
const LETTERS = 4.05;              // [R] width of the GS: 0.8 of the matt face, both end-on pictures

/** Built along +Z, z being the distance from the middle of the watch, then laid along +X with the letters' tops to the dial. */
function crown(M, F) {
  const R = D.crownR, r0 = D.crownRootR, step = TAU / D.crownTeeth, pts = [];
  for (let k = 0; k < D.crownTeeth; k++) for (const [w, r] of [[-LAND / 2, R], [LAND / 2, R], [step * r0 / 2 - FLOOR / 2, r0], [step * r0 / 2 + FLOOR / 2, r0]]) pts.push([r, k * step + w / r]);
  const P = [], N = [], U = [], I = [];
  const quad = (a, b, c, d, n) => { const i = P.length; P.push(a, b, c, d); for (let k = 0; k < 4; k++) { N.push(n[k]); U.push([0, 0]); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const back = (r) => D.crownX0 + CONE * (r - CONE_R) / (R - CONE_R), front = (r) => D.crownX1 - CONE * (r - CONE_R) / (R - CONE_R), k = CONE / (R - CONE_R);
  const xyz = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z], cone = (a, s) => unit([k * Math.cos(a), k * Math.sin(a), s]);
  pts.forEach(([ra, a], i) => {
    const [rb, b0] = pts[(i + 1) % pts.length], b = b0 < a - 1 ? b0 + TAU : b0, land = i % 4 === 0;
    const A = xyz(ra, a, 0), B = xyz(rb, b, 0), f = unit([B[1] - A[1], A[0] - B[0], 0]), na = land ? [Math.cos(a), Math.sin(a), 0] : f, nb = land ? [Math.cos(b), Math.sin(b), 0] : f;
    quad(xyz(ra, a, back(ra)), xyz(rb, b, back(rb)), xyz(rb, b, front(rb)), xyz(ra, a, front(ra)), [na, nb, nb, na]);
    quad(xyz(ra, a, front(ra)), xyz(rb, b, front(rb)), xyz(CONE_R, b, D.crownX1), xyz(CONE_R, a, D.crownX1), [cone(a, 1), cone(b, 1), cone(b, 1), cone(a, 1)]);
    quad(xyz(CONE_R, a, D.crownX0), xyz(CONE_R, b, D.crownX0), xyz(rb, b, back(rb)), xyz(ra, a, back(ra)), [cone(a, -1), cone(b, -1), cone(b, -1), cone(a, -1)]);
  });
  // The rim: a rounded polished ring, falling inwards to the matt face.
  const rm = (CONE_R + D.crownFaceR) / 2 + 0.02, rw = CONE_R - 0.02 - rm, bow = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [rm + rw * Math.cos(a), D.crownX2 - 0.2 + 0.2 * Math.sin(a)]; });
  const rim = lathe([[[CONE_R, D.crownX1 - 0.01], [CONE_R - 0.02, D.crownX2 - 0.2]], bow, [[rm - rw, D.crownX2 - 0.2], [rm - rw - 0.02, FACE - 0.05]]], { segs: 160 });
  const neck = lathe([[[D.crownNeckR, 19], [D.crownNeckR, D.crownX0 + 0.05]], [[CONE_R, D.crownX0], [0, D.crownX0]].reverse()], { segs: 64 });
  const letters = raisedMark(GS, { width: LETTERS, z0: FACE - 0.02, z1: D.crownX2 - 0.01, bevel: 0.06 }).flatMap(g => [g.top, g.edge]);
  for (const l of letters) if (!l.index) l.setIndex(Array.from({ length: l.attributes.position.count }, (_, i) => i));   // merge() wants all or none
  // [E] the ground is blasted: fine even pits, darker than the letters in every picture
  const n = 128, pits = new Uint8Array(n * n * 4), rand = rng(9);
  for (let i = 0; i < n * n; i++) { pits[4 * i] = 128 + (rand() - 0.5) * 110; pits[4 * i + 1] = 128 + (rand() - 0.5) * 110; pits[4 * i + 2] = 235; pits[4 * i + 3] = 255; }
  const tooth = new THREE.DataTexture(pits, n, n);
  tooth.wrapS = tooth.wrapT = THREE.RepeatWrapping; tooth.generateMipmaps = true; tooth.minFilter = THREE.LinearMipmapLinearFilter; tooth.magFilter = THREE.LinearFilter; tooth.anisotropy = M.maxAniso || 1; tooth.needsUpdate = true;
  const matt = new THREE.MeshPhysicalMaterial({ name: 'crown ground', color: 0x9c9ea2, metalness: 1, roughness: 0.46, normalMap: tooth, normalScale: new THREE.Vector2(0.4, 0.4) });
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(geometry(P, N, U, I), F.edge, 'crown teeth'), part(merge([rim, ...letters]), F.zaratsu, 'crown rim and letters'),
    part(flatRing(0, D.crownFaceR + 0.05, FACE, { segs: 96, tile: 2.6 }), matt, 'crown face', { cast: false }), part(neck, M.gasket, 'crown neck'));
  // letters' right (+x) goes to 12 o'clock (+Y), their tops (+y) to the dial side (+Z), the axis (+z) to 3 o'clock (+X)
  g.matrixAutoUpdate = false;
  g.matrix.set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, D.crownZ, 0, 0, 0, 1);
  return g;
}

// ---- crystal ----

const SEAT = 7.62;          // [E] the polished step the crystal stands on, a hair over dial.js's wall (rehautZ)

function crystal(M, F) {
  const R = D.glassR - 0.05, S = D.glassDome, Q = D.glassInnerDome, c = 0.22;
  const dome = (r) => D.glassTop - S + Math.sqrt(S * S - r * r), under = (r) => D.glassUnder - Q + Math.sqrt(Q * Q - r * r);
  const row = (r1, n, z) => Array.from({ length: n + 1 }, (_, i) => { const r = r1 * (1 - i / n); return [r, z(r)]; });
  const outer = M.crystal.clone(), inner = M.crystalInner.clone();        // own copies: other parts share M
  outer.name = 'crystal outside'; inner.name = 'crystal inside';
  outer.specularIntensity = 0.13; inner.specularIntensity = 0.07;
  // The kit's glass only adds reflections; its ground edge also has a faint pale body.
  const edge = new THREE.MeshPhysicalMaterial({ name: 'crystal edge', color: 0x8b9399, metalness: 0, roughness: 0.25, transparent: true, opacity: 0.16, depthWrite: false });
  // the middle of a dome looks straight up, or a lamp leaves a dot there
  const domed = (runs, segs) => { const g = lathe(runs, { segs }), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getY(i)) < 1e-6) g.attributes.normal.setXYZ(i, 0, 0, 1); return g; };
  const g = new THREE.Group(), glass = { cast: false, receive: false }, zc = dome(R - c) - 0.1;
  g.name = 'crystal';
  [[domed([[[R, SEAT + 0.02], [R, zc]], [[R, zc], [R - c, dome(R - c)]], row(R - c, 24, dome)], 200), outer, 'crystal', 20],
    [domed([row(D.flangeR - 0.05, 16, under)], 160), inner, 'crystal underside', 19],
    [lathe([[[R - 0.01, SEAT + 0.02], [R - 0.01, zc]], [[R - 0.01, zc], [R - c, dome(R - c) - 0.01]]], { segs: 200 }), edge, 'crystal edge', 18]]
    .forEach(([geo, mat, name, order]) => { const m = part(geo, mat, name, glass); m.renderOrder = order; g.add(m); });
  return [g, part(lathe([[[D.glassR + 0.15, SEAT], [D.flangeR, SEAT]]], { segs: 160 }), F.edge, 'glass seat', { cast: false })];
}

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'head';
  const steel = body(M, F);
  group.add(...steel, crown(M, F), ...crystal(M, F));
  const box = new THREE.Box3();
  for (const m of steel) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const long = box.max.y - box.min.y;
  if (!(Math.abs(long - 2 * D.lugTipY) < 0.08)) report?.warnings.push(`case: ${long.toFixed(2)} from lug tip to lug tip, should be ${2 * D.lugTipY}`);
  return { group };
}
