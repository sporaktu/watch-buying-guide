// The two dials with the anchor chain: two of its links, cut off by the edge of the dial, the lower one rising from 6 and the upper one coming
// down from 12 and running out at 3. The upper link passes over the lower one on the left and under it on the right.
//   glycine       the whole plate is stamped into fine ridges under pink lacquer: straight ones from side to side on the field, and on the
//                 links six to a band, which follow its edges and meet in sharp corners at the bar
//   pearl-chain   white lacquer with fine flakes in it, the links let into it in mother-of-pearl, each edge a thin raised steel line
//
// Both have the same link: straight sides with half-round ends as wide as the link itself, a band all round and a bar across the middle.
// So one set of lines serves for both, with each dial's own measures. They were fitted to Hermès's front pictures and lie on them to about a
// pixel, judged by eye: 0.06 mm on the pink dial (16.4 px a mm), 0.1 mm on the pearl one (9.6 px a mm) [R]. The pearl one is the Large: its
// links are a third wider and their openings too, the straight sides a quarter longer, the bar a sixth thicker, the corners of the openings
// rounded, and the drawing lies about 0.4 mm further to 3 than the Small's would, enlarged as the dial is.
//
// Everything about these dials is here: their colours, their words, what dials.js gives the others, and the shapes. dial.js and hands.js ask
// for it by the dial's name. Places are mm from the middle of the dial, +X to 3, +Y to 12. [R] measured, [E] estimate. NOT IN DIMS, all of them.
import * as THREE from '../../vendor/three.module.js';
import { merge, rng } from '../../kit/geo.js';
import { pearlOver, pearlShine } from '../../kit/pearl.js';
import { tablesOf } from './dials.js';
import { PLACES, area, inset, placed, word } from './numerals.js';

/** SWISS MADE, whose two words stand further apart here than on the other dials: each from left to right, on y from foot to top. */
function made(swiss, made, y, s) {
  const p = PLACES['sWIss MADE'], fit = (q, [l, r]) => { const a = q[0][0], k = (r - l) / (q[q.length - 1][1] - a); return q.map((v) => v.map((x) => l + (x - a) * k)); };
  return { text: 'sWIss MADE', set: 'sans', s, y, at: [...fit(p.slice(0, 5), swiss), ...fit(p.slice(5), made)] };
}

