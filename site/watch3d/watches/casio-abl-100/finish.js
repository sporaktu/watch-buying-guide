// The metals and the display's materials of the ABL-100. Every metal is one set with the same names, so a part asks for S.polished and never for a
// color:
//
//   polished     the plated resin's polish: bezel, slopes, lug strips, guards, buttons, the case's walls
//   hair         the strip beside the bezel, lined level: needs uv in mm / BRUSH_TILE, U along the lines (across the watch)
//   band         brushed steel: links, end pieces, clasp: needs the same uv, U along the bracelet
//   bandAO       the same for a part that carries gray vertex colors (without them it draws black)
//   edge         the links' bright cut edges and sides; edgeAO with vertex colors
//   fold         the rolled ends of the links, dull and fine-grained
//
//   gold, chrome, gunmetal: the resin case's three. gold, steel, black: the bracelet's. The slider of the clasp is steel on the gold watch.
//
// They are the kit's own M.polished and M.satin with settings: a light room (rooms.js), a color, a roughness, a coarser lay of the kit's own scratches. What the kit has no
// setting for comes from the helpers the Datejusts use: calm() for the lamps' glare, golden() for gold, keepLight() for the display case.
// The case is plastic with a metal skin, so its polish is softer than the kit's steel mirror: roughness 0.12 for 0.055.
import * as THREE from '../../vendor/three.module.js';
import { calm, golden, twin } from '../../families/datejust/finish.js';
import { keepLight } from '../../families/datejust/caselight.js';
import { BAND, CASE, HAIR, inCase, lifted, makeRooms } from './rooms.js';

export { twin };

// Gold as a color for every brightness, read off Casio's two matching pictures (measure: gray 94 to 241 against gold 189, 144, 75 to 255, 223, 155) [R].
const GOLD = { dark: [1.83, 0.80, 0.14], low: [1.56, 0.90, 0.31], high: [1.30, 0.97, 0.47], from: [0.2, 0.2, 0.2] };
const COLOR = { gold: 0xc9cbce, chrome: 0xd2d5d8, steel: 0xc6c8ca, gunmetal: 0x909098, black: 0x55565c };   // [R] the last two against Jebsen's picture; gold is steel under its curve
const SOFT = 0.12;                                       // [E] the plated resin's polish
const GLARE = { polished: 0.55, hair: 0.75, band: 0.7 };   // [E] the share of the stage's hard lamps taken off, which lay as a white sheet over flat faces
const KEEP = { polished: [2.9, 0.2], hair: [2.4, 0.3], band: [2.8, 0.4] };   // [E] the rooms' dim copies in the display case: how bright, and never under
const LINES = { hair: [[0.5, 0.42], [0.5, 0.8]], band: [[0.6, 0.5], [0.6, 0.8]] };   // [E] how often the kit's 9 mm tile of scratches repeats, along and across

// Sampled on Casio's pictures unless it says otherwise.
export const COL = {
  light: { ground: 0x8f938a, groundCase: 0xa3a79d, digit: 0x0a0c0f, print: 0x15181b, line: 0x4a4e4a },   // [R] a4a89a on the picture
  dark: { ground: 0x1c1c1d, groundCase: 0x242425, digit: 0x8f8a83, print: 0xd9dcdd, line: 0x5d564f },    // [R] 262626 and the figures 57514b in Casio's dull light, brighter seen square on
  led: '#ffc440', glow: '#ff9416',                      // [M] "LED: Amber". Its yellow heart, and the color it spreads [R]; led() below turns it amber away from the lamp
};

/** The LED sits behind the left edge at half height: how bright its light is over the window [R] (Casio's picture ABL-100WE-1A_LED). For uv in mm from the middle. */
function led() {
  const W = 64, H = 44, px = new Uint8Array(W * H * 4), ss = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + 0.5) / W * 22 - 11, y = (j + 0.5) / H * 15 - 7.5, near = Math.exp(-(((x + 10.3) / 2.1) ** 2 + ((y - 0.2) / 2.6) ** 2));
    const v = 0.62 - 0.2 * ss((x + 8) / 18) - 0.12 * ss((Math.abs(y) - 2) / 5), o = (j * W + i) * 4;
    px[o] = 255 * Math.min(1, v + 0.55 * near); px[o + 1] = 255 * Math.min(1, v * 0.58 + 0.75 * near); px[o + 2] = 255 * Math.min(1, v * 0.3 + 0.1 * near); px[o + 3] = 255;
  }
  const t = new THREE.DataTexture(px, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.repeat.set(1 / 22, 1 / 15); t.offset.set(0.5, 0.5); t.needsUpdate = true;
  return t;
}

