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

// How strongly the crystal's two shells reflect, and the most either may add on screen (share of full white): the real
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

const smooth = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
/** The card's light toward (x, y, z), a unit vector: x to the side, y to 12, z out of the dial. CARD is the same in the shader. */
function card(x, y, z, stripes) {
  const deg = Math.acos(Math.min(1, Math.abs(x))) * 180 / Math.PI;
  const v = 0.9 - 0.5 * smooth((deg - 16) / 14) + (0.3 + 0.25 * y) * smooth((deg - 34) / 10) - (0.2 + 0.15 * y) * smooth((deg - 48) / 26);
  return v * (1 - stripes * (0.5 - 0.5 * Math.sin(2 * Math.PI * (0.55 * y + 0.85 * z) / 0.5 + 0.6)) * (1 - smooth((deg - 40) / 20)));
}
const CARD = `float flankCard( vec3 r, float stripes ) {
  float deg = degrees( acos( min( 1.0, abs( r.x ) ) ) );
  float v = 0.9 - 0.5 * smoothstep( 16.0, 30.0, deg ) + ( 0.3 + 0.25 * r.y ) * smoothstep( 34.0, 44.0, deg ) - ( 0.2 + 0.15 * r.y ) * smoothstep( 48.0, 74.0, deg );
  return v * ( 1.0 - stripes * ( 0.5 - 0.5 * sin( 6.2831853 * ( 0.55 * r.y + 0.85 * r.z ) / 0.5 + 0.6 ) ) * ( 1.0 - smoothstep( 40.0, 60.0, deg ) ) );
}`;

/**
 * What the polished flanks of links, lugs, clasp and crown mirror: the kit's studio with a pale card at each side, bright
 * in the middle and falling off, as a photographer sets one. Without it a flat flank mirrors the dark beside the kit's
 * walls and goes black. The display-case light puts its own room in place of this one: see flankSteel.
 * stripes: soft light and dark bands across the card's middle. A link's side is so nearly flat that it mirrors only some
 * 18 degrees of the room: one even tone there, near the page's own, reads as frosted glass. A band gives each link a fall
 * from light to dark, as the photographs show.
 */
function flankRoom(renderer, stripes = 0) {
  const studio = buildStudio(), R = 34, RINGS = 30, SEGS = 48, FAR = 80 * Math.PI / 180;
  for (const sx of [1, -1]) {
    const pos = [], col = [], idx = [];
    for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEGS; j++) {
      const off = FAR * i / RINGS, a = 2 * Math.PI * j / SEGS, up = Math.sin(off) * Math.sin(a), out = Math.sin(off) * Math.cos(a);
      pos.push(sx * R * Math.cos(off), R * up, R * out);
      const t = card(Math.cos(off), up, out, stripes);
      col.push(t, t, t * 0.995);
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

// The display case, the light readers see, swaps every room for one that is nearly black between its lamps, and a flat flank
// there went black. `fill` is how much of the card a flank keeps under those lamps; they still flash far over it. Night dims
// a metal in the case through envMapIntensity alone, so the fill follows that: CASE_DAY is what the case gives polished steel
// by day (kit/display.js, GAIN). On the wrist (kit/wrist.js puts an arm named 'wrist' in the scene) the room is light all
// round, and with the fill the flanks would shine by themselves at dusk.
const CASE_DAY = 1 / 8;
const STRIPES = 0.62;   // how deep the bands are on links and clasp

/** Makes m polished steel for flanks: it mirrors `room`, and keeps `fill` of its card in the display case. A clone() loses this. */
function flankSteel(m, room, stripes, fill) {
  const share = { value: 0 };
  m.name = 'flankMirror'; m.envMap = room.texture; m.envMapIntensity = 1; m.roughness = 0.1;
  m.onBeforeRender = (_, scene) => {
    share.value = m.envMap === room.texture || scene.children.some(o => o.name === 'wrist') ? 0 : fill * Math.min(1, m.envMapIntensity / CASE_DAY);
  };
  m.onBeforeCompile = (s) => {
    s.uniforms.cardShare = share;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float cardShare;\n${CARD}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
          vec3 least = cardShare * flankCard( ray, ${stripes.toFixed(3)} ) * diffuseColor.rgb;
          reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + least * least ); }`);
  };
  m.customProgramCacheKey = () => `hydroconquest-flank ${stripes.toFixed(3)}`;
  return m;
}

/**
 * Call once in build(), before any part. Retunes M's steel for this watch (M is this build's own) and returns F:
 *   lume, lumeBlue   lume by day off-white; at night green (markers, hour hand, seconds dot) or blue (minute hand, bezel
 *                    capsule). Nothing else on the watch glows
 *   lacquer          body for the dial's painted canvas: clone it, set map, then holdSheen() the clone
 *   ceramic          the same for the bezel's insert, a little glossier
 *   flank, flankAO   polished sides of case, links, clasp and crown (flankAO takes vertex colours, for shaded corners)
 *   blasted          bead-blasted steel: key notches and field of the back, crossbar undersides, clasp's inner plate
 *   dispose()        frees its light maps and its copies of the kit's grain
 */
export function makeFinish(M, renderer) {
  for (const m of [M.brushed, M.brushedAO, M.satin, M.polished, M.polishedAO]) m.color.set(COL.steel);
  for (const m of [M.brushed, M.brushedAO, M.satin]) satinLight(m);   // the blur is the kit's own (kit/brushed.js)
  // Longines's satin is very fine: the kit's scratches, half as wide. The materials in M are this build's own, but the grain
  // textures they hold are the kit's for every watch, so the finer grain goes on copies (the picture itself is shared).
  const grain = new Map([M.brushN, M.brushC].map(t => [t, t.clone()]));
  for (const t of grain.values()) t.repeat.set(1, 2);
  for (const m of Object.values(M)) {
    if (m && m.isMaterial) for (const key of ['map', 'normalMap']) if (grain.has(m[key])) m[key] = grain.get(m[key]);
  }
  for (const key of ['brushN', 'brushC']) M[key] = grain.get(M[key]);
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
  const room = flankRoom(renderer), banded = flankRoom(renderer, STRIPES);
  F.flank = flankSteel(M.polished.clone(), room, 0, 0.35);                    // small facets: the lamps do most of the work
  F.flankAO = flankSteel(M.polishedAO.clone(), banded, STRIPES, 0.62);      // links and clasp: broad and nearly flat
  F.dispose = () => { room.dispose(); banded.dispose(); for (const t of grain.values()) t.dispose(); };
  return F;
}
