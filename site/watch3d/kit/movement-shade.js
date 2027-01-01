// The shade inside a movement seen through a glass back: under the rotor and beside its edge, down the walls of the bridges, in the wells and
// openings, and along the foot of the case back's own ring. The stage's shadow lamp stands before the dial, so nothing behind it ever throws a
// shadow; and polished metal shows what it mirrors, not how far down it lies. Without this a movement with its true depth still looks printed.
//
// Two small maps are drawn from the shapes themselves, once, by the processor (no canvas: node can check them):
//   the still parts   how high the works stand over each point, softened twice (for the near seams and for the wide ones);
//   the rotor         where it covers, softened twice, and how high its underside is there. It is turned with the rotor, so the shade goes round
//                     with it, at no cost but the turn.
// A point is then dimmed by how far what is round it stands over it, by the rotor over it (sharply when the gap is small, softly when it is wide)
// and by the shadow the rotor throws away from the lamp behind the watch. Three lookups a pixel and no draw calls.
import * as THREE from '../vendor/three.module.js';

const N = 256;                    // pixels across each map
const NEAR = 0.13, FAR = 0.48;    // mm: how wide each softening is
const WIDE = 0.75;                // and the wide one of the rotor, which stands higher over what it covers
const LAMP = new THREE.Vector3(-45, 45, -95).normalize();   // toward the stage's lamp behind the watch (kit/stage.js, makeLamps)

/** The highest face over each pixel of a square `span` mm wide about the axis of `frame`, from the meshes' own triangles, and the lowest. */
function heights(meshes, frame, span, empty) {
  const high = new Float32Array(N * N).fill(empty), low = new Float32Array(N * N).fill(Infinity), v = new THREE.Vector3(), m = new THREE.Matrix4(), one = new THREE.Matrix4();
  const inv = new THREE.Matrix4().copy(frame.matrixWorld).invert(), k = N / span, c = new Float64Array(9);
  for (const o of meshes) {
    const p = o.geometry.getAttribute('position'), x = o.geometry.index, n = x ? x.count : p.count;
    for (let copy = 0; copy < (o.isInstancedMesh ? o.count : 1); copy++) {
      m.multiplyMatrices(inv, o.matrixWorld);
      if (o.isInstancedMesh) { o.getMatrixAt(copy, one); m.multiply(one); }
      for (let t = 0; t + 2 < n; t += 3) {
        for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, x ? x.getX(t + j) : t + j).applyMatrix4(m); c[3 * j] = v.x * k + N / 2 - 0.5; c[3 * j + 1] = v.y * k + N / 2 - 0.5; c[3 * j + 2] = v.z; }
        const d = (c[3] - c[0]) * (c[7] - c[1]) - (c[6] - c[0]) * (c[4] - c[1]);
        if (Math.abs(d) < 1e-9) continue;                        // a wall, seen from above
        const x0 = Math.max(0, Math.ceil(Math.min(c[0], c[3], c[6]))), x1 = Math.min(N - 1, Math.floor(Math.max(c[0], c[3], c[6])));
        const y0 = Math.max(0, Math.ceil(Math.min(c[1], c[4], c[7]))), y1 = Math.min(N - 1, Math.floor(Math.max(c[1], c[4], c[7])));
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
          const a = ((i - c[0]) * (c[7] - c[1]) - (c[6] - c[0]) * (j - c[1])) / d, b = ((c[3] - c[0]) * (j - c[1]) - (i - c[0]) * (c[4] - c[1])) / d;
          if (a < -1e-9 || b < -1e-9 || a + b > 1 + 1e-9) continue;
          const z = c[2] + a * (c[5] - c[2]) + b * (c[8] - c[2]), q = j * N + i;
          if (z > high[q]) high[q] = z;
          if (z < low[q]) low[q] = z;
        }
      }
    }
  }
  return { high, low };
}

/** Three box blurs each way, near enough a soft round one of that radius in mm. */
function soften(src, mm, span) {
  const r = Math.max(1, Math.round(mm / span * N)), w = 2 * r + 1;
  let a = src.slice(), b = new Float32Array(N * N);
  for (let pass = 0; pass < 6; pass++) {                         // rows and columns by turns
    for (let j = 0; j < N; j++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += a[j * N + Math.max(0, i)];
      for (let i = 0; i < N; i++) { b[i * N + j] = s / w; s += a[j * N + Math.min(N - 1, i + r + 1)] - a[j * N + Math.max(0, i - r)]; }
    }
    [a, b] = [b, a];
  }
  return a;
}

