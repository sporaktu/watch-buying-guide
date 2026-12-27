// The Royal's own materials. A trim is what the bezel, the crown, the hands, the markers, the two slim bracelet rows and the shield
// on the clasp are made of: yellow gold, steel, or the blue of the pale blue dials' hands and markers. Also the steel of the rest,
// and the cream lume; the dials' colours are in faces.js. The rest of the steel stays the kit's. Colours read off the maker's own
// picture (research file): the gold's lit faces run from (255,240,194) through (220,185,116) to (185,152,85), a light
// yellow whose blue is well under its green: not orange, not brass.
import { golden, twin } from '../datejust/finish.js';

export const GOLD = 0xe2c376;      // [R] yellow gold. Two degrees yellower than the maker's middle tone, because the page's tone curve pulls bright gold towards orange
export const GOLD_PALE = 0xf3dc9c;  // [R] the lit cut faces: hands, sticks and bezel flats stand out paler than the dial
export const GOLD_FLOOR = 0x4a3108; // [R] a little under the maker's darkest gold
export const LUME_NIGHT = '#9dff5a'; // [E] Grade A Swiss Super-LumiNova [M]; no picture of it glowing was found, green assumed
export const LUME_STRENGTH = 0.8;  // [E] as the kit's other Super-LumiNova watches
const GROOVE = 0.42;               // [E] groove: the engraved lines of the shield on the clasp, this much of the metal's own tone

/** Yellow gold. Two things keep it yellow in the kit's mostly dark studio: it
 *  returns more of the light than plain metal would, and it has a faint warm floor, because a facet that mirrors the
 *  black room turned olive where the maker's darkest gold is a deep warm (96,67,7). facet: cut faces with a softer sheen,
 *  for parts so small that a true mirror shows either a lamp or the dark. (The stage puts the floor out at night.)
 *  The gain is on the colour: three.js ignores a material's envMapIntensity while the light comes from the scene. */
function makeGold(M, { gold = GOLD, pale = GOLD_PALE, dark = GOLD_FLOOR } = {}) {
  const tint = (m, k, floor) => {
    const c = m.clone();
    c.color.set(gold).multiplyScalar(k);
    c.emissive.set(dark); c.emissiveIntensity = floor;
    return c;
  };
  const facet = tint(M.polished, 1, 1.7);
  facet.color.set(pale); facet.roughness = 0.36;
  // The bezel's cut faces: a true mirror at 29 degrees sees the studio's dark room in two flats out of three.
  const flat = facet.clone(), rib = facet.clone();
  flat.roughness = 0.40; flat.color.multiplyScalar(1.5); flat.emissiveIntensity = 4.8;   // [E] tuned to the front picture: flats (255,220,149) to (255,240,194) [R]
  rib.roughness = 0.27; rib.color.set(gold).multiplyScalar(1.6); rib.emissiveIntensity = 0.8; rib.vertexColors = true;   // [E] so too: ribs (180,154,98) on average, dark lines (96,67,7) [R]
  const polished = tint(M.polished, 1.2, 1), groove = polished.clone();
  groove.color.multiplyScalar(GROOVE);
  return { polished, groove, satin: tint(M.satin, 1.1, 0.6), polishedAO: tint(M.polishedAO, 1.55, 1.9), facet, flat, rib, numeral: facet };
}

/** The same places in steel: the polish mirrors this watch's own light room, the cut faces keep the kit's lamps and a grey floor.
 *  numeral: the applied numerals' flat faces, greyer than the hands [R]; bright: the same on the ivory dial, where they are nearly white [R]. */
function makeSteel(M, rooms) {
  const cut = (hex, rough, floor) => {
    const c = M.polished.clone();
    c.color.set(hex); c.roughness = rough;
    c.emissive.set(0xffffff); c.emissiveIntensity = floor;
    return c;
  };
  const flat = cut(0xe4e2de, 0.40, 0.36);     // [R] the bezel's flats, neutral grey from 208 to 237 all round, never burnt out
  const rib = cut(0xe4e6e8, 0.27, 0.03);
  rib.vertexColors = true;
  const polished = brightSteel(M.polished, rooms), groove = polished.clone();
  groove.color.multiplyScalar(GROOVE); groove.emissiveIntensity = 0;     // clone() leaves out what holds the floor back by day
  return { polished, groove, satin: litSteel(M.satin, LINK_FLOOR), polishedAO: brightSteel(M.polishedAO, rooms), facet: cut(0xf4f5f6, 0.36, 0.12), flat, rib, numeral: cut(0xc8c8c8, 0.36, 0.08), bright: cut(0xdcdcdc, 0.36, 0.26) };
}

