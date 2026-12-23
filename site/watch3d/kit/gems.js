// Set stones: round diamonds in a channel round a bezel, or one by one on a dial, with the metal that holds them and the light they show.
// Everything here is a function of its measures, in mm; the measures, and where they were read, are the watch's own.
//
//   relief        the painted light on small faces of metal and stone
//   turned, greyed, channel, stoneRow     a bezel with a row of stones
//   setting, smallBrilliant               a square setting on a dial and its stone
//   gemMaterial   the stones' material, tagged for the display case, which adds its glints and fire
import * as THREE from '../vendor/three.module.js';
import { DEG, TAU, bevelPlate, merge, xform } from './geo.js';

// ---------------------------------------------------------------------------------------------------------------- the light
// Metal and stones cut in flat faces: numerals, settings, the beads of a gem-set bezel. In the studio their small flat tops all mirror one grey
// patch and are lost, so each face takes part of its tone from a plain room of its own, `room`: GLSL for the brightness of the direction `d` it
// mirrors (+Z out of the dial, +Y to 12), as rooms.js does for the case. `share` is how much. The room stands still as the watch turns.
export function relief(metal, { room, share, name }) {
  const m = metal.clone(), before = metal.onBeforeCompile, key = metal.customProgramCacheKey(), vary = 'varying vec3 vCut;\n';
  m.onBeforeCompile = (s, renderer) => {
    s.vertexShader = vary + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = ( modelMatrix * vec4( normal, 0.0 ) ).xyz;');
    s.fragmentShader = `${vary}float cutRoom( vec3 d ) { ${room} }\n${s.fragmentShader.replace('#include <opaque_fragment>', `
        #ifdef USE_ENVMAP
          float drawn = ${share.toFixed(3)} * smoothstep( 0.1, 0.45, envMapIntensity );   // the display case has lamps of its own to flash in: there the metal mirrors them
          outgoingLight = mix( outgoingLight, diffuseColor.rgb * envMapIntensity * cutRoom( reflect( - inverseTransformDirection( geometryViewDir, viewMatrix ), normalize( vCut ) ) ), drawn );
        #endif
        #include <opaque_fragment>`)}`;
    before.call(m, s, renderer);
  };
  m.customProgramCacheKey = () => `${key}|relief ${name} ${share} ${room}`;
  return m;
}

// The beads: bright toward 11, black toward 5, with a dark line between; so each reads as a small round drop [R].
export const BEAD_ROOM = `float side = dot( d.xy, vec2( - 0.3, 0.95 ) );
return mix( 0.04, 1.35, smoothstep( - 0.4, 0.3, side ) ) * mix( 0.5, 1.0, smoothstep( - 0.4, 0.2, d.z ) );`;
// The stones: mostly white, some grey and here and there nearly black, and each facet goes its own way as the watch turns [R, by eye].
export const STONE_ROOM = `float a = sin( 11.0 * d.x + 3.0 * d.y + 0.4 ) + sin( 9.0 * d.y - 4.0 * d.x + 1.3 ) + 0.6 * sin( 17.0 * d.x - 13.0 * d.y );
return mix( 0.09, 1.4, smoothstep( - 2.3, - 0.1, a ) );`;
// A setting on a dial. Its bevels: near white toward 12, a black band to either side of it, a middle tone all round below; the flat frame a pale even tone,
// and steep walls dark, which are the gaps at the corners [R].
export const SETTING_ROOM = `float up = d.y / max( length( d.xy ), 0.01 );
float bevel = mix( 0.46 - 0.12 * d.x + 0.1 * up, 1.25, smoothstep( 0.7, 0.86, up ) ) * ( 1.0 - 0.75 * smoothstep( 0.1, 0.2, up ) * ( 1.0 - smoothstep( 0.38, 0.5, up ) ) );
return mix( bevel * smoothstep( - 0.45, - 0.15, d.z ), 0.9, smoothstep( 0.72, 0.8, d.z ) );`;

// Small stones on a dial: what a facet shows of the many facets under it is, by its direction, mostly white, some grey and here and
// there nearly black, and each goes its own way as the watch turns [R, by eye]. The studio's small hard lamps, a quarter of what is seen, make the sparkle.
export const SMALL_STONE_ROOM = `float a = sin( 9.0 * d.x + 2.0 * d.y + 0.4 ) + sin( 8.0 * d.y - 3.0 * d.x + 1.3 );
return mix( 0.1, 1.3, smoothstep( - 1.5, 0.35, a ) );`;

