// The bracelet of steel links, or of steel and gold ones, and its hidden folding clasp. Where the links lie is chain.js's
// (size.chain()): a line of pins, half a link from one to the next. This file gives the links their shape and lays them on it.
//
// Five rows [R]. The outer two and the middle one are in step; the two between them lie half a link further on and are the gold ones.
// A link is a barrel along its length and flat across, with a narrow soft bevel all round; seen from above its ends are round, and the
// outer links are round only towards the bracelet's edge. On each bar hang the longer first links of the three steel rows and, before
// the rows between, a steel sleeve; behind the sleeve the bracelet is open.
//
// Every link is one closed piece that shares no corner with another, so the wrist view can take each out or copy it. A slab of dark
// steel runs through the middle of every step, inside the links: it shuts the joints and the lines between the rows.
//
// The clasp lies under the bracelet: no picture shows it but as a plain brushed blade between the outer links [R]. Over it the three
// inner rows are thinner, and the outer ones keep their full height beside it. No engraving was seen, so there is none.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe, merge } from '../../kit/geo.js';
import { polyGap, smooth } from '../../kit/link.js';

// NOT IN DIMS. The links' own figures, mm.
const LINK = {
  gap: 0.1,                       // [R] between two links of a row
  hair: 0.03,                     // [R] half the dark line between two rows
  fall: 0.8,                      // [R] how far the barrel falls from its middle to its ends
  hollow: 0.35,                   // [E] how far the underside comes up towards the ends
  bevel: 0.34, bevelDown: 0.3,    // [R] the bevel round the top: how wide, how deep
  underSide: [0.22, 0.24],        // [E] the round along the underside: how wide, how deep...
  underEnd: [0.31, 1.0],          // [E] ...and at the ends, where the next link swings in
  round: 0.9, outside: 1.4, inside: 0.42,     // [R] corners seen from above: of the inner rows; of the outer links towards the edge, towards the middle
};
const FIRST = {
  // [R] how far behind the bar they reach, where the top breaks into a facet and where that ends in a round edge
  back: 1.5, crease: [0.3, 1.08],
  middle: { back: 1.05, crease: [-0.17, 0.2], scoop: 0.35 },    // [R] the middle one is shorter, breaks 0.45 sooner and is hollowed for the case's stub
  slope: 0.62, soft: 0.05,        // [E] how much the facet falls a mm; the breaks are this soft
  sleeve: [1.45, 1.5, 1.24, 1.2], // [R] the sleeve: from this x, half its length; [E] its height above the bar and below it
  front: 0.4,                     // [R] the round of its other edge
  cut: 0.38,                      // [R] its corner beside the stub
};
const CORE = { half: 5.5, low: -0.2, high: 0.14, over: 0.15 };      // [E] the dark slab: inside the corners of the outer links
const CLASP = {
  half: 3.85,                     // [R] the blade is 7.7 wide
  low: -1.0, thick: 0.4,          // [E] from the pins; the skin lies 1.3 under them
  wingHalf: 3.6, wing: [-0.52, -0.14],        // [E] the two folded blades over it
  barrel: 0.42, slit: 0.04, knuckle: 1.5,     // [E] the hinges at both ends
  over: -0.05,                    // [E] the underside of the links above it
  short: 0.5,                     // [E] the hinges end this far before the last link on the clasp does
};

const DARK = 0.12;                // the shade deep between two links
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** A bevel's curve at a, 0 to 1: the shares of its corner and of its far end. */
const curve = (a) => { const b = 1 - a, w = b * b + 1.5 * a * b + a * a; return [1.5 * a * b / w, a * a / w]; };

