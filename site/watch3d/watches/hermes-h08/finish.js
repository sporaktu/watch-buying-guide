// The H08's own finishes. index.js makes them once and hands them to every part as F, so parts built separately match. A part that needs
// a map of its own clones a material here and adds the map; it does not change the color or the roughness. If one reads wrong, say so.
//   F.metals[shell]  { satin, satinAO, polished, polishedAO, blast }: the case by its shell (models.js); 'titanium' is the bracelet's, too.
//                    The composites (graphene, fiber, slate) have no polish: their polished is a smooth gloss of the same stuff.
//   F.plates[plate], F.buckles[buckle]   the same set: titanium or black (DLC)
//   F.crowns[crown]  { body, face }: the fluted crown and its end
//   F.bezels[bezel]  { top, wall, bevel, ring }: brushed top, polished side, polished slope inside it, the thin ring at the crystal
//   F.lines[line]    the colored ring's enamel
//   F.shadow         for gaps that must read as depth
//   GLOW             the lume at night
// Every satin material and every composite takes uv = mm / BRUSH_TILE (kit/geo.js) with U along the grain. ...AO ones take vertex colors.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';
import { BRUSH_TILE, rng } from '../../kit/geo.js';

export const GLOW = '#24d6e4';   // [R] the lit pixels of the maker's night picture (049427WW00_front_wm_108): median (4, 187, 199), brightest (20, 205, 217)

/** A tileable picture, drawn by paint(g, size), covering `mm` millimetres of a part whose uv are mm / BRUSH_TILE. */
function tile(size, mm, paint, M) {
  const c = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (!c) return null;                                   // node: the checks build without pictures
  c.width = c.height = size;
  paint(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(BRUSH_TILE / mm); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = M.maxAniso || 8;
  return t;
}
/** Draws `draw(x, y)` at a point and at its copies over the tile's edges, so that the picture has no seam. */
const around = (size, reach, x, y, draw) => { for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) if (x + dx > -reach && x + dx < size + reach && y + dy > -reach && y + dy < size + reach) draw(x + dx, y + dy); };

/** Graphene-filled composite: near black, with a fine even mottle. */
function mottle(g, S) {
  const r = rng(5); g.fillStyle = '#8e8e8e'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 9000; k++) { const v = 110 + r() * 90; g.fillStyle = `rgba(${v},${v},${v},0.5)`; const x = r() * S, y = r() * S; g.fillRect(x, y, 1 + 2 * r(), 1 + r()); }
}

/** Bright metal that never goes quite black: where the room gives it nothing, it still sees a dim gray sky, lighter upward. It fades with the room at
 *  night, and on the wrist it is off, since that room is light all round. three's clone() drops it, so it goes on last. */
