// What the Cyclops does to what is seen through it. The lens itself, its edge and its shade are in crystal.js.
//
// The kit has no refraction, so the lens drawn there would magnify nothing. Here it is worked out: the date, the dial and
// the hands are made at their real size, and each of their meshes is drawn twice by its own material:
//   beside   everywhere but where the line from the eye to it passes through the lens, where it really is;
//   inside   only there, enlarged about the lens's middle and shifted as the eye moves.
// So the large date is seen through the lens and nowhere else. Beside it stands the small real window, and from about 35
// degrees the lens shows plain white dial, as in the photographs of the real watch.
//
// The lens is a thin one of focal length FOCUS in the plane of the Cyclops's rim. What lies d below that plane is enlarged
// 1 / (1 - d / FOCUS) times, so the date more than the dial's surface and the dial more than a hand; its image lies DEEP
// times as deep as a thin lens would put it, which is what makes it leave the outline as the watch turns.
// STATED TRICKS. The dial and hands already stand at the height they appear to have through the sapphire (dims.js), so
// nothing is lifted here. How large the image looks does not depend on how near the eye is, only on the heights.
//
// Each corner keeps its own height and only moves sideways, to where the line from the eye to its image crosses that height:
// so the depth buffer still puts the hands over the dial and the dial over the date. An inside copy is a child of the mesh
// it copies, so it turns with its hand and hides with it. Its name must not say lens, glass or crystal: the flat dial
// (../../flat.js) leaves out every mesh that does. That dial draws each hand once and then turns the picture, so for its
// camera, the only orthographic one, the hands are left whole.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { RIM_Z, IN_LENS } from './crystal.js';

// NOT IN DIMS: the lens's strength. On ablog-226570-hands-on-06.jpg the small "28" beside the lens is 2.19 wide, set to scale
// by the round markers; the maker's front shows 4.07 through it. With its height, 1.27 for 2.18, that is 1.8 times.
const FOCUS = 9.15;
// NOT IN DIMS: how deep the image lies, measured on four photographs taken 15 to 24 degrees off (mono-226570-polar-hands-on-1,
// -4, -6 and ablog-226570-hands-on-04): as the lens slides one way over the dial, the figures slide 1.4 times as far the other
// way and the window's edges 1.1 times.
const DEEP = 1.14;
// Estimate: further off, the shift grows less, as light bends more on entering the sapphire. No untouched picture shows it.
const EASE = 0.35;
const SEEN = 8;        // up to 60 degrees off, and from any distance, the lens never shows what lies further than this from its middle
const FRONT = 168;     // the eye's height in the stage's front view, where the date must stand as the maker's picture has it

const zoom = (z) => 1 / (1 - (RIM_Z - z) / FOCUS);
/** How far a point at the height z is drawn towards the eye's own place over the lens (0: stays, 1: right under the eye). */
function drift(z, [x, y, h]) {
  const t2 = ((x - D.lensX) ** 2 + y * y) / (h - RIM_Z) ** 2, image = RIM_Z - (RIM_Z - z) * zoom(z) * DEEP / (1 + EASE * t2);
  return (z - image) / (h - image);
}
/** The real place of what the front view shows through the lens at (x, y), for something at the height z. */
export function behind(x, y, z) {
  const m = zoom(z);
  return [D.lensX + (x - D.lensX + D.lensX * drift(z, [0, 0, FRONT])) / m, y / m];
}

const f1 = (v) => v.toFixed(5);
const HEAD = `
uniform mat4 uToWatch;
varying vec3 vSeenP;
varying vec3 vSeenE;
`;
const vertex = (inside) => `
{
  vec3 p = ( uToWatch * modelMatrix * vec4( transformed, 1.0 ) ).xyz, e = ( uToWatch * vec4( cameraPosition, 1.0 ) ).xyz;
  ${inside ? `
  vec2 c = vec2( ${f1(D.lensX)}, 0.0 ), t = ( e.xy - c ) / max( e.z - ${f1(RIM_Z)}, 0.01 );
  float d = ${f1(RIM_Z)} - p.z, m = 1.0 / ( 1.0 - d / ${f1(FOCUS)} ), image = ${f1(RIM_Z)} - d * m * ${f1(DEEP)} / ( 1.0 + ${f1(EASE)} * dot( t, t ) );
  p.xy = c + m * ( p.xy - c ) + ( e.xy - c ) * ( p.z - image ) / max( e.z - image, 0.01 );
  gl_Position = projectionMatrix * viewMatrix * uFromWatch * vec4( p, 1.0 );` : ''}
  vSeenP = p;
  vSeenE = e;
}
`;
// Thrown away at the very end of the shader: earlier, a pixel would leave its neighbours without the texture steps they are
// shaded from, and draw a dotted line round the lens. The halves overlap by a hair, so that no gap shows between them.
const fragment = (inside) => `
  if ( ${inside ? 'uWhole > 0.5 || ! inLens( vSeenP, vSeenE, 0.01 )' : 'uWhole < 0.5 && inLens( vSeenP, vSeenE, 0.0 )'} ) discard;
}
`;

