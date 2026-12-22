// The bezel: a brushed upright band, a polished slope cut by four slanted flats (and a small one for the crown), a flat brushed
// round the middle with four hexagonal bolts in their holes, a polished step down to the glass; the black seal; the crystal.
// Slope, band and flats are true cones, cylinders and planes, cut where they meet: every facet is one even tone, as on the watch.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D, bezelCuts, bezelRadius } from './dims.js';
import { Sheets, mix, unit } from './solids.js';
import { piece } from './applied.js';

const E = 0.05;            // [E] every edge is eased this much
const GLASS = { top: 0.05, inner: 0.012, rim: 0.3 };   // [E] how strongly each face of the glass shows the room: the kit's 0.2 veils a flat dial
const TAU = 2 * Math.PI, at = (r, a, z) => [r * Math.sin(a), r * Math.cos(a), z];
const RUN = (D.bezelR - D.bezelFlatR) / (D.topZ - D.bezelBandZ);      // the slope: out this much for each mm down
const round = (z) => (z >= D.bezelBandZ ? D.bezelFlatR + (D.topZ - z) * RUN : D.bezelR);
/** Half the angle a cut spans at height z; 0 where it has run out. */
const span = ([, top, run], z) => Math.acos(Math.min(1, (top + (D.topZ - z) * run) / round(z)));
const cuts = bezelCuts.map(c => ({ c, a: (c[0] + TAU) % TAU })).sort((p, q) => p.a - q.a);

function shell(S) {
  const rows = (z0, z1, n) => Array.from({ length: n + 1 }, (_, i) => mix(z0, z1, i / n)), nS = [1, RUN], up = D.topZ - E, b0 = D.bezelBandZ + E, b1 = D.bezelBandZ - E, foot = D.bezelFootZ + E;
  const out = (a, n) => [n[0] * Math.sin(a), n[0] * Math.cos(a), n[1]];
  cuts.forEach(({ c, a }, k) => {
    const next = cuts[(k + 1) % cuts.length], b = next.a + (next.a <= a ? TAU : 0), N = Math.max(8, Math.round((b - a) / TAU * 300));
    const col = (z, j) => mix(a + span(c, z), b - span(next.c, z), j / N);
    // [heights, normal at the top row, normal at the bottom row, finish]
    for (const [zs, n0, n1, key] of [[rows(up, b0, 14), nS, nS, 'polish'], [[b0, b1], nS, [1, 0], 'polish'], [rows(b1, foot, 12), [1, 0], [1, 0], 'brush'], [[foot, D.bezelFootZ], [1, 0], [0.4, -1], 'polish']])
      S.grid(key, zs.length, N + 1, (i, j) => { const w = col(zs[i], j), r = round(zs[i]) - (zs[i] === D.bezelFootZ ? E : 0); return { p: at(r, w, zs[i]), n: out(w, i === zs.length - 1 ? n1 : i ? n0 === n1 ? n0 : unit([mix(n0[0], n1[0], 0.5), mix(n0[1], n1[1], 0.5)]) : n0), uv: [w * D.bezelR, zs[i]] }; });
    // the slanted flat, over slope and band until it runs out
    const end = Math.max(foot, D.topZ - (D.bezelR - c[1]) / c[2]), zs = [...rows(up, D.bezelBandZ, 14), ...rows(D.bezelBandZ, end, 8).slice(1)], n = [Math.sin(a), Math.cos(a), c[2]];
    S.grid('polish', zs.length, 13, (i, j) => { const h = span(c, zs[i]), w = h * (j / 6 - 1), r = (c[1] + (D.topZ - zs[i]) * c[2]) / Math.cos(w); return { p: at(r, a + w, zs[i]), n, uv: [w * r, zs[i]] }; });
  });
}

