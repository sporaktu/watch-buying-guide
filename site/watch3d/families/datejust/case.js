// The mid-case with its four lugs, polished all over but for its underside; the wall between the lugs, engraved at 12.
//
// One quarter (x > 0, y > 0) is worked out and mirrored to the other three. Every face is a formula: the top follows
// lugTop() and rolls over at the lug's nose, a small flat facet cuts the very tip, a round joins that to the underside,
// and the flank is flankX() bowed a little in its height. Normals come from the formulas, never from the triangles, so
// the polish mirrors without a ripple. Faces that meet share the points of their seam.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { letters } from '../../kit/type.js';
import { twin } from './finish.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, lugTop, lugUnder, flankX } = size;

  const IN = D.lugGap / 2;
  const TOPS = size.own('case', 'TOPS', 'polished');   // the case top and the lug tops: the Explorer's are brushed along the bracelet

  // NOT IN DIMS: the seat's wall. The flank leans in 0.2 at its top, which leaves no rim outside seatR (19.72); the bezel's
  // skirt is only 19.47 wide at the case top, so the wall can stand here.
  const SEAT_R = size.own('case', 'SEAT_R', 19.56);
  const HOLE_R = size.own('case', 'HOLE_R', 16);              // the hole in the seat's floor
  // NOT IN DIMS: the nose. The top keeps to lugTop() and topAt(), then rolls down to the facet's crease, where it is 63 to 67 degrees
  // steep [R, side view]: over the last 2.8 mm at the outer edge and 3 at the inner corner.
  const { out: NOSE_OUT, in: NOSE_IN, power: NOSE_POWER } = size.own('case', 'NOSE', { out: 2.8, in: 3, power: 2.2 });
  // The crease's height across the lug: 0 at the inner corner, 0.28 past the middle, 0.15 at the flank, so the facet is a lens [E].
  const CREASE = size.own('case', 'CREASE', [0, 0.94, -0.79]), creaseZ = (u) => CREASE[0] + CREASE[1] * u + CREASE[2] * u * u;
  // NOT IN DIMS: the facet at the tip: 73 degrees steep on the side view, from the crease down to z -0.6, then a round of about 0.45.
  const OUT = size.own('case', 'OUT', 13);      // a line x near the lugs' outer edge at the tip, from which that edge is sought
  const FACET_Z = size.own('case', 'FACET_Z', -0.6), FACET_COT = size.own('case', 'FACET_COT', 0.3), FACET_E = D.lugTipY - 0.005, ROUND_E = D.lugTipOuterY - size.own('case', 'TIP_ROUND', 0.2);
  // NOT IN DIMS: how far the flank's top and foot lie inside its widest line. The front view shows 0.1 to 0.15 of flank outside the
  // bright edge [R]; how the bow is spread over the height is estimated.
  const BARREL_TOP = 0.2, BARREL_FOOT = 0.07, BARREL_POWER = size.own('case', 'BARREL_POWER', 2.5), BELLY = 0.45;
  // How far in the flank's top edge lies, for a size measured along its whole length: [y, inset], eased through; else it follows BARREL_TOP and the height.
  const INSET = size.own('case', 'INSET', []);
  function insetAt(y) {
    let i = 0;
    while (i < INSET.length - 2 && y > INSET[i + 1][0]) i++;
    const p = (k) => INSET[Math.min(INSET.length - 1, Math.max(0, k))], [a, b, c, d] = [i ? p(i - 1) : [-INSET[1][0], INSET[1][1]], p(i), p(i + 1), p(i + 2)];
    const h = c[0] - b[0], t = Math.min(1, (y - b[0]) / h), m0 = (c[1] - a[1]) / (c[0] - a[0]) * h, m1 = d === c ? c[1] - b[1] : (d[1] - b[1]) / (d[0] - b[0]) * h;
    return b[1] * (1 + 2 * t) * (1 - t) ** 2 + m0 * t * (1 - t) ** 2 + c[1] * t * t * (3 - 2 * t) + m1 * t * t * (t - 1);
  }
  const RIM_R = size.own('case', 'RIM_R', 17.93), RIM_Z = 0.03, RIM_RISE = 0.65;   // [E] the underside comes down to the case back's ring in a cone
  const EDGE = 0.05;              // the broken edge round the tip, underneath and inside the lugs

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const H = 1e-4;

  // --- the faces as formulas, for x > 0 and y >= 0 ----------------------------------------------------------------------
  /** The tip is cut slightly slanted: along a line across the lug, y + skew * (x - IN) stays the same. */
  const SKEW = (D.lugTipY - D.lugTipOuterY) / (flankX(D.lugTipOuterY) - IN);
  const SKEWED = size.own('case', 'SKEWED', [16, 21.5]), LEAN = size.own('case', 'TOP_LEAN', [9.5, 18.5]);     // where along y the slant and the lean set in and are full
  const along = (x, y) => y + SKEW * smooth(...SKEWED, y) * (x - IN);

  /** The polished top. */
  function topZ(x, y) {
    const u = Math.max(0, (x - IN) / (flankX(y) - IN)), nose = NOSE_IN + (NOSE_OUT - NOSE_IN) * u, s = along(x, y) - (D.lugTipY - nose);
    const lean = 0.62 * u + 0.38 * u * u, plain = lugTop(y) - D.lugLean * smooth(...LEAN, y) * lean;
    if (s <= 0) return plain;
    // how far the roll must bring the top down where it meets the facet
    const z = creaseZ(u), e = FACET_E - FACET_COT * (z - FACET_Z);
    const drop = lugTop(e - SKEW * (x - IN)) - D.lugLean * lean - z;
    return plain - drop * Math.pow(s / (e - D.lugTipY + nose), NOSE_POWER);
  }
  function topN(x, y) {
    const y0 = Math.max(0, y - H);
    return unit([-(topZ(x + H, y) - topZ(x - H, y)) / (2 * H), -(topZ(x, y + H) - topZ(x, y0)) / (y + H - y0), 1]);
  }

  /** The outer face: widest at BELLY of its height. */
  function flankAt(y, z) {
    const foot = lugUnder(y), x = flankX(y), tall = Math.max(1.2, topZ(x, y) - foot), k = Math.pow(tall / (D.caseTop - D.flankLow), 1.3);
    const q = (z - foot) / tall - BELLY;
    return x - (q > 0 ? (INSET.length ? insetAt(y) : BARREL_TOP * k) * Math.pow(q / (1 - BELLY), BARREL_POWER) : BARREL_FOOT * k * Math.pow(-q / BELLY, BARREL_POWER));
  }
  function flankN(y, z) {
    const y0 = Math.max(0, y - H);
    return unit([1, -(flankAt(y + H, z) - flankAt(y0, z)) / (y + H - y0), -(flankAt(y, z + H) - flankAt(y, z - H)) / (2 * H)]);
  }

  /** The y at which the top meets the tip's facet, on the line x. */
  function creaseY(x) {
    let a = D.lugTipY - 2.2, b = D.lugTipY + 0.2;
    for (let i = 0; i < 40; i++) {
      const y = (a + b) / 2;
      if (along(x, y) < FACET_E - FACET_COT * (topZ(x, y) - FACET_Z)) a = y; else b = y;
    }
    return (a + b) / 2;
  }
  const underN = (y) => unit([0, (lugUnder(y + H) - lugUnder(Math.max(0, y - H))) / (y + H - Math.max(0, y - H)), -1]);

  /** The round from the foot of the facet to the underside, t from 0 to 1, on the line x. */
  function roundAt(x, t) {
    const back = SKEW * (x - IN), y1 = ROUND_E - back, m = (lugUnder(y1 + H) - lugUnder(y1 - H)) / (2 * H);
    const p = [FACET_E - back, FACET_Z], q = [y1, lugUnder(y1)], h = 0.27, l = Math.hypot(1, m), f = Math.hypot(1, FACET_COT);
    const c = [p[0] + h * FACET_COT / f, p[1] - h / f], d = [q[0] + h / l, q[1] + h * m / l], s = 1 - t;
    const at = (i) => s * s * s * p[i] + 3 * s * s * t * c[i] + 3 * s * t * t * d[i] + t * t * t * q[i];
    return [x, at(0), at(1)];
  }
  function roundN(x, t) {
    const a = Math.max(0, t - H), b = Math.min(1, t + H), p = roundAt(x, a), q = roundAt(x, b);
    return unit([SKEW * -(q[2] - p[2]), -(q[2] - p[2]), q[1] - p[1]]);
  }

  // --- once round a lug, as rows that run across it ---------------------------------------------------------------------
  // Each row is a line across the lug: at(x) gives { p, n }. The outer half goes down the top, over the crease and down to the
  // middle of the round; the under half comes along the underside to the same place. Row k of one lies over row k of the other.
  const Y1 = D.wallY, MID = 48, TOP = 44, FACET = 5, ROUND = 7;
  const rowYs = () => {
    const ys = [];
    for (let i = 0; i < MID; i++) ys.push(Y1 * i / MID);
    for (let i = 0; i <= TOP; i++) ys.push(1 + i / TOP);   // 1 to 2: from the wall to the end, wherever that is on the line x
    return ys;
  };
  const beyond = (v, end) => Y1 + (v - 1) * (end - Y1);

  function halves() {
    const ys = rowYs(), top = [], tip = [], under = [], turn = [];
    const n = [SKEW, 1, FACET_COT];
    ys.forEach((v, i) => top.push((x) => { const y = i < MID ? v : beyond(v, creaseY(x)); return { p: [x, y, topZ(x, y)], n: topN(x, y) }; }));
    const facet = (t) => (x) => {
      const c = creaseY(x), z = topZ(x, c) + (FACET_Z - topZ(x, c)) * t;
      return { p: [x, c + (FACET_E - SKEW * (x - IN) - c) * t, z], n: unit(n) };
    };
    for (let i = 0; i <= FACET; i++) tip.push(facet(i / FACET));
    for (let i = 1; i <= ROUND; i++) tip.push((x) => ({ p: roundAt(x, i / ROUND / 2), n: roundN(x, i / ROUND / 2) }));
    const last = TOP + FACET;
    for (let i = 0; i < MID + last + 1; i++) {
      under.push((x) => { const y = i < MID ? Y1 * i / MID : beyond(1 + (i - MID) / last, ROUND_E - SKEW * (x - IN)); return { p: [x, y, lugUnder(y)], n: underN(y) }; });
    }
    for (let i = 0; i <= ROUND; i++) turn.push((x) => ({ p: roundAt(x, 1 - i / ROUND / 2), n: roundN(x, 1 - i / ROUND / 2) }));
    return { top, tip, under, turn };
  }

  /** Where a row runs into the flank: { a, b }, the two sides of the narrow bevel there: a on the flank, b on the row's own face. */
  function outerEdge(at, wide) {
    let x = OUT;
    for (let i = 0; i < 24; i++) { const { p } = at(x); x = flankAt(p[1], p[2]); }
    const { p, n } = at(x), l = Math.hypot(n[1], n[2]), y = Math.max(0, p[1] - wide * n[1] / l), z = p[2] - wide * n[2] / l;
    return { a: { p: [flankAt(y, z), y, z], n: flankN(y, z) }, b: at(x - wide) };
  }
  /** The bright edge along the top: 0.05 beside the bezel at 3 o'clock, 0.2 down the lug, narrow again at the tip [R, front view: 0.13 to 0.27]. */
  const BRIGHT = size.own('case', 'BRIGHT', { wide: 0.15, y0: 1, y1: 9, end: 3.7 });
  const bevelW = (y) => EDGE + BRIGHT.wide * smooth(BRIGHT.y0, BRIGHT.y1, y) * (1 - smooth(D.lugTipY - BRIGHT.end, D.lugTipY - 0.5, y));

  // --- meshes from rows of points with their normals --------------------------------------------------------------------
  /** Rows of { p, n } to a mesh, mirrored to the quarter (sx, sy) and wound to agree with the normals. grain: the axis brushing runs along. */
  function skin(rows, sx = 1, sy = 1, grain = 1) {
    const nj = rows[0].length, P = [], N = [], U = [], idx = [];
    const level = Math.abs(rows[rows.length >> 1][nj >> 1].n[2]) > 0.5;   // a face that lies flat takes its grain's lines from x or y, an upright one from z
    for (const row of rows) for (const { p, n } of row) {
      P.push(sx * p[0], sy * p[1], p[2]); N.push(sx * n[0], sy * n[1], n[2]);
      U.push(p[grain] / BRUSH_TILE, p[level ? 1 - grain : 2] / BRUSH_TILE);
    }
    const tri = (a, b, c) => {
      const e = (i, j, k) => P[3 * i + k] - P[3 * j + k];
      const u = [e(b, a, 0), e(b, a, 1), e(b, a, 2)], w = [e(c, a, 0), e(c, a, 1), e(c, a, 2)];
      const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (Math.hypot(...f) < 1e-9) return;
      let s = 0;
      for (const k of [a, b, c]) s += f[0] * N[3 * k] + f[1] * N[3 * k + 1] + f[2] * N[3 * k + 2];
      if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < nj; j++) {
      const a = i * nj + j, b = a + nj;
      tri(a, b, b + 1); tri(a, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(idx);
    return g;
  }

  /** A flat strip between two lines of points, its outer fifths turned into the faces it joins. */
  function bevel(a, b) {
    const rows = [[], [], [], []];
    for (let i = 0; i < a.length; i++) {
      const m = unit([0, 1, 2].map(k => a[i].n[k] + b[i].n[k]));
      rows[0].push(a[i]); rows[1].push({ p: mix(a[i].p, b[i].p, 0.2), n: m });
      rows[2].push({ p: mix(a[i].p, b[i].p, 0.8), n: m }); rows[3].push(b[i]);
    }
    return rows;
  }

  const range = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
  const seatX = (y) => Math.sqrt(Math.max(0, SEAT_R * SEAT_R - y * y));

  /** One quarter: { polished, brushed }, each a list of rows for skin(). */
  function quarter() {
    const { top, tip, under, turn } = halves(), polished = [], brushed = [];
    const innerX = (y) => Math.max(IN + EDGE, seatX(y));
    const E = {
      top: top.map((at) => outerEdge(at, bevelW(at(OUT).p[1]))), tip: tip.map((at) => outerEdge(at, EDGE)),
      under: under.map((at) => outerEdge(at, EDGE)), turn: turn.map((at) => outerEdge(at, EDGE)),
    };
    const across = (rows, edges, from, nx) => rows.map((at, i) => {
      const b = edges[i].b, x0 = from(b.p[1], i);
      return range(nx).map((t) => (t === 1 ? b : at(x0 + (b.p[0] - x0) * t)));
    });

    // the flank, from the top's edge to the foot's; the crease's row is there twice, once for each face it belongs to
    const upper = [...E.top, ...E.tip.slice(1)], lower = [...E.under, ...E.turn.slice(1)];
    polished.push(upper.map((e, i) => range(20).map((t) => {
      const p = e.a.p, q = lower[i].a.p, y = p[1] + (q[1] - p[1]) * t, z = p[2] + (q[2] - p[2]) * t;
      return t === 0 ? e.a : t === 1 ? lower[i].a : { p: [flankAt(y, z), y, z], n: flankN(y, z) };
    })));
    for (const part of [E.top, E.tip, E.turn]) polished.push(bevel(part.map(e => e.a), part.map(e => e.b)));
    polished.push(bevel(E.under.map(e => e.a), E.under.map(e => e.b)));

    const lid = across(top, E.top, innerX, 14), nose = across(tip, E.tip, () => IN + EDGE, 14), roll = across(turn, E.turn, () => IN + EDGE, 14);
    (TOPS === 'brushed' ? brushed : polished).push(lid, nose, roll);
    // the underside: beside the back's cone as far as the wall, then across the lug
    brushed.push(across(under.slice(0, MID + 1), E.under, (y) => { const r = coneR(y); return Math.sqrt(Math.max(0, r * r - y * y)); }, 10));
    const belly = across(under.slice(MID), E.under.slice(MID), () => IN + EDGE, 10);
    brushed.push(belly);

    // the seat's wall, down from the top's inner edge
    polished.push(lid.filter(r => r[0].p[0] > IN + EDGE + 1e-6).map(([{ p }]) => [0, 1].map(t => ({ p: [p[0], p[1], t ? D.seatZ - 0.05 : p[2]], n: [-p[0] / SEAT_R, -p[1] / SEAT_R, 0] }))));

    // the lug's inner face, flat at x = IN, with its own fine edges, from just behind the wall
    const face = [-1, 0, 0], from = MID - 2;
    const drop = ({ n, p }) => { const l = Math.hypot(n[1], n[2]); return { p: [IN, p[1] - EDGE * n[1] / l, p[2] - EDGE * n[2] / l], n: face }; };
    const ends = [[...top, ...tip.slice(1)], [...under, ...turn.slice(1)]].map(rows => rows.slice(from).map(at => at(IN + EDGE)));
    for (const line of ends) polished.push(bevel(line.map(drop), line));
    brushed.push(ends[0].map((e, i) => { const p = drop(e), q = drop(ends[1][i]); return range(4).map(t => ({ p: mix(p.p, q.p, t), n: face })); }));
    return { polished, brushed };
  }

  /** The radius at which the cone round the case back has come up to the underside, at the height y on it. */
  const coneR = (y) => RIM_R + (lugUnder(y) - RIM_Z) / RIM_RISE;

  const RIM_SEEK = size.own('case', 'RIM_SEEK', 18.5);      // a radius a little outside the cone's foot, from which its edge is sought

  /** The round parts, a quarter: the underside round the opening, the seat's floor and the wall of the hole. */
  function rings() {
    const out = [], wall = (a) => Y1 / Math.max(1e-6, Math.sin(a)), polar = (r, a, z, n) => ({ p: [r * Math.cos(a), r * Math.sin(a), z], n });
    const fan = (fn) => range(60).map((t) => fn(t * Math.PI / 2));
    const rimR = (a) => { let r = RIM_SEEK; for (let i = 0; i < 20; i++) r = coneR(r * Math.sin(a)); return r; };
    const down = [0, 0, -1];
    out.push(fan((a) => [D.backR, Math.min(RIM_R, wall(a))].map(r => polar(r, a, RIM_Z, down))));
    out.push(fan((a) => {
      const r1 = Math.max(RIM_R, Math.min(rimR(a), wall(a))), n = unit([RIM_RISE * Math.cos(a), RIM_RISE * Math.sin(a), -1]);
      return [RIM_R, r1].map(r => polar(r, a, RIM_Z + (r - RIM_R) * RIM_RISE, n));
    }));
    out.push(fan((a) => [HOLE_R, Math.min(SEAT_R, wall(a))].map(r => polar(r, a, D.seatZ, [0, 0, 1]))));
    out.push(fan((a) => [RIM_Z, D.seatZ].map(z => polar(HOLE_R, a, z, [-Math.cos(a), -Math.sin(a), 0]))));
    return out;
  }

  // --- the wall between the lugs ----------------------------------------------------------------------------------------
  // Read off the dealer's photograph g at about 88 pixels a mm: the slot 13.3 long, the figures 1.33 apart, the words 9.9 long.
  const SLOT = size.own('case', 'SLOT', { x: 6.65, z0: 1.4, z1: 2.52, deep: 0.4 });
  const footZ = (x) => { const r = Math.hypot(x, Y1); return r < RIM_R ? RIM_Z : Math.min(lugUnder(Y1), RIM_Z + (r - RIM_R) * RIM_RISE); };

  /** The wall at y = Y1 as grids of rows; `slot` cuts the milled slot into it. */
  function wallRows(slot) {
    const n = [0, 1, 0], xs = (a, b, k) => range(k).map(t => a + (b - a) * t);
    const sheet = (x0, x1, k, z0, z1) => range(6).map(t => xs(x0, x1, k).map((x) => { const f = typeof z0 === 'function' ? z0(x) : z0; return { p: [x, Y1, f + (z1 - f) * t], n }; }));
    if (!slot) return [sheet(-IN, IN, 40, footZ, D.seatZ)];
    const { x: s, z0, z1, deep } = SLOT;
    // the cutter's cut: steep at its upper edge, then sloping out to nothing at the lower one
    const cut = [[z1, 0], [z1 - 0.06, deep * 0.8], [z1 - 0.16, deep], [z1 - 0.4, deep * 0.72], [z0 + 0.3, deep * 0.22], [z0, 0]];
    const line = (x, face) => cut.map(([z, d], i) => {
      const [a, b] = [cut[Math.max(0, i - 1)], cut[Math.min(cut.length - 1, i + 1)]];
      return { p: [x, Y1 - d, z], n: face || unit([0, a[0] - b[0], b[1] - a[1]].map((v, k) => (k === 2 ? -v : v))) };
    });
    const end = (x, nx) => [line(x, [nx, 0, 0]), cut.map(([z]) => ({ p: [x, Y1, z], n: [nx, 0, 0] }))];
    return [sheet(-IN, -s, 8, footZ, D.seatZ), sheet(s, IN, 8, footZ, D.seatZ), sheet(-s, s, 24, footZ, z0), sheet(-s, s, 24, z1, D.seatZ),
      xs(-s, s, 24).map(x => line(x)), end(-s, 1), end(s, -1)];
  }

  // The figures as single strokes in a box 0.62 by 1, as the engraver's cutter draws them.
  const FIGURES = {
    1: (x) => { x.moveTo(0.12, 0.8); x.lineTo(0.36, 1); x.lineTo(0.36, 0); },
    2: (x) => { x.moveTo(0.02, 0.76); x.bezierCurveTo(0.05, 1.08, 0.6, 1.08, 0.6, 0.73); x.bezierCurveTo(0.6, 0.5, 0.2, 0.32, 0.02, 0); x.lineTo(0.62, 0); },
    3: (x) => { x.moveTo(0.05, 1); x.lineTo(0.57, 1); x.lineTo(0.29, 0.62); x.bezierCurveTo(0.72, 0.62, 0.72, 0, 0.31, 0); x.bezierCurveTo(0.14, 0, 0.04, 0.09, 0.01, 0.22); },
    4: (x) => { x.moveTo(0.46, 0); x.lineTo(0.46, 1); x.lineTo(0, 0.28); x.lineTo(0.62, 0.28); },
    6: (x) => { x.moveTo(0.55, 0.88); x.bezierCurveTo(0.4, 1.08, 0.02, 1.05, 0.02, 0.42); x.bezierCurveTo(0.02, -0.14, 0.6, -0.14, 0.6, 0.31); x.bezierCurveTo(0.6, 0.7, 0.08, 0.7, 0.03, 0.33); },
    5: (x) => { x.moveTo(0.56, 1); x.lineTo(0.13, 1); x.lineTo(0.07, 0.56); x.bezierCurveTo(0.3, 0.74, 0.62, 0.62, 0.62, 0.32); x.bezierCurveTo(0.62, -0.1, 0.1, -0.1, 0.01, 0.2); },
    9: (x) => { x.moveTo(0.07, 0.12); x.bezierCurveTo(0.22, -0.08, 0.6, -0.05, 0.6, 0.58); x.bezierCurveTo(0.6, 1.14, 0.02, 1.14, 0.02, 0.69); x.bezierCurveTo(0.02, 0.3, 0.54, 0.3, 0.59, 0.67); },
    7: (x) => { x.moveTo(0.02, 1); x.lineTo(0.61, 1); x.bezierCurveTo(0.4, 0.68, 0.24, 0.36, 0.2, 0); },
    8: (x) => { x.ellipse(0.31, 0.75, 0.24, 0.25, 0, 0, 2 * Math.PI); x.moveTo(0.6, 0.25); x.ellipse(0.31, 0.25, 0.29, 0.25, 0, 0, 2 * Math.PI); },
    0: (x) => { x.ellipse(0.31, 0.5, 0.29, 0.5, 0, 0, 2 * Math.PI); },
  };

  // The figures stand over the slot on the larger cases and under it on the smallest: height of their foot, distance from one to the next, their size.
  const FIGURED = size.own('case', 'FIGURED', { z: 4.34, pitch: 1.33, tall: 0.75 }), WORDS = size.own('case', 'WORDS', { z: 0.68, cap: 0.76, long: 9.87, weight: 400 });

  /** The engraved wall's steel: brushed along the wall, with dark-filled cuts. Its picture covers the wall from corner to corner.
   *  engrave(ref) cuts the reference, which differs from version to version. */
  function engraved(M, solid) {
    const k = 2048 / D.lugGap, H = Math.round(D.seatZ * k);
    const steel = solid ? twin(M.brushed) : M.brushed.clone(), picture = (q, colour) => { const t = new THREE.CanvasTexture(q); t.anisotropy = M.maxAniso; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };
    steel.name = 'engraved wall';
    steel.map = null; steel.normalMap = null; steel.bumpMap = null; steel.bumpScale = 1.5;
    let cut = '';
    const engrave = (ref) => {
      if (ref === cut) return;
      cut = ref;
      // Fresh canvases per distinct reference: in WebKit, repainting a 2D canvas after WebGL has read it freezes the page.
      const c = document.createElement('canvas'), h = document.createElement('canvas');
      for (const q of [c, h]) { q.width = 2048; q.height = H; }
      const x = c.getContext('2d'), y = h.getContext('2d');
      x.fillStyle = '#d2d2d2'; x.fillRect(0, 0, c.width, c.height);
      y.fillStyle = '#fff'; y.fillRect(0, 0, c.width, c.height);
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 2600; i++) {
        const at = [rnd() * c.width - 300, Math.floor(rnd() * c.height), 200 + 700 * rnd(), 1], v = rnd();
        x.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.03 + 0.1 * rnd()})` : `rgba(255,255,255,${0.04 + 0.14 * rnd()})`;
        x.fillRect(...at);
        y.fillStyle = `rgba(0,0,0,${0.02 + 0.06 * rnd()})`; y.fillRect(...at);
      }
      for (const [q, ink] of [[x, size.own('case', 'INK', '#191919')], [y, '#000']]) {
        q.setTransform(k, 0, 0, -k, c.width / 2, c.height);   // mm: to the reader's right, and height z
        q.strokeStyle = q.fillStyle = ink; q.lineCap = q.lineJoin = 'round';
        [...ref].forEach((ch, i) => {
          q.save(); q.translate((i - 2.5) * FIGURED.pitch - 0.31 * FIGURED.tall, FIGURED.z); q.scale(FIGURED.tall, FIGURED.tall);
          q.lineWidth = 0.13; q.beginPath(); FIGURES[ch](q); q.stroke(); q.restore();
        });
        q.save(); q.translate(0, WORDS.z); letters(q, 'ORIG.ROLEX DESIGN', WORDS.cap, { weight: WORDS.weight, fit: WORDS.long }); q.restore();
      }
      const old = [steel.map, steel.bumpMap];
      steel.map = picture(c, true); steel.bumpMap = picture(h);
      for (const t of old) if (t) t.dispose();
    };
    return { steel, engrave };
  }

  function mesh(geo, material, name) {
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  async function buildCase({ M, F, report }) {
    const warn = (text) => (report.warnings ||= []).push(`case: ${text}`);
    const q = quarter(), round = rings(), steel = [], brushed = [];
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      steel.push(...q.polished.map(r => skin(r, sx, sy)));
      brushed.push(...q.brushed.map(r => skin(r, sx, sy)), ...round.map(r => skin(r, sx, sy)));
    }
    brushed.push(...wallRows(false).map(r => skin(r, 1, -1, 0)));
    const cut = merge(wallRows(true).map(r => skin(r, 1, 1, 0))), at = cut.attributes.position, uv = cut.attributes.uv;
    for (let i = 0; i < at.count; i++) uv.setXY(i, (IN - at.getX(i)) / D.lugGap, at.getZ(i) / D.seatZ);

    const group = new THREE.Group(), wall = engraved(M, !!F.solid);
    group.name = 'case';
    group.add(mesh(merge(steel), F.case, 'case, polished'), mesh(merge(brushed), M.brushed, 'case, brushed underside'), mesh(cut, wall.steel, 'wall between the lugs at 12, engraved'));

    let triangles = 0;
    for (const m of group.children) {
      triangles += m.geometry.index.count / 3;
      for (const key of ['position', 'normal']) if (m.geometry.attributes[key].array.some(v => !Number.isFinite(v))) warn(`${m.name} has a ${key} that is not a number`);
    }
    const box = new THREE.Box3().setFromObject(group), size = box.getSize(new THREE.Vector3());
    if (Math.abs(size.y - 2 * D.lugTipY) > 0.06) warn(`lug to lug is ${size.y.toFixed(2)}, not ${2 * D.lugTipY}`);
    if (Math.abs(size.x - 2 * D.caseR) > 0.03) warn(`the case is ${size.x.toFixed(2)} across, not ${2 * D.caseR}`);
    report.case = { across: +size.x.toFixed(3), tipToTip: +size.y.toFixed(3), triangles };
    // wear: the version's own number on the wall (index.js calls it at the start and at every change).
    return { group, wear: ({ ref }) => wall.engrave(ref.slice(0, 6)) };
  }

  return { buildCase };
};
