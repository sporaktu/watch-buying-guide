// The Cyclops: the date lens on the crystal, and what it does to what is seen through it. The method is the one the Datejust 36
// in this collection uses; the lens, its outline and its power are this watch's.
//
// The kit has no refraction, so a lens drawn as clear plastic would magnify nothing. Here it is worked out instead: the
// Cyclops is a thin lens at C = (lensX, 0, glassTop) of focal length lensF. A point P that lies d below it is seen at
//   P' = C + (P - C) / (1 - d / f)
// where d counts the sapphire as thinner than it is, by its refractive index, as the eye does looking into it. So the date is
// seen 1.7 times as large, the dial's surface 1.54 times and the hands, nearer, less, and everything shifts against everything
// else as the watch turns. Seen aslant, a thin lens would push the date out of its outline sooner than the real, domed one does,
// so its image lies only lensDeep of that deep.
//
// Each mesh of the parts named in `see` is drawn twice by its own material:
//   outside  not where the line from the eye to it passes through the lens, and lifted by LIFT, as everything under a flat
//            sapphire looks nearer than it is. Without that the date beside the lens lay deeper than the date in it, and
//            from the side both were seen at once;
//   inside   only there, with its corners moved to P'.
// Either way a corner is then slid along the line of sight back to the height it came from, so the depth buffer still puts
// the hands over the dial and the dial over the date.
// The inside copy is a child of the mesh it copies, so it turns with a hand and hides with whatever hides it. Its name must
// not say lens, glass or crystal: the flat dial (../../flat.js) leaves out every mesh that does. The flat dial also draws
// each hand once and then turns the picture, so for its camera (the orthographic one) the hands are left whole.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';
import { calm } from './finish.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  const GLASS = D.glassTop - D.glassUnder, INDEX = D.glassIndex;   // as lensDepth() in dims.js
  const LIFT = GLASS - GLASS / INDEX;   // the rehaut's foot is lifted with the dial, its top edge, at the crystal, not at all
  const LAP = 0.02;      // the two halves overlap by this much, so no hairline of page shows between them
  const CORNER = size.own('lens', 'CORNER', 0.16);   // [R] the soft corner where the round is cut off flat
  const R = D.lensHalfX;
  // Seen all but square on, the image may lie deeper than lensDeep: { deep, from, to }: that share up to a slant of `from` (the tangent of the angle),
  // lensDeep from `to` on. The 41 and the 36 have none.
  const NEAR = size.own('lens', 'NEAR', null);
  const RIMLIGHT = size.own('lens', 'RIMLIGHT', null);     // the pale line round the lens, for a size where it is drawn: [how far in, how much it covers] from the edge on

  /** How far (x, y), measured from the lens centre, lies outside the outline (negative inside). As in the shader. */
  function lensEdge(x, y) {
    const p = Math.hypot(x, y) - R + CORNER, q = Math.abs(y) - D.lensHalfY + CORNER;
    return Math.min(Math.max(p, q), 0) + Math.hypot(Math.max(p, 0), Math.max(q, 0)) - CORNER;
  }

  const f1 = (v) => v.toFixed(5);
  const HEAD = `
uniform mat4 uLensToWatch;
varying vec3 vLensP;
varying vec3 vLensE;
`;
  const FRAG_HEAD = `${HEAD}
uniform float uLensOff;
`;
  const VERT_HEAD = `${HEAD}
uniform mat4 uLensFromWatch;
`;
  const vert = (inside, wall) => `
{
  vec4 lensW = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    lensW = instanceMatrix * lensW;
  #endif
  vec3 lensP = ( uLensToWatch * modelMatrix * lensW ).xyz;
  vec3 lensE = ( uLensToWatch * vec4( cameraPosition, 1.0 ) ).xyz;
  ${inside ? `
    vec3 lensC = vec3( ${f1(D.lensX)}, 0.0, ${f1(D.glassTop)} );
    float lensD = lensC.z - lensP.z;
    lensD = lensD < ${f1(GLASS)} ? lensD / ${f1(INDEX)} : lensD - ${f1(GLASS - GLASS / INDEX)};
    vec3 lensQ = lensC + vec3( lensP.xy - lensC.xy, - lensD * ${NEAR ? `mix( ${f1(NEAR.deep)}, ${f1(D.lensDeep)}, smoothstep( ${f1(NEAR.from)}, ${f1(NEAR.to)}, length( lensE.xy - lensC.xy ) / max( lensE.z - lensC.z, 0.01 ) ) )` : f1(D.lensDeep)} ) / ( 1.0 - lensD / ${f1(D.lensF)} );
    ` : `
    float lensUp = ${f1(LIFT)} * smoothstep( ${f1(D.glassTop)}, ${f1(D.glassTop + 15)}, lensE.z );
    ${wall ? `lensUp *= clamp( ( ${f1(D.rehautZ)} - lensP.z ) / ${f1(D.rehautZ - D.dialZ)}, 0.0, 1.0 );` : ''}
    vec3 lensQ = lensP + vec3( 0.0, 0.0, lensUp );
    `}
  ${inside ? '{' : `if ( lensE.z > ${f1(D.glassTop)} ) {`}
    lensP = lensE + ( lensQ - lensE ) * ( lensP.z - lensE.z ) / min( lensQ.z - lensE.z, -0.01 );
    gl_Position = projectionMatrix * viewMatrix * uLensFromWatch * vec4( lensP, 1.0 );
  }
  vLensP = lensP;
  vLensE = lensE;
}
`;
  // At the very end of the shader: a pixel thrown away earlier would leave its neighbours without the texture steps they are
  // shaded from, and a dotted black line round the lens.
  const frag = (inside) => `
  bool lensIn = false;
  if ( uLensOff < 0.5 && vLensE.z > ${f1(D.glassTop + 0.01)} ) {
    vec3 lensQ = vLensE + ( vLensP - vLensE ) * ( ${f1(D.glassTop)} - vLensE.z ) / ( vLensP.z - vLensE.z );
    vec2 q = vec2( abs( lensQ.x - ${f1(D.lensX)} ), abs( lensQ.y ) );
    vec2 e = vec2( length( q ) - ${f1(R)}, q.y - ${f1(D.lensHalfY)} ) + ${f1(CORNER)};
    lensIn = min( max( e.x, e.y ), 0.0 ) + length( max( e, 0.0 ) ) < ${f1(CORNER + (inside ? LAP : 0))};
  }
  if ( ${inside ? '! lensIn' : 'lensIn'} ) discard;
}
`;

  /** A copy of a material that draws only inside the lens, or only outside it. */
  function through(m, inside, shared, wall) {
    const c = m.clone();
    c.userData = m.userData;   // the same object, so a lume tag put on later still counts
    const before = m.onBeforeCompile, key = m.customProgramCacheKey(), gain = inside && m.userData.lensGain;     // lensGain: how much brighter it is seen in the lens
    c.onBeforeCompile = (s, renderer) => {
      before.call(c, s, renderer);
      Object.assign(s.uniforms, shared);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\n${vert(inside, wall)}`);
      if (gain) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight *= ${f1(gain)};\n#include <opaque_fragment>`);
      const body = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_HEAD}`);
      s.fragmentShader = body.slice(0, body.lastIndexOf('}')) + frag(inside);   // in place of main's last brace
    };
    c.customProgramCacheKey = () => `${key}|dj41 lens ${D.lensX} ${inside ? 'in' : wall ? 'wall' : 'out'}${gain ? ` ${gain}` : ''}`;
    return c;
  }

  /**
   * Splits every mesh of the groups in `see` into what is seen beside the lens and what is seen through it, and builds the
   * lens itself. `watch` is the group all parts are in. Call it when every part is built: a part must not change a mesh's
   * material afterwards (moving, turning and hiding a mesh are fine). Meshes with userData.noLens are left as they are,
   * meshes that lie wholly on the watch's left are only lifted, and a mesh with userData.plainBeside (a colour) loses its
   * picture beside the lens and keeps it inside.
   */
  function buildLens({ M, F, watch, see }) {
    const group = new THREE.Group();
    group.name = 'cyclops';
    const shared = { uLensToWatch: { value: new THREE.Matrix4() }, uLensFromWatch: { value: new THREE.Matrix4() }, uLensOff: { value: 0 } };
    const forHands = { ...shared, uLensOff: { value: 0 } };
    const place = () => {
      shared.uLensFromWatch.value.copy(watch.matrixWorld);
      shared.uLensToWatch.value.copy(watch.matrixWorld).invert();
    };
    const tick = (date, dt, camera) => {
      watch.updateWorldMatrix(true, false); place();
      forHands.uLensOff.value = camera && camera.isOrthographicCamera ? 1 : 0;
    };
    const caches = new Map([[shared, new Map()], [forHands, new Map()]]), box = new THREE.Box3(), list = [];
    const pair = (m, wall, uniforms) => {
      const cache = caches.get(uniforms);
      if (!cache.has(m)) cache.set(m, [through(m, false, uniforms, wall), through(m, true, uniforms, wall)]);
      return cache.get(m);
    };
    watch.updateMatrixWorld(true);
    for (const part of see) {
      part.traverse((o) => {
        if (!o.isMesh || o.userData.noLens) return;
        const turns = o.parent && part.name === 'hands';
        list.push([o, part.name === 'hands' ? forHands : shared, turns || box.setFromObject(o).max.x >= D.lensX - 2.2 * D.lensHalfX]);
      });
    }
    for (const [o, uniforms, seen] of list) {
      const mats = [].concat(o.material), many = Array.isArray(o.material), wall = o.name === 'rehaut';
      const out = mats.map(m => pair(m, wall, uniforms)[0]), inn = mats.map(m => pair(m, wall, uniforms)[1]);
      // The figures are drawn through the lens only: from a steep angle a second, small piece of them showed beside it.
      if (o.userData.plainBeside) for (const m of out) { m.map = null; m.color.set(o.userData.plainBeside); }
      o.userData.plain = o.material;      // what it wears without a lens over it: for the watch taken apart (apart.js)
      o.material = many ? out : out[0];
      o.onBeforeRender = place;   // the watch may have been turned since the tick
      if (!seen) continue;
      let copy;
      if (o.isInstancedMesh) { copy = new THREE.InstancedMesh(o.geometry, many ? inn : inn[0], o.count); copy.instanceMatrix = o.instanceMatrix; copy.instanceColor = o.instanceColor; }
      else copy = new THREE.Mesh(o.geometry, many ? inn : inn[0]);
      copy.name = `${o.name || 'part'}, magnified`;
      copy.receiveShadow = o.receiveShadow;
      copy.castShadow = false;
      copy.renderOrder = o.renderOrder;
      copy.frustumCulled = false;
      copy.raycast = () => {};
      copy.onBeforeRender = place;
      o.add(copy);
    }
    tick();

    // The lens itself: a plano-convex piece of sapphire with straight sides 12 and 6 and bowed ends, as three additive skins.
    const outline = (inset, n = 128) => {
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = 2 * Math.PI * i / n, c = Math.cos(a), s = Math.sin(a);
        let lo = 0, hi = 6;
        for (let k = 0; k < 30; k++) { const r = (lo + hi) / 2; if (lensEdge(r * c, r * s) < -inset) lo = r; else hi = r; }
        pts.push([lo * c, lo * s]);
      }
      return pts;
    };
    // The dome falls from lensRise in the middle to the top of the upright side at the round ends [R, side view].
    const N = 144, wall = outline(0, N), lip = outline(0.1, N), z0 = D.glassTop, RD = (R * R) / (2 * (D.lensRise - D.lensWall));
    const dome = (x, y) => z0 + D.lensRise - (x * x + y * y) / (2 * RD);
    const skin = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; group.add(m); return m; };
    const top = M.crystal.clone();
    top.specularIntensity = 0.32; top.specularColor.setRGB(1, 1, 1);
    top.envMap = F.lensRoom; top.envMapIntensity = 1;
    calm(top, 1, ' lens');
    // Its ground edge shows as a pale line all round [R]: a bevel that sends back more of the room than a clear face does.
    const edge = M.crystal.clone();
    edge.color.set(0x3c4c66); edge.specularIntensity = 0.6; edge.roughness = 0.4; edge.specularColor.setRGB(1, 1, 1);
    const none = (i, j, o) => { o[0] = i / N; o[1] = j; };
    const put = (o, x, y, z) => { o[0] = D.lensX + x; o[1] = y; o[2] = z; };
    const between = (i, v) => [lip[i][0] + (wall[i][0] - lip[i][0]) * v, lip[i][1] + (wall[i][1] - lip[i][1]) * v];
    skin(gridGeo(N, 15, (i, j, o) => { const x = lip[i][0] * j / 14, y = lip[i][1] * j / 14; put(o, x, y, dome(x, y)); }, none, { closedI: true, flip: true }), top, 'crystal lens, top');
    skin(gridGeo(N, 3, (i, j, o) => { const [x, y] = between(i, j / 2); put(o, x, y, dome(...lip[i]) - 0.05 * j); }, none, { closedI: true, flip: true }), edge, 'crystal lens, ground edge');
    // What the lens takes away. Its skins can only add light, and on a white dial that shows nothing: on F it is drawn by a thin grey
    // line at its edge and a faint grey over its upper half. A veil of black, thicker there, does that. A stated trick.
    const veil = [[0, 0.34], [0.05, 0.3], [0.13, 0.1], [0.3, 0.045], [0.9, 0.012], [1.8, 0], [2.7, 0]], vp = [], vc = [], vi = [];
    veil.forEach(([inset, a], k) => outline(inset, N).forEach(([x, y]) => {
      vp.push(D.lensX + x, y, (k ? dome(x, y) : dome(...lip[0]) - 0.1) - 0.02);
      const up = Math.min(1, Math.max(0, (y / D.lensHalfY + 0.15) / 0.8));
      vc.push(0, 0, 0, a + 0.055 * up * up * (3 - 2 * up));
    }));
    for (let k = 0; k + 1 < veil.length; k++) for (let i = 0; i < N; i++) { const p = k * N + i, q = k * N + (i + 1) % N; vi.push(p, q, p + N, q, q + N, p + N); }
    const vg = new THREE.BufferGeometry();
    vg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); vg.setAttribute('color', new THREE.Float32BufferAttribute(vc, 4)); vg.setIndex(vi);
    skin(vg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }), 'crystal lens, veil');
    if (RIMLIGHT) {
      const rp = [], rc = [], ri = [];
      RIMLIGHT.forEach(([inset, a], k) => { outline(inset, N).forEach(([x, y]) => { rp.push(D.lensX + x, y, dome(...lip[0]) + 0.01); rc.push(1, 1, 1, a); });
        if (k) for (let i = 0; i < N; i++) { const p = (k - 1) * N + i, q = (k - 1) * N + (i + 1) % N; ri.push(p, q, p + N, q, q + N, p + N); } });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(rc, 4)); g.setIndex(ri); g.computeVertexNormals();
      skin(g, new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 1, metalness: 0, vertexColors: true, transparent: true, depthWrite: false }), 'crystal lens, pale line');
    }
    skin(gridGeo(N, 2, (i, j, o) => { put(o, ...wall[i], j ? z0 : dome(...lip[i]) - 0.1); }, none, { closedI: true, flip: true }), M.crystal, 'crystal lens, side');
    group.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.renderOrder = 5; } });

    return { group, tick, split: list.length };
  }

  return { lensEdge, buildLens };
};
