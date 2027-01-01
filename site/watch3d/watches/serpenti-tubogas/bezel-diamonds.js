// The bezel set with diamonds: the ring of bezel.js with a crescent of round brilliants let into its face down each side, 38 stones on the
// quartz, 40 on the automatic [M]. The ring is cut open along each crescent, with a small rounding at the edge; in the cut lie a channel
// (its walls and floor), the stones in one row, and the metal's beads that hold them, two at each edge of the channel in every gap.
// The stones' cut and light are in gems-bezel.js.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';
import { through } from '../../kit/through.js';
import { D, dropAt, lipZ } from './dims.js';
import { ROWS, ringAt } from './bezel.js';
import { stones, stoneMaterial } from './gems-bezel.js';
import { lights, withLight } from './finish.js';

const { PI, hypot, min, max, sqrt, abs } = Math, TAU = PI * 2, RAD = PI / 180;

// [R] The maker's fronts 102237-pack-1153765 (18.41 px a mm; 103648 is the same picture in yellow) for the quartz and 103903-pack-1657484 (19.7) for
// the automatic: the bezel's outline of dims.js laid over each, every stone's middle and size found by its colour against the gold, right and
// left sides averaged. 103524-pack-1312385, in steel, shows the same 19.
// Each stone: [degrees from 12 round C, its width in mm: the long way of what is seen, as the face leans, and 4 % for what the beads cover [E]].
const QUARTZ = [[17.6, 0.85], [21.6, 0.87], [26.6, 0.97], [32.1, 1.08], [38.4, 1.15], [45.3, 1.35], [52.9, 1.49], [61.5, 1.51], [70.7, 1.51], [80.3, 1.55],
  [89.8, 1.57], [99.1, 1.62], [108, 1.64], [115.9, 1.52], [122.9, 1.38], [129.5, 1.23], [134.8, 1.08], [139.9, 1.03], [144.7, 0.98]];
const AUTO = [[16.5, 0.89], [20.2, 0.89], [24.3, 1.01], [29.1, 1.09], [34.6, 1.21], [41, 1.34], [48.7, 1.48], [57.1, 1.49], [65.7, 1.51], [75, 1.51], [84.4, 1.51],
  [93.5, 1.53], [102.4, 1.55], [110.5, 1.56], [117.9, 1.53], [124.9, 1.52], [131.4, 1.44], [137, 1.26], [142.1, 1.09], [146.8, 1.01]];
// [R] The channel's two edges on 102237: [degrees, share of the bezel's width from its outer edge]. The first two and the last two of each are the
// straight sides of the points at its ends; the inner edge is held at 0.83, short of the crest, for its polished rim.
const OUTER = [[10.9, 0.4], [16.5, 0.285], [20.3, 0.33], [23.8, 0.35], [28.4, 0.358], [35.9, 0.341], [44.1, 0.3], [53, 0.257], [62.6, 0.215], [83.2, 0.205], [103.2, 0.21],
  [112.2, 0.235], [120.3, 0.262], [127.9, 0.283], [135.1, 0.312], [142.3, 0.338], [147.4, 0.36], [153.2, 0.558]];
const INNER = [[10.9, 0.4], [14.3, 0.69], [16, 0.725], [19.4, 0.77], [22.9, 0.8], [28.4, 0.822], [35.9, 0.83], [112.2, 0.83], [120.3, 0.826], [127.9, 0.812], [135.1, 0.796],
  [142.3, 0.796], [148, 0.785], [150.4, 0.713], [153.2, 0.558]];
// [E] heights, mm, or shares of the nearest stone's radius r: the rounding of the channel's edge, how far the girdle lies under the face, the floor under
// the girdle, how far the walls lean in
const CUT = { round: 0.04, sink: 0.27, floor: 0.15, lean: 0.12 };

const SHALLOW = 0.34;      // the floor rises to the points: no deeper than this share of the channel's width

const edge = (list) => {
  const body = through(list.slice(1, -1)), [a, b, y, z] = [list[0], list[1], list[list.length - 2], list[list.length - 1]], on = (p, q, f) => p[1] + (q[1] - p[1]) * (f - p[0]) / (q[0] - p[0]);
  return (f) => { const d = f / RAD; return d <= a[0] ? a[1] : d >= z[0] ? z[1] : d < b[0] ? on(a, b, d) : d > y[0] ? on(y, z, d) : body(d); };
};
const outer = edge(OUTER), inner = edge(INNER), FROM = OUTER[0][0] * RAD, TO = OUTER[OUTER.length - 1][0] * RAD;

