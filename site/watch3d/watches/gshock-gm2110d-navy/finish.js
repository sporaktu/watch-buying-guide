// The GM-2110D's own finishes, beside the kit's (M): made once by index.js and handed to every part as F, so that parts built
// separately match. A part that needs a map of its own clones a material here; it does not change colour or roughness.
// Colours are medians off Casio's front picture (research/watch3d/gshock-gm2110d-navy.md).
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  dial: 0x233c57,       // the navy field in the middle; 2c4765 to the upper left, 1d354d to the right
  step: 0x28415f,       // the ring of fine steps
  print: 0xaab1b3,      // silver-grey dial print
  black: 0x17171b,      // the day ring and the day hand
  lume: 0xafc3c3,       // the blocks on the flange; the hands' inlays aebfc3
  lcd: 0xa4a89a,        // the display's ground
  lcdInk: 0x23242c,
  resin: 0x292a2d,      // the glass-fibre resin case under the steel; 1d1d1d to 373739 on WEBC's back [R]
};
/**
 * The colour a material needs so that hex is what is seen: the stage's tone mapping (three.js's Neutral) takes the greyness out of dark
 * colours, and navy came out a pure blue. This is its inverse, for a face as bright as the dial is in the front view (1.2 of its colour).
 */
export const seen = (hex, bright = 1.2) => {
  const c = new THREE.Color(hex), least = Math.min(c.r, c.g, c.b), x = least > 0.04 ? least + 0.04 : Math.sqrt(least / 6.25), lift = x - least;
  return c.setRGB((c.r + lift) / bright, (c.g + lift) / bright, (c.b + lift) / bright);
};
export const css = c => '#' + c.toString(16).padStart(6, '0');

/** Night: Casio's Neobrite, a green-white. No picture of this watch glowing was found; which parts carry it is inferred. */
export const GLOW = { color: '#8ff0c8', strength: 0.3 };
/** The two LEDs behind the dial and in the display: violet-blue on the dial, pale blue in the LCD (G-Central's picture). */
export const LED = { dial: 0x5a63ff, lcd: 0xa9c4ff };

const GLSL = `
  float easeIn( float a, float b, float v ) { float t = clamp( ( v - a ) / ( b - a ), 0.0, 1.0 ); return t * t * ( 3.0 - 2.0 * t ); }
  float band( float v, float at, float halfWidth, float ease ) { return easeIn( at - halfWidth - ease, at - halfWidth, v ) * ( 1.0 - easeIn( at + halfWidth, at + halfWidth + ease, v ) ); }`;

/**
 * What the polished steel mirrors: light(d) for a direction d in the watch's axes, as GLSL. A STATED TRICK: the kit's studio is
 * dark on both sides, and this watch's cover is nearly all mirror that faces outwards.
 *
 * case: a photographer's white tent, as on Casio's own picture: bright in front, a dark gap where the tent meets the table, so that
 * every rolled edge gets a dark line, and behind the watch, which is what its upright flanks mirror from in front, a shade between
 * two lights. The borders wave round the watch, so that a flat flank shows an edge crossing it. Nowhere black.
 * band: broad pale and grey bars across the bracelet, so that a tab or a chamfer always shows an edge between two tones.
 */
const LIGHTS = {
  case: `${GLSL}
  float light( vec3 d ) {
    float phi = atan( d.y, d.x ), z = d.z + 0.1 * sin( 3.0 * phi + 0.9 ) + 0.05 * sin( 7.0 * phi + 2.0 );
    float v = 0.7 + 0.3 * easeIn( - 0.5, 0.7, d.y + 0.5 * d.z );                                   // the tent, falling off downward
    v *= 1.0 - 0.86 * band( z, 0.1, 0.09, 0.1 );                                                   // its gap at the table
    v *= 1.0 - 0.8 * easeIn( 0.3, 0.46, - z ) * ( 1.0 - 0.85 * easeIn( 0.64, 0.8, - z ) );         // the shade behind the watch,
    v *= 1.0 - 0.5 * easeIn( 0.86, 1.0, - z );                                                     // the table's light under it, and its fall
    v *= 1.0 - 0.6 * easeIn( 0.3, 0.75, d.x ) * ( 1.0 - easeIn( 0.25, 0.6, z ) );                  // the side away from the lamp
    v *= 1.0 - 0.55 * band( abs( d.y ), 0.46, 0.06, 0.12 ) * easeIn( 0.2, 0.45, d.z );
    return max( 0.07, v * ( 1.0 - 0.5 * band( abs( d.x ), 0.62, 0.07, 0.1 ) * easeIn( 0.2, 0.45, d.z ) ) );
  }`,
  band: `${GLSL}
  float light( vec3 d ) {
    float u = fract( atan( d.z, d.y ) / 2.0943951 + 0.4 * d.x + 7.2 );          // three bars round: more, and a tab's small round shows stripes
    return 0.3 + 0.68 * easeIn( 0.04, 0.24, u ) * ( 1.0 - easeIn( 0.52, 0.86, u ) );
  }`,
  // the brushed parts: soft bars round the bracelet, so that every link runs from one tone into another. They must not lean with d.x: a
  // brushed face spreads what it mirrors sideways, and leaning bars average out to one grey.
  satin: `${GLSL}
  float light( vec3 d ) {
    float u = fract( atan( d.z, d.y ) / 1.5707963 + 0.12 );                    // four bars round
    return 0.2 + 0.8 * easeIn( 0.0, 0.5, u ) * ( 1.0 - easeIn( 0.5, 1.0, u ) );
  }`,
};

