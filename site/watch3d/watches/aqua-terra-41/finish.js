// This watch's own finishes, made once by index.js and handed to every part as F. The rest of the steel is the kit's
// (M.polished, M.brushed, M.satin and their AO twins). Colours were sampled on the maker's pictures; see the research file.
import * as THREE from '../../vendor/three.module.js';

export const INK = '#17171a';         // the black print
export const ORANGE = '#e4651d';      // the printed orange: 228,101,25 to 232,111,34
export const RED = '#a01f1f';         // the movement's lettering
export const LUME = { color: '#18b4ee', strength: 0.9 };   // Super-LumiNova that glows blue, on markers and hands alike

/** The lamps' own glint off a wide, pale or satin face is turned down to `keep`: it would burn the face to plain white. */
export function calm(material, keep, key) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (sh, r) => {
    if (before) before.call(material, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n  reflectedLight.directSpecular *= ${keep.toFixed(3)};`);
  };
  material.customProgramCacheKey = () => `aqua-terra-${key}-${keep.toFixed(3)}`;
  return material;
}

/** A ceiling on what a material mirrors: dim reflections stay as they are, a lamp's box can never burn past `top`. */
export function ceiling(material, top, key) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (sh, r) => {
    if (before) before.call(material, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { vec3 g = reflectedLight.indirectSpecular; reflectedLight.indirectSpecular *= ${top.toFixed(3)} / (${top.toFixed(3)} + max(g.r, max(g.g, g.b))); }`);
  };
  material.customProgramCacheKey = () => `aqua-terra-ceiling-${key}-${top}`;
  return material;
}

/** A mirror that is never burnt out: what it reflects is left alone up to `from` and eased toward `top` above it, before the
 *  steel's own colour is counted, so that an engraving in it still reads with a lamp on it. */
export function eased(material, from, top, key) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (sh, r) => {
    if (before) before.call(material, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { vec3 g = reflectedLight.indirectSpecular / max(material.specularColorBlended, vec3(1e-3)); float v = max(g.r, max(g.g, g.b));
    if (v > ${from.toFixed(3)}) reflectedLight.indirectSpecular *= (${top.toFixed(3)} - ${(top - from).toFixed(3)} * exp((${from.toFixed(3)} - v) / ${(top - from).toFixed(3)})) / v; }`);
  };
  material.customProgramCacheKey = () => `aqua-terra-eased-${key}-${from}-${top}`;
  return material;
}

/**
 * Fine print seen from a distance: the texture is read from a sharper level than the card would choose, or lines a tenth of a
 * millimetre wide fade into the silver and the orange turns salmon. Close up nothing changes. Call it after calm().
 */
export function crisp(material, bias = -1) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey;
  material.onBeforeCompile = (sh, r) => {
    if (before) before.call(material, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP\n  diffuseColor *= texture2D(map, vMapUv, ${bias.toFixed(2)});\n#endif`);
  };
  material.customProgramCacheKey = () => `${key.call(material)}-crisp${bias}`;
  return material;
}

/** A small room painted by light(x, y, z), as a map to mirror. The caller disposes of it. */
export function makeRoom(renderer, light) {
  const ball = new THREE.SphereGeometry(10, 384, 192), p = ball.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(light(p.getX(i) / 10, p.getY(i) / 10, p.getZ(i) / 10), i * 3, i * 3 + 3);
  ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(ball, paint));
  const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(scene, 0, 0.1, 50, { size: 512 });
  pmrem.dispose(); ball.dispose(); paint.dispose();
  return target;
}
export const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * What the band's and the clasp's polished sides mirror. A STATED TRICK: the kit's studio has dark walls to left and
 * right, which turn a flat mirror flank near-black, and Omega's pictures show these sides pale. Grey walls, a step darker
 * than the page so that a side never melts into it, with a dark strip toward the viewer and dark poles toward 12 and 6.
 */
