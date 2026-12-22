// This watch's own finishes, made once by index.js and handed to every part as F. The rest of the steel is the kit's
// (M.polished, M.brushed and their AO twins). Colours were judged against the maker's front picture; see the research file.
import * as THREE from '../../vendor/three.module.js';
import { golden, twin } from '../datejust/finish.js';

/** The green lacquer, sampled on the maker's picture at 0,113,66 (upper half) and 0,93,52 (lower half): one even colour. */
export const GREEN = '#00683b';
export const WHITE = '#f4f5f1';   // the print
export const LUME = { color: '#3a8cff', strength: 1 };   // Chromalight's blue at night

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

/** A small room painted by light(x, y, z), as a map to mirror. The caller disposes of it. */
export function makeRoom(renderer, light, w = 128, h = 64) {
  const ball = new THREE.SphereGeometry(10, w, h), p = ball.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(light(p.getX(i) / 10, p.getY(i) / 10, p.getZ(i) / 10), i * 3, i * 3 + 3);
  ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(ball, paint));
  const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(scene, 0, 0.1, 50, { size: 256 });
  pmrem.dispose(); ball.dispose(); paint.dispose();
  return target;
}

// How steel turns into this watch's gold, each a row like those of GOLD in the Datejust's finish.js. [R] Rolex's fronts of one watch in two metals,
// the same pixel in both: bezel 134303-0001, 126003-0001 and 124208-0001 against their steel twins; crown (deeper: gold mirrors gold between its
// flutes) 124208-0001, within 4 of the 134303's; applied, the hands and markers of 126000-0001 against the white gold of 126000-0014.
const YELLOW = {
  bezel: { dark: [1.004, 0.636, 0.34], low: [1.496, 0.975, 0.459], high: [1.224, 1.045, 0.652], from: [0.053, 0.692, 0.244] },   // our dome is about 6 of 255 lighter than Rolex's: allowed for
  crown: { dark: [0.649, 0.3, 0.02], low: [1.729, 0.954, 0.362], high: [1.333, 1.227, 0.931], from: [0.02, 0.604, 0.574] },
  applied: { dark: [1.996, 0.934, 0.53], low: [1.447, 0.982, 0.535], high: [1.297, 1.161, 0.781], from: [0.02, 0.424, 0.438] },
};
// 'pink' was meant for the silver 36, but its markers measure the same as the 41's yellow ones: one gold under two names.
const GOLDS = { yellow: YELLOW, pink: YELLOW };
/** By a version's metal, what is gold on it and in which gold; everything not named stays steel. */
const WORN = { 'steel-yellow': { bezel: 'yellow', crown: 'yellow' } };

export function makeFinish(M, renderer) {
  // The bezel's dome: a wide mirror. Brighter than the kit's steel, because a dome shows mostly the dark floor of the room.
  const bezel = M.polished.clone();
  bezel.color.set(0xe6e8ea); bezel.roughness = 0.04; bezel.envMapIntensity = 1.15;
  // The rehaut and the ledge above it: bright polished steel, never tinted by the dial. Not the kit's grey M.rehaut.
  const rehaut = M.polished.clone();
  rehaut.color.set(0xe2e4e6); rehaut.roughness = 0.16; rehaut.envMapIntensity = 1.1;
  // 18 ct white gold: the coronet, the marker frames and the hands.
  const gold = M.rhodium.clone();
  gold.color.set(0xeceded); gold.roughness = 0.05;
  // Gloss lacquer: a coloured body under a thin clear mirror. dial.js puts its painted canvas on it as the map.
  const lacquer = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.55, specularIntensity: 0.5,
    clearcoat: 0.6, clearcoatRoughness: 0.03, envMapIntensity: 0.55,
  });
  // Chromalight: off-white by day, blue at night. The only lume material on the watch.
  const lume = M.lume.clone();
  lume.color.set(0xf3f4ef);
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
  claspBlade.customProgramCacheKey = coverInside.customProgramCacheKey = () => 'op41-opus56-clasp-blade';
  // Rooms the parts ask for by name, painted once for the watch: a new dial and new hands mirror the ones that are there.
  const rooms = new Map([['side', tent], ['clasp', shop], ['cover', cover]]);
  const room = (name, light, w, h) => { if (!rooms.has(name)) rooms.set(name, makeRoom(renderer, light, w, h)); return rooms.get(name); };
  // Gold made of steel, kept by the material it was made from. Its clone() brings the gold with it, which three.js's own does not.
  const golds = new Map();
  const gild = (steel, metal, what) => {
    if (!golds.has(steel)) golds.set(steel, new Map());
    const made = golds.get(steel), key = `${metal} ${what}`;
    if (!made.has(key)) {
      const m = golden(twin(steel), metal, null, GOLDS[metal] && GOLDS[metal][what]);
      m.clone = () => { const copy = Object.getPrototypeOf(m).clone.call(m); copy.onBeforeCompile = m.onBeforeCompile; copy.customProgramCacheKey = m.customProgramCacheKey; return copy; };
      made.set(key, m);
    }
    return made.get(key);
  };
  // The gold of the markers, the coronet and the hands, by metal: 'white' is F.gold itself. A part takes it as it took F.gold:
  // F.goldOf('yellow').clone(), then its own room and roughness.
  const goldOf = (metal) => (metal === 'white' ? gold : gild(gold, metal, 'applied'));
  /** wear(model) for a part built once. meshes: [mesh, its name in WORN]. Steel gets back the very material it was built with. */
  const wearer = (meshes) => {
    const built = meshes.map(([mesh]) => mesh.material);
    return ({ metal }) => meshes.forEach(([mesh, what], i) => {
      const to = WORN[metal] && WORN[metal][what];
      mesh.material = to ? gild(built[i], to, what) : built[i];
    });
  };
  /** The steel a gold was made of (a material that is no gold of ours: itself), and what to do when that steel is freed. */
  const steelOf = (m) => { for (const [steel, made] of golds) for (const g of made.values()) if (g === m) return steel; return m; };
  const forget = (steel) => { for (const g of (golds.get(steel) || new Map()).values()) g.dispose(); golds.delete(steel); };
  const dispose = () => {
    for (const r of rooms.values()) r.dispose();
    // The stage frees what the meshes wear at the end, not the metal they have taken off.
    for (const [steel, made] of golds) for (const m of [steel, ...made.values()]) m.dispose();
  };
  return { bezel, rehaut, gold, goldOf, wearer, steelOf, forget, lacquer, lume, side, sideAO, claspEdge, claspBlade, coverEdge, coverInside, room, dispose };
}
