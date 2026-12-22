// The folding Oysterclasp, closed as worn: one part across the seam at the bottom of the loop, from the last screw of
// the 6 o'clock half (y = -BAND.head) to the last screw of the 12 o'clock half (y = +BAND.head). It holds both screws.
//
// From one dealer's photographs of two closed 124300 clasps: the cover is in two pieces, a short one at the 6 o'clock end and
// a long one, parted by a dark S-shaped split; the middle of both stands a little over the outer rows; the tops are
// brushed along the length, the flanks polished; the coronet stands on the long piece with its points toward the split.
// The 5 mm Easylink inside is known from reviews. ESTIMATED: the sizes in CLASP below, read off slanted photographs, and
// the whole wrist side, which is drawn after how a folding clasp with an extension link has to work:
//   the cover     two thin lids with hollow undersides. The short one stays on the 6 o'clock half's knuckles; the long one
//                 lifts at the split, by the lip in the middle of its edge
//   middle blade  hinged to the long lid at the 12 o'clock end, folded back to the 6 o'clock end
//   inner blade   hinged to the middle blade there, running back against the wrist to the 12 o'clock end
//   Easylink      a short folding link between the inner blade and the 12 o'clock half's knuckles
//   the catch     a hook on the inner blade that snaps over a pin held by two ears of the cover
//
// Everything is drawn in the clasp's own frame: x across, y along the bracelet as in the watch, o outward from the line
// between the two screws. The outside of the clasp faces -Z, so each geometry is turned half a turn about Y at the end,
// then leaned with the loop about X (band.js: seven links above and five below set the clasp toward 6 o'clock, all but
// level): turns, not mirrors. The clasp's +x is the watch's 9 o'clock side.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, arc, bevelPlate, extrude, gridGeo, roundPoly } from '../../kit/geo.js';
import { OYSTER, densify, linkSizes, piece, roundCorners, sideBright, sideHair } from '../../kit/link.js';
import { knuckleLink } from '../../kit/knuckle.js';
import { domed, plate } from '../../kit/finishes.js';
import band from './band.js';
import { coronetOutline } from './coronet.js';

