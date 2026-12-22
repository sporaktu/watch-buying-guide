// The Black Bay Pro's own colours and materials, beside the kit's steels (M). Made once by index.js and handed to every part
// as F, so that parts built separately match. A part that needs a map of its own clones a material here and adds the map; it
// does not change colour or roughness. Brushed steel is the kit's M.brushed / M.brushedAO: it needs uv = mm / BRUSH_TILE with
// u along the grain. Colours: medians off the maker's pictures (research/watch3d/black-bay-pro-opaline.md, "Colours").
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  dial: '#efefec',       // opaline, a neutral silver-white. Drawn with this, then darkened by PAPER
  ink: '#16181c',        // dial print: a blue-black
  // Paints are darker than they look: both lights are strong, and these come out on screen as the pictures have them (PAPER).
  black: 0x35373b,       // hands and the markers' surrounds, matt and finely grained: 44 49 53 on the close-up
  yellow: 0xb59512,      // the 24-hour hand: 210 to 223, 166 to 188, 1 to 41 on the maker's three pictures, 203 167 28 on Worn & Wound's
  lume: 0xb6bcbf,        // by day: white, a shade under the dial. 226 226 226 on the front picture
  dateDisc: '#f1f1ef',
  dateInk: '#101114',
  engraved: 0x0b0b0d,    // the bezel's cut numerals, filled matt black
};

/**
 * What the dial's and the date disc's white is multiplied by (linear). White paint came out at 247 243 236 in the display case, so
 * near white that the opaline's grain, the shadows and the lamps' soft gleam were all lost. This gives 232 230 228 there and
 * 232 231 230 in the classic light, against 228 to 230 on the maker's front picture; the breath of blue takes out the lamps' warmth.
 */
const PAPER = [0.60, 0.617, 0.64];

/** Night: read off a press picture of the same markers and hands glowing on the black-dial version. */
export const GLOW = { color: '#3fe585', strength: 0.3 };

const GLSL = `
  float easeIn( float a, float b, float v ) { float t = clamp( ( v - a ) / ( b - a ), 0.0, 1.0 ); return t * t * ( 3.0 - 2.0 * t ); }
  float band( float v, float at, float halfWidth, float ease ) { return easeIn( at - halfWidth - ease, at - halfWidth, v ) * ( 1.0 - easeIn( at + halfWidth, at + halfWidth + ease, v ) ); }`;

/**
 * What the polished steel mirrors: light(d) for a direction d in the watch's axes, as GLSL. A STATED TRICK: the kit's studio is
 * dark to left and right, which turns this watch's tall flat flanks black, where every photograph has them pale with soft dark
 * bands. This room is a light tent, darker behind the watch and low down, nowhere black.
 *   flank: one soft dark window beside the crown and beside 9, off-centre, with a paler edge: the slab reads as a mirror.
 *   link:  rings round the sideways direction, where the links' flat sides look: an even quiet tone on the side, a light rim round
 *          it, and a dark ring that passes over it as the watch turns. Bands that met there drew a fan of wedges.
 *   dome:  one soft light above and in front, for the rivet heads: a dome mirrors a whole room at once, and showed the link
 *          room's bands as a pinwheel.
 */
const LIGHTS = {
  flank: `${GLSL}
  float light( vec3 d ) {
    float v = 0.92 - 0.42 * easeIn( 0.2, 0.85, - d.z ) + 0.06 * easeIn( 0.2, 0.8, d.y );
    float side = easeIn( 0.7, 0.93, abs( d.x ) );
    v *= 1.0 - 0.7 * side * band( d.y, - 0.05, 0.1, 0.1 );
    v *= 1.0 - 0.3 * side * band( d.y, 0.34, 0.12, 0.16 );
    v *= 1.0 - 0.62 * band( d.z, 0.34, 0.04, 0.06 );
    return v * ( 1.0 - 0.5 * band( abs( d.y ), 0.74, 0.05, 0.06 ) );
  }`,
  link: `${GLSL}
  float light( vec3 d ) {
    float a = acos( min( abs( d.x ), 1.0 ) );
    return ( 0.42 + 0.5 * easeIn( 0.2, 0.52, a ) - 0.5 * band( a, 0.94, 0.07, 0.17 ) ) * ( 1.0 + 0.22 * d.z );
  }`,
  dome: `${GLSL}
  float light( vec3 d ) {
    float up = dot( d, normalize( vec3( 0.0, 0.45, 0.9 ) ) );
    return 0.3 + 0.22 * easeIn( -0.6, 0.5, up ) + 0.75 * easeIn( 0.45, 0.8, up );
  }`,
};

