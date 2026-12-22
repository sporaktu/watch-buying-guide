// The Marbella's mid-case with its four lug ends, and the crown at 3 o'clock. The surfaces are made in case-shapes.js, a quarter at
// a time: the two quarters by the crown have the flat cut behind it, the other two are plain.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { D, flankX } from './dims.js';
import { CROWN, crown, mirrored, quarter } from './case-shapes.js';

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group(), lists = { brushed: [], polished: [], shaded: [], gap: [] }, made = [];
  for (const [relief, sx] of [[true, 1], [false, -1]]) for (const [name, list] of Object.entries(quarter(relief))) for (const g of list) for (const sy of [1, -1]) lists[name].push(mirrored(g, sx, sy));
  const knob = crown();
  for (const f of checkCase(lists, knob)) report.warnings.push(`case: ${f}`);
  for (const [name, m] of [['brushed', M.brushed], ['polished', M.polished], ['shaded', M.brushedAO], ['gap', F.gap]]) for (const [what, list] of [['case', lists[name]], ['crown', knob[name]]]) {
    if (!list) continue;
    const o = new THREE.Mesh(merge(list), m);
    o.name = `${what} ${name}`; o.castShadow = name !== 'gap'; o.receiveShadow = true;
    made.push(o.geometry); group.add(o);
  }
  return { group, dispose() { for (const g of made) g.dispose(); } };
}

/** Sizes against dims.js, points that are no numbers, and faces that look into the steel. */
export function checkCase(lists, knob) {
  const bad = [], scan = (all) => {
    const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; let odd = 0, count = 0;
    for (const { attributes: { position: { array: P }, normal: { array: N } }, index } of all) {
      count += index.count / 3;
      for (let i = 0; i < P.length; i++) { if (!Number.isFinite(P[i]) || !Number.isFinite(N[i])) odd++; lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
    }
    if (odd) bad.push(`${odd} values are not numbers`);
    return { lo, hi, count };
  };
  const near = (v, want, what, by = 0.05) => { if (!(Math.abs(v - want) <= by)) bad.push(`${what} is ${v.toFixed(2)}, not ${want.toFixed(2)}`); };
  const b = scan([...lists.brushed, ...lists.polished, ...lists.shaded]), k = scan([...knob.polished, ...knob.shaded]);
  near(b.lo[0], -D.caseR, 'the flank at 9'); near(b.hi[0], D.caseR, 'the flank at 3'); near(b.hi[1], D.lugTipY, 'the lugs\' reach at 12'); near(b.lo[1], -D.lugTipY, 'the lugs\' reach at 6');
  near(b.hi[2], D.caseTopZ, 'the level top'); near(b.lo[2], -2.28, 'the lugs\' foot', 0.08);
  near(k.hi[0], D.crownOut, 'the crown\'s end'); near(k.lo[0], D.crownIn, 'the crown\'s start'); near(k.hi[1], D.crownFlat, 'the crown\'s flat'); near(k.hi[2] - CROWN.z, D.crownFlat / Math.cos(Math.PI / 6), 'the crown\'s point');
  // each brushed face must look out of the steel: up on top, down beneath, away from the middle on the flank
  let wrong = 0;
  for (const { attributes: { position: { array: P }, normal: { array: N } } } of lists.brushed) for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = P.subarray(i, i + 3), [nx, ny, nz] = N.subarray(i, i + 3), side = Math.abs(nz) < 0.3 && Math.abs(Math.abs(x) - flankX(y)) < 0.12;
    if (side ? nx * x + ny * y <= 0 : z > 0.52 ? nz <= 0 : ny * y <= 0 && nz >= 0) wrong++;
  }
  if (wrong) bad.push(`${wrong} points look into the steel`);
  if (b.count + k.count > 90000) bad.push(`${b.count + k.count} triangles`);
  return bad;
}