//   half   half the link's width, over its edges;  straight   half the length of its straight sides;  hole   half the width of its openings
//   links  [x, y, turn]: the middle of each and how far it is turned, degrees against the clock: the lower one, the upper one
const CHAINS = {
  glycine: {
    face: { ground: 0xbb8f92, sheen: 'lacquer', numerals: 'none', print: 0xf4dcd8, metal: 'steel', hands: 'steel' },
    link: { half: 5.232, straight: 2.563, hole: 2.735, links: [[0.868, -4.247, 14.3], [4.981, 4.415, -29.76]] },
    stamped: {
      pitch: 0.4275, from: -0.031,                     // [R] the straight ridges: from one to the next, and where one groove lies
      high: 0.07, step: 0.09,                          // [E] how high a ridge is, and how much higher a link lies than what it passes over
      crest: 0xf5d8d1, groove: 0x8c4b5a, cut: 0x733c49, edge: 0x35141e,      // [R] the lacquer is thin and pale on the crests and deep in the grooves; cut: in the links' own
    },
    words: { high: 0.06, top: 0xfaeae6, rim: 0xffffff, foot: 0x5a2836, spread: 0.035 },      // [E] they stand over the ridges by high; [R] pale, their edges paler, and a dark line round their foot
    dial: { WORDS: [
      placed('HERMES', [-6.65, -1.75], [5.13, 5.82], 0.1), placed('PARIS', [-5.76, -2.46], [4.31, 4.89], 0.08),
      made([-7.28, -5.98], [-5.51, -4.13], [-7.88, -7.58], 0.055),
    ] },
    hands: { LOOK: { tone: 0.95, card: 0.7, rough: 0.2, floor: 0.17, cap: 0.78 } },      // [R] light tops, their lower side gray
  },
  'pearl-chain': {
    face: { ground: 0xf3f4f3, sheen: 'opaline', numerals: 'none', print: 0x4b4e52, metal: 'steel', hands: 'steel' },
    link: { half: 6.949, straight: 3.158, hole: 3.772, bar: 1.447, round: 0.715, links: [[1.566, -5.476, 15.43], [6.966, 5.922, -29.44]] },
    inlaid: {
      wire: 0.2, high: 0.05,                           // [R] the steel line's width; [E] how far it stands up
      step: 0.02,                                      // [E] the shell of one link over the other's: only so that the two do not flicker
      shell: 0xdadbdd, seeds: [56488, 60169],          // [R] its colour; which piece of shell each link is cut from
      // [R] soft clouds in it, besides its own: [link, u, v, radius, colour, how strong], u across the link and v along it
      clouds: [
        [0, -5.5, 3.4, 3.2, '245,228,234', 0.6], [0, -4.9, -1.6, 2.6, '238,229,229', 0.6], [0, -5, -5.4, 2.4, '226,226,224', 0.6], [0, -1.8, 0.4, 2.6, '190,195,200', 0.7], [0, 2.4, 0.2, 2, '236,238,241', 0.5], [0, 4.7, 2.2, 2.8, '234,237,240', 0.75], [0, 5, -3.6, 3.2, '187,192,197', 0.75], [0, 3, 6.2, 2.4, '206,210,216', 0.5],
        [1, -5.2, -0.6, 2.8, '182,193,196', 0.8], [1, -5.1, -4.8, 2.6, '196,206,207', 0.7], [1, -4.4, -2.9, 1.5, '244,246,244', 0.6], [1, -2, 0.3, 2.2, '196,198,203', 0.6], [1, 2, 0.7, 2.8, '229,215,222', 0.6], [1, 5.4, -3.4, 2.6, '240,242,244', 0.7], [1, 5.2, 0.2, 2, '204,204,211', 0.6], [1, 1.2, -5.4, 2.4, '222,226,231', 0.6],
      ],
      streaks: 90,                                     // [E] fine light and gray ones along each link
      flakes: 1100, flake: [0.012, 0.032],             // [R] roughly how many, and how large
    },
    dial: {
      WORDS: [
        placed('HERMES', [-8.75, -2.28], [6.71, 7.62], 0.145), placed('PARIS', [-7.66, -3.28], [5.67, 6.385], 0.105),
        made([-9.35, -7.54], [-6.91, -5.06], [-10.35, -9.98], 0.075),
      ],
      TRACK: null, DATE: null, CENTRE: null, RAISED: null, RIDGE: null, LINES: null, FILLS: null,
    },
    hands: { FILL: null, SECONDS: null, LOOK: { tone: 0.9, card: 0.7, rough: 0.22, floor: 0.18, cap: 0.7 } },      // [R] plain polished batons, and no seconds hand
  },
};
export const chainOf = (dial) => CHAINS[dial] || null;

/** The tables of a part for a dial, as dials.js gives them, with those of the two dials here before them: null there means the dial has none. */
export function tablesFor(size, part, dial) {
  const own = tablesOf(size, part, dial), given = chainOf(dial)?.[part];
  return given ? (name, value) => (name in given ? given[name] : own(name, value)) : own;
}

// ------------------------------------------------------------------------------------------------ the link's lines
const SIDE = 24, END = 96, BAR = 24, BEND = 8;      // points along a side, round an end, along the bar and round the corner of an opening

