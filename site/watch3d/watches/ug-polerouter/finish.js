// This watch's own finishes, made once by index.js and handed to every part as F. What the polish mirrors: rooms.js.
// Colours are first readings off the maker's front picture; NOTES.md records what the look loop changed.
import * as THREE from '../../vendor/three.module.js';

// The display case (kit/display.js) divides a metal's envMapIntensity by its GAIN of 8, to take back the brightness of its own map.
// Light this watch draws in a shader is scaled by that number too and never sees the map: the steel ring came out at 25 of 255. The
// tag gives it back, `share` being how much of its studio light a part keeps in the case.
export const inCase = (m, share, room) => { m.userData = { ...m.userData, sparkle: { ...(room && { room }), strength: 8 * share } }; return m; };
/** GLSL for a faceted part with drawn light, before that light replaces `radiance`: the case's lamps, so that it still flashes. No
 *  studio room is brighter than 2, so there this is nothing. */
export const lampFlash = (share) => `vec3 flash = max( vec3( 0.0 ), radiance - 2.0 * envMapIntensity ) * ${(0.7 / (8 * share)).toFixed(4)};`;
export const PRINT = '#eef1f4';   // the print on the disc
export const LUME = { color: '#8fd6ff', strength: 0.5 };   // [E] the maker does not say which colour it glows

/** The studio's lamps glint less on this material by day. */
function calm(m, keep) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>',
      `#include <lights_fragment_end>\n  reflectedLight.directSpecular *= ${keep.toFixed(3)};`);
  };
  m.customProgramCacheKey = () => `ug-polerouter calm ${keep}`;
  return m;
}

/** Makes the watch's materials from the kit's. Call once per build. index.js frees F.own. */
export function makeFinish(M, rooms) {
  const F = { own: [] };
  const make = (base, room, color, more = {}, keep = 0.5) => {
    const m = Object.assign(base.clone(), { envMap: room, envMapIntensity: 1, ...more });
    m.color.set(color);
    return calm(m, keep);
  };
  // Brushed steel: the kit's own, with its soft reflection drawn out across the grain (kit/brushed.js), in this watch's room and
  // with finer strokes. Roughness stays the kit's unless a part says otherwise. Textures are cloned, the kit shares them.
  const fine = new Map();
  const brushed = (base, room, color, roughness = base.roughness) => {
    const m = make(base, room, color, { roughness }, 0.2);
    for (const key of ['map', 'normalMap']) {
      const t = m[key];
      if (!t) continue;
      if (!fine.has(t)) { const c = t.clone(); c.repeat.set(1, 2.2); c.needsUpdate = true; fine.set(t, c); F.own.push(c); }
      m[key] = fine.get(t);
    }
    if (m.normalScale) m.normalScale = m.normalScale.clone().multiplyScalar(0.7);
    return m;
  };
  // case.js
  F.case = make(M.polished, rooms.case, 0xeff0f1, { roughness: 0.04 });
  F.caseAO = make(M.polishedAO, rooms.case, 0xeff0f1, { roughness: 0.04 });
  F.flank = brushed(M.brushed, rooms.brush, 0xd4d5d6);
  F.flankAO = brushed(M.brushedAO, rooms.brush, 0xd4d5d6);
  for (const m of [F.flank, F.flankAO]) m.envMapIntensity *= 1.25;      // the brushed face inside a lug reads 215 on the front picture [R]
  F.crown = make(M.polished, rooms.crown, 0xe6e7e8, { roughness: 0.06 });
  F.crownAO = make(M.polishedAO, rooms.crown, 0xe6e7e8, { roughness: 0.06 });
  // bezel.js
  F.bezel = make(M.polished, rooms.bezel, 0xeff0f1, { roughness: 0.035 }, 0.3);
  // back.js
  F.backAO = make(M.polishedAO, rooms.back, 0xeceded, { roughness: 0.06 });
  // bracelet.js: satin brick tops, polished end bevels, brushed side bars
  F.brick = brushed(M.brushedAO, rooms.brush, 0xd8d9da);
  F.bevel = make(M.polishedAO, rooms.bevel, 0xeff0f1, { roughness: 0.07 });
  F.side = brushed(M.brushedAO, rooms.brush, 0xd0d1d2, 0.27);
  // clasp.js
  F.clasp = make(M.polishedAO, rooms.clasp, 0xe9eaeb, { roughness: 0.08 });
  F.claspBrushed = brushed(M.brushedAO, rooms.clasp, 0xd4d5d6);
  // dial.js and hands.js
  F.ring = make(M.polished, rooms.brush, 0xdfe1e3, { roughness: 0.22 });
  F.applied = make(M.rhodium, rooms.case, 0xf0f1f2, { roughness: 0.06 });
  F.hand = make(M.polished, rooms.case, 0xf1f1f2, { roughness: 0.06 });
  F.lume = M.lume.clone();
  F.movementRoom = rooms.movement;     // movement.js puts it on its own materials
  // Sapphire, both faces: the kit's, mirroring a room without edges (rooms.js, glass).
  F.glass = M.crystal.clone(); F.glass.envMap = rooms.glass;
  F.glassInner = M.crystalInner.clone(); F.glassInner.envMap = rooms.glass;
  F.lume.color.set(0xb4b7b5);
  F.lume.userData.lume = { ...LUME };
  return F;
}
