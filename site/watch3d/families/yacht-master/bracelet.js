// The Oyster bracelet's links and its two end links. The loop itself is band.js's (solveBand); the clasp, from screw 5
// of one half to screw 5 of the other, is clasp.js's.
//
// A link is one rigid piece of three bars, and the chain turns once a link, at its screw (kit/knuckle.js). The two
// brushed outer bars end in a round about the link's own screw (the end nearer the watch) and stop crisp a gap short
// of the next link's round; the polished centre bar is the mirror image: crisp behind, and a round about the next
// link's screw. A round end turns inside itself, so nothing swings out of the band as a joint turns, and the top and
// the underside of every link are curves tangent to both rounds: the outside of the whole bracelet is one smooth
// band crossed by seams, the rows' seams staggered by a thickness and a gap. The last link is the one exception: the
// clasp holds screw 5 with a centre knuckle, so that link's outer bars are round at both ends and its centre bar
// crisp at both.
//
// TRICK, stated: FOLLOW = 1 makes each link's top for the two turns its own joints have in this loop, so the band is
// exactly smooth; a real bracelet's links are all alike, made for one turn (FOLLOW = 0 builds that).
//
// Each link is built in its own frame (screw at the origin, +Y to the next screw, +Z outward), turned to its heading,
// moved to its screw, and merged with the others of its finish: one geometry a finish for a half, drawn twice (the
// second half is the first turned half a turn about Z). So the links are not separate objects; the pose is baked.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, lathe, merge, rng } from '../../kit/geo.js';
import { OYSTER, linkSizes, smooth, occl, roundCorners, densify, insetPoly2 as insetPoly, polyGap, piece, domeAt, sideHair, sideBright as brightSide } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import band from './band.js';

