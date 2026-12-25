// The Constellation's integrated steel body and its crown. No lugs: the flanks run straight in to the ends at 12 and 6, where the
// bracelet's first bar lies in a hollow over a tongue of the case. Nothing here moves.
//
// The top is a cone round the dial's axis, cut at each end by the half-moon's flat facet. Outside the top edge follows a narrow
// polished bevel down to the widest line; from there the tall flank leans IN to its foot, and a lower bevel runs on to the underside
// (131.20.28.60.55.002, pictures landscape3 and portrait3, straight at the crown's side; the backs of all three sizes) [R].
//
// The watches with a polished top have polished flanks; on the brushed ones the tall flank is brushed along its length and only the
// two bevels are polished: so in the same pictures, in 131.10.28.60.03.001 picture 2 and in Monochrome's photographs of the 29.
//
// One quarter is drawn and turned over to the other three. Neighbouring faces take their border from the same list of points, so
// every edge is one line and nothing can open between them. Marks: [R] read off a picture, [E] estimated.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, insetPoly, lathe, merge } from '../../kit/geo.js';
import { OMEGA, scaled } from './letters.js';
import { mmCanvas } from '../../kit/type.js';
import { paintGlobe, paintSteel } from './marks.js';
import band from './band.js';
import { fit } from './finish.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (p, q, t) => p.map((v, k) => lerp(v, q[k], t));
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The part file for one size (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, own, flankX, coneZ } = size, { BAND } = size.part(band);

  // NOT IN DIMS: what dims.js lacks or has otherwise. The lead may move a row to its size's dims.js as case: { CASE: { ... } }.
  //   ridge     how far the widest line lies under the top edge [R]          foot      the tall flank's foot: inside the widest line, height [R]
  //   bevel     the lower bevel's inner edge inside the widest line [R]      turn      y where the underside turns up beside the tongue [R]
  //   ledge     (y, z) where that slope ends under the bar [R]               tongue, half   y of the tongue's end, and half its width [R]
  //   headR     hollow round the bar's heads, barR round the bar [R]         crownR, crownEnd   its radius, and the middle of its domed end [R]
  //   stepped   the tongue's underside lies level with the ledge, not with the case's own [R]     shade   the slope lies in the bar's shadow [R]
  //   lean      how much more foot and bevel stand in, a millimetre along the straight sides [R]
  //   teeth     grooves of the crown [R]                                     grain     the underside's brushing runs along this axis [R]
  //   marks     the 29's globe and its Stainless Steel, seen from behind with 12 up: middle, radius or length [R]
  const C = own('case', 'CASE', {
    12.5: { ridge: 0.43, foot: [0.59, 0.62], bevel: 1.23, turn: 11.0, ledge: [11.72, 0.62], tongue: 13.6, half: 2.6, shade: 0.6, lean: 0.052, headR: 1.16, barR: 1.1, crownR: 1.93, crownEnd: 13.98, teeth: 20, grain: 'y' },
    14: { ridge: 0.45, foot: [0.66, 0.65], bevel: 1.38, turn: 12.32, ledge: [13.08, 0.65], tongue: 15.1, half: 3.5, shade: 0.6, lean: 0.052, headR: 1.5, barR: 1.16, crownR: 2.15, crownEnd: 15.72, teeth: 20, grain: 'y' },
    14.5: { ridge: 0.5, foot: [0.55, 1.1], bevel: 1.45, turn: 13.8, ledge: [14.95, 0.35], tongue: 16.3, half: 2.7, stepped: true, lean: 0.018, headR: 1.41, barR: 1.16, crownR: 2.42, crownEnd: 16.74, teeth: 22, grain: 'x',
      marks: { globe: [-7.13, 12.47, 1.215], steel: [-5.4, -13.06, 5.45] } },
  }[D.clawX]);
  const TOP_IN_R = D.bezelR - 0.4, UNDER_IN_R = D.backR - 0.3, WALL_R = D.dialR + 0.3, FLOOR_Z = D.dialZ - 0.3;
  const TONGUE = C.half;
  const SKIN = 0.17;            // [E] steel left under the bar in the tongue
  const HEAD_DEEP = 0.45;       // [R] the heads' hollow, measured in from the bar's end
  const SOFT = { top: 0.08, ridge: 0.09, foot: 0.05, under: 0.05 };   // [R], [E] how far each long edge is eased to either side
  const CHAMFER = 0.04;         // [E] on the flanks' ends

  // ---- the corners: cone, facet, flank and end meet in one point.
  // NOT IN DIMS: endZ 2.871, 2.823 and 4.281 (28, 25, 29) for 2.9, 2.88 and 4.4; with those the half-moon's line ends beside the corner
  const Y0 = D.endY - D.endRound, CORNER_X = flankX(Y0, D.edgeIn), END_Z = coneZ(CORNER_X, Y0), S = D.facetSlope, K = Math.hypot(S, 1);
  const facetAt = (y) => END_Z + S * (Y0 - y);
  const FACET_N = [0, S / K, 1 / K];
  const coneN = (x, y) => { const r = Math.hypot(x, y) || 1; return unit([D.coneSlope * x / r, D.coneSlope * y / r, 1]); };
  /** y of the half-moon's line at x: where the facet cuts the cone. */
  function moonY(x) {
    let a = Y0 - 3, b = Y0;
    if (x >= CORNER_X) return Y0;
    for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (facetAt(m) > coneZ(x, m)) a = m; else b = m; }
    return (a + b) / 2;
  }

  // ---- the flank's section at y: [how far inside the widest line, height] from the cone down to the underside, its edges eased
  const grow = (y) => { const t = Math.abs(y) - D.flankY; return C.lean * (t + Math.hypot(t, 1.5)) / 2; };
  const STEPS = { top: 4, ridge: 4, foot: 3, under: 3 }, KNOTS = 4 + 4 + 4 + 3 + 3;
  function section(y) {
    const xe = flankX(y, D.edgeIn), zt = coneZ(xe, y), in0 = coneZ(xe - 0.5, y), g = grow(y);
    const V = [[D.edgeIn + 0.5, in0], [D.edgeIn, zt], [0, zt - C.ridge], [C.foot[0] + g, C.foot[1]], [C.bevel + g, 0], [C.bevel + g + 0.5, 0]];
    const run = V.slice(1).map((p, i) => unit([p[0] - V[i][0], p[1] - V[i][1]]));       // directions, from the top down
    const nor = run.map(([a, b]) => [-b, -a]);                                           // outward: x is the flank's own, so an inset counts backwards
    const f = clamp01((Y0 - Math.abs(y)) / 0.9), ease = SOFT.top * f * f * (3 - 2 * f), at = [], n = [];
    ['top', 'ridge', 'foot', 'under'].forEach((name, i) => {
      const c = V[i + 1], d = name === 'top' ? ease : SOFT[name];
      const a = [c[0] - run[i][0] * d, c[1] - run[i][1] * d], b = [c[0] + run[i + 1][0] * d, c[1] + run[i + 1][1] * d];
      for (let k = 0; k <= STEPS[name]; k++) { const t = k / STEPS[name]; at.push(mix(mix(a, c, t), mix(c, b, t), t)); n.push(unit(mix(nor[i], nor[i + 1], t))); }
    });
    return { at, n };
  }
  /** Point and outward normal of the flank at y, s knots down its section. */
  const pointAt = (y, s) => { const { at } = section(y), i = Math.min(KNOTS - 2, Math.floor(s)), p = mix(at[i], at[i + 1], s - i); return [flankX(y) - p[0], y, p[1]]; };
  function normalAt(y, s) {
    const { n } = section(y), i = Math.min(KNOTS - 2, Math.floor(s)), q = unit(mix(n[i], n[i + 1], s - i)), h = 1e-3;
    const a = pointAt(y - h, s), b = pointAt(y + h, s), N = unit(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [-q[1], 0, q[0]]));
    return dot(N, [q[0], 0, q[1]]) < 0 ? N.map((v) => -v) : N;
  }
  /** How many knots down the section the height z lies at y. */
  function knotAt(y, z) {
    const { at } = section(y);
    for (let i = 0; i < KNOTS - 1; i++) if (z >= at[i + 1][1]) return i + clamp01((at[i][1] - z) / Math.max(1e-9, at[i][1] - at[i + 1][1]));
    return KNOTS - 1;
  }
  const TOP_KNOT = STEPS.top, RIDGE_END = TOP_KNOT + 1 + STEPS.ridge, FOOT_START = RIDGE_END + 1, LAST = KNOTS - 1;

  // ---- the end's outline in (y, z), from the corner over the round nose, round the hollow and back to the underside.
  // Each point names the run that starts at it. H: at the bar's heads; B: at the bar; T: at the tongue
  const [PY, PZ] = BAND.pin0;
  const onArc = (r, a) => [PY + r * Math.cos(a), PZ + r * Math.sin(a)];
  /** Angle where the hollow of radius r meets the ledge: on the ledge's line, or straight over its edge where it passes below. */
  function ledgeAngle(r) {
    const [ly, lz] = C.ledge, rise = 0.12;
    for (let a = Math.PI; a < 1.5 * Math.PI; a += 0.002) { const p = onArc(r, a); if (p[1] <= lz + rise * (p[0] - ly)) return a; }
    return TAU - Math.acos(Math.max(-1, (ly - PY) / r));
  }
  const arcOf = (r, a0, a1, n) => span(a0, a1, n).map((a) => ({ p: onArc(r, a), run: 'arc' }));
  const HEAD = (() => {
    const beyond = PY < D.endY, topZ = beyond ? PZ + C.headR - 0.01 : PZ + Math.sqrt(C.headR ** 2 - (D.endY - PY) ** 2);
    const c = [D.endY, facetAt(D.endY)], end = [D.endY, Math.max(topZ + 0.01, c[1] - 0.12)], out = [];
    span(0, 1, 6).forEach((t) => out.push({ p: mix(mix([Y0, END_Z], c, t), mix(c, end, t), t), run: 'nose', n: unit(mix([S, 1], [1, 0], t)) }));
    Object.assign(out.at(-1), { run: 'wall' });
    if (beyond) out.push({ p: [D.endY, topZ], run: 'lip' });
    out.push(...arcOf(C.headR, beyond ? Math.PI / 2 : Math.PI - Math.asin((topZ - PZ) / C.headR), ledgeAngle(C.headR), 18));
    Object.assign(out.at(-1), { run: 'ledge' });
    out.push({ p: [...C.ledge], run: 'slope' }, { p: [C.turn, 0], run: null });
    // the flank's own knots end on this outline too
    const deep = (q) => knotAt(...q);
    for (let k = TOP_KNOT + 1; k < LAST; k++) for (let i = 0; i < out.length - 1; i++) {
      const a = out[i], b = out[i + 1];
      if (deep(a.p) >= k - 1e-6 || deep(b.p) <= k + 1e-6) continue;
      let lo = 0, hi = 1;
      for (let j = 0; j < 40; j++) { const m = (lo + hi) / 2; if (deep(mix(a.p, b.p, m)) < k) lo = m; else hi = m; }
      out.splice(i + 1, 0, { p: mix(a.p, b.p, lo), run: a.run, ...(a.n && b.n ? { n: unit(mix(a.n, b.n, lo)) } : {}), knot: k });
      break;
    }
    return out;
  })();
  const headLedge = HEAD.findIndex((q) => q.run === 'ledge'), headArc = HEAD.findIndex((q) => q.run === 'lip' || q.run === 'arc');
  const barStart = Math.acos((D.endY - PY) / C.barR), barLedge = ledgeAngle(C.barR);
  const BAR_ARC = arcOf(C.barR, barStart, barLedge, 20);
  const upper = HEAD.slice(0, headArc + 1).map((q, i) => (i === headArc ? { ...q, run: 'wall' } : q));
  const BAR = [...upper, ...BAR_ARC.slice(0, -1), { ...BAR_ARC.at(-1), run: 'ledge' }, ...HEAD.slice(headLedge)];
  const afterLedge = HEAD.findIndex((q) => q.run === 'slope');
  const TIP = (() => {   // the tongue: on round the bar, its rounded end, its underside back to where the flat one ends
    const low = C.stepped ? C.ledge[1] : Math.min(0, PZ - C.barR - SKIN), a1 = TAU - Math.acos((C.tongue - PY) / C.barR), top = onArc(C.barR, a1), r = Math.min(0.12, (top[1] - low) / 2);
    const out = arcOf(C.barR, barLedge, a1, 12), y1 = C.stepped ? C.tongue - r : PY - 0.5, y0 = C.stepped ? C.ledge[0] : C.turn;
    Object.assign(out.at(-1), { run: 'tip' });
    span(0, Math.PI / 2, 4).forEach((a) => out.push({ p: [C.tongue - r + r * Math.cos(a), low + r - r * Math.sin(a)], run: 'turn', n: [Math.cos(a), -Math.sin(a)] }));
    Object.assign(out.at(-1), { run: 'below' });
    if (C.stepped) return [...out, ...HEAD.slice(afterLedge)];        // over the same slope as beside it
    span(y1, y0, 10).forEach((y) => { const t = (y1 - y) / (y1 - y0), h = low * (1 - t * t * (3 - 2 * t)), d = low * 6 * t * (1 - t) / (y1 - y0); out.push({ p: [y, h], run: 'below', n: unit([d, -1]) }); });
    out.at(-1).run = null;
    out.at(-1).p = [C.turn, 0];
    return out;
  })();
  const MIDDLE = [...upper, ...BAR_ARC.slice(0, -1), ...TIP];

  // ---- the flank's rows: each runs from the 3-9 line to a point of the end's outline
  const END = [...Array.from({ length: TOP_KNOT }, (_, i) => ({ p: [Y0, END_Z], s: i })), ...HEAD.map((q, i) => ({ ...q, s: i ? q.knot ?? knotAt(...q.p) : TOP_KNOT }))];
  END.at(-1).s = LAST;
  const long = [0]; END.forEach((q, i) => { if (i) long.push(long[i - 1] + Math.hypot(q.p[0] - END[i - 1].p[0], q.p[1] - END[i - 1].p[1])); });
  END.forEach((q, i) => { q.cut = CHAMFER * clamp01(long[i] / 0.2) * clamp01((long.at(-1) - long[i]) / 0.2); q.x = pointAt(q.p[0], q.s)[0] - q.cut; });
  const HEAD_X = Math.min(BAND.widths[0] / 2 - HEAD_DEEP, Math.min(...END.map((q) => q.x)) - 0.05);
  const STATIONS = [...span(0, Math.asin(D.flankY / D.flankR), 14).map((a) => D.flankR * Math.sin(a)), ...span(D.flankY, C.turn - 0.3, 9).slice(1)];
  const ROWS = END.map(({ p, s, cut }) => [...STATIONS, ...span(STATIONS.at(-1), p[0] - cut, 7).slice(1)].map((y) => {
    const q = pointAt(y, s);
    return [...q, ...normalAt(y, s)];
  }));

  // ---- faces: rows of [x, y, z, nx, ny, nz], drawn in all four quarters. grain(x, y, z, sx, sy) gives u along it and v across, in mm
  function sheets(rows, grain, shade = null) {
    const ni = rows.length, nj = rows[0].length, P = [], N = [], U = [], col = [], idx = [];
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const base = P.length / 3;
      rows.forEach((row, i) => { for (const p of row) {
        P.push(p[0] * sx, p[1] * sy, p[2]); N.push(p[3] * sx, p[4] * sy, p[5]);
        const [u, v] = grain(p[0], p[1], p[2], sx, sy); U.push(u / BRUSH_TILE, v / BRUSH_TILE);
        if (shade) { const g = shade(p[0], p[1], p[2], i); col.push(g, g, g); }
      } });
      for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = base + i * nj + j, b = a + nj; facing(P, N, idx, a, b, b + 1); facing(P, N, idx, a, b + 1, a + 1); }
    }
    return solid(P, N, U, idx, shade ? col : null);
  }
  /** A triangle, turned to face its normals; one without area is left out. */
  function facing(P, N, idx, a, b, c) {
    const v = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]], p = v(P, a), q = v(P, b), r = v(P, c);
    const n = cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]);
    if (Math.hypot(...n) < 1e-9) return;
    const s = v(N, a), t = v(N, b), w = v(N, c);
    if (dot(n, [s[0] + t[0] + w[0], s[1] + t[1] + w[1], s[2] + t[2] + w[2]]) > 0) idx.push(a, b, c); else idx.push(a, c, b);
  }
  function solid(P, N, U, idx, col = null) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }
  /** Triangles of a flat outline that use every one of its points: three.js's own leaves out those on a straight side, which opens cracks. */
  function fill(outline) {
    const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), left = outline.map((_, i) => i), out = [];
    const area = outline.reduce((s, p, i) => { const q = outline[(i + 1) % outline.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0), way = Math.sign(area);
    while (left.length > 2) {
      let best = -1, found = 0;
      for (let i = 0; i < left.length; i++) {
        const [a, b, c] = [left.at(i - 1), left[i], left[(i + 1) % left.length]], [A, B, E] = [a, b, c].map((k) => outline[k]), t = way * turn(A, B, E);
        if (t < 1e-9 || left.some((k) => k !== a && k !== b && k !== c && way * turn(A, B, outline[k]) >= -1e-9 && way * turn(B, E, outline[k]) >= -1e-9 && way * turn(E, A, outline[k]) >= -1e-9)) continue;
        const good = t / Math.max(...[[A, B], [B, E], [E, A]].map(([p, q]) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2));
        if (good > best) { best = good; found = i; }
      }
      if (best < 0) break;
      out.push([left.at(found - 1), left[found], left[(found + 1) % left.length]]);
      left.splice(found, 1);
    }
    return out;
  }
  /** A flat wall at x, looking outward, with the outline [y, z]. */
  function wall(x, outline, shade) {
    const faces = fill(outline), P = [], N = [], U = [], col = [], idx = [];
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const base = P.length / 3;
      for (const [y, z] of outline) { P.push(x * sx, y * sy, z); N.push(sx, 0, 0); U.push(y / BRUSH_TILE, z / BRUSH_TILE); const g = shade(x, y, z); col.push(g, g, g); }
      for (const [a, b, c] of faces) facing(P, N, idx, base + a, base + b, base + c);
    }
    return solid(P, N, U, idx, col);
  }

  const RING = 10 * BRUSH_TILE / TAU;       // the cone's grain closes on itself after ten tiles, at about the case's own radius
  const round = (x, y, z, sx, sy) => { const a = Math.atan2(y, x); return [RING * (sx > 0 ? (sy > 0 ? a : TAU - a) : (sy > 0 ? Math.PI - a : Math.PI + a)), Math.hypot(x, y)]; };
  const across = (x, y, z, sx, sy) => [x * sx, y * K * sy + 2];
  const along = (x, y, z, sx, sy) => [y * sy, z * 1.05 + sx * 3.1];
  const under = C.grain === 'x' ? (x, y, z, sx, sy) => [x * sx, y * sy] : (x, y, z, sx, sy) => [y * sy, x * sx];
  const depth = (x, y, z) => lerp(0.95, 0.35, clamp01(Math.min(D.endY + 0.15 - y, 1.2) / 1.2) ** 0.7);     // [E] the hollow sees less of the room the deeper it goes

  /** One outline swept across x: the runs that `take` chooses, each with its own normals. xs(q) gives the columns at a point. */
  function swept(line, xs, take) {
    const out = [];
    for (let i = 0; i < line.length - 1;) {
      let j = i + 1;
      while (j < line.length - 1 && line[j].run === line[i].run) j++;
      const run = line[i].run, part = line.slice(i, j + 1);
      if (take(run)) out.push(part.map((q, k) => {
        const a = part[Math.max(0, k - 1)].p, b = part[Math.min(part.length - 1, k + 1)].p;
        const n = run === 'arc' ? unit([PY - q.p[0], PZ - q.p[1]]) : (run === 'nose' || run === 'turn' || run === 'below') && q.n ? q.n : unit([a[1] - b[1], b[0] - a[0]]);
        return xs(q).map((x) => [x, q.p[0], q.p[1], 0, n[0], n[1]]);
      }));
      i = j;
    }
    return out;
  }
  const MID_X = span(0, TONGUE, 9), SIDE_X = span(TONGUE, HEAD_X, 9);
  const headX = new Map(END.map((q) => [q.p.join(), q.x])), HEAD_XS = (q) => span(HEAD_X, headX.get(q.p.join()), 3);
  const END_XS = [...MID_X, ...SIDE_X.slice(1), ...HEAD_XS(HEAD[0]).slice(1)];

  // [R] polished tops: a black line runs between cone and bevel, crisp outside and soft on the cone. In the maker's room the rounded edge
  // mirrors something dark there; ours is light all round, so it is drawn as shade. The brushed tops have none
  const LINE = [1, 0.5, 0.16, 0.06, 0.06];
  const geos = ((shiny) => {
    const g = { cone: [], flank: [], edges: [], hollow: [], slope: [], under: [], inside: [] };
    // cone and facet: from under the bezel to the top edge and the half-moon's line
    const top = ROWS[0].map((p) => [p[0], p[1], p[2]]), line = END_XS.map((x) => [x, moonY(x)]), rim = [...top, ...line.slice(0, -1).reverse()];
    g.cone.push(sheets([1, 0.5, 0].map((t) => rim.map(([x, y, z]) => { const r = Math.hypot(x, y), k = lerp(TOP_IN_R / r, 1, t); return [x * k, y * k, t === 1 && z ? z : coneZ(x * k, y * k), ...coneN(x, y)]; })), round));
    g.cone.push(sheets([0, 0.5, 1].map((t) => line.map(([x, y]) => { const v = lerp(y, Y0, t); return [x, v, facetAt(v), ...FACET_N]; })), across));
    // flank and bevels, with the small chamfer at their ends
    const cutAt = (a) => END.findIndex((q) => q.s >= a - 1e-6), r1 = cutAt(RIDGE_END), r2 = cutAt(FOOT_START);
    (shiny ? g.hollow : g.edges).push(sheets(ROWS.slice(0, TOP_KNOT + 1), along, shiny ? (x, y, z, i) => LINE[i] : null));
    g.edges.push(sheets(ROWS.slice(TOP_KNOT, r1 + 1), along), sheets(ROWS.slice(r2), along));
    g.flank.push(sheets(ROWS.slice(r1, r2 + 1), along));
    const endN = new Map(swept(HEAD, HEAD_XS, () => true).flat().map((r) => [`${r[0][1]},${r[0][2]}`, r[0].slice(3)]));
    g.edges.push(sheets(END.map((q, i) => { const a = ROWS[i].at(-1), n = unit(a.slice(3).map((v, k) => v + endN.get(q.p.join())[k])); return [[...a.slice(0, 3), ...n], [q.x, ...q.p, ...n]]; }), along));
    // the ends
    const nose = (r) => r === 'nose' || r === 'wall', sunk = (r) => ['lip', 'arc', 'ledge', 'tip', 'turn'].includes(r), low = (r) => r === 'below' || (!C.shade && r === 'slope');
    for (const [l, xs] of [[MIDDLE, () => MID_X], [BAR, () => SIDE_X], [HEAD, HEAD_XS]]) {
      swept(l, xs, nose).forEach((r) => g.edges.push(sheets(r, across)));
      swept(l, xs, sunk).forEach((r) => g.hollow.push(sheets(r, across, depth)));
      swept(l, xs, low).forEach((r) => g.under.push(sheets(r, under)));
      if (C.shade) swept(l, xs, (r) => r === 'slope').forEach((r) => g.slope.push(sheets(r, under, () => C.shade)));
    }
    const pts = (l) => l.map((q) => q.p);
    g.hollow.push(wall(HEAD_X, [...pts(BAR_ARC), ...pts(HEAD.slice(headArc, headLedge + 1)).reverse()], depth));
    const shared = C.stepped ? HEAD.length - afterLedge - 1 : 0;       // the stepped tongue has the slope in common with its neighbours
    g.hollow.push(wall(TONGUE, [...pts(TIP.slice(0, TIP.length - shared)), ...pts(HEAD.slice(headLedge, HEAD.length - shared)).reverse().slice(1)], depth));
    // the flat underside, open under the back, with a short lip inside
    const foot = [...ROWS.at(-1).map((p) => [p[0], p[1]]), ...[...MID_X, ...SIDE_X.slice(1), ...HEAD_XS(HEAD.at(-1)).slice(1)].slice(0, -1).reverse().map((x) => [x, C.turn])];
    const back = foot.map(([x, y]) => { const r = Math.hypot(x, y); return [x / r, y / r]; });
    g.under.push(sheets([foot.map(([x, y]) => [x, y, 0, 0, 0, -1]), back.map(([x, y]) => [x * UNDER_IN_R, y * UNDER_IN_R, 0, 0, 0, -1])], under));
    g.inside.push(sheets([0, 0.5].map((z) => back.map(([x, y]) => [x * UNDER_IN_R, y * UNDER_IN_R, z, -x, -y, 0])), round));
    // under the bezel in to the dial, down beside it, and the floor
    const dir = rim.map(([x, y]) => { const r = Math.hypot(x, y); return [x / r, y / r]; }), ringZ = coneZ(TOP_IN_R, 0), wallZ = D.bezelFootZ + 0.1;
    const ring = (r, z, n) => dir.map(([x, y]) => [x * r, y * r, z, ...n(x, y)]), up = () => [0, 0, 1], inward = (x, y) => [-x, -y, 0];
    g.inside.push(sheets([ring(TOP_IN_R, ringZ, up), ring(WALL_R, wallZ, up)], across), sheets([ring(WALL_R, wallZ, inward), ring(WALL_R, FLOOR_Z, inward)], round), sheets([ring(WALL_R, FLOOR_Z, up), ring(0, FLOOR_Z, up)], across));
    return g;
  });

  /** The 29's globe and words, cut into the underside: a thin sheet a hair under it, clear but for the cuts. */
  function engraving(maxAniso, px) {
    const [gx, gy, gr] = C.marks.globe, [wx, wy, long] = C.marks.steel, HALF = 3, up = 1.4, down = -1.4, { c, x } = mmCanvas(px, HALF);
    // [R] shade only, so it darkens whatever the brushed steel shows: the globe is a light grey, the words are darker
    x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#000'; paintGlobe(x, 0, up, gr);
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = 'rgba(0,0,0,0.42)'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(0,0,0,0.78)'; paintSteel(x, 0, down, long);
    const map = new THREE.CanvasTexture(c); map.anisotropy = maxAniso || 8;
    const mat = new THREE.MeshBasicMaterial({ color: 0x000000, map, transparent: true, depthWrite: false, toneMapped: false });
    const P = [], N = [], U = [], idx = [];
    for (const [mx, my, cy, w, h] of [[gx, gy, up, gr + 0.1, gr + 0.1], [wx, wy, down, long / 2 + 0.1, 0.6]]) {
      const b = P.length / 3;
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(-(mx + i * w), my + j * h, -0.02); N.push(0, 0, -1); U.push(0.5 + i * w / (2 * HALF), 0.5 + (cy + j * h) / (2 * HALF)); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return { mesh: mesh(solid(P, N, U, idx), mat, 'case engraving'), dispose() { map.dispose(); mat.dispose(); } };
  }

  function mesh(geo, mat, name, cast = false) { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; return m; }

  function buildCase({ M, renderer, metals, surface, model, report }) {
    const group = new THREE.Group(); group.name = 'case';
    const steel = metals.steel, finish = steel[surface(model)], g = geos(finish === steel.polished), warn = (t) => { if (report) (report.warnings ??= []).push(`case: ${t}`); };
    group.add(
      mesh(merge([...g.cone, ...g.flank]), finish, 'case top and flanks', true),
      mesh(merge(g.edges), steel.polished, 'case bevels', true),
      mesh(merge(g.hollow), steel.polishedAO, 'case hollows and lines'),
      mesh(merge(g.under), steel.satin, 'case underside', true),
      mesh(merge(g.inside), steel.satin, 'case inside'),
    );
    if (g.slope.length) group.add(mesh(merge(g.slope), steel.satinAO, 'case end slopes'));
    for (let i = 1; i < END.length; i++) if (END[i].s < END[i - 1].s - 1e-6) { warn(`the flank's rows cross at its end (${END[i].p.map((v) => v.toFixed(2))})`); break; }
    if (HEAD_X < TONGUE + 1) warn('no room between the tongue and the bar\'s heads');
    if (C.turn < UNDER_IN_R + 0.1) warn('the underside ends inside the back');
    if (moonY(0) < TOP_IN_R) warn('the half-moon runs in under the bezel');
    const cuts = C.marks ? engraving(M?.maxAniso, fit(renderer, 1536)) : null;
    if (cuts) group.add(cuts.mesh);
    return { group, dispose: cuts?.dispose };
  }

  // ---- the crown, drawn along +z from its inner face and laid along +x. A barrel with straight V-shaped grooves cut into it. The barrel
  // falls away at both ends and the grooves do not: that points them, and lets them run out on the dome in its scalloped border [R].
  // Counted through the solved camera of landscape3: 17 groove ends stand 18 degrees apart, which gives 20 on the 28; the 25's front
  // shows the same step, the 29's 16 to 17 degrees, 22 (give or take one). Shares below are of the radius, read off the fronts' outlines
  const R = C.crownR, LONG = C.crownEnd - D.crownX0;
  const VALLEY = 0.895, RUNOUT = 0.868, FOOT = 0.9;      // [R] a groove's bottom in its middle, where it ends on the dome, and at the inner face
  const WIDE = 0.97;            // [R] a groove's share of the step at its widest: the lands all but close to an edge
  const SHOULDER = 0.907;       // [R] where barrel and dome meet
  const DOME = 0.45;            // [R] the end's fall, times (radius / R) squared
  const TUBE_R = 0.72 * R;      // [R] Monochrome's photograph of the 29 from behind
  const EMBLEM = 0.76 * R, RELIEF = 0.12;     // [R] height of the omega (1.63 on the 28), and how far it stands out
  const domeZ = (r) => LONG - DOME * (r / R) ** 2, domeN = (r) => unit([2 * DOME * r / R ** 2, 1]);

  /** The crown's outline from its inner face to where the grooves end on the dome: [r, z]. */
  const crownLine = (() => {
    const end = domeZ(SHOULDER * R), soft = 0.05;
    const barrel = (z) => R * (1 - (1 - SHOULDER) * clamp01((z / end - 0.57) / 0.43) ** 2 - 0.05 * clamp01(1 - z / end / 0.42) ** 2 - 0.05 * (1 - Math.sqrt(1 - clamp01(1 - z / 0.1) ** 2)));
    const line = [0, 0.012, 0.04, ...span(0.1, end - soft, 9)].map((z) => [barrel(z), z]);
    const a = line.at(-1), c = [SHOULDER * R, end], b = [SHOULDER * R - soft, domeZ(SHOULDER * R - soft)];
    span(0, 1, 4).slice(1).forEach((t) => line.push(mix(mix(a, c, t), mix(c, b, t), t)));
    line.push([RUNOUT * R, domeZ(RUNOUT * R)]);
    return line;
  })();

  function crownBody() {
    const n = C.teeth, step = TAU / n, half = step / 2, land = 3, P = [], N = [], U = [], idx = [], last = crownLine.length - 1, tip = crownLine[last][1];
    const wide = WIDE * half, slope = Math.sin(wide) / (Math.cos(wide) - VALLEY);        // a groove's side: how far it opens for each mm it rises
    const bottom = (z) => { const t = 2 * z / tip - 1; return R * lerp(VALLEY, t > 0 ? RUNOUT : FOOT, t ** 4); };
    const rings = crownLine.map(([r, z], i) => {
      const end = i === 0 || i === last, v = end ? r : Math.min(r, bottom(z)), p = crownLine[Math.max(0, i - 1)], q = crownLine[Math.min(last, i + 1)];
      let lo = 0, hi = half * 0.99;                                           // half the groove's width as an angle: where its side meets the barrel
      for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (r * Math.sin(m) < (r * Math.cos(m) - v) * slope) lo = m; else hi = m; }
      return { z, r, v, a: end ? 0 : lo, dv: (bottom(z + 1e-3) - bottom(z - 1e-3)) / 2e-3, n: i === last ? domeN(r) : unit([q[1] - p[1], p[0] - q[0]]) };
    });
    const put = (p, m) => { P.push(...p); N.push(...m); U.push(p[2] / BRUSH_TILE, p[1] / BRUSH_TILE); return P.length / 3 - 1; };
    const weave = (grid) => { for (let i = 0; i < grid.length - 1; i++) for (let j = 0; j < grid[0].length - 1; j++) { facing(P, N, idx, grid[i][j], grid[i + 1][j], grid[i + 1][j + 1]); facing(P, N, idx, grid[i][j], grid[i + 1][j + 1], grid[i][j + 1]); } };
    for (let g = 0; g < n; g++) {
      const mid = (g + 0.5) * step, at = (r, a, z) => [r * Math.cos(mid + a), r * Math.sin(mid + a), z];
      for (const side of [1, -1]) {
        weave(rings.map(({ z, r, v, a, dv }) => {
          const [x, y, w] = unit([slope, -side, -dv * slope]), face = [x * Math.cos(mid) - y * Math.sin(mid), x * Math.sin(mid) + y * Math.cos(mid), w];
          return [put(at(v, 0, z), face), put(at(r, side * a, z), face)];
        }));
        weave(rings.map(({ z, r, a, n: [x, w] }) => span(a, half, land).map((b) => { const c = mid + side * b; return put(at(r, side * b, z), [x * Math.cos(c), x * Math.sin(c), w]); })));
      }
    }
    // the domed end on the same directions, and the inner face round the tube
    const segs = n * 2 * land, turned = (line, ns) => weave(line.map(([r, z], i) => Array.from({ length: segs + 1 }, (_, j) => { const a = TAU * (j % segs) / segs; return put([r * Math.cos(a), r * Math.sin(a), z], [ns[i][0] * Math.cos(a), ns[i][0] * Math.sin(a), ns[i][1]]); })));
    const dome = span(RUNOUT * R, 0, 11);
    turned(dome.map((r) => [r, domeZ(r)]), dome.map(domeN));
    turned([[rings[0].r, 0], [TUBE_R - 0.1, 0]], [[0, -1], [0, -1]]);
    // [R] in every groove, above and below the middle alike, the wall that looks down is dark, nearly black in steel, and the one that looks up light
    const g = solid(P, N, U, idx), C3 = [], wall = g.attributes.normal, spot = g.attributes.position;
    for (let i = 0; i < spot.count; i++) {
      const x = spot.getX(i), y = spot.getY(i), r = Math.hypot(x, y) || 1, side = (wall.getY(i) * x - wall.getX(i) * y) / r;
      const up = side * x / r, z = spot.getZ(i), shade = Math.abs(side) < 0.15 || z > tip ? 1 : lerp(0.26, 0.9, clamp01(0.5 + 1.6 * up)) * (r < 0.925 * R ? 0.72 : 1);
      C3.push(shade, shade, shade);
    }
    return g.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3));
  }

  /** The omega in relief, its edge rounded, its foot sunk into the dome it follows; upright with 12 o'clock up, as the crown's side is pictured. */
  function crownOmega() {
    const { outline } = scaled(OMEGA, EMBLEM, 0, -EMBLEM / 2), ring = [], edge = 0.07, P = [], N = [], U = [], idx = [];
    outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(l / 0.15)); if (l > 1e-6) for (let k = 0; k < n; k++) ring.push(mix(p, q, k / n)); });
    const n = ring.length, out = ring.map((p, i) => { const q = ring[(i + 1) % n]; return unit([q[1] - p[1], p[0] - q[0]]); });      // outward, for the side that starts at point i
    const put = ([x, y], h, side, up) => {      // a point h over the dome, its normal leaning `up` from the outline's own
      const r = Math.hypot(x, y), d = unit([2 * DOME * x / R ** 2, 2 * DOME * y / R ** 2, 1]);
      P.push(x, y, domeZ(r) + h); N.push(...unit([side[0] * Math.cos(up) + d[0] * Math.sin(up), side[1] * Math.cos(up) + d[1] * Math.sin(up), d[2] * Math.sin(up)])); U.push(x / BRUSH_TILE, y / BRUSH_TILE);
      return P.length / 3 - 1;
    };
    const steps = [[0, -0.06, 0], ...span(0, Math.PI / 2, 4).map((a) => [edge * (1 - Math.cos(a)), RELIEF - edge * (1 - Math.sin(a)), a])], lines = steps.map(([d]) => (d ? insetPoly(ring, d) : ring));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, soft = (k, l) => (k[0] * l[0] + k[1] * l[1] > 0.8 ? unit([k[0] + l[0], k[1] + l[1]]) : l), a = soft(out[(i + n - 1) % n], out[i]), b = soft(out[j], out[i]);
      const rows = steps.map(([, h, up], k) => [put(lines[k][i], h, a, up), put(lines[k][j], h, b, up)]);
      for (let k = 0; k < rows.length - 1; k++) { facing(P, N, idx, rows[k][0], rows[k][1], rows[k + 1][1]); facing(P, N, idx, rows[k][0], rows[k + 1][1], rows[k + 1][0]); }
    }
    const base = P.length / 3, top = lines.at(-1);
    top.forEach((p) => put(p, RELIEF, [0, 0], Math.PI / 2));
    for (const [a, b, c] of fill(top)) facing(P, N, idx, base + a, base + b, base + c);
    return solid(P, N, U, idx);
  }

  function buildCrown({ trim, model }) {
    const group = new THREE.Group(); group.name = 'crown';
    const gold = trim(model).polished, inner = flankX(0) - 1.6 - D.crownX0;
    group.add(mesh(crownBody(), trim(model).polishedAO, 'crown body', true), mesh(crownOmega(), gold, 'crown omega'), mesh(lathe([[[TUBE_R, inner], [TUBE_R, 0.02]]], { segs: 64 }), gold, 'crown tube'));
    group.rotation.y = Math.PI / 2;
    group.position.set(D.crownX0, 0, D.crownZ);
    return { group };
  }

  return { buildCase, buildCrown };
};