function makeRoom(renderer, light) {
  const ball = new THREE.SphereGeometry(10, 64, 32), paint = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir;${light}
      void main() { gl_FragColor = vec4( vec3( light( normalize( vDir ) ) ), 1.0 ); }`,
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(ball, paint));
  const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(scene, 0, 0.1, 50, { size: 256 });
  pmrem.dispose(); ball.dispose(); paint.dispose();
  return target;
}

/**
 * Polished steel that no light turns black. The display case takes a watch's own room away and brings one that is nearly black
 * between its lamps; there this steel keeps a dim copy of its own room under them: LEAST where that room is darkest, up to LEAST +
 * SHAPE where it is brightest. The lamps still flash far over it. Off in the classic light and at full night, where the steel has its
 * own room, and on the wrist, which is lit all round. A class, not an onBeforeCompile, because clones must keep it.
 */
const LEAST = 0.08, SHAPE = 0.2, SPARKLE = 1.4, CASE_DAY = SPARKLE / 8;   // 8: GAIN in kit/display.js
class MirrorSteel extends THREE.MeshPhysicalMaterial {
  constructor() { super(); this.light = ''; this.own = null; this.fill = { value: 0 }; }
  copy(from) {
    super.copy(from);
    if (from.light) { this.light = from.light; this.own = from.own; }
    return this;
  }
  onBeforeRender(renderer, scene) {
    const off = this.envMap === this.own || this.roughness >= 0.2 || scene.children.some(o => o.name === 'wrist');
    this.fill.value = off ? 0 : Math.min(1, this.envMapIntensity / CASE_DAY);
  }
  onBeforeCompile(shader) {
    shader.uniforms.caseFill = this.fill;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform float caseFill;${this.light}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 least = caseFill * ( ${LEAST.toFixed(3)} + ${SHAPE.toFixed(3)} * pow2( light( ray ) ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + least * least ); }`);
  }
  customProgramCacheKey() { return 'gm-2110d mirror steel' + this.light; }
}

const LINES = 2;   // [R] this bracelet's scratches show more than the kit's finest: read off the press close-ups

/** The materials. renderer may be missing (node): then the polished steels mirror the studio like the kit's. */
export function makeFinish(M, renderer) {
  const F = {}, rooms = renderer ? { case: makeRoom(renderer, LIGHTS.case), band: makeRoom(renderer, LIGHTS.band), satin: makeRoom(renderer, LIGHTS.satin) } : {};
  const steel = (base, room) => {
    const m = rooms[room] ? new MirrorSteel().copy(base) : base.clone();
    if (rooms[room]) { m.light = LIGHTS[room]; m.envMap = m.own = rooms[room].texture; m.envMapIntensity = 1; }
    m.color.set(0xeceff1); m.roughness = 0.045;
    m.userData.sparkle = { room: 'sharp', strength: SPARKLE };
    return m;
  };
  const plain = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness, specularIntensity: 0.5, envMapIntensity: 0.62, ...more });
  F.steel = steel(M.polished, 'case');        // mirror: the ring's flanks, the skirt, ribs, chamfers, buttons' rims
  F.steelAO = steel(M.polishedAO, 'case');    // the same with vertex colours as shading (needs a color attribute)
  F.edge = steel(M.polished, 'band');         // mirror on the bracelet and the clasp: tabs, chamfers, blades
  F.edgeAO = steel(M.polishedAO, 'band');
  F.brushed = M.brushed.clone();              // satin: guards, lug ends, bracelet, clasp cover. uv = mm / BRUSH_TILE, u along the grain
  F.brushedAO = M.brushedAO.clone();
  for (const m of [F.brushed, F.brushedAO]) m.normalScale.multiplyScalar(LINES);
  // a room of their own in the classic light; the display case brings its own
  if (rooms.satin) for (const m of [F.brushed, F.brushedAO]) { m.envMap = rooms.satin.texture; m.envMapIntensity = 1; }
  F.marker = M.brushed.clone();               // the markers' and the hands' fine lengthwise lines
  F.marker.color.set(0xd6d9da); F.marker.roughness = 0.2;
  F.dial = plain(COL.dial, 0.42, { metalness: 0.35, clearcoat: 0.12, clearcoatRoughness: 0.3 });   // navy lacquer over a metal ground
  F.dial.userData.sparkle = { room: 'soft', strength: 0.8 };
  F.print = plain(COL.print, 0.4, { metalness: 0.4 });
  F.black = plain(COL.black, 0.38, { clearcoat: 0.25, clearcoatRoughness: 0.25 });
  F.resin = plain(COL.resin, 0.46, { envMapIntensity: 2.2 });      // satin: a duller black is a hole against the display case
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { ...GLOW };
  F.dispose = () => { for (const r of Object.values(rooms)) r.dispose(); };
  return F;
}
