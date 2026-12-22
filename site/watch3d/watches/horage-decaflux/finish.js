// This watch's own finishes, made once by index.js and handed to every part as F. The rest of the steel is the kit's
// (M.polished, M.brushed, M.satin and their AO twins), unchanged. Colours were sampled on the shop's pictures of the blue PR;
// the research file has the patches.
import * as THREE from '../../vendor/three.module.js';

export const PRINT = '#eef1f0';                              // the dial's white print
export const LUME = { color: '#3fe07a', strength: 0.9 };     // Super-LumiNova SLN W2 GL: "white in daytime and green lume in dark" [M]
export const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Add a line to a material's shader after its lights are summed. Calls stack; each needs its own key. */
export function afterLights(material, key, glsl) {
  const before = material.onBeforeCompile, was = material.customProgramCacheKey;
  material.onBeforeCompile = (sh, r) => {
    if (before) before.call(material, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${glsl}`);
  };
  material.customProgramCacheKey = () => `${was.call(material)}|decaflux-${key}`;
  return material;
}
/** The lamps' own glint turned down to `keep`: on a wide satin or pale face it burns to plain white. */
export const calm = (material, keep, key = 'calm') => afterLights(material, `${key}${keep}`, `  reflectedLight.directSpecular *= ${keep.toFixed(3)};`);
/** What a mirror shows is left alone up to `from` and eased toward `top` above it, so nothing burns out. */
export const eased = (material, from, top, key = 'eased') => afterLights(material, `${key}${from}-${top}`, `  { vec3 g = reflectedLight.indirectSpecular / max(material.specularColorBlended, vec3(1e-3)); float v = max(g.r, max(g.g, g.b));
    if (v > ${from.toFixed(3)}) reflectedLight.indirectSpecular *= (${top.toFixed(3)} - ${(top - from).toFixed(3)} * exp((${from.toFixed(3)} - v) / ${(top - from).toFixed(3)})) / v; }`);

/** A small room painted by light(x, y, z), for a material to mirror. Freed by F.dispose(). */
function makeRoom(renderer, light) {
  const ball = new THREE.SphereGeometry(10, 384, 192), p = ball.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(light(p.getX(i) / 10, p.getY(i) / 10, p.getZ(i) / 10), i * 3, i * 3 + 3);
  ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false }), scene = new THREE.Scene();
  scene.add(new THREE.Mesh(ball, paint));
  const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(scene, 0, 0.1, 50, { size: 512 });
  pmrem.dispose(); ball.dispose(); paint.dispose();
  return target;
}

/**
 * Polished steel in the display case. The case takes a material's own room away and hangs its dark one there, and a face
 * turned from every lamp goes black from edge to edge. In the case, and only there, the face keeps at least `least`, a light
 * written in GLSL that may use `to`, the way it mirrors; whatever a lamp makes brighter stays. A STATED TRICK. The material
 * must have its own room (envMap) already.
 */
function cased(material, key, least) {
  const home = material.envMap, shop = { value: 0 }, before = material.onBeforeCompile, was = material.customProgramCacheKey;
  material.onBeforeRender = (r, scene) => {
    const s = scene.environmentIntensity, m = material;
    shop.value = m.envMap && m.envMap !== home && m.envMap === scene.environment && m.envMapIntensity > 1.05 * s ? Math.min(1, 8 * s) : 0;
  };
  material.onBeforeCompile = (sh, r) => {
    if (before) before.call(material, sh, r);
    sh.uniforms.shop = shop;
    sh.fragmentShader = 'uniform float shop;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `if (shop > 0.0) {
    vec3 to = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
    float least = shop * (${least});
    #ifdef USE_COLOR
      least *= vColor.g;
    #endif
    float lit = max(dot(outgoingLight, vec3(0.3, 0.6, 0.1)), 1e-4);
    outgoingLight += vec3(0.99, 1.0, 1.01) * (pow(pow(lit, 3.0) + pow(least, 3.0), 1.0 / 3.0) - lit);
  }
#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `${was.call(material)}|decaflux-cased-${key}`;
  return material;
}

/**
 * What the polished tops of the outer links and end links mirror. A STATED TRICK: the kit's studio is mostly dark round the
 * sides, and whole links went black there. On the shop's front photograph every outer link shows the same thing: white over
 * most of its length, easing to grey, and one dark band by the end nearer the head. So this room is pale all round with a soft
 * grey band every 72 degrees: broad enough that a link's round end shows one band and not a row of stripes.
 */
const STEP = 72 * Math.PI / 180;
function linkLight(x, y, z) {
  const a = Math.atan2(z, y) / STEP, f = a - Math.floor(a);
  const band = soft(0.04, 0.24, f) * (1 - soft(0.3, 0.52, f));
  return (0.95 - 0.12 * soft(0, 0.8, -z) - 0.14 * soft(0.5, 1, Math.abs(x))) * (1 - 0.68 * band) * (1 - 0.2 * soft(0.6, 0.8, f) * (1 - soft(0.86, 1, f)));
}
const LINK_F = `fract(atan(to.z, to.y) / ${STEP.toFixed(5)})`;
const LINK_LEAST = `0.3 * (1.0 - 0.62 * smoothstep(0.04, 0.24, ${LINK_F}) * (1.0 - smoothstep(0.3, 0.52, ${LINK_F})))`;

/**
 * What the case's polished parts mirror (lug tops, the band under the bezel, crown, back rim, clasp buttons). A STATED TRICK
 * for the same reason: pale from above and in front, one soft dark strip toward the horizon, and never less than a mid grey
 * from behind.
 */
function caseLight(x, y, z) {
  let v = 0.42 + 0.5 * soft(-0.1, 0.7, z) + 0.22 * soft(0.2, 0.9, y);
  v *= 1 - 0.78 * soft(0.06, 0.16, z) * (1 - soft(0.3, 0.46, z)) * (1 - 0.35 * soft(0.5, 0.9, Math.abs(x)));
  v *= 1 - 0.7 * soft(0.34, 0.58, Math.abs(y)) * (1 - soft(0.7, 0.92, Math.abs(y))) * soft(0, 0.3, z);   // the grey the lug tops run into along their slope
  v += 0.3 * soft(0.55, 0.75, -z) * (1 - soft(0.8, 0.95, -z));
  return Math.max(v, 0.18) * (1 - 0.25 * soft(0.3, 0.9, -y));   // the least: no flat tooth of the crown may go black
}

export function makeFinish(M, renderer) {
  const own = [], rooms = [], keep = (m) => { own.push(m); return m; }, room = (light) => { const t = makeRoom(renderer, light); rooms.push(t); return t.texture; };
  const links = room(linkLight), head = room(caseLight);

  // Polished tops of the outer links and the end links' shoulders. Vertex colours carry the joints' shade.
  const linkTop = keep(M.polishedAO.clone());
  Object.assign(linkTop, { envMap: links, envMapIntensity: 1.5, roughness: 0.06 });
  linkTop.userData.sparkle = { room: 'sharp', strength: 1.1 };
  calm(cased(linkTop, 'link', LINK_LEAST), 0.6, 'link');
  // Polished steel of the head. `mirror` has no vertex colours, `mirrorAO` has.
  const mirror = keep(M.polished.clone()), mirrorAO = keep(M.polishedAO.clone());
  for (const m of [mirror, mirrorAO]) {
    Object.assign(m, { envMap: head, envMapIntensity: 1.35, roughness: 0.055 });
    m.userData.sparkle = { room: 'sharp', strength: 1.1 };
    cased(m, 'head', '0.21 + 0.05 * to.y + 0.05 * to.z');
  }
  // Rhodium of the hands and markers: diamond-cut, so its facets go from black to white; the ceiling keeps the white from
  // burning into the lume beside it.
  const rhodium = keep(eased(M.rhodium.clone(), 0.7, 1.25, 'rhodium'));
  rhodium.color.set(0xd4d1cc);        // the kit's rhodium went lilac beside this blue; the photograph's bevels are a warm grey
  rhodium.userData.sparkle = { room: 'sharp', strength: 1 };
  // Super-LumiNova W2: pale grey-white by day (235, 237, 235 on the photograph), green at night.
  const lume = keep(M.lume.clone());
  lume.color.set(0xdcdfd8); lume.roughness = 0.7;
  lume.userData.lume = { ...LUME };
  // The seconds hand: light blue lacquer, satin (111, 190, 212 on the photograph). It does not glow.
  const blue = keep(new THREE.MeshPhysicalMaterial({ color: 0x4c93aa, metalness: 0, roughness: 0.5, specularIntensity: 0.3, clearcoat: 0.12, clearcoatRoughness: 0.25 }));
  // The seconds hand's hub: near-black metal, polished (0x1a1d20 to 0x2c3034 on the photograph).
  const hub = keep(new THREE.MeshPhysicalMaterial({ color: 0x3a3e43, metalness: 0.85, roughness: 0.22 }));
  // The coloured ring under the crystal's edge (1, 22, 96 at its darkest), and the pale violet of the crystal's chamfer over it.
  const gasket = keep(new THREE.MeshPhysicalMaterial({ color: 0x07124e, metalness: 0, roughness: 0.35, clearcoat: 0.25, clearcoatRoughness: 0.12 }));
  const chamfer = keep(new THREE.MeshPhysicalMaterial({ color: 0xaeb9e6, metalness: 0, roughness: 0.12, transparent: true, opacity: 0.4, depthWrite: false }));
  // The blue five-layer coating: the crystal only adds its reflection, and that is blue.
  const crystal = keep(M.crystal.clone()), crystalInner = keep(M.crystalInner.clone());
  crystal.specularColor.setRGB(0.3, 0.5, 1); crystal.specularIntensity = 0.24;
  crystalInner.specularColor.setRGB(0.25, 0.42, 1); crystalInner.specularIntensity = 0.12;
  crystal.roughness = crystalInner.roughness = 0.17;   // the room's panels in the glass: sharper than this their edges show the steps of the reflection map
  // The back's sapphire is not blue and returns a fifth of that: the shop's photographs look clean through it, and the room's panel veiled the
  // whole movement. In both glasses the lamps' own glint is turned down, for softened as they are it spreads into a white patch.
  const backGlass = keep(crystal.clone()), backGlassInner = keep(crystalInner.clone());
  for (const [m, keep] of [[backGlass, 0.04], [backGlassInner, 0.018]]) { m.specularColor.copy(M.crystal.specularColor); m.specularIntensity = keep; }
  for (const m of [crystal, crystalInner, backGlass, backGlassInner]) calm(m, 0.12, 'glass');
  // Cut letters and the grounds of engravings in steel: a dull grey with vertex shade.
  const cut = keep(new THREE.MeshStandardMaterial({ color: 0x54565a, metalness: 0.75, roughness: 0.6 }));
  return { linkTop, mirror, mirrorAO, rhodium, lume, blue, hub, gasket, chamfer, crystal, crystalInner, backGlass, backGlassInner, cut, dispose: () => { own.forEach(m => m.dispose()); rooms.forEach(t => t.dispose()); } };
}
