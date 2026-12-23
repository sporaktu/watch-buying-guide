// Tudor's T-fit folding clasp, closed, as a function of a band's figures: one rigid body between the last pins of the two halves.
// The Black Bay 58 GMT's three bands close with it: the cover, the end piece, the catch with its shield, the blades and the block under
// them are the same pieces on all, with other figures; only what holds the band at each end differs. The safety catch is at the
// 6 o'clock end. From the outside in:
//   the cover      two brushed rails and a raised centre panel between two grooves, polished flanks, its 12 o'clock end
//                  cut on a slant; under that end what holds the 12 o'clock half
//   the end piece  the same section with a low step round the other pin and a rounded nose; in its middle the catch: a
//                  polished lip and a plate with the shield engraved in it, whose point reaches over the cover's end
//   the inside     the T-fit's H-shaped block, the wide mirror blade (forked, engraved, with a window), the narrow
//                  blade behind it, the fold's barrel. The fold lies under the end of the 12 o'clock half, as on the side-on photograph.
//
//   tfitClasp({ width, thickness, centre, claspOut, arc, halves, ends, figures, shield, panel }) -> buildClasp({ M, F, report })
//     width      over the flanks; thickness: twice the radius of a link's round about its pin; claspOut: the rails' outer face over the pins
//     centre     width of the panel and the catch between the grooves
//     arc        the curve along both pins (claspArc in the GMT's band.js); its span is the clasp's length, pin to pin
//     ends       { kind: 'three', knuckle: [x0, x1], halves: { 12: { L, links }, 6 } }   the outer bars of a three-row bracelet's last links
//                { kind: 'five', knuckle: [x0, x1], middle: half the centre row }        rows 1, 3 and 5 of a five-row one
//                { kind: 'rubber' }                                                      nothing: the strap runs in under cover and lip
//     figures    what differs from CLASP
//     panel      'brushed' or 'polished': the centre panel, and the catch's plate with it
//     shield     the emblem's outline, shield(h, cx, cy, n, inset)
//
// Everything is drawn flat in the clasp's own frame: x across, s along the pin line from the 6 o'clock pin (s = 0) to
// the 12 o'clock one (s = SPAN), o outward from the wrist. `lay` then puts it on band.js's curve; the end piece is
// straight, so it lies on a chord of that curve. Seen from outside, x runs towards 9 o'clock (the watch's -X).
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, insetPoly, lathe, merge, polyArea, rng, roundPoly } from '../../kit/geo.js';
import { densify, piece, roundCorners, sideBright, sideHair } from '../../kit/link.js';
import { placeLink } from '../../kit/knuckle.js';
import { letters } from '../../kit/type.js';

// The figures as the three-row bracelet's clasp has them, mm. [R] read off the side-on
// photograph (91 px/mm enlarged), the maker's bracelet picture (72.5 px/mm enlarged) or the open-clasp photograph; [E] chosen.
export const CLASP = {
  lip: -1.95,          // [R] lower edge of the flanks: they are 4.6 deep
  plate: 0.95,         // [R] thickness of the flank plates
  edge: 0.3,           // [R] polished round between flank and top
  dome: 0.06,          // [E] the flanks stand out this much in their middle, so their reflection moves
  roof: 1.7,           // [E] underside of the cover
  panel: 0.3,          // [E] the centre panel stands this far above the rails
  groove: 0.07,        // [E] width of the grooves beside it
  coverS0: 10.15,      // [R] the cover starts here, 0.25 from the end piece...
  coverLean: 0.27,     // [E] ...its end leaning by this much, so the seam to the straight end piece is even...
  cornerOut: 1.06,     // [R] ...and its outer corner lies this far past the 12 o'clock pin...
  cornerIn: -1.4,      // [R] ...the inner one this far short of it: the slant
  panelS0: 12.7,       // [R]
  endS1: 9.9,          // [R] end piece: from the nose to here, 11.55 in all
  nose: 1.65,          // [R]
  step: 4.0,           // [R] the step in its top...
  low: 1.8,            // [R] ...and the height before it
  lipS0: 1.85, lipS1: 5.4, lipTop: 3.35,    // [R] the catch's lip
  catchS0: 5.6, catchS1: 9.8,               // [R] its plate
  cut: 0.15,           // [R] dark cut between the plate and the polished slope of the cover
  engrave: 0.145,      // [R] width of the engraved line round the shield
  coverPin: 12.7,      // [R] pin through the cover's flanks
  hS0: 1.0, hS1: 8.7, hFace: -2.65,         // [R], from the rubber version's photograph
  wideO: [-2.55, -2.07], slimO: [-2.02, -1.62],  // [E] the two blades
  bladeStraight: 4,    // [E] they run on straight from this far before the 12 o'clock pin, close under the last link
  fold: 7.0,           // [R] the fold lies this far past the 12 o'clock pin (9.4 on the photograph, blade open)
  forkS: 17.3, windowS: [36.2, 40.6], windowHalf: 2.9,   // [R]
  bladeHalf: 5.15, forkHalf: 6.7,           // [R]
  wordsS: 22.2,        // [R] the engraving starts here, 9 long
  shieldWide: 1,       // the catch's shield, across, against the three-row bracelet's
  block: 0,            // the inner blocks beside the last link start this far from the middle; 0: at the catch
};

