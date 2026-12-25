// The Happy Sport 33's hands: leaf-shaped, slightly domed from edge to edge, each on a round boss of its own, the bosses stepping in towards the
// top; a seconds hand with a leaf for a counterweight; the post's tube with its bright pin. Built pointing at 12; tick() turns them.
// Outlines [R], each hand turned upright on 278608-3012_01 and 278608-3002_01 at its own height (46.4 px a mm): [y, half its width].
// The dome [E]: 278608-3002 shows one soft run of light across a hand and no ridge. 7 steps a second: 25,200 beats an hour [M].
// All of one metal, the seconds hand too, on the gold versions as well [R] 278608-4001, -6002, -6013, 275378-5011.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { EDGE, satin } from './dial-light.js';
import { gridGeo, lathe, merge } from '../../kit/geo.js';

const T = 0.16;            // [E] thickness at the edge
const HOUR = [[0.3, 0.33], [1, 0.36], [2, 0.42], [3, 0.48], [5, 0.61], [6, 0.68], [6.12, 0.685], [6.3, 0.67], [6.5, 0.64], [7, 0.51], [7.5, 0.35], [8, 0.15], [8.16, 0.09], [8.23, 0.045], [8.25, 0]];                    // NOT IN DIMS: 8.25 long, hourLen says 7.35
const MINUTE = [[0.3, 0.3], [1, 0.325], [2, 0.37], [3, 0.41], [5.3, 0.5], [7, 0.57], [8.9, 0.612], [9.1, 0.615], [9.3, 0.605], [10, 0.505], [10.5, 0.38], [11, 0.17], [11.1, 0.11], [11.165, 0.05], [11.18, 0]];           // [R] 11.18 long
const NEEDLE = [[0.3, 0.1], [1.5, 0.093], [6, 0.084], [11.8, 0.0745], [12, 0.074], [12.08, 0.073], [12.13, 0.067], [12.165, 0.054], [12.185, 0.036], [12.195, 0.018], [12.2, 0]];                                                                                     // NOT IN DIMS: 12.2 long, secondsLen says 11.6
const TAIL = [[0.3, 0.17], [1, 0.14], [2.4, 0.115], [3.55, 0.095], [3.75, 0.11], [3.88, 0.165], [4, 0.235], [4.15, 0.3], [4.3, 0.338], [4.45, 0.35], [4.6, 0.34], [4.75, 0.31], [4.9, 0.25], [5.05, 0.165], [5.15, 0.09], [5.19, 0.045], [5.2, 0]];   // NOT IN DIMS: 5.2 long, secondsTail says 4
const BOSS = { hour: 0.91, minute: 0.74, seconds: 0.56 };        // [R]
const POST_TOP = D.secondsZ + 0.16;                             // NOT IN DIMS: postTop says 5.15; the tube stands hardly over the seconds hand

/** The outline as a smooth line through its points, [y, half width], three steps or more between two of them. */
function fine(table) {
  const out = [], gap = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  for (let i = 0; i + 1 < table.length; i++) {
    const b = table[i], c = table[i + 1], a = table[i - 1] || b, d = table[i + 2] || c, p = gap(a, b), q = gap(b, c), r = gap(c, d), n = Math.max(3, Math.ceil(q / 0.8));
    const m = (k) => [i ? ((c[k] - b[k]) / q - (c[k] - a[k]) / (p + q) + (b[k] - a[k]) / p) * q : c[k] - b[k], i + 2 < table.length ? ((c[k] - b[k]) / q - (d[k] - b[k]) / (q + r) + (d[k] - c[k]) / r) * q : c[k] - b[k]];
    const M = [m(0), m(1)];
    for (let j = 0; j < n; j++) { const t = j / n; out.push([0, 1].map((k) => b[k] + t * (M[k][0] + t * (3 * (c[k] - b[k]) - 2 * M[k][0] - M[k][1] + t * (M[k][0] + M[k][1] - 2 * (c[k] - b[k])))))); }
  }
  return [...out, table[table.length - 1]];
}

/** One blade about height z: a domed top, straight sides, a flat underside. dome: how far the edges lie below the middle at the widest; cut: the
 *  width of a slanting edge between top and sides, or 0. */