/** A copy of a material that draws only inside the lens, or only beside it. */
function through(m, inside, uniforms) {
  const c = m.clone(), before = m.onBeforeCompile, key = m.customProgramCacheKey();   // clone() leaves these two behind
  c.userData = m.userData;
  c.onBeforeCompile = (sh, renderer) => {
    before.call(c, sh, renderer);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}uniform mat4 uFromWatch;`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${vertex(inside)}`);
    const body = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}uniform float uWhole;\n${IN_LENS}`);
    sh.fragmentShader = body.slice(0, body.lastIndexOf('}')) + fragment(inside);   // in place of main's last brace
  };
  c.customProgramCacheKey = () => `${key}|explorer-ii-226570 ${inside ? 'inside' : 'beside'} the lens`;
  return c;
}

/**
 * A mesh's geometry without the triangles the lens can never show, on the same corners; null if none is left. `turns`: it is
 * a hand's, so only what lies near the hand's axis is sure never to come under the lens. A small still mesh is kept whole:
 * the plate must fill the lens from the flattest angles too. boundingBox is that of what is left.
 */
function within(o, turns) {
  const g = o.geometry, p = g.attributes.position, index = g.index, n = index ? index.count : p.count;
  const kept = [], box = new THREE.Box3(), one = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    const at = [i, i + 1, i + 2].map(k => index ? index.getX(k) : k);
    let far = 0;
    one.makeEmpty();
    for (const k of at) { v.fromBufferAttribute(p, k); far = Math.max(far, Math.hypot(v.x, v.y)); one.expandByPoint(v); }
    const x = o.position.x - D.lensX, aside = Math.hypot(Math.max(one.min.x + x, 0, -one.max.x - x), Math.max(one.min.y, 0, -one.max.y));
    if (turns ? far > D.lensX - SEEN : n < 3000 || aside < SEEN) { kept.push(...at); box.union(one); }
  }
  if (!kept.length) return null;
  const cut = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) cut.setAttribute(name, a);
  cut.setIndex(kept);
  cut.boundingBox = box;
  return cut;
}

/**
 * Splits the meshes of the dial and the hands into what is seen beside the lens and what is seen through it. `watch` is the
 * group all parts are in. Call it when both are built: neither may change a mesh's material afterwards (moving, turning and
 * hiding a mesh are fine). userData.lens on a mesh: 'none' leaves it alone, 'beside' gives it no copy inside. The copies cast
 * no shadow: a hand's shadow on the dial is the one the hand itself throws.
 * tick(camera) runs every frame, after the hands have moved. A hand's copy is drawn only while the hand can be seen inside.
 */
export function buildLens({ watch, dial, hands, report }) {
  const uToWatch = { value: new THREE.Matrix4() }, uFromWatch = { value: new THREE.Matrix4() }, whole = { value: 0 };
  const place = () => { uFromWatch.value.copy(watch.matrixWorld); uToWatch.value.copy(watch.matrixWorld).invert(); };
  const copies = [];     // [copy, the box of what it draws, in the hand's own axes]
  let triangles = 0;
  for (const part of [dial, hands]) {
    if (!part) continue;
    const uniforms = { uToWatch, uFromWatch, uWhole: part === hands ? whole : { value: 0 } }, made = new Map(), list = [];
    const split = (m) => { if (!made.has(m)) made.set(m, [through(m, false, uniforms), through(m, true, uniforms)]); return made.get(m); };
    part.traverse(o => { if (o.isMesh && o.userData.lens !== 'none') list.push(o); });
    for (const o of list) {
      const [beside, inside] = split(o.material), seen = o.userData.lens !== 'beside' && within(o, part === hands);
      o.material = beside;
      o.onBeforeRender = place;   // the watch may have been turned since the tick
      if (!seen) continue;
      const copy = new THREE.Mesh(seen, inside);
      copy.castShadow = false;
      copy.name = `${o.name}, enlarged`;
      copy.receiveShadow = o.receiveShadow;
      copy.renderOrder = o.renderOrder;
      copy.frustumCulled = false;     // it is drawn away from where its box says
      copy.raycast = () => {};        // and is not there to be touched
      copy.onBeforeRender = place;
      o.add(copy);
      triangles += seen.index.count / 3;
      if (part === hands) copies.push([copy, seen.boundingBox]);
    }
  }

  const eye = new THREE.Vector3(), spot = new THREE.Vector3(), toHand = new THREE.Matrix4(), reach = Math.hypot(D.lensHalfX, 0.5);
  const tick = (camera) => {
    watch.updateWorldMatrix(true, false); place();
    whole.value = camera && camera.isOrthographicCamera ? 1 : 0;
    if (!camera) return;
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(uToWatch.value);
    for (const [copy, box] of copies) {
      copy.visible = false;
      if (whole.value || eye.z < RIM_Z + 0.01) continue;
      // The round patch of the plane z that the lens shows, against the hand's own box, at the hand's top and foot.
      copy.parent.updateWorldMatrix(true, false);
      toHand.copy(copy.parent.matrixWorld).invert().multiply(watch.matrixWorld);
      for (const z of [box.min.z, box.max.z]) {
        const m = zoom(z), k = drift(z, eye.toArray()) + (RIM_Z - z) / (eye.z - RIM_Z), r = reach * (eye.z - z) / (eye.z - RIM_Z) / m;
        spot.set(D.lensX - (eye.x - D.lensX) * k / m, -eye.y * k / m, z).applyMatrix4(toHand);
        const x = Math.max(box.min.x - spot.x, 0, spot.x - box.max.x), y = Math.max(box.min.y - spot.y, 0, spot.y - box.max.y);
        if (Math.hypot(x, y) < r) { copy.visible = true; break; }
      }
    }
    report.lens.drawn = report.lens.dial + copies.filter(([c]) => c.visible).length;
  };
  let onDial = 0;
  if (dial) dial.traverse(o => { if (/, enlarged$/.test(o.name)) onDial++; });
  report.lens = { date: +zoom(D.dialZ - 0.26).toFixed(3), dialFace: +zoom(D.dialZ).toFixed(3), dial: onDial, hands: copies.length, triangles, drawn: onDial };
  return { tick };
}