/** The level face with its four holes: a fan round each hole out to the edges of its patch, plain ring between them. */
function flat(S) {
  const z = D.topZ, r0 = D.bezelIn + E, rim = (a) => bezelRadius(D.topZ - E, a) - E * 0.9, half = 0.088, V = (r, a) => ({ p: at(r, a, z), n: [0, 0, 1], uv: [a * D.boltR, r] });
  const bolts = [D.boltAt, Math.PI - D.boltAt, Math.PI + D.boltAt, TAU - D.boltAt], h = D.boltHole + E;
  bolts.forEach((b, k) => {
    const from = b + half, to = (k < 3 ? bolts[k + 1] : bolts[0] + TAU) - half, n = Math.round((to - from) / TAU * 300);
    S.grid('flat', n + 1, 7, (i, j) => { const a = mix(from, to, i / n); return V(mix(r0, rim(a), j / 6), a); });
    // round the hole: along each ray from its middle, in (angle, radius), to the patch's edge
    const M = 96, box = (t) => { const u = Math.sin(t), v = Math.cos(t), du = half * D.boltR; const q = Math.min(Math.abs(u) > 1e-9 ? du / Math.abs(u) : 1e9, Math.abs(v) > 1e-9 ? (v > 0 ? rim(b) - D.boltR : D.boltR - r0) / Math.abs(v) : 1e9); return [b + u * q / D.boltR, v > 0 && q * v > rim(b) - D.boltR - 1e-6 ? null : D.boltR + v * q]; };
    // rays through the patch's corners, so its corners are kept
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, v]) => Math.atan2(s * half * D.boltR, v > 0 ? rim(b) - D.boltR : r0 - D.boltR)), rays = [...Array.from({ length: M }, (_, i) => i / M * TAU), ...corners.map(c => (c + TAU) % TAU)].sort((p, q) => p - q); rays.push(rays[0] + TAU);
    const c = at(D.boltR, b, z);
    S.grid('flat', rays.length, 5, (i, j) => {
      const t = rays[i], [a, r] = box(t), e = at(r ?? rim(a), a, z), wx = h * Math.sin(t), wy = h * Math.cos(t), p0 = [c[0] + wx * Math.cos(b) + wy * Math.sin(b), c[1] - wx * Math.sin(b) + wy * Math.cos(b)], f = j / 4, x = mix(p0[0], e[0], f), y = mix(p0[1], e[1], f);
      let w = Math.atan2(x, y); while (w < b - 3) w += TAU; while (w > b + 3) w -= TAU;
      return V(Math.hypot(x, y), w);
    });
  });
  // the eased edge outside, following the slanted flats
  const cols = [...Array.from({ length: 361 }, (_, i) => i / 360 * TAU), ...cuts.flatMap(({ c, a }) => [-1, -0.5, 0.5, 1].map(s => (a + s * span(c, D.topZ - E) + TAU) % TAU))].sort((p, q) => p - q);
  S.grid('polish', cols.length, 3, (i, j) => { const a = cols[i], r = rim(a), t = j / 2, n = unit([t * 0.87, 1 - 0.5 * t]); return { p: at(mix(r, bezelRadius(D.topZ - E, a), t), a, z - E * t * t), n: [n[0] * Math.sin(a), n[0] * Math.cos(a), n[1]], uv: [a * 19, r] }; });
  return bolts;
}