/** The part made for a size (size.js). */
export default (size) => {
  const { BAND, RHO, ROW_FINISH, rowsAt, bandWidth, topLine, solveBand } = size.part(band);
  const { D, own, lugSlope, lugTop, lugUnder, underLugTop } = size;

  const BRACELET = BAND;

  const B = BAND;
  const UP = B.thicknessUp, DOWN = B.thicknessDown, P = B.pitch, GAP = B.endGap;
  const R = RHO;              // radius of a link's round end: half its thickness

  // Sizes only this file uses, mm.
  // The shape of a link is the kit's Oyster link at this bracelet's sizes: 9.41 screw to screw, 3.2 thick, outer rows 5.2 wide.
  const SZ = linkSizes(OYSTER, { length: P, thickness: UP + DOWN, width: (B.widthLug * (1 - B.centreShare)) / 2 });
  const FOLLOW = 1;                   // TRICK, stated: every top is made for its own two joints (see the note above)
  const DESIGN_TURN = 20 * DEG;       // the one turn identical links would be made for (FOLLOW = 0)
  const CROWN_OUTER = [0.02, SZ.crownOuter], CROWN_CENTRE = SZ.crownCentre;   // fall of the top across: all but flat (to the hairline, to the edge)
  const EDGE_OUTER = SZ.edge;  // radius of the polished edge between an outer link's top and the bracelet's side
  const EDGE_HAIR = SZ.hair;   // radius of an edge beside the hairline between two rows
  const DOME = SZ.dome;        // the polished side face stands this far out in its middle: a flat one mirrors one patch
  // The dark fillers lie where no link ever comes, with their faces inside the steel: a sheet in each hairline (a
  // link's outline from screw to screw, drawn in), and a bar across each seam of a row, from inside the crisp end to
  // inside the round it faces. That round is concentric with its screw, so the bar is inside it however the joint turns.
  const BAR_IN = 0.3, BAR_V = 0.4;    // a seam's bar: how far into the steel either side, and its half height about the screw line
  const BAR_EDGE = 0.15;      // a bar stops this far inside the bracelet's polished side
  const PLATE_IN = 0.28, PLATE_T = B.rowGap + 0.04;
  const LUG_HAIR = [-0.012, 0.047];                    // the sheet between a shoulder and the lug beside it, from the shoulder's side
  const PATCH_U = 0.5, PATCH_V0 = -0.8, PATCH_V1 = 0.45;   // the patch that joins the shoulder's sheet to the first link's: half length, depth
  const SCREW_R = 0.8, PIN_END_R = 0.55, SCREW_LINKS = 3;   // slotted heads on the last links before the clasp
  // The end link (estimates of this file):
  const WALL_R = own('bracelet', 'WALL_R', 19.35);       // LEAD: the round case wall between the lugs, as case.js has it (the brief said about 19.45)
  const END_IN_T = own('bracelet', 'END_IN_T', 17.6), END_IN_S = own('bracelet', 'END_IN_S', 15.9);   // the tongue and the shoulders run in to these y, inside that wall
  const LUG_FACE_Y0 = own('case', 'LUG_FACE_Y0', 16.2);   // where the lugs' inner faces start, as case.js has it
  const END_FLOOR = 0.14;     // the end link's underside sits this far above the lugs' undersides
  const KNUCKLE = 1.1;        // steel under the first screw (a link has R there): keeps the end link's hang small
  const R_SHOULDER = SZ.lipTop, R_HEEL = 0.4;     // round corners of a shoulder's outer face: at its top (as a link's crisp end), at its foot

  const softmin = (a, b, e = 1e-4) => 0.5 * (a + b - Math.sqrt((a - b) * (a - b) + e));

  function interp(xs, ys, x) {
    let lo = 0, hi = xs.length - 1;
    if (x <= xs[0]) return ys[0];
    if (x >= xs[hi]) return ys[hi];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
    return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Profiles: closed polygons of [y, z], anticlockwise seen from +X.

  /**
   * Side profiles of the N links of a half, each in its own frame: { outer, centre, plate, top, under, shadeOuter,
   * shadeCentre }. turn0 is the turn at screw 0, between the end link's line and link 0.
   */
  function linkProfiles(L, turn0) {
    const N = L.pins.length - 1;
    const shade = (poly) => { const ys = poly.map(q => q[0]), y0 = Math.min(...ys), y1 = Math.max(...ys); return poly.map(([y]) => occl(2 * Math.min(y - y0, y1 - y) + GAP)); };
    return linkBends(L, turn0, { follow: FOLLOW, design: DESIGN_TURN }).map((b, k) => {
      const q = knuckleLink({ pitch: P, r: R, gap: GAP, ...b, lipTop: SZ.lipTop, lipUnder: SZ.lipUnder, step: 0.6, nArc: 18, nLip: 5 });
      const last = k === N - 1, outer = last ? q.both : q.outer, centre = last ? q.between : q.centre;
      return { outer, centre, plate: insetPoly(q.both, PLATE_IN), top: q.top, under: q.under, shadeOuter: shade(outer), shadeCentre: shade(centre) };
    });
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The dark fillers. A hairline between two rows and the seam between two links of a row are slots right through the
  // bracelet; a thin dark sheet in each hairline and a dark bar in each seam shut them. Both lie where no link ever comes.

  /** A flat-shaded prism: the closed anticlockwise polygon poly ([y, z]) from xa(y) to xb(y). */
  function prism(poly, xa, xb) {
    const fa = typeof xa === 'function' ? xa : () => xa, fb = typeof xb === 'function' ? xb : () => xb;
    const clean = poly.filter((p, i) => { const q = poly[(i + poly.length - 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
    const n = clean.length, pos = [];
    const A = clean.map(p => [fa(p[0]), p[0], p[1]]), C = clean.map(p => [fb(p[0]), p[0], p[1]]);
    const tri = (p, q, r) => pos.push(p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], C[j]); tri(A[i], C[j], C[i]); }
    for (const [p, q, r] of THREE.ShapeUtils.triangulateShape(clean.map(v => new THREE.Vector2(v[0], v[1])), [])) {
      const ccw = (clean[q][0] - clean[p][0]) * (clean[r][1] - clean[p][1]) - (clean[r][0] - clean[p][0]) * (clean[q][1] - clean[p][1]) > 0;
      if (ccw) { tri(C[p], C[q], C[r]); tri(A[p], A[r], A[q]); } else { tri(C[p], C[r], C[q]); tri(A[p], A[q], A[r]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.computeVertexNormals();
    return g;
  }

  /** A kit geometry made fit to merge with the prisms: no index, no colours. */
  function plain(g) { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('color'); return o; }

  /**
   * Brushed side faces (titanium). The kit runs a side's grain round the link's outline, which no mirror shows and satin shows as a
   * ring; the real ones are brushed straight along the link. s0: the link's distance along the chain. The face gets vertices of
   * its own, so that no triangle has two directions.
   */
  function straightGrain(g, s0) {
    const A = g.attributes, idx = g.index.array, flat = (k) => Math.abs(A.normal.getX(k)) > 0.8;
    const list = Object.fromEntries(Object.keys(A).map(n => [n, Array.from(A[n].array)])), own = new Map();
    const copy = (k) => {
      if (!own.has(k)) {
        own.set(k, list.position.length / 3);
        for (const n of Object.keys(A)) if (n !== 'uv') list[n].push(...A[n].array.slice(k * A[n].itemSize, (k + 1) * A[n].itemSize));
        list.uv.push((s0 + A.position.getY(k)) / BRUSH_TILE, A.position.getZ(k) / BRUSH_TILE);
      }
      return own.get(k);
    };
    const out = [];
    for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]]; out.push(...(t.every(flat) ? t.map(copy) : t)); }
    for (const n of Object.keys(A)) g.setAttribute(n, new THREE.Float32BufferAttribute(list[n], A[n].itemSize));
    g.setIndex(out);
    return g;
  }

  const boxYZ = (y0, y1, z0, z1) => [[y0, z0], [y1, z0], [y1, z1], [y0, z1]];

  // ---------------------------------------------------------------------------------------------------------------
  // Links

  const SIDE_HAIR = sideHair(EDGE_HAIR);
  const sideBright = (dome) => brightSide(EDGE_OUTER, dome);

  /** A screw's slotted head (side +1) or the plain end of its rod (side -1), standing on a side face at x, about at = [y, z]. */
  function screw(x, side, slotAngle, at) {
    const head = side > 0, R = head ? SCREW_R : PIN_END_R, h = head ? 0.035 : 0.02, c = head ? 0.07 : 0.05;
    const turn = (g) => g.rotateY(side * Math.PI / 2).translate(x, at[0], at[1]);
    const steel = turn(lathe([[[R, -0.12], [R, h - c]], [[R, h - c], [R - c, h]], [[R - c, h], [0, h]]], { segs: 40, shade: () => 1 }));
    const dark = [turn(plain(lathe([[[R + 0.06, 0.022], [R - 0.02, 0.022]]], { segs: 40 })))];
    if (head) {
      const w = 0.13, l = R - c - 0.03, ca = Math.cos(slotAngle), sa = Math.sin(slotAngle);
      const slot = [[-l, -w], [l, -w], [l, w], [-l, w]].map(([p, q]) => [p * ca - q * sa, p * sa + q * ca]);
      dark.push(prism(slot.map(([p, q]) => [p + at[0], q + at[1]]), x + h - 0.05, x + h + 0.008));
    }
    return { steel, dark };
  }

  /**
   * Geometry of link k (screw k to screw k + 1) in its own frame, by finish. s0 is screw k's distance along the chain,
   * `last` the number of links; brushedSides, whether the bracelet's sides are brushed and not polished.
   */
  function linkGeometry(k, s0, prof, last, rand, brushedSides = false) {
    const at = (y) => rowsAt(bandWidth(s0 + y));
    const out = { brushed: [], polished: [], centre: [], centreUnder: [], dark: [] };
    const hair = (y, side) => { const r = at(y); return side * (r[1].x1 + r[2].x0) / 2; };
    const uRef = [P / 2, prof.top(P / 2), s0 + P / 2];   // the grain runs on from link to link, as on one sheet
    for (let i = 0; i < 3; i++) {
      const outer = i !== 1, side = i - 1;   // -1 the 9 o'clock row, +1 the 3 o'clock row
      // the first link lies between the lugs with a hair of clearance, so its side faces are all but flat
      const bright = sideBright(k === 0 ? 0.02 : DOME);
      const g = piece(outer ? prof.outer : prof.centre, outer ? prof.shadeOuter : prof.shadeCentre, (y) => at(y)[i].x0, (y) => at(y)[i].x1, {
        a: outer && side < 0 ? bright : SIDE_HAIR, b: outer && side > 0 ? bright : SIDE_HAIR,
        crown: outer ? (side < 0 ? [CROWN_OUTER[1], CROWN_OUTER[0]] : CROWN_OUTER) : CROWN_CENTRE, nTop: outer ? 5 : 8, uRef, satinUnder: outer ? null : [0, -1],
      });
      out[outer ? ROW_FINISH[i] : 'centre'].push(...g.skin);
      out[outer ? 'brushed' : 'centreUnder'].push(...g.under);
      out[outer ? 'polished' : 'centre'].push(...(outer && brushedSides ? g.polished.map(o => straightGrain(o, s0)) : g.polished));
      // screws: on the links nearest the clasp, each in the middle of its link's round end
      if (outer && k >= last - SCREW_LINKS && k > 0) {
        const face = (side < 0 ? at(0)[i].x0 : at(0)[i].x1) + side * (domeAt(g.G, side, 0, 0, bright.dome) + 0.012);
        const s = screw(face, side, rand() * Math.PI, [0, 0]);
        out.polished.push(s.steel); out.dark.push(...s.dark);
      }
    }
    // The sheet in each hairline has the link's outline from screw to screw, drawn in, and goes with the link; the
    // sheets of two neighbours lap over each other about their screw (alternately a hair thinner, so no two faces
    // share a plane).
    const t = PLATE_T - (k % 2) * 0.012;
    for (const side of [-1, 1]) out.dark.push(prism(prof.plate, (y) => hair(y, side) - t / 2, (y) => hair(y, side) + t / 2));
    // The bar in the centre row's seam, a gap past the round about this link's screw (the link before's, or the end
    // link's tongue), and the bars in the outer rows' seams before the next link's rounds.
    const r0 = at(R), bar0 = boxYZ(R - BAR_IN, R + GAP + BAR_IN, -BAR_V, BAR_V);
    out.dark.push(prism(bar0, r0[1].x0 - 0.2, r0[1].x1 + 0.2));
    if (k < last - 1) {
      const r1 = at(P - R), bar1 = boxYZ(P - R - GAP - BAR_IN, P - R + BAR_IN, -BAR_V, BAR_V);
      out.dark.push(prism(bar1, r1[0].x0 + BAR_EDGE, r1[1].x0 + 0.2), prism(bar1, r1[1].x1 - 0.2, r1[2].x1 - BAR_EDGE));
    }
    return out;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The end link, in the watch's own (y, z) for the 12 o'clock half: a polished tongue in the centre row that holds screw 0
  // in a round between the first link's outer bars, and a brushed shoulder in each outer row that stops a gap short of them.

  function endLinkProfiles(p0, h0) {
    const d = [Math.cos(h0), Math.sin(h0)], nn = [-Math.sin(h0), Math.cos(h0)];
    /** A point in segment 0's frame: u along it from pin 0, v outward. */
    const W = (u, v) => [p0[0] + u * d[0] + v * nn[0], p0[1] + u * d[1] + v * nn[1]];
    const uOf = (p) => (p[0] - p0[0]) * d[0] + (p[1] - p0[1]) * d[1];
    // the line the tops follow: topGap under the lug tops. Screw 0 hangs UP + topGap under the lug top, so that line
    // touches the round about the screw, at `touch`: the tongue's top runs into its round without a corner.
    const ys = [], zs = [];
    for (let yb = 12; yb <= 27; yb += 0.02) { const q = underLugTop(yb, B.topGap); ys.push(q[0]); zs.push(q[1]); }
    const { leave, touch, slope } = topLine();
    const zLug = (y) => B.pinAt && y > leave[0] ? leave[1] + (y - leave[0]) * slope : interp(ys, zs, y);
    const aTouch = Math.atan2(touch[1] - p0[1], touch[0] - p0[0]);
    const floor = (y) => lugUnder(y) + END_FLOOR;
    const solve = (f, lo, hi) => { for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (f(mid) * f(lo) <= 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };

    // --- the tongue ---
    const T = [];
    const k0 = W(0, -KNUCKLE), under = (y) => softmin(floor(y), k0[1] + (y - k0[0]) * Math.tan(h0), 4e-3);
    for (let y = END_IN_T; y < k0[0] - 0.15; y += 0.25) T.push([y, under(y)]);
    const nS = 16;   // round under the screw and out to the screw line, never further from the screw than a link's round
    for (let i = 0; i <= nS; i++) { const f = i / nS, r = KNUCKLE + (RHO - KNUCKLE) * smooth(f), a = -Math.PI / 2 * (1 - f); T.push(W(r * Math.cos(a), r * Math.sin(a))); }
    // ...then the round about the screw, over the top as far as the line of the tops
    for (let i = 1; i <= 16; i++) { const a = h0 + (aTouch - h0) * i / 16; T.push([p0[0] + R * Math.cos(a), p0[1] + R * Math.sin(a)]); }
    for (let y = touch[0] - 0.2; y > END_IN_T + 0.1; y -= 0.25) T.push([y, zLug(y)]);
    T.push([END_IN_T, zLug(END_IN_T)]);
    const tongue = densify(T, 0.3);

    // --- a shoulder: its outer face is square to link 0, one gap short of the rounds of its outer bars ---
    const us = -(RHO + GAP);
    const vF = solve((v) => { const q = W(us, v); return q[1] - floor(q[0]); }, -4, 0);
    const vT = solve((v) => { const q = W(us, v); return q[1] - zLug(q[0]); }, 0, 3);
    const F = W(us, vF), Tp = W(us, vT), S = [];
    for (let y = END_IN_S; y < F[0] - 0.5; y += 0.25) S.push([y, floor(y)]);
    S.push([F[0], F[1], R_HEEL, 5], [Tp[0], Tp[1], R_SHOULDER, 12]);
    for (let y = Tp[0] - 1.0; y > END_IN_S + 0.1; y -= 0.25) S.push([y, zLug(y)]);
    S.push([END_IN_S, zLug(END_IN_S)]);
    const shoulder = densify(roundCorners(S), 0.3);

    return {
      tongue, shoulder, W, us, down: [-nn[0], -nn[1]],   // down as the first link has it: the tongue's end faces it
      turn0: h0 - Math.atan(slope),       // the turn at screw 0, from the line of the lug tops to link 0
      tongueRef: [touch[0], touch[1], 0], shoulderRef: [Tp[0], Tp[1], us],
      tongueShade: tongue.map(p => occl(2 * (RHO - uOf(p)) + GAP)),
      shoulderShade: shoulder.map(p => occl(2 * (us - uOf(p)) + GAP)),
    };
  }

  function endLink(E) {
    const rows = rowsAt(bandWidth(0));
    const out = { brushed: [], polished: [], centre: [], centreUnder: [], dark: [] };
    const hairEdge = { ...SIDE_HAIR, r: 0.12 };
    rows.forEach((r, i) => {
      const outer = r.outer;
      const g = piece(outer ? E.shoulder : E.tongue, outer ? E.shoulderShade : E.tongueShade, () => r.x0, () => r.x1, {
        a: i === 0 ? hairEdge : SIDE_HAIR, b: i === 2 ? hairEdge : SIDE_HAIR,
        crown: outer ? (i === 0 ? [CROWN_OUTER[1], CROWN_OUTER[0]] : CROWN_OUTER) : CROWN_CENTRE, nTop: outer ? 5 : 8, uRef: outer ? E.shoulderRef : E.tongueRef, satinUnder: outer ? null : E.down,
      });
      out[outer ? ROW_FINISH[i] : 'centre'].push(...g.skin);
      out[outer ? 'brushed' : 'centreUnder'].push(...g.under);
      out[outer ? 'polished' : 'centre'].push(...g.polished);
    });
    // Inside the round wall the case's own underside is at z 0, higher than the lugs' undersides beside it: keep the
    // end link's hidden part above it, so that it comes out of the wall and not through the case's floor.
    for (const g of [...out.brushed, ...out.polished, ...out.centre, ...out.centreUnder]) {
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) if (Math.hypot(p.getX(k), p.getY(k)) < WALL_R - 0.08 && p.getZ(k) < 0.12) p.setZ(k, 0.12);
    }
    // dark: a sheet in each hairline with the shoulder's outline and the patch that joins it to the first link's, a bar
    // in the seam between each shoulder and the round of the first link's outer bar, and a sheet between each shoulder
    // and the lug's inner face
    const hair = (rows[1].x1 + rows[2].x0) / 2;
    const gap = [E.W(E.us - BAR_IN, -BAR_V), E.W(-R + BAR_IN, -BAR_V), E.W(-R + BAR_IN, BAR_V), E.W(E.us - BAR_IN, BAR_V)];
    const lugFace = [];
    for (let y = LUG_FACE_Y0 + 0.2; y <= D.lugTipY - 0.54; y += 0.3) lugFace.push([y, lugUnder(y) + 0.35]);
    for (let y = D.lugTipY - 0.55; y >= LUG_FACE_Y0 + 0.19; y -= 0.3) lugFace.push([y, lugTop(y) - 0.55]);
    const um = E.us + GAP / 2, patch = [E.W(um - PATCH_U, PATCH_V0), E.W(um + PATCH_U, PATCH_V0), E.W(um + PATCH_U, PATCH_V1), E.W(um - PATCH_U, PATCH_V1)];
    for (const side of [-1, 1]) {
      out.dark.push(prism(insetPoly(E.shoulder, PLATE_IN), side * hair - PLATE_T / 2, side * hair + PLATE_T / 2));
      out.dark.push(prism(patch, side * hair - PLATE_T / 2, side * hair + PLATE_T / 2));
      out.dark.push(prism(gap, Math.min(side * (hair - 0.2), side * (rows[2].x1 + 0.02)), Math.max(side * (hair - 0.2), side * (rows[2].x1 + 0.02))));
      out.dark.push(prism(lugFace, Math.min(side * (rows[2].x1 + LUG_HAIR[0]), side * (rows[2].x1 + LUG_HAIR[1])), Math.max(side * (rows[2].x1 + LUG_HAIR[0]), side * (rows[2].x1 + LUG_HAIR[1]))));
    }
    return out;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Checks

  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

  /** F: finish.js. The loop check in node calls this without materials. */
  function buildBracelet({ M, F = { case: M, centre: M }, report }) {
    const { L, failures, summary } = solveBand();
    if (report) {
      report.bracelet = summary;
      if (!Array.isArray(report.warnings)) report.warnings = [];
    }
    const fail = (text) => { failures.push(text); };   // summary.failures is this list: the loop check in node reads it
    const group = new THREE.Group();
    group.name = 'bracelet';

    const N = L.pins.length - 1;   // links per half, screw 0 to screw N; screw N itself is the clasp's
    const place = (g, k) => g.rotateX(L.heading[k]).translate(0, L.pins[k][0], L.pins[k][1]);

    const rand = rng(126622);
    const E = endLinkProfiles(L.pins[0], L.heading[0]);
    const profs = linkProfiles(L, E.turn0);
    const parts = endLink(E);
    for (let k = 0; k < N; k++) {
      const g = linkGeometry(k, L.s[k], profs[k], N, rand, !!F.case.sides);
      for (const f of Object.keys(parts)) for (const one of g[f]) parts[f].push(place(one, k));
    }

    // No bar may reach into the next one of its row, nor the end link into the first link. The polygons are the ones
    // swept above, in the pose they are drawn in.
    const outer = profs.map((q, k) => placeLink(L, k, q.outer)), centre = profs.map((q, k) => placeLink(L, k, q.centre));
    const gaps = [];
    for (let k = 0; k + 1 < N; k++) {
      gaps.push([`the outer bars of links ${k + 1} and ${k + 2}`, polyGap(outer[k], outer[k + 1])]);
      gaps.push([`the centre bars of links ${k + 1} and ${k + 2}`, polyGap(centre[k], centre[k + 1])]);
    }
    gaps.push(['the end link\'s shoulders and link 1', polyGap(E.shoulder, outer[0])]);
    gaps.push(['the end link\'s tongue and link 1', polyGap(E.tongue, centre[0])]);
    let clearance = Infinity;
    for (const [what, gap] of gaps) {
      clearance = Math.min(clearance, gap);
      if (gap < 0.08) fail(gap > 0 ? `only ${gap.toFixed(3)} mm between ${what}` : `${what} cut into each other`);
    }
    // The band: the tops of both rows against the smooth line through the screws (kit/knuckle.js).
    const band = checkBand(L, { outer: [E.shoulder, ...outer], centre: [E.tongue, ...centre], thickness: UP + DOWN, turn0: E.turn0, from: 0, to: N - 0.25 });
    for (const f of band.failures) fail(f);

    // The centre row is of the outer rows' metal, or, on a two-metal watch, of gold all through and then meshes of its own.
    if (F.centre === F.case) {
      parts.polished.push(...parts.centre); parts.brushed.push(...parts.centreUnder);
      delete parts.centre; delete parts.centreUnder;
    }
    const mats = { brushed: F.case.brushedAO, polished: F.case.sides ?? F.case.polishedAO, centre: F.centre.polishedAO, centreUnder: F.centre.brushedAO, dark: M.dark };
    const geo = {}, count = {};
    for (const f of Object.keys(parts)) { geo[f] = merge(parts[f]); count[f] = geo[f] ? Math.round(tris(geo[f])) : 0; }
    for (const f of Object.keys(geo)) if (!geo[f]) fail(`the ${f} pieces could not be merged into one geometry`);
    let meshes = 0;
    for (let h = 0; h < 2; h++) {
      const half = new THREE.Group();
      half.name = h === 0 ? 'bracelet, 12 o\'clock half' : 'bracelet, 6 o\'clock half';
      half.rotation.z = h * Math.PI;
      for (const f of Object.keys(geo)) {
        if (!geo[f]) continue;
        const mesh = new THREE.Mesh(geo[f], mats[f]);
        mesh.name = { dark: 'dark fillers', centre: 'centre links', centreUnder: 'centre links, underside' }[f] || `${f} ${F.case.metal}`;
        mesh.castShadow = mesh.receiveShadow = f !== 'dark';   // a filler down a slot takes no light worth a shadow, and its shadow would only band
        half.add(mesh); meshes++;
      }
      group.add(half);
    }

    if (report) {
      Object.assign(report.bracelet, {
        clearance: +clearance.toFixed(3),            // least distance between two pieces of one row, in the drawn pose
        band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch, seam: band.seam },
        linkTops: { follow: FOLLOW, designTurnDeg: DESIGN_TURN / DEG, turn0Deg: +(E.turn0 / DEG).toFixed(1), crowns: profs.map(q => +(q.top(P / 2) - R).toFixed(3)) },
        triangles: 2 * Object.values(count).reduce((a, b) => a + b, 0),
        trianglesByFinish: count,
        drawCalls: meshes,
        profilePoints: profs[0].outer.length,
      });
      report.warnings.push(...failures.map(f => `bracelet: ${f}`));
    }
    return { group, loop: L };
  }

  return { BRACELET, buildBracelet };
};