/**
 * A link: a closed solid over an outline with round corners, z up. The top and the underside are functions of y alone, and a bevel
 * goes round the edge of each: a curve that leaves the face along its own slope and arrives upright.
 *   x0, x1, y0, y1   its sides and ends
 *   r                the corners' radii at (x0,y0) (x1,y0) (x1,y1) (x0,y1); a bevel narrows where it would not fit in one
 *   ys               the rows along its sides, between the corners
 *   top, under       z of the two faces at y;  above, below: the bevels [wide, deep] for the share t (0 along a side, 1 across an end)
 *   shade            (x, y, z, out) -> gray; out is the way out of the outline there, or null on the two faces
 *   keep             up to here the rows lie at the same y on both sides; else they are stretched both ways from the middle
 *   bend             moves a finished point along y: (x, y) -> y
 */
function link({ x0, x1, y0, y1, r, ys, top, under, above, below, shade, bend = null, keep, across = 4, steps = 7 }) {
  const C = [[x0, y0, 1, 1, r[0]], [x1, y0, -1, 1, r[1]], [x1, y1, -1, -1, r[2]], [x0, y1, 1, -1, r[3]]];
  const centre = (i) => { const [x, y, sx, sy, q] = C[i]; return [x + sx * q, y + sy * q, q]; };
  // the outline, anticlockwise: [the corner it belongs to or the two it runs between, how far along, the turn of its way out]
  const line = [], turns = [Math.PI, 1.5 * Math.PI, 0, 0.5 * Math.PI];
  const corner = (i) => { for (let k = 0; k < steps; k++) line.push({ i, a: turns[i], t: k / steps, round: true }); };
  const side = (i, j, a, ts) => { for (const t of ts) line.push({ i, j, a, t }); };
  // as many rows on either side: up to keep at their own places, so that a crease runs straight across, and beyond it stretched to the corner
  const lo = Math.min(...ys), hi = Math.max(...ys), list = [...ys].sort((p, q) => p - q), foot = Math.max(centre(0)[1], centre(1)[1]), sure = keep ?? 0;
  const rows = (i, j) => {
    const a = centre(i)[1], b = centre(j)[1], [near, far] = a < b ? [a, b] : [b, a];
    const at = list.map((y) => (y > sure ? sure + (y - sure) * (far - sure) / (hi - sure) : keep === undefined ? sure + (y - sure) * (near - sure) / (lo - sure) : y));
    const t = at.filter((y, k) => list[k] < hi - 0.01 && (keep === undefined ? list[k] > lo + 0.01 : y > foot + 0.01)).map((y) => (y - a) / (b - a));
    return [0, ...(a < b ? t : t.reverse())];
  };
  const ends = span(0, 1, across).slice(0, -1);
  corner(0); side(0, 1, 1.5 * Math.PI, ends); corner(1); side(1, 2, 0, rows(1, 2)); corner(2); side(2, 3, 0.5 * Math.PI, ends); corner(3); side(3, 0, Math.PI, rows(3, 0));
  const M = line.length, bevel = 6, low = 5, wall = 3;
  /** A place on the outline drawn in by d: [x, y, and the way out]. */
  const on = (q, t, d) => {
    if (q.round) { const a = q.a + t * Math.PI / 2, [cx, cy, R] = centre(q.i), nx = Math.cos(a), ny = Math.sin(a); return [cx + (R - d) * nx, cy + (R - d) * ny, nx, ny]; }
    const nx = Math.round(Math.cos(q.a)), ny = Math.round(Math.sin(q.a)), a = centre(q.i), b = centre(q.j);
    return [nx ? a[0] + nx * (a[2] - d) : mix(a[0], b[0], t), ny ? a[1] + ny * (a[2] - d) : mix(a[1], b[1], t), nx, ny];
  };
  /** The rim: k from 0, the edge of the top, over its bevel, the wall and the lower bevel to `last`, the edge of the underside. */
  const last = bevel + wall + low;
  const fit = (q, t, d, part) => { const [a, b] = [q.i, q.j ?? q.i].map((i) => Math.min(d, C[i][4] * part)); return mix(a, b, q.round ? 0 : t); };
  const slope = (f, y) => (f(y + 1e-3) - f(y - 1e-3)) / 2e-3;
  const rim = (q, t, k) => {
    const n = on(q, t, 0), e = n[3] * n[3], [w0, h] = above(e, n[1]), [v0, g] = below(e, n[1]), w = fit(q, t, w0, 0.95), v = fit(q, t, v0, 0.68), at = on(q, t, w), bt = on(q, t, v);
    const zt = top(at[1]), zb = under(bt[1]), st = clamp(slope(top, at[1]) * n[3], -4, 4) * w, sb = clamp(slope(under, bt[1]) * n[3], -4, 4) * v, zh = zt + st - h, zl = zb + sb + g;
    let d = 0, z;
    if (k <= bevel) { const [m, f] = curve(k / bevel); d = w * (1 - m - f); z = zt + st * (m + f) - h * f; }
    else if (k >= bevel + wall) { const [m, f] = curve((last - k) / low); d = v * (1 - m - f); z = zb + sb * (m + f) + g * f; }
    else z = mix(zh, zl, (k - bevel) / wall);
    const p = on(q, t, d); return [p[0], p[1], z];
  };
  const P = [], N = [], K = [], U = [], idx = [];
  const put = (p, n, out) => {
    const s = shade(p[0], p[1], p[2], out), y = bend ? bend(p[0], p[1]) : p[1]; P.push(p[0], y, p[2]); U.push(y / BRUSH_TILE, p[0] / BRUSH_TILE); K.push(s, s, s);
    if (bend) { const e = 1e-3, gx = (bend(p[0] + e, p[1]) - bend(p[0] - e, p[1])) / (2 * e), gy = (bend(p[0], p[1] + e) - bend(p[0], p[1] - e)) / (2 * e); n = [n[0] - n[1] * gx / gy, n[1] / gy, n[2]]; }
    const l = Math.hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); return P.length / 3 - 1;
  };
  // the rim, with the normals of the surface itself: the ways along it and down it, crossed
  const take = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let k = 0; k <= last; k++) for (const q of line) {
    const e = 1e-3, t = Math.min(q.t, 1 - e), p = rim(q, q.t, k), along = take(rim(q, t + e, k), rim(q, t, k));
    const [k0, k1] = k <= bevel ? [Math.max(0, k - e), Math.min(bevel, k + e)] : k >= bevel + wall ? [Math.max(bevel + wall, k - e), Math.min(last, k + e)] : [k - e, k + e];
    put(p, cross(take(rim(q, q.t, k1), rim(q, q.t, k0)), along), on(q, q.t, 0).slice(2));
  }
  for (let k = 0; k < last; k++) for (let j = 0; j < M; j++) { const a = k * M + j, b = k * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, c, b, b, c, d); }
  // the two faces: from the corner at the lower end up along either side, with columns between
  const right = [], left = [], n = steps * 2 + rows(1, 2).length, j1 = steps + across, j0 = steps;
  for (let i = 0; i <= n; i++) { right.push(j1 + i); left.push((j0 - i + M) % M); }
  for (const [ring, f, way] of [[0, top, 1], [last * M, under, -1]]) {
    const at = (i, c) => {
      const a = 3 * (ring + left[i]), b = 3 * (ring + right[i]), t = c / across, x = mix(P0[a], P0[b], t), y = mix(P0[a + 1], P0[b + 1], t);
      return put([x, y, f(y)], [0, -slope(f, y) * way, way], null);
    };
    const P0 = raw(ring), first = P.length / 3;
    for (let i = 0; i <= n; i++) for (let c = 0; c <= across; c++) at(i, c);
    for (let i = 0; i < n; i++) for (let c = 0; c < across; c++) { const a = first + i * (across + 1) + c, b = a + 1, u = a + across + 1, v = u + 1; if (way > 0) idx.push(a, b, u, b, v, u); else idx.push(a, u, b, b, u, v); }
  }
  /** The ring's places before they were moved by bend. */
  function raw(ring) { const o = {}, k = ring ? last : 0; line.forEach((q, j) => { const p = rim(q, q.t, k), a = 3 * (ring + j); o[a] = p[0]; o[a + 1] = p[1]; }); return o; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(idx);
  return g;
}

