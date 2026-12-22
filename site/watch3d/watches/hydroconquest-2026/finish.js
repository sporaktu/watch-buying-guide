// The HydroConquest's own colours and materials, beside the kit's steels (M): one place, so parts built separately match.
// Sources in research/watch3d/hydroconquest-2026.md: [M] Longines's words, [R] sampled from pictures, [E] set by eye.
// makeFinish(M, renderer) retunes this build's own copies of the kit's steel and returns F, which every part is handed.
import * as THREE from '../../vendor/three.module.js';
import { buildStudio } from '../../kit/env.js';

export const COL = {
  blue: '#0e1d31',      // [R] lacquer of the dial and ceramic of the insert, the same blue: 0-10, 24-33, 37-55 in shade.
                        // Darker than it should read, because the room's light lifts it (0b2742 came out as 4 46 80)
  blueShown: [10, 32, 54],  // [R] what the screen should read straight on, within 10 a channel, dial and insert alike
  print: '#e9ebea',     // [R] dial print, minute track, bezel print: neutral white, 220 221 220 on the insert
  lume: '#eceee9',      // [R] neutral off-white by day, 192 194 189 in soft light
  dateDisc: '#f1f2f0',
  dateInk: '#0b0c0e',
  steel: 0xcbccce,      // [R] neutral steel, 163 163 163 in soft light
  glowGreen: '#78fbc9', // [R] markers, hour hand, seconds dot in the dark: 120 251 201
  glowBlue: '#16e4f4',  // [R] minute hand and bezel capsule in the dark: 8 to 36, 200 to 248, 201 to 250
};

// How strongely the crystal's two shells reflect, and the most either may add on screen (share of full white): the real
// one is coated on both sides [M], and the blue must stay blue as the watch turns. `wall` is the same for its side.
export const CRYSTAL = { outer: 0.12, inner: 0.05, glare: 0.05, wall: 0.32 };
// Most the lacquer's clear coat may add, in linear light (soft limit): it glints but never turns the dial grey.
export const SHEEN = 0.06;

/** Marks a material as lume that glows green or blue at night (kit/night.js reads the tag; clones keep it). */
export function lumeTag(material, color = COL.glowGreen, strength = 1) {
  material.userData.lume = { color, strength };
  return material;
}

/** Crystal shells: limits what the reflection adds to the picture, softly. Use on clones of M.crystal and M.crystalInner. */
export function capGlare(material, top, wall = CRYSTAL.wall) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGlassUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlassUp = abs( normal.z );');
    // after the colour space, because the shells are added to the picture in screen values
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlassUp;')
      .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
        float glassCap = mix( ${wall.toFixed(4)}, ${top.toFixed(4)}, smoothstep( 0.75, 0.95, vGlassUp ) );
        gl_FragColor.rgb = glassCap * ( 1.0 - exp( - gl_FragColor.rgb / glassCap ) );`);
  };
  material.customProgramCacheKey = () => `hydroconquest-crystal ${top.toFixed(4)} ${wall.toFixed(4)}`;
  return material;
}

/** Lacquer and ceramic: a coloured body under a clear coat whose glint is held under `sheen`, so the blue never washes out.
 *  A clone() loses the hold: call this again on it. */
export function holdSheen(material, sheen = SHEEN) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 coat = ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
        float hold = ${sheen.toFixed(4)} / ( ${sheen.toFixed(4)} + max( coat.r, max( coat.g, coat.b ) ) );
        clearcoatSpecularDirect *= hold; clearcoatSpecularIndirect *= hold; }`);
  };
  material.customProgramCacheKey = () => `hydroconquest-lacquer ${sheen.toFixed(4)}`;
  return material;
}

/** Satin steel: the lamps' own hot glint is turned down so a face turned to one stays grey, and the room's tint is mostly
 *  taken out, because this steel is neutral. The soft fuzzed reflection of the room is left alone. A clone() loses this. */
