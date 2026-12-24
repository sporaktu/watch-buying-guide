// The Calatrava's bezel and glass: the fine groove over the case, the upright polished flange, two rows of Clous de Paris, the polished rail,
// the wall between dial and glass, and the box shaped sapphire.
//
// The hobnails, read off the maker's pictures. Both fronts unrolled and folded on 2.5 degrees (39.3 px a mm, sixteen points averaged): 144 to a
// row, the two rows lined up. The outlines of the four side pictures at 12 and 6 give the profile: each row is a sawtooth. Its outer face climbs
// steeply from the row's lower edge to the point; its inner face runs back level with the point to the next row's foot, so seen from the front it
// mirrors the camera and is the dark triangle under every point. V-shaped grooves part the points; a groove begins a little way up the outer
// face, which leaves a strip of that face unbroken along the foot: the fine line between the rows.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, TAU } from '../../kit/geo.js';
import { lifted } from './finish.js';
import { roomy, glow, KEEP } from './case.js';

const SEGS = 288;
// [R] radii off the folded fronts (+-0.01), heights off the side pictures' outlines (+-0.03, set to end at dims' nailZ1).
//   foot   the row's lower outer edge     tip   where a groove begins on the outer face     top  the point     back  where the groove ends
const ROWS = [
  { foot: [19.44, 4.17], tip: 19.385, top: [19.06, 4.462], back: 18.715, end: [18.695, 4.45] },
  { foot: [18.695, 4.45], tip: 18.635, top: [18.315, 4.722], back: 17.965, end: [17.94, 4.71] },
];

/** All the points as flat faces: positions, normals, shades. Eight triangles a point. */
function hobnails(n, turn) {
  const P = [], N = [], C = [], step = TAU / n;
  const at = (r, a, z) => [r * Math.sin(a), r * Math.cos(a), z];
  const face = (pts, greys, least) => {
    const [a, b, c] = pts, u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]);
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const up = m[2] > 0 ? 1 : -1, l = Math.hypot(...m) * up; m = m.map((x) => x / l);
    for (let i = 1; i + 1 < pts.length; i++) for (const k of up > 0 ? [0, i, i + 1] : [0, i + 1, i]) { P.push(...pts[k]); N.push(...m); C.push(least * greys[k], greys[k]); }
  };
  /** Height at (r, a) of the plane through three points. */
  const onPlane = ([a, b, c], r, w) => { const u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], [x, y] = at(r, w, 0); return a[2] - (m[0] * (x - a[0]) + m[1] * (y - a[1])) / m[2]; };
  const INNER = 0.12;                      // [R] the fronts and pp6119r_206431: the level inner faces are the darkest everywhere, for they look at the glass's edge and the camera
  const LOW = 0.82;                        // [E] the corners at the bottom of a groove see less of the room than a point does
  for (const row of ROWS) for (let i = 0; i < n; i++) {
    const a = turn * Math.PI / 180 + i * step, b = a + step, top = at(row.top[0], (a + b) / 2, row.top[1]);
    const f0 = at(row.foot[0], a, row.foot[1]), f1 = at(row.foot[0], b, row.foot[1]), e0 = at(row.end[0], a, row.end[1]), e1 = at(row.end[0], b, row.end[1]);
    const out = [f0, f1, top], inn = [e0, e1, top], zt = onPlane(out, row.tip, a), zb = onPlane(inn, row.back, a);
    const t0 = at(row.tip, a, zt), t1 = at(row.tip, b, zt), b0 = at(row.back, a, zb), b1 = at(row.back, b, zb);
    face([top, t0, f0, f1, t1], [1, LOW, 0.9, 0.9, LOW], 1.75); face([top, b0, e0, e1, b1], [INNER, INNER, INNER, INNER, INNER], 0.3);
    face([top, t0, b0], [1, LOW, LOW], 1.15); face([top, t1, b1], [1, LOW, LOW], 2.2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(C, 2));
  return g;
}

/**
 * The points' gold. glow.x is a face's share of the floor, glow.y how much of all its light it keeps. The floor is one level but for two shades that
 * lie where the maker's fronts have them: the outer faces turn dark where they look out towards 3, the grooves' faces a little deeper towards 9.
 */
const facets = (m) => roomy(m, { box: 0.5, floor: '( 1.0 - 0.8 * smoothstep( 0.35, 0.9, way.x ) ) * ( 1.0 - 0.35 * smoothstep( 0.1, 0.7, - way.x ) )', shade: KEEP });

/** A face of the glass that mirrors with strength k, and less the flatter you look at it: a real one would turn white there and hide the dial. */
export function calm(m, k, most = 0.07) {      // most: light the glass may add; without a limit a lamp mirrored in it turned the silver dial pure white
  m.specularIntensity = k;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= mix(0.1, 1.0, smoothstep(0.12, 0.62, abs(dot(normalize(normal), normalize(vViewPosition)))));\noutgoingLight /= 1.0 + max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) / ' + most.toFixed(3) + ';\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `6119 calm glass ${most}`;
  return m;
}

/** A quarter round from a to b that leaves a along the way to the corner c. */
const round = (a, c, b, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });

export function buildBezel({ M, F, D, report }) {
  const group = new THREE.Group(), own = []; group.name = 'bezel';
  const mine = (x) => { own.push(x); return x; };
  const add = (g, m, name, glass = 0) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !glass; o.renderOrder = glass; group.add(o); return o; };
  const R = D.caseR, z0 = D.seam1, zf = D.flangeTop, RAIL_IN = D.railR1, WALL_EDGE = D.wallEdge, WALL = [[D.wallR, 0], [D.wallR + 0.05, 0.3], [WALL_EDGE - 0.04, 0.86]];

  // --- the hobnails
  const nails = mine(facets(F.goldSharp.clone()));
  add(hobnails(D.nailCount, D.nailTurn), nails, 'bezel hobnails');

  // --- the flange below them and the rail inside them
  const wallTop = 4.96, z1 = D.railTop;    // [R] the side pictures' outline: the rail stands upright to here, then rolls over within 0.15
  const flange = [
    [[18.8, z0], [R - 0.03, z0]], round([R - 0.03, z0], [R, z0], [R, z0 + 0.03], 3), [[R, z0 + 0.03], [R, zf - 0.07]],
    [...round([R, zf - 0.07], [R, zf], [R - 0.05, zf + 0.01], 5), [19.42, zf + 0.012]],
  ];
  const rail = [
    [[17.96, D.railZ0 - 0.012], [17.85, D.railZ0 - 0.006]], round([17.85, D.railZ0 - 0.006], [17.82, D.railZ0], [17.815, D.railZ0 + 0.03], 3),
    [[17.815, D.railZ0 + 0.03], ...round([17.8, wallTop], [17.785, 5.075], [17.66, 5.105], 8), [17.56, 5.146], [17.45, 5.183], [17.36, z1 - 0.032], ...round([17.31, z1 - 0.02], [RAIL_IN + 0.005, z1], [RAIL_IN, z1 - 0.06], 5)],
    [[RAIL_IN, z1 - 0.06], [RAIL_IN, D.wallTop]],
  ];
  // the groove's floor is gold too, in the shade of its walls
  const floor = glow(lathe([[[R - 0.08, D.seam0 - 0.1], [R - 0.08, z0 + 0.08]]], { segs: SEGS }), 0.3, 0.4);
  add(merge([glow(lathe([...flange, ...rail], { segs: SEGS })), floor]), mine(roomy(F.gold.clone(), { shade: KEEP })), 'bezel');

  // --- the seal round the glass
  add(lathe([[[RAIL_IN + 0.05, 5.07], [D.glassR + 0.01, 5.07]]], { segs: 160 }), F.gasket, 'bezel gasket');

  // --- between dial and glass: pale, for it mirrors the bright dial and the glass's edge; a crisp step half way up
  const pale = mine(F.goldFlat.clone()); pale.roughness = 0.42;
  // [R] front pictures: one even cream all the way round on the rose gold, (231,211,193) to (241,225,212); a neutral light grey on the white, about (204,200,201)
  if (F.metal === 'white') { pale.color.setRGB(0.6, 0.555, 0.53); lifted(pale, 0.47, 0.26); } else { pale.color.lerp(new THREE.Color(1, 1, 1), 0.5); lifted(pale, 0.66, 0.34); }
  const zw = (h) => D.dialTop + h, low = WALL.map(([r, h]) => [r, zw(h)]), last = low[low.length - 1];
  const wall = add(lathe([[[low[0][0], D.dialTop - 0.2], low[0]], [...low], [last, [WALL_EDGE + 0.05, last[1] + 0.012]], [[WALL_EDGE + 0.05, last[1] + 0.012], [16.7, 3.9], [D.wallTopR, D.wallTop]], [[D.wallTopR, D.wallTop], [RAIL_IN + 0.1, D.wallTop]]].map((run) => [...run].reverse()), { segs: 200 }), pale, 'wall round the dial');
  wall.receiveShadow = wall.castShadow = false;

  // --- the sapphire. [R] the side pictures' outline: out of the rail the edge leans in at 45 degrees up to (16.5, 5.87) and there turns
  // on a small round into the top, which is domed by 0.18
  const shell = (m, k, most = F.metal === 'white' ? 0.07 : 0.025) => calm(mine(m.clone()), k, most), rim = D.glassEdgeR, top = (r) => D.glassTop - (D.glassTop - D.glassEdge) * (r / rim) ** 2;
  const sheet = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const r = a + (b - a) * i / n; return [r, f(r)]; });
  const G = D.glassR, turnIn = round([16.6, 5.78], [16.49, 5.905], [16.32, top(16.32)], 8);
  add(lathe([sheet(() => D.glassTop - D.glassT, 0, 16.75, 6)], { segs: 128 }), shell(M.crystalInner, 0.03), 'crystal underside', 19);
  add(lathe([sheet(top, 16.32, 0, 20)], { segs: 160 }), shell(M.crystal, 0.07), 'crystal', 20);
  add(lathe([[[G, D.wallTop + 0.02], [G, 5.17]], [[G, 5.17], [16.6, 5.78]], turnIn], { segs: 240 }), shell(M.crystal, 0.2, 0.09), 'crystal edge', 21);

  const triangles = group.children.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0), need = (ok, text) => { if (!ok) report.warnings.push(`bezel: ${text}`); };
  need(triangles <= 60000, `${triangles} triangles, over 60000`);
  need(D.minuteL < WALL[0][0] - 0.1, 'the minute hand touches the wall');
  need(Math.abs(ROWS[1].end[1] - D.nailZ1) < 0.02 && ROWS[0].foot[1] > zf, 'the hobnails do not meet the rail or the flange');
  report.bezel = { triangles };
  return { group, dispose: () => { for (const x of own) x.dispose(); } };
}
