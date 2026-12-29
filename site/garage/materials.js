// What the truck is made of. The watch kit has no car paint, so it is built here: a metallic base with flakes in it, under a clear coat.
// Every material also gets two things the kit has no need of: reflections placed in a room of real size, and shade worked out ahead
// of time (baked.js), because a truck shades itself far more than a watch does: wheel arches, underside, the bed of the grille.
import * as THREE from '../watch3d/vendor/three.module.js';
import { ROOM } from './studio.js';
import { GRAIN, pebbles, flakes } from './grain.js';

const v3 = (a) => new THREE.Vector3(...a), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('three.js has changed: ' + a.slice(0, 60)); return s.replace(a, b); };
const HEAD = `
varying vec3 vPlace; varying vec3 vPlain; varying vec2 vLit;
uniform vec3 roomA, roomB, roomFrom, roomMid, shadeA, shadeB; uniform mat3 roomTurn; uniform vec4 roomFill; uniform highp sampler3D shadeMap; uniform float shadeOn, shadeLeast;
/** Where a reflection lands in the studio, which stands round the truck as the camera does (roomTurn). */
vec3 inRoom(vec3 w) { vec3 r = roomTurn * w, p = roomTurn * (vPlace - roomMid), q = (mix(roomA, roomB, step(vec3(0.0), r)) - p) / (abs(r) + 1e-5) * sign(r + 1e-9); float d = min(min(abs(q.x), abs(q.y)), abs(q.z)); return normalize(p + r * d - roomFrom); }
vec4 shadeAt(vec3 n) { vec3 p = vPlace + n * 62.0; float s = p.z < 0.0 ? -1.0 : 1.0; p.z = abs(p.z); vec4 t = texture(shadeMap, (p - shadeA) / (shadeB - shadeA)); t.xyz = t.xyz * 4.0 - 2.0; t.z *= s; return mix(vec4(0.0, 0.0, 0.0, 1.0), t, shadeOn); }
`;
let tiles = null; const tile = (k) => (tiles ||= { grain: { value: pebbles() }, flake: { value: flakes() } })[k];       // painted once for the whole page
/** Gives a material its place in the room and its shade. `extra` may add to the shader. */
export function settle(m, shared, extra = {}) {
  const key = 'garage' + (extra.key || '');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { shadeLeast: { value: extra.least || 0 } }, shared, extra.uniforms || {});
    s.vertexShader = 'attribute vec2 lit; varying vec2 vLit; varying vec3 vPlace; varying vec3 vPlain; varying vec3 vPlainN;\n' + swap(s.vertexShader, '#include <project_vertex>', '#include <project_vertex>\nvPlain = position; vPlainN = normal; vLit = lit;\n#ifdef USE_INSTANCING\nvPlace = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
    let env = THREE.ShaderChunk.envmap_physical_pars_fragment;
    env = swap(env, 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ); reflectVec = inRoom(reflectVec);');
    env = swap(swap(env, 'envMapRotation * reflectVec', 'reflectVec'), 'envMapRotation * worldNormal', 'roomTurn * worldNormal');
    // what is not a mirror gathers light from the whole room, more of it than the reflection map alone gives: roomFill is (gain, floor) for soft surfaces
    env = swap(env, 'return PI * envMapColor.rgb * envMapIntensity;', 'return PI * (envMapColor.rgb * roomFill.x + roomFill.y) * envMapIntensity;');
    env = swap(env, 'return envMapColor.rgb * envMapIntensity;', '{ float broad = smoothstep(0.12, 0.40, roughness); return envMapColor.rgb * envMapIntensity * mix(1.0, roomFill.z, broad) + roomFill.w * broad; }');
    let f = HEAD + (extra.head || '') + s.fragmentShader;
    f = swap(f, '#include <envmap_physical_pars_fragment>', env);
    if (extra.normal) f = swap(f, '#include <clearcoat_normal_fragment_begin>', extra.normal + '\n#include <clearcoat_normal_fragment_begin>');
    f = swap(f, '#include <aomap_fragment>', `
      { vec3 wn = transformNormalByInverseViewMatrix(normal, viewMatrix), wr = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir, normal), viewMatrix); vec4 sh = shadeAt(wn);
        float soft = clamp(sh.w + 0.667 * dot(sh.xyz, wn), 0.03, 1.0), sharp = clamp(sh.w + dot(sh.xyz, wr) * 1.1, 0.02, 1.0); float known = vLit.y * shadeOn, own = vLit.x * vLit.x;
        // the corner's own light, worked out with what comes off the floor and the other parts; what is mirrored is dimmed by as much as the corner lies deeper than the air before it
        sharp *= mix(1.0, clamp((own + 0.02) / (soft + 0.02), 0.0, 1.15), known); soft = mix(soft + shadeLeast * (1.0 - soft) * (1.0 - soft), own + 0.5 * shadeLeast * (1.0 - own) * (1.0 - own), known); sharp += (1.0 - known) * shadeLeast * 0.6 * (1.0 - sharp) * (1.0 - sharp); sharp = mix(sharp, soft, roughness * roughness);
        reflectedLight.indirectDiffuse *= soft; reflectedLight.indirectSpecular *= sharp; reflectedLight.directDiffuse *= soft; reflectedLight.directSpecular *= sharp;
        #ifdef USE_CLEARCOAT
          vec3 wc = transformNormalByInverseViewMatrix(geometryClearcoatNormal, viewMatrix), wq = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix);
          clearcoatSpecularIndirect *= pow(clamp(sh.w + dot(sh.xyz, wq) * 1.1, 0.02, 1.0) * mix(1.0, smoothstep(0.0, 0.22, own), known), 0.7) * (1.0 - 0.60 * smoothstep(0.5, 0.9, wc.y) * pow(1.0 - saturate(dot(geometryClearcoatNormal, geometryViewDir)), 3.0)) * mix(1.0, 0.5, smoothstep(0.40, 0.85, wq.y));
        #endif
      }`);
    if (extra.base) f = swap(f, '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + extra.base);
    if (extra.end) f = swap(f, '#include <opaque_fragment>', extra.end + '\n#include <opaque_fragment>');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key;
  return m;
}
/** The uniforms every material shares. */
export function makeShared(shade) {
  return { roomA: { value: v3([ROOM.x[0], ROOM.y[0], ROOM.z[0]]) }, roomB: { value: v3([ROOM.x[1], ROOM.y[1], ROOM.z[1]]) }, roomFrom: { value: v3(ROOM.from) }, roomMid: { value: new THREE.Vector3(ROOM.mid[0], 0, ROOM.mid[1]) }, roomTurn: { value: new THREE.Matrix3() }, roomFill: { value: new THREE.Vector4(1.6, 0.10, 1.6, 0.10) }, shadeMap: { value: shade.volume }, shadeA: { value: v3(shade.box.slice(0, 3)) }, shadeB: { value: v3(shade.box.slice(3)) }, shadeOn: { value: shade.on } };
}
/** Car paint. color: the base under the coat; metal 0..1: how much of it is flake; flake: how rough the grain; coat: tinted clear coat. */
export function paint(shared, { color, metal = 0.8, rough = 0.42, flake = 0.16, size = 0.9, edge = null }) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.018, ior: 1.5, specularIntensity: metal > 0 ? 1 : 0 });      // a solid colour has no surface of its own under the coat
  const u = { grainMap: tile('flake'), grainTile: { value: size * 66 }, grainTilt: { value: flake }, flakeOn: { value: flake > 0 ? 1 : 0 }, overhead: { value: 1.2 }, baseTone: { value: new THREE.Color(color) }, edgeTone: { value: new THREE.Color(edge || color) }, edgeOn: { value: edge ? 1 : 0 }, sideMap: { value: null }, sideOn: { value: 0 }, sideArea: { value: new THREE.Vector4(0, 0, 1, 1) } };
  settle(m, shared, {
    key: 'paint', uniforms: u,
    // flakes that lie at all angles throw the lamps overhead towards an eye that looks along the panel: a hood seen from ahead keeps its colour
    end: '{ vec3 wn = transformNormalByInverseViewMatrix(coatPlain, viewMatrix); float low = pow(1.0 - saturate(dot(coatPlain, normalize(vViewPosition))), 2.5) * smoothstep(0.55, 0.95, wn.y); outgoingLight += mix(diffuseColor.rgb, baseTone, edgeOn * (1.0 - sideOn)) * low * overhead * mix(1.0, vLit.x * vLit.x, vLit.y); }', head: GRAIN + 'uniform float flakeOn; uniform float overhead; uniform vec3 baseTone; uniform vec3 edgeTone; uniform float edgeOn; uniform sampler2D sideMap; uniform float sideOn; uniform vec4 sideArea;\n',
    // light bends on its way into the coat, so the metal under it is never seen at a glancing angle and does not go white there
    base: 'material.specularF90 = 0.0;',
    // the coat keeps the smooth normal; only the metal under it sparkles, and it turns to its darker side tone at a glancing eye
    normal: 'vec3 coatPlain = normal; if (flakeOn > 0.5) { vec3 q = grainAt(vPlain, grainTile) + 0.6 * grainAt(vPlain + 31.0, grainTile * 2.7); normal = normalize(normal + grainTilt * 1.5 * (viewMatrix * vec4(q, 0.0)).xyz); float gone = smoothstep(0.004, 0.05, length(fwidth(vPlain)) / grainTile); roughnessFactor = min(1.0, roughnessFactor + 0.35 * grainTilt * gone); } { float face = saturate(dot(coatPlain, normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, edgeTone, edgeOn * pow(1.0 - face, 1.6)); } if (sideOn > 0.5) { vec2 q = (vPlain.xy - sideArea.xy) / sideArea.zw; vec4 t = texture2D(sideMap, vec2(q.x, (clamp(q.y, 0.002, 0.998) + (vPlain.z > 0.0 ? 0.0 : 1.0)) * 0.5)); float on = t.a * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0) * step(600.0, abs(vPlain.z)); diffuseColor.rgb = mix(diffuseColor.rgb, t.rgb / max(t.a, 0.01), on); metalnessFactor *= 1.0 - on; roughnessFactor = mix(roughnessFactor, 0.45, on); }',
  });
  m.userData.set = (c) => { m.color.set(c.color); u.baseTone.value.set(c.color); m.metalness = c.metal; m.roughness = c.rough; m.specularIntensity = c.metal > 0 ? 1 : 0; u.grainTilt.value = c.flake; u.grainTile.value = (c.size || 0.9) * 66; u.flakeOn.value = c.flake > 0 ? 1 : 0; u.edgeTone.value.set(c.edge || c.color); u.edgeOn.value = c.edge ? 1 : 0; };
  /** A picture on the sides, under the coat: area is x, y, width, height in mm. */
  m.userData.side = (map, area) => { u.sideMap.value = map; u.sideOn.value = map ? 1 : 0; if (area) u.sideArea.value.set(...area); };
  return m;
}
/** Moulded black plastic and rubber: a fine grain that fades before it can shimmer. */
function grained(shared, { color, rough, grain = 0.2, size = 1.6, spec = 0.5, key = 'grain', least = 0, ...more }) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, specularIntensity: spec, ...more });
  // size is how far apart the pebbles stand; their shine fades into a rougher surface where they are too small to see
  return settle(m, shared, { key, least, uniforms: { grainMap: tile('grain'), grainTile: { value: size * 24 }, grainTilt: { value: grain } }, head: GRAIN, normal: '{ normal = normalize(normal + grainTilt * (viewMatrix * vec4(grainAt(vPlain, grainTile), 0.0)).xyz); roughnessFactor = min(1.0, roughnessFactor + 0.18 * grainTilt * smoothstep(0.004, 0.06, length(fwidth(vPlain)) / grainTile)); }' });
}
/** least: how much light still finds its way to a part that hangs in the truck's own shade, off the floor and the parts round it. */
const plain = (shared, { least = 0, ...o }) => settle(new THREE.MeshPhysicalMaterial(o), shared, { least });

