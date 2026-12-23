// The Oysterlock folding clasp, closed: ONE rigid body across the seam at the bottom of the bracelet's loop, from one
// half's screw 5 to the other's. The bracelet's last link ends each half with a round about screw 5 on each OUTER bar;
// this file owns the two rods of screw 5 and a CENTRE knuckle about each (a link's round end, polished), meshing
// between those outer bars, and everything between.
//
// Layers, from the outside in:
//   the cover         a long curved lid a little wider than the links: a polished centre strip continuing the bracelet's
//                     centre row, a brushed band either side continuing the outer rows, polished chamfers and walls
//   the safety catch  a cap folded over the cover's stepped-down end (the y < 0 end). Its side walls run down at its far
//                     end into two arms that turn on a pivot through the end block. The coronet in relief, a lip to lift it
//   the frame         under the catch: two low rails (the cover's walls carried on), the cover's tongue between them,
//                     and the end block that holds the y < 0 knuckle
//   the blades        two blades under the cover, the one nearer the wrist narrower, with hinge barrels at their ends
//                     and the short Easylink link folded at the catch's end
// No wording anywhere.
//
// Everything is drawn in the clasp's own frame: x across, y along the bracelet as in the watch, and `o` outward from the
// pin line (the outside of the bracelet). Here the outside faces -Z, so each geometry is turned half a turn about Y and
// set down on the pin line at the end: the meshes are in the watch's frame.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, arc, extrude, roundPoly, bevelPlate, insetPoly, gridGeo, merge } from '../../kit/geo.js';
import band from './band.js';
import { twin } from '../datejust/finish.js';
import { coronetShapes } from './coronet.js';

