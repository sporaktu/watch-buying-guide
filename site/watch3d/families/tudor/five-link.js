// Tudor's five-link bracelet: the links and the two end links, as a function of a watch's figures. The Black Bay Chrono (41 mm,
// 22 mm between the lugs, links 5.6 long) and the Black Bay 58 GMT (39 mm, 20 mm, links 8 long) both wear it. The rows' shares of
// the width, the order of the bricks and the polish are the same on both; the length of a link is not, so it is a figure of its own.
// The loop itself is the watch's own band file (solveBand); the clasp, between the last pins of the two halves, is its clasp file's.
//
//   fiveLink({ band, rows, bandWidth, solveBand, lugs, end, screws }) -> buildBracelet({ M, F, report })
//     band       pitch, widthLug, widthEnd (the end link's, widthLug if left out), thicknessUp, thicknessDown, endGap, topGap, pinBaseY
//     rows       { rowsAt(width), rowsOf(segment), finish: five of 'brushed' | 'polished' }
//     solveBand  () -> { L, failures, summary }, or { halves: [L of the 12 o'clock half, L of the 6], ... } where they differ
//     lugs       { lugSlope, lugUnder, underLugTop }, the line of the lugs' tops and undersides
//     end        END below, for a case of another shape; ring: the outer rows keep outside this radius (the case back's edge)
//     screws     [links of the 12 o'clock half, links of the 6] that come out, counted from the clasp: they show a screw's head
//                on one side and the pin's end on the other. None if left out: then no pin shows on the side faces.
//
// A "segment" is the rigid body between two neighbouring pins. Even segments carry rows 2 and 4, odd segments rows 1, 3
// and 5, so the rows are laid like bricks and every pin ties all five. Each piece is one pitch between its pin holes
// with a rounded end beyond each, so a visible link is two pitches long. Seen from the side a piece is a chunky oval
// slab: round about each pin on the wrist side (so two neighbours clear each other at any bend) and flat between, and
// one even dome from end to end on the outside. Tops take their row's finish (rows 1 and 5 brushed along the bracelet,
// rows 2 to 4 polished); every underside is satin; the bracelet's two edges are flat and polished. Each segment is its
// own object placed at its pin and turned to its heading.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, merge, polyArea, polyNormals } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { pinHead } from './heads.js';

const END = {
  in: 17.0,         // the end link runs in to this y: just behind the case's round wall at the lugs' inner faces
  inOuter: 0,       // the outer rows' own, where the wall is so round that they need to come in further; 0: the same
  floor: 0.14,      // its underside sits this far above the lugs' undersides
  hold: 0.06, holdY: 20.4,   // ...and no lower than this out to this y, where the case's floor ends
  knuckle: 1.0,     // steel under the first pin (a link has RHO there): keeps the end link's hang small
  from: 13.5, to: 26.6,      // the stretch of the lugs' line it is laid out along
  ring: 0,
};

