// The metals of the Yacht-Master: which of its parts is of which in each version, and the materials for them. Steel is the kit's
// own (M), untouched, so that the steel watch looks as it always has. Gold is that steel turned to gold in the shader
// (families/datejust/finish.js, golden: measured on Rolex's pictures of one watch in both metals).
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';
import { golden, twin } from '../datejust/finish.js';

// By the version's metal (models.js): what the case (with the crown and the rehaut), the bracelet's centre row and the clasp's, the
// applied markers and hands, and the bezel's grip are of, and which scale the bezel wears (bezel.js). Read off Rolex's fronts of
// 2026: on Everose Rolesor the crown is steel.
export const WORN = {
  rolesium: { case: 'steel', centre: 'steel', applied: 'white', grip: 'steel', bezel: 'platinum' },
  rolesor: { case: 'steel', centre: 'everose', applied: 'everose', grip: 'everose', bezel: 'everose' },
  everose: { case: 'everose', centre: 'everose', applied: 'everose', grip: 'everose', bezel: 'ceramic' },
  titanium: { case: 'titanium', centre: 'titanium, brushed', applied: 'white', grip: 'titanium', bezel: 'ceramic' },
  yellow: { case: 'yellow', centre: 'yellow', applied: 'yellow', grip: 'yellow', bezel: 'ceramic' },
  white: { case: 'white', centre: 'white', applied: 'white', grip: 'white', bezel: 'ceramic' },
};
const SET = ['polished', 'polishedAO', 'brushed', 'brushedAO', 'satin'];
// RLX titanium: brushed almost everywhere, the kit's titanium; polished only on the crown, the bezel's grip and small edges, there the
// kit's polished steel made darker and a little warmer.
const POLISHED_TITANIUM = 0.62, TITANIUM_TINT = 0xfff8f0;
const WHITE_GOLD = 0xe7e5df;   // polished white gold: a slightly warm white metal

/**
 * The finishes of a build, from the kit's materials. of(model) gives F, which every part is handed:
 *   F.case, F.centre, F.bezel   a metal each: { metal, polished, polishedAO, brushed, brushedAO, satin }
 *   F.applied                            the one material of the applied markers, the coronet and the hands
 * shared: every material made here so far, for the build to keep when a part is taken off, and to free at the end.
 */
export function makeFinish(M) {
  const metals = new Map(), applied = new Map(), shared = new Set();
  const own = (m) => { shared.add(m); return m; };
  let ti = null;
  const titanium = (name) => {
    ti ??= (() => {
      const { satin, satinAO, blasted } = makeTitanium(M);
      own(blasted);
      const bright = (m) => { const b = own(twin(m)); b.color.multiplyScalar(POLISHED_TITANIUM).multiply(new THREE.Color(TITANIUM_TINT)); b.name = 'titanium, polished'; return b; };
      const fine = (m) => { const f = own(twin(m)); f.roughness *= 0.6; f.color.multiplyScalar(1.15); f.name = 'titanium, fine satin'; return f; };   // the lugs' chamfer [R, Fratello's close-up]
      const o = { metal: 'titanium', brushedCase: true, chamfer: fine(satin), polished: bright(M.polished), polishedAO: bright(M.polishedAO), brushed: own(satin), brushedAO: own(satinAO), sides: satinAO, satin };   // sides: the bracelet's, brushed too [R, Fratello]
      satin.name = satinAO.name = 'titanium, brushed';
      for (const m of [satin, satinAO, o.chamfer]) m.color.multiply(new THREE.Color().setRGB(1, 1.01, 1.036));   // the kit's is browner than Rolex's picture of the 226627
      return { titanium: o, 'titanium, brushed': { ...o, polished: satin, polishedAO: satinAO } };
    })();
    return ti[name];
  };
  const metal = (name) => {
    if (name.startsWith('titanium')) return titanium(name);
    if (!metals.has(name)) metals.set(name, { metal: name, ...Object.fromEntries(SET.map((k) => [k, name === 'steel' ? M[k] : own(golden(twin(M[k]), name))])) });
    return metals.get(name);
  };
  const plate = (name) => {
    if (!applied.has(name)) {
      const m = own(M.rhodium.clone());
      m.color.set(WHITE_GOLD); m.name = name === 'white' ? 'white gold' : `${name} gold`;
      applied.set(name, name === 'white' ? m : golden(m, name));
    }
    return applied.get(name);
  };
  const of = (model) => {
    const w = WORN[model.metal];
    return { case: metal(w.case), centre: metal(w.centre), bezel: metal(w.grip), applied: plate(w.applied) };
  };
  return { of, shared };
}
