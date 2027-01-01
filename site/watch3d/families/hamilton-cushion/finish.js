// The metals of the Hamilton Cushion: polished steel, and the same steel under a yellow PVD coating. A version wears one of them on case,
// crown, back plate and buckle. Every one is the kit's own polished steel (M.polished) with settings: a room of this watch's (rooms.js) and
// a roughness. What the kit has no setting for comes from helpers other families use too: calm() for the lamps' glare, golden() for the
// coating's color, keepLight() for the display case. Nothing is written into a shader here.
import { calm, golden, twin } from '../datejust/finish.js';
import { keepLight } from '../datejust/caselight.js';
import { makeRooms } from './rooms.js';

// The coating is steel with a color for every brightness. Hamilton's fronts of H36129730 (steel) and H36139520 (PVD) are one picture in two
// metals, so the yellow could be read against the steel pixel by pixel [R]: 114,000 pixels of bezel and case, off by 4 of 255 on average.
const PVD = { dark: [1.0, 0.506, 0.21], low: [1.85, 1.114, 0.42], high: [1.03, 0.836, 0.35], from: [0, 0, 0] };
const GLARE = 0.75;              // the share of the studio's hard lamps taken off: they lay one white sheet over a flat face
const IN_CASE = { slope: 3.5, body: 2.6, round: 2.3, plate: 2.3, end: 7 };      // the display case keeps a dim copy of each room: how much brighter than the Datejust's [E]

/** { steel, pvd }, each { polished, slope, flank, lug, plate, round, end, inner, sunk }, and rooms. end: the crown's outer face; sunk: the bottom of an engraved letter. */
export function makeTrims(M, renderer) {
  const rooms = makeRooms(renderer);
  const like = (room, rough, gold, { sparkle = 0.8 } = {}) => {
    const m = M.polished.clone(), { map, text } = rooms[room];
    m.envMap = map; m.roughness = rough;
    m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: sparkle } };
    keepLight(calm(m, GLARE), `${text.replace('float room(', 'float drawn(')}\nfloat room( vec3 d ) { return ${IN_CASE[room].toFixed(2)} * drawn( d ); }`, `hamilton cushion ${room}`);
    return gold ? golden(m, 'hamilton cushion', null, PVD) : m;
  };
  const set = (gold) => ({
    polished: like('body', 0.055, gold), slope: like('slope', 0.045, gold), flank: like('body', 0.05, gold), lug: like('body', 0.055, gold), plate: like('plate', 0.05, gold), round: like('round', 0.06, gold), end: like('end', 0.13, gold, { sparkle: 0.3 }),
    inner: like('body', 0.3, gold, { sparkle: 0.3 }), sunk: like('plate', 0.5, gold, { sparkle: 0.2 }),
  });
  const trims = { steel: set(false), pvd: set(true), rooms };
  trims.dispose = () => { for (const s of [trims.steel, trims.pvd]) for (const m of Object.values(s)) m.dispose(); rooms.dispose(); };
  return trims;
}

/** The bottom of engraved letters: the metal `from` seen only where `map` is white, rougher, and `tone` times as bright. */
export function engraved(from, map, { rough = 0.55, tone = 1 } = {}) {
  const m = twin(from); m.onBeforeRender = from.onBeforeRender;
  m.alphaMap = map; m.transparent = true; m.depthWrite = false; m.roughness = rough; m.color.multiplyScalar(tone);
  return m;
}
