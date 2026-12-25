// The Birch watches' own colours and metals, beside the kit's steels (M). One place, so that parts built separately match.
// A part takes its case metals from F.metal(look.metal), never from M directly: the Night Birch is titanium.
// A part that needs a map of its own (the dial, the engraving) clones the material here and adds the map.
import * as THREE from '../../vendor/three.module.js';
import { calm } from '../../families/datejust/finish.js';
import { BAND, POLISH, SATIN, keepRoom, makeRooms } from './rooms.js';

export const COL = {
  dials: {                   // [R] sampled on the maker's front pictures; ground, the pressed-in dark, the lit crest
    white: { ground: '#dcdee0', deep: '#8b9197', crest: '#f7f8f8', ring: '#d3d6d8', print: '#17181b' },
    green: { ground: '#12352f', deep: '#061613', crest: '#2b6a5c', ring: '#0f2d28', print: '#d9dcdb' },
    night: { ground: '#1b1a1c', deep: '#080809', crest: '#4a494d', ring: '#161518', print: '#d9dadc' },
  },
  dateDisc: '#eeeeec',       // [R]
  ink: '#15161a',            // [R] the date's figures
  blued: 0x17479e,           // [R] the seconds hand and the reserve hand
  engraved: '#1f2f7a',       // [R] the blue in the 9RB2 bridge's engraving
  gold: '#c79a2e',           // [R] the gold in the 9SA5 bridge's engraving
  ruby: 0xc0207a,            // [R] the jewels look magenta, not red
  gilt: 0xd0a446,            // [R] balance, wheels, jewel settings
  titanium: 0xe8e0d9,        // [R] over the kit's steel. How dark: 7% down, from the maker's matching pictures of both. How warm: from
                             // Fratello's photo of both together, where green is 4 to 5% and blue 6 to 9% below red and the steel is even
};

// Zaratsu faces are broad flat mirrors, so each shows one small patch of the room, and in both of the site's lights most of
// that patch is dark: a facet can come out black where every photograph shows pale steel with a dark fold in it. So they keep
// a least light of their own, what a pale room with soft folds would give them, added to the site's light as sqrt(a2 + b2), so
// the lamps still flash far above it. It follows the room's strength, so it goes out at night, and it is off on the wrist,
// where the room is light all round. The code follows gs-lake-suwa/finish.js and serica-8315/finish.js.
const ROOM = `
float birchRoom( vec3 d ) {
  float a = atan( d.y, d.z );
  float fold = 0.5 + 0.5 * sin( 2.0 * a + 2.1 * d.x + 0.4 );
  float side = 0.5 + 0.5 * sin( 5.0 * d.y + 3.0 * d.z + 0.6 );
  return 0.15 + 0.5 * mix( fold * fold, side * side, smoothstep( 0.7, 0.95, abs( d.x ) ) );
}`;
const GLARE = 0.8;        // the share of the stage's hard lamps taken off the case metal, as on the Constellation
const CASE_DAY = 1 / 8;   // what the display case gives a kit steel by day (kit/display.js, GAIN)
const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');