/** A chain's shape as functions: line(which, d) the edges moved d into the band; at(link, u, v) a place on the dial. */
function drawing({ half, straight: s, hole, bar = (half - hole) / 2, round = 0, links }, fine = 1) {
  const wide = half - hole, turn = links.map(([, , a]) => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]);
  const at = (l, u, v) => { const [x, y] = links[l], [c, q] = turn[l]; return [x + u * c - v * q, y + u * q + v * c]; };
  const way = (l, u, v) => { const [c, q] = turn[l]; return [u * c - v * q, u * q + v * c]; };
  const home = (l, x, y) => { const [a, b] = links[l], [c, q] = turn[l]; return [(x - a) * c + (y - b) * q, (b - y) * -c - (x - a) * q]; };
  const run = (m, f) => { const n = m * fine; return Array.from({ length: n + 1 }, (_, i) => f(i / n)); };
  // each line is a list of runs of { p, n }: the place, and the way into the band; a corner lies between two runs
  const outer = (d) => {
    const r = half - d, end = (f) => run(END, (t) => { const a = Math.PI * t, c = Math.cos(a), q = Math.sin(a); return { p: [f * r * c, f * (s + r * q)], n: [-f * c, -f * q] }; });
    const side = (f) => run(SIDE, (t) => ({ p: [f * r, f * s * (2 * t - 1)], n: [-f, 0] }));
    return [side(1), end(1), side(-1), end(-1)];
  };
  // the opening above the bar (f 1) or below it (f -1), the corners sharp
  const opening = (f, d) => {
    const r = hole + d, foot = bar - d, flip = ({ p, n }) => ({ p: [f * p[0], f * p[1]], n: [f * n[0], f * n[1]] });
    return [
      [...run(SIDE / 2, (t) => ({ p: [r, foot + (s - foot) * t], n: [1, 0] })).slice(0, -1), ...run(END, (t) => { const c = Math.cos(Math.PI * t), q = Math.sin(Math.PI * t); return { p: [r * c, s + r * q], n: [c, q] }; }),
        ...run(SIDE / 2, (t) => ({ p: [-r, s + (foot - s) * t], n: [-1, 0] })).slice(1)].map(flip),
      run(BAR, (t) => ({ p: [r * (2 * t - 1), foot], n: [0, -1] })).map(flip),
    ];
  };
  // the same opening as one line with its corners rounded
  const eased = (f) => {
    const bend = (x, from) => run(BEND, (t) => { const a = from + Math.PI / 2 * t, c = Math.cos(a), q = Math.sin(a); return { p: [x + round * c, bar + round + round * q], n: [c, q] }; });
    const [arch] = opening(1, 0), sides = arch.filter(({ p }) => p[1] > bar + round + 1e-6);
    return [...bend(hole - round, -Math.PI / 2), ...sides, ...bend(round - hole, Math.PI), ...run(BAR, (t) => ({ p: [(hole - round) * (2 * t - 1), bar], n: [0, -1] })).slice(1)]
      .map(({ p, n }) => ({ p: [f * p[0], f * p[1]], n: [f * n[0], f * n[1]] }));
  };
  /** Whether a place lies on the metal of a link. */
  const on = (l, x, y) => { const [u, v] = home(l, x, y), r = Math.hypot(u, Math.max(Math.abs(v) - s, 0)); return r < half && (r > hole || Math.abs(v) < bar); };
  // The upper link lies on top on the left and the lower one on the right; in between, where neither covers the other, they change over
  const [a, b] = links, k = half / 5.232;
  const lift = (l, x, y) => { const t = Math.min(1, Math.max(0, ((0.85 * (x - (a[0] + b[0]) / 2) - 0.53 * (y - (a[1] + b[1]) / 2)) / k + 1.49) / 1.35)), e = t * t * (3 - 2 * t); return l ? 1 - e : e; };
  return { wide, at, way, outer, opening, eased, on, lift, hole, bar, round };
}

