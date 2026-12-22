// This watch's own finishes, made once by index.js and handed to every part as F. The rest of the steel is the kit's
// (M.polished, M.brushed and their AO twins). Colours were sampled on the maker's front picture; see the research file.
import * as THREE from '../../vendor/three.module.js';

export const WHITE = '#fbfbfb';    // the dial: 252 252 252 on the maker's picture, neutral, the same all over
export const INK = '#17171a';      // the black print
export const ORANGE = '#eb5f01';   // EXPLORER II and the 24-hour hand: 235 95 1
export const LUME = { color: '#35c4e0', strength: 1 };   // Chromalight at night: cyan-blue on a real watch in the dark

const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * What the polished sides mirror. A STATED TRICK, as on the bezel: the kit's studio has dark walls to left and right, which
 * turn a flat mirror flank near-black, and every photograph of this watch shows white sides. This room is a white tent
 * with a dark opening toward the viewer and a dark pole toward 12 and toward 6, so that the sides still turn as steel.
 */
function sideLight(x, y, z) {
  // white walls to left and right, a little greyer lower down
  let v = 1.02 - 0.16 * soft(-0.1, 0.5, -y) - 0.1 * soft(0, 0.6, -z);
  // square on it is a step darker, so that the band's side does not melt into a pale page
  v *= 1 - 0.3 * soft(0.8, 0.97, Math.abs(x)) * (0.55 + 0.45 * soft(-0.25, 0.25, -y));
  // toward the viewer the tent is open: a crisp dark band, then a softer grey. It draws the line along a bowed flank
  v *= 1 - 0.86 * soft(0.3, 0.36, z) * (1 - soft(0.44, 0.62, z)) - 0.35 * soft(0.5, 0.7, z);
  // two dark poles toward 12 and 6, for the ends of the lugs and the round ends of the links
  v *= 1 - 0.8 * soft(0.6, 0.66, Math.abs(y)) * (1 - soft(0.78, 0.9, Math.abs(y)));
  // the floor behind the watch
  return v * (1 - 0.6 * soft(0.5, 0.85, -z));
}

/**
 * What the cover's long edges mirror, and what lights its brushed inside. Photographs show the edges as bright polished
 * steel, so this room is pale to left and right and brighter toward the outside of the loop (-z), a step darker than the
 * page, with one crisp dark line and a grey floor toward the wrist, which draw the wall's roll.
 */
function coverLight(x, y, z) {
  let v = 0.6 + 0.3 * soft(0.15, 0.6, -z) - 0.2 * soft(0.3, 0.8, z);
  v *= 1 - 0.7 * soft(0.16, 0.22, z) * (1 - soft(0.32, 0.42, z));
  return v * (1 - 0.3 * soft(0.7, 0.95, Math.abs(y)));
}

/**
 * What the clasp's blades mirror. Not the white tent above: square on, that is the colour of the page
 * itself, and thin blades seen from the side turned into pale outlines, like frosted glass. This room is steel grey square
 * on, light toward the outside of the loop (-z) with one lamp strip, dark toward the wrist, and falls off along the clasp.
 */
function claspLight(x, y, z) {
  let v = 0.13 + 0.5 * soft(-0.1, 0.45, -z) * (1 - 0.6 * soft(0.55, 0.8, -z)) + 0.3 * soft(0.45, 0.95, z);
  v += 0.6 * soft(0.45, 0.85, Math.abs(y));   // the blades' faces, seen from above or below the watch
  v += 0.6 * soft(0.16, 0.26, -z) * (1 - soft(0.36, 0.5, -z));
  v *= 1 - 0.3 * soft(-0.3, 0.3, y);
  return v * (1 - 0.3 * soft(0.6, 0.66, Math.abs(y)) * (1 - soft(0.78, 0.9, Math.abs(y))));
}

/**
 * Gives a lume material the fine frosted grain the real one shows close up. It is worked out from the shape's own
 * coordinates, so it needs no picture and moves with a hand, and it fades out before it is finer than a screen dot.
 */
export function grain(material, depth = 0.11) {
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGrain;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = position.xy;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vGrain;
      float speck(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
      float specks(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(speck(i), speck(i + vec2(1, 0)), f.x), mix(speck(i + vec2(0, 1)), speck(i + vec2(1, 1)), f.x), f.y);
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = (vGrain + 40.0) * 17.0; float seen = 1.0 - smoothstep(0.35, 0.9, max(length(dFdx(q)), length(dFdy(q))));
        diffuseColor.rgb *= 1.0 - ${depth.toFixed(3)} * seen * (0.65 * specks(q) + 0.35 * specks(q * 2.1)); }`);
  };
  return material;
}

/**
 * What the brushed steel of the case, the bracelet and the clasp mirrors. The kit's studio is bright toward 12 and dark
 * toward 6, so the upper half of the band burnt white and the lower half sank to a dull grey. On the maker's front the two
 * halves are alike: 150 to 170 where a surface lies square on, 215 to 250 where it leans a little, dark again near a joint.
 */
function brushLight(x, y, z) {
  const a = Math.abs(y);   // the same behind as in front, for the clasp's outside faces away from the dial
  let v = 0.6 + 1.5 * soft(0.2, 0.72, a);
  v += 0.15 * soft(0.5, 0.9, Math.abs(x)) + 0.12 * soft(-0.3, 0.7, y);   // a little more light from above
  // the dark gap between the lights in front and those behind: it draws the bend of a lug and the round end of a link
  return v * (1 - 0.88 * soft(0.55, 0.85, a) * (1 - soft(0.1, 0.36, Math.abs(z))));
}

/** A small room painted by light(x, y, z), as a map to mirror. The caller disposes of it. */
export function makeRoom(renderer, light) {
  const ball = new THREE.SphereGeometry(10, 128, 64), p = ball.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(light(p.getX(i) / 10, p.getY(i) / 10, p.getZ(i) / 10), i * 3, i * 3 + 3);
  ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(ball, paint));
  const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(scene, 0, 0.1, 50, { size: 256 });
  pmrem.dispose(); ball.dispose(); paint.dispose();
  return target;
}

/**
 * STATED TRICK. The stage is lit by a warm lamp and a blue sky, so its steel comes out cream on one side and blue on the
 * other; on the maker's pictures the brushed steel of this watch is a neutral grey all over. This keeps how bright each
 * reflection is and drops its tint. Set it on a clone only: three.js does not carry it over when a material is copied.
 */
export function grey(material, lamps = 1) {
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      const vec3 EYE = vec3(0.2126, 0.7152, 0.0722);
      reflectedLight.indirectSpecular = vec3(dot(reflectedLight.indirectSpecular, EYE));
      reflectedLight.directSpecular = vec3(${lamps.toFixed(3)} * dot(reflectedLight.directSpecular, EYE));`);
  };
  material.customProgramCacheKey = () => `explorer-ii-226570-grey-${lamps}`;
  return material;
}

