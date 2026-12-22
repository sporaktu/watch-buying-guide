// The metals of the Yacht-Master: which of its parts is of which in each version, and the materials for them. Steel is the kit's
// own (M), untouched, so that the steel watch looks as it always has. Gold is that steel turned to gold in the shader
// (families/datejust/finish.js, golden: measured on Rolex's pictures of one watch in both metals).
import { golden, twin } from '../datejust/finish.js';

// By the version's metal (models.js): what the case (with the crown and the rehaut), the bracelet's centre row and the clasp's, the
// applied markers and hands, and the bezel's grip are of, and which scale the bezel wears (bezel.js). Read off Rolex's fronts of
// 2026: on Everose Rolesor the crown is steel.
export const WORN = {
  rolesium: { case: 'steel', centre: 'steel', applied: 'white', grip: 'steel', bezel: 'platinum' },
  rolesor: { case: 'steel', centre: 'everose', applied: 'everose', grip: 'everose', bezel: 'everose' },
  everose: { case: 'everose', centre: 'everose', applied: 'everose', grip: 'everose', bezel: 'ceramic' },
};
const SET = ['polished', 'polishedAO', 'brushed', 'brushedAO', 'satin'];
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
  const metal = (name) => {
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