/** White stone. strength: how much of the display case's light it returns; share: of what is seen by day, how much is `room`. */
export function gemMaterial(M, { room, share, name, strength }) {
  const white = M.rhodium.clone();
  white.color.set(0xffffff); white.roughness = 0.04;
  white.userData = { ...white.userData, sparkle: { gem: true, strength } };
  return relief(white, { room, share, name });
}

// ------------------------------------------------------------------------------------------------- a bezel with a row of stones
/** Rows of [r, z, a, light(deg)] turned about the axis, with their own normals and a grey at each corner. */
export function turned(rows, segs = 320) {
  const P = [], N = [], C = [], U = [], idx = [], w = segs + 1;
  rows.forEach(([r, z, a, light], i) => {
    for (let j = 0; j <= segs; j++) {
      const t = TAU * (j % segs) / segs, c = Math.cos(t), s = Math.sin(t), g = light ? light(360 * j / segs) : 1;
      P.push(r * c, r * s, z); N.push(Math.sin(a * DEG) * c, Math.sin(a * DEG) * s, Math.cos(a * DEG));
      C.push(g, g, g); U.push(j / segs, i / rows.length);
      // two rows in one place are only a change of grey, with no face between them
      if (i && j && (r !== rows[i - 1][0] || z !== rows[i - 1][1])) { const q = i * w + j; idx.push(q - 1 - w, q - w, q, q - 1 - w, q, q - 1); }
    }
  });
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(idx);
  return g;
}

/** A copy of a metal that takes the greys. A plain clone() would lose what the watch wrote into its shader. */
export function greyed(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  c.vertexColors = true;
  return c;
}

/**
 * The channel the stones sit in, as rows for turned(): down the outer wall, over the floor, up the inner wall. outIn and outTop: the outer
 * rim's inner edge; inOut and inTop: the inner rim's outer edge; floorOut and floorIn: [r, z] of the floor's two sides; lean: its slope, degrees.
 * outer: what the outer wall mirrors, [at a gap, behind a stone] for its top and its foot; floor: what the floor mirrors at its outer side, middle and inner side.
 */
export function channel({ stones, lean, outIn, outTop, floorOut, floorIn, inOut, inTop, outer = [[0.12, 0.8], [0.06, 0.45]], floor = [0.12, 0.55, 0.08] }) {
  const dim = (v) => () => v, beside = (deg) => 0.5 + 0.5 * Math.cos((deg - 90) * DEG * stones);    // 1 behind the middle of a stone, 0 at the gaps
  const walls = (lo, hi) => (deg) => lo + (hi - lo) * beside(deg) ** 2;                              // what the walls mirror
  return [[outIn, outTop - 0.03, -82, walls(...outer[0])], [floorOut[0], floorOut[1], -82, walls(...outer[1])], [floorOut[0], floorOut[1], lean, dim(floor[0])],
    [(floorOut[0] + floorIn[0]) / 2, (floorOut[1] + floorIn[1]) / 2, lean, dim(floor[1])], [floorIn[0], floorIn[1], lean, dim(floor[2])],
    [floorIn[0], floorIn[1], 82, walls(0.05, 0.5)], [inOut, inTop - 0.05, 82, walls(0.1, 0.8)]];
}

/**
 * One stone, cut as a brilliant: table, eight stars, eight kites, sixteen girdle facets. What is seen through them is the stone's
 * underside, its facets mirrored many times over: here every face is split into pieces and each piece mirrors its own way.
 */