export function tfitClasp({ width, thickness, centre, claspOut, arc: curve, ends, figures = {}, shield, panel = 'brushed' }) {
  const C = { ...CLASP, top: claspOut, ...figures }, HW = width / 2, PIN_R = thickness / 2, CX = centre / 2;
  const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

  /** Where a point (s, o) and a direction of the flat drawing lie in the watch: on the arc, or on a chord from the 6 o'clock pin. */
  function placer(arc) {
    const half = (arc.y12 - arc.y6) / 2, span = 2 * arc.r * Math.asin(half / arc.r);
    const onArc = (s, o) => {
      const a = (s - span / 2) / arc.r, c = Math.cos(a), k = Math.sin(a);
      return { p: [arc.yc + (arc.r + o) * k, arc.zc - (arc.r + o) * c], es: [c, k], eo: [k, -c] };
    };
    const p0 = onArc(0, 0).p, p1 = onArc(C.endS1, 0).p, l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), es = [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l], eo = [es[1], -es[0]];
    const onChord = (s, o) => ({ p: [p0[0] + s * es[0] + o * eo[0], p0[1] + s * es[1] + o * eo[1]], es, eo });
    const s1 = span - C.bladeStraight, k1 = onArc(s1, 0);
    const blade = (s, o) => (s <= s1 ? onArc(s, o) : { p: [0, 1].map(i => k1.p[i] + (s - s1) * k1.es[i] * (1 + C.wideO[0] / arc.r) + o * k1.eo[i]), es: k1.es, eo: k1.eo });
    return { span, arc: onArc, chord: onChord, blade };
  }

  function lay(g, at) {
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const { p: q, es, eo } = at(p.getY(i), p.getZ(i)), a = n.getY(i), b = n.getZ(i);
      p.setXYZ(i, -p.getX(i), q[0], q[1]);
      n.setXYZ(i, -n.getX(i), a * es[0] + b * eo[0], a * es[1] + b * eo[1]);
    }
    return g;
  }

  function grey(g, v) {
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(v), 3));
    return g;
  }

  const BRIGHT = sideBright(C.edge, C.dome, { n: 5, rings: 4 }), HAIR = sideHair(0.05);
  // Two pieces that must read as one face: the inner one runs LAP under the outer one's edge, SUNK lower, too little to see.
  const BUTT = { r: 0.004, n: 1, rings: 1, dome: 0, bright: false }, LAP = 0.12, SUNK = 0.004;

  /** A side profile of [s, o, radius] across x0..x1. low: points below this height are in shade. Returns { skin, sides }. */
  function bar(pts, x0, x1, { a = HAIR, b = HAIR, low = -9, dim = 0.5, sideGrey = 0.6, nTop = 1, crown = 0, max = 1 } = {}) {
    let poly = roundCorners(pts);
    if (polyArea(poly) < 0) poly.reverse();
    poly = densify(poly, max, 0.05, 0.3);
    const top = poly.reduce((m, p) => (p[1] > m[1] ? p : m));
    const g = piece(poly, poly.map(p => (p[1] < low ? dim : 1)), typeof x0 === 'function' ? x0 : () => x0, typeof x1 === 'function' ? x1 : () => x1,
      { a, b, nTop, crown, hairGrey: sideGrey, uRef: [top[0], top[1], top[0]] });
    // Side faces: their normals are written, not differenced, since a long face's thin triangles leave specks in a mirror.
    if (typeof x0 !== 'function' && typeof x1 !== 'function') for (const q of g.polished) {
      const p = q.attributes.position, n = q.attributes.normal, lo = Math.min(...poly.map(v => v[1])), hi = top[1], half = (hi - lo) / 2;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), side = x <= x0 + 1e-4 ? -1 : x >= x1 - 1e-4 ? 1 : 0;
        if (!side) continue;
        const v = 2 * ((side < 0 ? a : b).dome || 0) / half * (p.getZ(i) - (hi + lo) / 2) / half, l = Math.hypot(1, v);
        n.setXYZ(i, side / l, 0, v / l);
      }
    }
    // A butted edge keeps the flat face's normal and grey right up to its end, so the seam does not show.
    for (const [e, x] of [[a, x0], [b, x1]]) if (e === BUTT) for (const q of g.skin) {
      const p = q.attributes.position, n = q.attributes.normal, c = q.attributes.color;
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < 0.06) {
        const l = Math.hypot(n.getY(i), n.getZ(i)), v = p.getZ(i) < low ? dim : 1;
        if (l > 1e-3) n.setXYZ(i, 0, n.getY(i) / l, n.getZ(i) / l);
        c.setXYZ(i, v, v, v);
      }
    }
    return { skin: g.skin, sides: g.polished };
  }
  const box = (s0, s1, o0, o1, r = 0.12) => [[s0, o0, r], [s1, o0, r], [s1, o1, r], [s0, o1, r]];

  /** A surface between two edge lines A(s) and B(s) -> [x, o], over the stations st, facing `want` ([x, s, o]). */
  function ribbon(A, B, st, want, g = 1, m = 2) {
    const make = (flip) => gridGeo(st.length, m, (i, j, q) => { const a = A(st[i]), b = B(st[i]), t = j / (m - 1); q[0] = a[0] + (b[0] - a[0]) * t; q[1] = st[i]; q[2] = a[1] + (b[1] - a[1]) * t; },
      (i, j, q) => { const a = A(st[i]), b = B(st[i]), t = j / (m - 1); q[0] = st[i] / BRUSH_TILE; q[1] = (a[0] + a[1] + (b[0] + b[1] - a[0] - a[1]) * t) / BRUSH_TILE; }, { flip });
    let r = make(false);
    const n = r.attributes.normal;
    let d = 0;
    for (let i = 0; i < n.count; i++) d += n.getX(i) * want[0] + n.getY(i) * want[1] + n.getZ(i) * want[2];
    if (d < 0) r = make(true);
    return grey(r, g);
  }

  function clip(poly, a, b, c) {
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], dp = a * p[0] + b * p[1] + c, dq = a * q[0] + b * q[1] + c;
      if (dp >= 0) out.push(p);
      if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    return out;
  }

  /** A small flat plate drawn in plan with sunk fields: { face, rim, floors, edges (a darker border round each floor) }. Too short along s to need bending inside. */
  function badge(outer, fields, o0, o1, bevel, sink) {
    const out = { face: [], rim: [], floors: [], edges: [] }, ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);
    const raw = (P, N, idx) => {
      const g = new THREE.BufferGeometry(), U = [];
      for (let i = 0; i < P.length; i += 3) U.push(P[i + 1] / BRUSH_TILE, P[i] / BRUSH_TILE);
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
      return grey(g, 1);
    };
    const cap = (poly, holes, o) => {
      const all = poly.concat(...holes), v = (h) => h.map(p => new THREE.Vector2(p[0], p[1])), idx = [];
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(poly), holes.map(v))) {
        const A = all[a], B = all[b], D = all[c], up = (B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]) > 0;
        idx.push(...(up ? [a, b, c] : [a, c, b]));
      }
      return raw(all.flatMap(p => [p[0], p[1], o]), all.flatMap(() => [0, 0, 1]), idx);
    };
    // walls, each edge on its own so corners stay crisp; along a curve the normals run on
    const wall = (A, a, B, b, k, inward) => {
      const P = [], N = [], idx = [], n = A.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, dx = A[j][0] - A[i][0], dy = A[j][1] - A[i][1], l = Math.hypot(dx, dy) || 1, f = (inward ? -1 : 1) * Math.sqrt(1 - k * k), q = P.length / 3;
        P.push(A[i][0], A[i][1], a, A[j][0], A[j][1], a, B[j][0], B[j][1], b, B[i][0], B[i][1], b);
        const turn = (m) => {
          const a = A[m], b = A[(m + 1) % n], u = b[0] - a[0], v = b[1] - a[1], q2 = Math.hypot(u, v) || 1;
          if ((u * dx + v * dy) / (q2 * l) < 0.85) return [dy / l * f, -dx / l * f, k];
          const mx = dy / l + v / q2, my = -dx / l - u / q2, ml = Math.hypot(mx, my);
          return [mx / ml * f, my / ml * f, k];
        };
        const n0 = turn((i + n - 1) % n), n1 = turn(j);
        N.push(...n0, ...n1, ...n1, ...n0);
        idx.push(...(inward ? [q, q + 2, q + 1, q, q + 3, q + 2] : [q, q + 1, q + 2, q, q + 2, q + 3]));
      }
      return raw(P, N, idx);
    };
    const poly = ccw(outer), top = insetPoly(poly, bevel), hs = fields.map(ccw);
    out.rim.push(wall(poly, o0, poly, o1 - bevel, 0, false), wall(poly, o1 - bevel, top, o1, Math.SQRT1_2, false));
    out.face.push(cap(top, hs, o1));
    for (const h of hs) { out.rim.push(grey(wall(h, o1 - sink, h, o1, 0, true), 0.15)); out.edges.push(cap(h, [], o1 - sink)); out.floors.push(cap(insetPoly(h, 0.045), [], o1 - sink + 0.02)); }
    return out;
  }

  /** emblem.js's shield with a fuller, blunter foot, as the blade's engraving has it [R]. */
  function crest(h, n, inset = 0) {
    const poly = shield(h, 0, 0, n, inset), xs = Math.max(...poly.filter(p => p[1] < 0).map(p => p[0]));
    return poly.map(([x, y]) => (y >= 0 ? [x, y] : [Math.sign(x) * xs * (1 - Math.pow(Math.max(0, 1 - Math.abs(x) / xs), 1.3)), y]));
  }

  // The catch's shield, traced on the maker's bracelet picture (45.05 px/mm) [R]: [x, distance past the plate's straight
  // edge], one half of each line. The plate's outline runs out into the shield's point; the slope is cut to the same line.
  const POINT = [[1.62, 0], [1.52, 0.05], [1.4, 0.24], [1.17, 0.61], [0.98, 0.84], [0.8, 1.02], [0.62, 1.15], [0.43, 1.245], [0.22, 1.31], [0, 1.335]];
  const FOOT = [[1.29, -1.46], [1.32, -1.41], [1.3, -1.13], [1.2, -0.79], [1.055, -0.46], [0.9, -0.17], [0.72, 0.09], [0.54, 0.31], [0.35, 0.49], [0.17, 0.62], [0, 0.69]];

  /** A smooth line through a list of points (Catmull-Rom), n steps between two of them. */
  function through(pts, n = 3) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
      for (let k = 0; k < n; k++) { const u = k / n; out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3))); }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  const mirrored = (half) => half.concat(half.slice(0, -1).reverse().map(([x, s]) => [-x, s]));

  /** The catch plate in plan: { outline, line, fields }, and cutAt(x), where the cover's slope starts behind the cut. */
  function catchPlan(half) {
    const e = C.catchS1, wide = C.shieldWide, put = (poly) => poly.map(([x, s]) => [x * wide, e + s]);
    const point = through(POINT);
    const far = half / wide, outline = put([[far, C.catchS0 - e], [far, 0], ...mirrored(point), [-far, 0], [-far, C.catchS0 - e]]);
    // the engraved line: up one side, along the two dips of the top edge, down the other side
    const arcs = [];
    for (let k = 0; k <= 20; k++) { const u = k / 20, v = 1 - u; arcs.push([1.8 * v * v + 2 * u * v * 0.92, -3.67 * v * v - 2 * u * v * 2.87 - 3.6 * u * u]); }
    const mid = mirrored([[1.83, -0.99], [1.83, -2.3], [1.83, -3.6], ...arcs]), w = C.engrave / 2, L = [], R = [];
    mid.forEach((p, i) => {
      const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]];
      const lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, m = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv], l = Math.hypot(...m) || 1, nx = -m[1] / l, ny = m[0] / l;
      const q = u[0] || u[1] ? u : v, lq = Math.hypot(...q), k = w / Math.max(0.7, Math.abs((-q[1] * nx + q[0] * ny) / lq));
      L.push([p[0] + nx * k, p[1] + ny * k]); R.push([p[0] - nx * k, p[1] - ny * k]);
    });
    const cap = (p, from) => Array.from({ length: 7 }, (_, i) => { const a = from + Math.PI * (i + 1) / 8; return [p[0] + w * Math.cos(a), p[1] + w * Math.sin(a)]; });
    const last = mid[mid.length - 1], ends = [cap(last, 0), cap(mid[0], 0)];
    const join = (from, c) => (Math.hypot(from[0] - c[0][0], from[1] - c[0][1]) < Math.hypot(from[0] - c[6][0], from[1] - c[6][1]) ? c : c.slice().reverse());
    const line = [...L, ...join(L[L.length - 1], ends[0]), ...R.slice().reverse(), ...join(R[0], ends[1])];
    const top = []; for (let k = 0; k <= 8; k++) { const u = k / 8; top.push([0.25 + 1.1 * u, -2.84 + 0.07 * u + 0.07 * 4 * u * (1 - u)]); }
    const window = roundPoly([...top.map(p => [...p, 0.04]), [1.33, -1.91, 0.05], [0.31, -1.91, 0.05]], 0.04, 3);
    const fields = [mirrored(through(FOOT)), window, window.map(([x, s]) => [-x, s])];
    // the cut keeps C.cut from the straight edge and widens a little towards the point, as in the picture [R]
    const edge = point.map((p, i) => {
      const a = point[Math.max(0, i - 1)], b = point[Math.min(point.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, g = C.cut + 0.13 * smooth(p[1] / 1.335);
      return p[0] === 0 ? [0, p[1] + g] : [p[0] + (b[1] - a[1]) / l * g, p[1] - (b[0] - a[0]) / l * g];
    }).sort((p, q) => p[0] - q[0]);
    const cutAt = (x) => {
      const v = Math.abs(x) / wide, i = edge.findIndex(p => p[0] >= v);
      if (i < 0) return e + C.cut;
      if (i === 0) return e + edge[0][1];
      const [p, q] = [edge[i - 1], edge[i]];
      return e + Math.max(C.cut, p[1] + (q[1] - p[1]) * (v - p[0]) / (q[0] - p[0] || 1));
    };
    return { outline, line: put(line), fields: fields.map(put), cutAt };
  }

  /** Fine grain for the blasted fields: a small tile of grey noise. */
  function blasted() {
    const n = 128, d = new Uint8Array(n * n * 4), r = rng(58);
    for (let i = 0; i < n * n; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 205 + 50 * (r() + r() - 1); d[i * 4 + 3] = 255; }
    const x = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
    x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(BRUSH_TILE / 3, BRUSH_TILE / 3);
    x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true;
    return x;
  }

  /** A round pin end lying flush in a flank, both sides. */
  function pinEnds(s, o, r) {
    const steel = [], dark = [];
    for (const k of [1, -1]) {
      const turn = (g) => g.rotateY(k * Math.PI / 2).translate(k * (HW + C.dome), s, o);
      dark.push(turn(grey(lathe([[[r + 0.09, 0.004], [1e-4, 0.004]]], { segs: 28 }), 0.1)));
      steel.push(turn(grey(lathe([[[r, 0], [r - 0.03, 0.04], [r - 0.1, 0.055]], [[r - 0.1, 0.055], [0.16, 0.05]], [[0.16, 0.05], [0.08, 0.025], [1e-4, 0.02]]], { segs: 28 }), 1)));
    }
    return { steel, dark };
  }

  /** TUDOR as engraved: slab capitals 1 tall, drawn here as thick strokes. Each returns its width. */
  const ENGRAVED = {
    T: [0.96, (x) => { x.fillRect(0, 0.87, 0.96, 0.13); x.fillRect(0, 0.68, 0.1, 0.3); x.fillRect(0.86, 0.68, 0.1, 0.3); x.fillRect(0.37, 0, 0.22, 1); x.fillRect(0.2, 0, 0.56, 0.12); }],
    U: [1.06, (x) => {
      x.fillRect(0, 0.88, 0.5, 0.12); x.fillRect(0.68, 0.88, 0.38, 0.12);
      x.beginPath(); x.moveTo(0.14, 0.95); x.lineTo(0.14, 0.36); x.bezierCurveTo(0.14, -0.13, 0.94, -0.13, 0.94, 0.36); x.lineTo(0.94, 0.95); x.lineTo(0.8, 0.95);
      x.lineTo(0.8, 0.36); x.bezierCurveTo(0.8, 0.03, 0.36, 0.03, 0.36, 0.36); x.lineTo(0.36, 0.95); x.closePath(); x.fill();
    }],
    D: [1.0, (x) => {
      x.fillRect(0, 0, 0.5, 0.12); x.fillRect(0, 0.88, 0.5, 0.12); x.fillRect(0.14, 0, 0.22, 1);
      x.beginPath(); x.moveTo(0.4, 0); x.bezierCurveTo(1.2, 0, 1.2, 1, 0.4, 1); x.lineTo(0.4, 0.88); x.bezierCurveTo(0.87, 0.88, 0.87, 0.12, 0.4, 0.12); x.closePath(); x.fill();
    }],
    O: [1.06, (x) => { x.beginPath(); x.ellipse(0.53, 0.5, 0.53, 0.52, 0, 0, 2 * Math.PI); x.ellipse(0.53, 0.5, 0.29, 0.4, 0, 0, 2 * Math.PI); x.fill('evenodd'); }],
    R: [1.06, (x) => {
      x.fillRect(0, 0, 0.5, 0.12); x.fillRect(0, 0.88, 0.5, 0.12); x.fillRect(0.14, 0, 0.22, 1);
      x.beginPath(); x.moveTo(0.4, 0.43); x.bezierCurveTo(1.12, 0.43, 1.12, 1, 0.4, 1); x.lineTo(0.4, 0.88); x.bezierCurveTo(0.82, 0.88, 0.82, 0.55, 0.4, 0.55); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(0.45, 0.5); x.lineTo(0.7, 0.5); x.lineTo(0.94, 0.12); x.lineTo(1.06, 0.12); x.lineTo(1.06, 0); x.lineTo(0.79, 0); x.closePath(); x.fill();
    }],
  };
  const ENGRAVING = { w: 9, s0: C.wordsS, s1: C.wordsS + 9 };     // the patch of blade the canvas covers
  function engraving() {
    const c = document.createElement('canvas'), N = 1024, k = N / ENGRAVING.w;
    c.width = c.height = N;
    const x = c.getContext('2d', { willReadFrequently: true });
    // millimetres from the patch's middle, +Y towards the fork (the top of the letters)
    x.setTransform(k, 0, 0, -k, N / 2, N / 2);
    x.fillStyle = x.strokeStyle = '#fff';
    const h = 2.5, y = 2.5, a = 0.38 * h, t = 0.2, top = y + h / 2;
    x.save();
    x.beginPath(); crest(h, 24).forEach((p, i) => (i ? x.lineTo(p[0], y + p[1]) : x.moveTo(p[0], y + p[1]))); x.closePath(); x.clip();
    x.beginPath(); x.moveTo(a, top); x.quadraticCurveTo(a / 2, top - 0.36, 0, top); x.quadraticCurveTo(-a / 2, top - 0.36, -a, top); x.lineTo(-a, top - 2 * h); x.lineTo(a, top - 2 * h); x.closePath(); x.clip();
    x.lineWidth = 2 * t; x.lineJoin = 'round';
    x.beginPath(); crest(h, 24).forEach((p, i) => (i ? x.lineTo(p[0], y + p[1]) : x.moveTo(p[0], y + p[1]))); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(a, top); x.quadraticCurveTo(a / 2, top - 0.36, 0, top); x.quadraticCurveTo(-a / 2, top - 0.36, -a, top); x.stroke();
    x.fillRect(-a, top - 1.05, 2 * a, t); x.fillRect(-t / 2, top - 1, t, 0.9);
    x.restore();
    const cap = 1.45, gap = 0.1, total = Object.values(ENGRAVED).reduce((v, l) => v + l[0], 0) + 4 * gap;
    x.save(); x.translate(-total * cap / 2, -0.95); x.scale(cap, cap);
    for (const ch of 'TUDOR') { ENGRAVED[ch][1](x); x.translate(ENGRAVED[ch][0] + gap, 0); }
    x.restore();
    x.save(); x.translate(0, -1.95); letters(x, 'GENEVE', 1.02, { weight: 400, fit: 5.6 }); x.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 8;
    return tex;
  }

  return async function buildClasp({ M, F, report }) {
    const group = new THREE.Group(), at = placer(curve), S = at.span;
    group.name = 'clasp';
    const warn = (t) => report.warnings.push(`clasp: ${t}`);
    // buckets: [where, finish, casts] -> geometries
    const bins = {}, put = (where, finish, casts, ...geos) => { const k = `${where}|${finish}|${casts ? 1 : 0}`; (bins[k] ||= []).push(...geos.flat(3)); };
    const both = (where, finish, casts, make) => { for (const k of [1, -1]) { const g = make(k); put(where, finish, casts, g.skin); put(where, 'polished', casts, g.sides); } };
    // a bar on the side k (+1 or -1) from x0 to x1 (both positive), `out` its side away from the middle
    const mirror = (pts, x0, x1, k, inn, out, o = {}) => bar(pts, k > 0 ? x0 : -x1, k > 0 ? x1 : -x0, { ...o, a: k > 0 ? inn : out, b: k > 0 ? out : inn });
    const dark = (where, s0, s1, o0, o1, x0, x1) => { const e = extrude(densify(roundPoly(box(s0, s1, o0, o1, 0), 0), 1.2), x1 - x0, { center: (x0 + x1) / 2, edge: 0.02 }); put(where, 'dark', false, [e.skin, e.capA, e.capB].map(g => grey(g, 0.08))); };

    // --- the cover ---
    const xp = HW - C.plate, sOut = S + C.cornerOut, sIn = S + C.cornerIn;
    const cs0 = C.coverS0 - C.coverLean, slant = (o) => sIn + (o - C.lip) / (C.top - C.lip) * (sOut - sIn);
    both('arc', 'brushed', true, k => mirror([[C.coverS0, C.lip, 0.6], [sIn, C.lip, 0.35], [sOut, C.top, 0.07], [cs0, C.top, 0.16]], xp, HW, k, BUTT, BRIGHT, { low: C.lip + 0.3, dim: 0.85 }));
    both('arc', 'brushed', true, k => mirror([[cs0, C.roof, 0.05], [slant(C.roof), C.roof, 0.05], [sOut - SUNK, C.top - SUNK, 0.07], [cs0 + SUNK, C.top - SUNK, 0.16]], CX + C.groove / 2, xp + LAP, k, HAIR, BUTT, { low: C.roof + 0.1, dim: 0.4 }));
    const tp = C.top + C.panel, pan = bar([[C.panelS0, C.roof, 0.05], [slant(C.roof), C.roof, 0.05], [slant(tp), tp, 0.1], [C.panelS0, tp, 0.12]], -CX + C.groove / 2, CX - C.groove / 2, { a: sideHair(0.09), b: sideHair(0.09), low: C.roof + 0.1, dim: 0.4, nTop: 2 });
    const mid = panel === 'polished' ? 'mirror' : 'brushed';
    put('arc', mid, true, pan.skin); put('arc', 'polished', true, pan.sides);
    // the polished slope behind the catch: a slight cylinder, cut away to the line of the shield's point
    const plan = catchPlan(CX - 0.05), s2 = C.panelS0 + 0.4, fall = (s) => { const u = (s - C.catchS1) / (s2 - C.catchS1); return 2.68 - 0.2 * u - 0.6 * u * u; };
    const xs = []; for (let x = -1.95; x < 1.96; x += 0.075) xs.push(x);
    const across = [-CX - 0.08, -3, ...xs, 3, CX + 0.08], NS = 14;
    const slope = grey(gridGeo(across.length, NS + 1, (i, j, q) => { const s0 = plan.cutAt(across[i]), s = s0 + (s2 - s0) * j / NS; q[0] = across[i]; q[1] = s; q[2] = fall(s); }, (i, j, q) => { q[0] = j / NS; q[1] = across[i] / BRUSH_TILE; }), 1);
    // its normals are those of the cylinder, whatever the edge does
    { const p = slope.attributes.position, n = slope.attributes.normal; for (let i = 0; i < p.count; i++) { const s = p.getY(i), d = (fall(s + 0.01) - fall(s - 0.01)) / 0.02, l = Math.hypot(1, d); n.setXYZ(i, 0, -d / l, 1 / l); const g = 0.62 + 0.38 * smooth((s - C.catchS1) / 1.9); slope.attributes.color.setXYZ(i, g, g, g); } }
    const slopeEdge = grey(gridGeo(across.length, 2, (i, j, q) => { const s = plan.cutAt(across[i]); q[0] = across[i]; q[1] = s; q[2] = j ? fall(s) : 1.5; }, (i, j, q) => { q[0] = across[i]; q[1] = j; }), 0.12);
    put('chord', 'sheen', false, slope); put('chord', 'polished', false, slopeEdge);
    dark('chord', C.catchS1 - 0.25, s2 - 0.2, 1.38, 1.62, -CX - 0.1, CX + 0.1);
    const notch = bar(box(C.coverS0, s2, 0.9, 1.3, 0.05), -CX - 0.1, CX + 0.1, { nTop: 2 });
    put('arc', 'polished', false, notch.skin, notch.sides);
    for (const k of [1, -1]) dark('arc', C.panelS0 - 0.1, slant(2.2) - 0.25, 1.8, 2.4, Math.min(k * (CX - 0.2), k * (CX + 0.2)), Math.max(k * (CX - 0.2), k * (CX + 0.2)));
    // shadow behind the seam to the end piece, and behind the slot under the cover's slanted end
    dark('arc', C.endS1 - 0.6, C.coverS0 + 0.5, -1.1, 1.3, -xp - 0.1, xp + 0.1);
    for (const k of [1, -1]) dark('arc', C.endS1 - 0.6, C.coverS0 + 0.5, 1.2, 2.3, Math.min(k * (CX + 0.1), k * (xp + 0.1)), Math.max(k * (CX + 0.1), k * (xp + 0.1)));

    // --- the end piece ---
    const nose = (r, top, under) => { const p = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 - Math.PI * i / 14, c = Math.cos(a), q = Math.sin(a); p.push([r * c, q * (q > 0 ? top : under), 0]); } return p; };
    const outline = [...nose(C.nose, C.low, 1.9), [C.step, C.low, 0.06], [C.step + 0.04, C.top, 0.14], [C.endS1, C.top, 0.3], [C.endS1, -1.9, 0.55]];
    both('chord', 'brushed', true, k => mirror(outline, xp + 0.07, HW, k, HAIR, BRIGHT, { low: -1.6, dim: 0.85 }));
    // the inner blocks round the pin stay inside the round the last link turns about
    const low = [...nose(PIN_R, PIN_R, 1.2), ...[0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8].map(s => [s, PIN_R + (C.low - PIN_R) * smooth(s / 2.8), 0]), [C.step + 0.3, C.low, 0], [C.step + 0.3, -1.2, 0]];
    both('chord', 'brushed', true, k => mirror(low, (C.block || CX) + 0.04, xp, k, HAIR, HAIR, { low: -1, dim: 0.5 }));
    // the clasp's own piece of a five-row bracelet's centre row, round the pin and in under the catch's lip
    if (ends.kind === 'five') { const g = bar(low, -ends.middle, ends.middle, { a: sideHair(0.12), b: sideHair(0.12), low: -1, dim: 0.5, nTop: 4, crown: 0.02 }); put('chord', 'mirror', true, g.skin); put('chord', 'polished', true, g.sides); }
    both('chord', 'brushed', true, k => mirror([[C.step + 0.02, -1.1, 0.05], [C.endS1, -1.1, 0.05], [C.endS1 - SUNK, C.top - SUNK, 0.3], [C.step + 0.04 + SUNK, C.top - SUNK, 0.14]], CX + 0.04, xp + 0.07 + LAP, k, HAIR, BUTT, { low: -1, dim: 0.5 }));
    dark('chord', -0.3, C.step + 0.3, -1, 1.35, xp - 0.1, xp + 0.2); dark('chord', -0.3, C.step + 0.3, -1, 1.35, -xp - 0.2, -xp + 0.1);
    const floor = bar(box(C.lipS0 - 0.05, C.endS1 + 0.1, -1.05, 1.5), -CX - 0.1, CX + 0.1, { low: 9, dim: 0.3 });
    put('chord', 'brushed', false, floor.skin); put('chord', 'polished', false, floor.sides);

    // --- the safety catch ---
    const xc = CX - 0.05, back = [];      // the lip's back is one gentle curve from end to end
    for (let i = 0; i <= 18; i++) { const s = C.lipS1 - (C.lipS1 - C.lipS0) * i / 18; back.push([s, C.lipTop - 0.34 * ((s - 3.1) / 2.3) ** 2, i === 0 ? 0.18 : i === 18 ? 0.18 : 0]); }
    const lip = bar([[C.lipS0, 1.3, 0.2], [C.lipS1, 1.3, 0.1], ...back], -xc, xc, { a: sideHair(0.14), b: sideHair(0.14), nTop: 8, crown: 0.04, sideGrey: 0.8, max: 0.6 });
    for (const g of lip.skin) { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const v = c.getX(i) * (0.62 + 0.38 * smooth((p.getY(i) - C.lipS0) / 2.8)); c.setXYZ(i, v, v, v); } }
    put('chord', 'sheen', true, lip.skin); put('chord', 'polished', true, lip.sides);
    const catchTop = C.top + C.panel - 0.05, body = bar(box(C.catchS0 + 0.03, C.catchS1 - 0.03, 1.3, catchTop - 0.4, 0.05), -xc + 0.03, xc - 0.03);
    put('chord', 'polished', true, body.skin, body.sides);
    const plate = badge(plan.outline, [plan.line, ...plan.fields], catchTop - 0.55, catchTop, 0.05, 0.1);
    put('chord', mid, true, plate.face); put('chord', 'polished', true, plate.rim);
    put('chord', 'blast', false, plate.floors.map((g, i) => grey(g, i ? 1 : 0.22)), grey(plate.edges[0], 0.22), plate.edges.slice(1).map(g => grey(g, 0.4)));

    // --- the 12 o'clock end: the T-fit's carriage and its two knuckles round the last pin ---
    if (ends.kind !== 'rubber') {
      const kn = [];
      for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + Math.PI * i / 20; kn.push([S + PIN_R * Math.cos(a), PIN_R * Math.sin(a), 0]); }
      kn.push([S - 5.5, PIN_R, 0.1], [S - 5.5, -PIN_R, 0.3]);
      both('arc', 'brushed', false, k => mirror(kn, ...ends.knuckle, k, HAIR, sideHair(0.2), { sideGrey: 0.9 }));
      if (ends.kind === 'five') { const g = bar(kn, -ends.middle, ends.middle, { a: sideHair(0.12), b: sideHair(0.12), nTop: 4, crown: 0.02 }); put('arc', 'mirror', false, g.skin); put('arc', 'polished', false, g.sides); }
    }
    const collar = bar(box(S - 6, S - PIN_R - 0.3, -1.4, 1.4, 0.2), -CX - 0.2, CX + 0.2, { low: 9, dim: 0.45 });
    const track = bar(box(14, S - 5.8, 0.5, C.roof + 0.1, 0.1), -5.6, 5.6, { low: 9, dim: 0.45 });
    put('arc', 'brushed', false, collar.skin, track.skin); put('arc', 'polished', false, collar.sides, track.sides);
    if (ends.kind === 'three') {
    // a dark tongue shuts the slit to the last link's outer bars; it points along that link
    const tongue = (where, s0, half, sign) => {
      const L = ends.halves[half].L, h = L.heading[L.heading.length - 1], e = at[where](s0, 0).es, d = [sign * -Math.cos(h), -Math.sin(h)];   // from the pin into the link
      const f = at[where](s0, 0), ds = d[0] * e[0] + d[1] * e[1], dO = d[0] * f.eo[0] + d[1] * f.eo[1];
      const pt = (u, v) => [s0 + ds * u - dO * v, dO * u + ds * v];
      const poly = densify([pt(1.0, -0.4), pt(2.1, -0.4), pt(2.1, 0.4), pt(1.0, 0.4)], 1);
      for (const k of [1, -1]) { const g = extrude(poly, 2.9, { center: k * 6.15, edge: 0.02 }); put(where, 'dark', false, [g.skin, g.capA, g.capB].map(q => grey(q, 0.08))); }
      return { ds, dO };
    };
    const t12 = tongue('arc', S, 12, 1), t6 = tongue('chord', 0, 6, -1);
    if (t12.ds < 0.8 || t6.ds > -0.8) warn('a last link does not lead away from the clasp');
    }
    if (ends.kind !== 'rubber') for (const [where, s] of [['arc', S], ['chord', 0]]) {
      put(where, 'dark', false, grey(new THREE.CylinderGeometry(0.42, 0.42, 2 * ends.knuckle[1] - 0.3, 16).rotateZ(Math.PI / 2).translate(0, s, 0), 0.4));
    }
    for (const [where, s] of [['chord', 0], ['arc', C.coverPin]]) { const p = pinEnds(s, 0, 0.42); put(where, 'polished', false, p.steel); put(where, 'dark', false, p.dark); }

    // --- the inside: the H-shaped block ---
    const hSide = [[C.hS0 + 0.5, C.hFace, 0.15], [6.9, C.hFace, 0.06], [7.0, C.hFace + 0.14, 0.05], [C.hS1, C.hFace + 0.2, 0.45], [C.hS1, -1.15, 0.1], [C.hS0, -1.15, 0.1]];
    for (const k of [1, -1]) { const g = mirror(hSide, 3.9, xp - 0.12, k, HAIR, sideHair(0.08), { sideGrey: 0.8 }); put('chord', 'brushed', false, g.skin); put('chord', 'polished', false, g.sides); }
    const bridge = bar(box(4.2, 5.9, C.hFace + 0.02, -1.15, 0.08), -4.1, 4.1, { nTop: 2 });
    put('chord', 'brushed', false, bridge.skin); put('chord', 'polished', false, bridge.sides);
    for (const x of [xp - 0.12, 3.9]) for (const k of [1, -1]) put('chord', 'polished', false, grey(new THREE.SphereGeometry(0.3, 14, 10).translate(k * x, 7.8, -2.0), 0.9));

    // --- the wide blade: mirror face to the wrist, forked towards the block, a window at the fold ---
    const sFold = S + C.fold, sB0 = C.hS1 - 0.5, [w0, w1] = C.windowS, bev = 0.12, [oF, oB] = C.wideO;
    const outer = (s) => C.bladeHalf + (C.forkHalf - C.bladeHalf) * (1 - smooth((s - sB0) / 11));
    const fork = (s) => 4.4 * Math.pow(Math.max(0, 1 - (s - sB0) / (C.forkS - sB0)), 0.6), rr = 0.8;
    const win = (s) => { const d = Math.min(rr, s - w0, w1 - s); return C.windowHalf - rr + Math.sqrt(Math.max(0, rr * rr - (rr - d) ** 2)); };
    const run = (a, b, step) => { const n = Math.max(2, Math.ceil((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
    const denseFork = run(0, 1, 1 / 30).map(t => C.forkS - (C.forkS - sB0) * (1 - t) ** 2 * 1).sort((a, b) => a - b);
    const winSt = [...run(w0, w0 + rr, 0.1), ...run(w0 + rr, w1 - rr, 0.7).slice(1), ...run(w1 - rr, w1, 0.1).slice(1)];
    for (const k of [1, -1]) {
      for (const [st, inner] of [[denseFork, fork], [run(C.forkS, w0, 0.5), () => 0], [winSt, win], [run(w1, sFold, 0.4), () => 0]]) {
        const open = inner(st[1]) > 0, b = (s) => (open ? Math.min(bev, inner(s)) : 0);
        put('blade', 'polished', false,
          ribbon(s => [k * (inner(s) + b(s)), oF], s => [k * (outer(s) - bev), oF], st, [0, 0, -1], 1, 5),
          ribbon(s => [k * (outer(s) - bev), oF], s => [k * outer(s), oF + bev], st, [k, 0, -1]),
          ribbon(s => [k * outer(s), oF + bev], s => [k * outer(s), oB], st, [k, 0, 0], 0.9),
          ribbon(s => [k * inner(s), oB], s => [k * outer(s), oB], st, [0, 0, 1], 0.5));
        if (open) put('blade', 'polished', false,
          ribbon(s => [k * (inner(s) + b(s)), oF], s => [k * inner(s), oF + b(s)], st, [-k, 0, -1]),
          ribbon(s => [k * inner(s), oF + b(s)], s => [k * inner(s), oB], st, [-k, 0, 0], 0.7));
      }
    }
    // the window's two straight ends, and the blade's own end behind the fold's barrel
    for (const [s, dir, h] of [[w0, 1, C.windowHalf - rr], [w1, -1, C.windowHalf - rr], [sFold, 1, C.bladeHalf]]) {
      const g = gridGeo(2, 2, (i, j, q) => { q[0] = h * (2 * i - 1); q[1] = s; q[2] = j ? oB : oF; }, (i, j, q) => { q[0] = i; q[1] = j; }, { flip: dir > 0 });
      put('blade', 'polished', false, grey(g, 0.8));
    }

    // --- the narrow blade: from the fold back under the cover to its pin ---
    const [n0, n1] = C.slimO, rise = (s) => (0 - (n0 + n1) / 2) * (1 - smooth((s - C.coverPin) / 4.5)), slimPts = [];
    const slimSt = run(C.coverPin - 0.4, sFold, 0.6);
    for (const s of slimSt) slimPts.push([s, n0 + rise(s), 0]);
    for (const s of slimSt.slice().reverse()) slimPts.push([s, n1 + rise(s), 0]);
    const sw = (s) => 2.1 + 0.8 * smooth((s - 17) / 1.2);
    const slim = bar(slimPts, s => -sw(s), sw, { a: sideHair(0.08), b: sideHair(0.08), sideGrey: 0.4, nTop: 2, low: 9, dim: 0.5 });
    put('blade', 'polished', false, slim.skin, slim.sides);
    // hinges: the fold between the blades, and the narrow blade's end on the cover's pin
    const barrel = (s, o, r, x0, x1) => grey(new THREE.CylinderGeometry(r, r, x1 - x0, 24).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, s, o), 1);
    put('blade', 'polished', false, barrel(sFold, -2.08, 0.5, -2.85, 2.85), barrel(sFold, -2.08, 0.5, 2.95, C.bladeHalf), barrel(sFold, -2.08, 0.5, -C.bladeHalf, -2.95), barrel(C.coverPin, 0, 0.55, -2.4, 2.4), barrel(C.coverPin, 0, 0.36, -xp, xp), barrel(sFold, -2.08, 0.3, -C.bladeHalf - 0.25, C.bladeHalf + 0.25));

    // --- engraving on the wide blade's wrist side ---
    if (document.fonts) { await document.fonts.load('400 40px Jost').catch(() => null); if (!document.fonts.check('400 40px Jost')) warn('Jost is not loaded, GENEVE fell back to another face'); }
    const tex = engraving();
    const cut = new THREE.MeshStandardMaterial({ name: 'clasp engraving', color: 0xa2a5a9, metalness: 0.2, roughness: 0.6, map: tex, transparent: true, depthWrite: false });
    const E = ENGRAVING, patch = gridGeo(2, 19, (i, j, q) => { q[0] = E.w * (i - 0.5); q[1] = E.s0 + (E.s1 - E.s0) * j / 18; q[2] = oF - 0.02; }, (i, j, q) => { q[0] = i; q[1] = 1 - j / 18; }, { flip: true });
    const words = new THREE.Mesh(lay(patch, at.arc), cut);
    words.name = 'clasp, engraving';
    group.add(words);

    const grain = blasted(), blast = new THREE.MeshStandardMaterial({ name: 'clasp, blasted steel', color: 0x8c8e91, metalness: 0.25, roughness: 0.85, map: grain, vertexColors: true });

    // The lip and the slope are polished across a slight curve: softer than the flanks' mirror and shaded towards their low
    // side, since the room's plain panels would leave them one flat tone.
    const sheen = M.polishedAO.clone(); sheen.name = 'clasp, curved polish'; sheen.roughness = 0.26; sheen.envMapIntensity *= 1.35;   // the copy's own: M's is an eighth while the display case has it

    // the blades are flat, so a full mirror shows the studio picture's own pixels as steps: a touch softer
    const bladePolish = M.polishedAO.clone(); bladePolish.name = 'clasp, blade polish'; bladePolish.roughness = 0.13;

    // A polished cover is one broad mirror: in the display case it would face the dark between two lamps and go black, so there it
    // wears the case's soft room, at a strength that keeps it darker than the satin beside it.
    const broad = M.polishedAO.clone(); broad.name = 'clasp, broad polish'; broad.roughness = 0.16; broad.userData = { ...broad.userData, sparkle: { room: 'soft', strength: 0.42 } };

    // --- place it all, count it, check it ---
    const mats = { brushed: M.brushedAO, polished: F.flank, mirror: panel === 'polished' ? broad : M.polishedAO, dark: M.dark, blast, sheen, bladePolish }, sum = {};
    let tris = 0, casting = 0;
    const box3 = new THREE.Box3();
    for (const [key, geos] of Object.entries(bins)) {
      const [where, asked, c] = key.split('|'), finish = where === 'blade' && asked === 'polished' ? 'bladePolish' : asked;
      for (const g of geos) {
        if (!g.attributes.uv || !g.attributes.color || !g.index) warn(`a ${finish} piece lacks surface coordinates, grey or an index`);
        (sum[`${finish}|${c}`] ||= []).push(lay(g, at[where]));
      }
    }
    for (const [key, geos] of Object.entries(sum)) {
      const [finish, c] = key.split('|'), g = merge(geos), m = new THREE.Mesh(g, mats[finish]);
      m.name = `clasp, ${finish}`; m.castShadow = c === '1'; m.receiveShadow = true;
      g.computeBoundingBox(); box3.union(g.boundingBox);
      if (!Number.isFinite(g.boundingBox.min.x + g.boundingBox.max.z)) warn(`${finish} has a point that is not a number`);
      tris += g.index.count / 3; if (m.castShadow) casting += g.index.count / 3;
      group.add(m);
    }
    // the last links' bars, in the clasp's own frame: nothing of the clasp but the rods may be in the centre row there
    let room = Infinity;
    if (ends.kind === 'three') for (const half of [12, 6]) {
      const { L, links } = ends.halves[half], k = links.length - 1, sign = half === 12 ? 1 : -1, end = half === 12 ? at.arc(S, 0).p : at.arc(0, 0).p;
      const pin = L.pins[k + 1];
      if (Math.hypot(sign * pin[0] - end[0], pin[1] - end[1]) > 0.01) warn(`the ${half} o'clock half's last pin is not where the clasp holds it`);
      for (const [y, z] of placeLink(L, k, links[k].outer)) room = Math.min(room, Math.hypot(sign * y - end[0], z - end[1]) - PIN_R);
    }
    if (room < 0.08) warn(`a last link's outer bars are ${room.toFixed(3)} from the clasp's knuckles`);
    if (Math.abs(box3.max.x - box3.min.x - width) > 0.25) warn(`it is ${(box3.max.x - box3.min.x).toFixed(2)} wide, not ${width}`);
    if (tris + casting > 110000) warn(`${tris + casting} triangles with the shadow pass, over 110,000`);
    report.clasp = { triangles: tris, withShadow: tris + casting, width: +(box3.max.x - box3.min.x).toFixed(2), ...(room < Infinity ? { roomAtLinks: +room.toFixed(3) } : {}), y: [+box3.min.y.toFixed(2), +box3.max.y.toFixed(2)], z: [+box3.min.z.toFixed(2), +box3.max.z.toFixed(2)] };
    return { group, dispose() { for (const d of [tex, cut, grain, blast, sheen]) d.dispose(); } };
  };
}
