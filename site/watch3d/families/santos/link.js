// One link of the Santos bracelet, and its kin: the end link between the lugs and the two halves of the clasp's cover. All are one
// solid bar across the band, cut from the same side profile in the link's own frame: its pin towards the case at 0, the band running along
// +y, z outward from the pin line.
//   the end towards the clasp   round about its pin; under it a pocket in the middle for the next link's tongue
//   the end towards the case    hollow about the neighbor's round end, an even GAP away from it, with a chamfer at its outer corner
//   the tongue                  in the middle of that end, seen from inside: it reaches round the pin into the link before
// The hollow is worked out from the neighbor as it stands (its turn), so every joint has the same thin gap.
import { frame, knob, ring, screwHead } from './solid.js';
import { polyGap, placed } from '../../kit/link.js';

const DEG = Math.PI / 180;
const GAP = 0.13;          // [R] between a round end and the hollow about it
const EASE = 0.1;          // [E] the bright rounded edge along both sides
const mix = (a, b, t) => a + (b - a) * t;

export default function (size) {
  const { D } = size, chain = size.own('band', 'chain', {}), k = chain.thickness / 2.95;
  // NOT IN DIMS, all but the first two
  const S = {
    up: chain.over, down: chain.thickness - chain.over,
    end: 1.25 * k,           // [R] how far the round end stands past its pin
    r1: 1.6 * k, r2: 0.88 * k,   // [R] the end's radius outside and inside
    arc: 15,                 // [R] radius of the outer face, along the band
    crest: 0.6 * k,          // [R] where that face is highest: so far past the middle between the pins
    chamfer: 0.45 * k,       // [R]
    tongueX: 4.2 * D.bandW / 20.7, tongueY: 1.65 * k, tongueR: 1, tongueTop: 0.12 * k,   // [R] half width, reach behind the pin, corners; [E] height
    screwR: size.own('bracelet', 'screwR', 1.16), screwAt: size.own('bracelet', 'screwAt', 0.7),   // [R] and how far out, as a share of the half width
    screwEnd: 3.1 * chain.pitch / 6.7,   // [R] their distance from the tip of the round end
  };
  S.pocketX = S.tongueX + 0.13;
  const HS = S.screwR + 0.2;   // half the square of the outer face that is cut round a screw's hole

  /** The crest line: height of an outer face at y. */
  const faceOf = (R, yc, up) => ({ z: (y) => up - R + Math.sqrt(R * R - (y - yc) ** 2), n: (y) => [(y - yc) / R, Math.sqrt(1 - ((y - yc) / R) ** 2)], R, yc, up });

  /** Distance from the pin at [P, 0] to a round end's outline, in the direction a (0 along the band, 90 degrees outward). */
  function reach(end, P) {
    return (a) => {
      const c = Math.cos(a), s = Math.sin(a); let best = 0;
      for (let i = 0; i + 1 < end.length; i++) {
        const A = [end[i][0] - P, end[i][1]], B = [end[i + 1][0] - P, end[i + 1][1]], e = [B[0] - A[0], B[1] - A[1]], d = c * e[1] - s * e[0];
        if (Math.abs(d) < 1e-12) continue;
        const t = (A[0] * e[1] - A[1] * e[0]) / d, u = (A[0] * s - A[1] * c) / d;
        if (t > best && u >= -1e-6 && u <= 1 + 1e-6) best = t;
      }
      return best;
    };
  }

  /**
   * The side profile as runs of { y, z, n } from the underside at the far end, up and round to the case's end, and back under; each run is smooth.
   * P: pin to pin. from: { reach, turn } of the link before, or null for a plain end at y = 0. seam: the far end is cut there, upright on the watch though the half leans by `tilt`.
   */
  function profile({ P, from, seam = false, face = faceOf(S.arc, P / 2 + S.crest, S.up), screwEnd = 0, foot = 0, turnOut = 0, extra = [], tilt = 0 }) {
    const runs = [], run = (name, pts) => runs.push({ name, pts }), dn = S.down, screwY = P + S.end - screwEnd, marks = screwEnd ? [-1, -0.5, 0, 0.5, 1].map((t) => screwY + t * HS) : extra;
    const seamAt = (z) => (P - 0.03 + z * Math.sin(tilt)) / Math.cos(tilt);
    // --- the far end and the outer face
    let y1, first = [], skin = (y) => [face.z(y), ...face.n(y)];
    const ceiling = S.tongueTop + 0.14 + S.tongueY * Math.sin(Math.abs(turnOut));
    if (seam) {
      const e = 0.06, n = [Math.cos(tilt), -Math.sin(tilt)]; let y = seamAt(face.up); for (let i = 0; i < 9; i++) y = seamAt(face.z(y - e) - e);
      y1 = y - e; run('seam', [[seamAt(-dn), -dn, ...n], [y, face.z(y1) - e, ...n]]); run('lip', [[y, face.z(y1) - e, 1, 1], [y1, face.z(y1), 1, 1]]);
    } else {
      const Y = P + S.end, c1 = Y - S.r1, cz = face.up - face.R + Math.sqrt((face.R - S.r1) ** 2 - (c1 - face.yc) ** 2), a1 = Math.atan2(cz - (face.up - face.R), c1 - face.yc);
      const c2 = [Y - S.r2, -dn + S.r2];
      for (let i = 0; i <= 6; i++) { const a = (-90 + 15 * i) * DEG; first.push([c2[0] + S.r2 * Math.cos(a), c2[1] + S.r2 * Math.sin(a), Math.cos(a), Math.sin(a)]); }
      if (cz - c2[1] > 0.02) first.push([Y, cz, 1, 0]);
      for (let i = 1; i <= 11; i++) { const a = a1 * i / 11; first.push([c1 + S.r1 * Math.cos(a), cz + S.r1 * Math.sin(a), Math.cos(a), Math.sin(a)]); }
      const top = first.at(-1)[0]; skin = (y) => { if (y <= top) return [face.z(y), ...face.n(y)]; const c = (y - c1) / S.r1, t = Math.sqrt(1 - c * c); return [cz + S.r1 * t, c, t]; };
      for (const m of marks) if (m > top + 0.01) { const j = first.findIndex((q) => q[1] > cz && q[0] < m); first.splice(j, 0, [m, ...skin(m)]); }
      // a row just at the pocket's ceiling
      const j = first.findIndex((q) => q[1] > ceiling), A = first[j - 1], B = first[j], t = (ceiling - A[1]) / (B[1] - A[1]);
      if (t > 0.02 && t < 0.98) first.splice(j, 0, A.map((v, m) => mix(v, B[m], t)));
      y1 = first.at(-1)[0];
    }
    const endAt = first.length ? first.findIndex((q) => Math.abs(q[1] - ceiling) < 0.03) : 0;
    // --- the case's end: where the hollow stops, above and below
    let hollow = [], A;
    if (from) {
      const at = (a) => { const r = from.reach(a + from.turn) + GAP; return [r * Math.cos(a), r * Math.sin(a)]; };
      let hi = 20 * DEG; while (hi < 85 * DEG && at(hi)[1] < face.z(at(hi)[0] + S.chamfer) - 0.8 * S.chamfer) hi += 0.25 * DEG;
      let lo = -20 * DEG; while (lo > -85 * DEG && at(lo)[1] > -dn + 0.1) lo -= 0.25 * DEG;
      for (let i = 0; i <= 12; i++) { const a = mix(hi, lo, i / 12), q = at(a), h = 0.5 * DEG, p = at(a + h), m = at(a - h), l = Math.hypot(p[0] - m[0], p[1] - m[1]); hollow.push([...q, -(p[1] - m[1]) / l, (p[0] - m[0]) / l]); }
      A = hollow[0][0] + S.chamfer;
    } else {
      A = 0.5 * k; const z0 = face.z(A) - 0.42 * k, l = Math.hypot(foot, z0 + dn - 0.1), n = [-(z0 + dn - 0.1) / l, -foot / l]; hollow = [[0, z0, ...n], [foot, -dn + 0.1, ...n]];
    }
    // --- the outer face, with rows at the marks
    const ys = [y1, ...marks.filter((y) => y < y1 - 0.01), A].sort((a, b) => b - a), outer = [];
    ys.forEach((y, i) => { if (i) { const w = ys[i - 1] - y, n = Math.max(1, Math.ceil(w / 0.45)); for (let j = 1; j <= n; j++) outer.push(ys[i - 1] - w * j / n); } });
    run('outer', [...first, ...(first.length ? [] : [[y1, face.z(y1), ...face.n(y1)]]), ...outer.map((y) => [y, face.z(y), ...face.n(y)])]);
    // --- a hair of bright edge, the chamfer, the hollow, the edge under it, the underside
    const p0 = [A, face.z(A)], p1 = hollow[0], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), h = 0.07, q0 = [mix(p0[0], p1[0], h / l), mix(p0[1], p1[1], h / l) - 0.008], n = [(p1[1] - p0[1]) / l, -(p1[0] - p0[0]) / l];
    run('lip', [[...p0, n[0] * 0.5, 1], [...q0, n[0], n[1]]]); run('chamfer', [[...q0, ...n], [p1[0], p1[1], ...n]]); run('hollow', hollow);
    const u = hollow.at(-1), yB = u[0] + 0.1, yT = seam ? seamAt(-dn) : P + S.end - S.r2;
    run('lip', [[u[0], u[1], -1, -1], [yB, -dn, -1, -1]]); run('under', [[yB, -dn, 0, -1], [yT, -dn, 0, -1]]);
    const poly = []; for (const r of runs) for (const q of r.pts) { const e = poly.at(-1); if (!e || Math.hypot(e[0] - q[0], e[1] - q[1]) > 1e-4) poly.push([q[0], q[1]]); }
    if (Math.hypot(poly[0][0] - poly.at(-1)[0], poly[0][1] - poly.at(-1)[1]) < 1e-4) poly.pop();
    return { runs, poly, face, skin, screwY, first, endAt, ceiling, yB, yT, A, P, seam, turnOut, reach: reach(first, P) };
  }

  /** How much light reaches a point of the profile: little inside a joint. */
  function shadeOf(o, name, y, z) {
    if (name === 'hollow') return mix(0.16, 0.5, Math.max(0, Math.min(1, (Math.abs(z - 0.1) - 0.5) / 1)));
    if (name === 'outer' && !o.seam && y > o.P + 0.2) return z > 0.2 ? mix(0.2, 1, Math.max(0, Math.min(1, (z - 0.85 * k) / (0.42 * k)))) : mix(0.2, 0.9, Math.max(0, Math.min(1, (-z - 0.55 * k) / 0.5)));
    if (name === 'seam') return 0.3;
    return 1;
  }

  /**
   * The link's metal into the bags { satin, polished, dark, screw, slot }, which stand at its place already.
   * width(y): of the band there. hole: { x, y } of its two screws or null. rect: { x, y } an opening |x| < x from y to the far end (the plaque's).
   */
  function build(B, o, { width, screws = null, rand = Math.random, rect = null, tongue = true, smart = false }) {
    const { runs, face, ceiling, yB, yT, P } = o, dn = S.down, edge = (y) => width(y) / 2, inner = (y) => edge(y) - EASE, px = S.pocketX, pocket = !o.seam;
    const slope = (edge(P) - edge(0)) / P, hs = HS, sx = screws ? S.screwAt * width(o.screwY) / 2 : 0, hole = S.screwR + 0.06;
    // columns across, as functions of y: the same in every row
    const cut = screws ? Array.from({ length: 5 }, (_, i) => sx - hs + 2 * hs * i / 4) : [], mid = rect ? [rect.x] : [], half = [...new Set([px, ...cut, ...mid])].sort((a, b) => a - b);
    const cols = [(y) => -inner(y), ...half.slice().reverse().map((x) => () => -x), ...half.map((x) => () => x), inner], xs = cols.map((f) => f(P / 2)), nc = cols.length;
    let s = 0, last = null, lay = [];     // lay: how far along the skin each row of the outer face is, for the brushing
    for (const r of runs) {
      const grey = (q) => shadeOf(o, r.name, q[0], q[1]);
      const run = r.pts.map((q) => { if (last) s += Math.hypot(q[0] - last[0], q[1] - last[1]); last = q; return -s; });
      if (r.name === 'outer') lay = r.pts.map((q, i) => [q[0], run[i]]).filter((q, i) => r.pts[i][1] > 0.3);
      if (r.name !== 'under') {
        const to = r.name === 'lip' ? B.polished : B.satin, rows = r.pts.map((q, i) => cols.map((f) => to.v([f(q[0]), q[0], q[1]], [0, q[2], q[3]], grey(q), [run[i], f(q[0])])));
        to.sheet(rows, { skip: (i, j) => {
          const y = (r.pts[i][0] + r.pts[i + 1][0]) / 2, x = Math.abs((xs[j] + xs[j + 1]) / 2);
          if (pocket && r.name === 'outer' && i < o.endAt && x < px) return true;
          if (rect && (r.name === 'outer' || r.name === 'lip' || r.name === 'seam') && y > rect.y && x < rect.x) return true;
          return !!screws && r.name === 'outer' && Math.abs(y - o.screwY) < hs && Math.abs(x - sx) < hs;
        } });
      }
      // the rounded edges along both sides, from the skin round to the side face
      for (const side of [1, -1]) B.polished.sheet(r.pts.map((q) => [0, 30, 60, 90].map((a) => {
        const c = Math.cos(a * DEG), t = Math.sin(a * DEG), d = EASE * (1 - c), n = at(o, q);
        return B.polished.v([side * (inner(q[0]) + EASE * t), q[0] - n[0] * d, q[1] - n[1] * d], [side * t, q[2] * c, q[3] * c], grey(q));
      })));
    }
    // the side faces
    const flat = o.poly.map((q) => { const n = at(o, q); return [q[0] - n[0] * EASE, q[1] - n[1] * EASE]; });
    for (const side of [1, -1]) B.satin.face(flat, (y, z) => [side * edge(y), y, z], [side, -slope, 0], { uv: (y, z) => [y, z] });

    // --- the underside, with the tongue's outline and the pocket's
    const b = 0.07, loop = (x, y0, reachY, r) => {      // from [-x, y0] down round the corners to [x, y0]; with the outward normal of a tongue
      const pts = [[-x, y0, -1, 0]];
      for (const q of [-1, 1]) for (let i = 0; i <= 5; i++) { const a = (q < 0 ? 180 + 18 * i : 270 + 18 * i) * DEG; pts.push([q * (x - r) + r * Math.cos(a), reachY + r + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
      pts.push([x, y0, 1, 0]); return pts;
    };
    const walls = (path, sign, z0, z1, g0, g1) => {     // sign 1: a tongue; -1: the walls of a pocket
      B.polished.sheet([0, 1].map((f) => path.map(([x, y, nx, ny]) => B.polished.v([x - sign * nx * b * (1 - f), y - sign * ny * b * (1 - f), z0 + b * f], [sign * nx, sign * ny, -1], 0.9))));
      B.satin.sheet([0, 1].map((f) => path.map(([x, y, nx, ny]) => B.satin.v([x, y, f ? z1 : z0 + b], [sign * nx, sign * ny, 0], f ? g1 : g0, [x, f]))));
    };
    const shrink = (path, sign) => path.map(([x, y, nx, ny]) => [x - sign * nx * b, y - sign * ny * b]), outline = [[-inner(yB), yB]];
    if (tongue) {
      const path = loop(S.tongueX, yB, -S.tongueY, S.tongueR), long = path.map((q, i) => (i === 0 || i === path.length - 1 ? [q[0], 1.5 * k, q[2], q[3]] : q));
      outline.push(...shrink(path, 1)); walls(long, 1, -dn, S.tongueTop, 0.45, 0.15);
      B.satin.face(long, (x, y) => [x, y, S.tongueTop], [0, 0, 1], { grey: 0.15 });
    }
    outline.push([inner(yB), yB], [inner(yT), yT]);
    if (pocket) {
      const t = Math.abs(o.turnOut), back = P - (S.tongueY * Math.cos(t) + dn * Math.sin(t)) - 0.2 * k, path = loop(px, yT, back, S.tongueR + 0.1), lip = o.first[o.endAt][0];
      outline.push(...shrink(path, -1).reverse()); walls(path, -1, -dn, ceiling, 0.4, 0.15);
      const mouth = [[yT, ceiling], ...o.first.slice(0, o.endAt + 1).map((q) => [q[0], q[1]]), ];
      for (const side of [1, -1]) B.satin.face(mouth, (y, z) => [side * px, y, z], [-side, 0, 0], { grey: 0.25 });
      B.satin.face([...path.map((q) => [q[0], q[1]]), [px, lip], [-px, lip]], (x, y) => [x, y, ceiling], [0, 0, -1], { grey: 0.15 });
    }
    outline.push([-inner(yT), yT]);
    B.satin.face(outline, (x, y) => [x, y, -dn], [0, 0, -1]);

    if (screws) for (const side of [1, -1]) {
      // the outer face about the hole, then the hole with its screw
      const c = o.screwY, z = (y) => o.skin(y)[0], nn = (y) => o.skin(y).slice(1), ring0 = [], rows = o.runs.find((r) => r.name === 'outer').pts.filter((q) => q[1] > 0.3).map((q) => q[0]).filter((y) => Math.abs(y - c) < hs + 1e-6), X = cut.map((x) => x - sx);
      for (const x of X) ring0.push([x, -hs]); for (const y of rows.slice().reverse().slice(1)) ring0.push([hs, y - c]);
      for (const x of X.slice().reverse().slice(1)) ring0.push([x, hs]); for (const y of rows.slice(1, -1)) ring0.push([-hs, y - c]);
      // three points of the hole to each piece of the square's border; those between two corners lie on the straight line, so no crack opens
      const fine = ring0.flatMap(([x, y], i) => { const [u, v] = ring0[(i + 1) % ring0.length]; return [0, 1, 2].map((j) => { const t = j / 3, a = z(c + y), b2 = z(c + v); return [x + (u - x) * t, y + (v - y) * t, a + (b2 - a) * t]; }); });
      const put = (x, y, h = z(c + y)) => B.satin.v([side * (sx + x), c + y, h], [0, ...nn(c + y)], 1, [grain(c + y), side * (sx + x)]);
      const grain = (y) => { let i = 0; while (i < lay.length - 2 && lay[i + 1][0] > y) i++; const [a, b2] = [lay[i], lay[i + 1]]; return a[1] + (b2[1] - a[1]) * (y - a[0]) / (b2[0] - a[0]); };
      const rim = (r) => fine.map(([x, y]) => { const l = Math.hypot(x, y); return [x / l * r, y / l * r]; });
      B.satin.sheet([fine.map(([x, y, h]) => put(x, y, h)), rim((hole + HS) / 2).map(([x, y]) => put(x, y)), rim(hole).map(([x, y]) => put(x, y))], { closed: true });
      const n = nn(c), F = frame([side * sx, c, z(c)], [1, 0, 0], [0, n[1], -n[0]], [0, n[0], n[1]]);
      B.dark.sheet([0.02, -0.34].map((h) => rim(hole).map(([x, y]) => B.dark.v([side * (sx + x), c + y, z(c + y) + h - 0.02], [-side * x, -y, 0]))), { closed: true });
      const foot = screwHead({ head: B.screw, floor: B.slot }, F, { r: S.screwR, turn: rand() * Math.PI, dome: 0.15, rim: 0.0, wide: 0.21 * k, cut: 0.2, n: 18 });
      // the hole's floor, from the foot of its wall to the foot of the screw's: edge to edge with both
      const spot = new Map(), key = (x, y) => `${x},${y}`, low = rim(hole).map(([x, y]) => { spot.set(key(x, y), [side * (sx + x), c + y, z(c + y) - 0.36]); return [x, y]; });
      B.dark.face(low, (x, y) => spot.get(key(x, y)), F.d(0, 0, 1), { holes: [foot.map(([x, y, h]) => { spot.set(key(side * x, y), F.p(x, y, h)); return [side * x, y]; })] });
    }
    if (smart) {
      // SmartLink: the pin's round end in one side, and the button that lets it go on the underside by the same edge
      const F = frame([edge(P) + 0.004, P, 0], [slope, 1, 0], [0, 0, 1], [1, -slope, 0]);
      ring(B.dark, F, 0, 0.6, 0.67, 0.012, { n: 12 }); knob(B.polished, F, 0, 0.6, [[[0, -0.05], [0, 0.02], [0.05, 0.045]]], { n: 12 });
      const u = frame([edge(P / 2) - 1.35 * k, P * 0.6, -dn], [0, 1, 0], [1, 0, 0], [0, 0, -1]);
      ring(B.dark, u, 1.15 * k, 0.56 * k, 0.63 * k, 0.012); knob(B.satin, u, 1.15 * k, 0.56 * k, [[[0, -0.03], [0.03, 0.03]]]);
    }
  }

  /** The averaged outward normal at a corner of the profile: the rounded edges go inward along it. */
  function at(o, q) {
    if (!o.corner) {
      o.corner = new Map(); const p = o.poly, n = p.length, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
      p.forEach((c, i) => { const u = dir(p[(i + n - 1) % n], c), v = dir(c, p[(i + 1) % n]), w = 1 + u[0] * v[0] + u[1] * v[1]; o.corner.set(`${c[0].toFixed(3)},${c[1].toFixed(3)}`, [(u[0] + v[0]) / Math.max(0.6, w), (u[1] + v[1]) / Math.max(0.6, w)]); });
    }
    return o.corner.get(`${q[0].toFixed(3)},${q[1].toFixed(3)}`) || [q[2], q[3]];
  }

  /** Two neighbors as they stand: { cut, open, step } in mm. a, b: { o, at: [y, z], heading }, a the one nearer the case. */
  function joint(a, b) {
    const A = placed(a.o.poly, a.at, a.heading), B = placed(b.o.poly, b.at, b.heading), gap = polyGap(A, B);
    // on the outside: from the hollow's upper corner to the round end; and how far the two faces' heights differ, 1 mm each side of the joint
    const h = b.o.runs.find((r) => r.name === 'hollow').pts[0], H = placed([h], b.at, b.heading)[0], E = placed(a.o.first, a.at, a.heading);
    let open = Infinity; for (let i = 0; i + 1 < E.length; i++) { const p = E[i], q = E[i + 1], d = [q[0] - p[0], q[1] - p[1]], t = Math.max(0, Math.min(1, ((H[0] - p[0]) * d[0] + (H[1] - p[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); open = Math.min(open, Math.hypot(p[0] + d[0] * t - H[0], p[1] + d[1] * t - H[1])); }
    const y1 = a.o.first.at(-1)[0], top = (l, y) => l.o.face.z(y), step = Math.abs(top(a, y1) - top(b, b.o.A + 0.1));
    return { cut: Math.max(0, -gap), open, step };
  }
  return { S, GAP, faceOf, profile, build, joint };
}
