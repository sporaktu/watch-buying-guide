// The case of the Heure H: a solid H cut from one plate, flat on top, its flanks upright and its long edges just broken; the opening for
// the glass with a thin rim; the fluted crown at 3; and the flat crystal. Outline and measures come from the size (size.js, dims.js).
import * as THREE from '../../vendor/three.module.js';
import { lathe, arc, merge } from '../../kit/geo.js';
import { square, wall, face } from './shape.js';

const EDGE = 0.16, UNDER = 0.22;                 // [R] front: a hair of light along the edges; [E] the underside's edge
const RIM_R = 0.17, RIM = 0.3;                   // [R] the opening's corner radius as a share of its half width; the rim's width
const SEAL = 0.05, FLUTES = 22, FLUTE = 0.13;    // [E] the seal round the glass; [R] about 11 flutes in sight, so 22; their depth

export default (size) => {
  const { D, own } = size;
  const flutes = own('case', 'FLUTES', FLUTES), quarter = Array.from({ length: 5 }, (_, i) => (i / 4) * Math.PI / 2);
  const open = (x, steps) => square(x, x, D.rimX * RIM_R + (x - D.rimX), steps);
  const mesh = (name, geometry, material, shadow = true) => { const m = new THREE.Mesh(geometry, material); m.name = name; m.castShadow = shadow; m.receiveShadow = shadow; return m; };

  /** The steel H, solid from its underside up, with the opening down to the dial's level. */
  async function buildCase({ trim, model, M }) {
    const group = new THREE.Group(), T = trim(model); group.name = 'case';
    const line = (grow) => size.outline(10, grow);
    const rows = [
      ...quarter.map((a) => ({ line: line(-UNDER * (1 - Math.sin(a))), z: UNDER * (1 - Math.cos(a)) })),
      ...quarter.map((a) => ({ line: line(-EDGE * (1 - Math.cos(a))), z: D.topZ - EDGE * (1 - Math.sin(a)) })),
    ];
    if (new Set(rows.map((r) => r.line.length)).size !== 1) throw new Error('the outline changes its points as it is moved in');
    const mouth = open(D.rimX + RIM / 2), seat = open(D.rimX), lip = open(D.openX);
    group.add(mesh('case body', merge([wall(rows), face(line(-UNDER), 0, { down: true })]), T.polished));
    group.add(mesh('case front', face(line(-EDGE), D.topZ, { holes: [mouth] }), T.front));
    group.add(mesh('case rim', merge([wall([{ line: seat, z: D.topZ - 0.12 }, { line: mouth, z: D.topZ }], { inward: true }), wall([{ line: seat, z: D.glassUnder - 0.04 }, { line: seat, z: D.topZ - 0.12 }], { inward: true })]), T.polished));
    group.add(mesh('case ledge', face(seat, D.glassUnder - 0.04, { holes: [lip] }), T.polished));
    group.add(mesh('case inner wall', wall([{ line: lip, z: D.dialZ - 0.05 }, { line: lip, z: D.glassUnder - 0.04 }], { inward: true }), T.inner));
    group.add(mesh('gasket', wall([{ line: open(D.rimX - SEAL), z: D.glassUnder }, { line: open(D.rimX - SEAL), z: D.topZ - 0.1 }], { inward: true }), M.gasket, false));
    return { group };
  }

  /** The crown: a stem out of the flank, a fluted barrel and a low domed cap. Nothing on the cap could be read, so it is plain. */
  async function buildCrown({ trim, model }) {
    const group = new THREE.Group(), T = trim(model), R = D.crownR, L = D.crownL, cap = L * 0.16, stem = 0.12; group.name = 'crown';
    const cut = (r, z, phi) => [r > R * 0.9 ? r - FLUTE * R / 1.65 * Math.abs(Math.sin((phi * flutes) / 2)) ** 1.6 : r, z];
    const barrel = lathe([[[R * 0.9, stem], [R * 0.985, stem + 0.05], [R, stem + 0.16]], [[R, stem + 0.16], [R, L - cap - 0.14]], [[R, L - cap - 0.14], [R * 0.96, L - cap - 0.03], [R * 0.9, L - cap]]], { segs: flutes * 14, mod: cut });
    const dome = lathe([[[R * 0.9, L - cap], [R * 0.86, L - cap + 0.06]], arc(0, L - R * 2.6, R * 2.6, Math.acos((R * 0.86) / (R * 2.6)), Math.PI / 2, 10)], { segs: 96 });
    const foot = lathe([[[R * 0.5, -0.6], [R * 0.5, stem]], [[R * 0.5, stem], [R * 0.9, stem]].reverse()], { segs: 64 });
    const g = mesh('crown', merge([barrel, dome]), T.polished), f = mesh('crown stem', foot, T.inner);
    for (const m of [g, f]) { m.geometry.rotateY(Math.PI / 2); m.geometry.translate(D.bodyX, 0, D.crownZ); group.add(m); }
    return { group };
  }

  /** The crystal: a flat sapphire whose top edge is eased, seen only by what it reflects. */
  async function buildCrystal({ M }) {
    const group = new THREE.Group(), x = D.rimX - SEAL - 0.02, ease = 0.18; group.name = 'crystal';
    const g = merge([wall([{ line: open(x), z: D.glassUnder }, { line: open(x), z: D.glassTop - ease }, { line: open(x - ease), z: D.glassTop }]), face(open(x - ease), D.glassTop)]);
    const over = mesh('crystal', g, M.crystal, false), under = mesh('crystal underside', face(open(x), D.glassUnder), M.crystalInner, false);
    over.renderOrder = 3; under.renderOrder = 2; group.add(under, over);
    return { group };
  }

  return { buildCase, buildCrown, buildCrystal };
};
