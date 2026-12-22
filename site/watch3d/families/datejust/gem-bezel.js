// The bezel set with diamonds: a channel between two polished rims, sloping like the smooth bezel, and in it one row of round stones,
// each held by four beads of the ring's own metal.
//
// Read off Rolex's fronts of 126283RBR-0003, 126284RBR-0007 and 126281RBR-0001 at 45.8 px a mm, the ring unwrapped round the dial's
// centre: the count (even spacing fitted to each picture's light and colour: 52 fits three times better than its neighbours in all
// three), a stone at 12, the radii of rims, stones and beads. Heights and the slope are off the side view of 126284RBR-0011.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, merge, xform } from '../../kit/geo.js';
import { relief } from './relief.js';
import bezel from './bezel.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;
  const { turned, greyed } = size.part(bezel);

  // The 36's, the only size built so far that Rolex sells with it. A size that has one gives its own.
  const SET = size.own('gem-bezel', 'SET', { stones: 52, r: 16.57, radius: 0.92, girdle: 7.74, lean: 28 });     // [M] the count; [R] mm: circle of the stones' middles, a stone, its girdle's height, degrees
  const RIM = size.own('gem-bezel', 'RIM', { out: 17.8, outTop: 7.4, outIn: 17.64, floorOut: [17.56, 7.02], floorIn: [15.83, 7.94], inOut: 15.77, inTop: 8.42, lip: [15.51, 8.1] });   // [R]
  const SLIT_R = size.own('bezel', 'SLIT_R', 19.2), FOOT_Z = size.own('bezel', 'FOOT_Z', 5.56);
  const step = 360 / SET.stones;
  /** 1 behind the middle of a stone, 0 at the gaps: what the channel's walls mirror. */
  const beside = (deg) => 0.5 + 0.5 * Math.cos((deg - 90) * DEG * SET.stones);

  /** The ring without its stones, as rows of the section from the foot over the outer rim, across the channel's floor and over the inner rim. */
  function ring() {
    const { out, outTop, outIn, floorOut, floorIn, inOut, inTop, lip } = RIM, lean = SET.lean, one = () => 1, dim = (v) => () => v;
    const walls = (lo, hi) => (deg) => lo + (hi - lo) * beside(deg) ** 2;
    return [
      [[SLIT_R, D.seatZ - 0.08, 90, dim(0.05)], [SLIT_R, D.bezelZ0, 90, dim(0.05)], [SLIT_R, D.bezelZ0, 180, dim(0.05)], [D.bezelBaseR, D.bezelZ0, 180, dim(0.05)],
        [D.bezelBaseR, D.bezelZ0, 118, dim(0.2)], [out - 0.03, 6.52, 112, dim(0.24)], [out - 0.03, 6.52, 95, one], [out, 6.62, 90, one], [out, outTop - 0.08, 90, one],
        [out - 0.02, outTop - 0.02, 48, one], [out - 0.07, outTop, 6, one], [outIn + 0.03, outTop, 0, one], [outIn, outTop - 0.03, -60, one]],
      [[outIn, outTop - 0.03, -82, walls(0.12, 0.8)], [floorOut[0], floorOut[1], -82, walls(0.06, 0.45)], [floorOut[0], floorOut[1], lean, dim(0.12)],
        [(floorOut[0] + floorIn[0]) / 2, (floorOut[1] + floorIn[1]) / 2, lean, dim(0.55)], [floorIn[0], floorIn[1], lean, dim(0.08)],
        [floorIn[0], floorIn[1], 82, walls(0.05, 0.5)], [inOut, inTop - 0.05, 82, walls(0.1, 0.8)]],
      [[inOut, inTop - 0.05, 60, one], [inOut - 0.03, inTop - 0.01, 30, one], [inOut - 0.07, inTop, 6, one], [inOut - 0.15, inTop - 0.01, -14, one],
        [inOut - 0.17, inTop - 0.03, -50, dim(0.4)], [lip[0], lip[1], -65, dim(0.12)], [D.bezelInnerR, lip[1] - 0.12, -90, dim(0.05)], [D.bezelInnerR, FOOT_Z, -90, dim(0.05)]],
    ];
  }

  /** Turns a stone or a bead made at the middle, looking up, to its seat: `t` mm along the slope outward and `s` mm to the side of the stone at `deg` clockwise from 12. */
  const seated = (g, deg) => xform(xform(g, { rx: -SET.lean * DEG, t: [0, SET.r, SET.girdle] }), { rz: -deg * DEG });

  /**
   * One stone, cut as a brilliant: table, eight stars, eight kites, sixteen girdle facets. What is seen through them is the stone's
   * underside, its facets mirrored many times over: here every face is split into pieces and each piece mirrors its own way.
   */
  function brilliant(R, seed) {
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

  /** The four beads of the gap after the stone at `deg`: a pair at the channel's outer wall, a pair at the inner one, each bead leaning over its stone. */
  function beads(deg) {
    const list = [];
    for (const [r, wide, long] of [[17.22, 0.235, 0.24], [15.99, 0.21, 0.24]]) for (const s of [-1, 1]) {
      const g = new THREE.SphereGeometry(1, 10, 6), z = SET.girdle - (r - SET.r) * Math.tan(SET.lean * DEG);
      list.push(xform(xform(g, { s: [wide, long, 0.24] }), { rx: -SET.lean * DEG, t: [s * (wide + 0.015), r, z + 0.03] }));
    }
    return list.map((g) => xform(g, { rz: -(deg + step / 2) * DEG }));
  }

  // The beads: bright toward 11, black toward 5, with a dark line between; so each reads as a small round drop [R].
  const BEAD_ROOM = `float side = dot( d.xy, vec2( - 0.3, 0.95 ) );
  return mix( 0.04, 1.35, smoothstep( - 0.4, 0.3, side ) ) * mix( 0.5, 1.0, smoothstep( - 0.4, 0.2, d.z ) );`;
  // The stones: mostly white, some grey and here and there nearly black, and each facet goes its own way as the watch turns [R, by eye].
  const STONE_ROOM = `float a = sin( 11.0 * d.x + 3.0 * d.y + 0.4 ) + sin( 9.0 * d.y - 4.0 * d.x + 1.3 ) + 0.6 * sin( 17.0 * d.x - 13.0 * d.y );
  return mix( 0.09, 1.4, smoothstep( - 2.3, - 0.1, a ) );`;

  async function buildGemBezel({ M, F, report }) {
    const group = new THREE.Group(), metal = greyed(F.bezel), hours = Array.from({ length: SET.stones }, (_, i) => i * step);
    const white = M.rhodium.clone();
    white.color.set(0xffffff); white.roughness = 0.04;
    white.userData = { ...white.userData, sparkle: { gem: true, strength: 2.6 } };    // in the display case the kit adds its glints and fire; the stones' own light is kept up
    let triangles = 0;
    const add = (geo, mat, name) => {
      const mesh = new THREE.Mesh(geo, mat); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
      triangles += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    };
    for (const [i, rows] of ring().entries()) add(turned(rows, SET.stones * 8), metal, ['bezel, outer rim', 'bezel, channel', 'bezel, inner rim'][i]);
    const bead = relief(F.bezel, { room: BEAD_ROOM, share: 0.92, name: 'bead' });
    bead.roughness = 0.24;                                    // each is a pixel or two wide in most views: a sharp mirror would only flicker
    add(merge(hours.flatMap(beads)), bead, 'bezel, beads');
    // no two stones sit quite alike: turned any way, and up to 3 degrees off the ring's slope
    const set = (deg, i) => seated(xform(xform(brilliant(SET.radius, 7 + 131 * i), { rz: (i * 47 % 45) * DEG }), { rx: 3 * Math.sin(i * 2.4) * DEG, ry: 3 * Math.cos(i * 4.1) * DEG }), deg);
    add(merge(hours.map(set)), relief(white, { room: STONE_ROOM, share: 0.85, name: 'bezel stone' }), 'bezel, stones');
    report.bezel = { stones: SET.stones, across: 2 * RIM.out, triangles };
    return { group };
  }

  return { buildGemBezel };
};
