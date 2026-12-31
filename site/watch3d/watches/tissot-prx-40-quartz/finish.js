// This watch's own finishes, made once by index.js and handed to every part as F. The plain steels are the kit's (M.brushed,
// M.brushedAO, M.satin, M.polished ...), unchanged. Colours were sampled on Tissot's pictures of the blue PRX; the research file
// has the patches. A part that needs a map of its own clones the material and adds the map; it does not retune the finish.
import * as THREE from '../../vendor/three.module.js';

/** How strong the light is now for what is drawn and not mirrored: 1 by day, less at night. by: 8 for a part the display case has dressed (its day is an eighth).
 *  On the wrist it goes out with the light: under a new moon nothing is left. */
export const lightLeft = (scene, by = 8) => { const s = scene.environmentIntensity; return Math.min(1, by * s) * (scene.children.some((o) => o.name === 'wrist') ? Math.min(1, s / 0.085) : 1); };

export const PRINT = '#eef0f1';                              // the dial's white print
// The hour markers and the hour and minute hands. Tissot says Super-LumiNova and gives no grade; the colour is read off a night
// photograph of a dark-dialled sister watch (Beans & Bezels), so it is inferred for this one. The seconds hand has none.
export const LUME = { color: '#74e6cf', strength: 0.75 };
/** The dial's colours AS THE SCREEN SHOWS THEM, for dial.js to land on: in the dark, in the haze, in the lit wedge, at its heart; the
 *  plain ring outside the sunray; the date window's walls. [R] FRONT, patches in the research file. */
export const DIAL = { dark: [0, 4, 7], mid: [14, 43, 62], bright: [33, 68, 95], hot: [58, 100, 132], ring: [1, 12, 18], wall: [22, 52, 74] };

export const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A line put into a material's shader before `hook`. Calls stack; each needs its own key. */
export function shade(material, key, glsl, { hook = '#include <opaque_fragment>', head = '', uniforms = {} } = {}) {
  const before = material.onBeforeCompile, was = material.customProgramCacheKey;
  material.onBeforeCompile = (sh, r) => {
    if (before) before.call(material, sh, r);
    if (!sh.fragmentShader.includes(hook)) throw new Error(`prx finish: three's shader has no ${hook}`);
    Object.assign(sh.uniforms, uniforms);
    sh.fragmentShader = `${head}\n${sh.fragmentShader.replace(hook, () => `${glsl}\n${hook}`)}`;
  };
  material.customProgramCacheKey = () => `${was.call(material)}|prx-${key}`;
  return material;
}

/** A small room painted by light(x, y, z), for a material to mirror. */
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
 * What the polished steel of the head mirrors: bezel, chamfers, crown teeth, back rings. A STATED TRICK: the kit's studio is dark
 * round its sides and the bezel's wide bevel went black there. On Time+Tide's photograph the bevel is bright steel with soft dark
 * patches, so this room is pale above and in front, with two soft dark cards low down and one over 10 o'clock.
 */
function headLight(x, y, z) {
  const round = Math.atan2(x, y), dip = (at, wide) => { const d = Math.atan2(Math.sin(round - at), Math.cos(round - at)) / wide; return Math.exp(-d * d); };
  let v = 0.5 + 0.55 * soft(-0.1, 0.75, z) + 0.3 * soft(0.1, 0.9, y);
  const low = soft(0.02, 0.2, z) * (1 - soft(0.75, 0.95, z));
  v *= 1 - low * Math.min(0.82, 0.8 * dip(-0.95, 0.3) + 0.7 * dip(1.15, 0.34) + 0.78 * dip(2.75, 0.36) + 0.5 * dip(-2.35, 0.24));
  v *= 1 - 0.45 * soft(-0.05, -0.3, -Math.abs(z + 0.12));
  v *= 1 - 0.4 * soft(0.84, 0.99, z);   // greyer straight in front: from the side the bezel's bevel mirrors just that, and went white from end to end
  return Math.max(v, 0.2);
}

/** Polished steel in the display case: there the stage hangs its own dark room, and a face turned from every lamp goes black edge to edge.
 *  In the case, and only there, such a face keeps `least`. A STATED TRICK. The material must have its own room already. */
function lit(material, key, least) {
  const home = material.envMap, shop = { value: 0 };
  material.onBeforeRender = (r, scene) => {
    const s = scene.environmentIntensity, m = material;
    shop.value = m.envMap && m.envMap !== home && m.envMap === scene.environment && m.envMapIntensity > 1.05 * s ? lightLeft(scene) : 0;
  };
  return shade(material, `lit-${key}`, `if (shop > 0.0) {
    vec3 to = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
    float least = shop * (${least}), seen = max(dot(outgoingLight, vec3(0.3, 0.6, 0.1)), 1e-4);
    #ifdef USE_COLOR
      least *= vColor.g;
    #endif
    outgoingLight += vec3(0.99, 1.0, 1.01) * (pow(pow(seen, 3.0) + pow(least, 3.0), 1.0 / 3.0) - seen);
  }`, { head: 'uniform float shop;', uniforms: { shop } });
}

export function makeFinish(M, renderer) {
  const own = [], keep = (m) => { own.push(m); return m; }, head = makeRoom(renderer, headLight);
  // Polished steel of the head. `mirror` has no vertex colours, `mirrorAO` takes them as shade.
  const mirror = keep(M.polished.clone()), mirrorAO = keep(M.polishedAO.clone());
  for (const m of [mirror, mirrorAO]) {
    Object.assign(m, { envMap: head.texture, envMapIntensity: 1.25, roughness: 0.06 });
    m.userData.sparkle = { room: 'sharp', strength: 1.1 };
    lit(m, 'head', '0.2 + 0.05 * to.y + 0.05 * to.z');
  }
  // Hands and applied markers: polished bevels, and the finely brushed flat along the top of the hands and the markers' inner third.
  const rhodium = keep(M.rhodium.clone());
  rhodium.userData.sparkle = { room: 'sharp', strength: 1 };
  const rhodiumSatin = keep(new THREE.MeshPhysicalMaterial({ color: 0xc6c8ca, metalness: 1, roughness: 0.36, envMapIntensity: 1.1 }));
  const lume = keep(M.lume.clone());
  lume.color.set(0xe3e6e4); lume.roughness = 0.7;
  lume.userData.lume = { ...LUME };
  const wall = keep(new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(...DIAL.wall.map(v => v / 255), THREE.SRGBColorSpace), metalness: 0.2, roughness: 0.4 }));   // the date window's blue walls
  const disc = keep(new THREE.MeshStandardMaterial({ color: 0xf2f3f2, metalness: 0, roughness: 0.62 }));
  const cut = keep(new THREE.MeshStandardMaterial({ color: 0x4d4f52, metalness: 0.7, roughness: 0.62 }));   // floors of engraved letters
  const gap = keep(new THREE.MeshStandardMaterial({ color: 0x08090b, metalness: 0.3, roughness: 0.75 }));    // between two parts: must read as depth
  const crystal = keep(M.crystal.clone()), crystalInner = keep(M.crystalInner.clone());
  for (const m of [crystal, crystalInner]) shade(m, 'glass', '  reflectedLight.directSpecular *= 0.15;', { hook: '#include <lights_fragment_end>' });
  return { mirror, mirrorAO, rhodium, rhodiumSatin, lume, wall, disc, cut, gap, crystal, crystalInner, dispose: () => { own.forEach(m => m.dispose()); head.dispose(); } };
}