/** The blue of the light blue dials' markers and hands: polished metal under a deep blue coat. Only a face wears it. */
function makeBlue(M) {
  const coat = (hex, rough, floor) => {
    const c = M.polished.clone();
    c.color.set(hex); c.roughness = rough;
    c.emissive.set(0x0b3f70); c.emissiveIntensity = floor;
    return c;
  };
  const facet = coat(0x2a6288, 0.36, 0.16);      // [R] the bars run from (0,52,98) on the dark side to (67,149,204) on the lit one
  return { polished: coat(0x2a6288, 0.2, 0.16), satin: facet, polishedAO: facet, facet, flat: facet, rib: facet, numeral: coat(0x3d6f9c, 0.36, 0.16) };
}

/** One set of each metal, shared by the parts: a part that wants another shade clones first. */
export function makeTrims(M, rooms) {
  const gold = makeGold(M), fine = makeGold(M, FINE), steel = makeSteel(M, rooms);
  const plated = (metal, set) => ({ ...set, tube: coatOf({ metal })(M.polished) });     // tube: the crown's, steel on every watch Tudor sells
  return { gold, steel, blue: makeBlue(M), 'plated-18k': plated('plated-18k', gold), 'plated-24k': plated('plated-24k', fine) };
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
const COAT = {
  'plated-18k': { dark: [1.0, 0.72, 0.34], low: [1.392, 0.82, 0.291], high: [1.257, 1.2, 0.855], from: [0.6, 0.02, 0.319] },
  'plated-24k': { dark: [1.117, 0.7, 0.242], low: [1.555, 0.797, 0.207], high: [1.404, 1.167, 0.608], from: [0.6, 0.02, 0.319] },
};
const FINE = { gold: 0xedc165, pale: 0xffd986, dark: 0x4e3006 };      // the trim's three golds, taken to 24 kt the same way
const SMOOTH = 0.85;             // [E] 20 microns do not fill the brushing, they round it a little: this much of the grain's depth is left

/** What turns a steel material into the plated one, for a version plated all over; null for every other. It makes a copy. */
export function coatOf(model) {
  const curve = model && COAT[model.metal];
  return curve ? (steel) => {
    const m = twin(steel);
    if (m.normalMap) m.normalScale.multiplyScalar(SMOOTH);
    return golden(m, model.metal, null, curve);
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

/**
 * Polished steel in this watch's own light room (rooms.js). A flat mirror magnifies its picture so far that a straight
 * edge shows as a row of steps; a touch more roughness reads a softer copy of it.
 *
 * The display case is dark between its lamps, and a flat mirror that meets no lamp drew black: the case's sides, the clasp's cover,
 * the slim rows. There polished steel keeps a grey floor, CASE_FLOOR. The case turns every reflection down to an eighth (its lamps
 * are drawn eight times brighter), so the shader knows it by that and adds nothing by day. At night the stage puts the floor out.
 */
const CASE_FLOOR = 0.09;         // [E] at 0.05 the sides still read black, at 0.14 no longer polished
const EVEN = 0.45;               // [E] how much of the display case's soft lamps the flat polished sides return: at 1 they look white, at 0.3 dull
export function brightSteel(from, rooms, even = false) {   // M.polished, or M.polishedAO for a part that carries grey vertex colours (without them it draws black)
  const m = from.clone();
  m.roughness = 0.1;
  if (rooms) m.envMap = rooms.steel;
  if (even) { m.userData = { ...m.userData, sparkle: { room: 'soft', strength: EVEN } }; return m; }
  m.emissive.set(0xffffff); m.emissiveIntensity = CASE_FLOOR;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_ENVMAP
  totalEmissiveRadiance *= 1.0 - smoothstep( 0.3, 0.7, envMapIntensity );
#else
  totalEmissiveRadiance *= 0.0;
#endif
#if defined( USE_COLOR )
  totalEmissiveRadiance *= vColor.rgb;     // the painted shade in the joints stays
#endif`);
  };
  return m;
}

export const STEEL_FLOOR = 0.085; // [R] light the satin steel keeps on its unlit side, tuned to the maker's front picture...
export const LINK_FLOOR = 0.14;   // [R] ...and more on the links, clasp and end facets, which slope further from the lamps

/**
 * The kit's satin steel with a floor under its dark side. The studio is dark below, so everything that slopes towards 6
 * came out at half the brightness of the same metal at 12; in the maker's picture both ends are the same light grey. The
 * floor is a faint even light of its own (put out at night by the stage), so the grain and the highlights stay the kit's.
 */
export function litSteel(from, floor = STEEL_FLOOR) {
  if (!from) return from;                // tools/watch3d-loopcheck.mjs builds the bracelet without materials
  const m = from.clone();
  m.emissive.set(0xffffff); m.emissiveIntensity = floor; m.emissiveMap = m.map;   // the floor carries the grain...
  m.onBeforeCompile = (shader) => {      // ...and the painted shade in the joints, or they would fill with grey
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#if defined( USE_COLOR )
  totalEmissiveRadiance *= vColor.rgb;
#endif`);
  };
  return m;
}
