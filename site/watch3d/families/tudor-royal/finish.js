// The Royal's own metals, one set for every size and version of it. Two kinds, that must never read alike:
//
//   polish(room)   a true mirror in the Royal's own rooms (rooms.js), through kit/facet.js: the same in the studio and in the display case, where the case's
//                  sharp lamps pass over it; on the wrist mixed with the wrist's room; it goes dark with the night. No light of its own is added to it: a grey
//                  floor under a mirror fills its blacks, and without them polished steel looks painted
//   brushed(room)  the kit's satin under lamps that stand close (satin()): a soft bright band lies across the grain of every face, dark on both sides of it,
//                  and travels as the watch turns. With one even light a flat face is one even grey, and brushed steel looks matt
//
// Gold is that same steel with a gold for each brightness laid over it (golden(), GOLDS), so its polish is as deep: where steel mirrors black, gold is a dark
// amber. A trim is what the bezel, the crown, the hands, the markers, the two slim bracelet rows and the shield on the clasp are made of: yellow gold,
// steel, or the blue of the pale blue dials' hands and markers. Also the lume; the dials' colours are in faces.js.
import * as THREE from '../../vendor/three.module.js';
import { ROOMS, TWELVE, facetMetal } from '../../kit/facet.js';
import { calm, golden, twin } from '../datejust/finish.js';
import { BAND, FACE, FLANK, LANDS, LINKS, RIBS, SATIN, SIDES, lessCase, worn } from './rooms.js';

export const LUME_NIGHT = '#9dff5a'; // [E] Grade A Swiss Super-LumiNova [M]; no picture of it glowing was found, green assumed
export const LUME_STRENGTH = 0.8;  // [E] as the kit's other Super-LumiNova watches
const STEEL = 0xd3d4d5;            // [E] a shade whiter than the kit's: a mirror is judged by its brightest places too
const GROOVE = 0.42;               // [E] the engraved lines of the shield on the clasp, this much of the metal's own tone
const GLARE = 0.6;                 // [E] the share of the lamps' glare taken off the brushing, or they lay one white sheet over a link
const LINES = [1.1, 1.5], SCRATCHES = [1.1, 1.6];       // [R] how often the kit's 9 mm tile of brushing repeats, along the grain and across it: the lines of a real one are finer than the tile's
const GRAIN = 0.55;                // [R] and shallower: this much of their depth
const STREAK = 0.4;                // [E] how far a reflection runs across the grain
const PLACE = 0.5;                 // [E] how much of the display case itself the brushing mirrors
const AMBER = [0.024, 0.011, 0.002];  // [R] what gold keeps in its blacks: the darkest twentieth of it is (50,31,15) on photographs of the steel and gold watch
const LAMPS = 0.35;                // [E] the share of the display case's lamps on a broad or upright face, where each would stand as a disc
const HAND = worn(ROOMS.hand(TWELVE, 10)), STICK = worn(ROOMS.hand(TWELVE, 26.5));     // how far the facets lean: hands.js (drop over half the width), dial.js (stick())
const SOFT = { band: BAND, satin: SATIN };

// How much of its own room a brushed face shows, and how much of the place's: in the plain studio light, in the display case and on the wrist.
const SHOWN = { studio: [0.5, 0], case: [0.32, 1], wrist: [0.1, 1] };
const NEAR = 30;                   // [E] mm from the watch to its lamps: so close that the light changes from one end of a flat face to the other
const CASE_DAY = 1 / 8;            // the strength the display case gives a metal's room by day (kit/display.js, GAIN)
const mine = { value: 0 }, theirs = { value: 0 };      // set by each material just before it is drawn

