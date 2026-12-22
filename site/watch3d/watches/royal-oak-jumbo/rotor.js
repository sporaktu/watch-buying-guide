// The rotor of calibre 7121: 22 ct gold, openwork, hanging in its own frame (weight towards -y) as you look at the back.
// x to the right, y up, z towards you.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { plate, domed } from '../../kit/finishes.js';
import { MONOGRAM } from './ap-letters.js';
import * as S from './movement-shapes.js';
import { wordmark, onLine, engraved } from './movement-glyphs.js';

const { ROTOR, DEG } = S;

/** The heavy rim: a section swept round, each radius as far as the slanting cut at its end. n: lean of the normal outwards, degrees. */
function rim(Z, steps = 72) {
  const t = Z.rotorTop, foot = Z.weightFoot, step = Z.rotor - 0.12, P = [], N = [], U = [];
  const at = (r, a, z) => [r * Math.sin(a), -r * Math.cos(a), z];
  // [r, z, n] pairs; the top is a very flat cone and its normals open out a little, so that it runs from light to dark as the maker's does
  const runs = [
    [[12.55, step, 0], [13.12, step, 0]], [[13.12, step, -88], [13.12, t - 0.12, -88]], [[13.12, t - 0.12, -60], [13.24, t, -30]],
    [[13.24, t, 2], [13.85, t - 0.012, 11], [14.42, t - 0.04, 22]], [[14.42, t - 0.04, 36], [14.5, t - 0.08, 45], [14.55, t - 0.17, 66]], [[14.55, t - 0.17, 90], [14.55, foot, 90]],
  ];
  const put = (q, a, n) => { P.push(...q); const l = n * DEG; N.push(Math.sin(l) * Math.sin(a), -Math.sin(l) * Math.cos(a), Math.cos(l)); U.push(q[0] / 9, q[1] / 9); };
  const end = (r) => ROTOR.rimEnd(r) * DEG;
  for (const run of runs) for (let i = 0; i + 1 < run.length; i++) for (let j = 0; j < steps; j++) {
    const [p, q] = [run[i], run[i + 1]], u = (2 * j / steps - 1), v = (2 * (j + 1) / steps - 1), [a, b, c, d] = [end(p[0]) * u, end(p[0]) * v, end(q[0]) * v, end(q[0]) * u];
    put(at(p[0], a, p[1]), a, p[2]); put(at(q[0], d, q[1]), d, q[2]); put(at(q[0], c, q[1]), c, q[2]);
    put(at(p[0], a, p[1]), a, p[2]); put(at(q[0], c, q[1]), c, q[2]); put(at(p[0], b, p[1]), b, p[2]);
  }
  // the two cut ends
  const line = runs.flat().slice(2);
  for (const s of [1, -1]) for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]]; if (Math.abs(p[0] - q[0]) < 1e-6) continue;
    const A = at(p[0], s * end(p[0]), p[1]), B = at(q[0], s * end(q[0]), q[1]), Bf = at(q[0], s * end(q[0]), foot), Af = at(p[0], s * end(p[0]), foot);
    const n = [s * Math.cos(end(14)), Math.sin(end(14)), 0.12], tri = s > 0 ? [A, Bf, B, A, Af, Bf] : [A, B, Bf, A, Bf, Af];
    const e1 = [0, 1, 2].map(k => tri[1][k] - tri[0][k]), e2 = [0, 1, 2].map(k => tri[2][k] - tri[0][k]);
    const face = e1[1] * e2[2] - e1[2] * e2[1] > 0 ? 1 : -1, list = face === s ? tri : [tri[0], tri[2], tri[1], tri[3], tri[5], tri[4]], l = Math.hypot(...n);
    for (const v of list) { P.push(...v); N.push(n[0] / l, n[1] / l, n[2] / l); U.push(v[0], v[1]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

/** Returns lists of geometry by finish: brushed, polished (gold), steel, gaps, walls and letters (of the engraving). grainUV lays brushing along an angle. */
export function rotorParts(Z, grainUV) {
  const brushed = [], polished = [], steel = [], gaps = [], walls = [], letters = [];
  const body = plate(ROTOR.outline, { holes: [ROTOR.opening, ...ROTOR.windows, S.ring(ROTOR.bore, [0, 0], 96)], z0: Z.rotorFoot, z1: Z.rotor, bevel: 0.13, holeBevel: 0.13, steps: 2 });
  brushed.push(grainUV(body.top, 90)); polished.push(body.edge, rim(Z));
  const [outer, ...holes] = S.monogram(MONOGRAM[0]);
  const ap = plate(outer, { holes, z0: Z.rotorFoot, z1: Z.rotor - 0.03, bevel: 0.08, holeBevel: 0.07, steps: 3 });
  polished.push(domed(ap.top, [-0.6, -6.7], 3.6, 0.2), ap.edge);   // very slightly cushioned: a flat face would mirror one tone
  // the name, cut into the brushed gold
  const name = engraved(wordmark(onLine(ROTOR.word)), Z.rotor);
  // light letters; under each, a hair lower down, the same shape in the dark: the edge of the cut that lies in shadow
  walls.push(...name.wall.map(g => g.translate(0, 0, 0.006)), ...name.floor.map(g => g.clone().translate(0.022, -0.045, -0.002)));
  letters.push(...name.floor.map(g => domed(g.translate(0, 0, 0.005), [ROTOR.word.x, -10.5], 5, 0.16)));
  // the dished countersink, and the steel race the rotor turns on
  polished.push(lathe([[[ROTOR.bore + 0.02, Z.rotor - 0.1], [ROTOR.bore - 0.1, Z.rotor - 0.14], [ROTOR.bearing + 0.12, Z.rotor - 0.25]], [[ROTOR.bearing + 0.12, Z.rotor - 0.25], [ROTOR.bearing - 0.02, Z.rotor - 0.27]]], { segs: 96 }));
  const b = ROTOR.bearing, z = Z.rotor - 0.24;
  steel.push(lathe([[[b, z - 0.1], [b, z - 0.02], [b - 0.04, z]], [[b - 0.04, z], [b - 0.13, z - 0.01]], [[b - 0.13, z - 0.01], [b - 0.17, z - 0.06]], [[b - 0.17, z - 0.06], [b - 0.27, z - 0.05], [b - 0.31, z - 0.09]], [[b - 0.31, z - 0.09], [b - 0.4, z - 0.12]]], { segs: 96 }));
  for (let i = 0; i < 9; i++) gaps.push(plate(S.ccw([...S.arcPts(b - 0.02, 40 * i, 40 * i + 17), ...S.arcPts(b - 0.09, 40 * i + 17, 40 * i)]), { z0: z, z1: z + 0.006, bevel: 0 }).top);
  gaps.push(plate(S.ring(b - 0.38, [0, 0], 72), { holes: [S.ring(S.BEARING.r - 0.03, [0, 0], 72)], z0: z - 0.2, z1: z - 0.14, bevel: 0 }).top);
  return { brushed, polished, steel, gaps, walls, letters };
}