export function brilliant(R, seed) {
  const P = [], N = [];
  let k = seed;
  const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647, H = 0.3 * R;
  const on = (r, a, h) => [r * R * Math.sin(a), r * R * Math.cos(a), h * H], mid = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t);
  const tri = (a, b, c, lean, way) => {
    const u = a.map((v, i) => b[i] - v), v = a.map((q, i) => c[i] - q), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), s = n[2] < 0 ? -1 : 1;
    P.push(...(s < 0 ? [...a, ...c, ...b] : [...a, ...b, ...c]));
    const m = [s * n[0] / l + Math.sin(lean) * Math.sin(way), s * n[1] / l + Math.sin(lean) * Math.cos(way), s * n[2] / l], q = Math.hypot(...m);
    for (let i = 0; i < 3; i++) N.push(m[0] / q, m[1] / q, m[2] / q);
  };
  const split = (a, b, c, lean, way) => {      // in four, each leaning its own way
    const [x, y, z] = [mid(a, b), mid(b, c), mid(c, a)];
    for (const t of [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]) tri(...t, lean * (0.65 + 0.7 * rnd()), way + 1.4 * (rnd() - 0.5));
  };
  const TABLE = 0.56, STAR = 0.79, e = TAU / 8;
  for (let i = 0; i < 8; i++) {
    const a = i * e, t0 = on(TABLE, a, 1), t1 = on(TABLE, a + e, 1), s0 = on(STAR, a - e / 2, 0.55), s1 = on(STAR, a + e / 2, 0.55), g = (q) => on(1, a + q * e / 4, 0);
    // under the table: eight long arrows from the middle, with a pair of broad facets between each two
    const o = [0, 0, H], in0 = on(0.2, a, 0.93), in1 = on(0.2, a + e, 0.93), m = mid(t0, t1);      // the table a hair uneven, so that no lamp fills it whole
    tri(o, in0, in1, 0.22, a + e / 2 + Math.PI);
    for (const [p, q, way] of [[in0, t0, a - 0.5], [in1, t1, a + e + 0.5]]) { const b = mid(in0, in1), c = mid(p, q, 0.55); c[2] = 0.97 * H; tri(p, c, b, 0.5, way + Math.PI); tri(c, q, m, 0.32, way); tri(c, m, b, 0.16, way + 1.4); }
    split(t0, s1, t1, 0.34, a + e / 2);
    split(t0, s0, g(0), 0.3, a - 0.7); split(t0, g(0), s1, 0.3, a + 0.7);
    tri(s1, g(0), g(1), 0.4, a + e / 8 + Math.PI); tri(s1, g(1), g(2), 0.25, a + 3 * e / 8);
    tri(s1, g(2), g(3), 0.4, a + 5 * e / 8 + Math.PI); tri(s1, g(3), on(1, a + e, 0), 0.25, a + 7 * e / 8);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2));
  return geo;
}

/**
 * A row of stones round a bezel, the first at 12, and the beads that hold them: { stones, beads }, two geometries.
 *   stones, r, radius, girdle, lean   how many; the circle of their middles; a stone's radius; its girdle's height; the slope it lies on, degrees
 *   pairs   two beads in each gap for every [r, half width, half length], each leaning over its stone;  bead   their half height
 *   shape   (half width, half length, half height, side: -1 or 1, inner: at the inner wall) => one bead about its own middle; left out: a round one
 */
export function stoneRow({ stones, r, radius, girdle, lean, pairs, bead, shape = null }) {
  const step = 360 / stones, hours = Array.from({ length: stones }, (_, i) => i * step);
  /** Turns a stone made at the middle, looking up, to its seat at `deg` clockwise from 12. */
  const seated = (g, deg) => xform(xform(g, { rx: -lean * DEG, t: [0, r, girdle] }), { rz: -deg * DEG });
  const beads = (deg) => {
    const list = [];
    for (const [at, wide, long] of pairs) for (const s of [-1, 1]) {
      const g = shape ? shape(wide, long, bead, s, at < r) : xform(new THREE.SphereGeometry(1, 10, 6), { s: [wide, long, bead] }), z = girdle - (at - r) * Math.tan(lean * DEG);
      list.push(xform(g, { rx: -lean * DEG, t: [s * (wide + 0.015), at, z + 0.03] }));
    }
    return list.map((g) => xform(g, { rz: -(deg + step / 2) * DEG }));
  };
  // no two stones sit quite alike: turned any way, and up to 3 degrees off the ring's slope
  const set = (deg, i) => seated(xform(xform(brilliant(radius, 7 + 131 * i), { rz: (i * 47 % 45) * DEG }), { rx: 3 * Math.sin(i * 2.4) * DEG, ry: 3 * Math.cos(i * 4.1) * DEG }), deg);
  return { stones: merge(hours.map(set)), beads: merge(hours.flatMap(beads)) };
}

// ----------------------------------------------------------------------------------------------------------- a stone on a dial
/** The edge of a square with its corners cut off, at an angle: how far from the middle. */
export const edgeAt = (half, cut, a) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return half / Math.max(c, s, (c + s) / (2 - cut)); };

/** The edge of a square with rounded corners, at an angle: how far from the middle. */
export const roundAt = (half, round, a) => {
  const x = Math.abs(Math.cos(a)), y = Math.abs(Math.sin(a)), c = Math.max(x, y), s = Math.min(x, y), m = half - round;
  return half * s / c <= m ? half / c : m * (c + s) + Math.sqrt(Math.max(0, round * round - (m * (c - s)) ** 2));
};