const FLOOR = 8.08;   // [E] the bolt hole's floor: as light as the bezel from the front, so it lies shallow

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), S = new Sheets();
  shell(S);
  const bolts = flat(S);
  // bolts: a hexagon that nearly fills its round hole, points to 3 and 9 on all four; its flat top is brushed, its edges bright [R]
  for (const b of bolts) {
    const [x, y] = at(D.boltR, b, 0), R = D.boltHex / Math.cos(Math.PI / 6), r = D.boltHole, put = (q) => ({ ...q, p: [q.p[0] + x, q.p[1] + y, q.p[2]] });
    piece(S, { outline: Array.from({ length: 6 }, (_, i) => [R * Math.cos(i * Math.PI / 3), R * Math.sin(i * Math.PI / 3)]), z0: 7.6, z1: D.boltTopZ, cut: 0.06, drop: 0.05, at: put, metal: 'bolt', facet: 'polish' });
    for (const [r0, z0, r1, z1, n, g0, g1] of [[r + E, D.topZ, r, D.topZ - E, [-1, 1], 1, 1], [r, D.topZ - E, r, FLOOR, [-1, 0], 0.5, 0.25]]) S.grid('hole', 49, 2, (i, j) => { const t = i / 48 * TAU, q = j ? r1 : r0; return put({ p: [q * Math.cos(t), q * Math.sin(t), j ? z1 : z0], n: [n[0] * Math.cos(t), n[0] * Math.sin(t), n[1]], uv: [t, 0], g: j ? g1 : g0 }); });
    S.grid('hole', 49, 3, (i, j) => { const t = i / 48 * TAU, q = [0.6, r - 0.07, r][j], x = q * Math.cos(t), y = q * Math.sin(t); return put({ p: [x, y, FLOOR], n: [0, 0, 1], uv: [y, x], g: [0.92, 0.88, 0.3][j] }); });
  }
  const mats = { polish: M.polished, brush: M.brushed, flat: M.brushed, bolt: M.satin, hole: M.brushedAO }, names = { polish: 'slope and facets', brush: 'band', flat: 'flat', bolt: 'bolts', hole: 'bolt holes' };
  const add = (g, m, name, shadow = true) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = shadow; o.receiveShadow = shadow; group.add(o); return o; };
  const made = S.geometries(); for (const [key, g] of Object.entries(made)) add(g, mats[key], `bezel, ${names[key]}`);
  // the step inside: a bright rounded edge, a slope, a small ledge at the glass, then the wall; listed from the glass outwards and up
  const inside = (p) => lathe(p, { segs: 240 });
  add(inside([[[15.5, 6.6], [15.5, 7.82], [15.53, 7.87], [15.58, 7.9]], [[15.58, 7.9], [15.9, 8.0]], [[15.9, 8.0], [15.96, 8.05], [16.06, 8.21], [D.bezelIn + E, D.topZ]]].map(r => [...r].reverse())), M.polished, 'bezel, inner step');
  // underneath, and dark in the line between bezel and case
  add(inside([[[20.15, D.bezelFootZ], [19.0, D.bezelFootZ]].reverse()]), F.gap, 'bezel, underside', false);
  add(inside([[[19.75, D.caseTopZ - 0.1], [19.75, D.bezelFootZ + 0.05]]]), F.gap, 'bezel, seam', false);
  // the seal: a black cone from under the glass to the dial's edge
  add(inside([[[15.52, D.glassLowZ + 0.02], [D.ringOut + 0.2, 5.2], [D.ringOut, D.ringZ + 0.04], [D.ringOut - 0.02, D.ringZ - 0.1]]]), M.gasket, 'gasket', false);
  // the crystal: flat, with a narrow bevel round its top edge
  const R = D.glassR, z = D.glassTopZ, top = M.crystal.clone(), rim = M.crystal.clone(), inner = M.crystalInner.clone();
  top.specularIntensity = GLASS.top; rim.specularIntensity = GLASS.rim; inner.specularIntensity = GLASS.inner;
  add(lathe([[[R - 0.17, z], [R * 0.6, z], [0, z]]], { segs: 160 }), top, 'crystal', false).renderOrder = 10;
  add(lathe([[[R, z - 0.75], [R, z - 0.17]], [[R, z - 0.17], [R - 0.17, z]]], { segs: 200 }), rim, 'crystal rim', false).renderOrder = 10;
  add(lathe([[[0, D.glassLowZ], [R - 0.1, D.glassLowZ]]], { segs: 96 }), inner, 'crystal inside', false).renderOrder = 9;
  // own check: nothing outside the published 40.5 and 8.25, no point that is not a number
  const all = merge(Object.values(made).map(g => { const q = g.clone(); q.deleteAttribute('uv'); q.deleteAttribute('color'); return q; })); all.computeBoundingBox(); const q = all.boundingBox;
  if (!(q.max.x < D.caseR + 0.01 && q.min.x > -D.caseR - 0.01 && q.max.z <= D.topZ + 1e-6 && q.min.z >= D.bezelFootZ - 1e-6)) report.warnings.push(`bezel: it reaches ${q.min.x.toFixed(2)}..${q.max.x.toFixed(2)}, z ${q.min.z.toFixed(2)}..${q.max.z.toFixed(2)}`);
  return { group, dispose() { for (const m of [top, rim, inner]) m.dispose(); } };
}
