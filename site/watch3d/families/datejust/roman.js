// The two dials with Roman numerals: applied metal ones with a railroad track, and the slate dial's black ones with a green rim, which keep
// the baton dials' minute figures and one lumed baton, at 9. Read off Rolex's bare dials 126303-0023, 126300-0027 and 126301-0015 at
// 30.1 px a mm, each numeral turned upright and enlarged. There is no XII (the coronet) and no III (the date); four is IIII.
// A numeral is drawn along the circle: `t` mm clockwise from its hour, `r` from the dial's centre, tops outward.
import * as THREE from '../../vendor/three.module.js';
import { DEG, bevelPlate, insetPoly, merge, polyArea } from '../../kit/geo.js';
import { calm } from './finish.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  /** A polygon of one hour, in the dial's own mm, anticlockwise. */
  const placed = (poly, hour) => {
    const c = Math.cos(hour * 30 * DEG), s = Math.sin(hour * 30 * DEG), out = poly.map(([t, r]) => [t * c + r * s, r * c - t * s]);
    return polyArea(out) < 0 ? out.reverse() : out;
  };
  /** A stroke from the foot to the top of a letter: middles and widths, measured along the circle; `cut`: how much its outer corner is lower. */
  const leg = (foot, top, w0, w1, r0, r1, cut = 0) => {
    const lean = Math.sign(top - foot), a = lean < 0 ? cut : 0, b = lean > 0 ? cut : 0;
    return [[foot - w0 / 2, r0], [foot + w0 / 2, r0], [top + w1 / 2, r1 - b], [top - w1 / 2, r1 - a]];
  };

  // ------------------------------------------------------------------------------------------------------- the plain numerals
  // [R] all of it, mm. Each letter: the middle of its width at half height, and how many degrees it leans clockwise.
  const PLAIN = size.own('roman', 'PLAIN', {
    r0: 10.65, r1: 13.44, bar: 0.555, slant: 0.5, foot: 0.5, fork: 0.87, spreadV: 1.02, spreadX: 1.0, cut: 0.07, high: 0.34, bevel: 0.05,
    at: {
      1: [['I', -0.01, 0]], 2: [['I', -0.55, 0], ['I', 0.54, 0]], 4: [['I', -1.6, 0], ['I', -0.52, 0], ['I', 0.54, 0], ['I', 1.59, 0]],
      5: [['V', 0.05, 0]], 6: [['V', -0.53, -2.9], ['I', 1.11, 1.5]], 7: [['V', -1.18, -4.7], ['I', 0.43, 1], ['I', 1.46, 1]],
      8: [['V', -1.62, -5], ['I', -0.05, 1.5], ['I', 0.99, 1.5], ['I', 2.06, 1.5]], 9: [['I', -0.91, 0], ['X', 0.82, 0]],
      10: [['X', 0.02, 0]], 11: [['X', -0.68, 0], ['I', 1.09, 0]],
    },
  });
  function plain(letter) {
    const P = PLAIN, V = P.spreadV, X = P.spreadX;
    if (letter === 'I') return [leg(0, 0, P.bar, P.bar, P.r0, P.r1)];
    // one outline, blunt at the foot: two crossed strokes would each stick out past the other there
    if (letter === 'V') return [[[-P.foot / 2, P.r0], [P.foot / 2, P.r0], [V + P.slant / 2, P.r1 - P.cut], [V - P.slant / 2, P.r1], [0, P.r0 + P.fork], [P.slant / 2 - V, P.r1], [-V - P.slant / 2, P.r1 - P.cut]]];
    return [leg(X, -X, P.slant, P.slant, P.r0, P.r1, P.cut), leg(-X, X, P.slant, P.slant, P.r0, P.r1, P.cut)];
  }
  const plainSets = Object.entries(PLAIN.at).map(([hour, letters]) => letters.flatMap(([letter, t, lean]) => {
    const c = Math.cos(lean * DEG), s = Math.sin(lean * DEG), mid = (PLAIN.r0 + PLAIN.r1) / 2;
    return plain(letter).map((p) => placed(p.map(([a, r]) => [t + a * c + (r - mid) * s, mid + (r - mid) * c - a * s]), Number(hour)));
  }));

  // Their tops are one pale even tone, the edges toward 11 bright and the ones toward 5 black [R].
  const NUMERAL_ROOM = 'float side = dot( d.xy, vec2( - 0.34, 0.94 ) ); return mix( mix( 0.05, 1.15, smoothstep( - 0.25, 0.35, side ) ), 1.08 + 0.1 * side, smoothstep( 0.72, 0.8, d.z ) );';
  // On the white dial a bright edge would be lost on the ground: there the ones toward 11 are a grey line, 125 to 145 of 255 against 66 to 80 [R].
  const NUMERAL_ON_WHITE = 'float side = dot( d.xy, vec2( - 0.34, 0.94 ) ); return mix( mix( 0.05, 0.24, smoothstep( - 0.25, 0.35, side ) ), 1.02 + 0.1 * side, smoothstep( 0.72, 0.8, d.z ) );';

  const roman = {
    bars: null, crest: [10.2, 13.5], raise: 1.0,              // [R] a smaller coronet, higher up, and ROLEX to DATEJUST with it
    track: (x, { railroad }) => railroad(x, { inner: 14.13, outer: 14.6, line: 0.075, bar: 0.08, five: 0.125 }),     // [R]
    outlines: plainSets,
    make: ({ F, relief, face }) => [[
      merge(plainSets.flat().map((p) => bevelPlate(p, D.dialZ - 0.02, D.dialZ + PLAIN.high, PLAIN.bevel))),
      relief(F.gold, face.finish === 'lacquer' ? { room: NUMERAL_ON_WHITE, share: 0.95, name: 'numeral on white' } : { room: NUMERAL_ROOM, share: 0.9, name: 'numeral' }), 'marker numerals',
    ]],
  };

  // -------------------------------------------------------------------------------------------------- the green-rimmed numerals
  // [R] mm, the black part; the green rim goes round it. Serifs are strips of the circle, so a numeral's serifs run together in one bow.
  const RIMMED = size.own('roman', 'RIMMED', {
    r0: 10.17, r1: 12.76, stem: 0.68, slant: 0.6, serif: 0.17, reach: 0.6, rim: 0.1, topV: 1.2, footV: 0.15, serifV: 1.09, topX: 1.36, serifX: 1.1, reachX: 0.6,
    highRim: 0.1, high: 0.17, edge: 0.055, green: '#0c9f5c', gloss: '#808080',
    at: {
      1: [['I', 0.03]], 2: [['I', -0.52], ['I', 0.6]], 4: [['I', -1.63], ['I', -0.53], ['I', 0.57], ['I', 1.66]],
      5: [['V', 0.03]], 6: [['V', -0.53], ['I', 1.14]], 7: [['V', -1.14], ['I', 0.42], ['I', 1.54]],
      8: [['V', -1.62], ['I', -0.03], ['I', 1.05], ['I', 2.15]], 10: [['X', 0]], 11: [['X', -0.65], ['I', 1.19]],
    },
  });
  /** A strip of the circle from t0 to t1 (along the radius r) between two radii. */
  const bow = (t0, t1, r, a, b, n = 6) => {
    const at = (i, q) => { const f = (t0 + (t1 - t0) * i / n) / r; return [q * Math.sin(f), q * Math.cos(f)]; };
    return [...Array.from({ length: n + 1 }, (_, i) => at(i, a)), ...Array.from({ length: n + 1 }, (_, i) => at(n - i, b))];
  };
  function rimmed(letter, t) {
    const R = RIMMED, up = (x, in_) => Math.sqrt(R.r1 ** 2 - x * x) - in_, down = (x, in_) => Math.sqrt(R.r0 ** 2 - x * x) + in_;
    // a slanted stroke ends lower inside its serif, or the corner of its rim would stick out over it
    const slab = (foot, top, w, in_ = R.serif * (foot === top ? 0.5 : 0.9)) => leg(t + foot, t + top, w, w, down(t + foot, in_), up(t + top, in_));
    const head = (x, half) => bow(t + x - half, t + x + half, R.r1, R.r1 - R.serif, R.r1), sole = (x, half) => bow(t + x - half, t + x + half, R.r0, R.r0, R.r0 + R.serif);
    if (letter === 'I') return [slab(0, 0, R.stem), head(0, R.reach), sole(0, R.reach)];
    if (letter === 'V') return [slab(R.footV, -R.topV, R.slant), slab(-R.footV, R.topV, R.slant), head(-R.serifV, 0.55), head(R.serifV, 0.57), sole(0, 0.56)];
    return [slab(R.topX, -R.topX, R.slant), slab(-R.topX, R.topX, R.slant), ...[-1, 1].flatMap((e) => [head(e * R.serifX, R.reachX), sole(e * R.serifX, R.reachX + 0.05)])];
  }
  const rimmedSets = Object.entries(RIMMED.at).map(([hour, letters]) => letters.flatMap(([letter, t]) => rimmed(letter, t).map((p) => placed(p, Number(hour)))));
  const grown = rimmedSets.map((set) => set.map((p) => insetPoly(p, -RIMMED.rim)));

  // The black is glossy: its flat top mirrors the dark, its edges the light, the ones toward 11 most [R]. Shares of the grey `gloss`.
  const GLOSS_ROOM = 'float side = dot( d.xy, vec2( - 0.34, 0.94 ) ); return mix( mix( 0.12, 1.3, smoothstep( - 0.2, 0.8, side ) ), 0.02, smoothstep( 0.8, 0.95, d.z ) );';

  const greenRoman = {
    bars: { hours: [9], r0: 8.74, r1: 12.95, w: 1.62, lume0: 9.02, lume1: 12.67, lumeW: 1.14 },    // [R] shorter of the edge and broader than the other dials'
    crest: [D.crestY0, D.crestY1], raise: 0, track: null, outlines: grown,
    make: ({ relief, paint }) => {
      const matt = (hex, roughness) => calm(new THREE.MeshPhysicalMaterial({ color: paint(hex), metalness: 0, roughness, specularIntensity: 0.6, envMapIntensity: 1 }), 0.7, ' numeral');
      const plates = (sets, low, high, bevel) => merge(sets.flat().map((p) => bevelPlate(p, D.dialZ + low, D.dialZ + high, bevel)));
      // overlapping strokes lie in one plane and are one colour, so where they cross nothing shows
      return [[plates(grown, -0.02, RIMMED.highRim, 0.02), matt(RIMMED.green, 0.6), 'marker rims'], [plates(rimmedSets, 0, RIMMED.high, RIMMED.edge), relief(matt(RIMMED.gloss, 0.35), { room: GLOSS_ROOM, share: 1, name: 'gloss' }), 'marker fills']];
    },
  };

  return { roman, greenRoman };
};
