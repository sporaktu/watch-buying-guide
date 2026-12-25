// The Heure H's metals: polished steel, and steel plated with yellow gold. A version wears one of them on the case, crown, numerals, hands
// and buckle. Every one is the kit's own polished steel (M.polished) with settings: a room of this watch's (rooms.js), a roughness, a color.
// What the kit has no setting for comes from the helpers the Datejust and the Constellation use as well: calm() for the lamps' glare, golden()
// for gold, keepLight() for the display case. Nothing is written into a shader here.
import { calm, golden } from '../datejust/finish.js';
import { keepLight } from '../datejust/caselight.js';

// Gold is steel with a color for every brightness. W404380WW00 and W403486WW00 are the same picture but for the metal, so the gold could be
// read against the steel pixel by pixel [R]: a deep brown gold in the shade that pales in the light.
const GOLD = { dark: [1.3, 0.8, 0.5], low: [2.24, 1.2, 0.5], high: [1.16, 1.05, 0.8], from: [0.02, 0.67, 0.31] };      // the light end a little redder than the best fit, which leaned to lemon in the studio
const BRASS = 0xcfae6e;             // [R] the pin in the middle of the steel Small's hands
const GLARE = 0.75;                 // the share of the studio's hard lamps taken off: they laid one white sheet over the flat faces
const IN_CASE = 1.9;                // the display case keeps a dim copy of each room: how much brighter than the Datejust's [E]

/** One set for each metal: { polished, front, edge, round, link, under, inner, hand, hub, figure, pin }. */
export function makeTrims(M, rooms, { pin = 'metal' } = {}) {
  const like = (room, rough, gold, { color, sparkle, from = M.polished } = {}) => {
    const m = from.clone(), { map, text } = rooms[room];
    m.envMap = map; m.roughness = rough; if (color) m.color.set(color);
    if (sparkle) m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: sparkle } };
    keepLight(calm(m, GLARE), `${text.replace('float room(', 'float drawn(')}\nfloat room( vec3 d ) { return ${IN_CASE.toFixed(2)} * drawn( d ); }`, `heure h ${room}`);
    return gold ? golden(m, 'heure h', null, GOLD) : m;
  };
  const set = (gold) => ({
    polished: like('flank', 0.05, gold), front: like('plate', 0.035, gold), edge: like('edge', 0.06, gold), round: like('round', 0.06, gold),
    link: like('link', 0.04, gold), under: like('flank', 0.16, gold, { from: M.polishedAO }),      // the plates under the cushions, their outer side in the cushions' shade (bracelet.js)
    inner: like('flank', 0.38, gold), hand: like('hand', 0.08, gold), hub: like('plate', 0.14, gold), figure: like('figure', 0.08, gold),
    pin: like('figure', 0.2, gold, { color: !gold && pin === 'brass' ? BRASS : null }),
  });
  return { steel: set(false), gold: set(true) };
}