// ---- the face of bezel.js at any place: f radians from 12 (either way round), t the share of the width
const FACE = ROWS.map((r, i) => i).filter((i) => ROWS[i][1] === 'face'), FIRST = FACE[0], LAST = FACE[FACE.length - 1], CREST = ROWS[LAST][0], rise = through(FACE.map((i) => [ROWS[i][0], ROWS[i][2]]));
const p0 = [0, 0, 0], p1 = [0, 0, 0];
function faceAt(f, t) {
  ringAt(FIRST, f, p0); ringAt(LAST, f, p1);
  const k = t / CREST; return [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, p0[2] + (p1[2] - p0[2]) * rise(t)];
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, k) => plus(a, sub(b, a), k);
const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const normalAt = (f, t) => unit(cross(sub(faceAt(f, min(CREST, t + 2e-3)), faceAt(f, max(0, t - 2e-3))), sub(faceAt(f + 1e-3, t), faceAt(f - 1e-3, t))));

/** The channel at f (0 to PI from 12, on the side s: 1 towards 3, -1 towards 9): its two edges, their ways into the channel, the plane across it. */
function channelAt(f, s) {
  const e = 1e-3, lo = max(FROM, f - e), hi = min(TO, f + e), a = faceAt(s * f, outer(f)), b = faceAt(s * f, inner(f));
  // along each edge clockwise as seen from the front, so that (inwards) x (along) points out of the watch on both sides
  const along = (list) => unit(s > 0 ? sub(faceAt(s * hi, list(hi)), faceAt(s * lo, list(lo))) : sub(faceAt(s * lo, list(lo)), faceAt(s * hi, list(hi))));
  const na = normalAt(s * f, outer(f)), nb = normalAt(s * f, inner(f)), ta = along(outer), tb = along(inner), wa = unit(cross(ta, na)), wb = unit(cross(nb, tb));      // wa inwards, wb outwards: both into the channel
  const mid = mix(a, b, 0.5), t = along((q) => (outer(q) + inner(q)) / 2), over = sub(b, a), flat = unit(plus(over, t, -dot(over, t))), up = unit(cross(flat, t)), wide = dot(over, flat);
  return { a, b, na, nb, wa, wb, mid, along: t, across: flat, up, wide: hypot(...over) < 1e-6 ? 0 : wide };
}

/** Rows and columns of { p, n, c? } as a mesh; rows run inwards, columns clockwise. */
function sheet(rows, { closed = false, colors = false } = {}) {
  const w = rows[0].length, P = [], N = [], C = [], U = [], I = [];
  rows.forEach((row, i) => row.forEach((v, j) => { P.push(...v.p); N.push(...v.n); U.push(j / w, i / rows.length); if (colors) C.push(...v.c); }));
  for (let i = 1; i < rows.length; i++) for (let j = 0; j < (closed ? w : w - 1); j++) {
    const k = (j + 1) % w, a = (i - 1) * w + j, b = i * w + j, c = i * w + k, d = (i - 1) * w + k, at = (r, q) => rows[r][q].p, near = (x, y) => abs(x[0] - y[0]) + abs(x[1] - y[1]) + abs(x[2] - y[2]) < 1e-6;
    const top = near(at(i - 1, j), at(i - 1, k)), low = near(at(i, j), at(i, k)), left = near(at(i - 1, j), at(i, j)), right = near(at(i - 1, k), at(i, k));
    const x = at(i, j), y = at(i - 1, k), u = at(i - 1, j), v = at(i, k);
    if (!top && !left && !low && !right && far(u, v) < far(x, y)) I.push(a, b, c, a, c, d); else { if (!top && !left) I.push(a, b, d); if (!low && !right) I.push(b, c, d); }
  }
  return { P, N, C, U, I };
}
function geometry(sheets) {
  const g = new THREE.BufferGeometry(), out = { P: [], N: [], C: [], U: [], I: [] };
  for (const s of sheets) { const from = out.P.length / 3; for (const k of ['P', 'N', 'C', 'U']) for (const v of s[k]) out[k].push(v); for (const i of s.I) out.I.push(i + from); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(out.U, 2));
  if (out.C.length) g.setAttribute('color', new THREE.Float32BufferAttribute(out.C, 3));
  g.setIndex(out.I); return g;
}