/** Every material by name. Glass is drawn after the rest and lets the cabin show through. */
/** The flares lie flat under the lamps and take more light than Ford's pictures show: a metallic is laid on a little darker there. */
export const onFlare = (c) => { if (!c.metal) return c; const k = (h) => '#' + new THREE.Color(h).multiplyScalar(0.72).getHexString(); return { ...c, color: k(c.color), edge: k(c.edge) }; };
export function makeMaterials(shared, colour) {
  const M = {
    paint: paint(shared, colour), flare: paint(shared, onFlare(colour)),
    roof: grained(shared, { color: '#454546', rough: 0.58, grain: 0.55, size: 1.5 }),
    lowgloss: grained(shared, { color: '#0e0f11', rough: 0.30, grain: 0.1, size: 0.8, spec: 1, ior: 1.7 }),
    trim: grained(shared, { color: '#121315', rough: 0.35, grain: 0.34, size: 0.9, spec: 1, ior: 1.58 }),
    coarse: grained(shared, { color: '#1c1d1f', rough: 0.5, grain: 0.75, size: 1.5, spec: 1, ior: 1.6 }),
    grey: grained(shared, { color: '#5c5e61', rough: 0.45, grain: 0.32, size: 0.9 }),
    gloss: plain(shared, { color: '#060607', roughness: 0.12, clearcoat: 0.6, clearcoatRoughness: 0.03 }),
    mesh: grained(shared, { color: '#101011', rough: 0.5, grain: 0.3, size: 0.8 }),
    lining: plain(shared, { color: '#121314', roughness: 0.95, specularIntensity: 0.2, side: THREE.BackSide }),
    liner: grained(shared, { least: 0.16, color: '#1a1b1c', rough: 0.9, grain: 0.5, size: 1.8, spec: 0.4 }),
    dark: plain(shared, { color: '#070708', roughness: 0.95, specularIntensity: 0.25 }),
    rubber: grained(shared, { color: '#232324', rough: 0.82, grain: 0.3, size: 0.8, spec: 0.35 }),
    tread: grained(shared, { color: '#1b1b1c', rough: 0.52, grain: 0.10, size: 0.8, spec: 0.9, vertexColors: true, key: 'tread' }),
    sidewall: plain(shared, { color: '#1a1a1b', roughness: 0.40, specularIntensity: 1, ior: 1.6, vertexColors: true }),
    forged: grained(shared, { color: '#8b8988', rough: 0.33, grain: 0.05, size: 0.5, metalness: 0.9 }),
    spoke: plain(shared, { color: '#0c0c0e', roughness: 0.24, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
    ringbolt: plain(shared, { color: '#c3c4c6', roughness: 0.24, metalness: 1 }),
    letter: plain(shared, { color: '#48484a', roughness: 0.62, specularIntensity: 0.5 }),
    satin: plain(shared, { color: '#0d0d0e', roughness: 0.36, metalness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
    wheel: plain(shared, { color: '#101011', roughness: 0.2, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }),
    silver: grained(shared, { color: '#a9aaab', rough: 0.30, grain: 0.07, size: 0.5, metalness: 0.8 }),
    alloy: grained(shared, { least: 0.42, color: '#a9a8a4', rough: 0.46, grain: 0.14, size: 0.5, metalness: 0.8 }),
    cast: grained(shared, { color: '#aeafb0', rough: 0.42, grain: 0.42, size: 1.5, metalness: 0.62 }),
    inner: plain(shared, { color: '#101113', roughness: 0.3, specularIntensity: 0.8 }),
    frost: plain(shared, { color: '#b9bdc2', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 }),
clear: plain(shared, { color: '#7f858a', roughness: 0.08, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02 }),
        guide: plain(shared, { color: '#ee7a1e', roughness: 0.3, emissive: '#ff5c04', emissiveIntensity: 0.60, clearcoat: 1, clearcoatRoughness: 0.05 }),
    glow: plain(shared, { color: '#ffd9a0', roughness: 0.4, emissive: '#ffb347', emissiveIntensity: 0.95 }),
    print: plain(shared, { color: '#8d8f92', roughness: 0.6 }),
    white: plain(shared, { color: '#d8dbdd', roughness: 0.6 }),
    face: grained(shared, { color: '#25262a', rough: 0.36, grain: 0.3, size: 0.8, spec: 1, ior: 1.68 }),
    marker: plain(shared, { color: '#a9580a', roughness: 0.18, emissive: '#7a3600', emissiveIntensity: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 }),
    inred: plain(shared, { color: '#5c0808', roughness: 0.22, emissive: '#3a0202', emissiveIntensity: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }),
    steel: plain(shared, { least: 0.30, color: '#8b8d90', roughness: 0.38, metalness: 1 }),
    bolt: plain(shared, { color: '#55575a', roughness: 0.3, metalness: 0.9 }),
    chrome: plain(shared, { color: '#e8eaec', roughness: 0.06, metalness: 1 }),
    under: plain(shared, { least: 0.30, color: '#3b3c3f', roughness: 0.5, specularIntensity: 0.7 }),
    iron: plain(shared, { least: 0.24, color: '#4b4a48', roughness: 0.62, metalness: 0.4 }), rotor: plain(shared, { least: 0.2, color: '#5b5c5f', roughness: 0.42, metalness: 1 }),
    amber: plain(shared, { color: '#ff8a0c', roughness: 0.25, emissive: '#ff7a00', emissiveIntensity: 0.4, clearcoat: 1, clearcoatRoughness: 0.05 }),
    ring: plain(shared, { color: '#f0641c', roughness: 0.3, emissive: '#ff5a10', emissiveIntensity: 0.55, clearcoat: 1 }),
    red: plain(shared, { color: '#9d0a0a', roughness: 0.16, emissive: '#7a0303', emissiveIntensity: 0.35, clearcoat: 1, clearcoatRoughness: 0.03 }),
    ledoff: plain(shared, { color: '#b5101a', roughness: 0.3, emissive: '#6e0308', emissiveIntensity: 0.55, clearcoat: 1, clearcoatRoughness: 0.05 }),
    rim: plain(shared, { color: '#7c0612', roughness: 0.06, emissive: '#5a020a', emissiveIntensity: 0.42, clearcoat: 1, clearcoatRoughness: 0.02 }),
    led: plain(shared, { color: '#ff3a2a', roughness: 0.3, emissive: '#ff1408', emissiveIntensity: 0.9 }),
    lamp: plain(shared, { color: '#f4f6f8', roughness: 0.08, metalness: 1, emissive: '#e8eef6', emissiveIntensity: 0.12 }),
    lensball: plain(shared, { color: '#59636c', roughness: 0.04, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1 }),
    bulb: plain(shared, { color: '#ffffff', roughness: 0.2, emissive: '#dfe8ff', emissiveIntensity: 0.6 }),
    gold: plain(shared, { color: '#c8651e', roughness: 0.4, metalness: 0.6 }),
    fox: plain(shared, { least: 0.42, color: '#e0401c', roughness: 0.34, metalness: 0.2, clearcoat: 0.6, emissive: '#5a1206', emissiveIntensity: 0.35 }),
    blue: plain(shared, { color: '#1c3f8e', roughness: 0.4 }),
    lined: plain(shared, { color: '#2a2b2d', roughness: 0.95, specularIntensity: 0.25 }),
    seat: grained(shared, { color: '#17181a', rough: 0.7, grain: 0.45, size: 1.1 }),
  };
  // a light pipe: a glassy rod, white and milky when it is off; when it is on, its light sits in the core and its rims stay clear
  { const lit = { value: 1 }, m = new THREE.MeshPhysicalMaterial({ color: '#c4c8cc', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 });
    M.pipe = settle(m, shared, { key: 'pipe', least: 0.3, uniforms: { pipeLit: lit }, head: 'uniform float pipeLit;\n', end: '{ float face = saturate(dot(normal, normalize(vViewPosition))), core = smoothstep(0.84, 0.995, face), body = smoothstep(0.35, 0.86, face); vec3 off = outgoingLight * mix(0.55, 1.0, body) + vec3(0.12) * core; vec3 on = mix(mix(vec3(0.20, 0.09, 0.03), vec3(0.86, 0.24, 0.015), body), vec3(1.55, 0.74, 0.13), core) + outgoingLight * mix(0.6, 0.12, body); outgoingLight = mix(off, on, pipeLit); }' });
    M.pipe.userData.lit = (on) => { lit.value = on ? 1 : 0; M.glow.emissiveIntensity = on ? 0.95 : 0; M.glow.color.set(on ? '#ffd9a0' : '#d8dadd'); M.marker.emissive.set('#ff6a00'); M.marker.emissiveIntensity = on ? 0.5 : 0.04; };
    M.pipe.userData.lit(true); }
  // a lamp's mirror: it stands deep in its housing, so what it throws back is the outside only where it looks out of the window, and black walls elsewhere
  M.mirror = settle(new THREE.MeshPhysicalMaterial({ color: '#eef1f4', roughness: 0.05, metalness: 1 }), shared, { key: 'mirror', least: 0.4, end: '{ vec3 r = transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition), normal), viewMatrix); float out1 = smoothstep(0.50, 0.93, -r.x); outgoingLight = outgoingLight * mix(0.05, 1.0, out1) + vec3(0.012, 0.013, 0.015); }' });
  const glass = (color, opacity) => settle(new THREE.MeshPhysicalMaterial({ color, roughness: 0.02, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, specularIntensity: 1, ior: 1.52, clearcoat: 0 }), shared, { key: 'glass', end: '{ float f = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b); vec3 spec = totalSpecular; float s = clamp(max(max(spec.r, spec.g), spec.b), 0.0, 1.0); diffuseColor.a = clamp(opacity + s * (1.0 - opacity), 0.0, 1.0); outgoingLight = (outgoingLight - spec) + spec / max(diffuseColor.a, 0.05); }' });
  M.glass = glass('#141d1a', 0.44); M.tint = glass('#17191a', 0.80); M.lens = glass('#dfe6ea', 0.10); M.redlens = glass('#1c0202', 0.38);
  for (const [k, m] of Object.entries(M)) if (!m.name) m.name = k;
  // thin sheets that can be seen from behind are drawn from both sides; painted panels have linings of their own
  for (const k of ['dark', 'gloss', 'under', 'steel', 'silver', 'mesh', 'lined', 'seat', 'grey', 'trim', 'face', 'rotor', 'coarse', 'cast', 'alloy']) if (M[k]) M[k].side = THREE.DoubleSide;
  return M;
}