/** Brushed steel under near lamps, in place. light: the room as GLSL (rooms.js). A clone() loses this; ask for another one instead. */
function satin(m, light, name) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeRender = (_, scene) => {
    const at = scene.children.some((o) => o.name === 'wrist room') ? 'wrist' : m.envMap && m.envMap === scene.environment ? 'case' : 'studio';
    const strength = m.envMap ? m.envMapIntensity : scene.environmentIntensity;
    mine.value = SHOWN[at][0] * (at === 'case' ? strength / CASE_DAY : strength); theirs.value = SHOWN[at][1];
  };
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, { satinOwn: mine, satinPlace: theirs });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float satinOwn, satinPlace;${light}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        // each scratch is a small groove: along the grain the room is seen almost sharp, across it drawn out
        vec3 way = normalize( material.anisotropyT - geometryNormal * dot( material.anisotropyT, geometryNormal ) ), here = ( cameraPosition + geometryPosition * mat3( viewMatrix ) ) / ${NEAR.toFixed(1)};
        float sum = 0.0, all = 0.0;
        for ( int i = - 3; i <= 3; i ++ ) {
          float k = float( i ) / 3.0, w = exp( - 1.6 * k * k );
          vec3 n = normalize( geometryNormal + way * ( k * 1.5 * material.alphaT ) );
          sum += w * room( normalize( transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, n ), viewMatrix ) + here ) ); all += w;
        }
        sum /= all;
        vec3 there = reflectedLight.indirectSpecular * satinPlace * clamp( 0.12 + 0.55 * sum, 0.0, 1.5 ), own = satinOwn * sum * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( there * there + own * own );
      }`);
  };
  m.customProgramCacheKey = () => `${key}|royal satin ${name}`;
  return m;
}

const recipe = new WeakMap();      // how each of these steels was made: a copy alone would lose what keepLight() hangs on it

/** The steel of one watch. Every part takes it from here; a part that wants another shade asks for one, it never changes these. */
export function makeSteel(M) {
  const made = [];
  const laid = (map, [along, across]) => { const t = map.clone(); t.repeat.set(along, across); t.needsUpdate = true; made.push(t); return t; };
  // copies that no part wears: one taken from a steel on the watch would bring the display case's room and strength along
  const mirror = M.polished.clone(), plain = M.satin.clone();
  const lines = laid(M.satin.map, LINES), scratches = laid(M.satin.normalMap, SCRATCHES);
  const note = (make) => { const m = make(); recipe.set(m, make); return m; }, own = (m) => { made.push(m); return m; };
  const polish = (light, { shaded = false, tone = 1, lamps = 1 } = {}) => note(() => {
    const m = facetMetal(mirror, { light: lamps < 1 ? lessCase(light, lamps) : light });
    m.color.set(STEEL).multiplyScalar(tone); m.vertexColors = shaded; m.roughness = 0.04;
    m.userData.sparkle = { room: 'sharp', strength: lamps };
    return m;
  });
  const brushed = (room, { shaded = false } = {}) => note(() => {
    const m = plain.clone();
    m.color.set(STEEL); m.vertexColors = shaded; m.envMap = null;
    m.map = lines; m.normalMap = scratches; m.normalScale.multiplyScalar(GRAIN); m.anisotropy = STREAK;
    m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: PLACE } };
    return satin(calm(m, GLARE), SOFT[room], room);
  });
  return {
    polish, brushed,
    links: own(polish(LINKS, { shaded: true })), round: own(polish(LINKS)), flank: own(polish(FLANK, { lamps: LAMPS })), sides: own(polish(SIDES, { shaded: true, lamps: LAMPS })), cover: own(polish(LINKS, { shaded: true, lamps: LAMPS })), ring: own(polish(LANDS, { shaded: true })),
    band: own(brushed('band', { shaded: true })), top: own(brushed('satin')),
    lines, scratches,
    dispose() { for (const m of made) m.dispose(); },
  };
}

/** One set of each trim, shared by the parts: a part that wants another shade clones first. gild: what turns a steel into the trim's metal. */
function trimOf(S, M, gild) {
  const p = (light, more) => gild(S.polish(light, more));
  const set = M.polished.clone(); set.color.set(STEEL); set.roughness = 0.1;       // the claws of set stones have a light of their own (kit/gems.js), over a plain polish
  return {
    polished: p(LINKS), polishedAO: p(LINKS, { shaded: true }), groove: p(LINKS, { tone: GROOVE }), satin: gild(S.brushed('band')),
    body: p(LANDS), flat: p(LANDS, { lamps: LAMPS }), rib: p(RIBS, { shaded: true, lamps: LAMPS }),
    facet: p(HAND, { tone: 1.35 }), stick: p(STICK, { tone: 1.35 }), hub: p(FACE), numeral: p(FACE), bright: p(FACE, { tone: 1.15 }), set: gild(set),
  };
}

/** The blue of the light blue dials' markers and hands: polished metal under a deep blue coat. Only a face wears it. */
function blued(m) {
  m.color.set(0x2f6f9b);            // [R] the bars run from (0,52,98) on the dark side to (67,149,204) on the lit one
  m.emissive.set(0x0b3f70); m.emissiveIntensity = 0.12;
  return m;
}

export function makeTrims(M, S) {
  const plated = (metal) => ({ ...trimOf(S, M, (m) => gilt(m, metal)), tube: gilt(S.polish(LINKS), metal) });     // tube: the crown's, steel on every watch Tudor sells
  return { gold: trimOf(S, M, (m) => gilt(m, 'plated-18k')), steel: trimOf(S, M, (m) => m), blue: trimOf(S, M, blued), 'plated-18k': plated('plated-18k'), 'plated-24k': plated('plated-24k') };
}

// A steel watch plated all over (watches/tudor-royal-gold/models.js, reimagined). Its bezel, crown, slim rows and shield wear a gold trim like the
// one on Tudor's steel and gold watch; everything else that is steel wears a coat: the same steel, room and grain, with a gold for each brightness
// (golden(), as the Constellation and the Heure H have it). So brushed stays brushed and polished stays polished.
//   18 kt  [R] Tudor's own: M2840D1A0-0001 (steel) and M2840D1A3-0002 (steel and gold) are one picture but for the metal, so the bezel's gold was
//          read against its steel pixel by pixel (correlation 0.995) and the curve fitted through the page's tone curve, within 5 of 255.
//          dark: lifted from the fit, which is all but black there. The green of dark and low is 8% over the fit: in the display case
//          the brushed coat came out 2 to 3 degrees redder than the bezel beside it, which has Tudor's hue (41 to 42 degrees).
//   24 kt  [R] the 18 kt with each light multiplied by (1.117, 0.972, 0.711): the difference between fine gold and 18 kt 3N measured on one
//          instrument (du Toit 1997, fig. 2: a* 6.3 b* 38.1 against a* 3.1 b* 24.9), at one lightness [E]. Photographs of plated watches and
//          bars could not settle it: photographers differ among themselves by more than the two golds do.
const GOLDS = {
  'plated-18k': { dark: [1.0, 0.72, 0.34], low: [1.392, 0.82, 0.291], high: [1.257, 1.2, 0.855], from: [0.6, 0.02, 0.319] },
  'plated-24k': { dark: [1.117, 0.7, 0.242], low: [1.555, 0.797, 0.207], high: [1.404, 1.167, 0.608], from: [0.6, 0.02, 0.319] },
};
const SMOOTH = 0.85;             // [E] 20 microns do not fill the brushing, they round it a little: this much of the grain's depth is left

/** Lays a gold over a steel, in place. */
function gilt(m, metal) {
  if (!m.anisotropy) { m.emissive.setRGB(...AMBER); m.emissiveIntensity = 1; }
  return golden(m, metal, null, GOLDS[metal]);
}

/** What turns a steel material into the plated one, for a version plated all over; null for every other. It makes a new one. */
export function coatOf(model) {
  return model && GOLDS[model.metal] ? (steel) => {
    const m = recipe.has(steel) ? recipe.get(steel)() : Object.assign(twin(steel), { envMap: null, envMapIntensity: 1 });     // the back's: they have no room of their own, only the place's
    m.envMapRotation.set(0, 0, 0);
    if (m.normalMap) m.normalScale.multiplyScalar(SMOOTH);
    return gilt(m, model.metal);
  } : null;
}

/** wear() and dispose() for a part that is built once: its meshes' own steel, or that steel's coat when the version is plated. */
export function wearer(meshes, coat) {
  const own = meshes.map((o) => o.material), coats = new Map();
  return {
    wear(model) {
      const plate = coat(model);
      if (plate && !coats.has(model.metal)) coats.set(model.metal, new Map([...new Set(own)].map((m) => [m, plate(m)])));
      meshes.forEach((o, i) => { o.material = plate ? coats.get(model.metal).get(own[i]) : own[i]; });
    },
    dispose() {
      for (const c of coats.values()) for (const m of c.values()) m.dispose();
      meshes.forEach((o, i) => { if (o.material !== own[i]) own[i].dispose(); });
    },
  };
}

/** Lume, by day in the face's own white or cream, tagged for the night view (kit/stage.js). */
export function makeLume(M, day) {
  const m = M.lume.clone();
  m.color.set(day);
  m.userData.lume = { color: LUME_NIGHT, strength: LUME_STRENGTH };
  return m;
}