/** Places along the half ring, 0 to PI: even steps, closer at the crescents' points, with every corner of their edges among them. */
function places(step, from, to) {
  const list = [...OUTER, ...INNER].map((q) => q[0] * RAD).filter((f, i, all) => f >= from && f <= to && all.indexOf(f) === i && [OUTER, INNER].some((l) => { const k = l.findIndex((q) => q[0] * RAD === f); return k >= 0 && (k < 2 || k > l.length - 3); }));
  const fixed = [...new Set([from, ...list, to])].sort((a, b) => a - b), out = [];
  for (let i = 1; i < fixed.length; i++) { const n = max(1, Math.ceil((fixed[i] - fixed[i - 1]) / step)); for (let k = 0; k < n; k++) out.push(fixed[i - 1] + (fixed[i] - fixed[i - 1]) * k / n); }
  out.push(to); return out;
}

/** The ring, open along both crescents. */
function ring() {
  const half = places(0.0145, 0, PI), whole = [...half, ...half.slice(1, -1).reverse().map((f) => TAU - f)], fold = (f) => (f > PI ? TAU - f : f), o = [0, 0, 0], e = 1e-3;
  const foot = ROWS.map((r, i) => i).filter((i) => i < FIRST), roll = ROWS.map((r, i) => i).filter((i) => i > LAST), fixed = FACE.filter((i) => ROWS[i][0] <= 0.15).map((i) => ROWS[i][0]);
  // the rows of bezel.js outside the face, with its own way of finding their normals
  const rowOf = (i) => whole.map((f) => {
    const at = (k, g) => [...ringAt(max(0, min(ROWS.length - 1, k)), g, o)]; return { p: at(i, f), n: unit(cross(sub(at(i + 1, f), at(i - 1, f)), sub(at(i, f + e), at(i, f - e)))) };
  });
  const onFace = (share) => whole.map((f) => { const t = share(fold(f)); return { p: faceAt(f, t), n: normalAt(f, t) }; });
  const from = fixed[fixed.length - 1], low = [1, 2, 3, 4, 5, 6].map((k) => onFace((f) => from + (outer(f) - from) * k / 6)), high = [0, 1, 2, 3, 4, 5, 6].map((k) => onFace((f) => inner(f) + (CREST - inner(f)) * k / 7));
  const sheets = [sheet([...foot.map(rowOf), ...FACE.filter((i) => ROWS[i][0] <= 0.15).map(rowOf), ...low], { closed: true }), sheet([...high, rowOf(LAST), ...roll.map(rowOf)], { closed: true })];
  return { sheets, half: half.filter((f) => f >= FROM && f <= TO) };
}

const CORNERS = [OUTER, INNER].flatMap((l) => [l[1], l[l.length - 2]]).map((q) => q[0] * RAD);      // where the straight sides of the points begin
/** Where the stones lie on the side s: { at, turn, r, up, along, across }. */
function seats(list, s) {
  return list.map(([deg, wide], i) => {
    const c = channelAt(deg * RAD, s), r = wide / 2, at = plus(c.mid, c.up, -CUT.sink * r);
    // turned round its own axis its own way, so that the stones flash one after another
    const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...cross(c.across, c.up)), new THREE.Vector3(...c.across), new THREE.Vector3(...c.up)))
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.012 * Math.sin(i * 2.4 + s), 0.012 * Math.cos(i * 4.1 + s), ((i * 0.618 + (s > 0 ? 0 : 0.37)) % 1) * TAU / 8)));
    return { ...c, at, turn, r, f: deg * RAD };
  });
}