export function makeFinish(M, renderer) {
  const rooms = makeRooms(renderer), own = [], sets = {};
  const laid = (map, [along, across]) => { if (!map) return map; const t = map.clone(); t.repeat.set(along, across); t.needsUpdate = true; own.push(t); return t; };
  const maps = {};
  for (const k in LINES) maps[k] = { map: laid(M.satin.map, LINES[k][0]), normalMap: laid(M.satin.normalMap, LINES[k][1]) };

  /** The set of one metal, made when it is first asked for. */
  const metal = (id) => {
    if (sets[id]) return sets[id];
    const isGold = id === 'gold';
    const dress = (from, kind, text, set = {}, dull = 1) => {
      const room = isGold ? lifted(text, kind === 'band' ? 'band' : 'case') : text, m = from.clone();
      const map = rooms.at(`${kind} ${isGold}`, room, kind === 'polished' ? 512 : 256);
      if (map) m.envMap = map;
      m.color.set(COLOR[id]).multiplyScalar(dull);
      Object.assign(m, set);
      keepLight(calm(m, GLARE[kind]), inCase(room, ...KEEP[kind]), `abl-100 ${kind} ${isGold}`);
      return isGold ? golden(m, 'abl-100', null, GOLD) : m;
    };
    const mirror = (vertexColors, roughness = SOFT) => { const m = dress(M.polished, 'polished', CASE, { roughness, vertexColors }); m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: 0.5 } }; return m; };
    const lined = (kind, text, set) => dress(M.satin, kind, text, { ...maps[kind], ...set });
    return sets[id] = {
      // the fine lines between the plated faces: deep gold on the gold case [R], as good as black on the others (F.dark)
      gap: isGold ? new THREE.MeshStandardMaterial({ color: 0x7a5010, metalness: 0.2, roughness: 0.7 }) : null,
      polished: mirror(false), edge: mirror(false, 0.16), edgeAO: mirror(true, 0.16),
      hair: lined('hair', HAIR, { anisotropy: 0.4 }),
      band: lined('band', BAND, { anisotropy: 0.36 }), bandAO: lined('band', BAND, { anisotropy: 0.36, vertexColors: true }),
      fold: dress(M.satin, 'band', BAND, { roughness: 0.42, map: null, normalMap: null, anisotropy: 0 }, 0.62),     // [E] the wrist side lies in the band's own shade
    };
  };

  const F = { metal, sets, rooms };
  // The back is bare steel on every version, brushed level [R].
  F.back = M.satin.clone(); F.backAO = M.satin.clone(); F.backAO.vertexColors = true;
  F.engrave = new THREE.MeshStandardMaterial({ color: 0x4b4d50, metalness: 0.6, roughness: 0.6 });
  F.dark = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, metalness: 0.2, roughness: 0.75 });      // gaps that must read as depth
  F.rim = new THREE.MeshPhysicalMaterial({ color: 0x050608, metalness: 0, roughness: 0.3 });          // the black under the glass's edge on the versions that are not gold

  // The display. The reflector behind the liquid crystal is the only thing that gives light: the amber LED lights it.
  // The kit darkens every painted thing by night but what glows. Without this the reflector keeps its gray of the day under the amber, and on the wrist
  // at dusk, where the room is not black, the display turned cream. The glow's red is full, so the red of its own light says how far the night has come.
  const unlit = (m) => 1 - 0.92 * m.emissive.r;
  const ground = {}, shine = F.shine = led();
  for (const kind of ['light', 'dark']) {
    const c = COL[kind], day = new THREE.Color(c.ground), inside = new THREE.Color(c.groundCase);
    const g = ground[kind] = new THREE.MeshPhysicalMaterial({ color: c.ground, metalness: 0, roughness: 0.6, sheen: 0.15, sheenRoughness: 0.5 });
    g.onBeforeRender = () => { g.color.copy(g.envMap ? inside : day).multiplyScalar(unlit(g)); g.specularIntensity = unlit(g); g.sheen = 0.15 * unlit(g); };   // the display case gives every material a room of its own, and its light is warm and lower
    F[`${kind}Digit`] = new THREE.MeshStandardMaterial({ color: c.digit, metalness: 0, roughness: 0.6, envMapIntensity: 0.12, side: THREE.DoubleSide });
    if (kind === 'dark') { const d = F.darkDigit, own = new THREE.Color(c.digit); d.onBeforeRender = () => { d.color.copy(own).multiplyScalar(unlit(d)); }; }
    F[`${kind}Print`] = new THREE.MeshStandardMaterial({ color: c.print, metalness: 0, roughness: 0.55 });
    F[`${kind}Line`] = new THREE.MeshStandardMaterial({ color: c.line, metalness: 0, roughness: 0.6 });
  }
  // Light figures on dark let the light through; dark figures stop it. So by night the lit thing is the ground on one and the figures on the other.
  ground.light.emissiveMap = F.darkDigit.emissiveMap = shine;       // by day their own light is black, so the map does nothing
  ground.light.userData.lume = { color: COL.glow, strength: 0.3 };     // the kit's halo adds its own light: fitted by eye to Casio's picture of the lit display
  F.darkDigit.userData.lume = { color: COL.glow, strength: 0.42 };
  F.lightGround = ground.light; F.darkGround = ground.dark;
  F.shadow = new THREE.MeshBasicMaterial({ color: 0x23261f, transparent: true, opacity: 0.17, depthWrite: false });
  F.unlit = new THREE.MeshBasicMaterial({ color: 0x1b2028, transparent: true, opacity: 0, depthWrite: false });      // segments that are off: seen only at a slant (display.js)
  F.wash = new THREE.MeshBasicMaterial({ color: COL.led, map: shine, transparent: true, opacity: 0, depthWrite: false });

  F.dispose = () => {
    for (const s of Object.values(sets)) for (const m of Object.values(s)) if (m) m.dispose();
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
    for (const t of [...own, shine]) t.dispose();
    rooms.dispose();
  };
  return F;
}
