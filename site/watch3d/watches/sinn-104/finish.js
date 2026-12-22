// The Sinn 104's own finishes, beside the kit's (M): made once by index.js and handed to every part as F, so that parts built
// separately match. A part that needs a map of its own clones a material here; it does not change colour or roughness.
// Brushed steel is the kit's: M.brushed / M.brushedAO (links, end links, clasp, back). It needs uv = mm / BRUSH_TILE, u along the grain.
// Colours are medians off the maker's front picture (research/watch3d/sinn-104.md).
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  dial: 0xf1f0f2,       // glossy white: 241, 239, 242 on the maker's picture
  ink: 0x17161a,        // dial print, day and date
  insert: 0x12100f,     // 17, 14, 11
  numeral: 0xc6c9ce,    // the insert's silver-grey print
  lume: 0xd8e2d8,       // by day it shows as 232, 235, 226: on the maker's picture 232, 235, 230 on the dial, greener in the hands
  black: 0x131214,      // the hands
};
export const css = c => '#' + c.toString(16).padStart(6, '0');

/** Night: every lume field glows the same green (the maker's night picture and a photograph): indices, hands, triangle. */
export const GLOW = { color: '#26e08a', strength: 0.3 };

const GLSL = `
  float easeIn( float a, float b, float v ) { float t = clamp( ( v - a ) / ( b - a ), 0.0, 1.0 ); return t * t * ( 3.0 - 2.0 * t ); }
  float band( float v, float at, float halfWidth, float ease ) { return easeIn( at - halfWidth - ease, at - halfWidth, v ) * ( 1.0 - easeIn( at + halfWidth, at + halfWidth + ease, v ) ); }`;

/**
 * What the polished steel mirrors: light(d) for a direction d in the watch's axes, as GLSL.
 *
 * case: a STATED TRICK. The kit's studio is dark to left and right, which turns this watch's broad flat lug sides and its
 * flank black, where every photograph has them pale with soft dark bands. This room is a light grey tent: darker behind the
 * watch, so that a lug's side stands off from its top; a grey patch straight out to each side, which draws the dark band down
 * the middle of the flank and the dark flat of the crown guards; a dark line low down toward the viewer; and dark poles. It
 * is nowhere black.
 *
 * pad: slanting light and dark bands round the watch, 60 degrees from one to the next, so that every pad of the bracelet
 * shows a pale part and a dark part with an edge between them, as in the photographs.
 */
const LIGHTS = {
  case: `${GLSL}
  float light( vec3 d ) {
    float v = 0.9 - 0.48 * easeIn( 0.25, 0.85, - d.z ) + 0.08 * easeIn( 0.2, 0.8, d.y );
    v *= 1.0 - 0.76 * easeIn( 0.75, 0.95, abs( d.x ) ) * band( d.y, 0.0, 0.12, 0.28 );
    v *= 1.0 - 0.66 * band( d.z, 0.3, 0.035, 0.05 );
    return v * ( 1.0 - 0.55 * band( abs( d.y ), 0.72, 0.05, 0.06 ) );
  }`,
  pad: `${GLSL}
  float light( vec3 d ) {
    float u = fract( atan( d.z, d.y ) / 1.04719755 + 0.62 * d.x + 6.3 );
    return 0.17 + 0.78 * easeIn( 0.02, 0.12, u ) * ( 1.0 - 0.35 * easeIn( 0.12, 0.6, u ) ) * ( 1.0 - easeIn( 0.62, 0.84, u ) );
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
 * Polished steel that no light turns black. The display case, the light readers see, takes a watch's own room away and
 * brings one that is nearly black between its lamps: whole pads and lug tops went black there. In the case this steel keeps
 * a dim copy of its own room under the lamps: LEAST where that room is darkest, up to LEAST + SHAPE where it is brightest,
 * times the painted shade, so that seams stay dark. The lamps still flash far over it.
 * Off in the classic light and at full night, where the steel has its own room, and on the wrist, which is lit all round (its
 * arm is a child of the scene named 'wrist'). As night falls it fades with the case: envMapIntensity is CASE_DAY there by day.
 * A class, not an onBeforeCompile, because clones must keep it (case.js turns the room for each lug). A clone made rough is
 * matt, and goes without.
 */
const LEAST = 0.165, SHAPE = 0.13, SPARKLE = 1.6, CASE_DAY = SPARKLE / 8;   // 8: GAIN in kit/display.js
class CaseSteel extends THREE.MeshPhysicalMaterial {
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
  customProgramCacheKey() { return 'sinn-104 case steel' + this.light; }
}

/** The materials. renderer may be missing (node): then the polished steels mirror the studio like the kit's. */
export function makeFinish(M, renderer) {
  const F = {}, rooms = renderer ? { case: makeRoom(renderer, LIGHTS.case), pad: makeRoom(renderer, LIGHTS.pad) } : {};
  const steel = (base, room) => {
    const m = rooms[room] ? new CaseSteel().copy(base) : base.clone();
    if (rooms[room]) { m.light = LIGHTS[room]; m.envMap = m.own = rooms[room].texture; m.envMapIntensity = 1; }
    m.color.set(0xeeeff0); m.roughness = 0.04;
    m.userData.sparkle = { room: 'sharp', strength: SPARKLE };
    return m;
  };
  F.steel = steel(M.polished, 'case');        // polished: mid-case, lugs, guards, crown, the bezel ring, the crystal's ring
  F.steelAO = steel(M.polishedAO, 'case');    // the same with vertex colours as shading (needs a color attribute)
  F.pad = steel(M.polishedAO, 'pad');         // polished centre links, and every small polished edge of bracelet and clasp
  F.pad.roughness = 0.05;
  F.insert = new THREE.MeshPhysicalMaterial({ color: COL.insert, metalness: 0, roughness: 0.5, specularIntensity: 0.45, clearcoat: 0.22, clearcoatRoughness: 0.25 });
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xf8f9f8, metalness: 0, roughness: 0.6, specularIntensity: 0.4, clearcoat: 0.28, clearcoatRoughness: 0.04, envMapIntensity: 0.62 });
  F.wheel = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.75, envMapIntensity: 0.62 });   // day and date discs
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.42, specularIntensity: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { ...GLOW };
  F.dispose = () => { for (const r of Object.values(rooms)) r.dispose(); };
  return F;
}
