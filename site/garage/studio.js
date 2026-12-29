// The studio, lit as Ford's own turntable pictures are: the lamps stay with the camera and the truck turns under them. Behind the truck a
// white wall, over it a wide soft box, and on the camera's side a dark room with one long lamp high up. That lamp is what draws the line along
// the doors: above the line the paint shows light, below it the clear colour. The room is drawn once into a reflection map; the materials then
// work out where on its walls each reflection lands (see materials.js), so the line runs along the body instead of sliding off to infinity.
import * as THREE from '../watch3d/vendor/three.module.js';

export const ROOM = { mid: [1560, 0], x: [-7000, 7000], y: [-435, 4300], z: [-5600, 5600], from: [0, 700, 0] };   // mm, about the truck's middle; +z is the camera's side; the floor is the ground under the tires

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A flat piece of wall whose brightness is a formula of the place on it (0..1 both ways). */
function wall(w, h, nu, nv, tone) {
  const g = new THREE.PlaneGeometry(w, h, nu, nv), p = g.attributes.uv, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const t = tone(p.getX(i), p.getY(i)); for (let k = 0; k < 3; k++) c[i * 3 + k] = Array.isArray(t) ? t[k] : t; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
}
const LOOKS = {
  // a white cove behind, as in Ford's own pictures
  light: { back: 1.6, backTop: 0.12, near: 0.035, floor: [0.05, 0.50], ends: 0.10, sides: 0.36, ceiling: 0.10, fill: [2.8, 0.16, 2.6, 0.05], top: 0.78, line: 0.9, tube: 22, strip: 1.2, ground: [0.815, 0.823, 0.835], shade: 0.80, exposure: 1.0 },
  // a black studio: the same lamps, nothing behind
  dark: { back: 0.035, backTop: 0.01, near: 0.006, floor: [0.012, 0.03], ends: 0.012, sides: 0.035, ceiling: 0.012, fill: [2.8, 0.03, 2.6, 0.02], top: 1.2, line: 1.0, tube: 26, strip: 1.7, ground: [0.030, 0.032, 0.037], shade: 0.92, exposure: 1.0 },
};
/** The tone curve. The kit's own takes away the faint shine every dark surface has, which leaves tires and black plastic without form, and it
 *  holds a colour's hue however bright it gets. A camera does not: each colour fills up by itself, which is why a lit blue flank goes to cyan. */
const CURVE = 'vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; const float s = 0.25; return mix(color, s + (1.0 - s) * (1.0 - exp(-(color - s) / (1.0 - s))), step(s, color)); }';
export function toneCurve(renderer) {
  const plain = 'vec3 CustomToneMapping( vec3 color ) { return color; }', c = THREE.ShaderChunk.tonemapping_pars_fragment;
  if (c.includes(plain)) THREE.ShaderChunk.tonemapping_pars_fragment = c.replace(plain, CURVE); else if (!c.includes(CURVE)) throw new Error('three.js has changed: its tone curves');
  renderer.toneMapping = THREE.CustomToneMapping;
}
export const lookOf = (name) => LOOKS[name] || LOOKS.light;

function buildRoom(L) {
  const S = new THREE.Scene(), [x0, x1] = ROOM.x, [y0, y1] = ROOM.y, [z0, z1] = ROOM.z, W = x1 - x0, H = y1 - y0, D = z1 - z0, cy = (y0 + y1) / 2, mix = (a, b, t) => a + (b - a) * t;
  const put = (m, x, y, z, rx = 0, ry = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0); S.add(m); };
  put(wall(W, D, 24, 40, (u, v) => mix(L.floor[0], L.floor[1], smooth(0.42, 0.95, v))), 0, y0, 0, -Math.PI / 2);                 // v runs from the camera to the back
  put(wall(W, D, 4, 30, (u, v) => mix(L.ceiling * 2.2, L.ceiling, smooth(0, 0.5, v))), 0, y1, 0, Math.PI / 2);
  put(wall(W, H, 4, 40, (u, v) => mix(L.back, L.backTop, smooth(0.46, 0.80, v))), 0, cy, z0);
  put(wall(W, H, 4, 40, (u, v) => L.near * (0.6 + 0.8 * v)), 0, cy, z1, 0, Math.PI);
  for (const s of [-1, 1]) put(wall(D, H, 40, 40, (u, v) => { const b = s > 0 ? u : 1 - u; return mix(L.near, L.ends + 0.55 * L.sides * smooth(0.45, 1, b), smooth(0.2, 0.7, b)) * (0.6 + 0.4 * v); }), s * x1, cy, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2);
  // the lamps: edges fall off over a hand's breadth, so that a reflection's edge is clean and not a stair
  const soft = (e, f, g = f) => (u, v) => smooth(0, e, Math.min(u, 1 - u)) * smooth(0, f, v) * smooth(0, g, 1 - v);
  const lamp = (w, h, k, s) => { const m = wall(w, h, 80, 60, (u, v) => k * s(u, v)); m.material.transparent = true; m.material.blending = THREE.AdditiveBlending; m.material.depthWrite = false; return m; };
  put(lamp(9800, 5200, L.top, soft(0.10, 0.16)), 0, y1 - 30, -700, Math.PI / 2);                                                   // over the truck
  put(lamp(13600, 2100, L.line, soft(0.03, 0.022, 0.6)), 0, 3260, z1 - 40, 0, Math.PI);                                             // the long lamp on the camera's side: its lower edge is the line along the doors
  put(lamp(12600, 170, L.tube, soft(0.04, 0.30)), 0, 2330, z1 - 60, 0, Math.PI);                                                     // a bright tube along that edge, and one over the back of the truck: the
  put(lamp(12600, 120, L.tube, soft(0.04, 0.35)), 0, y1 - 60, -3700, Math.PI / 2);                                                   // two thin lines that run down the flank and across the hood
  for (const s of [-1, 1]) put(lamp(1500, 3000, L.strip, soft(0.2, 0.12)), s * (x1 - 40), 2000, -1500, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2);   // a tall lamp at each end, a little behind
  return S;
}
/** The room as a reflection map. */
export function makeRoom(renderer, size, look) {
  const S = buildRoom(lookOf(look)), P = new THREE.PMREMGenerator(renderer), was = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  const rt = P.fromScene(S, 0, 100, 40000, { size, position: new THREE.Vector3(...ROOM.from) });
  renderer.toneMapping = was; P.dispose(); S.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt;
}
/** The floor: the page's own ground colour, darkened where the truck keeps the light off it. `shade` is the picture of that (baked.js). */
export function makeGround(look, shade) {
  const L = lookOf(look), m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { map: { value: shade.floor }, box: { value: new THREE.Vector4(shade.ground[0], shade.ground[2], shade.ground[3] - shade.ground[0], shade.ground[5] - shade.ground[2]) }, k: { value: L.shade }, tone: { value: new THREE.Vector3(...(look === 'dark' ? [0, 0, 0.002] : [0.10, 0.105, 0.115])) } },
    vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform vec4 box; uniform float k; uniform vec3 tone; varying vec2 p; void main() { vec2 q = (p - box.xy) / box.zw; vec2 e = smoothstep(vec2(0.0), vec2(0.22), q) * smoothstep(vec2(0.0), vec2(0.22), 1.0 - q); float a = pow(1.0 - texture2D(map, q).r, 1.35) * e.x * e.y; gl_FragColor = vec4(tone, k * a); }',
  });
  const g = new THREE.BufferGeometry(), [x0, , z0, x1, , z1] = shade.ground, y = ROOM.y[0];
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const o = new THREE.Mesh(g, m); o.name = 'ground'; o.renderOrder = -1; return o;
}