function soup(P, N = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2));
  if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals();   // no shared corners: flat faces, sharp edges
  return g;
}

/**
 * A square setting for one round stone, open in its middle and held at four claws; its middle at 0, 0, its foot at height z.
 *   steps   from the foot of the outer wall in to the wall round the stone: [half width, corner, height over z]
 *   edge    how far the edge is from the middle: edgeAt (corner: the share cut off) or roundAt (corner: its radius, mm)
 *   stone   the stone's radius;  prong   { from, to, wide, high }: a claw along the diagonal, radii, width and height
 */
export function setting({ steps, prong: claw, stone, z, edge = edgeAt }) {
  const P = [], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), angles = new Set(), even = edge === edgeAt ? 48 : 96;
  for (let i = 0; i < even; i++) angles.add(+(TAU * i / even).toFixed(6));
  if (edge === edgeAt) for (const [, cut] of steps) for (let q = 0; q < 4; q++) for (const e of [-1, 1]) angles.add(+((TAU + q * TAU / 4 + e * Math.atan(1 - cut)) % TAU).toFixed(6));
  const around = [...angles].sort((a, b) => a - b), rim = [[stone + 0.012, 0.33], [stone, 0.31], [stone, 0.1]];
  const rows = steps.map(([half, cut, h]) => around.map((a) => { const r = edge(half, cut, a); return [r * Math.cos(a), r * Math.sin(a), z + h]; }));
  for (const [r, h] of rim) rows.push(around.map((a) => [r * Math.cos(a), r * Math.sin(a), z + h]));
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < around.length; i++) { const k = (i + 1) % around.length; quad(rows[j - 1][i], rows[j - 1][k], rows[j][k], rows[j][i]); }
  const prong = [0, 1, 2, 3].map((q) => {
    const a = (q + 0.5) * TAU / 4, w = claw.wide / 2, at = (r, e) => [r * Math.cos(a) - e * Math.sin(a), r * Math.sin(a) + e * Math.cos(a)];
    return bevelPlate([at(claw.to, -w * 0.8), at(claw.from, -w), at(claw.from, w), at(claw.to, w * 0.8)], z + 0.15, z + claw.high, 0.05);
  });
  return merge([soup(P), ...prong]);
}

const UNDER = [[21, 0], [9, 14], [30, -9], [13, 6], [24, 11], [6, -16], [17, 3], [34, 9]];     // [E] lean and twist of those pieces, degrees, repeated
/**
 * One stone, cut as a brilliant: eight star facets, eight kites and sixteen girdle facets round the table. What is seen through the table are
 * the facets of the stone's underside: here the table itself is split into their star, each piece mirroring its own way.
 * radius in mm; table and star: radii of the table and of the star's points, shares of it; its girdle `low` over z, its table `rise` over that.
 */
export function smallBrilliant({ radius: R, z, table: wide, star: mid, low, rise }) {
  const P = [], N = [], z0 = z + low, z1 = z0 + rise;
  const on = (r, a, h) => [r * R * Math.cos(a), r * R * Math.sin(a), h], sub = (a, b) => a.map((v, i) => v - b[i]);
  const tri = (a, b, c, n = null) => {
    const u = sub(b, a), v = sub(c, a), f = n || [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...f);
    P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) N.push(f[0] / l, f[1] / l, f[2] / l);
  };
  const table = (k) => on(wide, k * TAU / 8, z1), star = (k) => on(mid, (k + 0.5) * TAU / 8, z0 + rise * 0.58), girdle = (i) => on(1, i * TAU / 16, z0);
  for (let k = 0; k < 8; k++) {
    tri(table(k), star(k), table(k + 1));
    tri(table(k), star(k - 1), girdle(2 * k)); tri(table(k), girdle(2 * k), star(k));
    tri(star(k), girdle(2 * k), girdle(2 * k + 1)); tri(star(k), girdle(2 * k + 1), girdle(2 * k + 2));
    const a = table(k), b = table(k + 1), m = a.map((v, i) => (v + b[i]) / 2), c = [0, 0, z1];
    for (let e = 0; e < 2; e++) {
      const [lean, twist] = UNDER[(2 * k + e) % UNDER.length], t = (k + 0.25 + 0.5 * e) * TAU / 8 + twist * DEG, s = Math.sin(lean * DEG);
      tri(c, e ? m : a, e ? b : m, [s * Math.cos(t), s * Math.sin(t), Math.cos(lean * DEG)]);
    }
  }
  return soup(P, N);
}
