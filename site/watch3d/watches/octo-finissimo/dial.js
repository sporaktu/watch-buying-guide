// The dial: the blasted steel ring with its eight-sided opening, the matt black grained dial under it, everything applied
// (eight batons, 12, 6, BVLGARI) in polished rhodium and everything printed (the small seconds' marks, SWISS MADE).
//
// How the pictures were read. Six photographs were flattened to the dial's plane from the batons' ends. In all of them the
// applied parts have one section: a flat polished top, a narrow bevel all the way round, mitred at the corners, and an
// upright wall. Seen from the front the top is one mirror and the bevel is the bright line that draws the figure when the
// top is dark. The batons are eight: 1 to 5 and 9 to 11; none at 7 and 8, where the small seconds is.
// The opening's wall is steep and dark: it mirrors the dial. A thin bright line runs along its upper edge.
// The dial's own shade (under the ring's edge and round the foot of every applied part) is a grey in the vertex colours of
// one copy of F.dial, so it fades into the lacquer without an edge.
import * as THREE from '../../vendor/three.module.js';
import { D, octagon } from './dims.js';
import { Faces, circle, unit } from './solid.js';
import { wordmark, plain, place, sheet } from './logo.js';

// Figures of this file's own.
const P = {
  bevW: 0.075, bevH: 0.07,       // [R] bevel of batons and numerals: width seen from the front; its depth [E]
  nameBevW: 0.04, nameBevH: 0.04, nameTop: 3.53, // [R] the same on the letters, whose thin strokes are 0.1 wide; [E] height
  swissW: 1.77, madeW: 1.57,     // [R] width of the two printed words
  edge: 0.045,                   // [E] the bright line on the opening's edge
  rim: 0.55, foot: 0.13,         // [E] how far the shade reaches from the ring's edge and from an applied part
};

const TAU = Math.PI * 2;
const arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * TAU / 360; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

// --- the numerals, traced from the flattened photographs [R]; strokes 0.5 wide, 0.54 on the 6 ---
const one = { outer: [[D.n12.x0, D.n12.y0], [D.n12.x1, D.n12.y0], [D.n12.x1, D.n12.y1], [D.n12.x0, D.n12.y1]], holes: [] };
const two = {
  outer: [[-0.48, 8.5], [1.52, 8.5], [1.52, 9.03], [0.09, 9.03], [1.52, 12.24], ...arc(0.52, 13.65, 1, 1, 0, 180, 30), [-0.48, 12.56], [0, 12.56],
    ...arc(0.52, 13.65, 0.52, 0.52, 180, 0, 20), [1.04, 12.36], [-0.48, 8.97]], holes: [],
};
// the 6: a stem with an arch at the top whose right leg stops short, and a bowl standing on the same width
const S6 = { x0: D.n6.x0, x1: D.n6.x1, w: 0.54, top: D.n6.y1, foot: D.n6.y0, hook: -10.52, bowl: -11.27 };
const six = (() => {
  const { x0, x1, w, top, foot, hook, bowl } = S6, c = (x0 + x1) / 2, R = (x1 - x0) / 2, r = R - w;
  const join = Math.acos((x0 + w - c) / R) * 360 / TAU;   // where the bowl's outer arch meets the stem
  return {
    outer: [...arc(c, foot + R, R, R, 180, 360, 36), ...arc(c, bowl - R, R, R, 0, join, 26), ...arc(c, top - R, r, r, 180, 0, 22), [c + r, hook], [x1, hook], ...arc(c, top - R, R, R, 0, 180, 36)],
    holes: [[...arc(c, bowl - R, r, r, 0, 180, 22), ...arc(c, foot + R, r, r, 180, 360, 22)]],
  };
})();
/** The baton at hour h. Both its ends are cut parallel to the nearest side of the opening: square at 3 and 9, at 45 degrees on the rest [R]. */
const baton = (h) => {
  const a = h * TAU / 12, s = Math.sin(a), c = Math.cos(a), side = h === 3 || h === 9, r0 = side ? D.markR0 : D.markR0d, r1 = side ? D.markR1 : D.markR1d, w = D.markW / 2;
  const cut = Math.tan((h === 3 || h === 9 ? 0 : (h % 3 === 1 ? 15 : -15)) * TAU / 360);   // the end's lean, mm along for each mm across
  return { outer: [[w, r0], [w, r1], [-w, r1], [-w, r0]].map(([x, r]) => { const y = r - x * cut; return [x * c + y * s, y * c - x * s]; }), holes: [] };
};
const BATONS = [1, 2, 3, 4, 5, 9, 10, 11];

