// The Oyster bracelet: seven links above, five below and the two end links. band.js solves the loop; clasp.js takes over
// at each half's last pin.
// A link is one rigid piece of three bars on the kit's hinge (kit/knuckle.js): every bar has one round end about a screw
// and one crisp end a hairline short of the next round, so a link turns inside its neighbour and the tops run on as one
// smooth sheet. All tops are brushed along the band; the bracelet's own two sides are polished, with a crisp edge.
// The end link fills the gap between the lugs just under their top line; its centre tab carries screw 0.
// A trick: each link's top is curved for its own two joints. Real links are all alike.
// Frames: each link sits at its screw, +Y along the band, +Z away from the wrist. The 6 o'clock half is the 12 o'clock
// half turned half round, not mirrored, so no face is flipped.
import * as THREE from '../../vendor/three.module.js';
import { merge, polyArea, roundPoly } from '../../kit/geo.js';
import { OYSTER, linkSizes, piece, sideHair, sideBright } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import band from './band.js';

/** The part file for one size of the Oyster Perpetual (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, lugTop, lugUnder, underLugTop } = size;
  const { BAND, rowsAt, solveBand } = size.part(band);
  const BRACELET = BAND;

  const B = BAND, P = B.pitch, UP = B.thicknessUp, DOWN = B.thicknessDown, GAP = B.endGap, R = UP;
  const SZ = linkSizes(OYSTER, { length: P, thickness: UP + DOWN, width: (B.widthLug - B.rowCentre) / 2 });
  const LIMITS = size.own('bracelet', 'LIMITS', { ripple: 0.10, step: 0.05, mismatch: 0.04 });
  const FOLLOW = 1;             // 1: tops curved for their own joints; 0: all links alike

  const EDGE = 0.04;            // NOT IN DIMS: radius of the edge between a brushed top and the polished side; one crisp line
  const LIP_TOP = 1.10, LIP_UNDER = 1.15;   // NOT IN DIMS: the crisp ends' corners, by eye from the close photographs
  const CROWN_TURN = 4 * Math.PI / 180;     // NOT IN DIMS, by eye: extra bend at each joint, so every top is crowned along its length
  const CROWN_OUTER = 0.03, CROWN_CENTRE = 0.02;   // estimates: the tops are all but flat across
  const FLANK_DOME = 0.03;      // estimate: the polished sides are all but flat
  const RIM = EDGE + 0.15;      // dark fillers stop this far inside the bracelet's sides
  const BURY = 0.3;             // and run this far into the steel beside them

  // NOT IN DIMS: the links' width, measured every 60 rows on the maker's front picture: 20.6 at the first link's start and
  // 0.178 less for every mm along the band (19.4 at 7.4, 18.07 at 15.4, 16.6 at 22.3), eased into the clasp's width.
  const LINK_W0 = size.own('bracelet', 'LINK_W0', 20.65), LINK_TAPER = size.own('bracelet', 'LINK_TAPER', 0.178), TAPER_TO = size.own('bracelet', 'TAPER_TO', 22.5);

  const FIRST_SCREW = size.own('bracelet', 'FIRST_SCREW', [4, 3]);   // the first link that shows a screw, 12 and 6 o'clock half: three links and two, as on one photograph
  const HEAD_SIDE = -1;         // in a half's own frame: the heads face 9 o'clock on the 12 o'clock half and, turned with it, 3 o'clock on
                                // the other; the pins' plain ends show on the opposite side (one dealer's photographs of two 124300s)
  const HEAD_R = 0.88, HEAD_RIM = 0.08, SLOT_HALF = 0.13, HEAD_TOP = 0.07, HEAD_FLOOR = 0.025;   // estimates

  const END_IN = D.wallY - 0.2; // the end link runs in to here, under the bezel
  const UNDER_NOSE = size.own('bracelet', 'UNDER_NOSE', false);
  const END_FLOOR = 0.14;       // its underside lies this far above the lugs'
  const TAB_BLEND = 4.3;        // the tab's underside starts to drop to a link's full depth this far before screw 0
  const INK = 0.06;             // grey of a filler

  const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

  function linkWidth(s) {
    if (s <= TAPER_TO) return LINK_W0 - LINK_TAPER * Math.max(0, s);
    const left = LINK_W0 - LINK_TAPER * TAPER_TO - B.widthClasp, run = 2 * left / LINK_TAPER, t = Math.max(0, 1 - (s - TAPER_TO) / run);
    return B.widthClasp + left * t * t;
  }

  function mesh(geo, mat, name) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  /** Flat triangles, three [x, y, z] corners each, in one grey; the same attributes as the kit's pieces, for merging. */
  function flat(tris, grey = 1) {
    const n = tris.length, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
    g.computeVertexNormals();
    g.setIndex(Array.from({ length: n }, (_, i) => i));
    return g;
  }

  /** The walls of a [y, z] polygon pushed from xa to xb. No ends: every filler's ends are buried in steel, or asked for. */
  function prism(poly, xa, xb, ends = false) {
    const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [];
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length];
      t.push([xa, ...a], [xb, ...a], [xb, ...b], [xa, ...a], [xb, ...b], [xa, ...b]);
      if (ends && i > 0 && i < q.length - 1) t.push([xb, ...q[0]], [xb, ...a], [xb, ...b], [xa, ...q[0]], [xa, ...b], [xa, ...a]);
    });
    return flat(t, INK);
  }

  /** Grey along a profile: 1 in the open, darker down in the valley at each end face { e: point, d: way it faces }. */
  function shades(poly, ends) {
    return poly.map((p) => {
      let v = 1;
      for (const { e, d } of ends) {
        const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1], h = Math.abs((p[1] - e[1]) * d[0] - (p[0] - e[0]) * d[1]);
        if (a > -0.9 && a < 0.3) v = Math.min(v, 1 - 0.72 * smooth((a + 0.9) / 0.7) * (1 - smooth((h - 0.35) / 0.9)));
      }
      return v;
    });
  }

  /**
   * How far a polished side stands out at (y, z) of link profile q: most along the link's middle line, nothing at its rim.
   * The kit's own dome fans out from one point, which puts creases in the reflections on a side this long.
   */
  function flankDome(q, y, z) {
    const y1 = P - 2 * R - GAP, c = Math.min(y1, Math.max(0, y)), d2 = (y - c) ** 2 + (z - (q.top(c) + q.under(c)) / 2) ** 2;
    return FLANK_DOME * Math.max(0, 1 - d2 / (R * R)) ** 2;
  }

  /** One bar. open: the side (-1, +1) that is the bracelet's own polished edge, 0 for none; q: then its knuckleLink(). */
  function bar(poly, shade, x0, x1, uRef, open, out, q = null) {
    const bright = sideBright(EDGE, 0, { n: 5, rings: 7 }), hair = sideHair(SZ.hair);
    const crown = open < 0 ? [CROWN_OUTER, 0.02] : open > 0 ? [0.02, CROWN_OUTER] : CROWN_CENTRE;
    const g = piece(poly, shade, x0, x1, { a: open < 0 ? bright : hair, b: open > 0 ? bright : hair, crown, nTop: 4, hairGrey: 0.42, uRef });
    out.brushed.push(...g.skin);
    // Sides inside a row seam are matt: polished steel seen edge-on mirrors the studio however dark its vertex colour.
    g.polished.forEach((side, i) => (open === (i ? 1 : -1) ? out.polished : out.hidden).push(side));
    if (!open) return null;
    const edge = open < 0 ? x0 : x1, face = (y, z) => edge(y) + open * flankDome(q, y, z), e = 0.02;
    const flank = g.polished[open < 0 ? 0 : 1], pos = flank.attributes.position, nor = flank.attributes.normal;
    const cols = pos.count / g.G.rows, first = open < 0 ? 0 : g.G.m - cols;
    for (let i = 0; i < pos.count; i++) {
      if (!g.G.kinds[first + i % cols].cap) continue;
      const y = pos.getY(i), z = pos.getZ(i);
      const n = new THREE.Vector3(open, -open * (face(y + e, z) - face(y - e, z)) / (2 * e), -open * (face(y, z + e) - face(y, z - e)) / (2 * e)).normalize();
      pos.setX(i, face(y, z));
      nor.setXYZ(i, n.x, n.y, n.z);
    }
    return face;
  }

  /** A slotted screw head on the plane x = 0, facing +X, its skirt sunk into the domed side it sits on. */
  function screwHead(turn, segs = 48) {
    const steel = [], dark = [], r1 = HEAD_R - HEAD_RIM, a0 = Math.asin(SLOT_HALF / r1), c = Math.cos(turn), s = Math.sin(turn);
    const at = (u, v, x) => [x, u * c - v * s, u * s + v * c];
    const quad = (list, a, b, cc, d) => list.push(a, b, cc, a, cc, d);
    for (const sg of [1, -1]) {
      const rim = Array.from({ length: segs / 2 + 1 }, (_, i) => { const a = (sg > 0 ? 0 : Math.PI) + a0 + (Math.PI - 2 * a0) * i / (segs / 2); return [Math.cos(a), Math.sin(a)]; });
      for (let i = 0; i < rim.length - 1; i++) {
        const [p, q] = [rim[i], rim[i + 1]];
        steel.push(at(0, sg * SLOT_HALF, HEAD_TOP), at(r1 * p[0], r1 * p[1], HEAD_TOP), at(r1 * q[0], r1 * q[1], HEAD_TOP));
        quad(steel, at(HEAD_R * p[0], HEAD_R * p[1], HEAD_FLOOR), at(HEAD_R * q[0], HEAD_R * q[1], HEAD_FLOOR), at(r1 * q[0], r1 * q[1], HEAD_TOP), at(r1 * p[0], r1 * p[1], HEAD_TOP));
        quad(steel, at(HEAD_R * p[0], HEAD_R * p[1], -0.1), at(HEAD_R * q[0], HEAD_R * q[1], -0.1), at(HEAD_R * q[0], HEAD_R * q[1], HEAD_FLOOR), at(HEAD_R * p[0], HEAD_R * p[1], HEAD_FLOOR));
      }
      const u = r1 * Math.cos(a0), v = sg * SLOT_HALF;   // the slot's wall
      quad(dark, at(-u, v, HEAD_FLOOR), at(u, v, HEAD_FLOOR), at(u, v, HEAD_TOP), at(-u, v, HEAD_TOP));
    }
    const L = HEAD_R - 0.01;
    quad(dark, at(-L, -SLOT_HALF, HEAD_FLOOR), at(L, -SLOT_HALF, HEAD_FLOOR), at(L, SLOT_HALF, HEAD_FLOOR), at(-L, SLOT_HALF, HEAD_FLOOR));
    for (let i = 0; i < segs; i++) {   // the line of shadow round the head
      const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs, ro = HEAD_R + 0.06, p = (r, t, x) => at(r * Math.cos(t), r * Math.sin(t), x);
      quad(dark, p(ro, a, -0.02), p(ro, b, -0.02), p(HEAD_R, b, 0.02), p(HEAD_R, a, 0.02));
    }
    return { steel: flat(steel), dark: flat(dark, INK) };
  }

  /**
   * The end link's side profiles in the watch's own [y, z]. They follow the lug's top line: s runs along that line from
   * screw 0 (+ outward), v is the height over the line the screw hangs on.
   */
  function endLinkProfiles() {
    const depth = B.topGap + UP, ys = [], ss = [];
    let last = null, acc = 0;
    for (let y = END_IN - 1; y <= B.pinBaseY + 1; y += 0.02) {
      const q = underLugTop(y, depth);
      if (last) acc += Math.hypot(q[0] - last[0], q[1] - last[1]);
      ys.push(y); ss.push(acc); last = q;
    }
    const look = (xs, vs, x) => { let i = 1; while (i < xs.length - 1 && xs[i] < x) i++; return vs[i - 1] + (vs[i] - vs[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); };
    const sPin = look(ys, ss, B.pinBaseY);
    const pt = (s, v) => underLugTop(look(ss, ys, s + sPin), depth - v);
    const dir = (s) => { const a = pt(s - 0.02, 0), b = pt(s + 0.02, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const floor = (y) => lugUnder(y) + END_FLOOR;
    let sIn = -4;
    while (pt(sIn, UP)[0] > END_IN) sIn -= 0.005;
    const yIn = pt(sIn, UP)[0];
    const topIn = (from, out) => { const n = Math.ceil((from - sIn) / 0.25); for (let i = 1; i <= n; i++) out.push(pt(from + (sIn - from) * i / n, UP)); };
    const flatTo = (y1, n, out) => { for (let i = 0; i < n; i++) { const y = yIn + (y1 - yIn) * i / n; out.push([y, floor(y)]); } };

    const pin = pt(0, 0), d0 = dir(0), tab = [];
    const yB = pin[0] - TAB_BLEND, sU = -0.1, p1 = [yB, floor(yB)], p2 = pt(sU, -DOWN), d2 = dir(sU), ch = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const t1 = [ch, (floor(yB + 0.05) - floor(yB - 0.05)) / 0.1 * ch], t2 = [d2[0] * ch, d2[1] * ch];
    flatTo(yB, 10, tab);
    for (let i = 0; i < 14; i++) {
      const t = i / 14, h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t];
      tab.push([0, 1].map(c => h[0] * p1[c] + h[1] * t1[c] + h[2] * p2[c] + h[3] * t2[c]));
    }
    for (let i = 0; i < 3; i++) tab.push(pt(sU * (1 - i / 3), -DOWN));
    const a0 = Math.atan2(d0[1], d0[0]);
    for (let i = 0; i <= 28; i++) { const a = a0 - Math.PI / 2 + Math.PI * i / 28; tab.push([pin[0] + R * Math.cos(a), pin[1] + R * Math.sin(a)]); }
    topIn(0, tab);

    const sO = -(R + GAP), raw = [];
    let vB = 0;
    while (vB > -5 && pt(sO, vB)[1] > floor(pt(sO, vB)[0])) vB -= 0.005;
    const corner = pt(sO, vB), low = [];
    flatTo(corner[0] - 0.9, 12, low);
    for (const p of low) raw.push([...p, 0]);
    raw.push([...corner, 0.4]);
    for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 * i / 12; raw.push([...pt(sO - LIP_TOP + LIP_TOP * Math.cos(a), UP - LIP_TOP + LIP_TOP * Math.sin(a)), 0]); }
    const top = [];
    topIn(sO - LIP_TOP, top);
    for (const p of top) raw.push([...p, 0]);

    // Fillers: a band well inside the shoulder, for the two slits beside it, and a tongue across to link 0's round.
    const sE = sO - 0.35, core = [], back = [];
    for (let i = 0; i <= 16; i++) {
      const s = sIn + 0.05 + (sE - sIn - 0.05) * i / 16, a = pt(s, UP - 0.55), b = [a[0], floor(a[0]) + 0.45];
      core.push(a[1] > b[1] ? b : a); back.unshift(a);
    }
    // The filler across the slit into the lug. Where a lug rounds down long before its end (UNDER_NOSE) it stays under that round, or it would stand out dark.
    let slit = [...core, ...back];
    if (UNDER_NOSE) {
      const len = size.own('case', 'NOSE', 1.6), foot = size.own('case', 'NOSE_Z', -0.35), low = [], high = [];
      const round = (y) => { const w = Math.min(1, Math.max(0, (y - D.lugTipY + len) / len)); return foot + (lugTop(y) - foot) * (1 - w ** 2.3) ** (1 / 2.3); };
      for (let i = 0; i <= 16; i++) {
        const s = sIn + 0.05 + (sE - sIn - 0.05) * i / 16, a = pt(s, UP - 0.55);
        if (a[0] > D.lugTipY - 0.3) break;
        const z = Math.min(a[1], round(a[0]) - 0.15);
        low.push([a[0], Math.min(z, floor(a[0]) + 0.45)]); high.unshift([a[0], z]);
      }
      slit = [...low, ...high];
    }
    return {
      pin, d0, slit,
      tab: { poly: tab, ends: [{ e: [pin[0] + R * d0[0], pin[1] + R * d0[1]], d: d0 }], uRef: [...pt(0, UP), 0] },
      shoulder: { poly: roundPoly(raw, 0, 8), ends: [{ e: pt(sO, 0), d: dir(sO) }], uRef: [...pt(sO - LIP_TOP, UP), sO - LIP_TOP] },
      core: [...core, ...back],
      tongue: [pt(sO - 0.4, -0.2), pt(-R + 0.4, -0.2), pt(-R + 0.4, 0.2), pt(sO - 0.4, 0.2)],
    };
  }

  function endLinkGeometry(E) {
    const rows = rowsAt(B.widthLug), out = { brushed: [], polished: [], hidden: [] }, dark = [];
    const shT = shades(E.tab.poly, E.tab.ends), shS = shades(E.shoulder.poly, E.shoulder.ends);
    rows.forEach((r, i) => bar(i === 1 ? E.tab.poly : E.shoulder.poly, i === 1 ? shT : shS, () => r.x0, () => r.x1, (i === 1 ? E.tab : E.shoulder).uRef, 0, out));
    for (const sg of [-1, 1]) {
      const a = sg * rows[1].x1, b = sg * rows[2].x0, c = sg * rows[2].x1;
      dark.push(prism(E.core, a - sg * BURY, b + sg * BURY));
      dark.push(prism(E.slit, c - sg * BURY, sg * (D.lugGap / 2 + BURY)));   // across the slit into the lug
      dark.push(prism(E.tongue, a - sg * BURY, sg * (LINK_W0 / 2 - RIM), true));
    }
    return { brushed: merge(out.brushed), polished: out.polished.length ? merge(out.polished) : null, dark: merge([...dark, ...out.hidden]) };
  }

  const OUTER_ENDS = [{ e: [-R, 0], d: [-1, 0] }, { e: [P - R - GAP, 0], d: [1, 0] }];
  const CENTRE_ENDS = [{ e: [R + GAP, 0], d: [-1, 0] }, { e: [P + R, 0], d: [1, 0] }];

  /** The other end of the screw, a plain round flush with the side, on the plane x = 0 and facing +X. */
  function pinEnd(segs = 40) {
    const steel = [], dark = [], r = 0.8 * HEAD_R, at = (q, i, x) => [x, q * Math.cos(2 * Math.PI * i / segs), q * Math.sin(2 * Math.PI * i / segs)];
    const quad = (list, a, b, c, d) => list.push(a, b, c, a, c, d);
    for (let i = 0; i < segs; i++) {
      const j = i + 1;
      steel.push([0.035, 0, 0], at(r - 0.05, i, 0.035), at(r - 0.05, j, 0.035));
      quad(steel, at(r, i, 0.0), at(r, j, 0.0), at(r - 0.05, j, 0.035), at(r - 0.05, i, 0.035));
      quad(dark, at(r + 0.05, i, -0.02), at(r + 0.05, j, -0.02), at(r, j, 0.015), at(r, i, 0.015));
    }
    return { steel: flat(steel), dark: flat(dark, INK) };
  }

  /** Link k in its own frame. headSide: the side that shows a screw head, 0 for none; its plain end shows on the other. */
  function linkGeometry(k, q, headSide) {
    const s0 = k * P, at = (y) => rowsAt(linkWidth(s0 + y)), out = { brushed: [], polished: [], hidden: [] }, dark = [], side = {};
    const shO = shades(q.outer, OUTER_ENDS), shC = shades(q.centre, CENTRE_ENDS), uRef = [P / 2, q.top(P / 2), s0 + P / 2];
    for (const i of [0, 1, 2]) side[i - 1] = bar(i === 1 ? q.centre : q.outer, i === 1 ? shC : shO, (y) => at(y)[i].x0, (y) => at(y)[i].x1, uRef, i - 1, out, q);
    if (headSide) {
      for (const [to, end] of [[headSide, screwHead(0.5 + 1.9 * k)], [-headSide, pinEnd()]]) {
        const f = side[to], lean = Math.atan((f(-0.3, 0) - f(0.3, 0)) / 0.6);
        const seat = (g) => g.rotateZ((to < 0 ? Math.PI : 0) + lean).translate(f(0, 0), 0, 0);
        out.polished.push(seat(end.steel)); dark.push(seat(end.dark));
      }
    }
    // Fillers. Every joint gap is centred on the screw line whatever the turn, so they are fixed shapes: a disc about the
    // screw between the rows, a web along the link between them, and a tongue across each end gap into the next round.
    const h = 0.2, yo = P - R - GAP, yc = R + GAP;
    const disc = Array.from({ length: 24 }, (_, i) => { const a = 2 * Math.PI * i / 24; return [(R - 0.17) * Math.cos(a), (R - 0.17) * Math.sin(a)]; });
    const lo = [], hi = [];
    for (let i = 0; i <= 10; i++) {
      const y = yc + 0.12 + (yo - yc - 0.24) * i / 10, inb = 0.42 + 0.6 * (1 - smooth(Math.min(y - yc, yo - y) / 0.9));
      lo.push([y, q.under(y) + inb]); hi.unshift([y, q.top(y) - inb]);
    }
    const tongue = (a, b) => [[a, -h], [b, -h], [b, h], [a, h]];
    const r0 = at(0), rm = at(P / 2), re = at(yo);
    for (const sg of [-1, 1]) {
      dark.push(prism(disc, sg * (r0[1].x1 - BURY), sg * (r0[2].x0 + BURY)));
      dark.push(prism([...lo, ...hi], sg * (rm[1].x1 - BURY), sg * (rm[2].x0 + BURY)));
      dark.push(prism(tongue(yo - 0.4, yo + GAP + 0.4), sg * (re[1].x1 - BURY), sg * (re[2].x1 - RIM), true));
    }
    dark.push(prism(tongue(R - 0.4, yc + 0.4), r0[1].x0 - BURY, r0[1].x1 + BURY));
    return { brushed: merge(out.brushed), polished: out.polished.length ? merge(out.polished) : null, dark: merge([...dark, ...out.hidden]) };
  }

  function buildBracelet({ M, report }) {
    const { halves, failures, summary } = solveBand();
    if (report) {
      report.bracelet = summary;
      if (!Array.isArray(report.warnings)) report.warnings = [];
    }
    const E = endLinkProfiles(), turn0s = halves.map(L => L.heading[0] - Math.atan2(E.d0[1], E.d0[0]));
    const profsOf = (L, h) => linkBends(L, turn0s[h], { follow: FOLLOW }).map(b => knuckleLink({ pitch: P, r: R, gap: GAP, bendA: b.bendA + CROWN_TURN, bendB: b.bendB + CROWN_TURN, lipTop: LIP_TOP, lipUnder: LIP_UNDER, step: 0.5, nArc: 20, nLip: 9 }));

    const profs = halves.map(profsOf), bands = halves.map((L, h) => checkBand(L, {
      outer: [E.shoulder.poly, ...profs[h].map((q, k) => placeLink(L, k, q.outer))],
      centre: [E.tab.poly, ...profs[h].map((q, k) => placeLink(L, k, q.centre))],
      thickness: UP + DOWN, turn0: turn0s[h], from: 0, to: L.pins.length - 1.2, limits: LIMITS,
    }));
    bands.forEach((b, h) => failures.push(...b.failures.map(f => `${h ? 6 : 12} o'clock half: ${f}`)));
    const first = halves[0].pins[0];
    if (Math.hypot(E.pin[0] - first[0], E.pin[1] - first[1]) > 0.002) failures.push('the end link does not hold screw 0 where the loop starts');
    const near = Math.min(...E.shoulder.poly.map(p => Math.hypot(p[0] - E.pin[0], p[1] - E.pin[1]))) - R;
    if (near < GAP - 0.03) failures.push(`the end link's shoulder is ${near.toFixed(3)} from the first link's round`);
    const along = (poly) => poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length]; return Array.from({ length: 20 }, (_, j) => [a[0] + (b[0] - a[0]) * j / 20, a[1] + (b[1] - a[1]) * j / 20]); });
    const lowest = (poly) => Math.max(...along(poly).filter(p => p[0] < D.lugTipY).map(p => lugUnder(p[0]) - p[1]));
    const hang = { shoulder: lowest(E.shoulder.poly), tab: lowest(E.tab.poly), link: Math.min(...halves.map((L, h) => lowest(placeLink(L, 0, profs[h][0].outer)))) };
    if (hang.shoulder > 0) failures.push('the end link\'s shoulders hang below the lugs');
    if (hang.tab > hang.link + 0.05) failures.push('the end link\'s tab hangs below the link beside it');

    const group = new THREE.Group();
    group.name = 'bracelet';
    const dark = new THREE.MeshStandardMaterial({ color: 0x5a5753, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, vertexColors: true, side: THREE.DoubleSide });
    const filler = (m) => { m.castShadow = false; return m; };   // buried between the links, so its shadow is never seen
    const put = (parent, g, name) => parent.add(mesh(g.brushed, M?.brushedAO, `${name} brushed`), ...(g.polished ? [mesh(g.polished, M?.polishedAO, `${name} polished`)] : []), filler(mesh(g.dark, dark, `${name} joint shadow`)));

    const end = endLinkGeometry(E);
    halves.forEach((L, h) => {
      const half = new THREE.Group();
      half.name = h ? 'bracelet, 6 o\'clock half' : 'bracelet, 12 o\'clock half';
      half.rotation.z = h * Math.PI;
      put(half, end, 'end link');
      profs[h].forEach((q, k) => {
        const link = new THREE.Group();
        link.name = `link ${k + 1}`;
        put(link, linkGeometry(k, q, k < FIRST_SCREW[h] ? 0 : HEAD_SIDE), link.name);
        link.position.set(0, L.pins[k][0], L.pins[k][1]);
        link.rotation.x = L.heading[k];
        half.add(link);
      });
      group.add(half);
    });

    if (report) {
      let tris = 0, calls = 0;
      group.traverse((o) => { if (o.isMesh) { calls++; tris += o.geometry.index.count / 3; } });
      Object.assign(summary, { triangles: tris, drawCalls: calls, turn0Deg: turn0s.map(t => +(t * 180 / Math.PI).toFixed(1)), band: bands.map(b => ({ ripple: b.ripple, step: b.step, mismatch: b.mismatch, seam: b.seam })), belowLugs: Object.fromEntries(Object.entries(hang).map(([k, v]) => [k, +v.toFixed(2)])) });
      report.warnings.push(...failures.map(f => `bracelet: ${f}`));
    }
    return { group };
  }

  return { BRACELET, buildBracelet };
};
