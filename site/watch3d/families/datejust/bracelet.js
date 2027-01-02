// The Oyster bracelet of the Datejust 41: six links above, five below and the two end links. band.js solves the loop;
// clasp.js takes over at each half's last pin.
// A link is one rigid piece of three bars on the kit's hinge (kit/knuckle.js): every bar has one round end about a pin and
// one rolled end a gap short of the next round, so a link turns inside its neighbour and the tops run on as one smooth band.
// Outer bars: tops and undersides brushed along the band, the bracelet's two sides polished flat behind a thin bright edge.
// Centre bars: polished on top, brushed toward the wrist. Between two of them the gap is open and the pin shows in it.
// The end link fills the space between the lugs just under their top line; its centre tab holds pin 0.
// A trick: each link's top is curved for its own two joints. Real links are all alike.
// Frames: a link is built about its own pin, +Y along the band, +Z away from the wrist, then set in the watch's axes and
// merged by finish. The 6 o'clock half is the 12 o'clock half turned half round, not mirrored, so no face is flipped.
// Pictures: F the maker's front, S its side view, E and K two dealer photographs of one 126300 (three-quarter; case back).
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { BRUSH_TILE, merge, polyArea, roundPoly } from '../../kit/geo.js';
import { normals2, piece, sideBright, sideHair, smooth } from '../../kit/link.js';
import { DEG, checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import band from './band.js';
import { golden, twin } from './finish.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { BAND, rowsAt, solveBand } = size.part(band);
  const { D, lugUnder, underLugTop } = size;

  const BRACELET = BAND;

  const B = BAND, P = B.pitch, R = B.thicknessUp, UP = B.thicknessUp, DOWN = B.thicknessDown, GAP = B.endGap;

  // NOT IN DIMS: the link's side profile. The first link's flank on S, fitted with the kit's own profile (1% of its area off):
  // thickness 3.07, corners of 1.2 to 1.5 on the outer face and 1.45 on the wrist face, bent for joints of 16 to 25 degrees.
  const LIP_TOP = size.own('bracelet', 'LIP_TOP', 1.3), LIP_UNDER = size.own('bracelet', 'LIP_UNDER', 1.45);
  const FOLLOW = 0.85, DESIGN_TURN = 22 * DEG;   // 1: tops curved for their own joints alone; 0: all links alike, for this turn
  const CROWN_TURN = size.own('bracelet', 'CROWN_TURN', 4.4) * DEG;   // extra bend at each joint: the most that kit/knuckle.js's checkBand passes; S has more
  // NOT IN DIMS: the open gap between two centre bars. On F the polish stops for 2.1 to 2.65 from the pin on: the round (1.55),
  // this gap and the start of the next bar's roll. The pin shows in it 0.35 wide on F, and bright from the wrist side on K. Drawn
  // as two rods, one for each side it is seen from.
  const CENTRE_GAP = size.own('bracelet', 'CENTRE_GAP', 0.5), PIN_R = size.own('bracelet', 'PIN_R', 0.18), PINS = size.own('bracelet', 'PINS', [[1.78, 0.5], [1.87, -0.5]]);
  // NOT IN DIMS: the links' width off F, the picture's depth taken out: 20.0 at 3.4 mm along the band from pin 0, 18.4 at 13.4,
  // 16.8 at 23.4; eased into the clasp's width.
  const LINK_W0 = size.own('bracelet', 'LINK_W0', 20.55), LINK_TAPER = size.own('bracelet', 'LINK_TAPER', 0.165), TAPER_TO = size.own('bracelet', 'TAPER_TO', 27);
  const EDGE = 0.09;             // NOT IN DIMS: the thin bright edge between an outer bar's top and its polished side, F and E
  const HAIR = size.own('bracelet', 'HAIR', 0.10), HAIR_CENTRE = size.own('bracelet', 'HAIR_CENTRE', 0.12);       // edges beside the hairlines between the rows, F
  const CROWN_OUTER = 0.03, CROWN_CENTRE = 0.02;   // [E] fall of a top across its row: all but flat
  const FLANK_DOME = 0.006;      // [E] the polished sides are flat: one even tone on S
  const RIM = EDGE + 0.15, BURY = 0.3;   // dark fillers stop this far inside the bracelet's sides, and run this far into steel
  const INK = 0.06;              // grey of a filler

  // The three joints nearest the clasp come apart: a slotted head on one side, the pin's plain end on the other (E, K). The
  // third of them is the clasp's. In a half's own frame the heads face -X: 9 o'clock above and, turned with it, 3 o'clock below.
  const FIRST_SCREW = size.own('bracelet', 'FIRST_SCREW', [4, 3]), HEAD_SIDE = -1;
  // NOT IN DIMS: E, against the round end of the bar (1.55): head 0.64 to 0.72 of it, plain end 0.42 to 0.45, slot 0.4 wide.
  const HEAD_R = size.own('bracelet', 'HEAD_R', 1.02), PIN_END_R = size.own('bracelet', 'PIN_END_R', 0.68), SLOT_HALF = size.own('bracelet', 'SLOT_HALF', 0.19), HEAD_RIM = 0.05, HEAD_TOP = 0.055, HEAD_FLOOR = 0.022;

  const END_IN = D.wallY - 0.2;  // the end link runs in to here, inside the case
  const END_TOP = D.bezelZ0 - 0.1;   // and stays under the bezel's skirt
  const END_FLOOR = 0.1;         // [E] its underside lies this far above the lugs': flush to the eye on K
  const TAB_BLEND = size.own('bracelet', 'TAB_BLEND', 4.3);         // [E] the tab's underside starts to drop to a link's full depth this far before pin 0
  const SHOULDER_ROWS = R + GAP; // the shoulders stop here, a gap short of the first link's round
  // NOT IN DIMS: the two release slots of the spring bar on K: 1.25 by 2.4, open to the lug, 3.1 in from the shoulder's end.
  const SLOT = size.own('bracelet', 'SLOT', { x: 8.1, y0: 19.35, y1: 20.6, deep: 0.8, barR: 0.36, collarR: 0.52, collar: [9.0, 9.35] });

  // Where the end link's middle does not follow the lugs: its top line, z = top - drop * ((y - root) / 6) ** power, from under the
  // bezel to its round about pin 0. It then stands proud of the two shoulders, which keep to the lugs and end at |y| = SHOULDER_Y.
  const TAB = size.own('bracelet', 'TAB', null), SHOULDER_Y = size.own('bracelet', 'SHOULDER_Y', null), SHOULDER_LIP = size.own('bracelet', 'SHOULDER_LIP', LIP_TOP);
  const SOLID_ROW = size.own('bracelet', 'SOLID_ROW', false);   // on a watch in steel and gold the centre row is gold right through
  const BAND_FROM = size.own('bracelet', 'BAND_FROM', 0);   // the smoothness of the band is judged from here on, in links from pin 0

  function linkWidth(s) {
    if (s <= TAPER_TO) return LINK_W0 - LINK_TAPER * s;
    const left = LINK_W0 - LINK_TAPER * TAPER_TO - B.widthClasp, t = Math.max(0, 1 - (s - TAPER_TO) * LINK_TAPER / (2 * left));
    return B.widthClasp + left * t * t;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Small solids, with the same attributes as the kit's pieces so that everything merges

  /** Flat triangles, three [x, y, z] corners each, in one grey. */
  function flat(tris, grey = 1) {
    const n = tris.length, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
    g.computeVertexNormals();
    g.setIndex(Array.from({ length: n }, (_, i) => i));
    return g;
  }

  /** The walls of a [y, z] polygon pushed from xa to xb. Its ends are left open (buried in steel) unless asked for. */
  function prism(poly, xa, xb, ends = false) {
    const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [];
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length];
      t.push([xa, ...a], [xb, ...a], [xb, ...b], [xa, ...a], [xb, ...b], [xa, ...b]);
      if (ends && i > 0 && i < q.length - 1) t.push([xb, ...q[0]], [xb, ...a], [xb, ...b], [xa, ...q[0]], [xa, ...b], [xa, ...a]);
    });
    return flat(t, INK);
  }

  /** A round rod along X, its ends open (buried) or closed. */
  function rod(y, z, r, x0, x1, grey, { segs = 20, ends = false } = {}) {
    const [a, b] = x0 < x1 ? [x0, x1] : [x1, x0], g = new THREE.CylinderGeometry(r, r, b - a, segs, 1, !ends);
    g.rotateZ(-Math.PI / 2).translate((a + b) / 2, y, z);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3));
    const pos = g.attributes.position, uv = g.attributes.uv;   // the grain along it
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / BRUSH_TILE, (uv.getX(i) * 2 * Math.PI * r + (pos.getY(i) - y) * 0.01) / BRUSH_TILE);
    return g;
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
   * Grey along a centre bar's profile, where its polish rolls over into the open gap. A mirror's own reflections make white
   * ribs of the two rolls; on F the gap is a dark band with a few light lines in it. Each end: d, the way it faces; up, the
   * outer face's direction there; dark, the degrees of roll between which it is black. Past them it is in deep shade.
   */
  function rolls(poly, ends) {
    const nor = normals2(poly);
    return poly.map((p, i) => {
      let v = 1;
      for (const { d, up, dark: [a, b], ramp = 5, shade = 0.03 } of ends) {
        const out = nor[i][0] * d[0] + nor[i][1] * d[1], t = Math.atan2(out, nor[i][0] * up[0] + nor[i][1] * up[1]) / DEG;
        if (t < a - ramp || out < 0) continue;
        const deep = shade + 0.27 * smooth((t - b) / 6), back = smooth((t - 105) / 60);   // and out again toward the wrist side
        v = Math.min(v, 1 - (1 - deep) * smooth((t - a + ramp) / ramp) * (1 - back));
      }
      return v;
    });
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Bars

  const bin = () => ({ brushed: [], top: [], side: [], dark: [] });
  /** Marks brushed metal of the centre row: its wrist side and the pins between its bars (buildBracelet, G). */
  const inCentre = (g) => { g.userData.centre = true; return g; };
  /** Marks for the bracelet taken apart (apart.js): what only closes the joint to the next piece, and a side that is dark because the next row stands before it. */
  const joint = (g) => { g.userData.joint = true; return g; }, inner = (g) => { g.userData.inner = true; return g; };

  /**
   * One bar of row i (0, 1, 2), its geometry put in `out` by finish. down: the direction [y, z] that is toward the wrist, for
   * the centre row's brushed underside. q: the link's knuckleLink() when the bar carries a polished side of the bracelet.
   * seen: where along the bar its hidden sides show, in the V between two bars of the next row: steel in half shade there.
   * Returns that side as a function face(y, z) -> x.
   */
  function bar(i, poly, shade, x0, x1, uRef, out, { q = null, down = [0, -1], seen = null, walls = false } = {}) {
    const centre = i === 1, open = q && !centre ? i - 1 : 0;
    const bright = sideBright(EDGE, 0, { n: 5, rings: 7 }), hair = sideHair(centre ? HAIR_CENTRE : HAIR);
    const crown = open < 0 ? [CROWN_OUTER, 0.02] : open > 0 ? [0.02, CROWN_OUTER] : CROWN_CENTRE;
    const g = piece(poly, shade, x0, x1, { a: open < 0 ? bright : hair, b: open > 0 ? bright : hair, crown, nTop: 4, hairGrey: 0.42, uRef, satinUnder: centre ? down : null });
    out[centre ? 'top' : 'brushed'].push(...g.skin);
    out.brushed.push(...g.under.map(inCentre));
    // Sides inside a hairline are matt: polished steel seen edge-on mirrors the studio however dark its vertex colour.
    g.polished.forEach((side, k) => {
      if (walls) { out.top.push(side); return; }   // sides that stand in the open
      const mine = open === (k ? 1 : -1), pos = side.attributes.position, col = side.attributes.color;
      for (let v = 0; v < pos.count; v++) {
        if (mine) col.setXYZ(v, 1, 1, 1);
        else if (centre && SOLID_ROW && seen != null) { const c = 0.12 + 0.83 * (1 - smooth((Math.abs(pos.getY(v) - seen) - 1.1) / 0.8)); col.setXYZ(v, c, c, c); }
        else if (seen != null) { const c = 0.42 + 1.3 * (1 - smooth((Math.abs(pos.getY(v) - seen) - 0.7) / 0.8)); col.setXYZ(v, c, c, c); }
      }
      if (centre && SOLID_ROW && seen != null) { out.brushed.push(inner(inCentre(side))); return; }   // the row's own metal shows in the V
      (mine ? out.side : out.dark).push(mine ? side : inner(side));
    });
    if (!open) return null;
    // The kit's own dome fans out from one point and creases the reflections on a side this long: this one follows the link's
    // middle line and is nothing at the rim.
    const y1 = P - 2 * R - GAP, edge = open < 0 ? x0 : x1, e = 0.02;
    const dome = (y, z) => { const c = Math.min(y1, Math.max(0, y)), d2 = (y - c) ** 2 + (z - (q.top(c) + q.under(c)) / 2) ** 2; return FLANK_DOME * Math.max(0, 1 - d2 / (R * R)) ** 2; };
    const face = (y, z) => edge(y) + open * dome(y, z);
    const flank = g.polished[open < 0 ? 0 : 1], pos = flank.attributes.position, nor = flank.attributes.normal;
    const cols = pos.count / g.G.rows, first = open < 0 ? 0 : g.G.m - cols;
    for (let k = 0; k < pos.count; k++) {
      if (!g.G.kinds[first + k % cols].cap) continue;
      const y = pos.getY(k), z = pos.getZ(k);
      const n = new THREE.Vector3(open, -open * (face(y + e, z) - face(y - e, z)) / (2 * e), -open * (face(y, z + e) - face(y, z - e)) / (2 * e)).normalize();
      pos.setX(k, face(y, z));
      nor.setXYZ(k, n.x, n.y, n.z);
    }
    return face;
  }

  const quad = (list, a, b, c, d) => list.push(a, b, c, a, c, d);
  const spot = (r, t, x) => [x, r * Math.cos(t), r * Math.sin(t)];

  /** The hairline round a pin's end, a dark ring from r out, on the plane x = 0 and facing +X. */
  function ringLine(dark, r, w, segs) {
    for (let i = 0; i < segs; i++) {
      const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
      quad(dark, spot(r + w, a, -0.02), spot(r + w, b, -0.02), spot(r, b, 0.02), spot(r, a, 0.02));
    }
  }

  /** A slotted screw head on the plane x = 0, facing +X, its skirt sunk into the side it sits on. */
  function screwHead(turn, segs = 48) {
    const steel = [], dark = [], r1 = HEAD_R - HEAD_RIM, a0 = Math.asin(SLOT_HALF / r1), c = Math.cos(turn), s = Math.sin(turn);
    const at = (u, v, x) => [x, u * c - v * s, u * s + v * c], n = segs / 2;
    for (const sg of [1, -1]) {
      const rim = Array.from({ length: n + 1 }, (_, i) => { const a = (sg > 0 ? 0 : Math.PI) + a0 + (Math.PI - 2 * a0) * i / n; return [Math.cos(a), Math.sin(a)]; });
      for (let i = 0; i < n; i++) {
        const p = rim[i], q = rim[i + 1], on = (k, r, x) => at(r * k[0], r * k[1], x);
        steel.push(at(0, sg * SLOT_HALF, HEAD_TOP), on(p, r1, HEAD_TOP), on(q, r1, HEAD_TOP));
        quad(steel, on(p, HEAD_R, HEAD_FLOOR), on(q, HEAD_R, HEAD_FLOOR), on(q, r1, HEAD_TOP), on(p, r1, HEAD_TOP));
        quad(steel, on(p, HEAD_R, -0.1), on(q, HEAD_R, -0.1), on(q, HEAD_R, HEAD_FLOOR), on(p, HEAD_R, HEAD_FLOOR));
      }
      const u = r1 * Math.cos(a0), v = sg * SLOT_HALF;
      quad(dark, at(-u, v, HEAD_FLOOR), at(u, v, HEAD_FLOOR), at(u, v, HEAD_TOP), at(-u, v, HEAD_TOP));
    }
    const l = HEAD_R - 0.01;
    quad(dark, at(-l, -SLOT_HALF, HEAD_FLOOR), at(l, -SLOT_HALF, HEAD_FLOOR), at(l, SLOT_HALF, HEAD_FLOOR), at(-l, SLOT_HALF, HEAD_FLOOR));
    ringLine(dark, HEAD_R, 0.05, segs);
    return { steel: flat(steel), dark: flat(dark, INK) };
  }

  /** The other end of the same screw, a plain round flush with the side. */
  function pinEnd(segs = 40) {
    const steel = [], dark = [], r = PIN_END_R, top = 0.04;
    for (let i = 0; i < segs; i++) {
      const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
      steel.push([top, 0, 0], spot(r - 0.04, a, top), spot(r - 0.04, b, top));
      quad(steel, spot(r, a, 0), spot(r, b, 0), spot(r - 0.04, b, top), spot(r - 0.04, a, top));
    }
    ringLine(dark, r, 0.05, segs);
    return { steel: flat(steel), dark: flat(dark, INK) };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Links

  const OUTER_ENDS = [{ e: [-R, 0], d: [-1, 0] }, { e: [P - R - GAP, 0], d: [1, 0] }];
  // NOT IN DIMS: F, the lower half: past the pin the round is black for 0.4 before the first grey, and the next bar is black
  // just before its white body. In degrees of roll.
  const ROUND_DARK = [3, 19], LIP_DARK = [34, 50];

  /** The side profiles of a link made for the turns b: knuckleLink(), its centre bar cut back by the wider centre gap. */
  function linkProfiles(b) {
    const spec = { pitch: P, r: R, bendA: b.bendA + CROWN_TURN, bendB: b.bendB + CROWN_TURN, lipTop: LIP_TOP, lipUnder: LIP_UNDER, step: 0.4, nArc: 22, nLip: 10 };
    const c = knuckleLink({ ...spec, gap: CENTRE_GAP, nArc: 54, nLip: 22 }), y = R + CENTRE_GAP + LIP_TOP, a = Math.atan((c.top(y + 0.01) - c.top(y)) / 0.01), b2 = -spec.bendB / 2;
    const end = (turn, sign, dark) => ({ d: [sign * Math.cos(turn), sign * Math.sin(turn)], up: [-Math.sin(turn), Math.cos(turn)], dark });
    return { ...knuckleLink({ ...spec, gap: GAP }), centre: c.centre, centreEnds: [end(a, -1, LIP_DARK), end(b2, 1, ROUND_DARK)] };
  }

  /** Link k in its own frame. headSide: the side that shows a screw head, 0 for none; its plain end shows on the other. */
  function linkGeometry(k, q, headSide) {
    const s0 = k * P, at = (y) => rowsAt(linkWidth(s0 + y)), out = bin(), side = {};
    const shO = shades(q.outer, OUTER_ENDS), shC = rolls(q.centre, q.centreEnds), uRef = [P / 2, q.top(P / 2), s0 + P / 2];
    for (const i of [0, 1, 2]) side[i - 1] = bar(i, i === 1 ? q.centre : q.outer, i === 1 ? shC : shO, (y) => at(y)[i].x0, (y) => at(y)[i].x1, uRef, out, { q, seen: i === 1 ? P - R - GAP / 2 : R + CENTRE_GAP / 2 });
    if (headSide) {
      for (const [to, end] of [[headSide, screwHead(0.5 + 1.9 * k)], [-headSide, pinEnd()]]) {
        const f = side[to], lean = Math.atan((f(-0.3, 0) - f(0.3, 0)) / 0.6);
        const seat = (g) => g.rotateZ((to < 0 ? Math.PI : 0) + lean).translate(f(0, 0), 0, 0);
        out.side.push(seat(end.steel)); out.dark.push(seat(end.dark));
      }
    }
    // The pin in the open gap between the centre bars, and a dark sheet through its middle that shuts the slits beside it.
    const yo = P - R - GAP, yc = R + CENTRE_GAP, r0 = at(0), rm = at(P / 2), re = at(yo), strip = (a, b, h) => [[a, -h], [b, -h], [b, h], [a, h]];
    for (const [y, z] of PINS) out.brushed.push(joint(inCentre(rod(y, z, PIN_R, r0[1].x0 - BURY, r0[1].x1 + BURY, 0.9))));
    out.dark.push(joint(prism(strip(R - 0.4, yc + 0.4, 0.05), r0[1].x0 - BURY, r0[1].x1 + BURY)));
    // Fillers. A joint's gap is centred on its pin whatever the turn, so they are fixed shapes: a disc about the pin between
    // the rows, a web along the link between them, and a tongue across each outer gap into the next round.
    const disc = Array.from({ length: 24 }, (_, i) => { const a = 2 * Math.PI * i / 24; return [(R - 0.17) * Math.cos(a), (R - 0.17) * Math.sin(a)]; });
    const lo = [], hi = [];
    for (let i = 0; i <= 10; i++) {
      const y = yc + 0.12 + (yo - yc - 0.24) * i / 10, inb = 0.42 + 0.7 * (1 - smooth(Math.min(y - yc, yo - y) / 0.9));
      lo.push([y, q.under(y) + inb]); hi.unshift([y, q.top(y) - inb]);
    }
    for (const sg of [-1, 1]) {
      out.dark.push(joint(prism(disc, sg * (r0[1].x1 - BURY), sg * (r0[2].x0 + BURY))));
      out.dark.push(prism([...lo, ...hi], sg * (rm[1].x1 - BURY), sg * (rm[2].x0 + BURY)));
      out.dark.push(joint(prism(strip(yo - 0.4, yo + GAP + 0.4, 0.2), sg * (re[1].x1 - BURY), sg * (re[2].x1 - RIM), true)));
    }
    return out;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // End links

  /**
   * The end link's side profiles in the watch's own [y, z]. They follow the lug's top line: s runs along that line from
   * pin 0 (+ outward), v is the height over the line the pin hangs on.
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
    const topIn = (from) => { const n = Math.ceil((from - sIn) / 0.25); return Array.from({ length: n }, (_, i) => { const p = pt(from + (sIn - from) * (i + 1) / n, UP); return [p[0], Math.min(p[1], END_TOP)]; }); };
    const flatTo = (y1, more = []) => [...Array.from({ length: 12 }, (_, i) => yIn + (y1 - yIn) * i / 12).filter(y => more.every(m => Math.abs(m - y) > 0.12)), ...more].sort((a, b) => a - b).map(y => [y, floor(y)]);

    if (TAB) return raisedTab({ pt, dir, floor, topIn, flatTo, sIn, yIn });

    // The tab: flat under the case, then down to a link's full depth and round about pin 0.
    const pin = pt(0, 0), d0 = dir(0), yB = pin[0] - TAB_BLEND, sU = -0.1, tab = flatTo(yB);
    const p1 = [yB, floor(yB)], p2 = pt(sU, -DOWN), d2 = dir(sU), ch = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const t1 = [ch, (floor(yB + 0.05) - floor(yB - 0.05)) / 0.1 * ch], t2 = [d2[0] * ch, d2[1] * ch];
    for (let i = 0; i < 16; i++) {
      const t = i / 16, h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t];
      tab.push([0, 1].map(c => h[0] * p1[c] + h[1] * t1[c] + h[2] * p2[c] + h[3] * t2[c]));
    }
    tab.push(p2);
    const a0 = Math.atan2(d0[1], d0[0]);
    for (let i = 0; i <= 54; i++) { const a = a0 - Math.PI / 2 + Math.PI * i / 54; tab.push([pin[0] + R * Math.cos(a), pin[1] + R * Math.sin(a)]); }
    tab.push(...topIn(0));

    // The shoulders: a small corner below, the links' own roll above.
    const sO = -SHOULDER_ROWS;
    let vB = 0;
    while (vB > -5 && pt(sO, vB)[1] > floor(pt(sO, vB)[0])) vB -= 0.005;
    const corner = pt(sO, vB), raw = flatTo(corner[0] - 0.9, [SLOT.y0, SLOT.y1]).map(p => [...p, 0]);
    raw.push([...corner, 0.4]);
    for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 * i / 12; raw.push([...pt(sO - LIP_TOP + LIP_TOP * Math.cos(a), UP - LIP_TOP + LIP_TOP * Math.sin(a)), 0]); }
    raw.push(...topIn(sO - LIP_TOP).map(p => [...p, 0]));

    // Fillers: a band well inside the shoulder, for the two slits beside it, and a tongue across to the first link's round.
    const sE = sO - 0.35, core = [], back = [];
    for (let i = 0; i <= 16; i++) {
      const a = pt(sIn + 0.05 + (sE - sIn - 0.05) * i / 16, UP - 0.55), b = [a[0], floor(a[0]) + 0.45];
      core.push(a[1] > b[1] ? b : a); back.unshift(a);
    }
    return {
      pin, d0, floor,
      tab: { poly: tab, ends: [{ d: d0, up: [-d0[1], d0[0]], dark: ROUND_DARK }], uRef: [...pt(0, UP), 0] },
      shoulder: { poly: roundPoly(raw, 0, 8), ends: [{ e: pt(sO, 0), d: dir(sO) }], uRef: [...pt(sO - LIP_TOP, UP), sO - LIP_TOP] },
      core: [...core, ...back],
      tongue: [pt(sO - 0.4, -0.2), pt(-R + 0.4, -0.2), pt(-R + 0.4, 0.2), pt(sO - 0.4, 0.2)],
    };
  }

  /** The end link of a watch whose TAB is given: the middle on its own line, the shoulders under the lugs' line and hollowed round pin 0. */
  function raisedTab({ pt, dir, floor, topIn, flatTo, sIn, yIn }) {
    const pin = B.pinAt, zAt = (y) => TAB.top - TAB.drop * ((y - TAB.root) / 6) ** TAB.power, slope = (y) => (zAt(y + 1e-4) - zAt(y - 1e-4)) / 2e-4;
    // the point of the line that lies square over the pin
    let y0 = pin[0], y1 = pin[0] + 2 * R;
    for (let i = 0; i < 50; i++) { const y = (y0 + y1) / 2; if ((y - pin[0]) + (zAt(y) - pin[1]) * slope(y) < 0) y0 = y; else y1 = y; }
    const yEnd = y0, l = Math.hypot(1, slope(yEnd)), d0 = [1 / l, slope(yEnd) / l], a0 = Math.atan2(d0[1], d0[0]), RT = Math.hypot(yEnd - pin[0], zAt(yEnd) - pin[1]);   // its own round, a little larger than a link's
    const top = Array.from({ length: 34 }, (_, i) => { const y = yEnd + (yIn - yEnd) * i / 33, z = zAt(y); return [y, END_TOP - 0.06 * Math.log(1 + Math.exp((END_TOP - z) / 0.06))]; });   // eased under the bezel
    // [R] F: its polish goes dark already short of the round, where it is as steep as TAB.steep (degrees)
    const back = -a0 - TAB.steep * DEG, turned = ([y, z]) => [y * Math.cos(back) - z * Math.sin(back), y * Math.sin(back) + z * Math.cos(back)];
    const yB = pin[0] - TAB_BLEND, tab = flatTo(yB), p1 = [yB, floor(yB)], p2 = [pin[0] + RT * d0[1], pin[1] - RT * d0[0]], ch = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const t1 = [ch, (floor(yB + 0.05) - floor(yB - 0.05)) / 0.1 * ch], t2 = [d0[0] * ch, d0[1] * ch];
    for (let i = 0; i < 16; i++) {
      const t = i / 16, h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t];
      tab.push([0, 1].map(c => h[0] * p1[c] + h[1] * t1[c] + h[2] * p2[c] + h[3] * t2[c]));
    }
    for (let i = 0; i <= 54; i++) { const a = a0 - Math.PI / 2 + Math.PI * i / 54; tab.push([pin[0] + RT * Math.cos(a), pin[1] + RT * Math.sin(a)]); }
    tab.push(...top.slice(1));

    // A shoulder: its top rolls over to an end that drops straight to the first link's round, then keeps a gap clear of it, down to
    // its underside.
    const clear = R + GAP, along = (s) => Math.max(...Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 * i / 12; return pt(s - SHOULDER_LIP + SHOULDER_LIP * Math.cos(a), UP - SHOULDER_LIP + SHOULDER_LIP * Math.sin(a))[0]; }));
    let sO = 0;
    while (along(sO) > SHOULDER_Y) sO -= 0.005;
    const roll = Array.from({ length: 25 }, (_, i) => { const a = Math.PI / 2 * i / 24; return pt(sO - SHOULDER_LIP + SHOULDER_LIP * Math.cos(a), UP - SHOULDER_LIP + SHOULDER_LIP * Math.sin(a)); });
    const far = (p) => Math.hypot(p[0] - pin[0], p[1] - pin[1]), under = [], lip = roll.slice(roll.reduce((m, p, i) => (p[0] > roll[m][0] ? i : m), 0));
    let yF = yIn; while (yF < pin[0] - 0.2 && far([yF, floor(yF)]) > clear) yF += 0.005;
    const from = Math.atan2(floor(yF) - pin[1], yF - pin[0]), full = (a) => (a < 0 ? a + 2 * Math.PI : a);
    const face = lip[0], to = Math.acos(Math.max(-1, Math.min(1, (face[0] - pin[0]) / clear))), foot = pin[1] + clear * Math.sin(to);
    for (let i = 0; i <= 14; i++) { const a = full(from) + (full(to) - full(from)) * i / 14; under.push([pin[0] + clear * Math.cos(a), pin[1] + clear * Math.sin(a)]); }
    for (let i = 1; i <= 6; i++) under.push([face[0], foot + (face[1] - foot) * i / 6]);
    const raw = [...flatTo(yF - 0.1, [SLOT.y0, SLOT.y1]).map(p => [...p, 0]), ...under.slice(0, -1).map((p, i) => [...p, i === 14 ? 0.06 : i ? 0 : 0.2]), ...lip.map(p => [...p, 0]), ...topIn(sO - SHOULDER_LIP).map(p => [...p, 0])];
    const sE = sO - 1.0, core = [], rear = [];
    for (let i = 0; i <= 16; i++) { const a = pt(sIn + 0.05 + (sE - sIn - 0.05) * i / 16, UP - 0.55), b = [a[0], Math.max(floor(a[0]) + 0.45, pin[1] + Math.sqrt(Math.max(0, (clear + 0.2) ** 2 - (a[0] - pin[0]) ** 2)))]; core.push(a[1] > b[1] ? b : a); rear.unshift(a); }
    const am = (full(from) + full(to)) / 2, u = [Math.cos(am), Math.sin(am)], w = [-u[1] * 0.2, u[0] * 0.2], strip = (r, k) => [pin[0] + u[0] * r + k * w[0], pin[1] + u[1] * r + k * w[1]];
    return {
      pin, d0, floor,
      tab: { poly: tab, ends: [{ d: turned(d0), up: turned([-d0[1], d0[0]]), dark: TAB.dark, ramp: 2, shade: 0.1 }], uRef: [...top[0], 0] },
      shoulder: { poly: roundPoly(raw, 0, 8), ends: [{ e: [pin[0] + u[0] * clear, pin[1] + u[1] * clear], d: [-u[0], -u[1]] }], uRef: [...pt(sO - SHOULDER_LIP, UP), sO - SHOULDER_LIP] },
      core: [...core, ...rear],
      tongue: [strip(clear + 0.5, 1), strip(clear + 0.5, -1), strip(R - 0.4, -1), strip(R - 0.4, 1)],
    };
  }

  /**
   * Cuts the release slot in a shoulder's underside. g: the shoulder's skin, `cols` columns wide; sg: its side. The profile
   * has points at the slot's two ends; the column nearest its inner end is moved there and the faces outside it are dropped.
   */
  function cutSlot(g, cols, sg, floor) {
    const pos = g.attributes.position, rows = pos.count / cols, on = [];
    for (let i = 0; i < rows; i++) {
      const y = pos.getY(i * cols + (cols >> 1)), z = pos.getZ(i * cols + (cols >> 1));
      if (Math.abs(z - floor(y)) < 0.05 && y > SLOT.y0 - 0.03 && y < SLOT.y1 + 0.03) on.push(i);
    }
    let js = 0;
    for (let j = 0; j < cols; j++) if (Math.abs(sg * pos.getX(on[0] * cols + j) - SLOT.x) < Math.abs(sg * pos.getX(on[0] * cols + js) - SLOT.x)) js = j;
    for (const i of on) { pos.setX(i * cols + js, sg * SLOT.x); g.attributes.uv.setY(i * cols + js, sg * SLOT.x / BRUSH_TILE); }
    const gone = (v) => { const i = Math.floor(v / cols), j = v % cols; return i >= on[0] && i <= on[on.length - 1] && (sg > 0 ? j >= js : j <= js); };
    const idx = g.index.array, keep = [];
    for (let t = 0; t < idx.length; t += 3) if (!(gone(idx[t]) && gone(idx[t + 1]) && gone(idx[t + 2]))) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    g.setIndex(keep);
  }

  /** The slot's dark pocket and the end of the spring bar in it. */
  function slotInside(sg, floor, out) {
    const { x, y0, y1, deep } = SLOT, xo = D.lugGap / 2, z0 = floor(y0), z1 = floor(y1), zt = Math.max(z0, z1) + deep, t = [];
    const c = (u, y, z) => [sg * u, y, z];
    quad(t, c(x, y0, zt), c(xo, y0, zt), c(xo, y1, zt), c(x, y1, zt));
    quad(t, c(x, y0, z0), c(xo, y0, z0), c(xo, y0, zt), c(x, y0, zt));
    quad(t, c(x, y1, z1), c(xo, y1, z1), c(xo, y1, zt), c(x, y1, zt));
    quad(t, c(x, y0, z0), c(x, y1, z1), c(x, y1, zt), c(x, y0, zt));
    out.dark.push(flat(t, INK));
    const y = (y0 + y1) / 2, z = (z0 + z1) / 2 + 0.5;
    out.brushed.push(rod(y, z, SLOT.barR, sg * (x - 0.1), sg * xo, 0.4), rod(y, z, SLOT.collarR, sg * SLOT.collar[0], sg * SLOT.collar[1], 0.4, { ends: true }));
  }

  function endLinkGeometry(E) {
    const rows = rowsAt(B.widthLug), out = bin(), down = [-0.38, -0.925];   // between the underside's lie at the case and at pin 0
    rows.forEach((r, i) => {
      const { poly, ends, uRef } = i === 1 ? E.tab : E.shoulder, before = out.brushed.length;
      bar(i, poly, i === 1 ? rolls(poly, ends) : shades(poly, ends), () => r.x0, () => r.x1, uRef, out, { down, walls: i === 1 && !!TAB });
      if (i !== 1) {
        const skin = out.brushed[before];
        cutSlot(skin, skin.attributes.position.count / (poly.length + 1), i - 1, E.floor);
        slotInside(i - 1, E.floor, out);
      }
    });
    for (const sg of [-1, 1]) {
      const a = sg * rows[1].x1, b = sg * rows[2].x0, c = sg * rows[2].x1;
      out.dark.push(prism(E.core, a - sg * BURY, b + sg * BURY));
      out.dark.push(joint(prism(E.core, c - sg * 0.05, sg * (D.lugGap / 2 + 0.02))));   // across the slit to the lug
      out.dark.push(joint(prism(E.tongue, a - sg * BURY, sg * (LINK_W0 / 2 - RIM), true)));
    }
    return out;
  }

  // ---------------------------------------------------------------------------------------------------------------

  /** The side profiles of every link, half by half. */
  const profilesOf = (halves, turn0s) => halves.map((L, h) => linkBends(L, turn0s[h], { follow: FOLLOW, design: DESIGN_TURN }).map(linkProfiles));
  const firstTurns = (halves, E) => halves.map(L => L.heading[0] - Math.atan2(E.d0[1], E.d0[0]));
  /** The bracelet piece by piece, from the case out, 12 o'clock half first: { half: 0 | 1, k: -1 for the end link, at: its place in the watch, made(): its shapes by finish, about its own pin, loose: it can be taken out to fit a wrist }. */
  function braceletPieces({ halves } = solveBand(), E = endLinkProfiles(), profs = profilesOf(halves, firstTurns(halves, E))) {
    return halves.flatMap((L, h) => {
      const turn = new THREE.Matrix4().makeRotationZ(h * Math.PI);
      return [{ half: h, k: -1, at: turn, made: () => endLinkGeometry(E) }, ...profs[h].map((q, k) => ({
        half: h, k, loose: k >= FIRST_SCREW[h], made: () => linkGeometry(k, q, k < FIRST_SCREW[h] ? 0 : HEAD_SIDE),
        at: turn.clone().multiply(new THREE.Matrix4().makeTranslation(0, L.pins[k][0], L.pins[k][1])).multiply(new THREE.Matrix4().makeRotationX(L.heading[k])),
      }))];
    });
  }

  /** G: the metal of the centre row, on a watch that has its wrist side and pins in that metal too; left out, they are M's. */
  function buildBracelet({ M, G = M, F, report, model = null }) {
    if (SOLID_ROW && M?.brushedAO && (model?.material === 'yellow' || model?.material === 'everose')) G = { brushedAO: golden(twin(M.brushedAO), model.material, null, size.own('finish', 'GOLD', {})[model.material]) };
    const { halves, failures, summary } = solveBand();
    if (report) {
      report.bracelet = summary;
      if (!Array.isArray(report.warnings)) report.warnings = [];
    }
    const E = endLinkProfiles(), turn0s = firstTurns(halves, E), profs = profilesOf(halves, turn0s);

    const bands = halves.map((L, h) => checkBand(L, {
      outer: [E.shoulder.poly, ...profs[h].map((q, k) => placeLink(L, k, q.outer))],
      centre: [E.tab.poly, ...profs[h].map((q, k) => placeLink(L, k, q.centre))],
      thickness: UP + DOWN, turn0: turn0s[h], from: BAND_FROM, to: L.pins.length - 1.2,
    }));
    bands.forEach((b, h) => failures.push(...b.failures.map(f => `${h ? 6 : 12} o'clock half: ${f}`)));
    const first = halves[0].pins[0];
    if (Math.hypot(E.pin[0] - first[0], E.pin[1] - first[1]) > 0.002) failures.push('the end link does not hold pin 0 where the loop starts');
    const near = Math.min(...E.shoulder.poly.map(p => Math.hypot(p[0] - E.pin[0], p[1] - E.pin[1]))) - R;
    if (near < GAP - 0.03) failures.push(`the end link's shoulder is ${near.toFixed(3)} from the first link's round`);
    if (rowsAt(linkWidth(-R))[2].x1 > D.lugGap / 2 - 0.05) failures.push('the first link is too wide to turn between the lugs');
    if (Math.abs(linkWidth(P * B.segmentsLower - R) - B.widthClasp) > 0.01) failures.push('the links have not come down to the clasp\'s width at the last pin');
    const along = (poly) => poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length]; return Array.from({ length: 20 }, (_, j) => [a[0] + (b[0] - a[0]) * j / 20, a[1] + (b[1] - a[1]) * j / 20]); });
    const hang = Math.max(...along(E.shoulder.poly).filter(p => p[0] < D.lugTipY).map(p => lugUnder(p[0]) - p[1]));
    if (hang > 0) failures.push('the end link\'s shoulders hang below the lugs');

    const group = new THREE.Group();
    group.name = 'bracelet';
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x585858, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, vertexColors: true, side: THREE.DoubleSide });
    const finishes = [['brushed', M?.brushedAO, 'brushed steel'], ['top', F?.linkTop, 'polished centre row'], ['side', F?.linkSide, 'polished sides and screws'], ['dark', darkMat, 'joint shadows']];
    if (G !== M) finishes.push(['centre', G.brushedAO, 'brushed centre row']);
    let tris = 0;
    const pieces = braceletPieces({ halves }, E, profs);
    halves.forEach((_, h) => {
      const all = G !== M ? { ...bin(), centre: [] } : bin();
      for (const { half, at, made } of pieces) if (half === h) for (const [key, list] of Object.entries(made())) for (const g of list) all[all.centre && g.userData.centre ? 'centre' : key].push(g.applyMatrix4(at));
      for (const [key, mat, what] of finishes) {
        const mesh = new THREE.Mesh(merge(all[key]), mat);
        mesh.name = `bracelet, ${h ? 6 : 12} o'clock half: ${what}`;
        mesh.castShadow = key !== 'dark';   // the fillers are buried between the links: their shadow is never seen
        mesh.receiveShadow = true;
        tris += mesh.geometry.index.count / 3;
        group.add(mesh);
      }
    });

    if (report) {
      Object.assign(summary, { triangles: tris, drawCalls: group.children.length, turn0Deg: turn0s.map(t => +(t / DEG).toFixed(1)), band: bands.map(b => ({ ripple: b.ripple, step: b.step, mismatch: b.mismatch, seam: b.seam })) });
      report.warnings.push(...failures.map(f => `bracelet: ${f}`));
    }
    bothSides(group, ...[12, 6].map((h) => `bracelet, ${h} o'clock half: polished sides and screws`));
    const wears = (half, key) => group.getObjectByName(`bracelet, ${half ? 6 : 12} o'clock half: ${finishes.find((f) => f[0] === key)[2]}`).material;
    /** For the watch taken apart (apart.js): the links in pieces, made anew, each shape with the material it wears here. */
    const apart = () => braceletPieces().map(({ half, k, at, loose, made }) => ({ half, k, at, loose, shapes: Object.entries(made()).flatMap(([key, list]) => list.map((g) => [g, wears(half, G !== M && g.userData.centre ? 'centre' : key)])) }));
    return { group, apart };
  }

  return { BRACELET, buildBracelet, braceletPieces };
};