/** A closed box with one gray, its long side cut into n. */
function box(xa, xb, ya, yb, za, zb, n = 1, gray = 1) {
  const g = new THREE.BoxGeometry(xb - xa, yb - ya, zb - za, n, 1, 1).translate((xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2);
  return shaded(g, gray);
}
const shaded = (g, gray) => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(gray), 3)); return g; };

/** The part file for one size (size.js). Only a size with a table links.CHAIN has a bracelet: nothing is worked out before it is built. */
export default (size) => {
  const own = (name, value) => size.own('links', name, value);
  let made = null;
  /** The figures, and the plain shapes in a frame of their own: y along the bracelet from 12 round to 6, z out of the loop, 0 at the pins. */
  const plan = () => {
    if (made) return made;
    const B = own('CHAIN', {}), L = own('LINK', LINK), F = own('FIRST', FIRST), T = own('CLASP', CLASP), Q = own('CORE', CORE), chain = size.chain();
    const h = B.pitch / 2, half = h - L.gap / 2, { up, down } = B, [b0, b1] = B.rows.between, [o0, o1] = B.rows.outer, g = L.hair;
    const top = (y) => up - L.fall * (y / half) ** 2, under = (y) => -down + L.hollow * (y / half) ** 2;
    // Where the rows beside a link are: half a link further on. Below their tops it is dark, but for what comes in from under the wrist side.
    const beside = (y) => top(h - Math.abs(y)), deep = (d) => mix(1, DARK, smooth(0.15 + d / 0.5));
    /** The gray of a link's rim. near: [towards x0, towards x1] -> z of the neighbour's top at y, or null where there is none. */
    const shadeOf = (near, high, low) => (x, y, z, out) => {
      if (!out) return 1;
      const n = near[out[0] < 0 ? 0 : 1], s = out[0] * out[0], a = high(y) - z, b = z - low(y);
      const side = n ? Math.max(deep(n(y) - z), deep(b + 0.1)) : 1, end = Math.max(mix(1, DARK, smooth((a - 0.35) / 0.8)), mix(1, DARK, smooth((b - 0.4) / 0.8)));
      return mix(end, side, smooth((s - 0.2) / 0.6));
    };
    const above = () => [L.bevel, L.bevelDown], below = (e) => [mix(L.underSide[0], L.underEnd[0], smooth(e)), mix(L.underSide[1], L.underEnd[1], smooth(e))];
    const plain = (x0, x1, r, near, more = {}) => link({ x0, x1, y0: -half, y1: half, r, ys: span(-half, half, 12), top, under, above, below, shade: shadeOf(near, more.top || top, more.under || under), ...more });
    const ROWS = {
      middle: { x: [-B.rows.middle + g, B.rows.middle - g], r: [L.round, L.round, L.round, L.round], near: [beside, beside], across: 5 },
      right: { x: [o0 + g, o1], r: [L.inside, L.outside, L.outside, L.inside], near: [beside, null], across: 6 },
      left: { x: [-o1, -o0 - g], r: [L.outside, L.inside, L.inside, L.outside], near: [null, beside], across: 6 },
      betweenR: { x: [b0 + g, b1 - g], r: [L.round, L.round, L.round, L.round], near: [beside, beside], across: 4 },
      betweenL: { x: [-b1 + g, -b0 - g], r: [L.round, L.round, L.round, L.round], near: [beside, beside], across: 4 },
    };
    // The clasp: how far from the middle it reaches, and the links over it, thin as far as it goes and of full height behind it.
    const reach = B.lid * h + half - T.short, thin = () => T.over, lowThin = () => [0.14, 0.12];
    /** What a link of an inner row is like under s, mm along from the middle of the clasp to the link's own. */
    const over = (s) => {
      if (Math.abs(s) - half > reach) return {};
      if (Math.abs(s) + half < reach + T.short + 0.01) return { under: thin, below: lowThin };
      const to = Math.sign(s) * (reach + 0.3) - s, way = Math.sign(s), part = (y) => smooth((way * (y - to)) / 0.4 + 0.5);
      return {
        under: (y) => mix(T.over, under(y), part(y)), ys: [...span(-half, half, 12), ...span(to - 0.3, to + 0.3, 8)],
        below: (e, y) => { const p = part(y), a = lowThin(), b = below(e); return [mix(a[0], b[0], p), mix(a[1], b[1], p)]; },
      };
    };
    return (made = { B, L, F, T, Q, chain, h, half, up, down, top, under, above, below, shadeOf, plain, ROWS, over, reach, o0, o1, g });
  };

  /** Lays a shape of the plain frame on step s of the chain, or on the bar's end of a first step. */
  const place = (geo, s) => {
    const { along: [ay, az], up: [uy, uz] } = s, [y, z] = s.mid;
    return geo.clone().applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, ay, uy, y, 0, az, uz, z, 0, 0, 0, 1));
  };
  /** The same from the bar outwards, for the first links at either end: at 6 the shape is turned half round. */
  const onBar = (geo, s) => {
    const six = s.end === 6, f = six ? -1 : 1, [ay, az] = s.along, [uy, uz] = s.up, [y, z] = six ? s.b : s.a;
    return geo.clone().applyMatrix4(new THREE.Matrix4().set(f, 0, 0, 0, 0, f * ay, uy, y, 0, f * az, uz, z, 0, 0, 0, 1));
  };

  /** The links on a bar: two outer ones, the middle one and two sleeves, y from the bar towards the first pin. */
  function firstLinks() {
    const { B, L, F, h, half, up, down, top, under, above, below, shadeOf, ROWS, o0, g } = plan(), mid = B.first - h / 2, end = mid + half, [xs, reach, high, low] = F.sleeve;
    // The top behind the bar: flat, a facet, a round edge. How far it has fallen at y, both breaks a little soft.
    const ramp = (t) => (t <= -F.soft ? 0 : t >= F.soft ? t : (t + F.soft) ** 2 / (4 * F.soft));
    const fall = (y, tall, { back, crease: [c0, c1] } = F) => {
      const t = -y, flat = F.slope * (c1 - c0); if (t < c1) return Math.min(ramp(t - c0) * F.slope, flat);
      const u = clamp((t - c1) / (back - c1 + 0.01), 0, 0.985), q = 1 - Math.sqrt(1 - u), turn = flat + F.slope * (back - c1);
      return flat * (1 - q) ** 2 + 2 * turn * q * (1 - q) + tall * 0.88 * q * q;
    };
    /** The rows of the top for that, from the end to the first break. */
    const breaks = ({ back, crease: [c0, c1] }) => [...span(0, 1, 6).map((t) => -back + (back - c1) * t * t * (2 - t)), -c1 + 0.03, -(c0 + c1) / 2, ...[1, 0.4, -0.4, -1].map((t) => -c0 - t * F.soft)];
    // half a turn round the bar for the underside: a quarter of an ellipse that is cut off just before it stands upright
    const roll = (y, from, r, tall) => { const t = clamp((from + r - y) / r, 0, 0.992); return tall * (1 - Math.sqrt(1 - t * t)); };
    const back = -F.back, plainTop = (y) => (y > mid ? top(y - mid) : up), plainUnder = (y) => (y > mid ? under(y - mid) : -down);
    const outerTop = (y) => plainTop(y) - fall(y, up), outerUnder = (y) => plainUnder(y) + roll(y, back - 0.01, F.back, down);
    const sleeveTop = (y) => high - (y < 0 ? fall(y * F.back / reach, high) : roll(-y, -reach - 0.01, F.front, high * 0.8)), sleeveUnder = (y) => -low + roll(-Math.abs(y), -reach - 0.01, reach, low);
    // what stands beside them: the sleeve, then nothing, then the first link of the row between
    const near = (y) => (y < reach ? sleeveTop(clamp(y, -reach, reach)) : y > B.first - h / 2 + 0.6 ? top(clamp(y - B.first - h / 2, -half, half)) : -9), beside = (y) => outerTop(clamp(y, back, end));
    const behind = breaks(F), ys = [...behind, 0.1, ...span(0.5, end, 11)];
    // the bevel narrows to almost nothing where the link rolls round the bar, and is as on the others at its far end
    const grow = (y, to, from = back) => { const t = smooth((y - from - 0.1) / -from); return to.map((v) => mix(0.06, v, t)); }, list = [];
    for (const s of [1, -1]) {
      const R = s > 0 ? ROWS.right : ROWS.left, r = s > 0 ? [0.2, 0.2, L.outside, L.inside] : [0.2, 0.2, L.inside, L.outside];
      list.push(link({ x0: R.x[0], x1: R.x[1], y0: back, y1: end, r, ys, keep: 0.5, top: outerTop, under: outerUnder, above: (e, y) => (y < 0 ? grow(y, above()) : above()), below: (e, y) => (y < 0 ? grow(y, L.underSide) : below(e)), shade: shadeOf(s > 0 ? [near, null] : [null, near], outerTop, outerUnder), across: 6 }));
      const x = s > 0 ? [xs, o0 - g] : [-o0 + g, -xs], q = s > 0 ? [F.cut, 0.2, 0.2, 0.2] : [0.2, F.cut, 0.2, 0.2], turn = [...behind.map((y) => y * reach / F.back), 0.2, 0.7, ...span(0, 1, 6).map((t) => reach - F.front * (1 - t) ** 2)];
      const edge = (e) => [mix(0.12, 0.05, smooth(e * 2)), mix(0.1, 0.05, smooth(e * 2))];
      list.push(link({ x0: x[0], x1: x[1], y0: -reach, y1: reach, r: q, ys: turn, keep: 0.75, top: sleeveTop, under: sleeveUnder, above: edge, below: edge, shade: shadeOf([beside, beside], sleeveTop, sleeveUnder), steps: 5 }));
    }
    const M = ROWS.middle, w = M.x[1], A = F.middle, y0 = -A.back, midTop = (y) => plainTop(y) - fall(y, up, A), midUnder = (y) => plainUnder(y) + roll(y, y0 - 0.01, A.back, down);
    list.push(link({ x0: M.x[0], x1: M.x[1], y0, y1: end, r: [0.2, 0.2, L.round, L.round], ys: [...breaks(A), ...span(0.5, end, 11)], keep: 0.4, top: midTop, under: midUnder, above: (e, y) => (y < 0.4 ? grow(y - 0.4, above(), y0 - 0.4) : above()), below: (e, y) => (y < 0 ? grow(y, L.underSide, y0) : below(e)), shade: shadeOf([near, near], midTop, midUnder), across: 8,
      bend: (x, y) => y + A.scoop * (1 - clamp(Math.abs(x) / w) ** 2) * smooth((y0 + 1.5 - y) / 1.5) }));
    return list;
  }

  /** The dark slab of a step, or on a first step the fins between its links. */
  function core(s) {
    const { B, Q, T, h, o0 } = plan(), a = -h / 2 - Q.over, b = h / 2 + Q.over;
    if (s.end) return [[-o0 - 0.2, -o0 + 0.1], [-B.rows.middle - 0.2, -B.rows.middle + 0.2], [B.rows.middle - 0.2, B.rows.middle + 0.2], [o0 - 0.1, o0 + 0.2]].map(([x0, x1]) => onBar(box(x0, x1, -0.5, B.first, Q.low, Q.high), s));
    const thin = Math.abs(s.k - plan().chain.middle) <= B.lid + 1;
    // cut in two on every other step, so that the slabs repeat with the links and not twice as often
    return [place(box(-Q.half, Q.half, a, b, thin ? T.over + 0.03 : Q.low, Q.high, s.k % 2 ? 2 : 1), s)];
  }

  function buildBracelet({ M, metals, model, report }) {
    const { B, L, chain, h, plain, ROWS, over, half, up, down, top, under } = plan(), steel = [], between = [], dark = [], shapes = new Map(), warn = (t) => report?.warnings?.push(`bracelet: ${t}`);
    const get = (row, s) => {
      const inner = row !== 'left' && row !== 'right', o = inner ? over((s.k - chain.middle) * h) : {}, key = o.under ? `${row} ${o.ys ? s.k : 'thin'}` : row;
      if (!shapes.has(key)) { const { x, r, near, across } = ROWS[row]; shapes.set(key, plain(x[0], x[1], r, near, { across, ...o })); }
      return shapes.get(key);
    };
    const first = firstLinks();
    for (const s of chain.steps) {
      dark.push(...core(s));
      if (s.end) { for (const g of first) steel.push(onBar(g, s)); continue; }
      for (const row of s.kind === 'steel' ? ['left', 'middle', 'right'] : ['betweenL', 'betweenR']) (s.kind === 'steel' ? steel : between).push(place(get(row, s), s));
    }
    // no link may run into the next of its row, in the pose they are drawn in: their outlines from the side
    const e = L.underEnd, k = [0, 0.25, 0.5, 0.75, 1].map(curve), st = (top(half) - top(half - 0.01)) / 0.01 * L.bevel, sb = (under(half) - under(half - 0.01)) / 0.01 * e[0];
    const far = [...k.map(([m, f]) => [half - e[0] * (1 - m - f), under(half - e[0]) + sb * (m + f) + e[1] * f]), ...k.map(([m, f]) => [half - L.bevel * (1 - m - f), top(half - L.bevel) + st * (m + f) - L.bevelDown * f]).reverse()];
    const side = [...span(e[0] - half, half - e[0], 8).slice(1, -1).map((y) => [y, under(y)]), ...far, ...span(half - L.bevel, L.bevel - half, 8).slice(1, -1).map((y) => [y, top(y)]), ...far.map(([y, z]) => [-y, z]).reverse()];
    const mid = B.first - h / 2, onto = (p, s) => [s.mid[0] + p[0] * s.along[0] + p[1] * s.up[0], s.mid[1] + p[0] * s.along[1] + p[1] * s.up[1]];
    // a first link's outline from its bar: turned round at 6, where the frame runs the other way
    const laid = (s) => (!s.end ? side.map((p) => onto(p, s)) : [[0, -down], ...far.map(([y, z]) => [y + mid, z]), [0, up]].map(([y, z]) => { const f = s.end === 6 ? -1 : 1, at = f < 0 ? s.b : s.a; return [at[0] + f * y * s.along[0] + z * s.up[0], at[1] + f * y * s.along[1] + z * s.up[1]]; }));
    let least = Infinity, where = 0; for (const s of chain.steps) { const t = chain.steps[s.k + 2]; if (!t) break; const d = polyGap(laid(s), laid(t)); if (d < least) { least = d; where = s.k; } }
    if (least < 0.02) warn(`links ${where} and ${where + 2} of a row are ${least.toFixed(3)} mm apart`);

    const group = new THREE.Group(), made_ = [], S = metals.of(model).polishAO, G = metals.trim(model).polishAO; group.name = 'bracelet';
    const add = (name, list, mat, shadow = true) => { const m = new THREE.Mesh(merge(list), mat); m.name = name; m.castShadow = m.receiveShadow = shadow; group.add(m); made_.push(m.geometry); };
    add('links', steel, S); add('links between', between, G); add('joints', dark, metals.dark || M.dark, false);
    for (const g of [...shapes.values(), ...first, ...steel, ...between, ...dark]) g.dispose();
    if (report) report.bracelet = { pitch: B.pitch, links: chain.steps.length, girth: +chain.girth.toFixed(1), least: +least.toFixed(3) };
    return { group, dispose() { for (const g of made_) g.dispose(); } };
  }

  /** The clasp, closed. s runs along the pins' line from the middle, o is the height over it; both blades follow it. */
  function buildClasp({ metals, model }) {
    const { T, chain, h, reach } = plan(), pins = chain.pins, m = (pins.length - 1) / 2;
    /** The pins' line as one smooth curve: the place at s, and the way out of the loop there. */
    const on = (s) => {
      const u = m + s / h, i = Math.floor(u), t = u - i, [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((k) => pins[k]);
      const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      const e = (j) => 0.5 * ((c[j] - a[j]) + 2 * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t + 3 * (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t);
      const l = Math.hypot(e(0), e(1)); return [f(0), f(1), -e(1) / l, e(0) / l];
    };
    /** A blade from s0 to s1, bent along the line, its long edges broken; every face has normals of its own. */
    const blade = (s0, s1, w, o0, o1, gray) => {
      const b = 0.09, sec = [[-w + b, o0], [w - b, o0], [w, o0 + b], [w, o1 - b], [w - b, o1], [-w + b, o1], [-w, o1 - b], [-w, o0 + b]], n = Math.ceil((s1 - s0) / 0.8), P = [], N = [], U = [], K = [], idx = [];
      const put = (x, s, o, nx, no, ns) => { const [y, z, uy, uz] = on(s), ty = uz, tz = -uy; P.push(x, y + uy * o, z + uz * o); N.push(nx, uy * no + ty * ns, uz * no + tz * ns); U.push(s / BRUSH_TILE, x / BRUSH_TILE); const q = gray(s, x, o); K.push(q, q, q); return P.length / 3 - 1; };
      sec.forEach((p, i) => {
        const q = sec[(i + 1) % 8], dx = q[0] - p[0], d = q[1] - p[1], l = Math.hypot(dx, d), at = P.length / 3;
        for (let k = 0; k <= n; k++) for (const v of [p, q]) put(v[0], mix(s0, s1, k / n), v[1], d / l, -dx / l, 0);
        for (let k = 0; k < n; k++) { const a = at + 2 * k; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      });
      for (const [s, way] of [[s0, -1], [s1, 1]]) { const at = sec.map(([x, o]) => put(x, s, o, 0, 0, way)); for (let k = 1; k < 7; k++) idx.push(at[0], ...(way < 0 ? [at[k], at[k + 1]] : [at[k + 1], at[k]])); }
      const g = new THREE.BufferGeometry(); for (const [name, a, size_] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', K, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, size_));
      g.setIndex(idx); return g;
    };
    const top = T.low + T.thick, hinge = reach - T.barrel, plate = hinge - 0.25, satin = [], polish = [];
    satin.push(blade(-plate, plate, T.half, T.low, top, (s, x, o) => (o > top - 0.12 ? 0.35 : 1)));
    for (const way of [1, -1]) {
      const [a, b] = way > 0 ? [0.35, plate] : [-plate, -0.35];
      satin.push(blade(a, b, T.wingHalf, ...T.wing, (s, x, o) => (Math.abs(x) > T.wingHalf - 0.01 ? 0.45 : 0.3)));
      const [y, z, uy, uz] = on(way * hinge), o = T.low + T.barrel, r = T.barrel;
      for (const [x0, x1] of [[-T.half, -T.knuckle - T.slit], [-T.knuckle, T.knuckle], [T.knuckle + T.slit, T.half]]) {
        const l = (x1 - x0) / 2, e = 0.07;
        polish.push(shaded(lathe([[[0, -l], [r - e, -l]], [[r - e, -l], [r, e - l]], [[r, e - l], [r, 0], [r, l - e]], [[r, l - e], [r - e, l]], [[r - e, l], [0, l]]], { segs: 28 }), 0.9).rotateY(Math.PI / 2).translate((x0 + x1) / 2, y + uy * o, z + uz * o));
      }
    }
    const group = new THREE.Group(), set = metals.of(model), made_ = []; group.name = 'clasp';
    for (const [name, list, mat] of [['blades', satin, set.satinAO], ['hinges', polish, set.polishAO]]) { const mesh = new THREE.Mesh(merge(list), mat); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); made_.push(mesh.geometry); for (const g of list) g.dispose(); }
    return { group, dispose() { for (const g of made_) g.dispose(); } };
  }

  return { buildBracelet, buildClasp };
};