/** The channel of one side: the rounding of its edges, its walls and its floor, darker in the corners and round the stones. */
function channel(half, s, set, tone) {
  // [place, where its normals are taken]: a corner stands twice, once with the normals of each side, so that the walls meet in a crease
  const list = half.flatMap((f, i) => (i ? [(half[i - 1] + f) / 2, f] : [f])).flatMap((f) => (CORNERS.includes(f) ? [[f, f - 2e-3], [f, f + 2e-3]] : [[f, f]])), cols = s > 0 ? list : list.slice().reverse(), radius = through(set.map((q) => [q.f, q.r]));
  const paint = (ao) => tone.map((v) => ao * v ** 0.9);     // metal seen in metal takes its colour twice
  const M = 9, K = 3;
  const lip = [0, 1].map(() => Array.from({ length: K + 1 }, () => [])), walls = [0, 1].map(() => [[], [], []]), bed = Array.from({ length: M }, () => []);
  for (const [f, near] of cols) {
    const c = channelAt(f, s), seen = near === f ? c : channelAt(near, s), room = c.wide, q = min(CUT.round, room * 0.12), r = radius(f), deep = min((CUT.sink * r + CUT.floor), room * SHALLOW), foot = [];
    [[c.a, c.na, c.wa, seen.na, seen.wa], [c.b, c.nb, c.wb, seen.nb, seen.wb]].forEach(([p, n, w, n1, w1], k) => {
      for (let i = 0; i <= K; i++) { const a = i / K * PI / 2; lip[k][i].push({ p: plus(plus(p, w, q * Math.sin(a)), n, -q * (1 - Math.cos(a))), n: unit(plus(w1.map((v) => v * Math.sin(a)), n1, Math.cos(a))) }); }
      const head = plus(plus(p, w, q), n, -q), end = plus(plus(p, w, q + CUT.lean * min(1, room)), n, -deep), lean = unit(plus(w1, n1, CUT.lean / 0.36));
      const by = set.reduce((d, g) => min(d, hypot(...sub(g.at, p)) / g.r), 9), glow = 0.3 + 0.6 * smooth(1.55, 1.25, by);     // brighter behind the middle of a stone, dark at the gaps
      walls[k][0].push({ p: head, n: lean, c: paint(glow) }); walls[k][1].push({ p: mix(head, end, 0.6), n: lean, c: paint(0.8 * glow) }); walls[k][2].push({ p: end, n: lean, c: paint(0.2) }); foot.push(end);
    });
    for (let i = 0; i < M; i++) {
      const p = mix(foot[0], foot[1], i / (M - 1)), side = min(i, M - 1 - i) / (M - 1) * room, gap = set.reduce((d, g) => { const v = sub(p, g.at), u = dot(v, g.up); return min(d, hypot(...plus(v, g.up, -u)) - g.r); }, 9);
      bed[i].push({ p, n: c.up, c: paint(0.12 + 0.5 * smooth(0.02, 0.16, gap) * smooth(0, 0.18, side)) });
    }
  }
  return { rim: [sheet(lip[0]), sheet(lip[1].slice().reverse())], bed: [sheet(walls[0], { colors: true }), sheet(bed, { colors: true }), sheet(walls[1].slice().reverse(), { colors: true })] };
}

