// The metals of the GMT-Master II's versions. The golds are the Datejust's (families/datejust/finish.js, golden(): steel turned to
// gold along one curve read off Rolex's pictures), laid over this watch's own steel.
//
//   const metals = makeMetals(M, renderer);
//   metals.of(model) -> { M, G, F }
//     M  the kit's materials with the steel ones in the metal of the case: M itself for steel and two-tone
//     G  the same in the second metal: gold on a two-tone watch, otherwise the very same object as M
//     F  what the shared Oyster parts ask for by name (oyster.js, oyster-clasp.js): made when a version on that bracelet is first asked for
//   metals.shared  every material made here, which the parts use together: it is not freed with a part
import { calm, golden } from '../../families/datejust/finish.js';
import { makeRooms } from '../../families/datejust/rooms.js';
import { METALS } from './models.js';

// The kit's materials that are metal on this watch.
const STEEL = ['polished', 'polishedAO', 'brushed', 'brushedAO', 'satin', 'rhodium'];

/** A copy of a material with the shader code written into it, which three.js's clone() leaves out. */
export function cloneOf(from) {
  const m = from.clone();
  if (Object.hasOwn(from, 'onBeforeCompile')) m.onBeforeCompile = from.onBeforeCompile;
  if (Object.hasOwn(from, 'customProgramCacheKey')) m.customProgramCacheKey = from.customProgramCacheKey;
  return m;
}

export function makeMetals(M, renderer) {
  const sets = new Map([['steel', M]]), oyster = new Map(), shared = new Set();
  let rooms = null;
  const inMetal = (metal) => {
    if (!sets.has(metal)) {
      const set = Object.create(M);
      for (const key of STEEL) { set[key] = golden(cloneOf(M[key]), metal); shared.add(set[key]); }
      sets.set(metal, set);
    }
    return sets.get(metal);
  };
  // The broad polished faces of the Oyster, in the Datejust's rooms: in the kit's dim studio a flat centre link reads dark grey,
  // where Rolex's pictures show it white.
  const polish = (metal) => {
    if (!oyster.has(metal)) {
      rooms = rooms || makeRooms(renderer);
      const make = (base, room, roughness, color, cut) => {
        const m = Object.assign(cloneOf(base), { envMap: rooms[room], envMapIntensity: 1, roughness });
        m.color.set(color);
        if (cut) calm(m, cut);
        shared.add(m);
        return metal === 'steel' ? m : golden(m, metal);
      };
      oyster.set(metal, {
        linkTop: make(M.polishedAO, 'band', 0.05, 0xeff0f1, 0.7), linkSide: make(M.polishedAO, 'side', 0.035, 0xf0f1f2),
        claspTop: make(M.polishedAO, 'clasp', 0.05, 0xeff0f1, 0.7), claspEdge: make(M.polishedAO, 'clasp', 0.06, 0xeff0f1, 0.6),
      });
    }
    return oyster.get(metal);
  };
  return {
    shared,
    of(model) {
      const { body, gold } = METALS[model.material], base = inMetal(body), second = inMetal(gold);
      const F = model.bracelet !== 'oyster' ? null
        : { linkTop: polish(gold).linkTop, linkSide: polish(body).linkSide, claspTop: polish(gold).claspTop, claspEdge: polish(gold).claspEdge, bodyEdge: polish(body).claspEdge };
      return { M: base, G: second, F };
    },
    dispose() {
      for (const m of shared) m.dispose();
      if (rooms) rooms.dispose();
    },
  };
}
