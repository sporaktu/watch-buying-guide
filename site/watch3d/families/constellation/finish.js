// The metals of the Constellation. Each is one set with the same names, so a part asks for `satin` or `polished` and never for a colour:
//
//   polished    a mirror in this watch's own light room (rooms.js, POLISH)
//   polishedAO  the same for a part that carries grey vertex colours (kit/link.js's pieces): without them it draws black
//   satin       brushed metal of the case and the bezel (SATIN), with its grain: needs uv in mm / BRUSH_TILE, U along the grain
//   satinAO     the same with grey vertex colours
//   band        brushed metal of the links and the clasp (BAND); bandAO with grey vertex colours
//   facet       cut faces too small for a true mirror: markers, hands, star, omega, date ring, gem holders
//   tint        the metal's own colour, for what is seen through it or beside it
//
//   steel       the kit's own; white: white gold, a hair warmer; sedna: Omega's 18K rose alloy; yellow: 18K yellow gold
//
// They are the kit's polished and satin steel with other settings: a room, a coarser lay of the kit's own scratches, a shorter streak. What the
// kit has no setting for comes from the helpers the GMT-Master II and the Datejust use as well (families/datejust): calm() for the lamps' glare,
// golden() for gold, keepLight() for the display case. Nothing is written into a shader here, so what the kit learns reaches this watch too.
import * as THREE from '../../vendor/three.module.js';
import { calm, golden, twin } from '../datejust/finish.js';
import { keepLight } from '../datejust/caselight.js';
import { BAND, POLISH_IN_CASE, SATIN, makeRooms } from './rooms.js';

export { twin };

// Gold is steel with a colour for every brightness: Omega's pictures of 131.10.28.60.05.001 (steel), 131.20.28.60.05.001 (Sedna) and
// 131.20.28.60.05.002 (yellow) are the same picture but for the metal, so each colour could be read against the steel's grey and golden()'s
// curve fitted to it, on average within 2.5 of 255 [R]. It runs from a deep brown in the dark reflections to a pale gold in the light.
const GOLD = {
  sedna: { dark: [1.44, 0.82, 0.76], low: [1.97, 0.915, 0.63], high: [1.615, 1.395, 1.195], from: [0.02, 0.39, 0.41] },
  yellow: { dark: [1.04, 0.68, 0.56], low: [1.87, 0.985, 0.48], high: [1.375, 1.23, 0.895], from: [0.02, 0.44, 0.49] },
};
const TINT = { sedna: 0xeabca4, yellow: 0xecc389 };
const WHITE = [0xeeece8, 0xf4f3f1];      // [E] white gold: its polish, its cut faces
const GLARE = 0.7;                       // [R] the share of the stage's hard lamps taken off: they laid one white sheet over the brushed faces and burnt a claw blue
const LINES = [0.7, 0.38], SCRATCHES = [0.7, 0.75];     // [R] how often the kit's 9 mm tile of scratches repeats: rows 0.045 and 0.025 mm apart. Its own are half that and melt into one tone with the whole watch in view; at 0.09 it looked like wood
const STREAK = 0.34;                     // [E] how far the brushing draws a reflection out. The kit's 0.48 blurs a link's light and dark into one tone

/** The sets { steel, white, sedna, yellow }, the rooms, and what frees them. */
export function makeFinish(M, renderer) {
  const rooms = renderer ? makeRooms(renderer) : null, own = [];
  const laid = (map, [along, across]) => { if (!map) return map; const t = map.clone(); t.repeat.set(along, across); t.needsUpdate = true; own.push(t); return t; };
  const lines = laid(M.satin.map, LINES), scratches = laid(M.satin.normalMap, SCRATCHES);

  const metal = (from, room, text, id, gold, shaded) => {
    const m = from.clone();
    if (rooms) m.envMap = rooms[room];
    m.vertexColors = shaded;
    keepLight(calm(m, GLARE), text, `constellation ${room}`);
    if (id === 'white') { m.color.set(WHITE[0]); m.userData.alloy = 'white gold'; }
    return gold ? golden(m, id, null, gold) : m;
  };
  const set = (id) => {
    const gold = GOLD[id];
    const polished = (shaded) => { const m = metal(M.polished, 'polish', POLISH_IN_CASE, id, gold, shaded); m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: 0.6 } }; return m; };
    const brushed = (room, text, shaded) => { const m = metal(M.satin, room, text, id, gold, shaded); m.map = lines; m.normalMap = scratches; m.anisotropy = STREAK; return m; };
    const facet = M.polished.clone();
    facet.color.set(id === 'white' ? WHITE[1] : 0xf2f2f2); facet.roughness = 0.3; facet.emissive.set(0xffffff); facet.emissiveIntensity = 0.08;
    return {
      polished: polished(false), polishedAO: polished(true),
      satin: brushed('satin', SATIN, false), satinAO: brushed('satin', SATIN, true),
      band: brushed('band', BAND, false), bandAO: brushed('band', BAND, true),
      facet: gold ? golden(facet, id, null, gold) : facet,
      tint: gold ? new THREE.Color(TINT[id]) : M.polished.color,
    };
  };
  const metals = { steel: set('steel'), white: set('white'), sedna: set('sedna'), yellow: set('yellow') };
  return {
    rooms, metals,
    dispose() { for (const s of Object.values(metals)) for (const m of Object.values(s)) if (m.isMaterial) m.dispose(); for (const t of own) t.dispose(); if (rooms) rooms.dispose(); },
  };
}

/** The side of a canvas on this device: n, or what the kit allows a phone (docs/watch3d-phones.md). */
export const fit = (renderer, n) => (renderer ? Math.min(n, renderer.capabilities.maxTextureSize) : n);