export function satinLight(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directSpecular *= vec3( 0.50, 0.52, 0.55 );
      { float grey = dot( reflectedLight.indirectSpecular, vec3( 0.2126, 0.7152, 0.0722 ) );
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, vec3( grey ), 0.7 ); }`);
  };
  material.customProgramCacheKey = () => 'hydroconquest-satin';
  return material;
}

/**
 * What the polished flanks of links, lugs, clasp and crown mirror: the kit's studio with a pale card at each side, bright
 * in the middle and falling off, as a photographer sets one. Without it a flat flank mirrors the dark beside the kit's
 * walls and goes black. The display-case light puts its own room in place of this one.
 */
function flankRoom(renderer) {
  const studio = buildStudio(), R = 34, RINGS = 30, SEGS = 48, FAR = 80 * Math.PI / 180;
  const smooth = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
  for (const sx of [1, -1]) {
    const pos = [], col = [], idx = [];
    for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEGS; j++) {
      const off = FAR * i / RINGS, deg = off * 180 / Math.PI, a = 2 * Math.PI * j / SEGS, up = Math.sin(off) * Math.sin(a);
      pos.push(sx * R * Math.cos(off), R * up, R * Math.sin(off) * Math.cos(a));
      const v = 0.9 - 0.5 * smooth((deg - 16) / 14) + (0.3 + 0.25 * up) * smooth((deg - 34) / 10) - (0.2 + 0.15 * up) * smooth((deg - 48) / 26);
      col.push(v, v, v * 0.995);
      if (i < RINGS && j < SEGS) { const q = i * (SEGS + 1) + j; idx.push(q, q + 1, q + SEGS + 1, q + 1, q + SEGS + 2, q + SEGS + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    studio.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })));
  }
  const pmrem = new THREE.PMREMGenerator(renderer), room = pmrem.fromScene(studio, 0.02, 0.1, 200, { size: 256 });
  pmrem.dispose();
  studio.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return room;
}

/**
 * Call once in build(), before any part. Retunes M's steel for this watch (M is this build's own) and returns F:
 *   lume, lumeBlue   lume by day off-white; at night green (markers, hour hand, seconds dot) or blue (minute hand, bezel
 *                    capsule). Nothing else on the watch glows
 *   lacquer          body for the dial's painted canvas: clone it, set map, then holdSheen() the clone
 *   ceramic          the same for the bezel's insert, a little glossier
 *   flank, flankAO   polished sides of case, links, clasp and crown (flankAO takes vertex colours, for shaded corners)
 *   blasted          bead-blasted steel: key notches and field of the back, crossbar undersides, clasp's inner plate
 *   dispose()        frees its light map
 */
export function makeFinish(M, renderer) {
  for (const m of [M.brushed, M.brushedAO, M.satin, M.polished, M.polishedAO]) m.color.set(COL.steel);
  for (const m of [M.brushed, M.brushedAO, M.satin]) satinLight(m);   // the blur is the kit's own (kit/brushed.js)
  // Longines's satin is very fine: the kit's scratches, half as wide. M's textures are this build's own, not shared.
  for (const t of [M.brushN, M.brushC]) t.repeat.set(1, 2);
  M.lume.color.set(COL.lume);
  lumeTag(M.lume, COL.glowGreen, 1);

  const F = {};
  F.lume = M.lume;
  F.lumeBlue = lumeTag(M.lume.clone(), COL.glowBlue, 0.9);
  F.lacquer = new THREE.MeshPhysicalMaterial({ name: 'lacquer', color: 0xffffff, metalness: 0, roughness: 0.55, specularIntensity: 0.25,
    clearcoat: 0.7, clearcoatRoughness: 0.05, envMapIntensity: 0.5 });
  F.ceramic = new THREE.MeshPhysicalMaterial({ name: 'ceramic', color: 0xffffff, metalness: 0, roughness: 0.4, specularIntensity: 0.35,
    clearcoat: 0.8, clearcoatRoughness: 0.03, envMapIntensity: 0.6 });
  F.blasted = new THREE.MeshStandardMaterial({ name: 'blasted', color: 0xa9abad, metalness: 0.85, roughness: 0.6 });
  const room = flankRoom(renderer);
  F.flank = M.polished.clone(); F.flankAO = M.polishedAO.clone();
  for (const m of [F.flank, F.flankAO]) { m.name = 'flankMirror'; m.envMap = room.texture; m.envMapIntensity = 1; m.roughness = 0.1; }
  F.dispose = () => room.dispose();
  return F;
}