// A bead: the upper half of an egg, its middle at `at`, with half sizes along the row, across it and upwards; dark at its foot.
const DOME = (() => { const g = new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, PI * 0.56); g.rotateX(PI / 2); return { p: g.attributes.position, i: g.index.array }; })();
function bead(out, at, c, size, lean, tone) {
  const up = unit(plus(c.up, lean)), y = unit(plus(c.across, up, -dot(c.across, up))), x = cross(y, up), from = out.P.length / 3;
  for (let k = 0; k < DOME.p.count; k++) {
    const u = DOME.p.getX(k), v = DOME.p.getY(k), w = DOME.p.getZ(k), ao = 0.25 + 0.75 * smooth(0, 0.6, w); out.P.push(...plus(plus(plus(at, x, u * size[0]), y, v * size[1]), up, w * size[2]));
    out.N.push(...unit(plus(plus(x.map((q) => q * u / size[0]), y, v / size[1]), up, w / size[2]))); out.U.push(u, v); out.C.push(...tone.map((q) => ao * q ** (1.3 * (1 - ao))));
  }
  for (const i of DOME.i) out.I.push(i + from);
}
/** The bar of metal left standing across the channel between two stones, wider at its ends where the beads grow out of it: flat top, two sides. */
function bar(out, c, half, wide, top, foot, tone) {
  const row = [-1, -0.62, -0.3, 0.3, 0.62, 1], broad = [1.75, 1.45, 1, 1, 1.45, 1.75], at = (x, y, z) => plus(plus(plus(c.mid, c.along, x), c.across, y), c.up, z), s = dot(cross(c.across, c.up), c.along) > 0 ? 1 : -1;
  const strip = (x0, z0, x1, z1, n, light) => { const from = out.P.length / 3;
    row.forEach((y, i) => [[x0, z0], [x1, z1]].forEach(([x, z], k) => { out.P.push(...at(x * broad[i] * half * s, y * wide, z)); out.N.push(...n); out.U.push(0, 0); out.C.push(...tone.map((q) => light[k] * q ** 0.35)); }));
    for (let i = 1; i < row.length; i++) { const q = from + 2 * i; out.I.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } };
  const side = c.along.map((v) => v * s);
  strip(-1, top, 1, top, c.up, [0.95, 0.95]); strip(1, top, 1.25, foot, unit(plus(side, c.up, 0.3)), [0.6, 0.25]); strip(-1.25, foot, -1, top, unit(plus(side.map((v) => -v), c.up, 0.3)), [0.25, 0.6]);
}
/** The metal that holds the stones of one side: in every gap four beads, each bent over the stone beside it, and a bar between them; two beads
 *  beyond the last stones, and the points filled with three smaller ones. */
function beads(out, set, s, tone) {
  const hold = (g, way, half) => {      // the pair on one side of a stone, `way` along the row; half: how far the middle of the gap is
    const y = 0.8 * g.r, x = 0.6 * g.r, a = max(0.09, min(0.13 + 0.1 * g.r, (half - x) / 2 + 0.03)), b = min(0.1 + 0.16 * g.r, g.wide / 2 - y - 0.01), high = CUT.sink * g.r + 0.05;
    for (const e of [-1, 1]) bead(out, plus(plus(plus(g.at, g.across, e * y), g.along, way * (x + a - 0.1)), g.up, -0.08), g, [a, b, high], g.along.map((v) => -way * 0.22 * v), tone);
  };
  set.forEach((g, i) => {
    for (const way of [-1, 1]) { const next = set[i + way]; hold(g, way, next ? hypot(...sub(next.at, g.at)) / 2 : g.r + 0.17); }
    if (!i) return;
    const p = set[i - 1], c = channelAt(placeAt(p, g.f, hypot(...sub(p.at, g.at)) / 2 + (p.r - g.r) / 2, s), s), r = (g.r + p.r) / 2;
    bar(out, c, 0.07, c.wide / 2 - 0.05, -CUT.sink * r + 0.01, -CUT.sink * r - CUT.floor, tone);      // its ends run on under the walls
  });
  for (const [end, tip] of [[set[0], FROM], [set[set.length - 1], TO]]) {
    const long = hypot(...sub(channelAt(tip, s).mid, end.at)) - end.r;
    for (const [far, side, k] of [[0.34, -1, 1], [0.34, 1, 1], [0.6, 0, 0.95]]) {
      const c = channelAt(placeAt(end, tip, end.r + long * far, s), s), deep = min(CUT.sink * end.r + CUT.floor, c.wide * SHALLOW), a = min(0.19 * k, c.wide * 0.27);
      bead(out, plus(plus(c.mid, c.across, (side * 0.23 - 0.06) * c.wide), c.up, -deep), c, [a, a, deep - 0.035], [0, 0, 0], tone);
    }
  }
}
/** The place along the row that lies `reach` from the middle of the stone g, towards the tip. */
function placeAt(g, tip, reach, s) { let a = g.f, b = tip; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (hypot(...sub(channelAt(m, s).mid, g.at)) < reach) a = m; else b = m; } return (a + b) / 2; }