function sideLight(x, y, z) {
  let v = 0.86 - 0.18 * soft(-0.1, 0.5, -y) - 0.1 * soft(0, 0.6, -z);
  v *= 1 - 0.1 * soft(0.8, 0.97, Math.abs(x)) - 0.34 * soft(0.04, 0.42, Math.hypot(y, z)) * soft(0.7, 0.9, Math.abs(x));   // pale in a flank's middle, darker to its rim
  v *= 1 - 0.84 * soft(0.3, 0.36, z) * (1 - soft(0.44, 0.62, z)) - 0.3 * soft(0.5, 0.7, z);
  v *= 1 - 0.75 * soft(0.6, 0.66, Math.abs(y)) * (1 - soft(0.78, 0.9, Math.abs(y)));
  return v * (1 - 0.55 * soft(0.5, 0.85, -z));
}

/**
 * What the polished centre links mirror. A STATED TRICK, as above: bright all round, with a dark strip every 42 degrees
 * along the band. The links turn by about half that from one to the next, so each shows what it shows on Omega's pictures:
 * a bright top with one dark line near a seam. In the kit's studio every other link went slate grey from end to end. The
 * clasp's two blades mirror it too.
 */
function centreLight(x, y, z) {
  const a = Math.atan2(z, y) / (42 * Math.PI / 180), f = Math.abs(a - Math.round(a));
  return (0.94 - 0.16 * soft(0, 0.7, -z) - 0.1 * soft(0.5, 1, Math.abs(x))) * (1 - 0.72 * (1 - soft(0.05, 0.17, f)) - 0.16 * soft(0.2, 0.5, f));
}

/**
 * Polished steel in the display case. The case takes a material's own room away and hangs its dark one there, and a face
 * turned from every lamp went black from edge to edge (33 to 51 of 255: centre links, the lugs' ends and undersides). In
 * the case, and only there, the face keeps at least `least`, a light written in GLSL that may use `to`, the way it mirrors;
 * what a lamp makes brighter stays as it is. Call it when the material has its own room.
 */
export function cased(material, key, least) {
  const home = material.envMap, shop = { value: 0 }, before = material.onBeforeCompile, was = material.customProgramCacheKey;
  // The case and the wrist both hang the scene's room on a material. The wrist gives every one the scene's strength; the
  // case keeps a material's own on top, so that has to be over 1. The scene's is an eighth in the case, less as night falls.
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
  material.customProgramCacheKey = () => `${was.call(material)}-cased-${key}`;
  return material;
}
// A dimmed copy of centreLight's pattern: pale, with one dark line near a seam, as on Omega's pictures.
const LINE = `abs(fract(atan(to.z, to.y) / ${(42 * Math.PI / 180).toFixed(5)} + 0.5) - 0.5)`;
const CENTRE_LEAST = `0.27 * (1.0 - 0.78 * (1.0 - smoothstep(0.05, 0.2, ${LINE})) - 0.35 * smoothstep(0.2, 0.5, ${LINE}))`;
const SIDE_LEAST = '0.085 + 0.03 * to.y + 0.02 * to.z';
export const LUG_LEAST = '0.12 + 0.05 * to.y + 0.04 * to.z';

/** What the clasp's buttons and edges mirror: steel grey square on, lighter toward the outside of the loop, one lamp strip. */
function claspLight(x, y, z) {
  let v = 0.16 + 0.5 * soft(-0.1, 0.45, -z) * (1 - 0.5 * soft(0.55, 0.8, -z)) + 0.3 * soft(0.45, 0.95, z);
  v += 0.55 * soft(0.45, 0.85, Math.abs(y)) + 0.6 * soft(0.16, 0.26, -z) * (1 - soft(0.36, 0.5, -z));
  return v * (1 - 0.3 * soft(-0.3, 0.3, y));
}