/** Gathers triangles: strips between two rows of points of the same number, and fans; cut off at the half widths hx and hy. */
function net([hx, hy]) {
  const P = [], N = [], C = [], U = [], idx = [];
  const put = (p, n, c, uv) => { P.push(...p); N.push(...n); C.push(...c); U.push(...(uv || [0, 0])); return P.length / 3 - 1; };
  const SIDES = [[1, 0, hx], [-1, 0, hx], [0, 1, hy], [0, -1, hy]], past = (v, [a, b, h]) => v.p[0] * a + v.p[1] * b - h;
  const mix = (a, b, t) => Object.fromEntries(Object.keys(a).filter((k) => a[k]).map((k) => [k, a[k].map((v, i) => v + (b[k][i] - v) * t)]));
  /** What of a face lies within the edge. */
  const cut = (face) => SIDES.reduce((f, side) => f.flatMap((a, i) => {
    const b = f[(i + 1) % f.length], p = past(a, side), q = past(b, side);
    return [...(p <= 0 ? [a] : []), ...((p < 0 && q > 0) || (p > 0 && q < 0) ? [mix(a, b, p / (p - q))] : [])];
  }), face);
  const strip = (rows, flip, skip) => {      // rows of { p, n, c, uv }; skip(place) leaves a piece out
    const ids = rows.map((row) => row.map((v) => put(v.p, v.n, v.c, v.uv)));
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[0].length - 1; i++) {
      const four = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]];
      if (skip && skip(four.map((v) => v.p))) continue;
      if (four.some((v) => SIDES.some((s) => past(v, s) > 0))) {
        const kept = cut(four), f = kept.map((v) => put(v.p, v.n, v.c, v.uv)), size = (a, b, c) => { const u = b.p.map((v, i) => v - a.p[i]), w = c.p.map((v, i) => v - a.p[i]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]); };
        for (let k = 1; k < f.length - 1; k++) if (size(kept[0], kept[k], kept[k + 1]) > 4e-5) idx.push(...(flip ? [f[0], f[k + 1], f[k]] : [f[0], f[k], f[k + 1]]));
        continue;
      }
      const [q, r, s, t] = [ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]];
      idx.push(...(flip ? [q, s, r, q, t, s] : [q, r, s, q, s, t]));
    }
  };
  const done = () => {      // only the points that are used
    const to = new Map(), pick = (from, w) => { const o = new Float32Array(to.size * w); for (const [i, k] of to) for (let c = 0; c < w; c++) o[k * w + c] = from[i * w + c]; return new THREE.BufferAttribute(o, w); };
    const index = idx.map((i) => { if (!to.has(i)) to.set(i, to.size); return to.get(i); }), g = new THREE.BufferGeometry();
    g.setAttribute('position', pick(P, 3)); g.setAttribute('normal', pick(N, 3)); g.setAttribute('uv', pick(U, 2)); g.setAttribute('color', pick(C, 3)); g.setIndex(index);
    return g;
  };
  return { strip, put, idx, done };
}
const EDGE = 0.2, reach = (D) => [D.dialHalfX + EDGE, D.dialHalfY + EDGE];      // everything runs on under the wall by this much
const tone = (hex) => new THREE.Color(hex).toArray(), blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// ------------------------------------------------------------------------------------------------ the stamped dial
// A ridge across, from groove to groove: [part of the way, height, slope]. On the links it is broad and round with a narrow groove, on the field
// it leaves a flat valley of nearly half the way [R].
const across = (n, f) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, e = 1e-4; return [t, f(t), (f(Math.min(1, t + e)) - f(Math.max(0, t - e))) / (Math.min(1, t + e) - Math.max(0, t - e))]; });
const BROAD = across(16, (t) => 1 - Math.abs(2 * t - 1) ** 2.6), SLIM = across(16, (t) => { const q = Math.min(1, Math.abs(t - 0.46) / 0.32); return (1 - q ** 2.4) ** 1.5; });

/** The stamped plate: { ridges, letters }, as geometry with its colours. */
function stamp(D, chain, WORDS, { sheet, moulding }) {
  const { pitch, from, high, step, crest, groove, cut, edge } = chain.stamped, draw = drawing(chain.link), paint = [tone(groove), tone(crest)], dark = tone(edge), deep = tone(cut);
  const FLOOR = D.dialZ - high, BASE = D.dialZ + 0.02, clip = reach(D), g = net(clip), k = draw.wide / 6;
  const hue = (h) => blend(...paint, Math.min(1, h * 1.12) ** 0.8);
  const band = (t) => { const q = Math.min(1, Math.max(0, (Math.min(t, 1 - t) - 0.03) / 0.27)); return blend(deep, paint[1], q * q * (3 - 2 * q)); };      // [R] fitted across the bar and both sides of the lower link
  // the field: every ridge from side to side; the links lie over it
  const [x1, y1] = clip, r = D.dialR + EDGE;
  const end = (y) => x1 - r + Math.sqrt(Math.max(0, r * r - Math.max(0, Math.abs(y) - (y1 - r)) ** 2));
  for (let y = from + pitch * Math.floor((-y1 - from) / pitch); y < y1; y += pitch) {
    // told from the top down, as on the picture
    const rows = SLIM.filter(([t]) => Math.abs(y + pitch * (1 - t)) <= y1).map(([t, h, m]) => { const b = y + pitch * (1 - t), e = end(b), l = Math.hypot(1, m * high / pitch), n = [0, m * high / pitch / l, 1 / l]; return [-e, e].map((x) => ({ p: [x, b, FLOOR + high * h], n, c: hue(h) })); });
    if (rows.length > 1) g.strip(rows, true);
  }
  for (const l of [0, 1]) {
    const lay = (line, flip) => {
      const place = (d, z, m, c) => line(d).map((r) => r.map(({ p, n }) => { const [x, y] = draw.at(l, ...p), [a, b] = draw.way(l, ...n), q = Math.hypot(1, m); return { p: [x, y, z(x, y)], n: [-a * m / q, -b * m / q, 1 / q], c }; }));
      const level = (x, y) => BASE + step * draw.lift(l, x, y);
      for (let i = 0; i < 3; i++) {
        const rows = BROAD.map(([t, h, m]) => place((i + t) * k, (x, y) => level(x, y) + high * h, m * high / k, band(t)));
        rows[0].forEach((_, j) => g.strip(rows.map((r) => r[j]), flip));
      }
      // the link's edge goes down to the field, dark: between the ends of the ridges beside it the shade stands [R]
      const foot = place(-0.05, () => FLOOR, 1.6, dark), head = place(0, level, 1.6, dark);
      foot.forEach((_, j) => g.strip([foot[j], head[j]], flip));
    };
    lay(draw.outer, false);
    for (const f of [1, -1]) lay((d) => draw.opening(f, d), true);
  }
  const { high: up, top, rim, foot: ring, spread } = chain.words, zt = D.dialZ + up, e = 0.02, tint = (geo, hex) => { const c = tone(hex), n = geo.attributes.position.count; geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: 3 * n }, (_, i) => c[i % 3]), 3)); return geo; };
  const lines = WORDS.flatMap((w) => word(w)).map((p) => (area(p) < 0 ? p.slice().reverse() : p));
  const letters = merge([
    tint(moulding(lines, [[-spread, FLOOR + 0.01], [-spread, D.dialZ + 0.01], [0, D.dialZ + 0.025]]), ring),
    tint(moulding(lines, [[0, D.dialZ], [0, zt - e], [e * 0.3, zt - e * 0.3], [e, zt]]), rim),
    ...lines.map((p) => tint(sheet({ out: inset(p, e), holes: [] }, zt, () => [0, 0]), top)),
  ]);
  return { ridges: g.done(), letters };
}

