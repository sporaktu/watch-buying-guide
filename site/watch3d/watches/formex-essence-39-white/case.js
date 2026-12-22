// The Essence 39's lower case with its lugs, and the crown at 3 o'clock. The surfaces are made in case-shapes.js, a quarter
// at a time: the two quarters by the crown have the recess behind it, the other two are plain.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { crown, mirrored, quarter } from './case-shapes.js';

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group(), lists = { brushed: [], polished: [], shaded: [], gap: [], satin: [] }, made = [];
  group.name = 'case';
  for (const [recess, sx] of [[true, 1], [false, -1]]) for (const [name, list] of Object.entries(quarter(recess))) for (const g of list) for (const sy of [1, -1]) lists[name].push(mirrored(g, sx, sy));
  const body = [...lists.brushed, ...lists.polished, ...lists.shaded], knob = crown();
  for (const f of checkCase(body, Object.values(knob).flat())) report.warnings.push(`case: ${f}`);
  for (const [name, list] of Object.entries(knob)) lists[name].push(...list);
  // the recess is brushed steel in the crown's shadow; the mark's floor is the finer satin
  for (const [name, m] of [['brushed', M.brushed], ['polished', M.polished], ['shaded', M.brushedAO], ['satin', M.satin], ['gap', F.gap]]) {
    const o = new THREE.Mesh(merge(lists[name]), m);
    o.name = `case ${name}`; o.castShadow = name === 'brushed' || name === 'polished'; o.receiveShadow = true;
    made.push(o.geometry); group.add(o);
  }
  return { group, dispose() { for (const g of made) g.dispose(); } };
}

/** Sizes against dims.js, points that are no numbers, and faces that look the other way from their normals. */
export function checkCase(body, knob) {
  const bad = [], bounds = (list) => {
    const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; let odd = 0, back = 0;
    for (const { attributes: { position: p, normal: n }, index } of list) {
      const P = p.array, N = n.array;
      for (let i = 0; i < P.length; i++) { if (!Number.isFinite(P[i]) || !Number.isFinite(N[i])) odd++; lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
      for (let i = 0; i < index.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map(k => index.array[i + k] * 3), u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]);
        const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        if (g[0] * (N[a] + N[b] + N[c]) + g[1] * (N[a + 1] + N[b + 1] + N[c + 1]) + g[2] * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) back++;
      }
    }
    if (odd) bad.push(`${odd} values are not numbers`);
    if (back) bad.push(`${back} faces look the wrong way`);
    return { lo, hi };
  };
  const near = (v, want, what, by = 0.05) => { if (!(Math.abs(v - want) <= by)) bad.push(`${what} is ${v.toFixed(2)}, not ${want}`); };
  const b = bounds(body), k = bounds(knob);
  near(b.lo[0], -D.caseHalf, 'the flank at 9'); near(b.hi[1], D.lugTipY, 'the lugs\' reach at 12'); near(b.lo[1], -D.lugTipY, 'the lugs\' reach at 6');
  near(b.lo[2], D.lugLowZ, 'the lowest point'); near(b.hi[2], D.shoulderZ, 'the shoulder');
  near(k.hi[0], D.crownOut, 'the crown\'s end'); near(k.hi[1], D.crownR, 'the crown\'s radius');
  return bad;
}