/** The part file for one size of the Oyster Perpetual (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { BAND, rowsAt, solveBand } = size.part(band);
  /** mm. Heights are outward from the screws' line, before the arch is added. Read off slanted photographs or estimated. */
  const CLASP = size.own('clasp', 'CLASP', {
    half: 8.22,          // half the cover's width at its lower edge: 0.12 outside the links, so its wall clears their flanks
    bulge: 0.12,         // the wall stands out this much in its middle
    end: 14.75,          // the cover runs to this |y|, just short of the last link's centre bar
    arch: 0.8,           // rise of the whole clasp in the middle, following the loop
    archSpan: 14.7,
    top: 2.3,            // outer face of the cover
    step: [4.45, 0.28, 0.2],  // the raised middle ends at this |x|, over this width, and stands this much over the outer rows
    crown: 0.04,         // its fall from the middle to the rolled edge
    rollSide: 0.32,      // radius of the polished edge along the flanks...
    rollEnd: 0.2,        // ...and at the ends and the split
    split: 8.3,          // the long piece ends at y = -this, its lip apart
    splitLip: 0.75,      // its middle stands out this far toward 6 o'clock, and the short piece is hollowed to match
    splitGap: 0.22,
    rim: 0.9,            // lower edge of its walls
    ceiling: 1.4,        // underside of the lid
    wall: 0.85,
    corner: 0.35,        // plan corners, inside the roll
    lip: 0.85,           // the lip stands out this far...
    lipHalf: [0.9, 4.6], // ...over this half-width, and is blended into the edge by this one
    lipLift: 0.75,       // and is cut away underneath, for a fingernail
    coronet: 4.5,        // height of the emblem
    coronetY: -3.1,
    relief: 0.3,
    noseIn: 13.55,       // the knuckles end at this |y|, under the cover
    pinR: 0.45,
    headR: 0.82,
    blade1: { y0: -10.9, y1: 12.2, o0: -0.3, o1: 0.5, w: 13.0 },
    blade2: { y0: -10.9, y1: 8.95, o0: -1.5, o1: -0.39, w: 10.4 },
  });
  const C = CLASP, PIN = BAND.head, R = BAND.thicknessUp, Q = Math.PI / 2;

  const arch = (y) => C.arch * (1 - (y / C.archSpan) ** 2);
  const archSlope = (y) => -2 * C.arch * y / C.archSpan ** 2;
  const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (6 * t - 15) + 10); };

  /** Set a finished geometry on the arch and lean its normals to match. */
  function arched(g) {
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), ny = n.getY(i) - archSlope(y) * n.getZ(i), l = Math.hypot(n.getX(i), ny, n.getZ(i)) || 1;
      p.setZ(i, p.getZ(i) + arch(y));
      n.setXYZ(i, n.getX(i) / l, ny / l, n.getZ(i) / l);
    }
    return g;
  }

  /** Join geometries of mixed kinds, all unindexed, with position, normal, uv and a grey vertex colour. */
  function join(geos) {
    return mergeGeometries(geos.flat(Infinity).map((g0) => {
      const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count;
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      return g;
    }), false);
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // The cover
  // ---------------------------------------------------------------------------------------------------------------------

  /** How far the middle of an end has come out into its lip at x: 1 in the middle, 0 over the outer rows. */
  const lipAt = (x) => 1 - smooth((Math.abs(x) - C.lipHalf[0]) / (C.lipHalf[1] - C.lipHalf[0]));
  const topAt = (x) => C.top - C.step[2] * smooth((Math.abs(x) - C.step[0]) / C.step[1]) - C.crown * (x / C.half) ** 2;

  /**
   * One piece of the cover as { face, edge, inside }. Its plan is one closed loop, where the flat of the lid turns into the
   * rolled edge; the edge and walls are lofted outward and down from the loop, the lid is a grid with the loop as its border.
   * from, to: its ends { y: the outer edge, lip: how far the middle stands out toward 6 o'clock, lift: the lip is cut away
   * underneath, split: this end faces the other piece and its wall is in the dark }. rowsY: rows of the grid along y.
   */
  function coverPiece(from, to, rowsY) {
    const X = C.half - C.rollSide, c = C.corner;
    // columns across: { x, d: how far the plan corner draws the end in, n: the end's outward direction there }. They are
    // packed at the edge of the raised middle, whose slope the grid's normals would otherwise smear
    const cols = [], nc = 8, xs = [];
    for (let k = 0; k <= 72; k++) xs.push((X - c) * (2 * k / 72 - 1));
    const free = xs.filter(x => Math.abs(Math.abs(x) - C.step[0] - C.step[1] / 2) > C.step[1] / 2 + 0.05);
    for (const sg of [-1, 1]) for (let k = 0; k <= 9; k++) free.push(sg * (C.step[0] - 0.02 + (C.step[1] + 0.04) * k / 9));
    free.sort((a, b) => a - b);
    for (let k = nc; k > 0; k--) { const a = Q * k / nc; cols.push({ x: -(X - c + c * Math.sin(a)), d: c * (1 - Math.cos(a)), n: [-Math.sin(a), Math.cos(a)] }); }
    for (const x of free) cols.push({ x, d: 0, n: [0, 1] });
    for (let k = 1; k <= nc; k++) { const a = Q * k / nc; cols.push({ x: X - c + c * Math.sin(a), d: c * (1 - Math.cos(a)), n: [Math.sin(a), Math.cos(a)] }); }
    // a point of the loop on an end: position, outward normal, and the same without a lip that is cut away underneath
    const endAt = (e, dir, q) => {
      const y = e.y - dir * (C.rollEnd + q.d), b = q.d > 0 ? 0 : lipAt(q.x), m = q.d > 0 ? 0 : -e.lip * (lipAt(q.x + 1e-3) - lipAt(q.x - 1e-3)) / 2e-3, l = Math.hypot(1, m);
      const p = [q.x, y - e.lip * b], n = q.d > 0 ? [q.n[0], dir * q.n[1]] : [-dir * m / l, dir / l];
      return { p, n, lift: e.lift ? b : 0, base: e.lift ? [q.x, y] : p, baseN: e.lift ? [q.n[0], dir * q.n[1]] : n, split: !!e.split };
    };
    const lo = cols.map(q => endAt(from, -1, q)), hi = cols.map(q => endAt(to, 1, q)), loop = [...lo];
    const side = (x, j) => { const p = [x, lo[0].p[1] + (hi[0].p[1] - lo[0].p[1]) * j / (rowsY - 1)], n = [Math.sign(x), 0]; loop.push({ p, n, lift: 0, base: p, baseN: n, split: false }); };
    for (let j = 1; j < rowsY - 1; j++) side(X, j);
    loop.push(...[...hi].reverse());
    for (let j = rowsY - 2; j > 0; j--) side(-X, j);
    const rollAt = (n) => C.rollEnd + (C.rollSide - C.rollEnd) * n[0] * n[0];

    const lid = (h, flip, grey, nj = rowsY) => {
      const y = (i, j) => { const a = (flip ? lo[i].base : lo[i].p)[1], b = hi[i].p[1]; return a + (b - a) * j / (nj - 1); };
      return gridGeo(cols.length, nj, (i, j, o) => { o[0] = cols[i].x; o[1] = y(i, j); o[2] = flip ? h : topAt(cols[i].x); },
        (i, j, o) => { o[0] = y(i, j) / BRUSH_TILE; o[1] = cols[i].x / BRUSH_TILE; }, { flip, color: (i, j, o) => { o[0] = o[1] = o[2] = grey; } });
    };

    // the rolled edge and the wall under it, from the lower edge up
    const levels = [];
    for (let k = 0; k <= 6; k++) levels.push({ s: k / 6 });
    for (let k = 1; k <= 6; k++) levels.push({ a: Q * (1 - k / 6) });
    const lowAt = (q) => C.rim + C.lipLift * q.lift;
    const out = (q, lv) => {
      const top = topAt(q.p[0]), r = rollAt(q.n);
      if (lv.a != null) return [r * Math.sin(lv.a), top - r * (1 - Math.cos(lv.a))];
      const low = lowAt(q), u = 2 * lv.s - 1;
      return [r + C.bulge * Math.abs(q.n[0]) ** 3 * (1 - u * u), low + (top - r - low) * lv.s];
    };
    const edge = gridGeo(loop.length, levels.length, (i, j, o) => {
      const q = loop[i], [d, h] = out(q, levels[j]);
      o[0] = q.p[0] + q.n[0] * d; o[1] = q.p[1] + q.n[1] * d; o[2] = h;
    }, null, {
      closedI: true,
      // the walls at the split are in the dark; at the outer ends they stand in the shade of the link's centre bar, between
      // the knuckles; the lip and the rolled edge do not
      color: (i, j, o) => {
        const q = loop[i], lv = levels[j];
        if (q.split) { const k = smooth((Math.abs(q.n[1]) - 0.2) / 0.6); o[0] = o[1] = o[2] = 1 - k + k * (lv.a == null ? 0.08 + 0.12 * lv.s : 0.2 + 0.8 * smooth(1 - lv.a / Q)); return; }
        const end = Math.abs(q.n[1]) > 0.7 ? 1 - smooth((Math.abs(q.p[0]) - 4.3) / 0.6) : 0;
        o[0] = o[1] = o[2] = 1 - 0.85 * end * (1 - q.lift) * (lv.a == null ? 1 - smooth((lv.s - 0.55) / 0.45) : 0);
      },
    });
    // exact normals: differences between unevenly spaced points made the reflections jagged round the corners. The wall's
    // slight bulge leans them out and in, fading to upright where the roll begins
    const en = edge.attributes.normal, cols1 = levels.length;
    for (let k = 0; k < en.count; k++) {
      const q = loop[Math.floor(k / cols1) % loop.length], lv = levels[k % cols1];
      let h = 1, z = 0;
      if (lv.a != null) { h = Math.sin(lv.a); z = Math.cos(lv.a); } else z = 4 * (2 * lv.s - 1) * C.bulge * Math.abs(q.n[0]) ** 3 / (topAt(q.p[0]) - rollAt(q.n) - lowAt(q)) * smooth((1 - lv.s) / 0.5);
      const l = Math.hypot(h, z);
      en.setXYZ(k, q.n[0] * h / l, q.n[1] * h / l, z / l);
    }
    const inAt = (q) => { const d = rollAt(q.n) - C.wall; return [q.base[0] + q.baseN[0] * d, q.base[1] + q.baseN[1] * d]; };
    // the grain runs along the wall. Without these coordinates the brushed steel has no direction to stretch its highlight
    // in, and the whole face comes out black
    const run = [0];
    loop.forEach((q, i) => { const a = inAt(q), b = inAt(loop[(i + 1) % loop.length]); run.push(run[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); });
    const grain = (depth) => (i, j, o) => { o[0] = run[i] / BRUSH_TILE; o[1] = j * depth / BRUSH_TILE; };
    const rim = gridGeo(loop.length, 2, (i, j, o) => {
      const q = loop[i], r = rollAt(q.n);
      if (j) { o[0] = q.p[0] + q.n[0] * r; o[1] = q.p[1] + q.n[1] * r; o[2] = lowAt(q); } else { [o[0], o[1]] = inAt(q); o[2] = C.rim; }
    }, grain(C.wall), { closedI: true, color: (i, j, o) => { o[0] = o[1] = o[2] = j ? 1 : 0.9; } });
    const inner = gridGeo(loop.length, 2, (i, j, o) => { [o[0], o[1]] = inAt(loop[i]); o[2] = j ? C.ceiling + 0.05 : C.rim; },
      grain(C.ceiling + 0.05 - C.rim), { closedI: true, flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = j ? 0.7 : 0.9; } });
    return { face: arched(lid(0, false, 1)), edge: arched(edge), inside: [rim, inner, lid(C.ceiling, true, 0.72, 7)].map(arched) };
  }

  /** The cover: the short piece at the 6 o'clock end and the long one, with the split between them. */
  function buildCover() {
    return [
      coverPiece({ y: -C.end, lip: C.lip, lift: true }, { y: -(C.split + C.splitGap), lip: C.splitLip, split: true }, 9),
      coverPiece({ y: -C.split, lip: C.splitLip, split: true }, { y: C.end, lip: 0 }, 25),
    ];
  }

  /** The coronet in polished relief, standing on the cover: the body with its oval cut through, and five round balls. */
  function buildCoronet() {
    // drawn with its points toward 12 o'clock and turned half round, so they point at the split
    const round = (l) => l.map(([x, y]) => [-x, 2 * C.coronetY - y]);
    const nBall = 24, drawn = coronetOutline(C.coronet, 0, C.coronetY, { nBall, nOval: 56 }), body = round(drawn.body), hole = round(drawn.hole);
    const base = C.top - 0.12, top = C.top + C.relief;
    const s = plate(body, { holes: [hole], z0: base, z1: top, bevel: 0.085, holeBevel: 0.07, steps: 4 });
    const balls = [];
    for (let k = 0; k < 5; k++) {
      // the ball's arc starts after the 13 points of the base; a valley of 7 points lies between two balls
      const at = 13 + k * (nBall + 1 + 7), a = body[at], b = body[at + nBall / 2], e = body[at + nBall];
      const m = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], ch = Math.hypot(a[0] - e[0], a[1] - e[1]) / 2, sag = Math.hypot(b[0] - m[0], b[1] - m[1]);
      const r = (ch * ch + sag * sag) / (2 * sag), f = r / sag;
      balls.push(new THREE.SphereGeometry(r + 0.015, 28, 16).rotateX(Q).translate(b[0] + (m[0] - b[0]) * f, b[1] + (m[1] - b[1]) * f, top - r * 0.6));
    }
    return [domed(s.top, [0, C.coronetY], C.coronet / 2, 0.22), s.edge, ...balls].map(arched);
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // Pieces of the wrist side
  // ---------------------------------------------------------------------------------------------------------------------

  /** Give a geometry one grey vertex colour. */
  function tint(g, grey) {
    return g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3));
  }

  /** A side profile [y, o] pushed across a width, on the arch. */
  function across(profile, width, center = 0, edge = 0.1, onArch = true) {
    const p = densify(profile, 0.8).map(([y, o]) => [y, o + (onArch ? arch(y) : 0)]);
    const e = extrude(p, width, { edge, center });
    return { skin: e.skin, caps: [e.capA, e.capB] };
  }
  const rect = (y0, y1, o0, o1, r) => roundPoly([[y0, o0], [y1, o0], [y1, o1], [y0, o1]], r, 5);
  /** A barrel across the clasp, its rims eased, at (y, o). */
  function barrel(y, o, r, length, x = 0, onArch = true) {
    const e = Math.min(0.12, r / 3), h = length / 2, v = (a, b) => new THREE.Vector2(a, b);
    const rim = (s) => Array.from({ length: 6 }, (_, k) => v(r - e + e * Math.sin(Q * k / 5), s * (h - e + e * Math.cos(Q * k / 5))));
    const g = [[v(0, -h), v(r - e, -h)], rim(-1), [v(r, -h + e), v(r, h - e)], rim(1).reverse(), [v(r - e, h), v(0, h)]].map(q => new THREE.LatheGeometry(q, 36));
    return g.map(q => q.rotateZ(-Q).translate(x, y, o + (onArch ? arch(y) : 0)));
  }
  /** A hinge: knuckles side by side with air between them, on a thinner pin. */
  function hinge(y, o, r, length, parts = [0.24, 0.52, 0.24], air = 0.14) {
    const g = [barrel(y, o, r * 0.62, length + 0.16)];
    let x = -length / 2;
    for (const f of parts) { const w = f * length; g.push(barrel(y, o, r, w - air, x + w / 2)); x += w; }
    return g;
  }

  /** A screw's end facing +z at the origin: { steel, dark }. Slotted head, or the plain end of the shank. */
  function screwEnd(slotted) {
    if (!slotted) return { steel: [bevelPlate(arc(0, 0, C.headR * 0.8, 0, Math.PI * 2, 36, true), -0.2, 0.05, 0.05)], dark: [bevelPlate(arc(0, 0, C.headR * 0.8 + 0.06, 0, Math.PI * 2, 36, true), -0.2, 0.02)] };
    const half = C.headR * 0.15, a0 = Math.asin(half / C.headR), h = arc(0, 0, C.headR, a0, Math.PI - a0, 18);
    const g = [h, h.map(([x, y]) => [-x, -y])].map(p => bevelPlate(p, -0.2, 0.05, 0.05).rotateZ(0.6));
    return { steel: g, dark: [bevelPlate(arc(0, 0, C.headR + 0.06, 0, Math.PI * 2, 36, true), -0.2, 0.02)] };
  }

  /**
   * A blade's flat flanks with their normals leaned as if the edges were rolled a little, up and down and along the length.
   * Truly flat, each flank mirrors one spot of the room and is one flat tone from end to end.
   */
  function eased(caps, along = 0.09, across = 0.3) {
    for (const g of caps) {
      const p = g.attributes.position, n = g.attributes.normal;
      let y0 = Infinity, y1 = -Infinity, o0 = Infinity, o1 = -Infinity;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i), o = p.getZ(i) - arch(y); y0 = Math.min(y0, y); y1 = Math.max(y1, y); o0 = Math.min(o0, o); o1 = Math.max(o1, o); }
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), a = along * (2 * (y - y0) / (y1 - y0) - 1), b = across * (2 * (p.getZ(i) - arch(y) - o0) / (o1 - o0) - 1), l = Math.hypot(1, a, b);
        n.setXYZ(i, Math.sign(n.getX(i)) / l, a / l, b / l);
      }
    }
    return caps;
  }

  async function buildClasp({ M, F, report }) {
    const group = new THREE.Group();
    group.name = 'clasp';
    // the joints at the clasp's two ends turn by different amounts (band.js): turnAt(1) at 12 o'clock, turnAt(-1) at 6
    const { halves, tilt } = solveBand(), L = halves[0], ends = halves.map(h => Math.abs(h.turns[h.turns.length - 1])), turnAt = (sg) => ends[sg > 0 ? 0 : 1];
    const rows = rowsAt(BAND.widthClasp), centre = rows[1];
    const SZ = linkSizes(OYSTER, { length: BAND.pitch, thickness: 2 * R, width: rows[0].x1 - rows[0].x0 });

    const brushed = [], edges = [], polished = [], links = [], satin = [], dark = [], shade = [], held = [];

    for (const lid of buildCover()) { brushed.push(lid.face); edges.push(lid.edge); shade.push(...lid.inside); }
    // a dark sill under the split, or the blades would shine up through it. It stays above the cover's lower edge, on a
    // steel tray with a steel wall at each end, so that no black shows under the edge or past the fold when the watch is tipped
    { const p = across(rect(-10.3, -7.1, C.rim + 0.12, C.ceiling - 0.02, 0.02), 14.5, 0, 0.02); dark.push(p.skin, ...p.caps); }
    { const p = across(rect(-10.4, -7.0, C.rim, C.rim + 0.11, 0.02), 14.6, 0, 0.02); shade.push(...[p.skin, ...p.caps].map(g => tint(g, 0.7))); }
    for (const y of [-10.42, -7.08]) { const p = across(rect(y, y + 0.1, C.rim, C.ceiling - 0.01, 0.02), 14.6, 0, 0.02); shade.push(...[p.skin, ...p.caps].map(g => tint(g, 0.7))); }

    // --- the knuckles: rounds about the last screws, as a link's outer bars are. Their tops and undersides leave the
    // rounds along the bisector of the last joint and follow the curve the band would take straight across to the other screw.
    const line = knuckleLink({ pitch: 2 * PIN, r: R, gap: BAND.endGap, bendA: ends[0], bendB: ends[1] });
    const fromEnd = (f, sg, u) => f(sg > 0 ? u : 2 * PIN - u);   // the line's top or underside, u from the screw at that end
    const inU = PIN - C.noseIn;
    const along = (u0, i) => (i === 10 ? inU : u0 + (inU - 1.25 - u0) * i / 9);   // room for the rounded corner at the end
    const noseProfile = (sg) => {
      const a = turnAt(sg) / 2, nose = [];
      for (let i = 0; i <= 10; i++) { const u = along(R * Math.sin(a), i); nose.push([u, fromEnd(line.under, sg, u), i === 10 ? 1.0 : 0]); }
      for (let i = 10; i >= 0; i--) { const u = along(-R * Math.sin(a), i); nose.push([u, fromEnd(line.top, sg, u), i === 10 ? 0.8 : 0]); }
      for (let i = 1; i < 28; i++) { const t = Q + a + Math.PI * i / 28; nose.push([R * Math.cos(t), R * Math.sin(t), 0]); }
      return densify(roundCorners(nose), 0.4);
    };
    for (const sg of [-1, 1]) {
      // u runs from the screw towards the seam, so y = sg * (PIN - u); the +y end is turned over and read backwards
      const prof = noseProfile(sg).map(([u, o]) => [sg * (PIN - u), o]);
      if (sg > 0) prof.reverse();
      for (const r of rows.filter(q => q.outer)) {
        const out = Math.sign(r.x0 + r.x1), bright = sideBright(SZ.edge, SZ.dome, { n: 6, rings: 4 }), hair = sideHair(SZ.hair);
        const g = piece(prof, prof.map(() => 1), () => r.x0, () => r.x1, {
          a: out < 0 ? bright : hair, b: out > 0 ? bright : hair, nTop: 4,
          crown: out < 0 ? [SZ.crownOuter, 0.02] : [0.02, SZ.crownOuter], uRef: [sg * PIN, R, sg * PIN],
        });
        // the side faces take the normals of one shallow dome; averaged round the long profile they showed a fan of light
        g.polished.forEach((q, side) => {
          const kinds = g.G.kinds, w = kinds.length, sx = side ? 1 : -1, qp = q.attributes.position, qn = q.attributes.normal, nc = qp.count / g.G.rows;
          for (let k = 0; k < qp.count; k++) {
            const j = side ? w - nc + k % nc : k % nc;
            if (!kinds[j].cap) continue;
            const lean = 2 * SZ.dome / (R * R), ny = lean * (qp.getY(k) - sg * (PIN - inU / 2)), nz = lean * qp.getZ(k), l = Math.hypot(1, ny, nz);
            qn.setXYZ(k, sx / l, ny / l, nz / l);
          }
        });
        brushed.push(g.skin); links.push(g.polished);
        // slotted heads as on the bracelet: 9 o'clock on the 12 o'clock half (+x here, -X in the watch), 3 o'clock on the other; plain ends opposite
        const x = (out < 0 ? r.x0 : r.x1) + out * g.faceAt(out, sg * PIN, 0), s = screwEnd(out * sg > 0);
        for (const [k, list] of [['steel', links], ['dark', dark]]) held.push(...s[k].map((q) => { q.rotateY(out * Q).translate(x, sg * PIN, 0); list.push(q); return q; }));
      }
      // the bar that ties the two knuckles together stops short of the round of the link's centre bar, and a thin shelf
      // under it closes the gap between them to the light
      const slab = (y0, y1, o0, o1, r) => across(rect(...(sg > 0 ? [y0, y1] : [-y1, -y0]), o0, o1, r), 9.3, 0, 0.1, false);
      for (const p of [slab(13.35, 14.86, -1.42, 1.0, 0.2), slab(14.3, 15.3, -1.52, -1.32, 0.08)]) satin.push(p.skin, ...p.caps);
      // shaded steel where it faces out through the slot beside the link: bright it would shine like daylight, and black it
      // drew a line under the hinge when the watch was tipped
      const shaded = (y0, y1, o0, o1) => { const p = across(rect(...(sg > 0 ? [y0, y1] : [-y1, -y0]), o0, o1, 0.02), 9.24, 0, 0.02, false); shade.push(...[p.skin, ...p.caps].map(g => tint(g, 0.5))); };
      shaded(13.6, 14.89, -1.2, 1.04); shaded(14.6, 15.28, -1.4, -1.28);
      const rod = barrel(sg * PIN, 0, C.pinR, 2 * 8.0, 0, false);
      // a dark washer in each hairline between the rows, or daylight shows through it
      const washers = [-1, 1].map(s => barrel(sg * PIN, 0, 1.25, 0.04, s * (centre.x1 + BAND.rowGap / 2), false));
      dark.push(rod, washers); held.push(...rod, ...washers.flat());
    }

    // --- the wrist side (all estimate) ---
    const A = C.blade1, B = C.blade2;
    for (const b of [A, B]) { const p = across(rect(b.y0, b.y1, b.o0, b.o1, 0.2), b.w, 0, 0.14); satin.push(p.skin); polished.push(eased(p.caps)); }
    // the hollow between the blades and under the lid is filled by a brushed steel core, a little shaded, which stops the
    // page showing through it and takes the light where a tipped view looks in
    { const p = across(rect(-10.3, 8.6, -0.7, C.ceiling - 0.04, 0.1), 8.6, 0, 0.05); shade.push(...[p.skin, ...p.caps].map(g => tint(g, 0.62))); }
    const oLink = -1.12, yLink = [9.2, 13.0];
    polished.push(
      hinge(A.y1 + 0.1, 0.25, 0.62, 13.6),                    // cover to middle blade, at the 12 o'clock end
      hinge(A.y0, -0.52, 0.76, 11.6, [0.2, 0.6, 0.2]),        // the fold between the two blades
      hinge(yLink[0], oLink, 0.45, 11.6, [0.16, 0.68, 0.16]), // inner blade to Easylink
      hinge(yLink[1], oLink, 0.45, 11.6, [0.16, 0.68, 0.16]), // Easylink to the 12 o'clock knuckles
    );
    // the Easylink: two arms on the outer knuckles of its hinges, joined by a thin bridge
    for (const s of [-1, 1]) { const p = across(rect(yLink[0], yLink[1], oLink - 0.36, oLink + 0.36, 0.2), 1.5, s * 4.88); satin.push(p.skin); polished.push(eased(p.caps)); }
    { const p = across(rect(yLink[0] + 1.0, yLink[1] - 0.95, oLink - 0.18, oLink + 0.18, 0.12), 8.6); satin.push(p.skin, ...p.caps); }
    // the catch: two ears under the cover hold a pin, and a hook at the end of the inner blade reaches up behind it
    for (const s of [-1, 1]) { const p = across(roundPoly([[-13.1, C.ceiling + 0.2, 0.1], [-12.9, -0.45, 0.4], [-12.0, -0.45, 0.4], [-11.8, C.ceiling + 0.2, 0.1]], 0.1, 5), 0.8, s * 6.75, 0.06); satin.push(p.skin, ...p.caps); }
    polished.push(barrel(-12.4, -0.02, 0.3, 14.1));
    { const p = across(roundPoly([[-10.9, -1.5, 0.05], [-13.05, -1.5, 0.3], [-13.12, 0.42, 0.12], [-12.45, 0.42, 0.12], [-12.8, 0.05, 0.1], [-12.8, -0.95, 0.2], [-10.9, -0.95, 0.05]], 0.1, 5), 5.4, 0, 0.08); satin.push(p.skin); polished.push(eased(p.caps)); }

    // --- into the watch, with the checks: nothing of the clasp but its screws may be where the last link goes, the cover
    // may stand no more than 0.9 over the links' line and nothing more than 1.05 under it (the coronet apart).
    const m = 0.05;
    const lineAt = (y, f) => { const u = PIN - Math.abs(y), sg = Math.sign(y) || 1; return Math.abs(u) < R ? (f === line.top ? R : -R) + Math.max(0, u) * Math.tan(turnAt(sg) / 2) : fromEnd(f, sg, u); };
    let tris = 0, over = -Infinity, under = -Infinity, trespass = 0, nan = 0;
    const skip = new Set(held);
    const coronet = buildCoronet();
    const parts = [
      ['clasp brushed', M.brushedAO, brushed], ['clasp cover edges', F.coverEdge, edges], ['clasp polished', F.claspEdge, polished], ['clasp knuckles', M.polishedAO, links], ['clasp coronet', M.polishedAO, coronet],
      ['clasp blades', F.claspBlade, satin], ['clasp inside', F.coverInside, shade], ['clasp dark', M.gasket, dark],
    ];
    for (const [name, mat, list] of parts) {
      for (const g of list.flat(Infinity)) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = Math.abs(p.getX(i)), y = p.getY(i), o = p.getZ(i);
          if (!Number.isFinite(x + y + o)) nan++;
          if (skip.has(g)) continue;
          if (list !== coronet && Math.abs(y) < PIN) { over = Math.max(over, o - lineAt(y, line.top)); under = Math.max(under, lineAt(y, line.under) - o); }
          const u = Math.abs(y) - PIN, c = Math.cos(turnAt(y)), s = Math.sin(turnAt(y)), al = u * c - o * s, b = u * s + o * c;    // along the last link, away from the seam, and across it
          if (x < centre.x1 && (Math.hypot(u, o) < R + m || (al > 0 && Math.abs(b) < R + m))) trespass++;
          else if (x > rows[2].x0 && x < rows[2].x1 && al > R + BAND.endGap - m && Math.abs(b) < R + m) trespass++;
        }
      }
      const g = join(list);
      tris += g.attributes.position.count / 3;
      const mesh = new THREE.Mesh(g.rotateY(Math.PI).rotateX(tilt).translate(0, L.seam[0], L.seam[1]), mat);
      mesh.name = name; mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    if (report) {
      report.clasp = { triangles: tris, meshes: parts.length, cover: [2 * (C.half + C.bulge), 2 * C.end + C.lip].map(v => +v.toFixed(2)), overLinks: +over.toFixed(3), underLinks: +under.toFixed(3), trespass, opens: 'at the split' };
      const warn = (t) => report.warnings && report.warnings.push(`clasp: ${t}`);
      // the clasp's two screws, set in place, have to be the last screws of the two halves
      halves.forEach((h, k) => {
        const end = h.pins[h.pins.length - 1], sg = k ? -1 : 1;
        const off = Math.hypot(L.seam[0] + sg * PIN * Math.cos(tilt) - sg * end[0], L.seam[1] + sg * PIN * Math.sin(tilt) - end[1]);
        if (off > 1e-6) warn(`the ${k ? 6 : 12} o'clock half misses the clasp by ${off.toFixed(4)} mm`);
      });
      if (nan) warn(`${nan} points are not numbers`);
      if (trespass) warn(`${trespass} points sit where the last link goes`);
      if (over > 0.9) warn(`the cover stands ${over.toFixed(2)} over the links' line`);
      if (under > 1.05) warn(`it reaches ${under.toFixed(2)} under the links' line`);
    }
    return { group };
  }

  return { CLASP, buildClasp };
};