// What the beads mirror, by direction: bright towards 12, dark towards 6, so that each reads as a round drop.  [R] The other metals' own room
// (finish.js) is made for broad faces; this one is laid in the same way, by day and in the display case.
const BEAD_ROOM = `float side = dot( d.xy, vec2( - 0.3, 0.95 ) );
return mix( 0.1, 1.15, smoothstep( - 0.6, 0.05, side ) ) * mix( 0.5, 1.0, smoothstep( - 0.4, 0.2, d.z ) );`;
/** Lays the greys of a mesh over the finished light of a metal, not under it, where the metal's room would bend them.  light: writes that light. */
function shade(m, light, key) {
  m.vertexColors = true; m.customProgramCacheKey = () => `${key} shaded`;
  m.onBeforeCompile = (s, renderer) => {
    light(s, renderer);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '').replace('#include <opaque_fragment>', 'outgoingLight *= vColor.rgb;\n#include <opaque_fragment>');
  };
  return lights(m);
}
function beadMetal(metal) {
  const m = metal.clone(), white = 1 / max(m.color.r, m.color.g, m.color.b);
  m.roughness = 0.24; m.userData = { sparkle: { room: 'soft', strength: 1 } };      // the lamps would lie on each bead as a net of dots
  return shade(m, (s) => {
    s.fragmentShader = `float beadRoom( vec3 d ) { ${BEAD_ROOM} }\n${s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float plain = smoothstep( 0.45, 0.7, envMapIntensity ), lit = smoothstep( 0.02, 0.1, envMapIntensity ), seen = beadRoom( inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix ) );
        vec3 room = pow( diffuseColor.rgb * ${white.toFixed(3)}, vec3( mix( 2.2, 1.0, min( seen, 1.0 ) ) ) ) * seen * dayLeft;      // gold is deeper where it mirrors shade
        outgoingLight = mix( outgoingLight * 0.6 + room * ( dayLeft < 1.0 ? 1.0 : 0.6 * lit ), mix( outgoingLight, room, 0.92 ), plain ); }
      #endif
      #include <opaque_fragment>`)}`; withLight(s);
  }, `tubogas bead 2 ${white.toFixed(3)}`);
}

function buildDiamondBezel({ model, trim, report }) {
  const group = new THREE.Group(); group.name = 'bezel';
  const { metal } = trim(model), list = model.auto ? AUTO : QUARTZ, sides = [1, -1].map((s) => [s, seats(list, s)]), { sheets, half } = ring(), top = max(metal.color.r, metal.color.g, metal.color.b), tone = metal.color.toArray().map((v) => v / top);
  const shaded = shade(metal.clone(), metal.onBeforeCompile, metal.customProgramCacheKey());
  shaded.roughness = 0.3; shaded.userData = { sparkle: { room: 'soft', strength: 0.6 } };      // deep and small: lamps in it would only flare
  const grain = beadMetal(metal), held = { P: [], N: [], C: [], U: [], I: [] }, beds = [];
  for (const [s, set] of sides) { const c = channel(half, s, set, tone); sheets.push(...c.rim); beds.push(...c.bed); beads(held, set, s, tone); }
  const gems = stoneMaterial(metal.color), add = (geo, material, name) => { const m = new THREE.Mesh(geo, material); m.name = name; group.add(m); return m; };
  add(geometry(sheets), metal, 'bezel ring');
  // the wall inside it, as in bezel.js
  add(gridGeo(5, 300, (i, j, out) => { const f = TAU * j / 300, z = lipZ(f) + 0.02, q = dropAt(D.OPENING, f, D.dialInset * i / 4); out[0] = q[0]; out[1] = q[1]; out[2] = z + (D.dialZ - 0.12 - z) * i / 4; }, null, { closedJ: true }), metal, 'bezel wall');
  add(geometry(beds), shaded, 'bezel channel'); add(geometry([held]), grain, 'bezel beads'); add(stones(sides.flatMap(([, set]) => set)), gems, 'diamonds');
  if (report) {
    let triangles = 0; group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    report.bezel = { stones: 2 * list.length, triangles };
    for (const [, set] of sides) set.forEach((g, i) => {
      if (i && hypot(...sub(g.at, set[i - 1].at)) < g.r + set[i - 1].r + 0.02) report.warnings.push(`bezel: stones ${i} and ${i + 1} touch`);
      if (2 * g.r > g.wide - 0.08) report.warnings.push(`bezel: stone ${i + 1} is wider than its channel`);
    });
  }
  return { group, dispose() { gems.dispose(); shaded.dispose(); grain.dispose(); } };
}
export default { buildDiamondBezel };