function texture(name, fill) {
  const d = new Uint8Array(N * N * 4), byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let q = 0; q < N * N; q++) { const [r, g, b] = fill(q); d[4 * q] = byte(r); d[4 * q + 1] = byte(g); d[4 * q + 2] = byte(b); d[4 * q + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.name = name; t.needsUpdate = true;
  return t;
}

/**
 * The shade of one movement.
 *   frame   the movement's own object, whose axis is the works' and whose +Z is toward the case back's glass; heights below are its z, in mm
 *   still   the meshes that do not move (or only turn on the spot): bridges, plates, screws, and the wheels if wanted
 *   rotor   the group that turns, about its own middle (a micro-rotor stands beside the frame's axis), or null
 *   bare    those of the still meshes that come off with the rotor (its bearing), where the reader can take it off
 *   wall    { r, h }: the case back's ring stands round the works from radius r outward, as high as h
 *   floor   the lowest height that counts (what is not covered by anything lies there)
 * Returns { on(material, { as }), update(), dispose(), maps }. on() gives back a copy of the material with the shade in it, the material itself
 * where it had it already: kit materials are shared with the rest of the watch, which must not change. as: 'side' for a rotor's own walls, which
 * darken toward their foot; 'wall' for the case back's ring, which darkens by its depth alone. Call update() whenever the rotor has turned.
 */
export function movementShade({ frame, still, rotor = null, bare = [], wall, floor }) {
  frame.updateWorldMatrix(true, true);
  const span = 2 * (wall.r + 1), top = wall.h, scale = top - floor, unit = (z) => (z - floor) / scale;
  const worksMap = (meshes) => {
    const works = heights(meshes, frame, span, floor).high;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (Math.hypot(i + 0.5 - N / 2, j + 0.5 - N / 2) * span / N > wall.r) works[j * N + i] = wall.h;
    const near = soften(works, NEAR, span), far = soften(works, FAR, span);
    return texture('movement shade', (q) => [unit(near[q]), unit(far[q]), 0]);
  };
  const maps = [worksMap(still)];
  let naked = bare.length ? null : maps[0];                      // the works without the bearing: drawn when the rotor is first taken off
  let rotorTop = floor;
  if (rotor) {
    const list = [], turn = rotor.rotation.z;
    rotor.rotation.z = 0; rotor.updateWorldMatrix(true, true);
    rotor.traverse((o) => { if (o.isMesh) list.push(o); });
    const { high, low } = heights(list, frame, span, -Infinity), cover = new Float32Array(N * N), under = new Float32Array(N * N);
    rotor.rotation.z = turn; rotor.updateWorldMatrix(true, true);
    for (let q = 0; q < N * N; q++) if (high[q] > -Infinity) { cover[q] = 1; under[q] = unit(low[q]); rotorTop = Math.max(rotorTop, high[q]); }
    const c0 = soften(cover, NEAR, span), c1 = soften(cover, WIDE, span), u = soften(under, WIDE, span);
    maps.push(texture('rotor shade', (q) => [c0[q], c1[q], c1[q] > 0.004 ? u[q] / c1[q] : 1]));
  }
  const none = rotor ? new THREE.DataTexture(new Uint8Array([0, 0, 255, 255]), 1, 1) : null; if (none) none.needsUpdate = true;      // for a rotor taken off: it covers nothing
  const uniforms = {
    uMvStill: { value: maps[0] }, uMvRotor: { value: maps[1] || null },
    uMvFrame: { value: new THREE.Matrix4() },                    // from the world to the movement
    uMvTurn: { value: new THREE.Vector2(1, 0) },                 // the rotor's turn: its cosine and sine
    uMvAxis: { value: new THREE.Vector2() },                     // and where its axis stands
    uMvLamp: { value: new THREE.Vector2() },                     // how far a shadow is thrown aside for each mm it falls
    uMvSize: { value: new THREE.Vector4(1 / span, scale, floor, rotorTop) }, uMvTop: { value: top },   // values, not text: one program does for every movement
  };
  const v = new THREE.Vector3();
  if (rotor) { rotor.getWorldPosition(v).applyMatrix4(new THREE.Matrix4().copy(frame.matrixWorld).invert()); uniforms.uMvAxis.value.set(v.x, v.y); }

  const update = () => {
    uniforms.uMvFrame.value.copy(frame.matrixWorld).invert();
    if (rotor) { uniforms.uMvTurn.value.set(Math.cos(rotor.rotation.z), Math.sin(rotor.rotation.z)); uniforms.uMvRotor.value = rotor.visible ? maps[1] : none; }
    if (rotor && !rotor.visible && !naked) { naked = worksMap(still.filter((o) => !bare.includes(o))); maps.push(naked); }
    uniforms.uMvStill.value = rotor && !rotor.visible ? naked : maps[0];
    v.copy(LAMP).transformDirection(uniforms.uMvFrame.value);    // the lamp stands still in the room
    if (v.z > 0.2) uniforms.uMvLamp.value.set(v.x / v.z, v.y / v.z); else uniforms.uMvLamp.value.set(0, 0);
  };

  const rotorPart = !rotor ? '' : /* glsl */`
          mat2 mvTurn = mat2( uMvTurn.x, -uMvTurn.y, uMvTurn.y, uMvTurn.x );
          vec3 mvOver = texture2D( uMvRotor, ( mvTurn * ( vMv.xy - uMvAxis ) + uMvAxis ) * uMvSize.x + 0.5 ).rgb;
          float mvGap = mvOver.b * uMvSize.y + uMvSize.z - vMv.z;
          float mvBelow = smoothstep( 0.0, 0.05, mvGap ), mvDrop = uMvSize.w - vMv.z;
          mvAir *= 1.0 - mvBelow * min( 0.92, 0.6 * mvOver.r + 0.85 * mvOver.g );
          vec3 mvCast = texture2D( uMvRotor, ( mvTurn * ( vMv.xy - uMvAxis + uMvLamp * mvDrop * 0.8 ) + uMvAxis ) * uMvSize.x + 0.5 ).rgb;
          float mvShadow = mvBelow * mix( mvCast.r, mvCast.g, smoothstep( 0.3, 1.8, mvDrop ) );
          mvAir *= 1.0 - 0.58 * mvShadow; mvLit *= 1.0 - 0.85 * mvShadow;
          mvAir *= 1.0 - 0.6 * uMvAs.x * smoothstep( 0.0, 0.9, mvDrop );`;

  const done = new Map();
  const on = (m, { as = '' } = {}) => {
    const key = `${m.uuid}${as}`;
    if (done.has(m)) return m;
    if (done.has(key)) return done.get(key);
    const c = m.clone(), before = m.onBeforeCompile, was = m.customProgramCacheKey();
    c.defines = { ...m.defines }; c.userData = { ...m.userData };   // three.js's own copy drops a finish's defines, and whatever is not plain data
    if (Object.hasOwn(m, 'onBeforeRender')) c.onBeforeRender = m.onBeforeRender;
    c.onBeforeCompile = (s, r) => {
      before.call(c, s, r);
      Object.assign(s.uniforms, uniforms, { uMvAs: { value: new THREE.Vector2(as === 'side' ? 1 : 0, as === 'wall' ? 1 : 0) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uMvFrame;\nvarying vec3 vMv;')
        .replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
        vec4 mvAt = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvAt = instanceMatrix * mvAt;
        #endif
        vMv = ( uMvFrame * modelMatrix * mvAt ).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uMvStill;\nuniform vec4 uMvSize;\nuniform float uMvTop;\nuniform vec2 uMvAs;${rotor ? '\nuniform sampler2D uMvRotor;\nuniform vec2 uMvTurn, uMvAxis, uMvLamp;' : ''}\nvarying vec3 vMv;`)
        .replace('#include <aomap_fragment>', /* glsl */`#include <aomap_fragment>
        float mvAir = 1.0, mvLit = 1.0;
        if ( uMvAs.y > 0.5 ) { mvAir = 1.0 - 0.78 * smoothstep( 0.1, uMvSize.y * 0.75, uMvTop - vMv.z ); mvLit = mvAir; }
        else {
          vec2 mvHigh = texture2D( uMvStill, vMv.xy * uMvSize.x + 0.5 ).rg * uMvSize.y + uMvSize.z - vMv.z;
          mvAir = 1.0 - 0.5 * smoothstep( 0.04, 0.8, mvHigh.x ) - 0.3 * smoothstep( 0.1, 1.5, mvHigh.y );${rotorPart}
        }
        reflectedLight.indirectSpecular *= mvAir; reflectedLight.indirectDiffuse *= mvAir;
        reflectedLight.directSpecular *= mvAir * mvLit; reflectedLight.directDiffuse *= mvAir * mvLit;`);
      if (!s.fragmentShader.includes('mvAir') || !s.vertexShader.includes('vMv =')) console.error('movement: the shade did not take');
    };
    c.customProgramCacheKey = () => `${was}-mv${rotor ? 'r' : ''}`;
    c.name = m.name;
    done.set(key, c); done.set(c, c);
    return c;
  };
  update();
  return { on, update, maps, dispose: () => { maps.forEach((t) => t.dispose()); if (none) none.dispose(); } };
}
