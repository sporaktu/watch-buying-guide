// The Tank Américaine's case, curved from 12 to 6: two brancards with a polished domed front, a brushed flank that runs on round the ends and a
// polished bevel to the back, their screws, the brushed bars, the frame and the crystal. The skeleton's case is open from front to back.
// Axes: size.js. [M] maker, [R] read off a picture, [E] estimate. Built for the +X, +Y quarter and mirrored: skin() winds the faces.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE as TILE, bevelPlate, lathe } from '../../kit/geo.js';
import { lifted } from './finish.js';
import { curve } from './size.js';
import { skin, lowShadow, lerp, steps, unit, SHADE } from './case.js';
import { wrap, seat, buildBar, buildFrame, buildInside, grainOf, crystalOf, assemble } from './case-francaise.js';

const { PI, sin, cos, sqrt, asin, hypot, min, max } = Math;

// NOT IN DIMS, all in mm:
const CREST = 0.34;            // [R] WSTA0083-1: across a brancard the front is highest here, counted from the inner edge
const INNER = 0.2;             // [E] and falls this much to the inner edge
const FULL = 0.985;            // [R] WGTA0300-6: how much of a quarter ellipse the fall to the flank is; it meets the flank at a crisp line
const EASE = 0.05;             // [E] the round of the inner edges
const LINE = 0.03;             // [R] WGTA0296-5: the fine bright line between front and flank
const BEVEL = 0.68;            // [E] WGTA0296-4: the rear bevel's width as a share of the way from the flank to the back plate
const SUNK = 0.05;             // [E] the screws lie this deep
const SLOT = 0.22;             // [R] side
const TURN = [[88, 12, 4, 0], [30, -55, 70, -20]];   // [R] WGTA0300-4: the slots from the 12-6 line, crown side: upper, lower, end at 12, end at 6; [E] the 9 side
const FRAME = 0.25;            // [E] the frame lies this much under the brancards' highest line; the skeleton's has its own measure

/** The brancard's plan: stations along its outer outline from the middle of the flank round to the inner edge at the end, and its heights. */
function plan(D) {
  const R = D.cornerR, xc = D.outerX - R, yc = D.endY - R, x0 = D.innerX + EASE, front = curve(D.front), ridge = curve(D.ridge), rearTop = curve(D.rearTop), rear = curve(D.rear), rEnd = D.endScrewR || D.endPinR;
  const X = (y) => (y <= yc ? D.outerX : xc + sqrt(max(0, R * R - (y - yc) ** 2))), S = (y) => (y <= yc ? y : yc + R * asin(min(1, (y - yc) / R)));
  const holes = [{ y: D.sideScrewY, z: D.sideScrewZ, r: D.sideScrewR, h: D.sideScrewR + 0.25 }, { y: D.barY, z: D.barZ, r: rEnd, h: min(rEnd + 0.22, D.barY - yc - 0.02), pin: !D.endScrewR }];
  const st = [], add = (x, y, nx, ny, s) => st.push({ x, y, nx, ny, s }), onto = (y) => { const a = y <= yc ? 0 : asin((y - yc) / R); add(X(y), y, cos(a), sin(a), S(y)); }, run = (a, b, n) => steps(n, (t) => lerp(a, b, t)).slice(1).forEach(onto);
  const [a, b] = holes; onto(0); run(0, a.y - a.h, 7); a.at = st.length - 1; run(a.y - a.h, a.y + a.h, 6); run(a.y + a.h, yc, 5);
  run(yc, b.y - b.h, 4); b.at = st.length - 1; run(b.y - b.h, b.y + b.h, 6);
  const a1 = asin((b.y + b.h - yc) / R), s1 = yc + R * PI / 2;
  for (const t of steps(6, (t) => t).slice(1)) { const u = lerp(a1, PI / 2, t); add(xc + R * cos(u), yc + R * sin(u), t === 1 ? 0 : cos(u), sin(u), yc + R * u); }
  for (const x of [(xc + x0) / 2, x0, D.innerX]) add(x, D.endY, 0, 1, s1 + xc - x);
  const last = st.length - 2, sEnd = st[last].s, pow = (sEnd - yc) / (D.endY - yc), sTurn = yc + R * PI / 2 * 0.5;
  for (const q of st) {
    // the line over the front from this station ends here on the inner edge: near the end the lines fan out, so that the dome runs round it
    q.way = (top) => (q.y < yc ? q.y : yc + (top - yc) * (1 - (1 - min(1, max(0, (q.s - yc) / (sEnd - yc)))) ** pow));
    const near = min(1, max(0, (q.s - sTurn) / (sEnd - sTurn)));   // round the end the line climbs to the inner edge's height
    q.top = ridge(q.y) + (front(D.endY) - 0.06 - ridge(D.endY)) * near * near * (3 - 2 * near) - (q.x < x0 ? EASE : 0);
    q.low = rearTop(q.y);
  }
  return { D, R, xc, yc, x0, front, rear, X, S, holes, st, last, bevel: BEVEL * (D.outerX - D.backX) };
}

