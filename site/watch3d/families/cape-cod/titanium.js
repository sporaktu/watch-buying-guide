// The titanium case of the 41 mm and its crown [R: five press photographs of 2026, their cameras solved together, good to 0.25 mm]. The
// plan is the steel case's, the section is not: rails, body, lugs and stubs share one top, flat from side to side and arched from 12 to 6,
// brushed along the watch, without a crease. The opening has a polished bevel. Everything beside and below the top is bead-blasted: the
// rails' bulging flanks, which round under into a dark crease; the middle of the case, set in under it; the walls of the gaps.
//
// buildCase   the top, its bevel, the flanks with the lugs, the walls of the gaps with the two square stubs, the middle of the case down to
//             the back plate, a floor under the dial, the bars. Open towards the window in the back
// buildCrown  the crown and its tube
//
// How it is made: a flank is one skin from lug tip to lug tip, through sections that stand square to its outline. The walls of a gap are
// one skin along the gap's edge. The top and the undersides of the lugs are cut out between their edges.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge, BRUSH_TILE } from '../../kit/geo.js';
import { bend, clamp, ease, fromCorners, line, mirrored, mix, roundRect, rows, shaded } from './case-parts.js';

// NOT IN DIMS. All [R] unless marked: "front" is the straight front picture, the rest from the solved cameras
const GAP = { x: 10.7, y: 19.67, cornerX: 12.68, bodyY: 16.45, square: 2.3 };   // a lug's inner edge, where it ends, the gap's corner at the body, the round between
const STUB = { half: 1.65, y: 19.4, lean: 0.8, under: 2.88 };                   // half width, reach on top, how much less below, its underside
const EDGE = { top: 0.17, tip: 0.1, fine: 0.08 };      // the top ends this far inside the outline, and at the tip; the fine round on the walls' edges [E]
const FLANK = { widest: 0.42, under: 1.3, lug: 1.38 };  // the bulge's widest place, from the top (0) to the bottom (1); how far the round under it reaches in, beside the case and at a lug
const BEVEL = 0.4;                                     // of the opening, at 45 degrees
const MIDDLE = { x: 15.76, top: 15.5, foot: 15.3, r: 0.35, low: [[0, 2.92], [10, 2.68], [15, 2.39], [16.45, 2.2]] };   // the middle part: its bulge, its shoulder in the crease, its lower edge; the corners' round [E]; that edge's height
const BAR_R = 0.65;                                    // [E]
// the crown, front: where it begins, partly under the rail, the ribs' number, depth and end, the shoulder, the disc and how far that swells; the H as in case.js
const CROWN = { x0: 15.5, count: 38, depth: 0.24, ribs: 3.05, disc: 2.2, dome: 0.8, h: [1.14, 1.06, 0.38, 0.75, 0.28, 0.33] };

/** Turns a skin the right way out: want(x, y, z) says which way its up should lean. */
export function facing(g, want) {
  const P = g.attributes.position, N = g.attributes.normal; let s = 0;
  for (let i = 0; i < P.count; i++) { const w = want(P.getX(i), P.getY(i), P.getZ(i)); s += N.getX(i) * w[0] + N.getY(i) * w[1] + N.getZ(i) * w[2]; }
  if (s >= 0) return g;
  for (let i = 0; i < N.array.length; i++) N.array[i] = -N.array[i];
  const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  return g;
}

/** A face between closed lines seen from above (the outer one and any holes): cut into strips of equal y, so that it may follow a height
 *  z(y). up: 1 looks up, -1 down. */
