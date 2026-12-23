// The metals of the GMT-Master II's versions. The golds are the Datejust's (families/datejust/finish.js, golden(): steel turned to
// gold along one curve read off Rolex's pictures), laid over this watch's own steel.
//
//   const metals = makeMetals(M, renderer);
//   metals.of(model) -> { M, G, F }
//     M  the kit's materials with the steel ones in the metal of the case: M itself for steel and two-tone
//     G  the same in the second metal: gold on a two-tone watch, otherwise the very same object as M
//        a gold also has lit and litAO: polished and polishedAO, never dark in the display case
//     F  what the shared Oyster parts ask for by name (oyster.js, oyster-clasp.js): made when a version on that bracelet is first asked for
//   metals.shared  every material made here, which the parts use together: it is not freed with a part
import { calm, golden, twin } from '../../families/datejust/finish.js';
import { makeRooms } from '../../families/datejust/rooms.js';
import { METALS } from './models.js';

// The kit's materials that are metal on this watch.
const STEEL = ['polished', 'polishedAO', 'brushed', 'brushedAO', 'satin', 'rhodium'];

/**
 * Polished links, and a flat gold frame, that the display case does not turn black. The case takes their own room away and
 * brings one that is nearly black between its lamps, where a broad flat link goes dead. There they keep at least this much
 * light, more toward 12 and the front, times the painted shade, so that seams stay dark; the lamps flash far over it. Nothing
 * changes in the classic light, at night or on the wrist. (The method is the Aqua Terra 41's, watches/aqua-terra-41/finish.js,
 * cased.) Call it before golden(), which then colours it.
 */
const LEAST = '0.18 + 0.17 * smoothstep(-0.7, 0.8, 0.8 * to.y + 0.5 * to.z)', LIT = 1.1;   // by eye against Rolex's fronts, where these links are pale
function litInCase(m) {
  const home = m.envMap, shop = { value: 0 }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.userData.sparkle = { room: 'sharp', strength: LIT };
  // Only the case hangs the scene's room on a material and keeps the material's own strength on top (LIT, so over 1). The scene's
  // is an eighth by day in the case, and less as night falls.
  m.onBeforeRender = (_, scene) => {
    const s = scene.environmentIntensity;
    shop.value = m.envMap && m.envMap !== home && m.envMap === scene.environment && m.envMapIntensity > 1.05 * s ? Math.min(1, 8 * s) : 0;
  };
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.uniforms.shop = shop;
    sh.fragmentShader = 'uniform float shop;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `if (shop > 0.0) {
      vec3 to = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
      float least = shop * (${LEAST});
      #ifdef USE_COLOR
        least *= vColor.g;
      #endif
      float lit = max(dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      outgoingLight += pow(pow(lit, 3.0) + pow(least, 3.0), 1.0 / 3.0) - lit;
    }
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${key}|gmt lit in the case`;
  return m;
}

export function makeMetals(M, renderer) {
  const sets = new Map([['steel', M]]), oyster = new Map(), shared = new Set();
  let rooms = null;
  const inMetal = (metal) => {
    if (!sets.has(metal)) {
      const set = Object.create(M);
      for (const key of STEEL) { set[key] = golden(twin(M[key]), metal); shared.add(set[key]); }
      // polished gold that the display case would leave dark: the frame round the date on a stone dial, the Jubilee's rows and
      // its clasp. The steel has none of these, and those parts then take its own polished, as the first version was built.
      set.lit = golden(litInCase(twin(M.polished)), metal); shared.add(set.lit);
      set.litAO = golden(litInCase(twin(M.polishedAO)), metal); shared.add(set.litAO);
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
        const m = Object.assign(twin(base), { envMap: rooms[room], envMapIntensity: 1, roughness });
        m.color.set(color);
        if (cut) calm(m, cut);
        litInCase(m);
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