/** The part made for a size (size.js). */
export default (size) => {
  const { own } = size;
  const { BAND, RHO, rowsAt, solveBand } = size.part(band);

  /** The clasp's own figures, mm. Its length (pin to pin) and the rows are band.js's; the rest are read off the pictures. */
  const CLASP = own('clasp', 'CLASP', {
    width: 17.4,         // the cover and the catch: 0.4 wider than the links
    end: 14.1,           // the full-width body ends at |y| = this: the rounds of the last links' outer bars about screw 5 reach in to 14.25
    sag: 0.652,          // how far the clasp's curve has fallen away at the pins (it is level; its faces are bowed): the 0.75 at 17 of the first build, at 15.85
    coverTop: 2.4,       // outer face of the cover above the pin line, at the middle (a link's is 1.6)
    coverUnder: 0.6,     // floor of the channel on its wrist side
    lip: -0.8,           // lower edge of the side walls: the walls are about 3 tall
    coverWall: 0.85,
    bulge: 0.2,          // the side walls are bowed out by this much so they do not mirror one patch of the room
    chamfer: 0.42,       // polished chamfer along the long edges
    coverY0: -5.6,       // the cover's full section runs from here to +end: 19.7 in sight...
    tongueY0: -10.9,     // ...and its stepped-down end runs on under the catch to here: 25.0 in all
    tongueTop: 1.45,
    catchTop: 2.63,      // the catch stands 0.23 proud of the cover
    catchUnder: 1.6,
    catchWall: 1.0,
    catchLip: 0.9,       // lower edge of the catch's side walls, over the rails
    catchY1: -5.9,       // the catch runs from -end to here (8.2 long): 0.3 of air to the cover's full section
    armY1: -11.4,        // its walls reach down to the cover's lip from -end to here: the two arms
    pivot: [-12.75, 0.1, 0.45],   // y, o and radius of the arms' pivot
    railTop: 0.8,
    bandRaise: 0.05,     // the polished centre strip stands this far above the brushed bands, behind a fine bevel
    bandCrown: 0.26,     // and is bowed across so it does not mirror one patch of the room
    coronet: 4.5,        // height of the emblem on the catch
    relief: 0.32,
    // LOCAL: differs from coronet.js because its prongs are drawn slim (for print on the dial); on clasp-1 the clasp's
    // emblem has stout fingers in high relief, so its outlines are grown by this much here.
    embolden: 0.08,
    tilt: 0.05,          // the emblem leans this much (radians) so its faces do not mirror what the ground under it mirrors
    // The cover is hinged to blade A under the catch; A runs to the fold at the far end; B comes back over it and ends
    // in the Easylink link, which reaches the end block (where the other half of the bracelet leaves).
    bladeA: { y0: -10.3, y1: 12.2, o0: -0.35, o1: 0.2, w: 9.6 },
    bladeB: { y0: -4.6, y1: 12.2, o0: -1.2, o1: -0.65, w: 7.4 },
    easylink: { y0: -8.9, y1: -4.6, o0: -1.22, o1: -0.72, w: 6 },   // 4.3 between its hinges: the 5 mm link
    rodR: 0.4,
    pinProud: 0.08,      // a rod's end stands this far out of the bracelet's edge, under its cap or its screw head
    // A knuckle is a link's round end: half a turn of the band's own radius about its rod (band.js, RHO).
    // the ends of a rod, as bracelet.js's screws: a slotted head, a plain end, how far a link's side face stands out
    screwR: 0.8, pinEndR: 0.55, sideDome: 0.10,
  });

  const C = CLASP;
  const PIN = BAND.head;                       // |y| of the two rods
  const UP = BAND.thicknessUp, DOWN = BAND.thicknessDown, P = BAND.pitch;
  const HW = C.width / 2;
  const bend = (y) => -C.sag * (y / PIN) ** 2;
  const slope = (y) => -2 * C.sag * y / (PIN * PIN);
  const Q = Math.PI / 2;

  const mesh = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    return m;
  };

  /** Give a geometry one grey vertex colour, for the AO materials. */
  function paint(g, v) {
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(v), 3));
    return g;
  }

  /** Add points just inside the ends of long straight runs, and along them, so flat faces shade flat and can bow. */
  function relieve(poly, long = 0.7, inset = 0.1) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      out.push(a);
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d > long) {
        const k = inset / d;
        out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
        const mid = Math.floor(d / 1.4);
        for (let j = 1; j <= mid; j++) { const f = j / (mid + 1); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
        out.push([b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k]);
      }
    }
    return out;
  }
  const bowed = (poly) => poly.map(([y, o]) => [y, o + bend(y)]);

  /** A profile [y, o] pushed across a width: the three geometries of kit extrude, as a list. */
  function across(profile, width, { center = 0, edge = 0.1, crown = 0, nx = 1 } = {}) {
    const e = extrude(profile, width, { edge, crown, nx: crown > 0 ? 6 : nx, center });
    return [e.skin, e.capA, e.capB];
  }

  /** A plate from y0 to y1 and o0 to o1, following the clasp's curve (flat: false keeps it level). */
  function slab(y0, y1, o0, o1, width, { r = 0.14, edge = 0.1, crown = 0, center = 0, flat = false } = {}) {
    const box = relieve(roundPoly([[y0, o0], [y1, o0], [y1, o1], [y0, o1]], r, 4));
    return across(flat ? box : bowed(box), width, { center, edge, crown });
  }

  /** A barrel across the clasp at (y, o) on the clasp's curve. */
  function barrel(y, o, r, length) {
    return new THREE.CylinderGeometry(r, r, length, 28).rotateZ(Q).translate(0, y, o + bend(y));
  }

  /** A hinge: a barrel in three knuckles with a hair of air between them, the middle one a little slimmer. */
  function hinge(y, o, r, length) {
    const side = length * 0.3 - 0.04, mid = length * 0.4 - 0.04;
    return [
      barrel(y, o, r, side).translate(-(length - side) / 2, 0, 0),
      barrel(y, o, r * 0.93, mid),
      barrel(y, o, r, side).translate((length - side) / 2, 0, 0),
    ];
  }

  /**
   * The round end of a link about its screw at (0, 0), as kit/knuckle.js draws it: half a turn of radius RHO, from the
   * wrist side round the tip to the top. Points [along, o, radius].
   */
  function linkEnd() {
    const na = 20, pts = [];
    for (let i = 0; i <= na; i++) { const t = -Q + Math.PI * i / na; pts.push([RHO * Math.cos(t), RHO * Math.sin(t), 0]); }
    return pts;
  }

  /** A link's outer bar about its two screws at (0, 0) and (P, 0): a capsule of radius RHO. The bracelet's last links. */
  function capsule() {
    const far = linkEnd().map(([y, o]) => [P + y, o]), near = linkEnd().map(([y, o]) => [-y, -o]);
    return [...far, ...near];
  }

  /** Side profile of a centre knuckle about the rod at (s * PIN, 0): a link's end, run `back` towards the middle. s is -1 or 1. */
  function knuckleProfile(s, back) {
    const pts = [[-back, -DOWN, 0.3], ...linkEnd(), [-back, UP, 0.12]];
    return relieve(roundPoly(pts, 0, 12)).map(([y, o]) => [s * (PIN + y), o]);
  }

  /**
   * Cross-section of the cover or the catch in (x, o), as strips listed clockwise (left wall up, face left to right,
   * right wall down, then the inside), each point [x, o, ix, io] with the direction it is drawn in at a rounded end.
   * `lip` is the lower edge of its walls; the wall's bow is always that of a wall of full height.
   */
  function capSection({ top, under, wall, lip, bandHalf }) {
    const ch = C.chamfer, bh = bandHalf, bev = 0.07;
    // nearly flat in the middle and rolling in towards the lip and the chamfer, so it bands the light
    const wallX = (o) => { const u = Math.max(-1, Math.min(1, 2 * (o - C.lip) / (top - ch - C.lip) - 1)); return -HW + C.bulge * (0.45 * u ** 2 + 0.55 * u ** 6); };
    const left = [], w = [];
    for (let k = 0; k <= 16; k++) { const o = lip + (top - ch - lip) * k / 16; w.push([wallX(o), o, 1, k === 16 ? -0.41 : 0]); }
    left.push({ name: 'wall', pts: w });
    const x0 = wallX(top - ch), x1 = x0 + ch;
    left.push({ name: 'chamfer', pts: [[x0, top - ch, 1, -0.41], [x1, top, 0.41, -1]] });
    left.push({ name: 'band', pts: [[x1, top, 0.41, -1], [x1 + 0.1, top, 0, -1], [(x1 - bh) / 2, top, 0, -1], [-bh - 0.1, top, 0, -1], [-bh, top, 0, -1]] });
    left.push({ name: 'bevel', pts: [[-bh, top, 0, -1], [-bh + bev, top + C.bandRaise, 0, -1]] });
    const half = bh - bev, pts = [];
    for (let k = 0; k <= 16; k++) { const x = -half + 2 * half * k / 16; pts.push([x, top + C.bandRaise + C.bandCrown * (1 - (x / half) ** 2), 0, -1]); }
    const mirror = (s) => ({ name: s.name, pts: s.pts.map(p => [-p[0], p[1], -p[2], p[3]]).reverse() });
    const xi = HW - wall, xo = -wallX(lip);
    return [
      ...left, { name: 'centre', pts }, ...left.map(mirror).reverse(),
      // the channel on the wrist side is shaded towards its floor, which sits in the blades' shadow
      { name: 'lip', shade: [1, 1], pts: [[xo, lip, -1, 0], [xi, lip, 0, 0]] },
      { name: 'inside', shade: [1, 0.8, 0.5], pts: [[xi, lip, 0, 0], [xi, lip + 0.3, 0, 0], [xi, under, 0, 0]] },
      { name: 'under', shade: [0.5, 0.45, 0.45, 0.5], pts: [[xi, under, 0, 0], [xi - 0.1, under, 0, 0], [-xi + 0.1, under, 0, 0], [-xi, under, 0, 0]] },
      { name: 'inside', shade: [0.5, 0.8, 1], pts: [[-xi, under, 0, 0], [-xi, lip + 0.3, 0, 0], [-xi, lip, 0, 0]] },
      { name: 'lip', shade: [1, 1], pts: [[-xi, lip, 0, 0], [-xo, lip, 1, 0]] },
    ];
  }

  /**
   * Cross-section of one of the catch's two arms: its side wall carried down from the catch's lip to the cover's, on the
   * same bow, so the two make one face. side is -1 or 1. Strips as capSection's; its top is open into the catch's wall.
   */
  function armSection(side) {
    const top = C.catchTop, ch = C.chamfer, o0 = C.lip, o1 = C.catchLip, xi = HW - C.catchWall;
    const wallX = (o) => { const u = Math.max(-1, Math.min(1, 2 * (o - C.lip) / (top - ch - C.lip) - 1)); return HW - C.bulge * (0.45 * u ** 2 + 0.55 * u ** 6); };
    const w = [];
    for (let k = 0; k <= 10; k++) { const o = o0 + (o1 - o0) * k / 10; w.push([-wallX(o), o, 1, 0]); }
    const strips = [
      { name: 'wall', pts: w },
      { name: 'inside', shade: [0.5, 0.8, 1], pts: [[-xi, o1, 0, 0], [-xi, o0 + 0.3, 0, 0], [-xi, o0, 0, 0]] },
      { name: 'lip', shade: [1, 1], pts: [[-xi, o0, 0, 0], [-wallX(o0), o0, 1, 0]] },
    ];
    if (side < 0) return strips;
    // the other side: mirrored, and listed the other way round so its faces still look outward
    return strips.map(s => ({ name: s.name, shade: s.shade && s.shade.slice().reverse(), pts: s.pts.map(p => [-p[0], p[1], -p[2], p[3]]).reverse() })).reverse();
  }

  /**
   * Sweep a cross-section along y from y0 to y1 on the clasp's curve, with the outer edges of each end rounded over by
   * r0 and r1 (0: a square end). Returns { name: [geometry, ...] } with the flat end faces under 'end' (end0, end1:
   * whether to make them). Brushed strips get U along y.
   */
  function sweep(strips, y0, y1, { r0 = 0.22, r1 = 0.22, end0 = true, end1 = true } = {}) {
    const K = 4, st = [];
    if (r0 > 0) for (let k = 0; k <= K; k++) { const a = Q * k / K; st.push([y0 + r0 * (1 - Math.cos(a)), r0 * (1 - Math.sin(a))]); }
    else st.push([y0, 0]);
    const run0 = y1 - y0 - r0 - r1, inner = Math.max(2, Math.ceil(run0 / 1.1));
    for (let k = 1; k < inner; k++) st.push([y0 + r0 + run0 * k / inner, 0]);
    if (r1 > 0) for (let k = K; k >= 0; k--) { const a = Q * k / K; st.push([y1 - r1 * (1 - Math.cos(a)), r1 * (1 - Math.sin(a))]); }
    else st.push([y1, 0]);
    const out = {};
    const put = (name, g) => { (out[name] = out[name] || []).push(g); };
    let run = 0;
    for (const s of strips) {
      const n = s.pts.length, len = [run];
      for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]));
      run = len[n - 1];
      const pos = (i, j, o) => {
        const p = s.pts[i], [y, d] = st[j];
        o[0] = p[0] + p[2] * d; o[1] = y; o[2] = p[1] + p[3] * d + bend(y);
      };
      const uv = (i, j, o) => { o[0] = st[j][0] / BRUSH_TILE; o[1] = len[i] / BRUSH_TILE; };
      const color = s.shade ? (i, j, o) => { o[0] = o[1] = o[2] = s.shade[i]; } : null;
      put(s.name, gridGeo(n, st.length, pos, uv, { color }));
    }
    // the end faces: the section as it stands at the last station, triangulated
    for (const [y, plusY, round, make] of [[y0, false, r0, end0], [y1, true, r1, end1]]) {
      if (!make) continue;
      const ring = [];
      for (const s of strips) for (const p of s.pts) {
        const q = [p[0] + p[2] * round, p[1] + p[3] * round];
        const last = ring[ring.length - 1];
        if (!last || Math.hypot(last[0] - q[0], last[1] - q[1]) > 1e-6) ring.push(q);
      }
      if (Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 1e-6) ring.pop();
      const faces = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []);
      const Pn = new Float32Array(ring.length * 3), N = new Float32Array(ring.length * 3), U = new Float32Array(ring.length * 2);
      ring.forEach((p, i) => {
        Pn[i * 3] = p[0]; Pn[i * 3 + 1] = y; Pn[i * 3 + 2] = p[1] + bend(y);
        N[i * 3 + 1] = plusY ? 1 : -1;
        U[i * 2] = p[0] / BRUSH_TILE; U[i * 2 + 1] = p[1] / BRUSH_TILE;
      });
      const idx = [];
      for (const [a, b, c] of faces) {
        // anticlockwise in (x, o) faces -y
        const ccw = (ring[b][0] - ring[a][0]) * (ring[c][1] - ring[a][1]) - (ring[c][0] - ring[a][0]) * (ring[b][1] - ring[a][1]) > 0;
        if (ccw !== plusY) idx.push(a, b, c); else idx.push(a, c, b);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(Pn, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      g.setIndex(idx);
      put('end', g);
    }
    return out;
  }

  /** The emblem's outlines turned half a turn: prongs towards -y, band towards the cover. */
  function coronetOutlines() {
    return coronetShapes(C.coronet, 0, 0, 16).map((poly, i) => insetPoly(poly.map(([x, y]) => [-x, -y]), i === 10 ? -0.05 : i === 11 ? -0.03 : -C.embolden));
  }
  /** The coronet in relief, lying on the catch: flat-shaded facets. */
  function coronet(yc, base) {
    const geos = coronetOutlines().map((poly, i) => {
      const ball = i < 10 && i % 2 === 1, band = i === 10, jewel = i === 11;
      if (ball || jewel) {
        // a dome, not a plate: a ball at the tip of each prong, and the oval jewel under the band
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        const h = C.relief + (ball ? 0.08 : -0.1);
        const g = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Q).rotateX(Q).scale((x1 - x0) / 2, (y1 - y0) / 2, h + 0.1)
          .translate((x0 + x1) / 2, (y0 + y1) / 2, -0.1).toNonIndexed();
        return g;
      }
      return bevelPlate(poly, -0.26, C.relief + (band ? -0.03 : 0), band ? 0.1 : 0.07, { drop: band ? 0.14 : 0.15 });
    });
    return merge(geos).rotateX(Math.atan(slope(yc)) + C.tilt).translate(0, yc, base + bend(yc));
  }

  // --- plane geometry for the clearance checks: closed polygons of [y, o] ---
  function inPoly(p, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  }
  function toSegment(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  /** Least distance between two polygons' outlines; negative when a corner of one lies inside the other. */
  function clearance(A, B) {
    let d = Infinity, cut = false;
    for (const [X, Y] of [[A, B], [B, A]]) {
      for (const p of X) {
        if (inPoly(p, Y)) cut = true;
        for (let i = 0; i < Y.length; i++) d = Math.min(d, toSegment(p, Y[i], Y[(i + 1) % Y.length]));
      }
    }
    return cut ? -d : d;
  }

  /**
   * On the Oysterflex the clasp is the same but for its two ends: a wing each side holds the screw, with a round end as a link's outer
   * bar has, and the strap's own tongue takes the place of the knuckle between them.
   */
  function buildClasp({ M, F, renderer, frozen, report, model }) {
    const flex = !!model && model.bracelet === 'oysterflex';
    const group = new THREE.Group();
    group.name = 'clasp';
    const { L } = solveBand();
    const N = BAND.segments;
    const pin = L.pins[N];                       // [15.85, -36.358]: the other half's is at y = -15.85
    const rows = rowsAt(BAND.widthClasp);
    const centre = rows[1];
    const W = BAND.widthClasp;
    const bandHalf = (centre.x1 - centre.x0) / 2 + BAND.rowGap / 2;   // the polished strip is as wide as the centre row
    const parts = [];                            // [name, material, geometries, exempt from the trespass check?]
    const add = (name, mat, geos, exempt = false) => parts.push([name, mat, geos.flat(Infinity), exempt]);
    const pick = (s, ...names) => names.flatMap(n => s[n] || []);

    // --- the cover and the catch ---
    const cover = sweep(capSection({ top: C.coverTop, under: C.coverUnder, wall: C.coverWall, lip: C.lip, bandHalf }), C.coverY0, C.end);
    const cap = sweep(capSection({ top: C.catchTop, under: C.catchUnder, wall: C.catchWall, lip: C.catchLip, bandHalf }), -C.end, C.catchY1);
    const arms = [-1, 1].map(s => sweep(armSection(s), -C.end, C.armY1, { r1: 0.3 }));
    const catchParts = (...names) => [pick(cap, ...names), arms.map(a => pick(a, ...names))];
    add('clasp cover and catch, brushed bands', F.case.brushed, [pick(cover, 'band'), catchParts('band')]);
    // On a two-metal watch the cover's centre strip, the knuckles in line with it and the catch's centre are of gold.
    const twoMetal = F.centre !== F.case;
    add('clasp cover, polished strip and edges', F.case.polished, [pick(cover, ...(twoMetal ? [] : ['centre']), 'bevel', 'chamfer', 'wall', 'end'), catchParts('bevel', 'chamfer', 'wall', 'end')]);
    if (twoMetal) add('clasp cover, gold strip', F.centre.polished, [pick(cover, 'centre')]);
    // The catch's centre is blasted, not mirror-bright as the cover's strip: the polished coronet reads against it.
    const blasted = twin(F.centre.polished);
    blasted.name = 'clasp catch, blasted ground'; blasted.roughness = 0.4;
    add('clasp catch, blasted ground', blasted, [catchParts('centre')]);
    add('clasp cover and catch, inside', F.case.brushedAO, [pick(cover, 'lip', 'inside', 'under'), catchParts('lip', 'inside', 'under')]);

    // --- the frame under the catch ---
    const inner = HW - C.catchWall;              // half the room between the catch's walls
    add('clasp tongue and end block', F.case.satin, [
      // the cover's stepped-down end, under the catch
      slab(C.tongueY0, C.coverY0 + 0.4, 0.45, C.tongueTop, 2 * inner - 0.3),
      // the end block between the arms: it holds the knuckle of the y < 0 end and the arms' pivot
      slab(-C.end + 0.05, C.armY1 + 0.6, -1.0, C.catchUnder - 0.1, 2 * inner - 0.1, { r: 0.25 }),
      // the wall that shuts the cover's channel at its far end, behind the other knuckle
      slab(C.end - 0.95, C.end - 0.1, C.lip + 0.1, C.coverUnder + 0.15, 2 * (HW - C.coverWall) + 0.2, { r: 0.1 }),
    ]);
    // the two rails: the cover's side walls carried on, low, under the catch
    add('clasp rails', F.case.brushed, [-1, 1].map(s => slab(C.armY1 - 0.2, C.coverY0 + 0.3, C.lip, C.railTop, 0.95, { r: 0.1, center: s * (HW - C.bulge - 0.51) })));

    // --- the two centre knuckles, the lip, the emblem ---
    const cw = centre.x1 - centre.x0;
    const knuckle = (s, back) => across(knuckleProfile(s, back), cw, { edge: 0.09, crown: 0.04 });
    const polished = flex ? [] : [knuckle(1, PIN - C.end + 0.8), knuckle(-1, PIN - C.end + 1.2)];
    const crownTop = C.catchTop + C.bandRaise + C.bandCrown;
    const bandBox = coronetOutlines()[10].reduce((b, [x, y]) => [Math.min(b[0], x), Math.max(b[1], x), Math.max(b[2], y)], [9, -9, -9]);
    const emblemY = C.catchY1 - 0.15 - bandBox[2];          // the emblem's band ends just short of the catch's edge
    // the lip that lifts the catch, over the gap and the cover's end: its underside clears the highest point of the
    // cover's face, so there is air under it where it overhangs
    const coverCrown = C.coverTop + C.bandRaise + C.bandCrown;
    const tabW = (bandBox[1] - bandBox[0]) / 2 + 0.35, tab0 = coverCrown + 0.06, tab1 = crownTop + 0.06;
    const tab = bevelPlate(roundPoly([[-tabW, -1.1, 0.2], [tabW, -1.1, 0.2], [tabW + 0.25, 0.75, 0.7], [-tabW - 0.25, 0.75, 0.7]], 0.2, 8), tab0, tab1, 0.07)
      .rotateX(Math.atan(slope(C.catchY1))).translate(0, C.catchY1, bend(C.catchY1));
    if (flex) {
      const back = PIN - C.end - 0.18, side = relieve(roundPoly([[-back, -DOWN + 0.1, 0.35], ...linkEnd(), [-back, UP - 0.1, 0.35]], 0, 6));
      const wings = [-1, 1].flatMap(s => [rows[0], rows[2]].map(r => across(side.map(([y, o]) => [s * (PIN + y), o]), r.x1 - r.x0 - 0.1, { center: (r.x0 + r.x1) / 2, edge: 0.14, crown: 0.05 })));
      add('clasp wings, brushed', F.case.brushed, wings.map(w => w[0]));
      add('clasp wings, polished sides', F.case.polished, wings.map(w => w.slice(1)));
      // the two prongs each wing slides on, in the gap beside the cover
      add('clasp prongs', F.case.satin, [-1, 1].flatMap(s => [rows[0], rows[2]].flatMap(r => [-1, 1].map(k => slab(s * (C.end - 0.7), s * (C.end + 0.6), -0.55, 0.35, 0.8, { r: 0.08, edge: 0.05, center: (r.x0 + r.x1) / 2 + k * 0.95, flat: true })))));
    } else add('clasp knuckles', F.centre.polished, polished);
    add('clasp coronet and lip', F.case.brushedCase ? F.case.polished : F.centre.polished, [coronet(emblemY, crownTop), tab]);

    // --- the wrist side: two blades, their hinges and the Easylink link ---
    const A = C.bladeA, Bl = C.bladeB, E = C.easylink;
    add('clasp blade, inner', F.case.satin, [slab(A.y0, A.y1, A.o0, A.o1, A.w, { r: 0.2 })]);
    add('clasp blade, outer', F.case.brushed, [slab(Bl.y0, Bl.y1, Bl.o0, Bl.o1, Bl.w, { r: 0.2, crown: 0.04 })]);
    add('clasp easylink', F.case.polished, [
      slab(E.y0, E.y1, E.o0, E.o1, E.w, { r: 0.2, edge: 0.14, crown: 0.14 }),
      slab(C.armY1 - 0.3, E.y0, E.o0 + 0.1, E.o1, 4.4, { r: 0.18, crown: 0.06 }),            // its tail, into the end block
    ]);
    const midA = (A.o0 + A.o1) / 2, midB = (Bl.o0 + Bl.o1) / 2;
    const [py, po, pr] = C.pivot;
    add('clasp hinges and pivot', F.case.polished, [
      hinge(A.y0, midA + 0.05, 0.6, A.w + 0.3),                // the cover (its tongue) to blade A
      hinge(A.y1, (midA + midB) / 2, 0.72, A.w + 0.3),         // the fold between the two blades
      hinge(Bl.y0, midB, 0.56, Bl.w + 0.24),                   // blade B to the Easylink link
      hinge(E.y0, midB - 0.02, 0.56, E.w + 0.24),              // the Easylink link to its tail
      barrel(py, po, pr, C.width + 0.12),                      // the arms' pivot: a round end shows on each wall
    ]);

    // --- the two rods of screw 5, with a thin dark washer in each hairline beside the knuckle, and a bar under each wedge
    // between the body's end and an outer link: without them the page shows through ---
    const rodLen = W + 2 * C.pinProud;
    add('clasp rods', F.case.satin, [-1, 1].map(s => new THREE.CylinderGeometry(C.rodR, C.rodR, rodLen, 20).rotateZ(Q).translate(0, s * PIN, 0)), true);
    const BAR = { y0: C.end - 0.9, y1: C.end + 0.65, o0: -DOWN, o1: -DOWN + 0.27 };
    const dark = [];
    if (!flex) for (const s of [-1, 1]) {
      // 0.02 thick: inside the bracelet's own 0.03 dark sheet in the same hairline, so no two faces share a plane
      for (const x of [centre.x0 - BAND.rowGap / 2, centre.x1 + BAND.rowGap / 2]) dark.push(new THREE.CylinderGeometry(1.15, 1.15, 0.02, 24).rotateZ(Q).translate(x, s * PIN, 0));
    }
    // steel in shadow, not black: from the side their ends are in sight
    if (!flex) add('clasp bars under the wedges', F.case.brushedAO, [-1, 1].flatMap(s => [rows[0], rows[2]].map(r =>
      slab(s * BAR.y0, s * BAR.y1, BAR.o0, BAR.o1, r.x1 - r.x0, { r: 0.06, edge: 0.05, center: (r.x0 + r.x1) / 2, flat: true }).map(g => paint(g, 0.32)))));
    // The rod of the catch's end is a screw (clasp-1 shows its slotted head on the 3 o'clock edge of the bracelet); the
    // other three ends are plain. Sizes as the bracelet's own screws, all but flush with the links' side faces.
    const face = W / 2 + C.sideDome + 0.012;
    const headR = C.screwR, slot = 0.13, a0 = Math.asin(slot / headR);
    const half = arc(0, 0, headR, a0, Math.PI - a0, 14);
    const rodCap = (x, y) => { const sg = Math.sign(x); return bevelPlate(arc(0, 0, C.pinEndR, 0, Math.PI * 2, 24, true), -0.1, 0.02, 0.02).rotateY(sg * Q).translate(sg * face, y, 0); };
    const head = merge([
      bevelPlate(half, -0.1, 0.035, 0.03),
      bevelPlate(half.map(([x, y]) => [-x, -y]), -0.1, 0.035, 0.03),
    ]).rotateZ(0.5).rotateY(-Q).translate(-face, -PIN, 0);   // -x here is the watch's 3 o'clock side
    add('clasp rod ends', F.case.polished, [head, rodCap(face, -PIN), rodCap(face, PIN), rodCap(-face, PIN)], true);
    // the floor of the slot, dark as the bracelet's own
    dark.push(new THREE.CylinderGeometry(headR - 0.02, headR - 0.02, 0.085, 24).rotateZ(Q).translate(-(face - 0.0575), -PIN, 0));

    add('clasp washers and slot', M.dark, dark, true);

    // --- clearance from the bracelet's last links, in the side plane (y, o) about the y > 0 rod; the other end mirrors it.
    // The last link turns on screw 5: its outer bars end in a round about that screw, either side of the knuckle, and
    // its centre bar stops a gap short of the knuckle. ---
    const at = (k) => [L.pins[k][0], -(L.pins[k][1] - pin[1])];
    const pose = (a, b, poly) => {               // a link's own frame (pins at 0 and P) set down from pin a towards pin b
      const ey = (b[0] - a[0]) / P, eo = (b[1] - a[1]) / P;
      return poly.map(([u, v]) => [a[0] + u * ey - v * eo, a[1] + u * eo + v * ey]);
    };
    const G = BAND.endGap;
    const outer = pose(at(N), at(N - 1), capsule());
    const next = pose(at(N), at(N - 1), [[RHO + G, -DOWN], [P - RHO - G, -DOWN], [P - RHO - G, UP], [RHO + G, UP]]);   // its centre bar, square-ended: the worst case
    const bodyEnd = [[C.end - 4, C.lip + bend(C.end)], [C.end, C.lip + bend(C.end)], [C.end, crownTop], [C.end - 4, crownTop]];
    const barBox = [[BAR.y0, BAR.o0], [BAR.y1, BAR.o0], [BAR.y1, BAR.o1], [BAR.y0, BAR.o1]];
    const gaps = flex ? {} : {
      coverToOuterLink: clearance(bodyEnd, outer),
      barToOuterLink: clearance(barBox, outer),
      knuckleToCentreLink: clearance(knuckleProfile(1, 2), next),
    };

    // --- checks on the built points, in the clasp's own frame, then into the watch's ---
    let tris = 0, oMin = Infinity, oMax = -Infinity, yMax = 0, trespass = 0;
    for (const [name, mat, geos, exempt] of parts) {
      const g = merge(geos);
      const p = g.attributes.position;
      tris += (g.index ? g.index.count : p.count) / 3;
      for (let i = 0; i < p.count; i++) {
        const x = Math.abs(p.getX(i)), y = Math.abs(p.getY(i)), o = p.getZ(i);
        if (o < oMin) oMin = o;
        if (o > oMax) oMax = o;
        if (y > yMax) yMax = y;
        if (flex || exempt || y < PIN - 4) continue;
        // nothing of the clasp's may be inside the last link's outer bars (in the outer rows) or its centre bar (in the centre row)
        if (x > rows[2].x0 + 0.01 && x < rows[2].x1 - 0.01 && inPoly([y, o], outer)) trespass++;
        if (x < centre.x1 - 0.01 && inPoly([y, o], next)) trespass++;
      }
      g.rotateY(Math.PI).translate(0, 0, pin[1]);
      group.add(mesh(g, mat, name));
    }
    if (report) {
      const r2 = (v) => +v.toFixed(2);
      report.clasp = {
        triangles: tris, drawCalls: parts.length,
        pinToPin: 2 * PIN, coverInSight: r2(C.end - C.coverY0), coverWithTongue: r2(C.end - C.tongueY0), catch: r2(C.end + C.catchY1), width: C.width,
        depth: r2(oMax - oMin), outside: r2(oMax), wristSide: r2(-oMin), reach: r2(yMax),
        clearance: Object.fromEntries(Object.entries(gaps).map(([k, v]) => [k, r2(v)])),
        linkEnd: 'a round of the band\'s radius about the rod, as kit/knuckle.js',
      };
      const warn = (t) => report.warnings.push(`clasp: ${t}`);
      if (Math.abs(pin[0] - PIN) > 1e-6) warn(`the loop's last pin is at y ${pin[0]}, not ${PIN}`);
      if (Math.abs(yMax - (PIN + RHO)) > 0.02) warn(`its knuckles reach ${yMax.toFixed(2)}, not ${(PIN + RHO).toFixed(2)}`);
      for (const [k, v] of Object.entries(gaps)) if (v < 0.08) warn(`clearance ${k} is ${v.toFixed(3)} mm, under 0.08`);
      if (trespass) warn(`${trespass} points sit inside the bracelet's last links`);
      if (oMax - oMin > 5.1) warn(`it is ${(oMax - oMin).toFixed(2)} deep, more than 5.1`);
      if (-oMin > DOWN + 0.5) warn(`it reaches ${(-oMin).toFixed(2)} into the wrist side`);
    }
    return { group };
  }

  return { CLASP, buildClasp };
};