function withRoom(kit, name, k, color = null) {
  const m = kit.clone(), least = { value: 0 };
  m.name = name;
  if (color != null) m.color.multiply(new THREE.Color(color));
  m.onBeforeRender = (_, scene) => {
    const day = m.envMap ? m.envMapIntensity / CASE_DAY : scene.environmentIntensity;
    least.value = onWrist(scene) ? 0 : k * Math.min(1, day);
  };
  m.onBeforeCompile = (s) => {
    s.uniforms.leastLight = least;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float leastLight;\n${ROOM}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 leastRay = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 leastSeen = leastLight * birchRoom( leastRay ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + leastSeen * leastSeen );`);
  };
  m.customProgramCacheKey = () => 'birch pale room';
  return m;
}

/**
 * The silver of markers and hands. [R]: on the maker's front pictures every slope that looks up mirrors white (245 to 250) and every
 * slope that looks down dark grey (50 to 110), whichever marker it is on, and the flat tops lie between (200 to 225): one broad pale
 * window above, a little to the left. Seen from the side the tops are white, and what leans towards the eye is mid grey. The site's
 * two rooms have none such, so these small faces would all come out one grey. They mirror that window here, with `real` of the
 * site's own room and its lamps over it. It goes out at night with the room.
 *   k: how bright;  flat: what a face shows that looks straight at the eye;  low: what the dark half gives
 */
export function windowed(kit, name, { k = 1.6, flat = 0.62, low = 0.125, real = 0.18, color = null } = {}) {
  const m = kit.clone(), uDay = { value: 0 }, uPane = { value: new THREE.Vector4(k, flat, low, real) };
  m.name = name;
  if (color != null) m.color.multiply(new THREE.Color(color));
  m.onBeforeRender = (_, scene) => { uDay.value = onWrist(scene) ? 0 : Math.min(1, m.envMap ? m.envMapIntensity * 8 : scene.environmentIntensity); };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDay, uPane });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uDay; uniform vec4 uPane;
      float birchPane( vec3 d, vec3 eye ) {
        float up = 0.966 * d.y - 0.259 * d.x, off = length( d.xy );
        float front = mix( uPane.y, mix( uPane.z * ( 1.0 + 0.8 * smoothstep( 0.76, 0.84, d.z ) ), 1.0, smoothstep( 0.07, 0.17, up ) ), smoothstep( 0.12, 0.45, off ) );
        float away = - dot( d.xy, eye.xy ) / max( dot( eye.xy, eye.xy ), 0.01 );              // 1 for a flat top, less for a face that leans towards the eye
        float side = mix( uPane.z + 0.03 + 0.1 * smoothstep( 0.2, 0.9, up ), 0.62 + 0.38 * smoothstep( -0.7, 0.5, up ), smoothstep( 0.78, 0.94, away ) );
        return mix( uPane.z, mix( front, side, smoothstep( 0.25, 0.6, length( eye.xy ) ) ), smoothstep( -0.25, 0.05, d.z ) );     // the upright walls stay dark
      }`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 d = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        float pane = birchPane( d, transformDirectionByInverseViewMatrix( geometryViewDir, viewMatrix ) );
        vec3 room = reflectedLight.indirectSpecular * uPane.w * ( 0.05 + 0.95 * pane );        // the room's own lamps, paler and never brighter than the face allows
        float lit = dot( room, vec3( 0.2126, 0.7152, 0.0722 ) );
        room = mix( room, vec3( lit ), 0.7 ) * min( 1.0, ( 0.04 + 0.5 * pane ) / max( lit, 1e-4 ) );
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, room, uDay ) + uDay * uPane.x * pane * mix( vec3( 0.86, 0.98, 1.12 ), vec3( 1.0 ), smoothstep( 0.1, 0.5, pane ) ) * diffuseColor.rgb;
        reflectedLight.directSpecular *= mix( 1.0, 0.04 + 0.96 * pane, uDay ); }`);
  };
  m.customProgramCacheKey = () => 'birch window';
  return m;
}

/** Call once in build(), before any part. No part of these watches glows, so nothing is tagged for the night view. */
export function makeFinish(M, renderer) {
  const F = {}, sets = {}, rooms = renderer ? makeRooms(renderer) : null;
  const tint = (kit, name, color) => { const m = kit.clone(); m.name = name; m.color.multiply(new THREE.Color(color)); if (kit.userData.sparkle) m.userData.sparkle = { ...kit.userData.sparkle }; return m; };
  // The kit's tile of scratches, laid a little coarser than its own two rows in 9 mm: just coarse enough to show as hairline with
  // the head in view, as on the maker's pictures. At the Constellation's 0.38 and 0.75 it read as stripes on these broad links.
  const laid = (map, along, across) => { if (!map) return map; const t = map.clone(); t.repeat.set(along, across); t.needsUpdate = true; return t; };
  F.hairMap = laid(M.brushed.map, 0.8, 1); F.hairNormal = laid(M.brushed.normalMap, 0.8, 1.2);
  const HAIR = { map: F.hairMap, normalMap: F.hairNormal, anisotropy: 0.36, roughness: 0.22, normalScale: new THREE.Vector2(0.2, 0.2) };     // [E] a shorter streak than the kit's 0.56, which blurs a link's pale and dark into one
  // The kit's steel in one of this watch's own rooms. calm: less of the stage's hard lamps, which laid one white sheet over the
  // brushing. keepRoom: a share of the same room in the display case, whose own is nearly black. calm is the Datejust's.
  const roomed = (kit, name, room, text, k, color, more = {}) => {
    const m = tint(kit, name, color ?? 0xffffff);
    Object.assign(m, more);
    if (rooms) m.envMap = rooms[room];
    return keepRoom(calm(m, GLARE), text, k, room);
  };
  /** The metals of a case and its bracelet: { zaratsu, edge, polished, brushed, band, satin }. zaratsu: broad mirrors (lug facets,
   *  bezel slope, lug ends, crown cap). edge: narrow polished edges and bevels. brushed: the case's hairline. band: the links' and the
   *  clasp's, for parts with grey vertex colours only (without them it draws black). satin: fine blasted. */
  F.metal = (name) => {
    if (!sets[name]) {
      const c = name === 'titanium' ? COL.titanium : null;
      sets[name] = {
        zaratsu: roomed(M.polished, `zaratsu ${name}`, 'polish', POLISH, 2.5, c),
        edge: roomed(M.polished, `polished edges ${name}`, 'polish', POLISH, 2.1, c),
        polished: c == null ? M.polished : tint(M.polished, 'polished titanium', c),
        brushed: roomed(M.brushed, `brushed ${name}`, 'satin', SATIN, 2.1, c, HAIR),
        band: roomed(M.brushedAO, `brushed links ${name}`, 'band', BAND, 2.3, c, { ...HAIR, vertexColors: true }),
        satin: c == null ? M.satin : tint(M.satin, 'satin titanium', c),
      };
    }
    return sets[name];
  };
  F.dispose = () => { if (rooms) rooms.dispose(); for (const t of [F.hairMap, F.hairNormal]) if (t) t.dispose(); };
  if (rooms) Object.assign(F, { roomPolish: rooms.polish, roomBand: rooms.band, roomSatin: rooms.satin });     // index.js keeps every texture it finds here
  F.sets = sets;
  /** Markers and hands: { cut, top }, the polished slopes and the brushed tops. On the dark dials the maker's are a good step
   *  darker, tops 105 to 180 of 255 against 200 to 225 [R]. */
  const PANES = { white: [{}, { flat: 0.68 }], dark: [{ k: 1.3, flat: 0.45 }, { k: 1.3, flat: 0.4 }] };
  F.silver = (tone) => (sets[`silver ${tone}`] ||= { cut: windowed(M.rhodium || M.polished, `cut faces, ${tone} dial`, PANES[tone][0]), top: windowed(M.brushed, `brushed tops, ${tone} dial`, PANES[tone][1]) });
  F.rehaut = withRoom(M.rehaut, 'ring inside the crystal', 1);
  F.rehaut.color.set(0xc9cdd1);                                            // [R] pale on the white dials' pictures
  F.cap = windowed(M.polished, 'cap', { flat: 1, low: 0.55 });              // [R] plain white from the front
  F.edge = withRoom(M.polished, 'polished bridge edges', 0.6);             // the movements' cut bevels
  F.blued = new THREE.MeshPhysicalMaterial({ name: 'blued steel', color: COL.blued, metalness: 1, roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.1 });
  F.bluedHand = windowed(F.blued, 'blued seconds hand', { k: 2.6, flat: 0.5, low: 0.2, real: 0.3 });   // [R] a pale line along its lit side
  F.gilt = new THREE.MeshPhysicalMaterial({ name: 'gilt', color: COL.gilt, metalness: 1, roughness: 0.28 });
  F.ruby = new THREE.MeshPhysicalMaterial({ name: 'ruby', color: COL.ruby, metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 });
  return F;
}
