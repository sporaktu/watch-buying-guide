// The dial with ten diamonds: round stones in eight-sided gold settings, turned to the centre, at every hour but 12 (the coronet) and 3 (the date),
// and a railroad track with small Roman figures at the hours. Read off Rolex's bare dial 126331-0003 at 30.1 px a mm, each setting turned upright
// and enlarged; checked on 126333-0011 and 126334-0015. All ten settings are one shape.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, bevelPlate, merge, xform } from '../../kit/geo.js';
import { onCircle } from '../../kit/type.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  // ---------------------------------------------------------------------------------------------------------------- the track
  const RING = size.own('diamonds', 'RING', { inner: 13.9, outer: 14.58, line: 0.085, bar: 0.08, open: true });      // [R] the outer circle runs on under SWISS MADE
  const FIGURES = { 0: 'XII', 5: 'I', 10: 'II', 15: 'III', 20: 'IIII', 25: 'V', 35: 'VII', 40: 'VIII', 45: 'IX', 50: 'X', 55: 'XI' };
  const STEP = { II: 0.29, IX: 0.62, XI: 0.62, VI: 0.52 }, HALF_X = 0.2, HALF_V = 0.19, FIGURE_PEN = 0.09;    // [R] from middle to middle of two letters; pen
  function track(x, { railroad }) {
    if (RING.figures === false) { railroad(x, { ...RING }); return; }     // the 36's track is whole, with no figures
    railroad(x, { ...RING, skip: Object.keys(FIGURES).map(Number) });
    x.lineCap = 'butt'; x.lineWidth = FIGURE_PEN;
    const h = RING.outer - RING.inner, line = (a, b) => { x.beginPath(); x.moveTo(a, 0); x.lineTo(b, h); x.stroke(); };
    for (const [minute, text] of Object.entries(FIGURES)) onCircle(x, RING.inner, minute * 6, () => {
      const at = [0]; for (let i = 1; i < text.length; i++) at.push(at[i - 1] + STEP[text[i - 1] + text[i]]);
      const wide = (c) => (c === 'X' ? HALF_X : c === 'V' ? HALF_V : 0), mid = (at[0] - wide(text[0]) + at.at(-1) + wide(text.at(-1))) / 2;
      [...text].forEach((c, i) => {
        const m = at[i] - mid;
        if (c === 'I') line(m, m);
        else if (c === 'V') { line(m, m - HALF_V); line(m, m + HALF_V); } else { line(m - HALF_X, m + HALF_X); line(m + HALF_X, m - HALF_X); }
      });
    });
  }

  // ------------------------------------------------------------------------------------------------------------- the settings
  const HOURS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11];
  // [R] mm; `r` is the mean of 12.06 at 11 and at 1 and 11.92 at 6: Rolex's camera stands a little low. `cut`: how much of a side its corners take, as a share of half the setting's width. Heights are over the dial [E].
  const SET = size.own('diamonds', 'SET', { r: 11.99, half: 1.205, cut: 0.28, stone: 0.735 });
  // From the foot of the outer wall in to the wall round the stone: [half width, share cut off at the corners, height]. The frame inside the
  // broad bevel has more of its corners cut off, so a black gap shows at each corner and nowhere else.
  const STEPS = size.own('diamonds', 'STEPS', [[1.205, 0.28, -0.02], [1.205, 0.28, 0.14], [0.99, 0.3, 0.36], [0.975, 0.3, 0.36], [0.965, 0.3, 0.06], [0.955, 0.55, 0.3], [0.945, 0.56, 0.33]]);
  const PRONG = size.own('diamonds', 'PRONG', { from: 0.88, to: 0.6, wide: 0.27, high: 0.42 });
  /** The edge of a square with its corners cut off, at an angle: how far from the middle. */
  const edgeAt = (half, cut, a) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return half / Math.max(c, s, (c + s) / (2 - cut)); };

  function soup(P, N = null) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2));
    if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals();   // no shared corners: flat faces, sharp edges
    return g;
  }
  function setting() {
    const P = [], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), angles = new Set();
    for (let i = 0; i < 48; i++) angles.add(+(TAU * i / 48).toFixed(6));
    for (const [, cut] of STEPS) for (let q = 0; q < 4; q++) for (const e of [-1, 1]) angles.add(+((TAU + q * TAU / 4 + e * Math.atan(1 - cut)) % TAU).toFixed(6));
    const around = [...angles].sort((a, b) => a - b), z = D.dialZ;
    const rows = STEPS.map(([half, cut, h]) => around.map((a) => { const r = edgeAt(half, cut, a); return [r * Math.cos(a), r * Math.sin(a), z + h]; }));
    for (const [r, h] of [[SET.stone + 0.012, 0.33], [SET.stone, 0.31], [SET.stone, 0.1]]) rows.push(around.map((a) => [r * Math.cos(a), r * Math.sin(a), z + h]));
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < around.length; i++) { const k = (i + 1) % around.length; quad(rows[j - 1][i], rows[j - 1][k], rows[j][k], rows[j][i]); }
    const prong = [0, 1, 2, 3].map((q) => {
      const a = (q + 0.5) * TAU / 4, w = PRONG.wide / 2, at = (r, e) => [r * Math.cos(a) - e * Math.sin(a), r * Math.sin(a) + e * Math.cos(a)];
      return bevelPlate([at(PRONG.to, -w * 0.8), at(PRONG.from, -w), at(PRONG.from, w), at(PRONG.to, w * 0.8)], z + 0.15, z + PRONG.high, 0.05);
    });
    return merge([soup(P), ...prong]);
  }

  /**
   * One stone, cut as a brilliant: eight star facets, eight kites and sixteen girdle facets round the table. What is seen through the table are
   * the facets of the stone's underside: here the table itself is split into their star, each piece mirroring its own way.
   */
  const STONE = size.own('diamonds', 'STONE', { table: 0.56, star: 0.78, low: 0.2, rise: 0.17 });                        // shares of its radius; heights over the dial, mm
  const UNDER = [[21, 0], [9, 14], [30, -9], [13, 6], [24, 11], [6, -16], [17, 3], [34, 9]];     // [E] lean and twist of those pieces, degrees, repeated
  function stone() {
    const P = [], N = [], R = SET.stone, z0 = D.dialZ + STONE.low, z1 = z0 + STONE.rise;
    const on = (r, a, z) => [r * R * Math.cos(a), r * R * Math.sin(a), z], sub = (a, b) => a.map((v, i) => v - b[i]);
    const tri = (a, b, c, n = null) => {
      const u = sub(b, a), v = sub(c, a), f = n || [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...f);
      P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) N.push(f[0] / l, f[1] / l, f[2] / l);
    };
    const table = (k) => on(STONE.table, k * TAU / 8, z1), star = (k) => on(STONE.star, (k + 0.5) * TAU / 8, z0 + STONE.rise * 0.58), girdle = (i) => on(1, i * TAU / 16, z0);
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
  const placed = (g, hour) => xform(g, { rz: -hour * 30 * DEG, t: [SET.r * Math.sin(hour * 30 * DEG), SET.r * Math.cos(hour * 30 * DEG), 0] });
  const outlines = HOURS.map((hour) => {
    const c = Math.cos(hour * 30 * DEG), s = Math.sin(hour * 30 * DEG), a = SET.half, b = a * (1 - SET.cut);
    return [[[a, b], [b, a], [-b, a], [-a, b], [-a, -b], [-b, -a], [b, -a], [a, -b]].map(([t, q]) => [t * c + (q + SET.r) * s, (q + SET.r) * c - t * s])];
  });

  // The bevels: near white toward 12, a black band to either side of it, a middle tone all round below; the flat frame a pale even tone,
  // and steep walls dark, which are the gaps at the corners [R].
  const SETTING_ROOM = `float up = d.y / max( length( d.xy ), 0.01 );
  float bevel = mix( 0.46 - 0.12 * d.x + 0.1 * up, 1.25, smoothstep( 0.7, 0.86, up ) ) * ( 1.0 - 0.75 * smoothstep( 0.1, 0.2, up ) * ( 1.0 - smoothstep( 0.38, 0.5, up ) ) );
  return mix( bevel * smoothstep( - 0.45, - 0.15, d.z ), 0.9, smoothstep( 0.72, 0.8, d.z ) );`;

  // The stones: what a facet shows of the many facets under it is, by its direction, mostly white, some grey and here and there nearly black, and
  // each goes its own way as the watch turns [R, by eye]. The studio's small hard lamps, a quarter of what is seen, make the sparkle.
  const STONE_ROOM = `float a = sin( 9.0 * d.x + 2.0 * d.y + 0.4 ) + sin( 8.0 * d.y - 3.0 * d.x + 1.3 );
  return mix( 0.1, 1.3, smoothstep( - 1.5, 0.35, a ) );`;

  function stoneMaterial(M, relief) {
    const white = M.rhodium.clone();
    white.color.set(0xffffff); white.roughness = 0.04;
    white.userData = { ...white.userData, sparkle: { gem: true, strength: 4 } };     // in the display case the kit adds its glints and fire; the stones' own light is kept up
    return relief(white, { room: STONE_ROOM, share: 0.75, name: 'stone' });
  }

  const diamonds = {
    bars: null, crest: size.own('diamonds', 'CREST', [9.68, 13.33]), raise: 0, track, outlines,        // [R] the coronet of the baton dials, a third of a mm higher
    // one stone of a given radius, its girdle at z = 0, for the set numerals
    roundStone: (r) => stone().translate(0, 0, -(D.dialZ + STONE.low)).scale(r / SET.stone, r / SET.stone, 0.8),
    stoneMaterial,
    make: ({ M, F, relief }) => {
      const each = (make) => merge(HOURS.map((h) => placed(make(), h)));
      return [[each(setting), relief(F.gold, { room: SETTING_ROOM, share: 0.9, name: 'setting' }), 'marker settings'], [each(stone), stoneMaterial(M, relief), 'marker stones']];
    },
  };

  return { diamonds };
};