/** The meshes of the stamped dial, [geometry, material, name] each. tools: what dial.js draws its other shapes with. */
export function stamped(D, chain, WORDS, tools) {
  const { ridges, letters } = stamp(D, chain, WORDS, tools);
  // clear lacquer over metal: the relief shines through it and has a shine of its own
  const lacquer = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.4, specularIntensity: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.22 });
  lacquer.color.setRGB(0.76, 0.76, 0.78); lacquer.userData.sparkle = { room: 'soft', strength: 1 };
  return [[ridges, lacquer, 'dial plate'], [letters, lacquer, 'dial words']];
}

// ------------------------------------------------------------------------------------------------ the inlaid dial
/** The meshes of the inlaid links, [geometry, material, name] each. steel: the metal of the line round them. */
export function inlaid(D, chain, steel, keep) {
  const { wire, high, step, shell, seeds, clouds, streaks, flakes, flake } = chain.inlaid, draw = drawing(chain.link), clip = reach(D), Z = D.dialZ, white = [1, 1, 1], up = [0, 0, 1];
  const AREA = 2 * chain.link.half + 0.5, out = [];      // the piece of shell a link is cut from is this far across on either side
  for (const l of [0, 1]) {
    const g = net(clip), level = (x, y) => Z + step * (1 + draw.lift(l, x, y));
    const spot = (u, v) => { const [x, y] = draw.at(l, u, v); return { p: [x, y, level(x, y)], n: up, c: white, uv: [0.5 + v / (2 * AREA), 0.5 + u / (2 * AREA)] }; };      // the shell's layers run along the link [R]
    const lay = (line, flip) => { const a = line(0), b = line(draw.wide / 2); a.forEach((r, j) => g.strip([r, b[j]].map((q) => q.map(({ p }) => spot(...p))), flip)); };
    lay(draw.outer, false);
    for (const f of [1, -1]) {
      lay((d) => draw.opening(f, d), true);
      // the rounded corners of the opening, filled up
      for (const e of [1, -1]) {
        const c = draw.hole - draw.round, arc = Array.from({ length: BEND + 1 }, (_, i) => { const a = -Math.PI / 2 * i / BEND; return spot(f * e * (c + draw.round * Math.cos(a)), f * (draw.bar + draw.round + draw.round * Math.sin(a))); });
        const at = spot(f * e * draw.hole, f * draw.bar), ids = [at, ...arc].map((v) => g.put(v.p, v.n, v.c, v.uv));
        if (Math.abs(at.p[0]) < clip[0] && Math.abs(at.p[1]) < clip[1]) for (let i = 1; i <= BEND; i++) g.idx.push(...(e > 0 ? [ids[0], ids[i], ids[i + 1]] : [ids[0], ids[i + 1], ids[i]]));
      }
    }
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(1024 / (2 * AREA), 0, 0, -1024 / (2 * AREA), 512, 512);
    pearlOver(x, AREA, { seed: seeds[l], ground: shell, gain: 1.7, tint: 0.12 });
    const dice = rng(seeds[l]);
    for (let i = 0; i < streaks; i++) {
      const u = (2 * dice() - 1) * AREA / 2, v = (2 * dice() - 1) * AREA * 0.7, long = 1 + 2.6 * dice(), wide = 0.1 + 0.3 * dice(), rgb = dice() < 0.5 ? '250,250,250' : '168,174,182', h = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      h.addColorStop(0, `rgba(${rgb},0.22)`); h.addColorStop(1, `rgba(${rgb},0)`);
      x.save(); x.translate(v, u); x.rotate(0.16 * (dice() - 0.5)); x.scale(long, wide); x.fillStyle = h; x.fillRect(-1, -1, 2, 2); x.restore();
    }
    for (const [on, u, v, r, rgb, much] of clouds) {
      if (on !== l) continue;
      const h = x.createRadialGradient(v, u, 0, v, u, r); for (const [t, a] of [[0, 1], [0.5, 0.55], [1, 0]]) h.addColorStop(t, `rgba(${rgb},${much * a})`);
      x.fillStyle = h; x.fillRect(v - r, u - r, 2 * r, 2 * r);
    }
    const map = keep(new THREE.CanvasTexture(c)); map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshPhysicalMaterial({ map, metalness: 0, roughness: 0.35, specularIntensity: 0.5 });
    m.color.setRGB(0.75, 0.76, 0.78); m.userData.sparkle = { room: 'soft', strength: 1 };
    keep(pearlShine(m, { seed: seeds[l] }));
    out.push([g.done(), m, l ? 'dial shell, upper link' : 'dial shell, lower link']);
  }
  // the steel lines, half round; where one goes under the other link it is left out
  const g = net(clip), n = 8, w = wire / 2, close = drawing(chain.link, 4);      // in short pieces, to end within the other link's line
  for (const l of [0, 1]) {
    const hidden = (four) => { const x = (four[0][0] + four[1][0] + four[2][0] + four[3][0]) / 4, y = (four[0][1] + four[1][1] + four[2][1] + four[3][1]) / 4; return draw.on(1 - l, x, y) && draw.lift(1 - l, x, y) > 0.5; };
    const lay = (line, flip) => {
      const rows = Array.from({ length: n + 1 }, (_, j) => { const a = Math.PI * j / n, c = -Math.cos(a), q = Math.sin(a); return line.map(({ p, n: m }) => {
        const [x, y] = close.at(l, p[0] + m[0] * w * c, p[1] + m[1] * w * c), [e, f] = close.way(l, ...m), [i, j2, k] = [e * c * high, f * c * high, q * w], z = Math.hypot(i, j2, k) || 1;
        return { p: [x, y, Z + step * 2 + high * q - (q < 1e-6 ? step * 2 : 0)], n: [i / z, j2 / z, k / z], c: white };
      }); });
      g.strip(rows, flip, hidden);
    };
    for (const r of close.outer(0)) lay(r, false);
    for (const f of [1, -1]) lay(close.eased(f), true);
  }
  out.push([g.done(), steel, 'dial lines']);
  // the flakes: tiny plates lying at every angle a little off flat, so that each takes the light at its own moment
  const next = rng(37), f = net(clip), G = 6;
  for (let i = 0; i < flakes; i++) {
    const x = (2 * next() - 1) * (D.dialHalfX - 0.1), y = (2 * next() - 1) * (D.dialHalfY - 0.1), r = flake[0] + (flake[1] - flake[0]) * next() ** 3, a = 2 * Math.PI * next(), t = 0.32 * next();
    if (draw.on(0, x, y) || draw.on(1, x, y)) continue;
    const v = [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)], ids = Array.from({ length: G }, (_, j) => { const b = a + 2 * Math.PI * j / G; return f.put([x + r * Math.cos(b), y + 0.8 * r * Math.sin(b), Z + 0.008], v, white); });
    for (let j = 1; j < G - 1; j++) f.idx.push(ids[0], ids[j], ids[j + 1]);
  }
  const glint = new THREE.MeshPhysicalMaterial({ color: 0xb9bab8, metalness: 0.9, roughness: 0.3 });
  glint.userData.sparkle = { room: 'sharp', strength: 1 };
  out.push([f.done(), glint, 'dial flakes']);
  return out;
}
