// The Santos's own metals. metals.of(id) is what the case of a metal of models.js is made of, a set of materials by place:
//   satin      brushed faces: the case's top and flank, the links, the clasp's cover. Needs surface coordinates in mm / BRUSH_TILE
//              with U along the grain (kit/geo.js), or it draws flat. satinAO: the same, shaded by gray vertex colors in the joints
//   polished   the bevels and lower edges of the case, link ends, blades. polishedAO: the same with vertex colors
//   bezel      the bezel's face: polished; brushed on the black version, blasted on the titanium one
//   crown      the crown's facets
//   screw      the bezel's screws; linkScrew: the bracelet's (yellow gold on the steel and gold watch [R]); slot: the floor of a slot
//   engraved   the floor of an engraved mark
// Colors read off the maker's pictures (research/watch3d/cartier-santos.md). A part that wants another shade clones first.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, rng } from '../../kit/geo.js';
import { SENT } from '../rolex-sunray.js';
import { ROOM } from './rooms.js';

const GOLD = { yellow: { tone: 0xe8c983, floor: 0x553c12, cut: 0x8a6a33 }, rose: { tone: 0xe9b48f, floor: 0x5a2e18, cut: 0x8f5c42 } };   // [R]
// [R] gold's color at a brightness of 0.05, 0.2, 0.4 and 0.7 on the maker's pictures, as shares of that brightness: deep and brown in the dark, pale in the light
const RAMP = {
  yellow: [[1.93, 0.81, 0.15], [1.66, 0.885, 0.18], [1.45, 0.93, 0.34], [1.25, 0.97, 0.59]],
  rose: [[2.28, 0.69, 0.25], [1.97, 0.775, 0.33], [1.61, 0.87, 0.47], [1.3, 0.94, 0.68]],
};
const STONE = { blue: 0x1238a0, sapphire: 0x1c3fae, black: 0x101114 };     // [R] the crown's stone: synthetic spinel, sapphire in rose gold, black

const SHADE = { room: 'santosShade', k: 0.6, keep: 0.4 };
const LINES = 512, LINES_MM = 18;      // the streaks: a tile of this many rows and mm

/**
 * The brushing as it shows from arm's length. The kit's scratches are a hundredth of a millimetre and melt into one tone when the whole watch
 * is in the picture; on the maker's pictures one still sees fine light lines, about 0.05 to 0.15 mm apart and a few mm long [R]. This is
 * a gray tile of those: rows of streaks, each row measured against its neighbors, so that no broad bands are left that would look like wood.
 */