export function sheet(loops, z, up, shade = 1) {
  const edges = [], levels = new Set();
  for (const loop of loops) loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; levels.add(Math.round(p[1] * 1e5) / 1e5); if (Math.abs(p[1] - q[1]) > 1e-7) edges.push(p[1] < q[1] ? [p, q] : [q, p]); });
  const ys = [...levels].sort((a, b) => a - b), out = [], slope = (y) => (z(y + 1e-3) - z(y - 1e-3)) / 2e-3;
  const at = ([p, q], y) => mix(p[0], q[0], clamp((y - p[1]) / (q[1] - p[1])));
  for (let i = 1, a = ys[0]; i < ys.length; i++) {
    const b = ys[i], m = (a + b) / 2; if (b - a < 2e-5) continue;
    const cut = edges.filter(([p, q]) => p[1] <= m && q[1] > m).sort((e, f) => at(e, m) - at(f, m));
    const up_ = [a, b].map((y) => { const s = slope(y), l = Math.hypot(1, s); return [0, -s / l * up, up / l]; });
    for (let k = 0; k + 1 < cut.length; k += 2) {
      const v = [[at(cut[k], a), a, 0], [at(cut[k + 1], a), a, 0], [at(cut[k + 1], b), b, 1], [at(cut[k], b), b, 1]].map(([x, y, n]) => [[x, y, z(y)], up_[n], shade]);
      for (const t of up > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) out.push(v[t]);
    }
    a = b;
  }
  return fromCorners(out);
}

/** An open line with its marked corners rounded: points [x, y, r]; r: the corner's round, none for a place on a curve. Beside each round
 *  stands one more point on the flat, so that the flat keeps its own up. */
export function softLine(pts, steps = 4) {
  const out = [];
  pts.forEach((c, i) => {
    if (!c[2]) { out.push([c[0], c[1]]); return; }
    const p = pts[i - 1], q = pts[i + 1], lp = Math.hypot(p[0] - c[0], p[1] - c[1]), lq = Math.hypot(q[0] - c[0], q[1] - c[1]), a = [(p[0] - c[0]) / lp, (p[1] - c[1]) / lp], b = [(q[0] - c[0]) / lq, (q[1] - c[1]) / lq];
    const half = Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1)) / 2, t = Math.min(c[2] / Math.tan(half), 0.45 * lp, 0.45 * lq), r = t * Math.tan(half), m = [a[0] + b[0], a[1] + b[1]], ml = Math.hypot(...m), o = [0, 1].map((k) => c[k] + m[k] / ml * r / Math.sin(half));
    const s0 = [0, 1].map((k) => c[k] + a[k] * t), s1 = [0, 1].map((k) => c[k] + b[k] * t), a0 = Math.atan2(s0[1] - o[1], s0[0] - o[0]); let da = Math.atan2(s1[1] - o[1], s1[0] - o[0]) - a0;
    while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    out.push([0, 1].map((k) => s0[k] + a[k] * t * 0.1)); for (let k = 0; k <= steps; k++) out.push([o[0] + r * Math.cos(a0 + da * k / steps), o[1] + r * Math.sin(a0 + da * k / steps)]); out.push([0, 1].map((k) => s1[k] + b[k] * t * 0.1));
  });
  return out;
}
/** The side of each point of a line that lies on the right of the way along it. */
export const rightOf = (p) => p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });

export default (size) => {
  const { D, strap } = size, own = (name, value) => size.own('titanium', name, value);
  const gap = own('GAP', GAP), stub = own('STUB', STUB), edge = own('EDGE', EDGE), flank = own('FLANK', FLANK), bevel = own('BEVEL', BEVEL), middle = own('MIDDLE', MIDDLE), crown = own('CROWN', CROWN);
  const top = size.railTop, fine = edge.fine, ROUND = 4, yJoin = gap.y + 0.5;      // the walls of the gap end here, on the lug's inner face
  /** The crease under the rail, and past the case the flat underside of a lug. */
  const under = (y) => size.railUnder(Math.min(Math.abs(y), 21));
  const uv = (x, y) => [y / BRUSH_TILE, x / BRUSH_TILE];
  const skin = (n, m, at, shade = () => 1) => gridGeo(n, m, (i, j, o) => { const p = at(i, j); o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; }, (i, j, o) => { const p = at(i, j); o[0] = p[1] / BRUSH_TILE; o[1] = (p[0] + p[2]) / BRUSH_TILE; }, { color: (i, j, o) => { o[0] = o[1] = o[2] = shade(i, j); } });

  // ---- the flank's outline from the middle of the case to the tip, as places { x, y, the way out, s: 0 beside the case, 1 at a lug }
  const outline = (() => {
    const last = D.lug[D.lug.length - 1], end = gap.x + fine, read = rows([[0, D.half], [D.railBendY / 2, D.half], [D.railBendY, D.half], ...D.lug.map(([x, y]) => [y, x]), [last[1] + (last[0] - end) * 0.2, end]]), n = D.lug.length + 3, list = [];
    for (let i = 0; i < n; i++) for (let q = 0; q < (i < 2 ? 8 : 6); q++) list.push(read(i + q / (i < 2 ? 8 : 6)));
    list.push(read(n));
    const pts = list.map(([y, x]) => [x, y]), nor = rightOf(pts);
    return pts.map(([x, y], i) => { const near = ease(3.2, 0, x - end), a = [mix(nor[i][0], 0, near), mix(nor[i][1], 1, near)], l = Math.hypot(...a); return { x, y, n: i ? [a[0] / l, a[1] / l] : [1, 0], s: ease(D.bodyY - 1.6, D.bodyY + 1.4, y), near }; });
  })();
  /** A section of the flank at one of those places, as [how far in from the outline, height], from the top to the crease or the underside. */
  function section(p) {
    const e = mix(edge.top, edge.tip, p.near), deep = mix(flank.under, flank.lug, p.s), yt = p.y - e * p.n[1], t = top(yt), zu = under(p.y - deep * p.n[1]), h = t - zu, zm = t - flank.widest * h, f = 0.05;
    return [[e + f, top(p.y - (e + f) * p.n[1])], [e + f * 0.35, t - f * 0.3], [e, t - f], ...bend([e, t - f], [e * 0.45, t - 0.12 * h], [0, mix(zm, t, 0.4)], [0, zm], 8), ...bend([0, zm], [0, mix(zm, zu, mix(0.55, 0.72, p.s))], [mix(0.42, 0.3, p.s) * deep, zu + mix(0.02, 0.09, p.s) * h], [deep, zu], 14)];
  }
  const sections = outline.map((p) => section(p).map(([d, z]) => [p.x - d * p.n[0], p.y - d * p.n[1], z]));

  /** Both flanks. */
  function buildFlanks() {
    const all = [...sections.slice(1).reverse().map((s) => s.map(([x, y, z]) => [x, -y, z])), ...sections], ys = all.map((s) => Math.abs(s[0][1])), m = sections[0].length;
    const g = facing(skin(all.length, m, (i, j) => all[i][j], (i, j) => mix(1, 0.3, ease(m - 9, m - 1, j) * (1 - ease(D.bodyY - 1, D.bodyY + 0.6, ys[i])))), (x, y) => [x, y * 0.4, 0]);
    return [g, mirrored(g, 0)];
  }

  // ---- a lug's upright inner face, from yJoin to the tip: its outline in (y, z), and the fine round it has against its neighbours
  const face = (() => {
    const tip = sections[sections.length - 1].map((p) => [p[1], p[2]]), a = tip[0], b = tip[tip.length - 1];
    const loop = [...line([yJoin, 0], [a[0], 0], 8).slice(0, -1).map(([y]) => [y, top(y)]), ...tip, ...line([b[0], 0], [yJoin, 0], 4).slice(0, -1).map(([y]) => [y, under(y)])];
    loop.unshift([yJoin, top(yJoin)]); loop.push([yJoin, under(yJoin)]);
    const n = rightOf(loop).map((u, i) => (i === 0 ? [0, -1] : i === loop.length - 1 ? [0, 1] : u));      // into the lug
    const at = (k, i) => { const w = Math.PI / 2 * k / ROUND, d = fine * (1 - Math.cos(w)); return [gap.x + fine * (1 - Math.sin(w)), loop[i][0] + n[i][0] * d, loop[i][1] + n[i][1] * d]; };
    return { loop, at };
  })();
  function buildInnerFace() {
    const { loop, at } = face, ring = facing(skin(ROUND + 1, loop.length, at, () => 0.9), () => [-1, 0, 0]), list = [];
    const poly = loop.map((_, i) => at(ROUND, i)); for (let k = 7; k >= 1; k--) poly.push([gap.x, yJoin, mix(poly[0][2], poly[loop.length - 1][2], k / 8)]);
    const flat = poly.map((p) => new THREE.Vector2(p[1], p[2]));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const s = (flat[b].x - flat[a].x) * (flat[c].y - flat[a].y) - (flat[c].x - flat[a].x) * (flat[b].y - flat[a].y);
      for (const v of s > 0 ? [a, c, b] : [a, b, c]) list.push([poly[v], [-1, 0, 0], 0.9]);
    }
    return [ring, fromCorners(list)];
  }

  // ---- the edge of a gap, from one lug's inner face round the corner at the body and the stub to the other's, as seen from the front
  const wall = (() => {
    const w = gap.cornerX - gap.x, h = gap.y - gap.bodyY, k = 2 / gap.square, bow = Array.from({ length: 15 }, (_, i) => { const a = Math.PI / 2 * (1 - (i + 1) / 16); return [gap.x + w * Math.cos(a) ** k, gap.bodyY + h * Math.sin(a) ** k]; });
    const one = [[gap.x, yJoin], [gap.x, gap.y, 0.12], ...bow, [gap.cornerX, gap.bodyY, 0.1], [stub.half, gap.bodyY, 0.1], [stub.half, stub.y, 0.14]];
    const p = softLine([...one, ...one.slice().reverse().map(([x, y, r]) => [-x, y, r])]), n = rightOf(p);            // travelling that way the open gap lies on the right
    n[0] = [-1, 0]; n[n.length - 1] = [1, 0];
    const isStub = ([x, y]) => Math.abs(x) < stub.half + 0.02 && y > gap.bodyY + 0.02, low = p.map((q) => (isStub(q) ? stub.under : under(Math.max(q[1], gap.bodyY))));
    // the rows: the fine round under the top, the wall, the fine round over the underside
    const steps = [...Array.from({ length: ROUND + 1 }, (_, i) => ['top', Math.PI / 2 * i / ROUND]), ...Array.from({ length: 7 }, (_, i) => ['wall', (i + 1) / 8]), ...Array.from({ length: ROUND + 1 }, (_, i) => ['low', Math.PI / 2 * (1 - i / ROUND)])];
    const at = (i, j) => {
      const [what, a] = steps[i], d = what === 'wall' ? 0 : fine * (1 - Math.sin(a)), x = p[j][0] - n[j][0] * d, y = p[j][1] - n[j][1] * d, t = top(y), r = fine * (1 - Math.cos(a));
      const z = what === 'top' ? t - r : what === 'low' ? low[j] + r : mix(t - fine, low[j] + fine, a);
      if (!isStub(p[j])) return [x, y, z];
      const reach = stub.y - gap.bodyY, back = stub.lean * clamp((t - z) / (t - stub.under)); return [x, gap.bodyY + (y - gap.bodyY) * (1 - back / reach), z];
    };
    return { p, at, n: steps.length, isStub };
  })();
  function buildWalls() {
    const { p, at, n } = wall;
    // darker down in the gap
    const g = facing(skin(n, p.length, at, (i, j) => mix(1, wall.isStub(p[j]) ? 0.75 : 0.5, i / (n - 1))), (x, y) => (Math.abs(x) > gap.x - 0.1 ? [-Math.sign(x), 0, 0] : y < gap.bodyY + 0.1 ? [0, 1, 0] : [0, 0, 0]));
    const foot = p.map((_, j) => at(n - 1, j)).filter((q, j) => wall.isStub(p[j])), y0 = gap.bodyY - 0.2;
    return [g, sheet([[[stub.half - fine, y0], ...foot.map((q) => [q[0], q[1]]), [-stub.half + fine, y0]]], () => stub.under, -1, 0.7)];
  }

  /** The underside of the lug at 1 o'clock: from the round of the flank to the edges of its inner face and of the gap. */
  function buildUnderside() {
    const y0 = gap.bodyY - 0.15, round = sections.map((s) => s[s.length - 1]).filter((q) => q[1] > y0), first = round[0], inner = face.loop.length - 1, k = face.loop.findIndex((q, i) => i > 9 && Math.abs(q[0] - round[round.length - 1][1]) < 1e-9);
    const back = []; for (let i = k + 1; i <= inner; i++) back.push([gap.x + fine, face.loop[i][0]]);
    const edge_ = []; for (let j = 1; j < wall.p.length && wall.p[j][0] > gap.x - 0.5 && !(wall.p[j][1] < gap.bodyY + 0.02 && wall.p[j][0] < gap.cornerX - 0.2); j++) { const q = wall.at(wall.n - 1, j); edge_.push([q[0], q[1]]); }
    return sheet([[[first[0], y0], ...round.map((q) => [q[0], q[1]]), ...back, ...edge_, [edge_[edge_.length - 1][0], y0]]], under, -1, 0.85);
  }

  /** The brushed top, with the opening's bevel left out. */
  const opening = (d) => roundRect(D.openHalfX + d, D.openHalfY + d, D.openR + d, 14, 26).pts;
  function buildTop() {
    const side = sections.map((s) => [s[0][0], s[0][1]]), tips = []; for (let i = 0; face.loop[i][0] < side[side.length - 1][1] - 1e-9; i++) tips.unshift([gap.x + fine, face.loop[i][0]]);
    const edge_ = wall.p.map((_, j) => wall.at(0, j)).map((q) => [q[0], q[1]]), half = [...side, ...tips, ...edge_.slice(1, -1), ...tips.slice().reverse().map(([x, y]) => [-x, y]), ...side.slice().reverse().map(([x, y]) => [-x, y])];
    // anticlockwise from 3 o'clock over 12 to 9; the other half is the same turned round
    const loop = [...half.slice(0, -1), ...half.slice(0, -1).map(([x, y]) => [-x, -y])];
    return sheet([loop, opening(bevel)], top, 1);
  }
  function buildBevel() {
    const a = opening(bevel), b = opening(0), n = a.length;
    return facing(gridGeo(2, n, (i, j, o) => { const p = i ? b[j] : a[j]; o[0] = p[0]; o[1] = p[1]; o[2] = top(a[j][1]) - (i ? bevel : 0); }, (i, j, o) => { const p = a[j % n]; [o[0], o[1]] = uv(p[0], p[1]); }, { closedJ: true, color: (i, j, o) => { o[0] = o[1] = o[2] = 1; } }), () => [0, 0, 1]);
  }

  /** The middle of the case under the rails: a square block with a bulge at 3 and 9, down to the foot of the back plate and a little into
   *  it; and what the window in the back shows of the inside. */
  function buildMiddle() {
    const read = rows(middle.low.map(([y, z]) => [y, z])), low = (y) => { let a = 0, b = middle.low.length - 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (read(m)[0] < Math.abs(y)) a = m; else b = m; } return read(a)[1]; };
    const zf = D.plateThick, m = middle, hy = gap.bodyY, hi = hy - 0.06,          // hi: a little behind the gap's wall, as far as that reaches down over it
      high = (y) => size.railUnder(Math.min(Math.abs(y), 15)) + 0.35;
    // rows: half width, half height seen from the front, corner, height: from the crease (1) to the lower edge (0), or a height as it is
    const R = [[m.top, hi, m.r, 1], [m.top + 0.02, hi, m.r, 0.9], [mix(m.top, m.x, 0.6), hi, m.r, 0.75], [m.x, hi, m.r, 0.55], [m.x - 0.01, hy, m.r, 0.38], [mix(m.foot, m.x, 0.72), hy, m.r, 0.2], [m.foot + 0.13, hy, m.r, 0.08], [m.foot + 0.06, hy - 0.01, m.r, 0.03], [m.foot - 0.04, hy - 0.04, m.r, 0], [m.foot - 0.12, hy - 0.06, m.r, -0.01],
      [D.plateHalfX + 0.02, Math.min(hy - 0.08, D.plateHalfY + 0.02), m.r, null, zf + 0.1], [D.plateHalfX - 0.3, D.plateHalfY - 0.5, m.r, null, zf - 0.05]];
    const ring = R.map(([x, y, r]) => roundRect(x, y, r, 7, 16).pts), n = ring[0].length, z = (i, y) => (R[i][3] === null ? R[i][4] : mix(low(y), high(y), R[i][3]));
    const outer = facing(gridGeo(R.length, n, (i, j, o) => { [o[0], o[1]] = ring[i][j]; o[2] = z(i, ring[0][j][1]); }, (i, j, o) => { const p = ring[i][j % n]; o[0] = p[1] / BRUSH_TILE; o[1] = (p[0] + z(i, p[1])) / BRUSH_TILE; }, { closedJ: true, color: (i, j, o) => { o[0] = o[1] = o[2] = i > 9 ? 0.6 : mix(1, 0.12, ease(0.62, 0.95, R[i][3])); } }), (x, y) => [x, y, 0]);
    const inX = D.plateHalfX - 0.5, inY = D.plateFaceY ?? D.plateHalfY - 0.5, a = roundRect(D.plateHalfX - 0.3, D.plateHalfY - 0.5, m.r, 7, 16).pts, b = roundRect(inX, inY, m.r, 7, 16).pts, floor = D.dialZ - 0.38, S = [[a, zf - 0.05], [b, zf - 0.05], [b, floor]];
    const inner = [0, 1].map((i) => facing(gridGeo(2, n, (q, j, o) => { [o[0], o[1]] = S[i + q][0][j]; o[2] = S[i + q][1]; }, (q, j, o) => { o[0] = j / n; o[1] = q; }, { closedJ: true, color: (q, j, o) => { o[0] = o[1] = o[2] = 1; } }), i ? (x, y) => [-x, -y, 0] : () => [0, 0, -1]));
    const plate = (x, y, h, up) => { const c = [[-x, -y, h], [x, -y, h], [x, y, h], [-x, y, h]]; return fromCorners((up > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => [c[i], [0, 0, up], 1])); };
    // the wall under the bevel, down past the dial, and the floor
    const o0 = opening(0), well = facing(gridGeo(2, o0.length, (i, j, o) => { [o[0], o[1]] = o0[j]; o[2] = i ? floor + 0.06 : top(opening(bevel)[j][1]) - bevel; }, (i, j, o) => { o[0] = j / 9; o[1] = i; }, { closedJ: true, color: (i, j, o) => { o[0] = o[1] = o[2] = 1; } }), (x, y) => [-x, -y, 0]);
    return { outer, inner: merge([...inner, plate(inX + 0.1, inY + 0.1, floor, -1), plate(D.openHalfX + 0.1, D.openHalfY + 0.1, floor + 0.08, 1), well]) };
  }
  /** The two bars between the lugs. */
  function buildBars() {
    const r = own('BAR_R', BAR_R), hx = gap.x + 0.4, g = lathe([[[0, -hx], [r - 0.08, -hx]], [[r, -hx + 0.08], [r, 0], [r, hx - 0.08]], [[r - 0.08, hx], [0, hx]]], { segs: 32 });
    g.rotateY(Math.PI / 2); g.translate(0, strap.barY, strap.barZ); return shaded(merge([g, mirrored(g, 1)]), 0.8);
  }

  /** Blasted titanium with the shade painted in, and the pits blasting leaves. */
  function blasted(metal, rough) {
    const from = metal.blasted || metal.satin, m = from.clone(); m.name = 'titanium, blasted'; m.vertexColors = true; if (rough) m.roughness = rough;
    if (metal.tooth) { m.normalMap = metal.tooth.clone(); m.normalMap.repeat.multiplyScalar(2.5); m.normalScale = new THREE.Vector2(0.25, 0.25); } return m;
  }

  return {
    buildCase({ metals, model }) {
      const metal = metals.of(model), group = new THREE.Group(), matt = blasted(metal); group.name = 'case';
      const add = (name, g, m) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
      const four = (g) => { const up = [g, mirrored(g, 1)]; return [...up, ...up.map((q) => mirrored(q, 0))]; }, two = (g) => [g, mirrored(g, 1)], { outer, inner } = buildMiddle();
      add('top', buildTop(), metal.satin);
      add('bevel', buildBevel(), metal.polish);
      add('flanks', merge([...buildFlanks(), ...buildInnerFace().flatMap(four), ...four(buildUnderside()), ...buildWalls().flatMap(two), outer]), matt);
      add('inside', inner, metal.dark);
      add('bars', buildBars(), metal.hand);
      return { group, dispose() { if (matt.normalMap) matt.normalMap.dispose(); matt.dispose(); } };
    },
    buildCrown({ metals, model }) {
      const group = new THREE.Group(), matt = blasted(metals.trim(model), 0.5); group.name = 'crown';
      const R = D.crownR, C = crown, L = D.crownX1 - C.x0, k = R / 2.8, s0 = C.ribs, disc = C.disc * k, ball = (disc * disc + C.dome * C.dome) / (2 * C.dome), dome = (r) => L - ball + Math.sqrt(Math.max(0, ball * ball - r * r)), s1 = dome(disc);
      // ribs: round backs, narrow valleys, running out on the shoulder
      const wave = (phi) => 1 - Math.abs(Math.cos(C.count / 2 * phi)), run = (z) => ease(-0.05, 0.12, z) * (1 - ease(s0 - 0.25, s0 + 0.05, z));
      const rib = (r, z, phi) => [r - C.depth * k * run(z) * wave(phi) ** 1.5, z], dark = (r, z, phi) => mix(1, 0.12, ease(0.35, 0.95, wave(phi)) * run(z));
      const g = 0.05 * k, parts = [
        lathe([[[0, 0.01], [R * 0.9, 0]]], { segs: 72, shade: () => 0.45 }),
        lathe([[[R * 0.9, 0], [R * 0.97, 0.03], [R, 0.12], ...line([R, 0.12], [R, s0 - 0.36], 4), ...line([R, s0 - 0.36], [R, s0 - 0.28], 1), ...bend([R, s0 - 0.28], [R, s0 - 0.06], [mix(disc, R, 0.62), s0 - 0.02], [disc + 0.12 * k, s1 + 0.01], 12)]], { segs: C.count * 12, mod: rib, shade: dark }),
        lathe([[[disc + 0.12 * k, s1 + 0.01], [disc + 0.09 * k, s1 - g], [disc + 0.03 * k, s1 - g], [disc, s1]]], { segs: 96, shade: () => 0.3 }),
        lathe([Array.from({ length: 15 }, (_, i) => { const r = disc * (1 - i / 14); return [r, dome(r)]; })], { segs: 96 }),
        lathe([[[0, -1.5], [0.46 * R, -1.5]], [[0.46 * R, -1.5], [0.46 * R, 0.05]]], { segs: 48, shade: () => 0.6 }),       // the tube it screws down on, closed inside the case
      ];
      // the raised H, its two stems along the watch: strips that follow the dome, each with rounded edges
      const letter = [], up = 0.07 * k, e = 0.06 * k, [half, wide, stem, serif, slab, bar] = C.h.map((v) => v * k);
      const strip = (x0, x1, y0, y1) => {
        const cut = (a, b) => { const n = Math.max(2, Math.ceil((b - a) / 0.12)); return [a, a + e * 0.35, a + e * 0.7, a + e, ...line([a + e, 0], [b - e, 0], n).map((p) => p[0]), b - e * 0.7, b - e * 0.35, b]; }, xs = cut(x0, x1), ys = cut(y0, y1), rise = (v, a, b) => Math.sin(Math.PI / 2 * clamp(Math.min(v - a, b - v) / e));
        letter.push(gridGeo(xs.length, ys.length, (i, j, o) => { o[0] = xs[i]; o[1] = ys[j]; o[2] = dome(Math.hypot(xs[i], ys[j])) - 0.02 + (up + 0.02) * Math.min(rise(xs[i], x0, x1), rise(ys[j], y0, y1)); }, (i, j, o) => { [o[0], o[1]] = uv(xs[i], ys[j]); }, { color: (i, j, o) => { o[0] = o[1] = o[2] = 1; } }));
      };
      for (const s of [-1, 1]) {
        const c = s * (wide - serif / 2); strip(c - stem / 2, c + stem / 2, -half, half);
        for (const t of [-1, 1]) strip(c - serif / 2, c + serif / 2, Math.min(t * half, t * (half - slab)), Math.max(t * half, t * (half - slab)));
      }
      strip(-(wide - serif / 2), wide - serif / 2, -bar / 2, bar / 2);
      const place = (list, name, m) => { const all = merge(list.map((q) => (q.attributes.color ? q : shaded(q)))); all.rotateY(Math.PI / 2); all.translate(C.x0, 0, D.crownZ); const o = new THREE.Mesh(all, m); o.name = name; group.add(o); };
      place(parts, 'crown', matt); place(letter, 'crown, letter', metals.trim(model).satin);
      return { group, dispose() { if (matt.normalMap) matt.normalMap.dispose(); matt.dispose(); } };
    },
  };
};