export function makeFinish(M, renderer) {
  // The kit's brushed and satin steel without the stage's tint, for the case, the bracelet and the clasp.
  const hall = makeRoom(renderer, brushLight);
  const brushed = grey(M.brushed.clone()), brushedAO = grey(M.brushedAO.clone()), satin = grey(M.satin.clone());
  for (const m of [brushed, brushedAO, satin]) { m.envMap = hall.texture; m.envMapIntensity = 1; }
  // The polished rings of the bezel: brighter than the kit's steel, because a ring shows mostly the dark floor of the room.
  const bezel = M.polished.clone();
  bezel.color.set(0xe6e8ea); bezel.roughness = 0.04; bezel.envMapIntensity = 1.15;
  // The rehaut and the ledge above it: bright polished steel. Not the kit's grey M.rehaut.
  const rehaut = M.polished.clone();
  rehaut.color.set(0xe2e4e6); rehaut.roughness = 0.16; rehaut.envMapIntensity = 1.1;
  // White lacquer with a faint gloss. dial.js puts its painted canvas on it as the map. Its mirror is weak on purpose:
  // a strong one lifts the white to the page's own white as the watch turns, and the print greys with it.
  const lacquer = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.6, specularIntensity: 0.4,
    clearcoat: 0.3, clearcoatRoughness: 0.12, envMapIntensity: 0.8,
  });
  // Matte black PVD over white gold: marker frames and the hour, minute and seconds hands.
  const pvd = new THREE.MeshPhysicalMaterial({ color: 0x141416, metalness: 0, roughness: 0.52, specularIntensity: 0.55 });
  // The 24-hour hand: glossy orange lacquer.
  const orange = new THREE.MeshPhysicalMaterial({
    color: ORANGE, metalness: 0, roughness: 0.42, specularIntensity: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.08,
  });
  // The black in the bezel's sunk figures.
  const fill = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, metalness: 0, roughness: 0.72 });
  // Chromalight: neutral white by day, blue at night. The only lume material on the watch.
  const lume = M.lume.clone();
  lume.color.set(0xf4f4f3);
  lume.userData.lume = { ...LUME };
  // The polished sides of the case (side) and of the links and the clasp (sideAO, the kit's twin with shaded corners).
  const tent = makeRoom(renderer, sideLight), side = M.polished.clone(), sideAO = M.polishedAO.clone();
  for (const m of [side, sideAO]) { m.envMap = tent.texture; m.envMapIntensity = 1; m.color.set(0xf1f2f3); m.roughness = 0.035; }
  // The clasp's own steel: polished for its edges and flanks, satin for the faces of the blades.
  const shop = makeRoom(renderer, claspLight), claspEdge = M.polishedAO.clone(), claspBlade = M.satin.clone();
  Object.assign(claspEdge, { envMap: shop.texture, envMapIntensity: 1, roughness: 0.06 });
  Object.assign(claspBlade, { envMap: shop.texture, envMapIntensity: 1.5 });
  // The cover's own: its rolled edges in polished steel, its hollow inside in brushed steel.
  const cover = makeRoom(renderer, coverLight), coverEdge = M.polishedAO.clone(), coverInside = M.brushedAO.clone();
  Object.assign(coverEdge, { envMap: cover.texture, envMapIntensity: 1, roughness: 0.06 });
  Object.assign(coverInside, { envMap: cover.texture, envMapIntensity: 1 });
  // The key lamp mirrored straight off a flat blade burnt it white, paler than the page: by day the lamps' glint is cut.
  claspBlade.onBeforeCompile = coverInside.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 1.0 - 0.9 * min(1.0, envMapIntensity);');
  };
  claspBlade.customProgramCacheKey = coverInside.customProgramCacheKey = () => 'explorer-ii-226570-clasp-blade';
  return { brushed, brushedAO, satin, bezel, rehaut, lacquer, pvd, orange, fill, lume, side, sideAO, claspEdge, claspBlade, coverEdge, coverInside, dispose: () => { hall.dispose(); tent.dispose(); shop.dispose(); cover.dispose(); } };
}
