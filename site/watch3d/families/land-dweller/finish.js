// The Land-Dweller's metals, handed to every part as F, already in the version's metal. The names say what a face is, never its colour:
//
//   satin, satinAO    brushed metal: the top of the case, the outer links, the back. uv in mm / BRUSH_TILE with U along the grain, which runs from 12 to 6
//   polish, polishAO  mirror metal: flanks, chamfers, the bezel's rim and inner cone, the crown
//   rowsAO            the three polished rows of the band
//   under, underAO    the brushed wrist side of links and blades
//   facet             cut faces too small for a true mirror: marker frames, the coronet, the 6 and the 9, hands' flat tops
//   flutes            the fluted ring; needs the attribute `flute`, 1 on a face clockwise of its ridge and -1 on the other
//   hand              hands cut as a roof, ridge along their own Y; it mirrors a room of its own (kit/facet.js)
//   lacquer, lume     the dial's gloss body (give it the painted canvas as map) and Chromalight, lit as the dial is (dial-light.js, which `lamp` belongs to)
//   tint              the metal's own colour, for what is seen beside it
// The AO ones carry grey vertex colours (attribute color); without them they draw black.
//
// All of it is the kit's metal with other settings: a room (rooms.js), a lay of the kit's scratches of its own, a shorter streak. The flute
// stripes, the hands' metal and the lume's frost are the Datejust's (families/datejust/finish.js), which this watch shares with every fluted Rolex
// here; so are calm(), golden() and keepLight().
import { dialLit } from './dial-light.js';
import { landDwellerFlutes } from './flutes.js';
import * as THREE from '../../vendor/three.module.js';
import { calm, golden, makeFinish as datejustFinish, twin } from '../datejust/finish.js';
import { keepLight } from '../datejust/caselight.js';
import { ROOMS, TWELVE, facetMetal } from '../../kit/facet.js';
import { makeRooms as datejustRooms } from '../datejust/rooms.js';
import { POLISH_IN_CASE, ROWS_IN_CASE, SATIN_IN_CASE, makeRooms } from './rooms.js';

export { calm, golden, keepLight, twin };

// The metal's colour for every brightness, as golden() takes it. white: the Datejust's white gold, read off Rolex's 126334. everose and platinum
// are read off the fronts of 127335-0001 and 127336-0001 against 127334-0001, which are one render in three metals.
const GOLD = {
  // [R] Rolex shows the same picture in all three metals, so the colour can be read off pixel by pixel for every brightness of the steel one: in linear light
  // Everose is 2.5, 1.0 and 0.6 times steel where steel is dark, 1.64, 0.84 and 0.56 at a middle grey, 1.34, 0.93 and 0.73 in the light and nearly white at the top.
  everose: { dark: [2.6, 1.0, 0.58], low: [1.65, 0.85, 0.57], high: [1.03, 0.97, 0.9], from: [0.1, 0.0, 0.1] },
  // Platinum is steel within two levels of 255, a breath cooler.
  platinum: { dark: [0.99, 1.01, 1.03], low: [0.985, 1.0, 1.015], high: [0.995, 1.0, 1.01], from: [0.2, 0.2, 0.2] },
};
const TINT = { steel: 0xdfe0e1, everose: 0xe8c4b2, platinum: 0xe2e2e1 };
const GLARE = 0.7;                       // [R] the share of the stage's hard lamps taken off the wide flat faces
// How often the kit's 9 mm tile of scratches repeats, along the grain and across it. [R] On F a line of the satin is one dot of the picture wide, 0.022 mm, and
// its neighbour is another line: a row of scratches here is 0.011 mm. It had been 0.028, in lines that ran together to a tenth of a millimetre and read as streaks.
const LINES = [1.5, 1.6], SCRATCHES = [1.5, 1.8];
const GRAIN = 2.3, DEEPEST = 32;          // the scratches' contrast against the kit's, and how far below or above the middle grey (222 of 255) the strongest goes, not past 255: real brushing has no dark lines
const STREAK = 0.34;                     // [E] how far the brushing draws a reflection out