function streaks() {
  const r = rng(1904), n = LINES, raw = new Float32Array(n * n), d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * 26; i++) {
    const y = (r() * n) | 0, x0 = (r() * n) | 0, len = (n * (0.08 + 0.5 * r() * r())) | 0, a = (r() - 0.45) * (0.5 + r()), wide = r() < 0.3 ? 2 : 1;
    for (let k = 0; k < len; k++) for (let w = 0; w < wide; w++) raw[((y + w) % n) * n + (x0 + k) % n] += a * Math.sin(Math.PI * k / len);
  }
  const h = new Float32Array(n * n), L = 7; let sum = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let mean = 0; for (let j = -L; j <= L; j++) mean += raw[((y + j + n) % n) * n + x];
    const v = h[y * n + x] = raw[y * n + x] - mean / (2 * L + 1); sum += v * v;
  }
  const k = 42 / Math.sqrt(sum / (n * n));
  for (let i = 0; i < n * n; i++) { d[4 * i] = d[4 * i + 1] = d[4 * i + 2] = Math.max(0, Math.min(255, 128 + h[i] * k)); d[4 * i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/**
 * The least light a metal gives back. A mirror that meets no lamp draws black, in the studio and more so in the display case, which is dark
 * between its lamps. The darkest reflections are lifted to a deep tone of the metal's own color, brighter ones keep their value.
 *   studio, box   the least light of the face in the studio and in the display case (on the wrist the studio's)
 *   gold          'yellow' or 'rose': every brightness gets the color it has on the maker's pictures (RAMP), worked back through the stage's tone curve
 *   lamp          the share of the stage's three lamps the face gives back: they lie on brushed metal as one white sheet, and the room is lost
 *   drawn         { room, k, keep }: in the display case, how much of one of our own rooms is drawn, and what is kept of the case's own
 *   lines         { map, k }: the streaks of brushed metal and how far they go up and down
 *   facets        the crown: what it mirrors from above and from below is graphite, so that its facets stand apart [R]
 * The display case turns every reflection down to an eighth but not the lamps, so the shader knows it by the two together: nightfall turns both down.
 */
function lifted(m, [studio, box], { gold = null, drawn = null, lamp = 1, lines = null, facets = false } = {}) {
  const at = gold && RAMP[gold].map((c) => `vec3( ${c.map((v) => v.toFixed(3)).join(', ')} )`);
  m.onBeforeCompile = (s) => {
    const put = (chunk, code) => { s.fragmentShader = s.fragmentShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`); };
    if (gold) s.fragmentShader = `${SENT}\n${s.fragmentShader}`;
    if (drawn) s.fragmentShader = `${ROOM}\n${s.fragmentShader}`;
    if (lines) {
      s.uniforms.uLines = { value: lines.map }; s.fragmentShader = `uniform sampler2D uLines;\n${s.fragmentShader}`;
      put('map_fragment', `#ifdef USE_MAP
        diffuseColor.rgb *= 1.0 + ${(2 * lines.k).toFixed(3)} * ( texture2D( uLines, vMapUv * vec2( ${(BRUSH_TILE / LINES_MM).toFixed(4)}, ${(BRUSH_TILE / LINES_MM / m.map.repeat.y).toFixed(4)} ), - 0.6 ).r - 0.5 );
        #endif`);
    }
    if (lamp !== 1) put('lights_fragment_end', `reflectedLight.directSpecular *= ${lamp.toFixed(3)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      ${drawn ? `#if NUM_DIR_LIGHTS > 0
      if ( envMapIntensity > 0.02 && envMapIntensity < 0.09 * directionalLights[ 0 ].color.r ) {
        vec3 way = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix );
        outgoingLight = outgoingLight * ${drawn.keep.toFixed(2)} + diffuseColor.rgb * ${drawn.k.toFixed(2)} * ${drawn.room}( way );
      }
      #endif` : ''}
      ${facets ? `{ vec3 up = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix ); float pitch = abs( degrees( atan( up.y, up.z ) ) );
        outgoingLight *= 1.0 - 0.76 * smoothstep( 66.0, 74.0, pitch ) * ( 1.0 - smoothstep( 134.0, 142.0, pitch ) ) * ( 1.0 - smoothstep( 0.45, 0.65, abs( up.x ) ) ); }` : ''}
      { float room = step( 0.6, envMapIntensity ), lit = smoothstep( 0.05, 0.1, envMapIntensity ), is = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        float least = max( mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, room ) * lit, 1e-5 ), up = pow( pow( is, 4.0 ) + pow( least, 4.0 ), 0.25 );
        vec3 tint = max( diffuseColor.rgb, vec3( 1e-3 ) ), own = tint / dot( tint, vec3( 0.2126, 0.7152, 0.0722 ) );
        vec3 seen = mix( own * up, outgoingLight * ( up / is ), clamp( is / least, 0.0, 1.0 ) );
        outgoingLight = seen * ( up / max( dot( seen, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ) );
        ${gold ? `float show = max( up < 0.08 ? 6.25 * up * up : up - 0.04, 1e-5 );      // what the stage's tone curve leaves of it, so that at night gold goes as dark as steel
        vec3 hue = mix( mix( mix( ${at[0]}, ${at[1]}, smoothstep( 0.05, 0.2, show ) ), ${at[2]}, smoothstep( 0.2, 0.4, show ) ), ${at[3]}, smoothstep( 0.4, 0.7, show ) );
        outgoingLight = sent( mix( hue, vec3( 1.0 ), 0.8 * smoothstep( 0.8, 1.6, show ) ) * min( show, 1.0 ) );` : ''} }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `santos lifted ${studio} ${box} ${gold} ${drawn ? drawn.room + drawn.k + drawn.keep : ''} ${lamp} ${lines ? lines.k : 0} ${facets}`;
  return m;
}

export function makeMetals(M, rooms) {
  const own = [], keep = (m) => { own.push(m); return m; }, lines = keep(streaks()); lines.anisotropy = M.maxAniso || 1;
  const mirror = (color, rough, lift, gold = null, facets = false) => {
    const m = keep(M.polished.clone());
    m.color.set(color); m.roughness = rough; if (rooms) m.envMap = rooms.light;
    m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: 0.6 } };
    return lifted(m, lift, { gold, facets, lamp: 0.5, drawn: { room: 'santosLight', k: 0.62, keep: 0.7 } });
  };
  const brushed = (color, k, lift, { gold = null, fine = 0.1, lamp = 0.25 } = {}) => {
    const m = keep(M.satin.clone());
    m.color.set(color).multiplyScalar(k); m.roughness = 0.26; m.anisotropy = 0.4; if (rooms) m.envMap = rooms.shade;
    m.userData = { ...m.userData, sparkle: { room: 'soft', strength: 0.5 } };
    return lifted(m, lift, { gold, lamp, lines: { map: lines, k: fine }, drawn: SHADE });
  };
  const cut = (color, rough = 0.5) => { const m = keep(new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough })); return lifted(m, [0.05, 0.05]); };
  /** Brushed and polished, each also with the gray vertex colors of the joints. */
  const pair = (satin, polished) => ({ satin: satin(), satinAO: satin(), polished: polished(0.05), polishedAO: polished(0.08) });

  const steel = { ...pair(() => brushed(0xdcdddd, 1.15, [0.06, 0.07]), (r) => mirror(0xf0f1f1, r, [0.03, 0.06])), slot: cut(0x5a5c5e), engraved: cut(0x4b4d50) };
  steel.bezel = steel.screw = steel.linkScrew = steel.polished; steel.crown = mirror(0xf0f1f1, 0.05, [0.03, 0.06], null, true);
  const gold = (id) => {
    const { tone, floor, cut: line } = GOLD[id];
    const s = { ...pair(() => brushed(tone, 1.65, [0.06, 0.07], { gold: id }), (r) => mirror(new THREE.Color(tone).multiplyScalar(1.12), r, [0.03, 0.06], id)), slot: cut(line), engraved: cut(floor) };
    s.bezel = s.screw = s.linkScrew = s.polished; s.crown = mirror(new THREE.Color(tone).multiplyScalar(1.12), 0.05, [0.03, 0.06], id, true);
    return s;
  };
  const yellow = gold('yellow'), rose = gold('rose');
  const black = { ...pair(() => brushed(0x757576, 1, [0.012, 0.02], { lamp: 0.4 }), (r) => mirror(0x57575a, r + 0.05, [0.008, 0.015])), slot: steel.slot, engraved: cut(0x0b0b0c, 0.7) };      // [R] the coated steel is a dark gray that takes the light
  black.bezel = black.satin; black.crown = black.polished; black.screw = black.linkScrew = steel.polished;            // [R] the screws stay bright
  const blast = () => {
    const m = keep(M.satin.clone()); m.color.set(0x9ea0a1); m.roughness = 0.5; if (rooms) m.envMap = rooms.shade;
    for (const t of ['map', 'roughnessMap', 'bumpMap', 'normalMap']) if (m[t]) m[t] = null;
    m.anisotropy = 0; return lifted(m, [0.05, 0.07], { lamp: 0.4, drawn: SHADE });
  };
  const titanium = { satin: blast(), satinAO: blast(), slot: steel.slot, engraved: cut(0x3e3f41, 0.8) };
  Object.assign(titanium, { polished: titanium.satin, polishedAO: titanium.satinAO, bezel: titanium.satin, crown: titanium.satin, screw: steel.polished, linkScrew: steel.polished });   // [R] blasted all over, bright screws
  const two = { ...steel, bezel: yellow.polished, linkScrew: yellow.polished };

  const stone = (color) => { const m = keep(new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.03, ior: 1.75, reflectivity: 1, clearcoat: 1, clearcoatRoughness: 0.02 })); m.userData.sparkle = { gem: true, room: 'sharp', strength: 1 }; return m; };
  const stones = { blue: stone(STONE.blue), sapphire: stone(STONE.sapphire), black: stone(STONE.black) };
  for (const s of [steel, yellow, rose, black, titanium]) { s.satinAO.vertexColors = true; if (s.polishedAO !== s.satinAO) s.polishedAO.vertexColors = true; }
  const sets = { steel, two, yellow, rose, black, titanium }, ofStone = { steel: 'blue', two: 'blue', yellow: 'sapphire', rose: 'sapphire', black: 'black', titanium: 'black' };   // [M]
  return {
    of: (id) => sets[id],
    /** The crown's faceted stone. */
    stone: (id) => stones[ofStone[id]],
    /** Folding buckle of the straps: the case's metal in gold, steel on the rest [M]. */
    buckle: (id) => (id === 'yellow' || id === 'rose' ? sets[id] : steel),
    steel, all: own, dispose() { for (const m of own) m.dispose(); },
  };
}
