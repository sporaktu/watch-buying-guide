// The case back: the brushed ring that screws into the case, its engraving, the wide polished bevel and the sapphire.
// Built facing +Z in a group turned half a turn about Y, so x is the picture's right and heights are h = -z.
// The engraving is read off A Blog to Watch no. 7 made straight (research/watch3d/horage-supersede.md): degrees clockwise from 12.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { ringWord, grooves } from './strokes.js';

const FACE = -D.backZ, R = 17.17, CAP = 1.17, PEN = 0.15;                    // [R]
// [R] first and last degree of each word's centre lines
const WORDS = [['HORAGE', 3.6, 28.6], ['SWITZERLAND', 43, 86.4], ['904L', 189.2, 203], ['200m/660ft', 219, 257.4], ['SG0000', 273, 296.6], ['SUPERSEDE', 311.6, 348.8]];
const ARROW = [99.4, 109.2];                                                 // [R] from its point to its tail; it points anticlockwise

const at = (r, deg) => [r * Math.sin(deg * Math.PI / 180), r * Math.cos(deg * Math.PI / 180)];

/** The arrow as an outline cut into the face: a shaft bent with the ring and a plain triangular head. */
function arrow() {
  const [a, b] = ARROW, neck = a + 2.7, up = [], low = [];
  for (let i = 0; i <= 8; i++) { const q = neck + (b - neck) * i / 8; up.push(at(R + 0.2, q)); low.push(at(R - 0.2, q)); }
  return [[at(R, a), at(R + 0.52, neck), ...up, ...low.reverse(), at(R - 0.52, neck), at(R, a)]];
}

export async function buildBack({ M, F, report }) {
  const group = new THREE.Group(), inner = new THREE.Group();
  inner.rotation.y = Math.PI;
  group.add(inner);
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; inner.add(m); return m; };
  const segs = 220, e = 0.07;

  // [radius, height] runs, outside to inside; the ring is turned, so its brushing runs round.
  add(merge([
    lathe([[[D.ringR1 - e, FACE], [D.ringR0 + 0.05, FACE]]], { segs }),
    lathe([[[D.ringR1, -0.2], [D.ringR1, FACE - e]]], { segs }),
  ]), F.brushed, 'back ring');
  add(merge([
    lathe([[[D.ringR1, FACE - e], [D.ringR1 - e, FACE]]], { segs }),
    lathe([[[D.ringR0 + 0.05, FACE], [D.ringR0, FACE - 0.03]], [[D.ringR0, FACE - 0.03], [D.bevelR0 + 0.06, FACE - 0.62]], [[D.bevelR0 + 0.06, FACE - 0.62], [D.bevelR0, FACE - 0.68]]], { segs }),
  ]), F.bright, 'back bevel');
  // the wall down to the glass and the dark gasket beside it
  add(lathe([[[D.bevelR0, FACE - 0.68], [D.bevelR0, FACE - 1.5]]], { segs: 120 }), F.satin, 'back wall');

  const cut = F.satin.clone();
  cut.vertexColors = true; cut.roughness = 0.26;
  add(grooves([...WORDS.flatMap(([w, a, b]) => ringWord(w, CAP, R, a, b)), ...arrow()], PEN, FACE + 0.012), cut, 'back engraving');

  // Sapphire: two additive shells, kept faint, since a flat glass mirrors a whole lamp at once and would veil the movement.
  const quiet = (m, v) => { const c = m.clone(); c.specularIntensity = v; return c; };
  const hg = FACE - 0.62;
  add(lathe([[[D.bevelR0, hg - 0.12], [D.bevelR0 - 0.14, hg]], [[D.bevelR0 - 0.14, hg], [0, hg + 0.02]]], { segs: 96 }), quiet(M.crystal, 0.03), 'crystal back');
  const under = add(new THREE.CircleGeometry(D.bevelR0, 96), quiet(M.crystalInner, 0.015), 'crystal back inner');
  under.position.z = -D.backGlassIn;
  if (hg - -D.backGlassIn < 0.3) report.warnings.push('back: the sapphire is thinner than 0.3 mm');
  return { group, dispose() { cut.dispose(); } };
}