export function makeFinish(M, renderer) {
  const own = [], keep = (m) => { own.push(m); return m; };
  // Blackened metal (hands, markers, logo): a dark coating over steel, brushed on the tops and polished on the bevels. Half
  // of it answers as a coating, not a mirror, or its shaded sides go to pure black: the maker's measure 43 to 99 in 255 [R].
  const black = keep(new THREE.MeshPhysicalMaterial({ color: 0x575758, metalness: 0.55, roughness: 0.16 }));
  const blackBrushed = keep(M.brushed.clone());
  blackBrushed.color.set(0x575758); blackBrushed.metalness = 0.55; blackBrushed.roughness = 0.38;
  // Without a ceiling the slope that faces a soft box goes white against the silver dial and the hand looks half as wide.
  calm(ceiling(black, 0.12, 'black'), 0.2, 'black'); calm(ceiling(blackBrushed, 0.2, 'black-brushed'), 0.4, 'black-brushed');
  // The seconds hand: orange lacquer.
  const orange = keep(new THREE.MeshPhysicalMaterial({ color: 0xd3680e, metalness: 0, roughness: 0.4, specularIntensity: 0.35, clearcoat: 0.1, clearcoatRoughness: 0.2 }));
  // White Super-LumiNova by day, blue at night: the only lume on the watch.
  const lume = keep(M.lume.clone());
  lume.color.set(0xf6f7f5);
  lume.userData.lume = { ...LUME };
  // The bezel's and the crown's wide mirrors, a little brighter than the kit's steel: they show mostly the room's floor.
  const mirror = keep(M.polished.clone());
  mirror.color.set(0xe2e4e6); mirror.roughness = 0.045; mirror.envMapIntensity = 1.12;
  // The crystal's chamfer: a pale line laid over what is behind it.
  const glassEdge = keep(new THREE.MeshPhysicalMaterial({ color: 0xdfe7ea, metalness: 0, roughness: 0.12, transparent: true, opacity: 0.42, depthWrite: false }));
  // Polished sides of the links (side) and the clasp's own steel.
  const tent = makeRoom(renderer, sideLight), shop = makeRoom(renderer, claspLight), hall = makeRoom(renderer, centreLight);
  const side = keep(M.polished.clone()), sideAO = keep(M.polishedAO.clone()), centreAO = keep(M.polishedAO.clone()), claspEdge = keep(M.polishedAO.clone());
  for (const m of [side, sideAO]) { m.envMap = tent.texture; m.envMapIntensity = 1; m.color.set(0xeceef0); m.roughness = 0.04; m.userData.sparkle = { room: 'sharp', strength: 1.1 }; cased(m, 'side', SIDE_LEAST); }
  Object.assign(centreAO, { envMap: hall.texture, envMapIntensity: 1.6, roughness: 0.05 });
  cased(centreAO, 'centre', CENTRE_LEAST);
  Object.assign(claspEdge, { envMap: shop.texture, envMapIntensity: 1, roughness: 0.06 });
  // The blades, polished on Omega's open clasp. Wide flat mirrors: in the display case a lamp fills them, so they take less of it
  // and never burn out. Made twice, not copied: a copy of a material does not keep its shader's changes.
  const [claspBlade, claspEngraved] = ['blade', 'engraved'].map((name) => {
    const m = keep(M.polished.clone());
    Object.assign(m, { envMap: hall.texture, envMapIntensity: 1, roughness: 0.1 });
    m.userData.sparkle = { room: 'sharp', strength: 0.7 };
    return calm(eased(m, 0.55, 1, name), 0.12, name);
  });
  claspBlade.vertexColors = true;
  return { black, blackBrushed, orange, lume, mirror, glassEdge, side, sideAO, centreAO, claspEdge, claspBlade, claspEngraved, rooms: { tent, shop, hall }, dispose: () => { own.forEach(m => m.dispose()); tent.dispose(); shop.dispose(); hall.dispose(); } };
}
