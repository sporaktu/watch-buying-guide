// The Ranger's three-row satin bracelet from the case to screw N: two end links with their short centre pieces, the
// links, the slotted screws and the dark fillers. The loop is band.js's (solveBand); the clasp, screw N included, is
// clasp.js's.
//
// A link is hinged as in kit/knuckle.js, with the far end of every bar rounded almost as fully as the end at the screw,
// so a bar is a slim curved pill in side view. Tops are single curves tangent to the rounds, so the draped row is smooth.
// TRICK, stated: each link's top is made for its own two joints (linkBends, follow 1); real links are all alike.
// Frames: a link's own frame has its screw at the origin, +Y along the link, +Z away from the wrist. Everything is
// placed, turned for its half and merged by material, so the whole bracelet is a handful of draw calls.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea } from '../../kit/geo.js';
import { densify, insetPoly2, piece, polyGap, roundCorners, sideHair, smooth } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import band from './band.js';

export default (size) => {
  const { D, lugSlope, lugTop, lugUnder } = size;
  const { BAND, SCREWED, bandWidth, rowsAt, solveBand } = size.part(band);

  const BRACELET = BAND;

  const B = BAND, P = B.pitch, R = B.thicknessUp, GAP = B.endGap, N = B.segments;
  const DEG = Math.PI / 180;

  // NOT IN DIMS: local shape figures.
  const LIP = 1.4;            // [R] radius of a bar's far end, a little short of the full half thickness
  const EDGE = 0.09;          // [R] hairline break along the length
  const CROWN = 0.03;         // [E] fall of a top from its middle to its long edges
  const END_DIR = -26 * DEG;  // [R] the centre piece leaves the lug tip about this steeply on the side picture
  const OUT = D.lugTipY - 23.5;   // how much further out this size's lugs end than the 39's, on which the y below were read
  const FOLLOW_TO = 22.6 + OUT;     // [E] the end link follows the lug top this far out, then eases onto the round at screw 0
  const NEAR_SEAM = 22.15 + OUT;    // [R] front picture: seam between end link and centre piece, at the top
  const NEAR_GAP = 0.12;      // [R] that seam's width
  const PROUD = 0.08;         // [E] the centre piece stands this far over the end link beside it
  const SIDE_GAP = 0.05;      // the end link's sides stop this far short of the lugs
  const INTO_CASE = 0.25;     // and its inner end runs this far into the case, which is caseUnderR between the lugs
  const HOLE_R = 0.81;        // [R] screw hole, on a flank 3.1 high
  const HEAD_R = 0.76;        // [R]
  const SLOT = 0.14;          // [R] half the slot's width
  const SUNK = 0.13;          // [E] the head lies this far under the flank
  const WEB = 0.25;           // a filler between two rows reaches this far into each
  const BLACK = 0.06;

  // ---------------------------------------------------------------------------------------------------------------------
  // Small geometry helpers. All return position, normal, uv, color and an index, so anything merges with anything.
  // ---------------------------------------------------------------------------------------------------------------------

  function paint(g, fn) {
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) c[3 * k] = c[3 * k + 1] = c[3 * k + 2] = fn(k);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  }

  /** Grain along the bracelet on a face that looks sideways: U is the distance along it, V the height. */
  function sideGrain(g, u0) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, (u0 + p.getY(k)) / BRUSH_TILE, p.getZ(k) / BRUSH_TILE);
    return g;
  }

  function flat(tris, grey) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tris.length * 2), 2));
    g.computeVertexNormals();
    g.setIndex(tris.map((_, i) => i));
    return paint(g, () => grey);
  }

  /** A convex polygon of [y, z] pushed from xa to xb. */
  function prism(poly, xa, xb) {
    const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [], n = q.length;
    for (let i = 0; i < n; i++) {
      const a = q[i], b = q[(i + 1) % n];
      t.push([xa, ...a], [xb, ...a], [xb, ...b], [xa, ...a], [xb, ...b], [xa, ...b]);
      if (i > 0 && i < n - 1) t.push([xb, ...q[0]], [xb, ...a], [xb, ...b], [xa, ...q[0]], [xa, ...b], [xa, ...a]);
    }
    return flat(t, BLACK);
  }

  const disc = (c, r) => Array.from({ length: 24 }, (_, i) => [c[0] + r * Math.cos(i * Math.PI / 12), c[1] + r * Math.sin(i * Math.PI / 12)]);

  /** A small block across the slit between two bar ends: c its middle, a the direction across the slit. */
  function slit(c, a, halfLong = 0.42, halfHigh = 0.04) {
    const u = [Math.cos(a) * halfLong, Math.sin(a) * halfLong], v = [-Math.sin(a) * halfHigh, Math.cos(a) * halfHigh];
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + i * u[0] + j * v[0], c[1] + i * u[1] + j * v[1]]);
  }

  /** 1 in the open, darker where a bar's round end dives towards its neighbour. ends: [screw-line point, direction]. */
  function valley(p, ends) {
    let v = 1;
    for (const [e, a] of ends) {
      const dy = p[0] - e[0], dz = p[1] - e[1], along = dy * Math.cos(a) + dz * Math.sin(a), h = Math.abs(dz * Math.cos(a) - dy * Math.sin(a));
      if (along > -1.1 && along < 0.4) v = Math.min(v, 1 - 0.75 * smooth((along + 1.1) / 0.8) * (1 - smooth((h - 0.35) / 1.0)));
    }
    return v;
  }

  /**
   * One bar in satin: its skin and both side faces. open: the side (-1, +1 or 0) that is the bracelet's own flank; the
   * others look at a neighbouring row and lie in shade. hole: a screw hole is cut in the open flank about the origin.
   */
  function bar(poly0, ends, xa, xb, { open = 0, uRef, hole = false }) {
    // start the outline in the middle of the underside: the grain's run breaks where the outline closes
    const ym = poly0.reduce((s, q) => s + q[0], 0) / poly0.length, zm = poly0.reduce((s, q) => s + q[1], 0) / poly0.length;
    let first = 0, best = Infinity;
    poly0.forEach((q, i) => { const d = Math.abs(q[0] - ym); if (q[1] < zm && d < best) { best = d; first = i; } });
    const poly = [...poly0.slice(first), ...poly0.slice(0, first)];
    const e = sideHair(EDGE), inner = 0.5;
    const g = piece(poly, poly.map(p => valley(p, ends)), xa, xb, { a: e, b: e, crown: CROWN, nTop: 4, hairGrey: inner, uRef });
    const out = [...g.skin], u0 = uRef[2] - uRef[0];
    for (const side of [-1, 1]) {
      if (side === open && hole) { out.push(holedFlank(g.G, side, side < 0 ? xa : xb, u0)); continue; }
      out.push(sideGrain(paint(g.polished[side < 0 ? 0 : 1], () => side === open ? 0.95 : inner), u0));
    }
    if (open) for (const s of g.skin) {   // the break beside the open flank is lit like the flank
      const nor = s.attributes.normal, c = s.attributes.color;
      for (let k = 0; k < c.count; k++) if (nor.getX(k) * open > 0.25) c.setXYZ(k, 0.72, 0.72, 0.72);
    }
    return out;
  }

  /** The flank of a bar with a round hole about the screw, and the hole's wall. */
  function holedFlank(G, side, x, u0) {
    const j = side < 0 ? G.kinds.findIndex(q => q.fil) : G.m - 1 - [...G.kinds].reverse().findIndex(q => q.fil);
    const rim = Array.from({ length: G.n }, (_, i) => { const o = (i * G.m + j) * 3; return new THREE.Vector2(G.P[o + 1], G.P[o + 2]); });
    const shape = new THREE.Shape(rim), round = Array.from({ length: 40 }, (_, i) => { const a = -i * Math.PI / 20; return new THREE.Vector2(HOLE_R * Math.cos(a), HOLE_R * Math.sin(a)); });
    shape.holes.push(new THREE.Path(round));
    const f = new THREE.ShapeGeometry(shape), p = f.attributes.position, nor = f.attributes.normal;
    for (let k = 0; k < p.count; k++) { const y = p.getX(k), z = p.getY(k); p.setXYZ(k, x(y), y, z); nor.setXYZ(k, side, 0, 0); }
    // (y, z) seen from +X runs anticlockwise, so the -X flank needs its triangles turned over
    if (side < 0) { const ix = f.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } }
    const wall = [], w = (v, d) => [x(v.x) - side * d, v.x, v.y];
    round.forEach((a, i) => { const b = round[(i + 1) % 40], q = [w(a, 0), w(b, 0), w(b, 0.3), w(a, 0), w(b, 0.3), w(a, 0.3)]; wall.push(...(side > 0 ? q : q.reverse())); });
    return merge([sideGrain(paint(f, () => 0.95), u0), flat(wall, 0.45)]);
  }

  /** A single-slot screw head under the flank at x0, facing `side`: { steel, dark }. */
  function screwHead(side, x0, turn) {
    const c = Math.cos(turn), s = Math.sin(turn), steel = [], dark = [];
    const at = (u, v, d) => [x0 - side * d, u * c - v * s, u * s + v * c];
    const tri = (list, p, q, r) => list.push(...(side > 0 ? [p, q, r] : [p, r, q]));
    const r1 = HEAD_R - 0.07, a0 = Math.asin(SLOT / r1), n = 20;
    for (const sg of [1, -1]) for (let i = 0; i < n; i++) {
      const a = a0 + (Math.PI - 2 * a0) * i / n + (sg < 0 ? Math.PI : 0), b = a + (Math.PI - 2 * a0) / n;
      const p = [r1 * Math.cos(a), r1 * Math.sin(a)], q = [r1 * Math.cos(b), r1 * Math.sin(b)], k = HEAD_R / r1;
      tri(steel, at(0, sg * SLOT, SUNK), at(...p, SUNK), at(...q, SUNK));
      tri(steel, at(p[0] * k, p[1] * k, SUNK + 0.06), at(q[0] * k, q[1] * k, SUNK + 0.06), at(...q, SUNK));
      tri(steel, at(p[0] * k, p[1] * k, SUNK + 0.06), at(...q, SUNK), at(...p, SUNK));
    }
    for (let i = 0; i < 24; i++) {   // floor of the hole: seen in the slot and round the head
      const a = i * Math.PI / 12, b = a + Math.PI / 12, q = HOLE_R + 0.05;
      tri(dark, at(0, 0, SUNK + 0.12), at(q * Math.cos(a), q * Math.sin(a), SUNK + 0.12), at(q * Math.cos(b), q * Math.sin(b), SUNK + 0.12));
    }
    return { steel: sideGrain(flat(steel, 0.8), 0), dark: flat(dark, BLACK) };
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // Links
  // ---------------------------------------------------------------------------------------------------------------------

  function linkGeometry(k, prof, headSide) {
    const s0 = k * P, half = (y) => bandWidth(s0 + y) / 2, steel = [], head = [], dark = [];
    const uRef = [P / 2, prof.top(P / 2), s0 + P / 2], rows = rowsAt(B.widthLug), in0 = rows[1].x0, in1 = rows[1].x1;
    const endsO = [[[-R, 0], Math.PI], [[P - R - GAP, 0], 0]], endsC = [[[R + GAP, 0], Math.PI], [[P + R, 0], 0]];
    const inner = rows[0].x1;
    const hole = (side) => SCREWED.includes(k) && side === headSide;
    steel.push(...bar(prof.outer, endsO, (y) => -half(y) + B.rowGap / 2, () => inner, { open: -1, uRef, hole: hole(-1) }));
    steel.push(...bar(prof.outer, endsO, () => -inner, (y) => half(y) - B.rowGap / 2, { open: 1, uRef, hole: hole(1) }));
    steel.push(...bar(prof.centre, endsC, () => in0, () => in1, { uRef }));
    if (SCREWED.includes(k)) {
      const h = screwHead(headSide, headSide * (half(0) - B.rowGap / 2), (0.5 + 1.13 * k) % Math.PI);
      head.push(h.steel); dark.push(h.dark);
    }
    // Fillers: a web along both hairlines, a disc in the joint at the far screw, and a block in each slit. The far outer
    // slit turns with this link (the next link's round is concentric with the screw), the near centre one likewise.
    const web = [], a = R + GAP + 0.55, b = P - R - GAP - 0.55;
    for (let i = 0; i <= 8; i++) { const y = a + (b - a) * i / 8; web.push([y, prof.under(y) + 0.45]); }
    const webTop = web.map(([y]) => [y, prof.top(y) - 0.45]);
    for (const sg of [-1, 1]) {
      const x = sg * B.rowCentre / 2;
      for (let i = 0; i < 8; i++) dark.push(prism([web[i], web[i + 1], webTop[i + 1], webTop[i]], x - WEB, x + WEB));
      if (k < N - 1) dark.push(prism(disc([P, 0], R - 0.4), x - WEB, x + WEB));
      // the last link's far outer slit is left to the clasp, whose own round fills it
      if (k < N - 1) {
        const c = [P - R - GAP / 2, 0], lo = B.rowCentre / 2 - WEB, hi = half(P) - 0.8;
        dark.push(prism(slit(c, 0), sg < 0 ? -hi : lo, sg < 0 ? -lo : hi));
      }
    }
    dark.push(prism(slit([R + GAP / 2, 0], 0), in0 - WEB, in1 + WEB));
    return { steel: merge(steel), head: head[0] || null, dark: merge(dark) };
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // End link, in the watch's own (y, z) for the 12 o'clock half
  // ---------------------------------------------------------------------------------------------------------------------

  /** Top and underside lines of the end link, and the angle at which both meet the round about screw 0. */
  function endLines() {
    const [py, pz] = B.pin0, a = (B.heading0 + END_DIR) / 2, m = Math.tan(a);
    const cubic = (y0, z0, m0, y1, z1, m1) => (y) => {
      const h = y1 - y0, t = (y - y0) / h, u = 1 - t;
      return u * u * (1 + 2 * t) * z0 + t * u * u * h * m0 + t * t * (3 - 2 * t) * z1 - t * t * u * h * m1;
    };
    const yT = py - R * Math.sin(a), zT = pz + R * Math.cos(a), yU = py + R * Math.sin(a), zU = pz - R * Math.cos(a);
    const ease = cubic(FOLLOW_TO, lugTop(FOLLOW_TO) - B.topGap, lugSlope(FOLLOW_TO), yT, zT, m);
    const top = (y) => y < FOLLOW_TO ? lugTop(y) - B.topGap : ease(y);
    const y0 = 20.5 + OUT, u0 = lugUnder(y0) + 0.14, low = cubic(y0, u0, (lugUnder(y0 + 0.01) - lugUnder(y0 - 0.01)) / 0.02, yU, zU, m);
    const under = (y) => y < y0 ? lugUnder(y) + 0.14 : low(y);
    const proud = (y) => top(y) + PROUD * (1 - smooth((y - 23 - OUT) / (yT - 23 - OUT)));
    return { a, top, under, proud, yT, yU };
  }

  function endProfiles() {
    const E = endLines(), [py, pz] = B.pin0, yIn = D.caseUnderR - INTO_CASE;
    const run = (f, a, b) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / 0.1)); return Array.from({ length: n + 1 }, (_, i) => { const y = a + (b - a) * i / n; return [y, f(y)]; }); };
    // where a straight end face, through c and leaning by `lean` from upright, meets a line
    const hit = (f, c, lean) => { let y = c[0]; for (let i = 0; i < 30; i++) y = c[0] - (f(y) - c[1]) * Math.tan(lean); return y; };
    const section = (c, lean, rT, rU) => {   // from the case out to an end face
      const yt = hit(E.top, c, lean), yu = hit(E.under, c, lean);
      return densify(roundCorners([[yIn, E.under(yIn)], ...run(E.under, yIn + 0.25, yu - rU - 0.1), [yu, E.under(yu), rU, 8], [yt, E.top(yt), rT, 10], ...run(E.top, yt - rT * 1.4 - 0.1, yIn + 0.25), [yIn, E.top(yIn)]]), 0.5);
    };
    const face = [py - (R + GAP) * Math.cos(END_DIR), pz - (R + GAP) * Math.sin(END_DIR)];
    const outer = section(face, END_DIR, 0.9, 0.9);
    const lean = -12 * DEG, seam = [NEAR_SEAM, E.top(NEAR_SEAM)];
    const centre = section([seam[0] - NEAR_GAP / 2, seam[1]], lean, 0.55, 0.4);
    const c2 = [seam[0] + NEAR_GAP / 2, seam[1]], yt = hit(E.proud, c2, lean), yu = hit(E.under, c2, lean), arc = [];
    for (let i = 0; i <= 20; i++) { const t = E.a - Math.PI / 2 + Math.PI * i / 20; arc.push([py + R * Math.cos(t), pz + R * Math.sin(t)]); }
    const tab = densify(roundCorners([[yt, E.proud(yt), 0.6, 10], [yu, E.under(yu), 0.7, 8], ...run(E.under, yu + 0.85, E.yU).slice(0, -1), ...arc, ...run(E.proud, E.yT, yt + 0.95).slice(1)]), 0.5);
    return { ...E, outer, centre, tab, face, lean, seam };
  }

  function endLinkGeometry(E) {
    const rows = rowsAt(B.widthLug), side = D.lugGap / 2 - SIDE_GAP, steel = [], dark = [], [py, pz] = B.pin0;
    const u0 = 22 + OUT, uRef = [u0, E.top(u0), u0 - py], yIn0 = D.caseUnderR - INTO_CASE, yFix = 21 + OUT;
    // The inner end is drawn straight at yIn0, then drawn back to the round case, keeping to the same top and underside.
    const toCase = (g) => {
      const p = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
        if (y >= yFix) continue;
        const yIn = Math.sqrt(D.caseUnderR ** 2 - x * x) - INTO_CASE, y2 = yFix - (yFix - y) * (yFix - yIn) / (yFix - yIn0);
        const f = (z - E.under(y)) / (E.top(y) - E.under(y));
        p.setXYZ(k, x, y2, E.under(y2) + f * (E.top(y2) - E.under(y2)));
        if (f > 0.9 && nor.getZ(k) > 0.5) {
          const m = (E.top(y2 + 0.01) - E.top(y2 - 0.01)) / 0.02, nx = nor.getX(k), l = Math.sqrt((1 - nx * nx) / (1 + m * m));
          nor.setXYZ(k, nx, -m * l, l);
        }
        uv.setX(k, uv.getX(k) + (Math.abs(nor.getX(k)) > 0.9 || nor.getZ(k) > 0 ? 1 : -1) * (y2 - y) / BRUSH_TILE);
      }
      return g;
    };
    const endO = [[E.face, END_DIR]], endC = [[[E.seam[0] - 0.9, 0.6], 0]];
    steel.push(...bar(E.outer, endO, () => -side, () => rows[0].x1, { uRef }).map(toCase));
    steel.push(...bar(E.outer, endO, () => rows[2].x0, () => side, { uRef }).map(toCase));
    steel.push(...bar(E.centre, endC, () => rows[1].x0, () => rows[1].x1, { uRef }).map(toCase));
    steel.push(...bar(E.tab, [[[py + R * Math.cos(E.a), pz + R * Math.sin(E.a)], E.a]], () => rows[1].x0, () => rows[1].x1, { uRef }));
    const slab = (a, b, d, ya = a + OUT, yb = b + OUT) => [[ya, E.under(ya) + d], [yb, E.under(yb) + d], [yb, E.top(yb) - d], [ya, E.top(ya) - d]];
    const at = [py - (R + GAP / 2) * Math.cos(END_DIR), pz - (R + GAP / 2) * Math.sin(END_DIR)];
    for (const sg of [-1, 1]) {
      const x = sg * B.rowCentre / 2, xs = sg * D.lugGap / 2;
      // beside the lugs, between the rows, in the joint at screw 0, and across the outer slit
      dark.push(prism(slab(17, 19.6, 0.45), xs - 0.3, xs + 0.3), prism(slab(19.6, 21.2, 0.45), xs - 0.3, xs + 0.3), prism(slab(21.2, 22.3, 0.6), xs - 0.3, xs + 0.3));
      dark.push(prism(slab(18.9, 20.3, 0.45), x - WEB, x + WEB), prism(slab(20.3, 21.1, 0.45), x - WEB, x + WEB), prism(slab(21.1, 21.8, 0.7), x - WEB, x + WEB));
      dark.push(prism(disc(B.pin0, R - 0.4), x - WEB, x + WEB));
      const lo = B.rowCentre / 2 - WEB, hi = D.lugGap / 2 - 0.8;
      dark.push(prism(slit(at, END_DIR), sg < 0 ? -hi : lo, sg < 0 ? -lo : hi));
    }
    const mid = (z) => E.seam[0] - (E.seam[1] - z) * Math.tan(-E.lean);
    dark.push(prism([[mid(-0.4) - 0.3, -0.4], [mid(-0.4) + 0.3, -0.4], [mid(1.7) + 0.3, 1.7], [mid(1.7) - 0.3, 1.7]], rows[1].x0 - WEB, rows[1].x1 + WEB));
    return { steel: merge(steel), dark: merge(dark) };
  }

  // ---------------------------------------------------------------------------------------------------------------------

  function buildBracelet({ M, report }) {
    const { L, failures, summary } = solveBand(), warn = [...failures];
    const turn0 = B.heading0 - END_DIR;
    const profs = linkBends(L, turn0).map(b => knuckleLink({ pitch: P, r: R, gap: GAP, ...b, lipTop: LIP, lipUnder: LIP, step: 0.3, nArc: 24, nLip: 12 }));
    const end = endProfiles();

    // the drawn side profiles, placed: do they read as one smooth band, and do neighbours clear each other?
    const outer = profs.map((q, k) => placeLink(L, k, q.outer)), centre = profs.map((q, k) => placeLink(L, k, q.centre));
    const band = checkBand(L, { outer, centre, thickness: 2 * R, turn0, from: 0, to: N - 0.45 });
    warn.push(...band.failures);
    let clear = Math.min(polyGap(end.outer, outer[0]), polyGap(end.tab, centre[0]));
    for (let k = 1; k < N; k++) clear = Math.min(clear, polyGap(outer[k - 1], outer[k]), polyGap(centre[k - 1], centre[k]));
    if (clear < 0.1) warn.push(`two bars come within ${clear.toFixed(3)} of each other`);
    let overLug = -Infinity;
    for (let y = 17 + OUT; y <= 23 + OUT; y += 0.05) overLug = Math.max(overLug, end.proud(y) - lugTop(y));
    if (overLug > 0.1) warn.push(`the end link stands ${overLug.toFixed(2)} over the lug tops`);

    const steel = [], heads = [], dark = [];
    for (let h = 0; h < 2; h++) {
      const put = (g, list, k) => {
        if (!g) return;
        if (k >= 0) { g.rotateX(L.heading[k]); g.translate(0, L.pins[k][0], L.pins[k][1]); }
        if (h) g.rotateZ(Math.PI);
        list.push(g);
      };
      const e = endLinkGeometry(end);
      put(e.steel, steel, -1); put(e.dark, dark, -1);
      for (let k = 0; k < N; k++) {
        const g = linkGeometry(k, profs[k], h ? 1 : -1);   // the 6 o'clock half is turned half a turn: its heads stay at 9 o'clock
        put(g.steel, steel, k); put(g.head, heads, k); put(g.dark, dark, k);
      }
    }
    const shadow = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide });

    const group = new THREE.Group();
    group.name = 'bracelet';
    for (const [list, mat, name] of [[steel, M.brushedAO, 'links and end links'], [heads, M.brushedAO, 'screw heads'], [dark, shadow, 'joint shadow']]) {
      if (!list.length) continue;
      const m = new THREE.Mesh(merge(list), mat);
      m.name = name; m.castShadow = m.receiveShadow = true;
      group.add(m);
    }

    if (report) {
      report.bracelet = {
        ...summary,
        band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch, seam: band.seam },
        clearanceMin: +clear.toFixed(3),
        endLinkOverLugTop: +overLug.toFixed(3),
        triangles: group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0),
      };
      if (!Array.isArray(report.warnings)) report.warnings = [];
      report.warnings.push(...warn.map(f => `bracelet: ${f}`));
    }
    return { group };
  }

  return { BRACELET, buildBracelet };
};
