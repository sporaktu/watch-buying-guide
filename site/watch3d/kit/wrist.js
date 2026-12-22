// On the wrist: the watch at its true size on an arm, in a room (docs/watch3d-wrist-view.md). The stage fetches this file
// the first time the view is asked for, and makes one of these. It owns
//   - the arm (wrist-arm.js) and its skin, with the soft shadow the watch lays on it;
//   - the fit: the watch's bracelet or strap laid round this wrist (wrist-fit.js), and put back as it was on leaving;
//   - the room (wrist-room.js): drawn small, put out of focus and laid behind the watch, and mirrored by its steel;
//   - the three camera stops, and the panel that chooses them and the size of the wrist.
// Nothing of a watch is scaled, and a watch needs to do nothing for it.
import * as THREE from '../vendor/three.module.js';
import { rng } from './geo.js';
import { GIRTH, LEAST, MOST, sectionOf, radiusOf, innerLine, path, topOf } from './wrist-fit.js';
import { MAP, THUMB, armMesh, skinMaps } from './wrist-arm.js';
import { makeRoom, DUSK } from './wrist-room.js';

const D = Math.PI / 180, KEEP = 'wbm-wrist-mm';   // where the size is remembered (wbm-dial-wrist is the flat dial's own)
const FOV = 48, FAR = 900;                       // the lens, in degrees up and down, and how far off the camera may go

// How the arm is held at each stop: tipped towards the wearer, and the hand a little further off than the elbow. eye is the
// way to the camera in the room, or dir in the watch's axes; up is what is up in the picture (the room's, unless given),
// and ahead how many mm past the watch the wearer's eyes rest, which lets the room into the picture.
const STOPS = {
  wearer: { name: 'Wearer', tip: 34, slant: 8, eye: [0, -0.743, 0.669], dist: 350, target: [6, 0, 0], ahead: 48 },
  above: { name: 'Above', tip: 0, slant: 0, dir: [0, 0, 1], up: [0, 1, 0], dist: 270, target: [0, 0, 0] },
  side: { name: 'Side', tip: 0, slant: 0, dir: [0, -1, 0.09], up: [0, 0, 1], dist: 255, target: [0, 0, -4] },
};
export const NAMES = Object.keys(STOPS);

// Daylight from the door, ahead and to the left, in the room's axes; and how strong beside the stage's own three lamps.
const LIGHT = {
  key: { dir: [-0.52, 0.42, 0.74], share: 0.95, color: 0xfff4e8 },
  rim: { dir: [-0.62, 0.74, 0.26], share: 0.6, color: 0xe2ecff },
  back: { dir: [0.6, -0.5, 0.62], share: 0.22, color: 0xfff0dc },
};
/** What night keeps here: a room at dusk with a lamp on, not the dark (kit/night.js). */
const EVENING = { env: DUSK, lamp: 0.045, color: 0xffcfa0, strength: 0.42, dir: [0.35, 0.72, 0.42] };

