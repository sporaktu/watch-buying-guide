// The case back: a polished white gold cover that falls away in one slope to an upright edge, a low lip round the glass, the seat seen through it, and
// the flat sapphire that stands a little proud. The cover carries no writing: the maker's back pictures show none.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

const SEGS = 360, WINDOW = 14.86;                       // [R] back: the opening the calibre is seen through
const BACK_GLASS = { out: 0.03, under: 0.012, edge: 0.16 };   // a flat glass mirrors a whole lamp at once and would veil the calibre

export function buildBack({ M, F, report }) {
  const group = new THREE.Group(), own = [];
  // no castShadow: the one lamp that throws shadows stands before the dial, so nothing back here can throw one
  const mesh = (geo, mat, name, order = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.receiveShadow = !order; m.renderOrder = order; group.add(m); return m; };
  const [lipIn, lipOut, brink, edge, neck, joint] = D.cover, G = D.backGlassR, seat = D.backZ + D.backGlassT + 0.03;
  // lathe() wants its line walked so that the metal lies to the left; the back is walked from the joint outward and in towards the glass
  const bow = (a, b, sag, n) => { const dr = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dr, dz); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 4 * sag * t * (1 - t); return [a[0] + dr * t - dz / l * s, a[1] + dz * t + dr / l * s]; }); };
  const slopeA = [lipOut[0] + 0.14, lipOut[1] + 0.02], slopeB = [brink[0] - 0.05, brink[1] - 0.03];
  mesh(lathe([
    [[G + 0.03, seat], [G + 0.03, lipIn[1] + 0.03]], [[G + 0.03, lipIn[1] + 0.03], [G + 0.07, lipIn[1]]],
    bow([G + 0.07, lipIn[1]], lipOut, -0.02, 6), [lipOut, [lipOut[0] + 0.03, lipOut[1] + 0.05], slopeA],
    bow(slopeA, slopeB, -0.03, 12), [slopeB, brink], [brink, edge], [edge, neck], [neck, joint, [joint[0], joint[1] + 0.2]],
  ], { segs: SEGS }), F.gold, 'back cover');
  mesh(lathe([[[WINDOW, 0.2], [WINDOW, seat + 0.04]], [[WINDOW, seat + 0.04], [WINDOW + 0.04, seat]], [[WINDOW + 0.04, seat], [G + 0.03, seat]]], { segs: 240 }), F.goldSatin, 'back seat');
  mesh(lathe([[[G - 0.03, D.backZ + 0.36], [G + 0.04, D.backZ + 0.34]]], { segs: 200 }), M.gasket, 'back gasket');

  const glass = (from, strength) => { const m = from.clone(); m.specularIntensity = strength; own.push(m); return m; };
  mesh(lathe([[[0, D.backZ], [G - 0.62, D.backZ]]], { segs: 160 }), glass(M.crystal, BACK_GLASS.out), 'crystal back', 20);
  mesh(lathe([[[G - 0.62, D.backZ], [G - 0.01, D.backZ + 0.24]], [[G - 0.01, D.backZ + 0.24], [G - 0.01, seat]]], { segs: 160 }), glass(M.crystal, BACK_GLASS.edge), 'crystal back edge', 20);
  mesh(lathe([[[G - 0.02, D.backZ + D.backGlassT], [0, D.backZ + D.backGlassT]]], { segs: 160 }), glass(M.crystalInner, BACK_GLASS.under), 'crystal back inner', 19);

  if (D.cover.some(([, z]) => z < D.backZ)) report.warnings.push('back: the glass is not the lowest point');
  return { group, dispose() { for (const m of own) m.dispose(); } };
}