/** { F: the steel set, dress(material) -> the set for a version's metal, dispose() }: what assemble() asks for as `finish`. */
export function makeFinish(M, renderer, size) {
  const rooms = makeRooms(renderer), djRooms = datejustRooms(renderer), DJ = datejustFinish(M, djRooms), own = [], sets = [];
  const laid = (map, [along, across]) => { if (!map) return map; const t = map.clone(); t.repeat.set(along, across); t.needsUpdate = true; own.push(t); return t; };
  /** The kit's scratches in a copy with more contrast, dark and pale alike held back at DEEPEST. */
  const deeper = (map, by) => {
    const { data, width, height } = map.image; let sum = 0; for (let i = 0; i < data.length; i += 4) sum += data[i];
    const mean = sum / (data.length / 4), out = new Uint8Array(data.length); for (let i = 0; i < data.length; i++) out[i] = i % 4 === 3 ? data[i] : Math.min(255, Math.round(mean + DEEPEST * Math.tanh((data[i] - mean) * by / DEEPEST)));
    const t = new THREE.DataTexture(out, width, height, THREE.RGBAFormat); for (const k of ['wrapS', 'wrapT', 'minFilter', 'magFilter', 'generateMipmaps', 'colorSpace', 'anisotropy']) t[k] = map[k];
    t.repeat.set(...LINES); t.needsUpdate = true; own.push(t); return t;
  };
  const lines = deeper(M.satin.map, GRAIN), scratches = laid(M.satin.normalMap, SCRATCHES);
  // The lume as it is seen by day, 246 beside cells of 248 [R]; its frosted grain takes a twentieth. lamp: see dial-light.js, dial.js keeps it.
  const lamp = { value: new THREE.Color(1, 1, 1) }, lume = dialLit(twin(DJ.lume), lamp);
  lume.color.set(0xfbfbfb); own.push(lume);

  const set = (id) => {
    const curve = GOLD[id], gold = (m, tone = curve, name = id) => (tone || name === 'white' ? golden(m, name, null, tone) : m);
    const metal = (from, room, text, shaded, cut = GLARE) => { const m = from.clone(); m.envMap = rooms[room]; m.vertexColors = shaded; return keepLight(calm(m, cut), text, `land-dweller ${room}`); };
    const polish = (shaded) => { const m = metal(M.polished, 'polish', POLISH_IN_CASE, shaded, 0.45); m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: 0.6 } }; return gold(m); };
    const rows = () => { const m = metal(M.polished, 'rows', ROWS_IN_CASE, true, 0.6); m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: 0.6 } }; return gold(m); };
    const satin = (shaded, dim = 1) => { const m = metal(M.satin, 'satin', SATIN_IN_CASE, shaded); m.map = lines; m.normalMap = scratches; m.anisotropy = STREAK; m.color.multiplyScalar(dim); return gold(m); };
    const facet = M.polished.clone(); facet.color.set(0xf2f2f2); facet.roughness = 0.3; facet.emissive.set(0xffffff); facet.emissiveIntensity = 0.08;
    const hand = () => facetMetal(DJ.hand, { light: ROOMS.hand(TWELVE, 20) });        // its facets lean 20 degrees, hands.js
    // White Rolesor: the bezel is white gold, and so is everything raised on the dial, on steel and platinum alike.
    const ring = id === 'steel' ? 'white' : id, F = {
      id, satin: satin(false), satinAO: satin(true), polish: polish(false), polishAO: polish(true), rowsAO: rows(), under: satin(false, 0.9), underAO: satin(true, 0.9),
      facet: id === 'everose' ? gold(facet) : facet,
      flutes: landDwellerFlutes(gold(twin(DJ.flutes), GOLD[ring], ring), size), hand: id === 'everose' ? gold(hand()) : hand(),
      lacquer: DJ.lacquer, lume, lamp, lensRoom: DJ.lensRoom, bezelRoom: DJ.bezelRoom,
    };
    F.made = Object.values(F).filter((m) => m && m.isMaterial && m !== DJ.lacquer && m !== lume);
    F.tint = new THREE.Color(TINT[id]);
    sets.push(F);
    return F;
  };
  const steel = set('steel'), idOf = (material) => (material === 'rolesor' ? 'steel' : material);
  steel.made = steel.made.slice();
  const made = steel.made; steel.made = [];          // assemble() frees dressed sets' `made`; the steel set is also the plain F, and is freed here
  return {
    F: steel, dress: (material) => (idOf(material) === 'steel' ? steel : set(idOf(material))),
    dispose() { for (const m of made) m.dispose(); for (const t of own) t.dispose(); rooms.dispose(); djRooms.dispose(); },
  };
}

/** The side of a canvas on this device: n, or what the kit allows a phone (docs/watch3d-phones.md). */
export const fit = (renderer, n) => (renderer ? Math.min(n, renderer.capabilities.maxTextureSize) : n);