/** Normals of a net of points by its own slopes; first: the way along at the first row, where the net goes on mirrored. */
function normals(net, up, first) {
  const sub = (a, b) => a.map((v, i) => v - b[i]), slope = (a, b, c) => { const p = sub(b, a), q = sub(c, b), h = hypot(...p) || 1e-9, g = hypot(...q) || 1e-9; return p.map((v, i) => v / h * g + q[i] / g * h); };
  const along = (l, i, get) => (i === 0 ? sub(get(1), get(0)) : i === l - 1 ? sub(get(l - 1), get(l - 2)) : slope(get(i - 1), get(i), get(i + 1)));
  let was;
  return net.map((row, i) => row.map((p, j) => {
    const a = i === 0 && first ? first : along(net.length, i, (k) => net[k][j]), b = along(row.length, j, (k) => row[k]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = hypot(...c);
    if (l < 1e-12) return was || up; const n = c.map((v) => v / l * (c[0] * up[0] + c[1] * up[1] + c[2] * up[2] < 0 ? -1 : 1)); return was = n;
  }));
}

const DOME = [0, 0.07, 0.14, 0.22, 0.3, 0.38, 0.47, 0.56, 0.65, 0.73, 0.8, 0.86, 0.91, 0.95, 0.98, 1];
const fall = (t) => (1 - sqrt(1 - (FULL * t) ** 2)) / (1 - sqrt(1 - FULL * FULL));

/** One half (k 1: towards 12) of a brancard. */
function buildHalf(q, k, bright, brushed, dark, rings, turn) {
  const { D, st, last, x0, front, rear, X, S, holes, bevel, R, xc, yc } = q, m = ([x, y, z]) => [x, k * y, z], put = (s, net, n, u) => s.grid(net.map((r, i) => r.map((p, j) => ({ p: m(p), n: m(n[i][j]), u: u && u(p, i, j) }))));
  // --- the polished front
  const wide = D.outerX - x0, dome = st.slice(0, last + 1).map((c) => {
    const yi = c.way(D.endY - LINE), ox = c.x - c.nx * LINE, oy = c.y - c.ny * LINE, share = min(1, (ox - x0) / (wide - LINE)), drop = front(oy) - c.top - LINE;
    return DOME.map((t) => { const y = lerp(yi, oy, t); return [lerp(x0, ox, t), y, front(y) - (t > CREST ? drop * fall((t - CREST) / (1 - CREST)) : INNER * share * (1 - t / CREST) ** 2)]; });
  });
  const dn = normals(dome, [0.3, 0.2, 1], [0, 1, 0]); put(bright, dome, dn);
  bright.grid(dome.map((r, i) => { const c = st[i], p = r.at(-1), n = dn[i].at(-1); return steps(2, (t) => ({ p: m([lerp(p[0], c.x, 1 - (1 - t) ** 2), lerp(p[1], c.y, 1 - (1 - t) ** 2), lerp(p[2], c.top, t)]), n: m(unit([lerp(n[0], c.nx, t), lerp(n[1], c.ny, t), n[2] * (1 - t)])) })); }));
  bright.grid(dome.map((r, i) => steps(3, (t) => { const c = cos(t * PI / 2), s = sin(t * PI / 2), n = dn[i][0], up = unit([0, n[1], n[2]]); return { p: m([x0 - EASE * s, r[0][1] - up[1] * EASE * (1 - c), r[0][2] - up[2] * EASE * (1 - c)]), n: m(unit([-s, up[1] * c, up[2] * c])) }; })));

  // --- the brushed flank, round the end to the inner face; two places are left open for the screws
  const wall = (cols, lo, hi, n) => brushed.grid(cols.map((c) => steps(n, (t) => { const z = lerp(lo(c), hi(c), t); return { p: m([c.x, c.y, z]), n: m([c.nx, c.ny, 0]), u: [c.s / TILE, z / TILE] }; })));
  let from = 0;
  for (const h of holes) {
    const w = st.slice(h.at, h.at + 7); wall(st.slice(from, h.at + 1), (c) => c.low, (c) => c.top, 5); from = h.at + 6;
    wall(w, (c) => c.low, () => h.z - h.h, 2); wall(w, () => h.z + h.h, (c) => c.top, 2);
    buildHole(q, k, h, bright, brushed, dark, rings, turn[(k > 0 ? 0 : 1) + (h === holes[0] ? 0 : 2)]);
  }
  wall(st.slice(from), (c) => c.low, (c) => c.top, 5);

  // --- the polished bevel, and the flat underside
  const rim = st.map((c) => [c.x - c.nx * bevel, c.y - c.ny * bevel]), net = st.map((c, i) => steps(4, (t) => { const b = 0.03 * sin(PI * t), y = lerp(c.y, rim[i][1], t); return [lerp(c.x, rim[i][0], t) + c.nx * b, y + c.ny * b, lerp(c.low, rear(rim[i][1]), t) - b]; }));
  put(bright, net, normals(net, [0.6, 0.6, -1], [0, 1, 0]));
  const under = st.map((c, i) => { const yi = c.way(D.endY - bevel); return steps(4, (t) => { const y = lerp(rim[i][1], yi, t); return [lerp(rim[i][0], D.innerX, t), y, rear(y)]; }); }), lean = (y) => (rear(y + 0.02) - rear(y - 0.02)) / 0.04;
  put(brushed, under, under.map((r) => r.map((p) => unit([0, lean(p[1]), -1]))), (p) => [p[1] / TILE, p[0] / TILE]);
  // half the outline of the inner face
  const end = st.at(-1);
  return [...dome.map((r) => [r[0][1], r[0][2] - EASE]), [D.endY, end.top], [D.endY, end.low], ...under.map((r) => [r[4][1], r[4][2]]).reverse()];
}

/** A screw's or pin's hole through the flank along X, with what lies in it. */
function buildHole(q, k, h, bright, brushed, dark, rings, deg) {
  const { X, S, R, xc, yc } = q, rh = h.r + 0.03, lip = 0.035, face = X(h.y + rh) - SUNK, floor = face - 0.4, hw = h.h, nrm = (y) => (y <= yc ? [1, 0, 0] : [(X(y) - xc) / R, k * (y - yc) / R, 0]);
  const on = (y, z) => ({ p: [X(y), k * y, z], n: nrm(y), u: [S(y) / TILE, z / TILE] }), ys = steps(6, (t) => h.y - hw + 2 * hw * t), zs = steps(6, (t) => h.z - hw + 2 * hw * t);
  const ring = [...ys.map((y) => [y, zs[0]]), ...zs.slice(1).map((z) => [ys[6], z]), ...ys.slice(0, 6).reverse().map((y) => [y, zs[6]]), ...zs.slice(0, 6).reverse().map((z) => [ys[0], z])];
  brushed.grid([0, 0.5, 1].map((t) => ring.map(([y, z]) => { const l = hypot(y - h.y, z - h.z), g = lerp(l, rh + lip, t) / l; return on(h.y + (y - h.y) * g, h.z + (z - h.z) * g); })));
  const dir = steps(28, (t) => [cos(t * 2 * PI), sin(t * 2 * PI)]), at = (r, x, inw, out) => dir.map(([a, b]) => ({ p: [x(h.y + a * r), k * (h.y + a * r), h.z + b * r], n: unit([out, -k * a * inw, -b * inw]) }));
  bright.grid(steps(3, (t) => at(rh + lip * (1 - sin(t * PI / 2)), (y) => X(y) - lip * (1 - cos(t * PI / 2)), sin(t * PI / 2) + 0.001, cos(t * PI / 2) + 0.001)));
  rings.grid([at(rh, (y) => X(y) - lip, 1, 0), at(rh, () => floor, 1, 0)]); rings.grid([at(rh, () => floor, 0, 1), at(0.01, () => floor, 0, 1)]);
  const side = bright.side, M = new THREE.Matrix4().makeRotationY(side * PI / 2).setPosition(side * face, k * h.y, h.z);
  if (h.pin) return bright.add(lathe([[[h.r - 0.02, -0.38], [h.r - 0.02, -0.02], ...steps(10, (t) => [(h.r - 0.02) * cos(t * PI / 2), h.r * 0.62 * sin(t * PI / 2)])]], { segs: 32 }), M);   // [R] WGTA0356-3: the bar's domed end
  M.multiply(new THREE.Matrix4().makeRotationZ((90 + deg) * PI / 180));
  const r = h.r, a0 = asin(SLOT / 2 / r), half = (g) => steps(20, (t) => lerp(a0, PI - a0, t)).map((a) => [g * r * cos(a), g * r * sin(a)]);
  for (const g of [1, -1]) bright.add(bevelPlate(half(g), -0.3, 0, 0.035), M);
  rings.add(new THREE.CircleGeometry(r - 0.01, 28).translate(0, 0, -0.18), M);
}

/** The skeleton's frame [R] WHTA0040-3: matt and proud of the brancards, a small polished edge, and the walls of the opening down to the back. */
function buildOpenFrame(D, grained, bright, walls) {
  const { box, open } = seat(D), top = curve(D.frame), rear = curve(D.rear), at = (d) => (y) => top(y) - d, foot = (y) => rear(y) + 0.02, e = 0.05;
  wrap(grained, [{ ...box(0, 0.15), z: foot, b: 0 }, ...steps(3, (t) => ({ ...box(e * (1 - cos(t * PI / 2)), 0.15), z: at(e * (1 - sin(t * PI / 2))), b: 90 * t })), { ...open(0.07), z: at(0), b: 90 }], 2);
  wrap(bright, steps(3, (t) => ({ ...open(0.07 * (1 - sin(t * PI / 2))), z: at(0.07 * (1 - cos(t * PI / 2))), b: 90 + 90 * t })));
  wrap(walls, [{ ...open(0), z: at(0.07), b: 180 }, { ...open(0), z: foot, b: 180 }]);
  wrap(walls, [{ ...open(0), z: foot, b: 270 }, { ...box(-0.06, 0.15), z: foot, b: 270 }]);
}

export default (size) => ({
  buildCase({ M, metal, model }) {
    const D = { ...size.of(model), frameUnder: FRAME }, F = metal(model), group = new THREE.Group(), bright = skin(), brushed = skin(), grained = skin(), dark = skin(), floor = skin(), gold = /yellow|rose/.test(F.name), rings = gold ? floor : dark, q = plan(D); group.name = 'case';
    for (const side of [1, -1]) {
      for (const s of [bright, brushed, dark, floor]) s.side = side;
      const [a, b] = [1, -1].map((k) => buildHalf(q, k, bright, brushed, dark, rings, TURN[side > 0 ? 0 : 1]));
      brushed.flat([...a, ...b.slice(1, -1).reverse().map(([y, z]) => [-y, z])], ([y, z]) => [D.innerX, y, z], [-1, 0, 0], ([y, z]) => [y / TILE, z / TILE]);
    }
    for (const s of [bright, brushed, dark, floor]) s.side = 1;
    const foot = D.window ? curve(D.plate)(D.bezelY) + 0.3 : q.rear(D.bodyY) + 0.02, glass = curve(D.glass);      // the skeleton's back plate reaches under its bars
    for (const k of [1, -1]) buildBar(q, brushed, k, { full: 0.2, low: 0.14, foot, solid: D.window });
    if (D.window) buildOpenFrame(D, grained, bright, brushed); else { buildFrame(D, grained); buildInside(D, dark, (y) => q.rear(y) + 0.25); }
    // the bent fronts mirror every lamp in small: a little softer than the straight Tank's, as in the maker's fronts [R]
    const front = lifted(F.polished.clone(), 0.24); front.roughness = 0.17;
    const shadow = D.window ? lowShadow(D.dialTop + 0.6) : lowShadow(D.dialTop + SHADE, (glass(0) - glass(D.openY)) / D.openY ** 2);
    return assemble(group, [['brancards', bright, front], ['flanks and bars', brushed, F.brushed], ['frame', grained, grainOf(M, F)], ...(D.window && gold ? [] : [['case inside', dark, F.dark]]), ...(gold ? [['screw slots', floor, F.engraved]] : [])], shadow);
  },
  buildCrystal: ({ M, model }) => crystalOf(M, { ...size.of(model), frameUnder: FRAME }),
});