// --- plane geometry ---
const area = (l) => l.reduce((t, p, i) => { const q = l[(i + 1) % l.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inside = ([x, y], l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
/** A loop without repeated or needless points, wound so that the metal is on its left. */
function clean(l, hole) {
  let p = l.filter((q, i) => { const o = l[(i + l.length - 1) % l.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 1e-3; });
  p = p.filter((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 1e-7; });
  return (area(p) > 0) === !hole ? p : p.reverse();
}

/** The outline of overlapping pieces taken together: a bevel can only run round the letter, not round its parts. */
function union(pieces) {
  const L = pieces.map(p => clean(p.outer, false)), box = L.map(l => [Math.min(...l.map(p => p[0])), Math.min(...l.map(p => p[1])), Math.max(...l.map(p => p[0])), Math.max(...l.map(p => p[1]))]);
  const near = (i) => L.map((_, j) => j).filter(j => j !== i && box[i][0] < box[j][2] + 0.01 && box[j][0] < box[i][2] + 0.01 && box[i][1] < box[j][3] + 0.01 && box[j][1] < box[i][3] + 0.01);
  const pts = [], id = (p) => { let k = pts.findIndex(q => Math.abs(q[0] - p[0]) < 4e-5 && Math.abs(q[1] - p[1]) < 4e-5); if (k < 0) k = pts.push(p) - 1; return k; };
  const next = new Map(), seen = new Set();
  L.forEach((l, i) => {
    const others = near(i);
    l.forEach((a, k) => {
      const b = l[(k + 1) % l.length], d = [b[0] - a[0], b[1] - a[1]], len = Math.hypot(...d), ts = [0, 1];
      for (const j of others) L[j].forEach((c, m) => {
        const e = L[j][(m + 1) % L[j].length], f = [e[0] - c[0], e[1] - c[1]], g = [c[0] - a[0], c[1] - a[1]], x = d[0] * f[1] - d[1] * f[0];
        if (Math.abs(x) > 1e-9) { const t = (g[0] * f[1] - g[1] * f[0]) / x, u = (g[0] * d[1] - g[1] * d[0]) / x; if (t > 0 && t < 1 && u > -1e-6 && u < 1 + 1e-6) ts.push(t); }
        const t = (g[0] * d[0] + g[1] * d[1]) / len / len;
        if (t > 0 && t < 1 && Math.abs(g[0] * d[1] - g[1] * d[0]) / len < 2e-5) ts.push(t);
      });
      ts.sort((p, q) => p - q);
      for (let q = 0; q + 1 < ts.length; q++) {
        if ((ts[q + 1] - ts[q]) * len < 1e-4) continue;
        const at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t], mid = at((ts[q] + ts[q + 1]) / 2), o = [mid[0] + d[1] / len * 1e-4, mid[1] - d[0] / len * 1e-4];
        if (others.some(j => inside(o, L[j]))) continue;
        const u = id(at(ts[q])), v = id(at(ts[q + 1])), key = u + '>' + v;
        if (u === v || seen.has(key)) continue;
        seen.add(key); next.set(u, [...(next.get(u) || []), v]);
      }
    });
  });
  const loops = [];
  while (next.size) {
    const start = next.keys().next().value, l = [];
    let at = start;
    do { const to = next.get(at); if (!to) break; l.push(pts[at]); const n = to.pop(); if (!to.length) next.delete(at); at = n; } while (at !== start);
    if (at === start && Math.abs(area(l)) > 1e-4) loops.push(l);
  }
  const outer = loops.filter(l => area(l) > 0).map(l => ({ outer: l, holes: [] }));
  for (const h of loops.filter(l => area(l) < 0)) { const o = outer.find(s => inside(h[0], s.outer)); if (o) o.holes.push(h); }
  return outer;
}

/**
 * One applied part: contour (outer, holes) raised from z0 to z1 with a bevel w wide and h deep. Where a stroke is too thin
 * for the bevel it narrows. skirt(points, inward vectors) is called for each loop, for the shade at its foot.
 */
function raised(faces, { outer, holes }, z0, z1, w, h, skirt) {
  const loops = [clean(outer, false), ...holes.map(l => clean(l, true))];
  const walls = loops.flatMap(l => l.map((p, i) => [p, l[(i + 1) % l.length]]));
  const tops = loops.map((l) => {
    const n = l.length, out = l.map((p, i) => { const q = l[(i + 1) % n], k = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / k, (p[0] - q[0]) / k]; });
    const miter = l.map((_, i) => { const a = out[(i + n - 1) % n], b = out[i], k = Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]); return [-(a[0] + b[0]) / k, -(a[1] + b[1]) / k]; });
    const top = l.map((p, i) => {
      const m = miter[i], k = Math.hypot(...m), d = [m[0] / k, m[1] / k];
      let far = 9;
      for (const [a, b] of walls) {
        const f = [b[0] - a[0], b[1] - a[1]], g = [a[0] - p[0], a[1] - p[1]], x = d[0] * f[1] - d[1] * f[0];
        if (Math.abs(x) < 1e-9) continue;
        const t = (g[0] * f[1] - g[1] * f[0]) / x, u = (g[0] * d[1] - g[1] * d[0]) / x;
        if (t > 1e-3 && u >= -1e-6 && u <= 1 + 1e-6) far = Math.min(far, t);
      }
      const s = Math.min(w, 0.42 * far / k);
      return [p[0] + m[0] * s, p[1] + m[1] * s];
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, o = out[i], a = out[(i + n - 1) % n], b = out[j], flow = (q) => o[0] * q[0] + o[1] * q[1] > 0.93;   // a curve's steps share a normal, a corner does not
      const na = flow(a) ? [o[0] + a[0], o[1] + a[1]] : o, nb = flow(b) ? [o[0] + b[0], o[1] + b[1]] : o, p = l[i], q = l[j], u = top[i], v = top[j], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const tilt = (m, t) => { const k = Math.hypot(...m); return [m[0] / k * Math.sin(t), m[1] / k * Math.sin(t), Math.cos(t)]; };
      const quad = (rows) => { const t = rows.map(([c, n1, e]) => faces.vert(c, n1, e)); faces.tri(t[0], t[1], t[2]); faces.tri(t[0], t[2], t[3]); };
      quad([[[...p, z0], [...na, 0], [0, 0]], [[...q, z0], [...nb, 0], [len, 0]], [[...q, z1 - h], [...nb, 0], [len, 0.1]], [[...p, z1 - h], [...na, 0], [0, 0.1]]]);
      const row = (k, up, t) => [[...[0, 1].map(e => p[e] + (u[e] - p[e]) * k), z1 - h + h * up, na, t], [...[0, 1].map(e => q[e] + (v[e] - q[e]) * k), z1 - h + h * up, nb, t]];
      const bev = [row(0, 0, 1.08), row(0.42, 0.62, 0.76), row(1, 1, 0.42)].map(([a1, b1]) => [a1, b1].map(([x, y, e, m, t]) => ({ p: [x, y, e], n: tilt(m, t), uv: [0, 0] })));   // a soft bevel: a line of light can run along it
      faces.grid(bev);
    }
    if (skirt) skirt(l, miter);
    return top.map(p => [...p, z1]);
  });
  faces.face(tops[0], [0, 0, 1], [0, 1, 0], { holes: tops.slice(1) });
}

/** The dial's printing as contours: twelve marks of the small seconds, SWISS and MADE. */
function printed() {
  const marks = Array.from({ length: 12 }, (_, k) => {
    const a = k * TAU / 12, s = Math.sin(a), c = Math.cos(a), w = D.subW / 2, r0 = k % 3 ? D.subR0s : D.subR0l;
    return { outer: [[w, r0], [w, D.subR1], [-w, D.subR1], [-w, r0]].map(([x, y]) => [D.subX + x * c + y * s, D.subY + y * c - x * s]), holes: [] };
  });
  const word = (text, width, x) => place(plain(text, D.swissCap * 0.94, { w: 0.15, narrow: 0.8, gap: 0.24, width: width - 0.08 }), { x, y: D.swissY });
  return [...marks, ...word('SWISS', P.swissW, D.swissX), ...word('MADE', P.madeW, D.madeX)];
}

/**
 * F.dial with grey vertex colours and a faint tooth. The bumps themselves are kept shallow and the sheen low: deeper or glossier,
 * the lacquer turns to grey granite at a slant. What shows of the grain in a close-up is a light and dark side given to each
 * bump in the black itself, even on average, so it cannot wash the dial out; it fades where a bump is smaller than a pixel.
 */
const TOOTH = { bump: 0.085, depth: 0.25, sheen: 0.16, size: 0.11, shade: 1.0, black: 0x242526 };   // mm, lean, specular, mm [R], strength [E], colour
function lacquerOf(F) {
  const m = F.dial.clone(), base = m.onBeforeCompile;
  m.vertexColors = true; m.specularIntensity = TOOTH.sheen;
  m.color.setHex(TOOTH.black);   // between F.dial's cool black, which shows as navy with so little sheen over it, and an even grey, which shows as brown under the warm lamps
  m.grain.value.set(TOOTH.bump, TOOTH.depth);
  m.onBeforeCompile = function (s, renderer) {
    base.call(this, s, renderer);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 q = vTooth / ${TOOTH.size.toFixed(3)} + 300.0, w = fwidth( q ), t = tooth( q ) + 0.5 * tooth( q * 2.1 + 17.0 );
  diffuseColor.rgb *= max( 0.25, 1.0 + ${TOOTH.shade.toFixed(2)} * ( 1.0 - smoothstep( 0.3, 0.9, max( w.x, w.y ) ) ) * ( t.y - t.x ) );
}`);
  };
  m.customProgramCacheKey = () => 'octo-finissimo-lacquer';
  return m;
}

export function buildDial({ F }) {
  const group = new THREE.Group(), z = D.dialZ, at = (l, h) => l.map(([x, y]) => [x, y, h]);
  const black = lacquerOf(F);
  const steel = F.blasted.clone();
  steel.grain.value.set(0.045, 0.3);                    // [E] calmer than F's: the ring reads as an even light grey from arm's length

  // --- the lacquer, its shades, and the dark wall of the opening ---
  const lacquer = new Faces(), up = [0, 0, 1], N = 8;
  const strip = (rows, n) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N, m = typeof n === 'function' ? n(i) : n; lacquer.grid(rows.map(([l, g]) => [{ p: l[i], n: m, g }, { p: l[j], n: m, g }])); } };
  const oct = (inset, h = z) => at(octagon(D.openApo - inset), h);
  lacquer.face(oct(P.rim), up);
  strip([[oct(P.rim), 1], [oct(P.rim * 0.5), 0.86], [oct(P.rim * 0.2), 0.62], [oct(0), 0.42]], up);
  lacquer.face(circle(D.flangeR - 0.02, 96, z), up, [0, 1, 0], { holes: [oct(0)], g: 0.3 });
  const inward = (i) => { const a = (i + 1) * TAU / 8; return [-Math.cos(a), -Math.sin(a), 0]; };
  strip([[oct(0, D.flangeZ - P.edge), 1.9], [oct(0, (z + D.flangeZ) / 2), 1.3], [oct(0), 0.6]], inward);

  // --- applied parts ---
  const shine = new Faces();
  const foot = (reach) => (l, inner) => {   // a shade that fades outwards from the part's foot
    const row = (k) => l.map((p, i) => [p[0] - inner[i][0] * reach * k, p[1] - inner[i][1] * reach * k, z + 0.012]), rows = [[row(-0.1), 0.3], [row(0.3), 0.55], [row(1), 1]];
    l.forEach((_, i) => { const j = (i + 1) % l.length; lacquer.grid(rows.map(([q, g]) => [{ p: q[i], n: up, g }, { p: q[j], n: up, g }])); });
  };
  for (const c of [one, two, six, ...BATONS.map(baton)]) raised(shine, c, z - 0.02, D.markTop, P.bevW, P.bevH, foot(P.foot));
  const name = union(place(wordmark(D.nameCap, { width: D.nameW }), { x: D.nameX, y: D.nameY }));
  for (const c of name) raised(shine, c, z - 0.02, P.nameTop, P.nameBevW, P.nameBevH, foot(P.foot * 0.5));

  // --- the ring: blasted on top, a bright line on its edge, closed outside and below ---
  const ring = new Faces(), out = at(octagon(D.openApo + P.edge), D.flangeZ), low = oct(0, D.flangeZ - P.edge);
  ring.face(circle(D.flangeR, 128, D.flangeZ), up, [0, 1, 0], { holes: [out] });
  ring.turned([[D.flangeR, D.dialUnder, 1, 0], [D.flangeR, D.flangeZ, 1, 0]], 128);
  ring.turned([[D.flangeR, D.dialUnder, 0, -1], [0.01, D.dialUnder, 0, -1]], 64);
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, n = unit([...inward(i).slice(0, 2), 1]); shine.face([out[i], out[j], low[j], low[i]], n, [out[j][0] - out[i][0], out[j][1] - out[i][1], 0]); }

  const print = new THREE.Mesh(sheet(printed(), z + 0.02), F.print);
  print.name = 'printed marks'; print.receiveShadow = true;
  group.add(ring.mesh(steel, 'blasted ring'), lacquer.mesh(black, 'dial', { cast: false }), shine.mesh(F.rhodium, 'applied marks'), print);
  return { group, dispose() { black.dispose(); steel.dispose(); } };
}
