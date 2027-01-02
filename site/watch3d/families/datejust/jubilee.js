// The Jubilee bracelet of the Datejust 41: eleven links above, eight below and the two end links. jubilee-clasp.js takes over at
// each half's last pin. Loads in node with no M, no F and no renderer.
// A link is five pieces in two sets: rows 1, 3 and 5 side by side, rows 2 and 4 half a link further on, and one pin through all
// five at every half pitch. So the chain turns twice in a link. Segment k lies between pins k and k + 1: the even ones are
// rows 2 and 4, the odd ones rows 1, 3 and 5. The end link holds pin 0 in rows 1, 3 and 5, and so does the clasp the last one.
// Seen from the side every piece, wide or narrow, is the same half round on a flat underside [S]. Two of a row all but
// touch at their feet, with a deep V above. What looks like a pin in the V on the maker's front picture is one flank mirrored in the
// other. Outer rows: brushed along the band, the bracelet's two sides polished. Inner rows: polished, brushed toward the wrist.
// Frames: a segment is built about its first pin, +Y along the band, +Z away from the wrist, then set in the watch's axes and merged
// by finish. The 6 o'clock half is turned half round, not mirrored, so no face is flipped.
// Pictures: S a side view of a 126333, F the maker's front of the 126300-0006, R a dealer's 126334 laid along a ruler, C two dealers' closed
// clasps (126300, 126334). Every figure was read off them: jubilee-measures.md beside the brief.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea } from '../../kit/geo.js';
import { occl, piece, placed, polyGap, roundCorners, sideBright, sideHair, smooth } from '../../kit/link.js';
import { inMetal } from './finish.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, lugUnder } = size;

  const DEG = Math.PI / 180;

  /** The Jubilee's own figures, mm. */
  const JUB = size.own('jubilee', 'JUB', {
    pitch: 2.85,           // [R] S: pin to pin; a link is two of them, 5.7
    links: [11, 8],        // outer links between the end link and the clasp, 12 and 6 o'clock halves. [R] R has 12 and 8; OUR CHOICE is one less above, taken out for the wrist
    radius: 2.77,          // [R] S: the half round (six outlines, 2.68 to 2.81)
    rise: 0.10,            // [R] S: its centre over the flat underside
    corner: 0.35,          // [R] S: the two lower corners
    pinUp: 0.85,           // [E] the pins over the underside: at S's turns the undersides are then 5.54 apart (5.51 measured)
    endRound: [21.0, 0.68],    // [R] S: centre of the end link's round, (|y|, z)...
    endLean: 37 * DEG,         // [R] S: ...and how far it leans down
    heading0: -40 * DEG,   // [R] S: the first bead (rows 2 and 4); the first link lies at 46, the second at 56
    claspEnds: [11.2, 16.55],  // [R] C: the clasp's own pins from its middle, toward 12 (two inside the cover's end) and toward 6
    claspBow: 12 * DEG,    // [E] the clasp is one stiff curve: each end leans this much from the line between its pins
    claspLean: 2 * DEG,    // [E] and it lies this near to level under the wrist, its 12 o'clock end the lower: that half has three links more
    minTurn: 1.5 * DEG, maxTurn: 11 * DEG,    // of one joint: two pieces of a row touch at 14
    widthLug: 20.94,       // the end link: 0.03 clear of each lug
    half0: 10.51, taper: 0.0935,   // [R] F: half the width at pin 0 and its fall for every mm: straight, 0.53 a link
    half1: 7.76,           // [R] F, C: half the width at the clasp, reached after some 30 mm
    inner: 8.83,           // [R] F: the three inner rows together, the same all the way
    rowGap: 0.05,          // [E] clearance between rows
  });
  const P = JUB.pitch, R = JUB.radius, UP = JUB.pinUp, MID = JUB.rise - UP;     // MID: height of the round's centre over the pin line
  const EDGE = 0.10, HAIR = 0.06, DOME = 0.01;      // [R] S: the bright edge of a polished side; [E] edges beside a hairline; fall of a side's light
  const RIM = 0.25, BURY = 0.3, INK = 0.06;    // the fillers stop this far inside the bracelet's sides, run this far into steel; their grey
  const FOOT = 0.42 - UP;                      // where two pieces of a row come nearest: the dark lies there, not higher, or it shows as a bar
  const ROWS_OF = [[1, 3], [0, 2, 4]];
  // Slotted heads on one side of the links that come apart, the pins' plain ends on the other [C]: the last five above and four below.
  const LOOSE = size.own('jubilee', 'LOOSE', [5, 4]), HEAD_SIDE = -1, HEAD_R = 0.70, PIN_END_R = 0.57;

  const pinsOf = (h) => 2 * JUB.links[h] + 1;

  /** Half the bracelet's width s mm along the chain from pin 0: straight, then eased into the clasp's width. */
  function halfWidth(s) {
    const e = 0.15, d = JUB.half0 - JUB.taper * s - JUB.half1;
    return JUB.half1 + (d + Math.sqrt(d * d + e * e)) / 2;
  }

  /** The five rows at half width w: [{ x0, x1 }], left to right. */
  function rowsAt(w) {
    const g = JUB.rowGap / 2, a = JUB.inner / 2, b = JUB.inner / 6, x = [-w, -a, -b, b, a, w];
    return x.slice(0, 5).map((v, i) => ({ x0: v + (i ? g : 0), x1: x[i + 1] - (i < 4 ? g : 0) }));
  }

  /** Pin 0: the far pin of the end link's round, in the upper half's (y, z). */
  function firstPin() {
    const c = Math.cos(JUB.endLean), s = Math.sin(JUB.endLean), [y, z] = JUB.endRound;
    return [y + P / 2 * c - MID * s, z - P / 2 * s - MID * c];
  }

  function solveLinear(A, b) {
    const n = b.length, m = A.map((row, i) => [...row, b[i]]);
    for (let i = 0; i < n; i++) {
      let best = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[best][i])) best = j;
      [m[i], m[best]] = [m[best], m[i]];
      for (let j = i + 1; j < n; j++) { const f = m[j][i] / m[i][i]; if (f) for (let k = i; k <= n; k++) m[j][k] -= f * m[i][k]; }
    }
    const x = Array(n);
    for (let i = n - 1; i >= 0; i--) { let v = m[i][n]; for (let k = i + 1; k < n; k++) v -= m[i][k] * x[k]; x[i] = v / m[i][i]; }
    return x;
  }

  /**
   * Close the loop, as band.js does for the Oyster: one chain is walked from the upper pin 0 over the stiff clasp to the lower pin 0. Of
   * all the ways to close it this takes the one whose joints change least from one to the next, each between minTurn and maxTurn (damped
   * least squares, the closing conditions weighted up in rounds, then met exactly). Returns { halves, tilt, failures, summary }; a half is
   * { pins, heading, turns, seam, headHeading }, the lower one in its own frame, turned half round about Z.
   */
  function solveJubilee(o = JUB) {
    const p0 = firstPin(), nu = pinsOf(0), nl = pinsOf(1), n = nu + nl, end = -2 * Math.PI - o.heading0, long = o.claspEnds[0] + o.claspEnds[1];
    const step = (p, th, d) => [p[0] + d * Math.cos(th), p[1] + d * Math.sin(th)];
    const walk = (t) => {
      let th = o.heading0, p = p0;
      for (let k = 0; k < nu; k++) { p = step(p, th, P); th -= t[k]; }
      const clasp = th -= o.claspBow;
      p = step(p, th, long);
      th -= o.claspBow;
      for (let k = nu; k < n; k++) { th -= t[k]; p = step(p, th, P); }
      return { p, th, clasp };
    };
    const miss = (t) => { const w = walk(t); return [w.p[0] + p0[0], w.p[1] - p0[1], 20 * (w.th - end), 20 * (w.clasp + Math.PI + o.claspLean)]; };
    const mean = (o.heading0 - end - 2 * o.claspBow) / n, sum = (v) => v.reduce((q, x) => q + x * x, 0);
    const slopes = (f, t, at) => t.map((_, i) => f(t.map((v, j) => (j === i ? v + 1e-6 : v))).map((v, k) => (v - at[k]) / 1e-6));
    const dot = (u, v) => u.reduce((q, x, k) => q + x * v[k], 0);
    let t = Array(n).fill(mean);
    for (const weight of [0.02, 0.1, 0.5, 3, 20, 100]) {
      const cost = (q) => [
        ...miss(q).map(v => v * weight), ...q.slice(1).map((v, i) => (i === nu - 1 ? 0 : 10 * (v - q[i]))), ...q.map(v => 1.5 * (v - mean)),
        ...q.map(v => 300 * Math.max(0, o.minTurn - v)), ...q.map(v => 300 * Math.max(0, v - o.maxTurn)),
      ];
      let damp = 0.01, now = cost(t);
      for (let round = 0; round < 200 && damp < 1e8; round++) {
        const J = slopes(cost, t, now), A = J.map((u, i) => J.map((v, j) => dot(u, v) * (i === j ? 1 + damp : 1) + (i === j ? damp : 0)));
        const d = solveLinear(A, J.map(u => -dot(u, now))), next = t.map((v, i) => v + d[i]), then = cost(next), gain = sum(now) - sum(then);
        if (gain > 0) { t = next; now = then; damp = Math.max(damp / 4, 1e-9); if (gain < 1e-12 * sum(now)) break; } else damp *= 5;
      }
    }
    for (let round = 0; round < 4; round++) {     // the smallest change that closes it exactly
      const c = miss(t), J = slopes(miss, t, c), A = c.map((_, a) => c.map((__, b) => J.reduce((q, u) => q + u[a] * u[b], 0)));
      const y = solveLinear(A, c.map(v => -v));
      t = t.map((v, i) => v + dot(J[i], y));
    }
    const half = (turns, own) => {
      const pins = [p0.slice()], heading = [];
      let th = o.heading0;
      for (const v of turns) { heading.push(th); pins.push(step(pins[pins.length - 1], th, P)); th -= v; }
      th -= o.claspBow;
      return { pins, heading, turns, headHeading: th, seam: step(pins[turns.length], th, own) };
    };
    const halves = [half(t.slice(0, nu), o.claspEnds[0]), half(t.slice(nu).reverse(), o.claspEnds[1])], tilt = walk(t).clasp + Math.PI;

    const failures = [], [a, b] = halves, names = ['12', '6'];
    const gap = Math.hypot(a.seam[0] + b.seam[0], a.seam[1] - b.seam[1]);
    if (!(gap < 0.01)) failures.push(`the two halves miss each other in the clasp by ${gap.toFixed(4)} mm`);
    if (!(Math.abs(a.headHeading + Math.PI - tilt) < 1e-6 && Math.abs(b.headHeading + Math.PI + tilt) < 1e-6)) failures.push('the clasp is not straight');
    halves.forEach((L, h) => {
      L.turns.forEach((v, k) => { if (!(v >= o.minTurn - 0.05 * DEG && v <= o.maxTurn + 0.05 * DEG)) failures.push(`joint ${k + 1} of the ${names[h]} o'clock half turns ${(v / DEG).toFixed(1)} deg`); });
      L.pins.forEach((p, k) => {
        if (k > 2 && p[1] + 2 > D.backZ && Math.abs(p[0]) < D.backRingR) failures.push(`pin ${k} of the ${names[h]} o'clock half sits inside the case back`);
      });
    });
    const summary = {
      failures, pin0: p0.map(v => +v.toFixed(3)), seam: a.seam.map(v => +v.toFixed(3)), pins: n + 2,
      links: o.links[0] + o.links[1], linksUpper: o.links[0], linksLower: o.links[1], linkLength: 2 * P,
      length: +(n * P + long).toFixed(1), turnsDeg: halves.map(L => L.turns.map(v => +(v / DEG).toFixed(1))),
      maxTurnDeg: +(Math.max(...t) / DEG).toFixed(1), claspLeanDeg: +(-tilt / DEG).toFixed(1),
      widthAtLug: o.widthLug, widthAtClasp: +(2 * halfWidth(nl * P)).toFixed(2),
      lastPins: halves.map(L => L.pins[L.pins.length - 1].map(v => +v.toFixed(3))), widest: halves.map(L => +Math.max(...L.pins.map(p => p[0])).toFixed(2)),
    };
    return { halves, tilt, failures, summary };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Profiles, anticlockwise [y, z]

  const arc = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });

  /** The half round of a piece whose pins are at y 0 and P: flat underside, two small corners, one arc of a circle. */
  function pieceProfile() {
    const q = JUB.corner, dz = q - JUB.rise, dy = Math.sqrt((R - q) ** 2 - dz * dz), a = Math.atan2(dz, dy), c = P / 2, z = q - UP;
    return [
      ...arc([c - dy, z], q, Math.PI - a, 1.5 * Math.PI, 4), [c - dy + 0.1, -UP], [c, -UP], [c + dy - 0.1, -UP],
      ...arc([c + dy, z], q, -Math.PI / 2, a, 4), ...arc([c, MID], R, a, Math.PI - a, 30).slice(1, -1),
    ];
  }
  const ROUND = pieceProfile();

  /** Greys along the half round: how much of the room is seen from inside the V. The mirrors draw their own darks, so theirs is lighter. */
  function valley(poly, dull) {
    return poly.map(([y]) => { const w = 2 * (R - Math.abs(y - P / 2)) + 0.2; return dull ? occl(w) * (0.45 + 0.55 * smooth((R - Math.abs(y - P / 2)) / 1.2)) : 0.2 + 0.8 * smooth((w - 0.12) / 0.5); });
  }
  const GREY = { outer: valley(ROUND, true), inner: valley(ROUND, false) };

  /** The underside of the end link [R, S: 0.1 under the lugs' line near the case, 0.35 under it at the end]. */
  const floor = (y) => lugUnder(y) - 0.35 * smooth((y - 16.5) / 6);
  const END_IN = D.wallY - 0.2, END_TOP = D.bezelZ0 - 0.1;       // it runs in to here, inside the case, and stays under the bezel
  // NOT IN DIMS: the end link's other rounds, their centres. The outer rows' second one from its limb on F and the bit that stands over the
  // lug on S; that of rows 2 and 4 from its outline on S.
  const SECOND = size.own('jubilee', 'SECOND', [16.55, 3.0]), BETWEEN = size.own('jubilee', 'BETWEEN', [18.73, 2.62]);
  const SLOT = size.own('jubilee', 'SLOT', { x: 8.1, y0: 19.35, y1: 20.6, deep: 0.8, barR: 0.36, collarR: 0.52 });   // the spring bar's release slots, as bracelet.js has them [C]

  /** The end link's side profiles in the watch's own [y, z]: rows 1, 3 and 5, rows 2 and 4, and the dark core inside all five. */
  function endProfiles() {
    const under = (y1, more = []) => [...Array.from({ length: 9 }, (_, i) => END_IN + (y1 - END_IN) * i / 9).filter(y => more.every(m => Math.abs(m - y) > 0.15)), ...more].sort((a, b) => a - b).map(y => [y, floor(y)]);
    const foot = (c, a) => { while (c[1] + R * Math.sin(a) > floor(c[0] + R * Math.cos(a))) a -= 0.002; return a; };   // where a round meets the floor
    const cut = (c) => Math.asin(Math.min(1, (END_TOP - c[1]) / R));
    const wide = () => {
      const c = JUB.endRound, a0 = foot(c, 0), corner = [c[0] + R * Math.cos(a0), c[1] + R * Math.sin(a0)];
      // the valley: where the two rounds cross, its foot eased
      const dy = c[0] - SECOND[0], dz = c[1] - SECOND[1], d = Math.hypot(dy, dz), h = Math.sqrt(R * R - d * d / 4), v = [(c[0] + SECOND[0]) / 2 - dz / d * h, (c[1] + SECOND[1]) / 2 + dy / d * h];
      const a1 = Math.atan2(v[1] - c[1], v[0] - c[0]), a2 = Math.atan2(v[1] - SECOND[1], v[0] - SECOND[0]), a3 = cut(SECOND);
      const pts = [...under(corner[0] - 0.7, [SLOT.y0, SLOT.y1]), [...corner, JUB.corner, 5], ...arc(c, R, a0 + 0.2, a1 - 0.03, 24), [...v], ...arc(SECOND, R, a2 + 0.03, a3, 10)];
      const y = pts[pts.length - 1][0];
      return [...pts, [(y + END_IN) / 2, END_TOP], [END_IN, END_TOP]];
    };
    const narrow = () => {
      const c = BETWEEN, a0 = -52 * DEG, foot2 = [c[0] + R * Math.cos(a0), c[1] + R * Math.sin(a0)], y = foot2[0] - 0.5;
      return [...under(y - 0.4), [y, floor(y), 0.25, 5], ...arc(c, R, a0, Math.PI / 2, 26), [END_IN, c[1] + R]];
    };
    const clean = (pts) => { const p = roundCorners(pts); return p.filter((q, i) => Math.hypot(q[0] - p[(i + 1) % p.length][0], q[1] - p[(i + 1) % p.length][1]) > 1e-4); };
    return {
      wide: clean(wide()), narrow: clean(narrow()),
      core: [[END_IN + 0.2, floor(END_IN) + 0.4], [18.5, floor(18.5) + 0.4], [20.0, floor(20) + 0.45], [20.0, 0.95], [18.6, 2.2], [END_IN + 0.2, 3.4]],
    };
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

  /** The walls and ends of a convex [y, z] polygon pushed from xa to xb: a dark filler. */
  function filler(poly, xa, xb, grey = INK) {
    const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [];
    for (const f of THREE.ShapeUtils.triangulateShape(q.map(p => new THREE.Vector2(...p)), [])) {
      const [a, b, c] = f.map(i => q[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0, [m, n] = up ? [b, c] : [c, b];
      t.push([xb, ...a], [xb, ...m], [xb, ...n], [xa, ...a], [xa, ...n], [xa, ...m]);
    }
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; t.push([xa, ...a], [xb, ...b], [xb, ...a], [xa, ...a], [xa, ...b], [xb, ...b]); });
    return flat(t, grey);
  }

  const quad = (list, a, b, c, d) => list.push(a, b, c, a, c, d);
  const spot = (r, t, x) => [x, r * Math.cos(t), r * Math.sin(t)];

  /** The end of a pin on the plane x = 0, facing +X: a slotted head (r = HEAD_R) or a plain round, each with a dark line about it. */
  function pinEnd(slotted, turn = 0) {
    const steel = [], dark = [], segs = 32, r = slotted ? HEAD_R : PIN_END_R, top = 0.045, r1 = r - 0.05, half = 0.10;
    if (slotted) {
      const a0 = Math.asin(half / r1), n = segs / 2, c = Math.cos(turn), s = Math.sin(turn), at = (u, v, x) => [x, u * c - v * s, u * s + v * c];
      for (const sg of [1, -1]) {
        const rim = Array.from({ length: n + 1 }, (_, i) => { const a = (sg > 0 ? 0 : Math.PI) + a0 + (Math.PI - 2 * a0) * i / n; return [Math.cos(a), Math.sin(a)]; });
        for (let i = 0; i < n; i++) {
          const on = (k, q, x) => at(q * k[0], q * k[1], x), p = rim[i], q = rim[i + 1];
          steel.push(at(0, sg * half, top), on(p, r1, top), on(q, r1, top));
          quad(steel, on(p, r, 0), on(q, r, 0), on(q, r1, top), on(p, r1, top));
        }
        const wall = (k, q, x) => at(q * k[0], q * k[1], x), p = rim[n], q = rim[0];      // the slot's side
        quad(steel, wall(p, r, 0), wall(q, r, 0), wall(q, r1, top), wall(p, r1, top));
      }
      const l = r - 0.02;
      quad(dark, at(-l, -half, 0.012), at(l, -half, 0.012), at(l, half, 0.012), at(-l, half, 0.012));
    } else for (let i = 0; i < segs; i++) {
      const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
      steel.push([top / 2, 0, 0], spot(r1, a, top / 2), spot(r1, b, top / 2));
      quad(steel, spot(r, a, 0), spot(r, b, 0), spot(r1, b, top / 2), spot(r1, a, top / 2));
    }
    for (let i = 0; i < segs; i++) {
      const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
      quad(dark, spot(r + 0.045, a, 0.008), spot(r + 0.045, b, 0.008), spot(r, b, 0.012), spot(r, a, 0.012));
    }
    return { steel: flat(steel), dark: flat(dark, INK) };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Links

  const bin = () => ({ brushed: [], side: [], inner: [], under: [], dark: [] });
  /** A mark for the bracelet taken apart (apart.js): this only closes the joint to the next piece. */
  const joint = (g) => { g.userData.joint = true; return g; };

  /** The bracelet's own side: one flat face in the light. The kit fans it out from one point, which creases what it mirrors. */
  function plain(side, G, open, edge) {
    const p = side.attributes.position, n = side.attributes.normal, cols = p.count / G.rows, first = open < 0 ? 0 : G.m - cols, e = 0.05;
    side.attributes.color.array.fill(1);
    let y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = 0; k < p.count; k++) { y0 = Math.min(y0, p.getY(k)); y1 = Math.max(y1, p.getY(k)); z0 = Math.min(z0, p.getZ(k)); z1 = Math.max(z1, p.getZ(k)); }
    for (let k = 0; k < p.count; k++) {
      if (!G.kinds[first + k % cols].cap) continue;
      const y = p.getY(k), z = p.getZ(k), v = [open, -open * (edge(y + e) - edge(y - e)) / (2 * e) + DOME * (y - (y0 + y1) / 2), DOME * (z - (z0 + z1) / 2)], l = Math.hypot(...v);
      p.setX(k, edge(y));
      n.setXYZ(k, v[0] / l, v[1] / l, v[2] / l);
    }
  }

  /** Fan a piece's two side faces out from `hub` [y, z], which has to see the whole outline. The kit's own hub, the mean of the outline, does not
   * where two rounds meet in a valley, and the face folds over there. */
  function rehub(sides, G, hub) {
    sides.forEach((side, k) => {
      const p = side.attributes.position, n = side.attributes.normal, cols = p.count / G.rows, first = k ? G.m - cols : 0, at = k ? cols - 1 : 0;
      const old = [p.getY(at), p.getZ(at)];
      for (let i = 0; i < p.count; i++) {
        const q = G.kinds[first + i % cols];
        if (!q.cap) continue;
        const to = (v, a) => (q.g ? hub[a] + (old[a] + (v - old[a]) / q.g - hub[a]) * q.g : hub[a]);
        p.setY(i, to(p.getY(i), 0)); p.setZ(i, to(p.getZ(i), 1));
        n.setXYZ(i, k ? 1 : -1, 0, 0);
      }
    });
  }

  /** One piece of row i, put in `out` by finish. grey: along its profile; down: the direction [y, z] toward the wrist; uRef: see kit/link.js; hub: see rehub. */
  function bar(i, poly, grey, x0, x1, uRef, out, down = [0, -1], hub = null) {
    const open = i === 0 ? -1 : i === 4 ? 1 : 0, bright = sideBright(EDGE, 0, { n: 3, rings: 1 }), hair = sideHair(HAIR);
    const g = piece(poly, grey, x0, x1, { a: open < 0 ? bright : hair, b: open > 0 ? bright : hair, crown: 0.012, nTop: 2, hairGrey: 0.35, uRef, satinUnder: open ? null : down });
    (open ? out.brushed : out.inner).push(...g.skin);
    out.under.push(...g.under);
    if (hub) rehub(g.polished, g.G, hub);
    g.polished.forEach((side, k) => {
      const mine = open === (k ? 1 : -1);
      if (mine) plain(side, g.G, open, k ? x1 : x0);
      (open ? out.side : out.inner).push(side);      // never brushed: the grain would run to a star there
    });
  }

  /** Segment k in its own frame. ends: it shows the end of its first pin on both sides. */
  function segment(k, ends) {
    const s0 = k * P, out = bin(), at = (y) => rowsAt(halfWidth(s0 + y)), uRef = [P / 2, MID + R, s0 + P / 2];
    for (const i of ROWS_OF[k % 2]) bar(i, ROUND, i === 0 || i === 4 ? GREY.outer : GREY.inner, (y) => at(y)[i].x0, (y) => at(y)[i].x1, uRef, out);
    if (ends) for (const to of [-1, 1]) {
      const e = pinEnd(to === HEAD_SIDE, 0.5 + 1.9 * k), seat = (g) => g.rotateZ(to < 0 ? Math.PI : 0).translate(to * halfWidth(s0), 0, 0);
      out.side.push(seat(e.steel)); out.dark.push(seat(e.dark));
    }
    // A dark bar from pin to pin inside all five rows: it shuts the slits between the rows and the foot of the V.
    const w = halfWidth(s0 + P) - RIM;
    out.dark.push(joint(filler([[-0.15, FOOT - 0.06], [P + 0.15, FOOT - 0.06], [P + 0.15, FOOT + 0.06], [-0.15, FOOT + 0.06]], -w, w)));
    // Under the hairline between two outer links it runs on to the bracelet's edge, or light comes through there.
    if (k % 2 === 0) { const y = P / 2, d = 0.5, e = halfWidth(s0 + y + d) - 0.05; out.dark.push(joint(filler([[y - d, FOOT - 0.05], [y + d, FOOT - 0.05], [y + d, FOOT + 0.05], [y - d, FOOT + 0.05]], -e, e))); }
    return out;
  }

  /** Cuts the release slot in a shoulder's underside: the skin's faces outside x = SLOT.x between the slot's two ends are dropped. Returns the hole's rim. */
  function cutSlot(g, cols, sg) {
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
    const at = (i, j) => { const v = i * cols + j; return [pos.getX(v), pos.getY(v), pos.getZ(v)]; }, out = sg > 0 ? cols - 1 : 0, across = [];
    for (let j = js; j !== out + sg; j += sg) across.push(j);
    const back = [...on].reverse(), rim = [...across.map(j => at(on[0], j)), ...on.slice(1).map(i => at(i, out)), ...[...across].reverse().slice(1).map(j => at(back[0], j)), ...back.slice(1, -1).map(i => at(i, js))];
    return rim[0][1] < rim[across.length + on.length - 2][1] === sg > 0 ? rim : rim.reverse();      // anticlockwise from above
  }

  /** The slot's dark pocket, whose walls rise from the hole's own rim, and the end of the spring bar in it. */
  function slotInside(sg, rim, out) {
    const { x, y0, y1, deep } = SLOT, xo = JUB.widthLug / 2 - EDGE / 2, z0 = floor(y0), z1 = floor(y1), zt = Math.max(z0, z1) + deep, t = [];
    const top = rim.map(q => [q[0], q[1], zt]);
    rim.forEach((q, i) => { const k = (i + 1) % rim.length; quad(t, rim[k], q, top[i], top[k]); if (i > 1) t.push(top[0], top[i], top[i - 1]); });
    out.dark.push(flat(t, INK));
    const y = (y0 + y1) / 2, z = (z0 + z1) / 2 + 0.5;
    for (const [r, a, b] of [[SLOT.barR, x - 0.1, xo], [SLOT.collarR, 9.0, 9.35]]) {
      const g = new THREE.CylinderGeometry(r, r, b - a, 16, 1);
      g.rotateZ(-Math.PI / 2).translate(sg * (a + b) / 2, y, z);
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.4), 3));
      out.brushed.push(g);
    }
  }

  function endLink(E) {
    const rows = rowsAt(JUB.widthLug / 2), out = bin(), down = [-0.35, -0.94];
    // Dark in the valley between the two rounds, and down the face toward the first link.
    const deep = (poly, at) => poly.map((p) => Math.min(...at.map(([y, z]) => occl(1.6 * Math.hypot(p[0] - y, p[1] - z)))));
    const far = [JUB.endRound[0] + R * Math.cos(-0.65), JUB.endRound[1] + R * Math.sin(-0.65)];
    const greys = [deep(E.wide, [[19.3, 2.84], far]), deep(E.narrow, [[20.9, 0.9]])];
    rows.forEach((r, i) => {
      const wide = i % 2 === 0, before = out.brushed.length;
      bar(i, wide ? E.wide : E.narrow, greys[i % 2], () => r.x0, () => r.x1, wide ? [21, JUB.endRound[1] + R, -2] : [19, BETWEEN[1] + R, -4], out, down, wide ? [18.4, 1.2] : null);
      if (i === 0 || i === 4) {
        const skin = out.brushed[before];
        slotInside(i ? 1 : -1, cutSlot(skin, skin.attributes.position.count / (E.wide.length + 1), i ? 1 : -1), out);
      }
    });
    const p0 = firstPin(), w = JUB.widthLug / 2;
    out.dark.push(joint(filler(E.core, -D.lugGap / 2 - 0.02, D.lugGap / 2 + 0.02)));       // across the slits to the lugs too
    out.dark.push(joint(filler([[19.6, 0.75], [p0[0], p0[1] + FOOT - 0.06], [p0[0] + 0.1, p0[1] + FOOT + 0.06], [19.6, 0.9]], -w + RIM, w - RIM)));
    return out;
  }

  /** Every piece's outline in the watch's [y, z], half by half: { row set, k, poly }. For the checks here and for tests. */
  function jubileeOutlines({ halves }) {
    const E = endProfiles();
    return halves.map(L => [
      { set: 1, k: -1, poly: E.wide }, { set: 0, k: -2, poly: E.narrow },
      ...L.heading.map((h, k) => ({ set: k % 2, k, poly: placed(ROUND, L.pins[k], h) })),
    ]);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // What the polished rows mirror. A STATED TRICK like those of rooms.js: a room written as a brightness for every direction. On F every round
  // shows a white crown, a black band, a mid grey one, a thin white line and black in the V, from one end of the bracelet to the other. F's bracelet
  // lies flatter than ours, which turns through all of the room, so the bands come round again: each round has its white, black and grey
  // wherever it lies. The halves are lit from different angles on F, so each has its own. [from, to, brightness, softness], in degrees from
  // straight ahead, + toward the clasp; between them it is black.
  const BANDS = size.own('jubilee', 'BANDS', {
    12: [[-150, -118, 1.3, 3], [-80, -52, 1.3, 3], [-34, -8, 0.38, 2], [12, 90, 1.45, 3], [114, 148, 1.35, 3]],
    6: [[-150, -118, 1.3, 3], [-80, 27, 1.45, 3], [58, 80, 0.36, 2], [80, 108, 1.4, 3], [129, 138, 1.2, 2]],
  });
  const f1 = (v) => (v < 0 ? `( - ${(-v).toFixed(2)} )` : v.toFixed(2));
  const INNER = (half) => `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
float room( vec3 d ) {
  float a = degrees( atan( ${half === 12 ? '' : '- '}d.y, d.z ) ), v = 0.03;
  ${BANDS[half].map(([from, to, light, soft]) => `v = mix( v, ${f1(light)}, bar( a, ${f1(from)}, ${f1(to)}, ${f1(soft)} ) );`).join('\n  ')}
  v = mix( v, 0.7, smoothstep( 160.0, 172.0, abs( a ) ) );
  return mix( v, 0.5, 0.5 * smoothstep( 0.8, 0.98, abs( d.x ) ) );
}`;

  function paintRoom(pmrem, glsl) {
    const scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 48, 32);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, toneMapped: false, depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `varying vec3 vDir; ${glsl}\nvoid main() { gl_FragColor = vec4( vec3( 1.0, 0.997, 0.99 ) * room( normalize( vDir ) ), 1.0 ); }`,
    });
    scene.add(new THREE.Mesh(geo, mat));
    const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
    geo.dispose(); mat.dispose();
    return target;
  }

  /** A shared material's copy with what was written into its shader. */
  function copyOf(m, more = {}) {
    const c = m.clone();
    c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
    return Object.assign(c, more);
  }

  // ---------------------------------------------------------------------------------------------------------------

  /** model: the version worn, for its metal. loop: another solved loop in place of solveJubilee()'s, for laying the bracelet over a picture. */
  /** The bracelet piece by piece, from the case out, 12 o'clock half first: { half: 0 | 1, k: -1 for the end link, at: its place in the watch, made(): its shapes by finish, about its own pin, loose: it can be taken out to fit a wrist }.
   *  A link of five rows is two of these, one behind the other on the same pins. */
  function jubileePieces({ halves } = solveJubilee(), E = endProfiles()) {
    return halves.flatMap((L, h) => {
      const turn = new THREE.Matrix4().makeRotationZ(h * Math.PI);
      return [{ half: h, k: -1, at: turn, made: () => endLink(E) }, ...L.heading.map((head, k) => ({
        half: h, k, loose: k >= pinsOf(h) - 2 * LOOSE[h], made: () => segment(k, k % 2 === 1 && k >= pinsOf(h) - 2 * LOOSE[h]),
        at: turn.clone().multiply(new THREE.Matrix4().makeTranslation(0, L.pins[k][0], L.pins[k][1])).multiply(new THREE.Matrix4().makeRotationX(head)),
      }))];
    });
  }

  function buildJubilee({ M, F, renderer, report, model, loop = null } = {}) {
    const band = loop || solveJubilee(), { halves } = band, failures = [...(band.failures || [])];
    const E = endProfiles(), all = { brushed: [], side: [], 'inner 12': [], 'inner 6': [], under: [], dark: [] };

    // No piece may cut into the next of its row, at the angles the loop gives them.
    let near = Infinity;
    jubileeOutlines(band).forEach((list, h) => {
      for (const set of [0, 1]) {
        const row = list.filter(q => q.set === set);
        for (let i = 1; i < row.length; i++) {
          const d = polyGap(row[i - 1].poly, row[i].poly);
          near = Math.min(near, d);
          if (!(d > 0.015)) failures.push(`${h ? 6 : 12} o'clock half: pieces ${row[i - 1].k} and ${row[i].k} are ${d.toFixed(3)} apart`);
        }
      }
    });
    if (halfWidth(P / 2 - R) > D.lugGap / 2 + 0.3 || halfWidth(1.5 * P - R) > D.lugGap / 2 - 0.05) failures.push('the first link is too wide for the lugs');

    for (const { half, at, made } of jubileePieces({ halves }, E)) for (const [key, list] of Object.entries(made())) for (const g of list) all[key === 'inner' ? `inner ${half ? 6 : 12}` : key].push(g.applyMatrix4(at));

    const made = [];
    let inner = [null, null], under = null;
    if (F?.linkTop && M?.brushedAO) {
      const rooms = [null, null];
      if (renderer) {
        const pmrem = new THREE.PMREMGenerator(renderer);
        [12, 6].forEach((half, i) => { rooms[i] = paintRoom(pmrem, INNER(half)); });
        pmrem.dispose();
        made.push(...rooms);
      }
      inner = rooms.map(r => copyOf(F.linkTop, r ? { envMap: r.texture } : {}));
      under = copyOf(M.brushedAO);            // toward the wrist the inner rows are brushed, in their own metal [S]
      under.color.multiply(F.linkTop.color);
      // Gold is a curve in the shader, not a colour: finish.js puts it on whatever stands in linkTop's place. Its other copies go unused.
      const G = inMetal(Object.assign(Object.create(F), { linkTop: under }), model?.material);
      if (G.linkTop !== under) { made.push(under, ...G.made.filter(m => m !== G.linkTop)); under = G.linkTop; }
      made.push(...inner, under);
    }
    const dark = new THREE.MeshStandardMaterial({ color: 0x585858, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, vertexColors: true });
    const finishes = {
      brushed: [M?.brushedAO, 'outer rows, brushed'], side: [F?.linkSide, 'polished sides and screws'], 'inner 12': [inner[0], 'inner rows, 12 o\'clock half'],
      'inner 6': [inner[1], 'inner rows, 6 o\'clock half'], under: [under, 'inner rows, toward the wrist'], dark: [dark, 'joint shadows'],
    };
    const group = new THREE.Group();
    group.name = 'bracelet';
    let triangles = 0;
    for (const [key, list] of Object.entries(all)) {
      const mesh = new THREE.Mesh(merge(list), finishes[key][0] || undefined);
      mesh.name = `bracelet: ${finishes[key][1]}`;
      mesh.castShadow = key !== 'dark'; mesh.receiveShadow = true;
      triangles += mesh.geometry.index.count / 3;
      group.add(mesh);
    }
    if (report) {
      report.bracelet = { ...band.summary, failures, nearest: +near.toFixed(3), triangles, drawCalls: group.children.length };
      (report.warnings ||= []).push(...failures.map(f => `bracelet: ${f}`));
    }
    /** For the watch taken apart (apart.js): the links in pieces, made anew, each shape with the material it wears here. */
    const apart = () => jubileePieces(band, E).map(({ half, k, at, loose, made: shapes }) => ({ half, k, at, loose, shapes: Object.entries(shapes()).flatMap(([key, list]) => list.map((g) => [g, finishes[key === 'inner' ? `inner ${half ? 6 : 12}` : key][0]])) }));
    return { group, apart, dispose() { for (const x of made) x.dispose(); } };
  }

  /** For the loop check (FILE=jubilee.js node tools/watch3d-loopcheck.mjs . datejust-41-126300): the written figures and the build by the kit's names. */

  return { DEG, JUB, pinsOf, halfWidth, rowsAt, solveJubilee, pieceProfile, flat, filler, pinEnd, bar, jubileeOutlines, BANDS, copyOf, buildJubilee, jubileePieces };
};
