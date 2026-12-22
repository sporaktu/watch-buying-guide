// The Black Bay Pro's own colours and materials, beside the kit's steels (M). Made once by index.js and handed to every part
// as F, so that parts built separately match. A part that needs a map of its own clones a material here and adds the map; it
// does not change colour or roughness. Brushed steel is the kit's M.brushed / M.brushedAO: it needs uv = mm / BRUSH_TILE with
// u along the grain. Colours: medians off the maker's pictures (research/watch3d/black-bay-pro-opaline.md, "Colours").
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  dial: '#efefec',       // opaline: a neutral silver-white, 228 228 226 on the maker's front picture, 223 224 226 on its close-up
  ink: '#16181c',        // dial print: a blue-black
  black: 0x1b1e23,       // hands and the markers' surrounds: matt, finely grained
  yellow: 0xe9b413,      // the 24-hour hand: 218 175 38 on the front picture, 238 184 22 on the close-up
  lume: 0xeff2ea,        // by day: white with a breath of green, a touch lighter than the dial
  dateDisc: '#f1f1ef',
  dateInk: '#101114',
  engraved: 0x0b0b0d,    // the bezel's cut numerals, filled matt black
};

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
 *   link:  slanting light and dark bands round the watch, so each link's side shows a pale part and a dark part.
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
    float u = fract( atan( d.z, d.y ) / 1.04719755 + 0.62 * d.x + 6.3 );
    return 0.2 + 0.75 * easeIn( 0.02, 0.12, u ) * ( 1.0 - 0.35 * easeIn( 0.12, 0.6, u ) ) * ( 1.0 - easeIn( 0.62, 0.84, u ) );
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
 * own room under the lamps: LEAST where that room is darkest, up to LEAST + SHAPE where it is brightest, times the painted
 * shade, so that seams stay dark. The lamps still flash far over it. Off in the classic light and at full night, and on the
 * wrist, which is lit all round (its arm is a child of the scene named 'wrist'). As night falls it fades with the case:
 * envMapIntensity is CASE_DAY there by day. A class, not an onBeforeCompile, because clones must keep it. A clone made rough
 * is matt, and goes without. (The method is the Sinn 104's.)
 */
const LEAST = 0.15, SHAPE = 0.16, SPARKLE = 1.6, CASE_DAY = SPARKLE / 8;   // 8: GAIN in kit/display.js
class LitSteel extends THREE.MeshPhysicalMaterial {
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
  customProgramCacheKey() { return 'black-bay-pro steel' + this.light; }
}

/**
 * Tudor's satin: a much finer, calmer grain than the kit's and a neutral steel, on every brushed part of this watch. M's
 * materials are this build's own copies, but the brush textures they hold are every watch's, so the finer grain goes on
 * copies of those (the pictures themselves are shared). Returns a function that frees the copies.
 */
const SATIN = { grain: 0.55, across: 2, along: 1.3, color: 0xd9d9d8 };   // share of the kit's scratch depth; times as fine; set by eye against the maker's pictures
function satin(M) {
  const own = new Map();
  for (const m of [M.brushed, M.brushedAO, M.satin]) {
    if (!m) continue;
    m.color.set(SATIN.color);
    m.normalScale?.multiplyScalar(SATIN.grain);
    for (const key of ['map', 'normalMap']) {
      const t = m[key];
      if (!t) continue;
      if (!own.has(t)) { const c = t.clone(); c.repeat.set(t.repeat.x * SATIN.along, t.repeat.y * SATIN.across); own.set(t, c); }
      m[key] = own.get(t);
    }
  }
  return () => { for (const t of own.values()) t.dispose(); };
}

/** The materials. renderer may be missing (node): then the polished steels mirror the studio like the kit's. */
export function makeFinish(M, renderer) {
  const freeSatin = satin(M);
  const F = {}, rooms = renderer ? { flank: makeRoom(renderer, LIGHTS.flank), link: makeRoom(renderer, LIGHTS.link) } : {};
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
  F.rivet = steel(M.polishedAO, 'link', 0.15);
  F.rivet.userData.sparkle = { room: 'soft', strength: 1.5 };
  // The opaline dial: matt silver-white with the finest sparkle of grain. room 'soft', strength 1: the display case gives matt
  // parts only 0.56 of its room, and a pale dial goes tan there.
  F.opaline = new THREE.MeshPhysicalMaterial({ name: 'opaline', color: 0xffffff, metalness: 0, roughness: 0.62, specularIntensity: 0.45 });
  F.opaline.userData.sparkle = { room: 'soft', strength: 1 };
  F.dateDisc = new THREE.MeshStandardMaterial({ name: 'dateDisc', color: 0xffffff, metalness: 0, roughness: 0.7 });
  F.dateDisc.userData.sparkle = { room: 'soft', strength: 1 };
  F.black = new THREE.MeshPhysicalMaterial({ name: 'blackHand', color: COL.black, metalness: 0, roughness: 0.55, specularIntensity: 0.6 });
  F.yellow = new THREE.MeshPhysicalMaterial({ name: 'yellowHand', color: COL.yellow, metalness: 0, roughness: 0.5, specularIntensity: 0.5 });
  F.yellow.userData.sparkle = { room: 'soft', strength: 1 };
  F.engraved = new THREE.MeshStandardMaterial({ name: 'engraved', color: COL.engraved, metalness: 0, roughness: 0.7 });
  M.lume.color.set(COL.lume);
  M.lume.userData.lume = { ...GLOW };
  M.lume.userData.sparkle = { room: 'soft', strength: 1 };
  F.lume = M.lume;
  F.dispose = () => { freeSatin(); for (const r of Object.values(rooms)) r.dispose(); };
  return F;
}