/** A small room painted by one of LIGHTS, as a map to mirror. The caller disposes of it. */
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
 * Polished steel that no light turns black. The display case, the light readers see, takes a watch's own room away and brings
 * one that is nearly black between its lamps, where a tall flat flank goes dead. In the case this steel keeps a dim copy of its
 * own room under the lamps: `least` where that room is darkest, up to least + shape where it is brightest, times the painted
 * shade, so that seams stay dark. The lamps still flash far over it. Off in the classic light and at full night, and on the
 * wrist, which is lit all round (its arm is a child of the scene named 'wrist'). As night falls it fades with the case:
 * envMapIntensity is the sparkle's strength / GAIN there by day. A class, not an onBeforeCompile, because clones must keep it. A clone made rough
 * is matt, and goes without. (The method is the Sinn 104's.)
 */
const SPARKLE = 1.6, GAIN = 8;   // GAIN: as in kit/display.js
class LitSteel extends THREE.MeshPhysicalMaterial {
  constructor() { super(); this.light = ''; this.own = null; this.least = 0.15; this.shape = 0.16; this.fill = { value: new THREE.Vector2() }; }
  copy(from) {
    super.copy(from);
    if (from.light) { this.light = from.light; this.own = from.own; this.least = from.least; this.shape = from.shape; }
    return this;
  }
  onBeforeRender(renderer, scene) {
    const off = this.envMap === this.own || this.roughness >= 0.2 || scene.children.some(o => o.name === 'wrist');
    this.fill.value.set(this.least, this.shape).multiplyScalar(off ? 0 : Math.min(1, this.envMapIntensity * GAIN / this.userData.sparkle.strength));
  }
  onBeforeCompile(shader) {
    shader.uniforms.caseFill = this.fill;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec2 caseFill;${this.light}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 least = ( caseFill.x + caseFill.y * pow2( light( ray ) ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + least * least ); }`);
  }
  customProgramCacheKey() { return 'black-bay-pro steel' + this.light; }
}

/** Tudor's satin: a neutral steel with a slightly calmer grain than the kit's, on every brushed part. M is this build's own copy. */
const SATIN = { grain: 0.85, color: 0xd9d9d8 };   // share of the kit's scratch depth; both set by eye against the maker's pictures
function satin(M) {
  for (const m of [M.brushed, M.brushedAO, M.satin]) { m.color.set(SATIN.color); m.normalScale.multiplyScalar(SATIN.grain); }
}

/** The materials. renderer may be missing (node): then the polished steels mirror the studio like the kit's. */
export function makeFinish(M, renderer) {
  satin(M);
  const F = {}, rooms = renderer ? { flank: makeRoom(renderer, LIGHTS.flank), link: makeRoom(renderer, LIGHTS.link), dome: makeRoom(renderer, LIGHTS.dome) } : {};
  const steel = (base, room, roughness) => {
    const m = rooms[room] ? new LitSteel().copy(base) : base.clone();
    if (rooms[room]) { m.light = LIGHTS[room]; m.envMap = m.own = rooms[room].texture; m.envMapIntensity = 1; }
    m.color.set(0xeeeff0); m.roughness = roughness;
    m.userData.sparkle = { room: 'sharp', strength: SPARKLE };
    return m;
  };
  F.steel = steel(M.polished, 'flank', 0.05);       // polished: crown, bezel's wall and chamfers, small bright edges of the head
  F.steelAO = steel(M.polishedAO, 'flank', 0.06);   // the same with vertex colours as shading (needs a color attribute): flanks, bevels
  F.link = steel(M.polishedAO, 'link', 0.06);       // polished sides and rivets of bracelet and clasp (needs a color attribute)
  // Rivet heads: polished, but the display case's forty lamps in a dome this small read as glitter, where every photograph has
  // one soft highlight. So they mirror the case's blurred room (needs a color attribute).
  F.rivet = steel(M.polishedAO, 'dome', 0.42);
  F.rivet.userData.sparkle = { room: 'soft', strength: 0.24 };   // little of it: at full strength they were white pearls
  Object.assign(F.rivet, { least: 0.13, shape: 0.55 });          // and more of their own room: a grey dome with one highlight
  // The opaline dial: matt silver-white with the finest sparkle of grain. room 'soft', strength 1: the display case gives matt
  // parts only 0.56 of its room, and a pale dial goes tan there.
  F.opaline = new THREE.MeshPhysicalMaterial({ name: 'opaline', color: 0xffffff, metalness: 0, roughness: 0.62, specularIntensity: 0.45 });
  F.opaline.color.setRGB(...PAPER);
  F.opaline.userData.sparkle = { room: 'soft', strength: 1 };
  F.dateDisc = new THREE.MeshStandardMaterial({ name: 'dateDisc', color: 0xffffff, metalness: 0, roughness: 0.7 });
  F.dateDisc.color.setRGB(...PAPER);
  F.dateDisc.userData.sparkle = { room: 'soft', strength: 1 };
  F.black = new THREE.MeshPhysicalMaterial({ name: 'blackHand', color: COL.black, metalness: 0, roughness: 0.55, specularIntensity: 0.6 });
  F.yellow = new THREE.MeshPhysicalMaterial({ name: 'yellowHand', color: COL.yellow, metalness: 0, roughness: 0.5, specularIntensity: 0.5 });
  F.yellow.userData.sparkle = { room: 'soft', strength: 1 };
  F.engraved = new THREE.MeshStandardMaterial({ name: 'engraved', color: COL.engraved, metalness: 0, roughness: 0.7 });
  M.lume.color.set(COL.lume);
  M.lume.userData.lume = { ...GLOW };
  M.lume.userData.sparkle = { room: 'soft', strength: 1 };
  F.lume = M.lume;
  F.dispose = () => { for (const r of Object.values(rooms)) r.dispose(); };
  return F;
}