const LEAST = 0.165;             // [E] by eye: the bracelet's center pieces read 57 of 255 or more in all six views, where they went down to 38
const CASE_DAY = 1 / 8;          // the envMapIntensity the display case gives a dressed material by day (kit/display.js)
function lift(m, level, front = 0) {     // front: how much of it is kept for faces turned to the eye
  const least = { value: 0 }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeRender = (_, scene) => { least.value = scene.children.some((o) => o.name === 'wrist room') ? 0 : level * Math.min(1, m.envMap ? m.envMapIntensity / CASE_DAY : scene.environmentIntensity); };
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r); sh.uniforms.h08Least = least;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float h08Least;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, normal ), viewMatrix ), seen = reflectedLight.indirectSpecular;
        vec3 sky = h08Least * mix( 0.75, 1.5, smoothstep( -0.5, 0.9, ray.y ) ) * diffuseColor.rgb;
        float facing = saturate( dot( normal, geometryViewDir ) ); sky *= mix( 1.0, facing * facing, ${front.toFixed(2)} );
        reflectedLight.indirectSpecular = sqrt( seen * seen + sky * sky ); }`);
  };
  m.customProgramCacheKey = () => `${key}|h08 least ${front}`;
  return m;
}

/** The same for black and dark metal, by how light it is to look rather than by its own color. [R] the maker's black buttons read 73 to 91 of 255 on
 *  their domes and near 5 down their sides, its black crowns 67 to 104 on their faces (060124WW00 and 056950WW00, back and side pictures). */
const DARK = 0.13, dark = (m, light = DARK) => lift(m, light / Math.max(m.color.r, m.color.g, m.color.b), 0.85);

export function makeFinish(M) {
  const F = { dark }, ti = makeTitanium(M);
  // The maker's pictures show this titanium as an even gray, lighter and cooler than the kit's.
  for (const m of [ti.satin, ti.satinAO]) m.color.setHex(0x9b9a99); ti.blasted.color.setHex(0x969594);
  const tint = (m, hex, more = {}) => { const c = m.clone(); c.color.setHex(hex); Object.assign(c, more); return c; };
  const ao = (m) => { const c = m.clone(); c.vertexColors = true; return c; };
  const coated = (satin, bright, black) => {             // a metal or a coating on it, brushed and polished; black: a dark coating, whose polish is softer
    const s = tint(ti.satin, satin), p = tint(M.polished, bright, black ? { roughness: 0.19 } : {}), up = (m) => (black ? dark(m) : lift(m, LEAST));
    return { satin: s, satinAO: ao(s), polished: up(p), polishedAO: up(ao(p)), blast: tint(ti.blasted, satin) };
  };
  const composite = (map, color, roughness) => {
    const s = new THREE.MeshPhysicalMaterial({ color, map, metalness: 0, roughness, specularIntensity: 0.6 }), p = tint(s, color, { roughness: 0.3 });
    return { satin: s, satinAO: ao(s), polished: p, polishedAO: ao(p), blast: s };
  };
  // [R] satin titanium (168, 164, 163) lit, (125, 120, 120) shaded; DLC (69, 65, 62); blue PVD (44, 60, 77); rose gold (240, 193, 153); graphene (55, 55, 55)
  F.metals = {
    titanium: { satin: ti.satin, satinAO: ti.satinAO, polished: lift(tint(M.polished, 0xd3cfcb), LEAST), polishedAO: lift(tint(M.polishedAO, 0xd3cfcb), LEAST), blast: ti.blasted },
    dlc: coated(0x4b4a4a, 0x626161, true),
    blue: coated(0x263f5c, 0x34547a),
    gold: coated(0xd9b28c, 0xe8c09c),
    graphene: composite(tile(512, 6, mottle, M), 0x5c5c5d, 0.55),
    fiber: composite(null, 0xffffff, 0.45),                 // its cloth: case-cloth.js
    slate: composite(null, 0xffffff, 0.45),
  };
  // The display case gives matt parts about half its room, and black sinks into its ground.
  for (const [k, strength] of [['graphene', 1.2], ['dlc', 0.85]]) for (const m of [F.metals[k].satin, F.metals[k].satinAO, F.metals[k].blast]) m.userData.sparkle = { strength };
  F.plates = F.buckles = { titanium: F.metals.titanium, dlc: F.metals.dlc };
  const gloss = (hex) => new THREE.MeshPhysicalMaterial({ color: hex, metalness: 0, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 });
  const crown = (body, face = body) => ({ body, face });
  F.crowns = {
    bright: crown(lift(tint(M.polished, 0xe2dfdc), 0.6 * LEAST)), dark: crown(dark(tint(M.polished, 0x6e6a68))), black: crown(dark(tint(M.polished, 0x3f3f40))),
    satin: crown(dark(tint(ti.satin, 0x4a4a4b), 0.11)), navy: crown(dark(tint(M.polished, 0x2b568f), 0.2)),
  };
  F.crowns.satin.body.userData.sparkle = { strength: 1 };
  // Ceramic: brushed like metal on top, glossy on its sides.
  const ceramic = (top, side, ring) => ({ top: tint(ti.satin, top, { metalness: 0.6, roughness: 0.42 }), wall: gloss(side), bevel: gloss(side), ring });
  const streaky = ti.satin.clone(); streaky.normalScale.set(0.85, 0.85);        // the bezel's grain is coarser than the case's
  const steel = lift(tint(M.polished, 0xd9d7d4), 0.6 * LEAST);
  F.bezels = {
    titanium: { top: streaky, wall: F.metals.titanium.polished, bevel: F.metals.titanium.polished, ring: steel },
    black: ceramic(0x4a4a4b, 0x141415, steel),
    white: ceramic(0xf2f2f2, 0xf0f0f0, steel),
    navy: ceramic(0x1f4a80, 0x163a6b, steel),
  };
  F.lines = Object.fromEntries(Object.entries({ blue: 0x1c80dc, green: 0x0a9450, orange: 0xf47c2c, yellow: 0xf2ba18 })
    .map(([k, hex]) => [k, new THREE.MeshPhysicalMaterial({ color: hex, metalness: 0, roughness: 0.45 })]));
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x08080a, metalness: 0.2, roughness: 0.8 });
  F.tooth = ti.tooth;                                    // a normal map of fine pits, for clones of blast
  F.ti = ti;
  return F;
}

/** Every material and texture in F, for the watch to keep while parts come and go and to free at the end. */
export function* inside(F, seen = new Set()) {
  if (!F || typeof F !== 'object' || seen.has(F)) return;
  seen.add(F);
  if (F.isTexture) { yield F; return; }
  if (F.isMaterial) { yield F; for (const t of Object.values(F)) if (t && t.isTexture && !seen.has(t)) { seen.add(t); yield t; } return; }
  for (const v of Object.values(F)) yield* inside(v, seen);
}