export function fiveLink({ band: B, rows: { rowsAt, rowsOf, finish: ROW_FINISH }, bandWidth, solveBand, lugs: { lugSlope, lugUnder, underLugTop }, end: given = {}, screws = null }) {
  const E = { ...END, ...given }, RHO = B.pitch / 2 - B.endGap / 2;   // RHO: radius of a link's rounded end about its pin
  const UP = B.thicknessUp, DOWN = B.thicknessDown, P = B.pitch, GAP = B.endGap;
  const HALF = P / 2 + RHO;   // half the length of a visible link, crown to end
  // Estimates, from the Chrono's pictures:
  const SQ = 2.15;            // the dome is a superellipse of this power: all but an ellipse, as the links' oval end faces are
  const PIN_R = 0.4, WASHER_R = 1.15;
  const BAR_Z0 = -(DOWN - 0.07), BAR_Z1 = -0.52;   // the bar under each valley, wrist side to its top edge
  const PIN_SHY = 0.18;       // a pin stops this far inside the bracelet's edge: no pin heads show on the flat side faces
  const EDGE_OUTER = 0.17, CROWN_OUTER = 0.03;    // eased long edges and pillow of the brushed outer links
  const EDGE_CENTRE = 0.17, CROWN_CENTRE = 0.03;  // and of the polished centre links: nearly flat across, soft at the sides
  const SIDE_BULGE = 0.025;   // the polished side faces are flat; this hair of dome keeps them from mirroring one patch of the room
  const TOE_R = Math.max(DOWN, RHO) + 0.1;   // the end link's toe keeps this far from the first pin, clear of segment 0's swing
  const CORE_IN = 0.3;        // the end link's core is this far inside the rows' top and underside
  const N_TOP = 64, N_END = 9;   // points along a link's dome, and round each of its wrist-side ends

  function mesh(geo, mat, name) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

  /** Grey for a point in a valley `w` mm wide: how much of the room it still sees. For the AO materials. */
  const occl = (w) => 0.1 + 0.9 * smooth((w - 0.1) / 1.5);

  /** Point of the dome at parameter t (0 at the far end, PI at the near end): [along, up], each -1..1 and 0..1. */
  function barrel(t) {
    const c = Math.cos(t), s = Math.sin(t), e = 2 / SQ;
    return [Math.sign(c) * Math.pow(Math.abs(c), e), Math.pow(Math.abs(s), e)];
  }

  /** Height of a dome centred on yc above the pin line at y. */
  function barrelZ(y, yc) {
    const u = Math.abs(y - yc) / HALF;
    return u >= 1 ? 0 : UP * Math.pow(1 - Math.pow(u, SQ), 1 / SQ);
  }

  /** Give a geometry a grey vertex colour from fn(vertex index). */
  function paint(g, fn) {
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const v = fn(k); c[3 * k] = c[3 * k + 1] = c[3 * k + 2] = v; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  }

  /**
   * A side face for the bracelet's two edges, which are flat and polished: it rises only `bulge` in the middle, enough
   * that it does not mirror one patch of the room. `poly` is the profile (anticlockwise), inset as extrude insets its
   * side faces; xOf(y) is the edge's x at y; side is -1 or +1.
   */
  function sideFace(poly, inset, xOf, side, bulge = SIDE_BULGE, rings = 3) {
    const n = poly.length, nor = polyNormals(poly);
    const ring = poly.map((p, i) => [p[0] - nor[i][0] * inset, p[1] - nor[i][1] * inset]);
    let cy = 0, cz = 0;
    for (const p of ring) { cy += p[0] / n; cz += p[1] / n; }
    const pos = (i, j, out) => {
      const f = 1 - j / rings;
      out[0] = xOf(cy + (poly[i][0] - cy) * f) + side * bulge * (1 - f * f);
      out[1] = cy + (ring[i][0] - cy) * f; out[2] = cz + (ring[i][1] - cz) * f;
    };
    const t3 = [0, 0, 0];
    const uv = (i, j, out) => { pos(i % n, j, t3); out[0] = t3[1] / BRUSH_TILE; out[1] = t3[2] / BRUSH_TILE; };
    const g = gridGeo(n, rings + 1, pos, uv, { closedI: true, flip: side < 0 });
    const nrm = g.attributes.normal;   // the last ring is one point, where the grid has no normal of its own
    for (let i = 0; i <= n; i++) nrm.setXYZ(i * (rings + 1) + rings, side, 0, 0);
    return paint(g, (k) => 0.8 + 0.1 * (k % (rings + 1)) / rings);   // a touch of shade, most at the rim: it mirrors the page
  }

  /**
   * One extruded piece with vertex colours. `shade[i]` is the grey of profile point i on the skin; `under[i]` says the
   * point is on the wrist side; `flank(i, side)` is the grey of the same point on a side face (side -1 or +1). `edge`
   * (-1 or +1) names a side that is the bracelet's own edge and gets the polished side face in place of the flat cap.
   * Returns { main: the outside skin and flat side faces, under: the wrist-side skin, side: the edge's face or null }.
   */
  function piece(prof, shade, under, width, opts, flank, edge = 0) {
    let poly = prof, sh = shade, idx = prof.map((_, i) => i);
    if (polyArea(poly) < 0) { poly = poly.slice().reverse(); sh = sh.slice().reverse(); idx.reverse(); } // extrude would reverse it
    const n = poly.length;
    const e = extrude(poly, width, opts);
    const cols = e.skin.attributes.position.count / (n + 1);
    // the eased edge runs down into the hairline beside it: it takes the side face's shade, half of it at its upper edge
    paint(e.skin, (k) => {
      const i = Math.floor(k / cols) % n, j = k % cols;
      if (j > 1 && j < cols - 2) return sh[i];
      const f = flank(idx[i], j < 2 ? -1 : 1);
      return Math.min(sh[i], j === 0 || j === cols - 1 ? f : (1 + f) / 2);
    });
    // split the skin where the wrist side starts: that part is satin whatever the row's finish
    const src = e.skin.index.array, top = [], bot = [], per = (cols - 1) * 6;
    for (let i = 0; i < n; i++) {
      const to = under[idx[i]] && under[idx[(i + 1) % n]] ? bot : top;
      for (let q = i * per; q < (i + 1) * per; q++) to.push(src[q]);
    }
    const low = e.skin.clone();
    e.skin.setIndex(top); low.setIndex(bot);
    const main = [e.skin];
    if (edge >= 0) main.push(paint(e.capA, (k) => flank(idx[k], -1)));
    if (edge <= 0) main.push(paint(e.capB, (k) => flank(idx[k], 1)));
    const inset = Math.min(opts.edge, width / 2 * 0.45) + (opts.crown || 0);
    return { main, under: low, side: edge ? sideFace(poly, inset, edge < 0 ? opts.x0 : opts.x1, edge) : null };
  }

  /** Side profile of one link piece, pins at (0, 0) and (P, 0), outside face up, anticlockwise. */
  function linkProfile(nTop = N_TOP, nEnd = N_END) {
    const q = Math.PI / 2, pts = [];
    // wrist side: round about each pin, a touch deeper and flat between them
    for (let i = 0; i <= nEnd; i++) {
      const f = i / nEnd, r = RHO + (DOWN - RHO) * smooth(f), a = 2 * q + q * f;
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    for (const f of [0.05, 0.27, 0.5, 0.73, 0.95]) pts.push([P * f, -DOWN]);
    for (let i = 0; i <= nEnd; i++) {
      const f = i / nEnd, r = RHO + (DOWN - RHO) * smooth(1 - f), a = 3 * q + q * f;
      pts.push([P + r * Math.cos(a), r * Math.sin(a)]);
    }
    // outside: the dome
    for (let i = 1; i < nTop; i++) { const [c, s] = barrel(Math.PI * i / nTop); pts.push([P / 2 + HALF * c, UP * s]); }
    return pts;
  }

  /**
   * A bar under each valley, rigid with the segment in between: the gap between two round link ends would otherwise be a
   * slit one can see through. It stays outside a circle about each pin that no link's underside leaves at any bend.
   */
  function barProfile(n = 5) {
    const R = Math.max(DOWN, RHO) + 0.07, zb = BAR_Z0, zt = BAR_Z1, pts = [];
    const f0 = Math.asin(-zb / R), f1 = Math.asin(-zt / R);
    for (let i = 0; i <= n; i++) { const f = f0 + (f1 - f0) * i / n; pts.push([P - R * Math.cos(f), -R * Math.sin(f)]); }
    for (let i = n; i >= 0; i--) { const f = f0 + (f1 - f0) * i / n; pts.push([R * Math.cos(f), -R * Math.sin(f)]); }
    return pts;
  }

  /**
   * A pin, with a thin dark washer in each hairline between two rows. A hairline is a slot right through the bracelet;
   * the washers and the bars shut it, and both are hidden between the rows' side faces.
   */
  function rod(width, gaps) {
    const cyl = (r, w) => new THREE.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2);
    return [paint(cyl(PIN_R, width), () => 1), ...gaps.map(x => paint(cyl(WASHER_R, 0.03).translate(x, 0, 0), () => 0.07))];
  }

  /** Geometry of segment k (pin k to pin k + 1) in its own frame: +Y along the link, +Z outward. */
  function segmentGeometry(k, s0, prof, shade, under, bar, apart) {
    const at = (y) => rowsAt(bandWidth(s0 + y));
    const mid = at(P / 2);
    const out = { brushed: [], polished: [], satin: [], edge: [] };
    for (const i of rowsOf(k)) {
      const outer = mid[i].outer;
      // A side face shows only where it stands above the neighbouring row, whose valley is over the middle of this piece.
      const flank = (j, side) => {
        if ((i === 0 && side < 0) || (i === 4 && side > 0)) return 1;   // the bracelet's own edge
        const [y, z] = prof[j];
        return 0.2 + 0.8 * smooth((z - Math.max(barrelZ(y, -P / 2), barrelZ(y, 1.5 * P))) / 1.0);
      };
      const g = piece(prof, shade, under, mid[i].x1 - mid[i].x0, {
        edge: outer ? EDGE_OUTER : EDGE_CENTRE, crown: outer ? CROWN_OUTER : CROWN_CENTRE, nx: outer ? 4 : 6,
        x0: (y) => at(y)[i].x0, x1: (y) => at(y)[i].x1,
      }, flank, i === 0 ? -1 : i === 4 ? 1 : 0);
      out[ROW_FINISH[i]].push(...g.main);
      out.satin.push(g.under);
      if (g.side) out[apart ? 'edge' : 'polished'].push(g.side);   // the bracelet's edges are polished
    }
    // the bar: right across, so it also closes the hairline between two rows; inside this segment's own pieces it is hidden
    const half = bandWidth(s0 + P) / 2 - 0.45;
    const e = extrude(bar, 2 * half, { edge: 0 });
    // steel on its wrist side only: its other faces and its ends are down in a valley, seen between two links, in shade
    const p = e.skin.attributes.position;
    const bars = [
      paint(e.skin, (j) => (p.getZ(j) < BAR_Z0 + 0.02 ? 0.9 : 0.08)),
      paint(e.capA, () => 0.08), paint(e.capB, () => 0.08),
    ];
    const rows0 = rowsAt(bandWidth(s0));
    return {
      brushed: out.brushed.length ? merge(out.brushed) : null,
      polished: out.polished.length ? merge(out.polished) : null,
      edge: out.edge.length ? merge(out.edge) : null,
      // undersides, pin and bar. Every pin stops inside the edge (and the first inside the end link, clear of the lugs)
      satin: merge([...out.satin, ...rod(rows0[4].x1 - rows0[0].x0 - 2 * PIN_SHY, [0, 1, 2, 3].map(i => (rows0[i].x1 + rows0[i + 1].x0) / 2)), ...bars]),
    };
  }

  function interp(xs, ys, x) {
    let lo = 0, hi = xs.length - 1;
    if (x <= xs[0]) return ys[0];
    if (x >= xs[hi]) return ys[hi];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
    return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
  }

  /**
   * Profiles of the end link in the watch's own (y, z). Its top is laid out along the "pin line", the line under the lug
   * tops on which pin 0 sits: s is the distance along it from pin 0 (+ outward), v the height above it. So the top is
   * UP above that line, topGap under the lug tops, and it rolls down to the line at its outer end exactly as a link does.
   * From there it runs unbroken into the case, as ref-06 shows: the end link is solid, with no valley of its own.
   *   knuckle - rows 1, 3, 5: wraps pin 0 with the far half of a link, then on into the case
   *   short   - rows 2, 4: cut one link end short of pin 0 to leave room for segment 0, rolled over like a link's end
   * Each is { pts, sh, v }: the points, the grey of each, and its height above the pin line (-1 on the underside).
   */
  function endLinkProfiles(P0, inn) {
    const depth = B.topGap + UP;
    const ys = [], ss = [];
    let prev = null, acc = 0;
    for (let y = E.from; y <= E.to; y += 0.02) {
      const q = underLugTop(y, depth);
      if (prev) acc += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
      ys.push(y); ss.push(acc); prev = q;
    }
    const sPin = interp(ys, ss, B.pinBaseY);
    const baseY = (s) => interp(ss, ys, s + sPin);
    const pt = (s, v) => underLugTop(baseY(s), depth - v);
    // The underside keeps E.floor above the lugs' own, but not below the case's floor (z 0.02 out to its round wall,
    // radius 20.3 on the Chrono) until it is clear of that wall on the centre line; then it eases down to the lugs' line.
    const floor = (y) => {
      const f = lugUnder(y) + E.floor, w = smooth((y - E.holdY) / 1.6);
      return (1 - w) * Math.max(f, E.hold) + w * f;
    };
    const sIn = interp(ys, ss, inn) - sPin;
    const th = Math.atan(lugSlope(B.pinBaseY));
    const make = () => ({ pts: [], sh: [], v: [] });
    const push = (o, p, shade, v) => { o.pts.push(p); o.sh.push(shade); o.v.push(v); };
    // The top from its outer tip at s inward: rolled over like a link's end, then level under the lug tops into the case.
    const rollIn = (o, sStart, n = 44) => {
      for (let i = 0; i <= n; i++) {
        const [c, sn] = barrel(Math.PI / 2 * i / n), s = sStart - HALF + HALF * c;
        push(o, pt(s, UP * sn), occl(2 * (sStart - s) + GAP), UP * sn);
      }
      const s1 = sStart - HALF, m = Math.ceil((s1 - sIn) / 0.2);
      for (let i = 1; i <= m; i++) push(o, pt(s1 + (sIn - s1) * i / m, UP), 1, UP);
    };

    // --- rows 1, 3, 5 ---
    const K = make();
    const B0 = [P0[0] + E.knuckle * Math.sin(th), P0[1] - E.knuckle * Math.cos(th)]; // under the pin, square to the lug top
    const under = (y) => {
      const f = floor(y), l = B0[1] + (y - B0[0]) * Math.tan(th);
      return 0.5 * (f + l - Math.sqrt((f - l) * (f - l) + 0.02));
    };
    const nU = 24;
    for (let i = 0; i < nU; i++) { const y = inn + (B0[0] - inn) * i / nU; push(K, [y, under(y)], 1, -1); }
    const Q = pt(RHO, 0);
    const rQ = Math.hypot(Q[0] - P0[0], Q[1] - P0[1]), aQ = Math.atan2(Q[1] - P0[1], Q[0] - P0[0]), aB = th - Math.PI / 2;
    const nK = 14;
    for (let i = 0; i < nK; i++) {
      const f = i / nK, r = E.knuckle + (rQ - E.knuckle) * f * f, a = aB + (aQ - aB) * f;
      const u = r * Math.cos(a - th);
      push(K, [P0[0] + r * Math.cos(a), P0[1] + r * Math.sin(a)], occl(2 * (RHO - u) + GAP), -1);
    }
    rollIn(K, RHO);

    // --- rows 2, 4 ---
    const S = make();
    const sE = -(RHO + GAP);
    let wF = 0;
    while (wF < 4) { const q = pt(sE, -wF); if (q[1] <= floor(q[0])) break; wF += 0.01; }
    // The face stops at a toe that runs on under segment 0's round end, outside the circle that end sweeps about pin 0:
    // it shuts the slit between the two, which would otherwise show the page from straight above.
    const far = (d) => { const q = pt(sE, -d); return Math.hypot(q[0] - P0[0], q[1] - P0[1]); };
    let d0 = 0;
    while (d0 < wF && far(d0) < TOE_R) d0 += 0.01;
    const Q0 = pt(sE, -d0), a0 = Math.atan2(Q0[1] - P0[1], Q0[0] - P0[0]);
    const toe = (a) => [P0[0] + TOE_R * Math.cos(a), P0[1] + TOE_R * Math.sin(a)];
    let a1 = a0;
    while (a1 < a0 + 1.4 && toe(a1)[1] > floor(toe(a1)[0]) + 0.02) a1 += 0.01;
    const nF = 16, nT = 6;
    for (let i = 0; i <= nF; i++) { const y = inn + (toe(a1)[0] - 0.12 - inn) * i / nF; push(S, [y, floor(y)], 1, -1); }
    for (let i = 0; i <= nT; i++) push(S, toe(a1 + (a0 - a1) * i / nT), 0.35 - 0.25 * i / nT, -1);
    push(S, pt(sE, -d0 * 0.5), occl(GAP), -1);
    rollIn(S, sE);

    // --- the core: one body right across inside all five rows, so the hairlines between them are not slots ---
    const C = [], sC = sE - 0.06, yC = pt(sC, -CORE_IN)[0], nC = 12, yIn = inn + CORE_IN;
    let sC0 = sIn;   // its inner end stops short of the rows' own, top and underside
    while (pt(sC0, -CORE_IN)[0] < yIn) sC0 += 0.02;
    for (let i = 0; i <= nC; i++) { const y = yIn + (yC - yIn) * i / nC; C.push([y, floor(y) + CORE_IN]); }
    for (let i = 0; i <= nC; i++) C.push(pt(sC + (sC0 - sC) * i / nC, -CORE_IN));
    return { knuckle: K, short: S, core: C };
  }

  // Where a row is cut to a circle its grid runs askew, and with it the brushing and the shading (they showed as rows of small
  // triangles): the brushing is laid by the true x, and the faces lose the lean the slanting columns gave them. Both skins share their corners.
  function level(top, low) {
    const p = top.attributes.position, uv = top.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setY(i, p.getX(i) / BRUSH_TILE);
    low.setAttribute('uv', uv.clone());
    for (const g of [top, low]) {
      const n = g.attributes.normal;
      for (let i = 0; i < n.count; i++) { const y = n.getY(i), z = n.getZ(i), l = Math.hypot(y, z); if (p.getY(i) < E.ring + 0.1 && l > 0.6) n.setXYZ(i, 0, y / l, z / l); }
    }
  }

  function endLink(prof) {
    const rows = rowsAt(B.widthEnd ?? B.widthLug);
    const out = { brushed: [], polished: [], satin: [] };
    // inside the case back's edge an outer row starts further out, on that circle; the rows between keep their own inner end
    const ring = (y) => Math.sqrt(Math.max(0, E.ring * E.ring - y * y));
    const clear = (r, i) => (!E.ring || !r.outer ? {} : i === 0 ? { x0: () => r.x0, x1: (y) => Math.max(r.x0 + 0.4, Math.min(r.x1, -ring(y))) } : { x0: (y) => Math.min(r.x1 - 0.4, Math.max(r.x0, ring(y))), x1: () => r.x1 });
    rows.forEach((r, i) => {
      const pr = prof[r.outer ? 'outer' : 'inner'][i % 2 === 0 ? 'knuckle' : 'short'];
      // a side face shows only beside a neighbouring row's rolled end, so it is in shade by how far it is below the crown
      const flank = (j) => 0.22 + 0.78 * smooth((pr.v[j] - 0.2) / 1.1);
      const g = piece(pr.pts, pr.sh, pr.v.map(v => v < 0), r.x1 - r.x0, {
        edge: r.outer ? EDGE_OUTER : EDGE_CENTRE, crown: r.outer ? CROWN_OUTER : CROWN_CENTRE, nx: r.outer ? 4 : 6, center: (r.x0 + r.x1) / 2, ...clear(r, i),
      }, flank);
      if (E.ring && r.outer) level(g.main[0], g.under);
      out[ROW_FINISH[i]].push(...g.main);
      out.satin.push(g.under);
    });
    const core = extrude(prof.inner.core, rows[4].x1 - rows[0].x0 - 0.6, { edge: 0 });
    out.satin.push(...[core.skin, core.capA, core.capB].map(g => paint(g, () => 0.08)));
    return { brushed: merge(out.brushed), polished: merge(out.polished), satin: merge(out.satin) };
  }

  return async function buildBracelet({ M, F = null, report }) {
    const { L, halves: two, failures, summary } = solveBand(), loops = two || [L, L];
    if (report) report.bracelet = summary;
    reportLoop(report, 'bracelet', failures);
    const group = new THREE.Group();
    group.name = 'bracelet';

    // segments per half, pin 0 to pin N; pin N itself is the clasp's. A segment's shape is the same on both halves.
    const count = loops.map((l) => l.pins.length - 1), most = loops[count[0] >= count[1] ? 0 : 1];
    const prof = linkProfile(), edges = F ? F.flank : null;       // a watch with a mirror of its own for its sides wears it here too
    const shade = prof.map(([y]) => occl(2 * Math.min(y + RHO, P + RHO - y) + GAP));
    const under = prof.map(([, z]) => z <= 1e-9);
    const bar = barProfile();
    const geos = [];
    for (let k = 0; k < Math.max(...count); k++) geos.push(segmentGeometry(k, most.s[k], prof, shade, under, bar, !!edges));
    const P0 = most.pins[0], inner = endLinkProfiles(P0, E.in), end = endLink({ inner, outer: E.inOuter ? endLinkProfiles(P0, E.inOuter) : inner });

    // the kit's satin, taking its shade from vertex colours as brushedAO does for brushed
    const satin = Object.assign(M.satin.clone(), { vertexColors: true });
    const halves = [];
    for (let h = 0; h < 2; h++) {
      const half = new THREE.Group();
      half.name = h === 0 ? 'bracelet, 12 o\'clock half' : 'bracelet, 6 o\'clock half';
      half.rotation.z = h * Math.PI;
      const el = new THREE.Group();
      el.name = 'end link';
      el.add(mesh(end.brushed, M.brushedAO, 'end link brushed rows'), mesh(end.polished, M.polishedAO, 'end link polished rows'),
        mesh(end.satin, satin, 'end link underside'));
      half.add(el);
      const links = [];
      for (let k = 0; k < count[h]; k++) {
        const s = new THREE.Group();
        s.name = `link ${k + 1}`;
        if (geos[k].brushed) s.add(mesh(geos[k].brushed, M.brushedAO, 'outer rows'));
        if (geos[k].polished) s.add(mesh(geos[k].polished, M.polishedAO, 'centre rows and edges'));
        if (geos[k].edge) s.add(mesh(geos[k].edge, edges, 'edges'));
        s.add(mesh(geos[k].satin, satin, 'undersides, pin and bar'));
        half.add(s);
        links.push(s);
      }
      halves.push({ half, links });
      group.add(half);
    }

    /** Place every link on a solved loop, one for each half. */
    function pose(both) {
      halves.forEach(({ links }, h) => links.forEach((s, k) => {
        s.position.set(0, both[h].pins[k][0], both[h].pins[k][1]);
        s.rotation.x = both[h].heading[k];
      }));
    }
    pose(loops);

    // The pins that come out show in the side faces of their links, at the end nearer the head: a screw's slotted head on one side
    // and the pin's flat end on the other. All those of a half are one mesh of steel and one of the dark in the slots.
    if (screws) halves.forEach(({ half, links }, h) => {
      const steel = [], dark = [];
      for (let k = count[h] - 2, n = 0; n < screws[h] && k > 0; k -= 2, n++) {   // odd segments carry the outer links
        links[k].updateMatrix();
        const w = bandWidth(most.s[k]) / 2 - B.rowGap / 2 + SIDE_BULGE * 0.6;
        for (const side of [-1, 1]) {
          const e = pinHead((h === 1) === (side > 0) ? 'screw' : 'pin', 0.5 + 1.7 * k);
          for (const [list, from] of [[steel, e.steel], [dark, e.dark]]) for (const g of from) { if (side < 0) g.rotateZ(Math.PI); list.push(g.translate(side * w, 0, 0).applyMatrix4(links[k].matrix)); }
        }
      }
      for (const [list, mat, name] of [[steel, M.polishedAO, 'pin ends'], [dark, M.dark, 'pin slots']]) if (list.length) { const m = mesh(merge(list), mat, name); m.castShadow = false; half.add(m); }
    });
    return { group, loop: L, halves };
  };
}