function blade(table, z, { dome = 0.05, back = false, cut = 0 } = {}) {
  const line = fine(table), wide = Math.max(...line.map((q) => q[1]));
  const top = z + T / 2, s = back ? -1 : 1, across = 8, fall = (w, f) => dome * (w / wide) * f * f;
  const grid = (nj, at) => gridGeo(line.length, nj, (i, j, o) => { const [x, h] = at(line[i][1], j); o[0] = -s * x; o[1] = s * line[i][0]; o[2] = h; }, (i, j, o) => { o[0] = line[i][0] / 9; o[1] = j / 9; });
  const off = (w) => Math.min(cut, 0.4 * w), low = (w) => top - fall(w, 1) - 0.9 * off(w);
  const face = grid(across + 1, (w, j) => { const f = 2 * j / across - 1, u = w - off(w); return [u * f, top - fall(w, w ? u * f / w : 0)]; });
  const side = (e) => grid(2, (w, j) => [e * w, j === (e > 0 ? 1 : 0) ? z - T / 2 : low(w)]);
  const slant = (e) => grid(2, (w, j) => { const u = w - off(w); return j === (e > 0 ? 1 : 0) ? [e * w, low(w)] : [e * u, top - fall(w, w ? u / w : 0)]; });
  return [face, side(1), side(-1), ...(cut ? [slant(1), slant(-1)] : []), grid(2, (w, j) => [w * (1 - 2 * j), z - T / 2])];
}
/** A round boss: a flat ring with a fine round edge, and its pipe going down to `foot`. */
const boss = (r, z, foot, hole) => {
  const t = z + T / 2 + 0.012, u = z - T / 2, c = 0.03;
  return lathe([[[r - 0.09, foot], [r - 0.09, u]], [[r - 0.09, u], [r, u]], [[r, u], [r, t - c]], [[r, t - c], [r - 0.009, t - 0.009], [r - c, t]], [[r - c, t], [hole, t]]], { segs: 72 });
};

export function buildHands({ F, metals, model, report }) {
  const group = new THREE.Group(), H = {}, free = [];  group.name = 'hands';
  const add = (to, geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; to.add(m); };
  const hand = (name, parts) => { const g = H[name] = new THREE.Group(), s = satin(F, metals(model).trim.hand); g.name = name; g.userData.lit = s; free.push(s.m); add(g, merge(parts), s.m, `${name} hand`); group.add(g); };
  const cut = EDGE(metals(model).trim.hand);
  hand('hour', [...blade(HOUR, D.hourZ, { cut }), boss(BOSS.hour, D.hourZ, D.dialZ - 0.1, 0.3)]);
  hand('minute', [...blade(MINUTE, D.minuteZ, { cut }), boss(BOSS.minute, D.minuteZ, D.hourZ, 0.3)]);
  hand('seconds', [...blade(NEEDLE, D.secondsZ, { dome: 0.012, cut: cut * 0.6 }), ...blade(TAIL, D.secondsZ, { dome: 0.03, back: true, cut: cut * 0.8 }), boss(BOSS.seconds, D.secondsZ, D.minuteZ, 0.2)]);
  // the tube the seconds hand sits on, dark inside, and the pin in it
  const p = POST_TOP;
  add(H.seconds, merge([lathe([[[0.27, D.secondsZ], [0.27, p - 0.03]], [[0.27, p - 0.03], [0.26, p - 0.008], [0.235, p]], [[0.235, p], [0.17, p]], [[0.17, p], [0.15, p - 0.12]]], { segs: 48 }),
    lathe([[[0.085, p - 0.12], [0.08, p - 0.05], [0.058, p - 0.015], [0.03, p], [0, p + 0.004]]], { segs: 32 })]), H.seconds.userData.lit.m, 'post');
  add(H.seconds, lathe([[[0.16, p - 0.1], [0, p - 0.1]]], { segs: 32 }), F.dark, 'post hole');

  if (D.minuteZ + T / 2 + 0.012 > D.secondsZ - T / 2 || D.hourZ + T / 2 + 0.012 > D.minuteZ - T / 2) report?.warnings.push('hands: two bosses touch');
  const turn = 2 * Math.PI;
  return { group, tick(d) {
    const s = d.getSeconds() + Math.floor(d.getMilliseconds() * 7 / 1000) / 7, m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
    for (const [g, part] of [[H.hour, h / 12], [H.minute, m / 60], [H.seconds, s / 60]]) g.rotation.z = g.userData.lit.turn.value = -turn * part;
  }, dispose() { for (const m of free) m.dispose(); } };
}
export default { buildHands };
