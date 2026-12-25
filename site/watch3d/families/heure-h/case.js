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

  /** The strap and the bracelet are wider than the gap between the feet, so they pass behind them: below D.footZ each foot keeps only the leg
   *  outside the strap [E]. low(grow): the outline down there; pockets: the four undersides of the feet that look down on the strap. */
  function pocketed(line) {
    const px = Math.max(D.strapW, own('bracelet', 'LINKS', {}).width || 0, own('case', 'BEHIND', 0)) / 2 + 0.2, full = line(0);
    const cut = (p, grow = 0) => (Math.abs(p[1]) > D.barY + grow + 1e-6 && Math.abs(p[0]) < px - grow ? [Math.sign(p[0]) * (px - grow), p[1]] : p), moved = full.map((p) => cut(p));
    const keep = moved.map((p, i) => { const q = moved[(i + moved.length - 1) % moved.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
    const low = (grow) => line(grow).map((p) => cut(p, grow)).filter((_, i) => keep[i]);
    const pockets = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => {
      const own_ = full.filter((p) => p[0] * sx > 1e-6 && p[1] * sy > D.barY + 1e-6 && Math.abs(p[0]) < px).map((p) => [p[0] * sx, p[1] * sy]).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
      const ring = [[px, own_[0][1]], ...own_, [Math.min(px, own_[own_.length - 1][0]), D.barY], [px, D.barY]], out = ring.filter((p, i) => { const q = ring[(i + ring.length - 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
      const turned = out.map((p) => [p[0] * sx, p[1] * sy]), area = turned.reduce((s, p, i) => { const q = turned[(i + 1) % turned.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
      return area > 0 ? turned : turned.reverse();
    });
    return { low, pockets };
  }

  /** The steel H, from its underside up, with the opening down to the dial's level. */
  async function buildCase({ trim, model, M }) {
    const group = new THREE.Group(), T = trim(model); group.name = 'case';
    const line = (grow) => size.outline(10, grow), { low, pockets } = pocketed(line);
    const lower = [...quarter.map((a) => ({ line: low(-UNDER * (1 - Math.sin(a))), z: UNDER * (1 - Math.cos(a)) })), { line: low(0), z: D.footZ }];
    const broken = quarter.map((a) => ({ line: line(-EDGE * (1 - Math.cos(a))), z: D.topZ - EDGE * (1 - Math.sin(a)) })), upper = [{ line: line(0), z: D.footZ }, broken[0]];
    if ([lower, upper].some((rows) => new Set(rows.map((r) => r.line.length)).size !== 1)) throw new Error('the outline changes its points as it is moved in');
    const mouth = open(D.rimX + RIM / 2), seat = open(D.rimX), lip = open(D.openX);
    const body = mesh('case body', merge([wall(lower), wall(upper), face(low(-UNDER), 0, { down: true }), ...pockets.map((p) => face(p, D.footZ, { down: true }))]), T.polished);
    body.userData.caseEnd = D.footY; group.add(body);      // the wrist and hand views take 18 mm for case unless a shorter one says so (kit/wrist.js)
    group.add(mesh('case edge', wall(broken), T.edge));
    group.add(mesh('case front', face(line(-EDGE), D.topZ, { holes: [mouth] }), T.front));
    group.add(mesh('case rim edge', wall([{ line: seat, z: D.topZ - 0.12 }, { line: mouth, z: D.topZ }], { inward: true }), T.edge));
    group.add(mesh('case rim', wall([{ line: seat, z: D.glassUnder - 0.04 }, { line: seat, z: D.topZ - 0.12 }], { inward: true }), T.polished));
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
    const g = mesh('crown', merge([barrel, dome]), T.round), f = mesh('crown stem', foot, T.inner);
    for (const m of [g, f]) { m.geometry.rotateY(Math.PI / 2); m.geometry.translate(D.bodyX, 0, D.crownZ); group.add(m); }
    return { group };
  }

  /** The crystal: a flat sapphire whose top edge is eased, seen only by what it reflects. A flat glass mirrors one direction across its whole
   *  face, so at the kit's strength (0.2 and 0.09) a tipped view laid a white veil over the white dial and its print. */
  async function buildCrystal({ M }) {
    const group = new THREE.Group(), x = D.rimX - SEAL - 0.02, ease = 0.18; group.name = 'crystal';
    const g = merge([wall([{ line: open(x), z: D.glassUnder }, { line: open(x), z: D.glassTop - ease }, { line: open(x - ease), z: D.glassTop }]), face(open(x - ease), D.glassTop)]);
    const top = M.crystal.clone(), low = M.crystalInner.clone(); top.specularIntensity = 0.07; low.specularIntensity = 0.025;
    const over = mesh('crystal', g, top, false), under = mesh('crystal underside', face(open(x), D.glassUnder), low, false);
    over.renderOrder = 3; under.renderOrder = 2; group.add(under, over);
    return { group };
  }

  return { buildCase, buildCrown, buildCrystal };
};