export function makeWrist({ renderer, scene, camera, container, ask }) {
  let on = false, mm = GIRTH, stop = 'wearer';
  let arm = null, room = null, fitted = [], worn = null, press = null, girths = null, held = null;
  const maps = {};                         // 'stop's pose|dusk' -> the room as a map
  const from = new THREE.Quaternion(), to = new THREE.Quaternion(), pose = new THREE.Quaternion();
  let level = 0;                           // of the evening, 0 to 1
  try { const kept = Number(localStorage.getItem(KEEP)); if (kept >= LEAST && kept <= MOST) mm = kept; } catch (e) { /* no storage */ }

  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3(), q = new THREE.Quaternion();
  const poseOf = (s) => new THREE.Quaternion().setFromAxisAngle(Z, STOPS[s].slant * D).multiply(q.setFromAxisAngle(X, STOPS[s].tip * D)).invert();
  const views = Object.fromEntries(NAMES.map((n) => {
    const s = STOPS[n], p = poseOf(n), way = (a) => new THREE.Vector3(...a).applyQuaternion(p).toArray();
    return [n, { dir: s.dir || way(s.eye), up: s.up || way([0, 0, 1]), dist: s.dist, target: s.ahead ? new THREE.Vector3(0, s.eye[2], -s.eye[1]).multiplyScalar(s.ahead).applyQuaternion(p).add(v.set(...s.target)).toArray() : s.target }];
  }));

  // ---- The fit --------------------------------------------------------------------------------------------------------
  const shown = (o) => o.isMesh && o.geometry && o.geometry.getAttribute('position') && o.name !== 'glints';
  const M = new THREE.Matrix4(), one = new THREE.Matrix4();
  /** Calls fn(x, y, z, vertex, copy) for every corner of a mesh, in the watch's axes. */
  function corners(o, fn) {
    const p = o.geometry.getAttribute('position'), n = o.isInstancedMesh ? o.count : 1;
    for (let c = 0; c < n; c++) {
      M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(c, one); M.multiply(one); }
      const e = M.elements;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        fn(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], i, c);
      }
    }
  }
  const BINS = 90;
  /** What the fit needs to know of a watch, taken from its finished shape: the lowest point of the head, how far out its lugs
   *  reach, and the inside line of its bracelet on each side. */
  function measure(group) {
    group.updateMatrixWorld(true);
    const meshes = []; let back = 0;
    group.traverse((o) => {
      if (!shown(o)) return;
      const b = { o, x: 0, y0: Infinity, y1: 0, z0: Infinity, z1: -Infinity };
      corners(o, (x, y, z) => {
        const u = Math.abs(y); b.x = Math.max(b.x, Math.abs(x)); b.y0 = Math.min(b.y0, u); b.y1 = Math.max(b.y1, u); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z);
        if (u < 14 && Math.abs(x) < 14 && z > -6) back = Math.min(back, z);
      });
      b.head = b.z0 > -9 && b.y0 < 12;   // it is over the middle and never goes down the wrist
      meshes.push(b);
    });
    let lug = 18; for (const b of meshes) if (b.head) lug = Math.max(lug, b.y1);
    lug = Math.min(lug, 27);
    const mid = back - 24, near = [new Array(BINS).fill(Infinity), new Array(BINS).fill(Infinity)];
    for (const { o } of meshes) corners(o, (x, y, z) => {
      if (Math.abs(x) > 9) return;
      const side = y < 0 ? 0 : 1, i = Math.min(BINS - 1, Math.floor(Math.atan2(Math.abs(y), z - mid) / Math.PI * BINS));
      near[side][i] = Math.min(near[side][i], Math.hypot(y, z - mid));
    });
    return { meshes, back, lug, lines: near.map(n => innerLine(n, mid)) };
  }
  function fit(group) {
    unfit();
    worn = group;
    const { meshes, back, lug, lines } = measure(group), section = sectionOf(mm), top = topOf(section, back, lines, lug);
    const ways = lines.map(l => path(l, section, top, lug));
    for (const b of meshes) {
      if (b.head || (b.y1 < lug && b.z0 > back - 3)) continue;
      const o = b.o;
      if (o.isInstancedMesh) {
        // links drawn from one shape: each is turned and set down whole
        const was = o.instanceMatrix, now = was.clone(), c = new THREE.Vector3(); o.geometry.computeBoundingBox(); o.geometry.boundingBox.getCenter(c);
        const world = o.matrixWorld, back_ = world.clone().invert();
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, one); M.multiplyMatrices(world, one); v.copy(c).applyMatrix4(M);
          const s = v.y < 0 ? -1 : 1, [y, z, a] = ways[s < 0 ? 0 : 1].carry(Math.abs(v.y), v.z);
          const move = new THREE.Matrix4().makeTranslation(0, s * y, z).multiply(new THREE.Matrix4().makeRotationX(-s * a)).multiply(new THREE.Matrix4().makeTranslation(0, -v.y, -v.z));
          now.array.set(one.premultiply(world).premultiply(move).premultiply(back_).elements, 16 * i);
        }
        o.instanceMatrix = now; o.boundingSphere = null; o.boundingBox = null; now.needsUpdate = true;
        fitted.push({ o, matrices: was });
        continue;
      }
      const was = o.geometry, now = was.clone(), p = now.getAttribute('position'), n = now.getAttribute('normal'), inv = o.matrixWorld.clone().invert(), i3 = new THREE.Matrix3().setFromMatrix4(inv), w3 = new THREE.Matrix3().setFromMatrix4(o.matrixWorld);
      corners(o, (x, y, z, i) => {
        const s = y < 0 ? -1 : 1, [y1, z1, a] = ways[s < 0 ? 0 : 1].carry(Math.abs(y), z);
        if (a === 0 && y1 === Math.abs(y) && z1 === z) return;
        v.set(x, s * y1, z1).applyMatrix4(inv); p.setXYZ(i, v.x, v.y, v.z);
        if (!n) return;
        v.fromBufferAttribute(n, i).applyMatrix3(w3);
        const c = Math.cos(a), t = Math.sin(a), ny = s * v.y, nz = v.z;
        v.y = s * (ny * c + nz * t); v.z = nz * c - ny * t; v.applyMatrix3(i3).normalize(); n.setXYZ(i, v.x, v.y, v.z);
      });
      now.boundingSphere = null; now.boundingBox = null; o.geometry = now;
      fitted.push({ o, was });
    }
    arm.scale.setScalar(mm / GIRTH); arm.position.set(0, 0, top - section.b); arm.updateMatrixWorld(true);
    held = { top, section, back, lug, short: ways.reduce((s, w) => s + w.short, 0), drawn: ways.map(w => w.scale) };
    shade(meshes, section, top - section.b);
  }
  /** The watch as it was built: its own geometry again. A strap taken off meanwhile only has what it left here freed. */
  function unfit() {
    for (const { o, was, matrices } of fitted) {
      let p = o; while (p && p !== worn) p = p.parent;
      if (matrices) { o.instanceMatrix = matrices; o.boundingSphere = null; o.boundingBox = null; matrices.needsUpdate = true; continue; }
      o.geometry.dispose(); o.geometry = was;
      if (!p) was.dispose();
    }
    fitted = []; worn = null;
  }

  // The soft shadow round the watch: for each spot of skin near it, how little room there is between it and the watch, spread
  // out twice, close and wide. Laid round the wrist as the arm's own maps are.
  const PW = 192, PH = 384, SPAN = 96;
  function shade(meshes, section, mid) {
    const gap = new Float32Array(PW * PH).fill(99), round = Math.PI * 2 / PH, p = new Float32Array(3), tri = [new Float32Array(3), new Float32Array(3), new Float32Array(3)];
    const dot = () => {
      const x = Math.floor((p[0] / SPAN + 0.5) * PW); if (x < 0 || x >= PW) return;
      const z = p[2] - mid, y = Math.floor((Math.atan2(p[1], z) / (2 * Math.PI) + 0.5) * PH) % PH, h = Math.max(0, Math.hypot(p[1], z) - radiusOf(section, p[1], z)), o = y * PW + x;
      if (h < gap[o]) gap[o] = h;
    };
    for (const { o, x } of meshes) {
      const m = [].concat(o.material)[0]; if (!m || m.transparent || !m.visible || x > 60) continue;
      const pts = []; corners(o, (a, b, c) => { pts.push(a, b, c); });
      const ix = o.geometry.index, per = o.geometry.getAttribute('position').count, tris = (ix ? ix.count : per) / 3, copies = pts.length / 3 / per;
      for (let c = 0; c < copies; c++) for (let t = 0; t < tris; t++) {
        let far = 0;
        for (let j = 0; j < 3; j++) { const i = 3 * ((ix ? ix.getX(3 * t + j) : 3 * t + j) + c * per); for (let k = 0; k < 3; k++) tri[j][k] = pts[i + k]; }
        for (let k = 0; k < 3; k++) far = Math.max(far, Math.abs(tri[1][k] - tri[0][k]), Math.abs(tri[2][k] - tri[0][k]), Math.abs(tri[2][k] - tri[1][k]));
        const n = Math.min(60, Math.ceil(far / 0.45));
        if (n < 2) { p.set(tri[0]); dot(); continue; }
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, w = j / n; for (let k = 0; k < 3; k++) p[k] = tri[0][k] * (1 - u - w) + tri[1][k] * u + tri[2][k] * w; dot(); }
      }
    }
    const blur = (map, sx, sy) => {
      const pass = (src, r, step, wrap) => { const out = new Float32Array(src.length), n = Math.ceil(2.5 * r), g = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-0.5 * ((i - n) / r) ** 2)), sum = g.reduce((a, b) => a + b, 0);
        for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { let s = 0; for (let i = -n; i <= n; i++) { const xx = step ? x + i : x, yy = step ? y : (y + i + PH) % PH; if (xx >= 0 && xx < PW) s += src[yy * PW + xx] * g[i + n]; } out[y * PW + x] = s / sum; }
        return out; };
      return pass(pass(map, sx, 1), sy, 0);
    };
    const mmx = SPAN / PW, mmy = round * 28, close = blur(gap.map(h => Math.exp(-h / 1.6)), 0.9 / mmx, 0.9 / mmy), wide = blur(gap.map(h => Math.exp(-h / 13)), 4.2 / mmx, 4.2 / mmy);
    const data = press ? press.image.data : new Uint8Array(PW * PH);
    for (let i = 0; i < data.length; i++) data[i] = Math.round(255 * Math.min(1, 0.42 * close[i] + 0.66 * wide[i]));
    if (!press) { press = new THREE.DataTexture(data, PW, PH, THREE.RedFormat); press.wrapT = THREE.RepeatWrapping; press.minFilter = press.magFilter = THREE.LinearFilter; press.unpackAlignment = 1; arm.material.userData.press.value = press; }
    press.needsUpdate = true;
  }

  // ---- The skin --------------------------------------------------------------------------------------------------------
  function skin() {
    const { under, grain, size } = skinMaps(rng(5)), map = (d, w, h, mips) => {
      const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; if (mips) t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = 4; t.needsUpdate = true; return t;
    };
    const own = { under: { value: map(under, MAP.w, MAP.h, false) }, grain: { value: map(grain, size, size, true) }, press: { value: null }, girth: { value: 1 } };
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, specularIntensity: 0.55 });
    m.userData = own;
    const nail = new THREE.Vector3(...THUMB[3]), along = nail.clone().sub(new THREE.Vector3(...THUMB[2])).normalize(), up = new THREE.Vector3(0.05, -0.62, 0.78); up.addScaledVector(along, -up.dot(along)).normalize();
    const g3 = (a) => `vec3( ${a.toArray().map(x => x.toFixed(4)).join(', ')} )`;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, own);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vArm; varying vec3 vOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArm = position; vOut = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vArm; varying vec3 vOut; uniform sampler2D under, grain, press; uniform float girth;
        float nail; float shut;`)
        .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
          #if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF )
            // a window is a wide lamp: the watch's shadow on the skin has an edge some millimetres soft
            float wideShadow( sampler2DShadow map, vec2 size, float strength, float bias, float radius, vec4 at ) {
              at.xyz /= at.w; at.z += bias; if ( at.z > 1.0 || at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0 ) return 1.0;
              float s = 0.0, phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
              for ( int i = 0; i < 18; i ++ ) s += texture( map, vec3( at.xy + vogelDiskSample( i, 18, phi ) * 0.034, at.z ) );
              return mix( 1.0, s / 18.0, strength );
            }
            #define getShadow wideShadow
          #endif`)
        .replace('#include <color_fragment>', `
          float round_ = atan( vArm.y, vArm.z ) / 6.2831853 + 0.5, other = fract( round_ + 0.5 ) - 0.5;
          float lay = fwidth( round_ ) <= fwidth( other ) + 1e-5 ? round_ : other;   // no seam where the angle starts again
          vec4 deep = texture2D( under, vec2( ( vArm.x - ${MAP.x0.toFixed(1)} ) / ${(MAP.x1 - MAP.x0).toFixed(1)}, lay ) );
          vec3 side = pow( abs( normalize( vOut ) ), vec3( 4.0 ) ); side /= side.x + side.y + side.z;
          vec4 gx = texture2D( grain, vArm.yz / 11.0 ), gy = texture2D( grain, vArm.xz / 11.0 ), gz = texture2D( grain, vArm.xy / 11.0 ), fine = gx * side.x + gy * side.y + gz * side.z;
          vec4 broad = texture2D( grain, ( side.z > 0.4 ? vArm.xy : vArm.xz ) / 73.0 );
          shut = 0.0; if ( abs( vArm.x ) * girth < ${(SPAN / 2).toFixed(1)} ) shut = texture2D( press, vec2( vArm.x * girth / ${SPAN.toFixed(1)} + 0.5, lay ) ).r;
          vec3 pale = vec3( 0.90, 0.765, 0.70 ) * ( 0.95 + 0.1 * broad.a );
          pale *= mix( vec3( 1.0 ), vec3( 0.985, 0.77, 0.735 ), clamp( ( deep.g - 0.25 ) * 1.3, -0.3, 1.0 ) );        // pinker over the knuckles
          pale *= mix( vec3( 1.0 ), vec3( 0.56, 0.775, 0.86 ), deep.r * 0.66 );                                  // the veins: what red goes in does not come out
          pale *= 1.0 - 0.07 * fine.b;
          vec3 at_ = vArm - ${g3(nail)}; vec2 nq = vec2( dot( at_, ${g3(along)} ) + 0.5, dot( at_, ${g3(new THREE.Vector3().crossVectors(up, along))} ) );
          nail = smoothstep( 1.06, 0.98, pow( pow( abs( nq.x / 7.6 ), 3.0 ) + pow( abs( nq.y / 5.9 ), 3.0 ), 1.0 / 3.0 ) ) * smoothstep( 0.35, 0.5, dot( normalize( vOut ), ${g3(up)} ) );
          pale = mix( pale, mix( vec3( 0.84, 0.58, 0.51 ), vec3( 0.87, 0.80, 0.74 ), smoothstep( 5.2, 6.2, nq.x ) ), nail );
          diffuseColor.rgb = pale;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( roughness + 0.12 * fine.b - 0.03 * broad.a, 0.24, nail );')
        .replace('#include <normal_fragment_maps>', `{
          vec3 o = normalize( vOut ), r = normalize( vec3( 0.0, vArm.yz ) + 1e-5 );
          vec3 slope = ( deep.b - 0.50196 ) * ${(2 * MAP.slope).toFixed(2)} * vec3( 1.0, 0.0, 0.0 ) + ( deep.a - 0.50196 ) * ${(2 * MAP.slope).toFixed(2)} * vec3( 0.0, r.z, - r.y );
          vec2 a = gx.xy - 0.50196, b = gy.xy - 0.50196, c = gz.xy - 0.50196;
          slope += 0.42 * ( side.x * vec3( 0.0, a ) + side.y * vec3( b.x, 0.0, b.y ) + side.z * vec3( c, 0.0 ) );
          slope *= 0.75 * ( 1.0 - nail ); slope -= o * dot( o, slope );
          normal = normalize( normal - ( viewMatrix * vec4( slope, 0.0 ) ).xyz );
        }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          {
            // Light goes in, scatters and comes out a few millimetres on, the red of it furthest: past the edge of the light
            // the skin glows warm instead of going grey, and so do thin edges against it.
            vec3 open = pow( vec3( 1.0 - 0.94 * shut ), vec3( 0.74, 1.0, 1.1 ) );
            #if NUM_DIR_LIGHTS > 0
              vec3 lamp = directionalLights[ 0 ].direction; float nl = dot( geometryNormal, lamp ), w = saturate( ( nl + 0.42 ) / 1.42 );
              reflectedLight.directDiffuse += material.diffuseColor * RECIPROCAL_PI * directionalLights[ 0 ].color * vec3( 0.62, 0.2, 0.12 ) * max( w * w - max( nl, 0.0 ), 0.0 ) * 1.6;
            #endif
            float edge = pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 3.0 );
            reflectedLight.indirectDiffuse *= 0.86 * open * ( 1.0 + edge * vec3( 0.34, 0.08, 0.02 ) );
            reflectedLight.directDiffuse *= mix( vec3( 1.0 ), open, 0.6 );
            reflectedLight.indirectSpecular *= open; reflectedLight.directSpecular *= open.g;
          }`);
    };
    return m;
  }

  // ---- The room behind ---------------------------------------------------------------------------------------------------
  const eye = new THREE.PerspectiveCamera(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene(), size = new THREE.Vector2();
  let sharp = null, blurred = null, quad = null, behind = null, soften = null;
  function makeBackdrop() {
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    sharp = new THREE.WebGLRenderTarget(1, 1, o); blurred = new THREE.WebGLRenderTarget(1, 1, { ...o, depthBuffer: false });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 1.0, 1.0 ); }';
    // A lens focused on the watch: what is further off spreads into a disc, the wider the further (alpha is the distance).
    soften = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, aspect: { value: 1 }, focus: { value: 0.35 } }, vertexShader, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: `uniform sampler2D map; uniform float aspect, focus; varying vec2 vUv;
        void main() {
          float d = texture2D( map, vUv ).a, r = 0.0185 * clamp( 1.0 - focus / max( d, focus ), 0.12, 1.0 ); vec4 s = vec4( 0.0 );
          for ( int i = 0; i < 40; i ++ ) {
            float f = ( float( i ) + 0.5 ) / 40.0, a = float( i ) * 2.3999632;
            vec4 c = texture2D( map, vUv + r * sqrt( f ) * vec2( cos( a ) / aspect, sin( a ) ) );
            s += vec4( min( c.rgb, 5.0 ), 1.0 );
          }
          gl_FragColor = vec4( s.rgb / s.a, r );
        }` });
    behind = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: blurred.texture }, aspect: { value: 1 } }, vertexShader, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D map; uniform float aspect; varying vec2 vUv;
        void main() {
          vec4 m = texture2D( map, vUv ); vec3 s = m.rgb;
          for ( int i = 0; i < 8; i ++ ) { float a = float( i ) * 0.7853982 + 0.3; s += texture2D( map, vUv + m.a * 0.2 * vec2( cos( a ) / aspect, sin( a ) ) ).rgb; }
          gl_FragColor = vec4( s / 9.0, 1.0 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    behind.frustumCulled = false; behind.renderOrder = -1000; behind.raycast = () => {}; behind.name = 'wrist room';
    quad = new THREE.Mesh(g, soften); quad.frustumCulled = false; quadScene.add(quad);
  }
  /** Draws the room as the camera sees it now, ready for the frame. */
  function backdrop() {
    renderer.getDrawingBufferSize(size);
    const h = Math.max(1, Math.min(600, Math.round(size.y / 2))), w = Math.max(1, Math.round(h * size.x / size.y));
    if (sharp.width !== w || sharp.height !== h) { sharp.setSize(w, h); blurred.setSize(w, h); }
    eye.position.copy(camera.position).multiplyScalar(0.001); eye.quaternion.copy(camera.quaternion); eye.updateMatrixWorld(true);
    eye.fov = camera.fov; eye.zoom = camera.zoom; eye.aspect = camera.aspect; eye.view = camera.view; eye.near = 0.05; eye.far = 30; eye.updateProjectionMatrix();
    const was = { target: renderer.getRenderTarget(), clear: renderer.autoClear, shadows: renderer.shadowMap.autoUpdate };
    room.state.gain.value = 1; room.state.dusk.value = level;
    renderer.shadowMap.autoUpdate = false; renderer.autoClear = true;
    renderer.setRenderTarget(sharp); renderer.render(room.scene, eye);
    drawn.calls = renderer.info.render.calls; drawn.triangles = renderer.info.render.triangles;
    soften.uniforms.map.value = sharp.texture; soften.uniforms.aspect.value = behind.material.uniforms.aspect.value = w / h;
    soften.uniforms.focus.value = camera.position.length() * 0.001;
    renderer.setRenderTarget(blurred); renderer.render(quadScene, flat);
    renderer.setRenderTarget(was.target); renderer.autoClear = was.clear; renderer.shadowMap.autoUpdate = was.shadows;
  }
  const drawn = { calls: 0, triangles: 0 };

  // ---- Light -----------------------------------------------------------------------------------------------------------
  let heldAs = 'wearer';                   // the stop whose pose the map now worn was made for
  function mapOf(name, dusk) {
    const key = (STOPS[name].tip || STOPS[name].slant ? name : 'level') + (dusk ? '|dusk' : '|day');
    if (!maps[key]) {
      room.pose(poseOf(name)); room.state.dusk.value = dusk ? 1 : 0; room.state.gain.value = dusk ? 1 / DUSK : 1;
      maps[key] = room.bake(renderer, arm, held.top + 14);
      room.state.gain.value = 1; room.pose(pose);
    }
    return maps[key].texture;
  }
  const spin = new THREE.Euler();
  let dressed = null;                      // Map(material -> what it had)
  /** Puts the room on the watch's materials that carry a room of their own, and turns down what a bright one would wash out. */
  function wear(group, strength) {
    bare(); if (!on || !group) return;
    dressed = new Map();
    group.traverse((o) => {
      for (const m of [].concat(o.material || [])) {
        if (!m.isMeshStandardMaterial || dressed.has(m)) continue;
        dressed.set(m, { envMap: m.envMap, intensity: m.envMapIntensity, rotation: m.envMapRotation.clone() });
        const clear = m.transparent && m.metalness < 0.5;
        m.envMapIntensity = strength * (clear ? 0.5 : m.metalness < 0.5 ? 0.85 : m.defines && 'BRUSHED_ROOM' in m.defines ? 1.35 : 1);   // brushed steel gathers light from all round, the picture's bright window too
      }
    });
    hang();
  }
  /** Takes the room off `copy`, a copy made of the material `m` while m wore it. */
  function strip(copy, m) {
    const was = dressed && dressed.get(m);
    if (was) { copy.envMap = was.envMap; copy.envMapIntensity = was.intensity; copy.envMapRotation.copy(was.rotation); }
  }
  function bare() {
    if (dressed) for (const m of dressed.keys()) strip(m, m);
    dressed = null;
  }
  /** The map for the pose and hour now, turned by what the arm has moved since the pose it was made for. */
  function hang() {
    const map = mapOf(heldAs, level > 0.75);
    spin.setFromQuaternion(q.copy(poseOf(heldAs)).invert().premultiply(pose));
    scene.environment = map; scene.environmentRotation.copy(spin);
    if (dressed) for (const m of dressed.keys()) { m.envMap = map; m.envMapRotation.copy(spin); }
  }
  function light(lamps) {
    for (const [k, l] of Object.entries(lamps)) {
      const w = LIGHT[k], far = l.position.distanceTo(l.target.position);
      l.intensity *= w.share; l.color.set(w.color);
      l.position.copy(l.target.position).addScaledVector(v.set(...w.dir).normalize().applyQuaternion(pose), far);
    }
  }
  const mood = { ...EVENING, color: new THREE.Color(EVENING.color), dir: new THREE.Vector3() };

  // ---- The panel ----------------------------------------------------------------------------------------------------------
  const panel = document.createElement('div'), keys = {}, note = document.createElement('span');
  {
    const css = 'height:34px;margin:0 -1px 0 0;border:1px solid var(--ink,#111);border-radius:0;background:var(--paper,#fff);color:var(--ink,#111);font:500 14px/1 inherit;font-family:inherit;opacity:.92;';
    panel.className = 'watch3d-wrist'; panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'On the wrist');
    panel.style.cssText = 'position:absolute;right:8px;top:8px;z-index:2;display:none;flex-wrap:wrap;justify-content:flex-end;gap:6px 8px;max-width:calc(100% - 60px);touch-action:manipulation;font-size:14px';
    const row = (label) => { const r = document.createElement('div'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', label); r.style.cssText = 'display:flex'; panel.append(r); return r; };
    const key = (r, text, label, act, wide) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.title = label; b.setAttribute('aria-label', label); b.style.cssText = css + `padding:0 ${wide ? 10 : 0}px;min-width:34px;cursor:pointer`; b.addEventListener('click', act); r.append(b); return b; };
    const at = row('Where you look from'), of = row('Wrist size');
    keys.wearer = key(at, 'Wearer', 'Looking down at your own wrist', () => ask.stop('wearer'), true);
    keys.above = key(at, 'Above', 'From straight above', () => ask.stop('above'), true);
    keys.side = key(at, 'Side', 'From the side, to see how high it sits', () => ask.stop('side'), true);
    key(of, '−', 'Smaller wrist', () => ask.size(step(-1)));
    note.setAttribute('role', 'status'); note.style.cssText = css + 'display:inline-flex;align-items:center;justify-content:center;padding:0 8px;box-sizing:border-box;min-width:128px;font-variant-numeric:tabular-nums'; of.append(note);
    key(of, '+', 'Larger wrist', () => ask.size(step(1)));
    container.append(panel);
  }
  /** The next size up or down: every 5 mm, and the wrist this was made for, so that one can always be come back to. */
  function step(by) {
    const next = by < 0 ? mm - (mm % 5 || 5) : mm + (5 - mm % 5);
    return (GIRTH - mm) * by > 0 && (next - GIRTH) * by > 0 ? GIRTH : next;
  }
  function tell() {
    note.textContent = `${(mm / 25.4).toFixed(1)} in · ${(mm / 10).toFixed(1)} cm`;
    for (const n of NAMES) { const here = n === stop; keys[n].setAttribute('aria-pressed', here ? 'true' : 'false'); keys[n].style.background = here ? 'var(--ink,#111)' : 'var(--paper,#fff)'; keys[n].style.color = here ? 'var(--ground,#fff)' : 'var(--ink,#111)'; }
  }
  tell();

  const dark = new THREE.MeshBasicMaterial({ color: 0x000000 });
  return {
    fov: FOV, far: FAR,
    get on() { return on; }, get mm() { return mm; }, get stop() { return stop; }, views, mood, panel,
    /** Up: the arm, the room and the panel are there, and the watch is on the wrist. */
    open(group) {
      if (!arm) {
        const m = armMesh(), g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3)); g.setIndex(new THREE.BufferAttribute(m.index, 1));
        arm = new THREE.Mesh(g, skin()); arm.receiveShadow = true; arm.raycast = () => {}; arm.name = 'wrist';
      }
      if (!room) { room = makeRoom(); makeBackdrop(); }
      on = true; scene.add(arm, behind); panel.style.display = 'flex';
      this.pose(stop, 1); if (group) fit(group);
      arm.material.userData.girth.value = mm / GIRTH;
    },
    /** Down again. What was made is kept for the next time; dispose() frees it. */
    close() { if (!on) return; on = false; bare(); unfit(); arm.removeFromParent(); behind.removeFromParent(); panel.style.display = 'none'; },
    fit(group) { if (on) fit(group); },
    unfit, wear, bare, strip, light, backdrop,
    resize(to_) {
      const n = Math.round(Math.max(LEAST, Math.min(MOST, Number(to_) || GIRTH)));
      if (n === mm) return false;
      mm = n; try { localStorage.setItem(KEEP, String(mm)); } catch (e) { /* no storage */ }
      if (arm) arm.material.userData.girth.value = mm / GIRTH;
      if (on && worn) fit(worn);
      tell(); return true;
    },
    /** The arm on its way to the way it is held at a stop: k from 0 to 1. The stage moves the camera with it. */
    pose(name, k) {
      if (name !== stop || k === 0) { from.copy(pose); stop = name; tell(); }
      to.copy(poseOf(name)); pose.slerpQuaternions(from, to, k); if (k >= 1) from.copy(pose);
      if (k >= 0.5) heldAs = name;
      room.pose(pose); mood.dir.set(...EVENING.dir).normalize().applyQuaternion(pose);
      if (dressed) hang();
    },
    /** The hour: 0 day to 1 dusk. */
    evening(n) { if (n === level) return; const swap = (n > 0.75) !== (level > 0.75); level = n; if (swap && dressed) hang(); },
    /** The room for the scene's own light, before the watch's materials are dressed. */
    enter() { scene.environment = mapOf(heldAs, level > 0.75); scene.environmentRotation.set(0, 0, 0); },
    /** While the lume's halo is drawn the arm only hides what is behind it, and the room is not there. */
    mute(yes) { behind.visible = !yes; if (yes) { arm.userData.skin = arm.material; arm.material = dark; } else arm.material = arm.userData.skin; },
    /** Keeps the camera out of the arm. */
    guard() {
      const p = camera.position, z = p.z - arm.position.z, need = radiusOf(held.section, p.y, z) + 16, r = Math.hypot(p.y, z);
      if (Math.abs(p.x) < 300 && r < need) { const s = need / (r || 1); p.y *= s; p.z = arm.position.z + z * s; }
    },
    get report() {
      return { mm, top: held && +held.top.toFixed(2), width: held && +(2 * held.section.a).toFixed(2), short: held && +held.short.toFixed(1), drawn: held && held.drawn.map(x => +x.toFixed(2)),
        triangles: room ? arm.geometry.index.count / 3 + room.triangles + 2 : 0, passes: drawn.calls + 3 };
    },
    dispose() {
      this.close(); panel.remove(); dark.dispose();
      for (const m of Object.values(maps)) m.dispose();
      if (arm) { arm.geometry.dispose(); const u = arm.material.userData; for (const t of [u.under, u.grain, u.press]) if (t.value) t.value.dispose(); arm.material.dispose(); }
      if (room) { room.dispose(); sharp.dispose(); blurred.dispose(); behind.geometry.dispose(); behind.material.dispose(); soften.dispose(); }
    },
  };
}
