// Display case: the light of a jeweller's showcase, so that facets flash as the watch turns.
//
// A polished facet shows one small patch of the room. In the studio (env.js) that patch is nearly always part of some
// broad soft panel, so a facet changes tone gently. A jeweller does the opposite: many small, very bright lamps in dark
// surroundings, so a facet is dark until it lines up with a lamp, and then it blazes. Four things make that here:
//   - the room: 46 small spots, 1.8 to 3.8 degrees across, and 30 thin upright bars, 46 to 72 times as bright as white, in a
//     dim room. It is baked twice into environment maps of the studio's own size: once sharp, for polished parts, and once
//     with the lamps spread out, for brushed and matt ones, which must stay calm and would otherwise pick up speckle;
//   - drift: the lamps slowly circle, by a few degrees and at an even speed, so facets go on flashing while the watch rests;
//   - glare: the few hottest pixels of the finished picture get a small star and a soft glow, as they do in the eye;
//   - gems: a cut stone gets the lamps' glints and colours drawn over it (see gemGlints);
//   - a dark ground behind the watch.
// This is the jewel box, the light of every watch by day. The Scene menu has another, the real room (?light=real, kit/real-room.js):
// the same machinery with that room to mirror, no drift, and the metals without light of their own.
// The stage owns one of these. It is the light of every watch by day; the page's ?light=classic asks for the studio
// instead, and night is the studio's too. Nothing here is made, drawn or changed until it is first turned on, and turning
// it off puts back every setting it took.

import * as THREE from '../vendor/three.module.js';
import { rng } from './geo.js';
import { buildRealRoom, putOn, strengthOf, originalOf } from './real-room.js';

const ROOM = 512;                 // the size of the studio's map, unless the stage gives another: at the same size no shader has to be built again
const SPREAD = 0.16;              // radians the lamps are spread by in the map for brushed and matt parts
const CALM = 0.56;                // the strength of that map: brushed parts sit back and leave the light to the facets
const GLOSS = 0.55;               // and on lacquer and ceramic, whose colour the room would otherwise wash out
const GLASS = 0.04;               // the strength of the sharp one on clear parts: a lamp glides over a crystal, never hides the dial
const ROUGH = 0.2;                // from this roughness up a material takes that map
export const GROUND = new THREE.Color(0x0b0b0e);
// The maps hold the room this many times too bright and the materials take it back. It changes nothing a mirror shows,
// but some watches add drawn light of their own to a metal, scaled by the room's strength (envMapIntensity): that is
// made for the studio, hides the lamps, and shrinks by this much here.
const GAIN = 8;
/** What the stage's own light is multiplied by in the display case. */
export const LIGHT = { key: 0.8, rim: 0.5, back: 0.6, environment: 1 };

const DRIFT = 5 * Math.PI / 180, DRIFT_S = 14;   // the lamps' circle: its radius, and the seconds once round

const WARM = [1.08, 0.88, 0.66], PLAIN = [1.0, 0.97, 0.92], COOL = [0.84, 0.95, 1.14];   // about 3000, 4000 and 5500 K

/** Every lamp: { d: direction, r: half its width in radians, tall: its height over its width, power, tint }. The axes are
 *  the watch's: +Z out of the dial, +Y to 12. */
function lampList() {
  const out = [], rand = rng(41), D = Math.PI / 180, tints = [WARM, PLAIN, COOL];
  const lamp = (az, el, size, power, tint, tall = 1) => {
    const a = az * D, e = el * D;
    out.push({ d: new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)), r: size / 2 * D, tall, power, tint });
  };
  // Spots, spread evenly over the sphere (a golden spiral) and then each pushed off its place, so that a curved link does
  // not show a grid. Three sizes: the small ones prick, the large ones light a whole facet.
  const N = 46;
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + 0.5) / N, el = Math.asin(y) / D, k = i % 3;
    lamp(i * 137.508 + (rand() - 0.5) * 16, Math.max(-86, Math.min(86, el + (rand() - 0.5) * 12)), [1.8, 2.6, 3.8][k], [72, 60, 48][k], tints[(rand() * 3) | 0]);
  }
  // Short upright LED bars. The watch turns about an upright, so what a facet mirrors travels sideways: a bar catches
  // every facet that passes at its height, where a spot is mostly missed. On curved steel they draw a crisp line.
  for (let i = 0; i < 30; i++) lamp(i * 360 / 30 + (rand() - 0.5) * 9, [34, 4, 52, -22][i % 4] + (rand() - 0.5) * 12, 1.2, 46, tints[(i * 2) % 3], 11);
  return out;
}

/** The lamps round the origin, each a hard core with a faint reflector round it. */
function lampDiscs(list) {
  const P = [], C = [], idx = [], N = 14, FAR = 60;
  const u = new THREE.Vector3(), v = new THREE.Vector3(), p = new THREE.Vector3();
  for (const { d, r, tall, power, tint } of list) {
    u.set(0, 1, 0); if (Math.abs(d.y) > 0.9) u.set(1, 0, 0);
    u.cross(d).normalize(); v.crossVectors(d, u);
    const rings = [[0, 1], [0.86, 1], [1.12, 0.03], [tall > 1 ? 1.6 : 3.2, 0]], first = P.length / 3;
    for (const [k, c] of rings) for (let i = 0; i < N; i++) {
      const a = i / N * 2 * Math.PI, t = Math.tan(r * k);
      // u lies level and v upright; a bar's round ends are drawn apart
      const up = Math.sin(a) + (tall - 1) * Math.sign(Math.round(Math.sin(a) * 1e6));
      p.copy(d).addScaledVector(u, t * Math.cos(a)).addScaledVector(v, t * up).setLength(FAR);
      P.push(p.x, p.y, p.z); C.push(tint[0] * power * c, tint[1] * power * c, tint[2] * power * c);
    }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
      const a = first + j * N + i, b = first + j * N + (i + 1) % N;
      idx.push(a, b, b + N, a, b + N, a + N);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(idx);
  return g;
}

// The sharper look's room (kit/sharp.js): the cards are soft boxes with a lamp behind the cloth, brighter towards one end and
// falling off to the frame, and a long one overhead. Added to what the plain room has, so steel keeps its tone.
const GRADED = `{
          float up = clamp( ( d.y - 0.05 ) / 0.75, 0.0, 1.0 ), along = clamp( ( d.y + 0.6 ) / 1.35, 0.0, 1.0 );
          v += card( az, - 1.05, - 0.55 ) * card( d.y, 0.05, 0.8 ) * ( 1.5 * up * up * exp( - pow( ( az + 0.8 ) / 0.17, 2.0 ) ) - 0.3 );
          v += card( az, 0.72, 0.98 ) * card( d.y, - 0.6, 0.75 ) * ( 1.1 * exp( - pow( ( along - 0.62 ) / 0.2, 2.0 ) ) - 0.26 );
          v += card( abs( az ), 2.1, 2.6 ) * card( d.y, - 0.3, 0.7 ) * ( 0.75 * smoothstep( - 0.3, 0.7, d.y ) - 0.24 );
          float over = smoothstep( 0.3, 0.86, d.y );      // the long box overhead: bright to the front, gone at the back
          v += 0.8 * over * over * smoothstep( - 0.9, 0.9, d.z / max( length( d.xz ), 1e-3 ) ) - 0.05 * over;
        }`;

/** The room without its lamps: dark, a shade lighter overhead, with a few dim cards that keep the shape of the steel. */
function buildRoom(graded) {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir;
      float card( float v, float a, float b ) { return smoothstep( a - 0.02, a + 0.02, v ) * ( 1.0 - smoothstep( b - 0.02, b + 0.02, v ) ); }
      void main() {
        vec3 d = normalize( vDir );
        float az = atan( d.x, d.z );
        float v = 0.05 + 0.13 * smoothstep( -0.5, 0.95, d.y ) + 0.11 * smoothstep( 0.1, 0.8, d.z );
        v += 0.42 * card( az, -1.05, -0.55 ) * card( d.y, 0.05, 0.8 );
        v += 0.34 * card( az, 0.72, 0.98 ) * card( d.y, -0.6, 0.75 );
        v += 0.3 * card( abs( az ), 2.1, 2.6 ) * card( d.y, -0.3, 0.7 );
        v += 0.3 * smoothstep( 0.8, 0.9, d.y );
        ${graded ? GRADED : ''}
        gl_FragColor = vec4( v * ${GAIN.toFixed(1)} * vec3( 1.0, 0.99, 0.98 ), 1.0 );
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), mat));
  const lamps = new THREE.Mesh(lampDiscs(lampList()), new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.DoubleSide, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  lamps.material.color.setScalar(GAIN);
  scene.add(lamps);
  return scene;
}

function makeRooms(renderer, size, graded, real) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = real ? buildRealRoom(GAIN) : buildRoom(graded);
  const sharp = pmrem.fromScene(scene, 0, 0.1, 200, { size });
  const soft = pmrem.fromScene(scene, SPREAD, 0.1, 200, { size });
  pmrem.dispose();
  scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return { sharp: sharp.texture, soft: soft.texture, dispose() { sharp.dispose(); soft.dispose(); } };
}

// Diamonds. A watch draws its own stones, in light of their own, so the lamps do not reach them. In the case each stone is
// drawn once more, adding only what the lamps do: the glint off each facet's face (a diamond's returns 17 per cent, of a
// lamp some 60 times white), and the flashes from inside. For those the ray is bent in, turned back by a pavilion facet
// (one of eight, picked by where the ray is in the stone: an approximation, as real paths take two or more bounces) and let
// out at three indices, so red, green and blue leave by slightly different ways and a flash is often one pure colour: fire.
function gemGlints(room, turn) {
  return new THREE.ShaderMaterial({
    // tint: white; night darkens every colour a material holds as it falls (kit/night.js), and the glints go with it
    uniforms: { room: { value: room }, turn: { value: turn }, gain: { value: 1 / GAIN }, tint: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `varying vec3 vWorld; varying mat3 vStone;
      void main() {
        vec4 w = modelMatrix * vec4( position, 1.0 ); vWorld = w.xyz;
        vStone = mat3( modelMatrix );
        gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
      }`,
    fragmentShader: `uniform samplerCube room; uniform mat3 turn; uniform float gain; uniform vec3 tint; varying vec3 vWorld; varying mat3 vStone;
      // A little out of focus: a stone's facets are a pixel or two wide, so a lamp must stay in one for a few frames to be seen.
      vec3 lamps( vec3 d ) { return max( textureLod( room, turn * d, 1.6 ).rgb * gain - 1.2, 0.0 ) * 1.6; }
      void main() {
        vec3 n = normalize( cross( dFdx( vWorld ), dFdy( vWorld ) ) ), e = normalize( vWorld - cameraPosition );
        if ( dot( n, e ) > 0.0 ) n = - n;
        float f = 0.17 + 0.83 * pow( 1.0 - max( dot( - e, n ), 0.0 ), 5.0 );
        vec3 c = f * lamps( reflect( e, n ) );
        vec3 up = normalize( vStone[ 2 ] ), q = refract( e, n, 1.0 / 2.42 );
        // which pavilion facet turns the ray back: by the facet it came in through and the way it runs
        float k = floor( ( atan( n.y + 0.6 * q.y, n.x + 0.6 * q.x ) / 6.2831853 + 0.5 ) * 8.0 ) + 0.5, a = k / 8.0 * 6.2831853;
        vec3 side = normalize( vStone * vec3( cos( a ), sin( a ), 0.0 ) );
        vec3 p1 = normalize( 0.757 * up + 0.653 * side ), p2 = normalize( 0.757 * up - 0.653 * side );
        q = reflect( reflect( q, p1 ), p2 );
        if ( dot( q, up ) < 0.0 ) q = reflect( q, up );
        vec3 r = refract( q, - up, 2.395 ), g = refract( q, - up, 2.417 ), b = refract( q, - up, 2.439 );
        c += 0.5 * vec3( lamps( r ).r * step( 0.01, dot( r, r ) ), lamps( g ).g * step( 0.01, dot( g, g ) ), lamps( b ).b * step( 0.01, dot( b, b ) ) );
        gl_FragColor = vec4( min( c, 24.0 ) * tint * tint * tint, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}
/** A mesh is a cut stone when its material's tag says so, or, for watches built before the tag, by the mesh's name. */
function isGem(o) {
  const tag = o.material && o.material.userData && o.material.userData.sparkle;
  return tag && tag.gem !== undefined ? !!tag.gem : /^diamonds?$/i.test(o.name);
}

export function makeDisplay({ renderer, scene, room: roomSize = ROOM, graded = false }) {
  let on = false, real = false, rooms = null, glow = null, glints = null;
  let plain = null;                // in the real room: the metals put on the watch, and how they come off
  let stones = [];                 // the glints laid over the watch's gems
  let glareOn = true;              // false once it has proved too much for the device (see pace)
  let slow = 0, seen = 0, since = 0;   // of the frames now being judged: the slow ones, all of them, their seconds
  let worn = null;                 // Map(material -> what it had) of the watch in the case
  let around = 0;                  // where the lamps are on their circle, radians
  const turn = new THREE.Euler(), turnMat = new THREE.Matrix3(), m4 = new THREE.Matrix4();

  /** Puts the case's room on the watch's materials; strength is the room's by day (at night the scene's own is dimmed). */
  function wear(group, strength) {
    bare();
    if (!on || !group) return;
    if (real) plain = putOn(group);
    worn = new Map();
    const gems = [];
    group.traverse((o) => {
      if (o.isMesh && isGem(o)) gems.push(o);
      for (const m of [].concat(o.material || [])) {
        if (!m.isMeshStandardMaterial || worn.has(m)) continue;
        worn.set(m, { envMap: m.envMap, intensity: m.envMapIntensity, rotation: m.envMapRotation.clone() });
        const own = m.envMap ? m.envMapIntensity / GAIN : strength;
        const tag = (m.userData && m.userData.sparkle) || {};
        const sharp = tag.room ? tag.room === 'sharp' : m.roughness < ROUGH;
        m.envMap = sharp ? rooms.sharp : rooms.soft;
        m.envMapIntensity = own * (Number.isFinite(tag.strength) ? tag.strength : !sharp ? CALM : m.metalness < 0.5 && !m.transparent ? GLOSS : m.transparent && m.metalness < 0.5 ? GLASS : 1);
        if (plain && plain.metals.has(m)) { m.envMap = rooms.sharp; m.envMapIntensity = strength * strengthOf(m); }
        else if (plain && m.metalness >= 0.5) m.envMapIntensity = Math.min(m.envMapIntensity, strength);      // no metal gives back more light than reaches it
        m.envMapRotation.copy(turn);
      }
    });
    if (gems.length && !glints) glints = gemGlints(rooms.sharp, turnMat);
    stones = gems.map((o) => {
      const s = new THREE.Mesh(o.geometry, glints);
      s.name = 'glints'; s.raycast = () => {};
      o.add(s); s.updateMatrixWorld(true);
      return s;
    });
  }
  /** Takes the case's room off `copy`, a copy made of the material `m` while m wore it. */
  function strip(copy, m) {
    const was = worn && worn.get(m);
    if (was) { copy.envMap = was.envMap; copy.envMapIntensity = was.intensity; copy.envMapRotation.copy(was.rotation); }
  }
  function bare() {
    if (worn) for (const m of worn.keys()) strip(m, m);
    worn = null;
    if (plain) { plain.off(); plain = null; }
    for (const s of stones) s.removeFromParent();
    stones = [];
  }
  // The room's own turn, as three.js gives it to its shaders: the transpose (inverse) of the rotation.
  function aim() { turnMat.setFromMatrix4(m4.makeRotationFromEuler(turn)).transpose(); }
  aim();

  // ---- Glare ---------------------------------------------------------------------------------------------------------
  // Taken from the finished picture, so the scene is drawn once and its smoothing and tone mapping are the page's own.
  // The tone mapping (Neutral) leaves the brightest channel at 1 - d*d / (peak + d - s), d = 0.24, s = 0.76, whatever the
  // colour, so how far above white a pixel was can be read back from how close to 1 it came: 253 of 255 is about 4 times
  // white, 254 about 7, 255 14 or more. Nothing but a lamp in a mirror gets there: a white dial stays under 1.
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene();
  const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
  function makeGlow() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const quad = new THREE.Mesh(geometry); quad.frustumCulled = false; quadScene.add(quad);
    const pass = (uniforms, body, more = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: body, depthTest: false, depthWrite: false, toneMapped: false, ...more });
    const opts = { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    const target = () => new THREE.WebGLRenderTarget(1, 1, opts);
    return {
      w: 0, h: 0, quad, geometry, picture: null,
      hot: target(), star: target(), a: target(), b: target(),
      // Half size: what is hot, 0 to 1, in its own colour.
      pick: pass({ map: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D map; uniform vec2 px; varying vec2 vUv;
        vec3 hot( vec2 o ) { vec3 c = texture2D( map, vUv + o * px ).rgb; return c * smoothstep( 0.984, 1.0, max( c.r, max( c.g, c.b ) ) ); }
        void main() { gl_FragColor = vec4( 0.25 * ( hot( vec2( 0.5, 0.5 ) ) + hot( vec2( -0.5, 0.5 ) ) + hot( vec2( 0.5, -0.5 ) ) + hot( vec2( -0.5, -0.5 ) ) ), 1.0 ); }`),
      // Four short rays.
      rays: pass({ map: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D map; uniform vec2 px; varying vec2 vUv;
        void main() {
          vec3 c = vec3( 0.0 ); float w = 0.3;
          vec2 u = vec2( 0.966, 0.259 ) * px, v = vec2( -0.259, 0.966 ) * px;
          for ( int i = 1; i <= 8; i ++ ) {
            float t = float( i ) * 1.5 - 0.5;
            c += w * ( texture2D( map, vUv + u * t ).rgb + texture2D( map, vUv - u * t ).rgb + texture2D( map, vUv + v * t ).rgb + texture2D( map, vUv - v * t ).rgb );
            w *= 0.74;
          }
          gl_FragColor = vec4( c, 1.0 );
        }`),
      blur: pass({ map: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D map; uniform vec2 px; varying vec2 vUv;
        void main() {
          vec3 c = texture2D( map, vUv ).rgb * 0.2270270270;
          c += ( texture2D( map, vUv + px * 1.3846153846 ).rgb + texture2D( map, vUv - px * 1.3846153846 ).rgb ) * 0.3162162162;
          c += ( texture2D( map, vUv + px * 3.2307692308 ).rgb + texture2D( map, vUv - px * 3.2307692308 ).rgb ) * 0.0702702703;
          gl_FragColor = vec4( c, 1.0 );
        }`),
      sum: pass({ star: { value: null }, soft: { value: null } }, `uniform sampler2D star, soft; varying vec2 vUv;
        void main() { gl_FragColor = vec4( min( 0.55 * texture2D( star, vUv ).rgb + 0.9 * texture2D( soft, vUv ).rgb, 1.0 ), 0.0 ); }`,
      { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }),
    };
  }
  const size = new THREE.Vector2();
  /** Adds the glare to the frame just drawn. */
  function glare() {
    if (!glareOn) return;
    if (!glow) glow = makeGlow();
    renderer.getDrawingBufferSize(size);
    if (glow.w !== size.x || glow.h !== size.y) {
      glow.w = size.x; glow.h = size.y;
      if (glow.picture) glow.picture.dispose();
      glow.picture = new THREE.FramebufferTexture(size.x, size.y);
      glow.picture.minFilter = glow.picture.magFilter = THREE.LinearFilter;
      const part = (t, k) => t.setSize(Math.max(1, Math.round(size.x / k)), Math.max(1, Math.round(size.y / k)));
      part(glow.hot, 2); part(glow.star, 2); part(glow.a, 4); part(glow.b, 4);
    }
    const auto = renderer.autoClear, draw = (material, map, to, x, y) => {
      material.uniforms.map.value = map; material.uniforms.px.value.set(x, y);
      glow.quad.material = material; renderer.setRenderTarget(to); renderer.render(quadScene, quadCamera);
    };
    try {
      renderer.copyFramebufferToTexture(glow.picture);
      renderer.autoClear = false;    // every pass covers its whole target
      draw(glow.pick, glow.picture, glow.hot, 1 / size.x, 1 / size.y);
      draw(glow.rays, glow.hot.texture, glow.star, 1 / glow.hot.width, 1 / glow.hot.height);
      draw(glow.blur, glow.hot.texture, glow.a, 1 / glow.a.width, 0);
      draw(glow.blur, glow.a.texture, glow.b, 0, 1 / glow.b.height);
      glow.sum.uniforms.star.value = glow.star.texture; glow.sum.uniforms.soft.value = glow.b.texture;
      glow.quad.material = glow.sum;
      renderer.setRenderTarget(null); renderer.render(quadScene, quadCamera);
    } finally { renderer.setRenderTarget(null); renderer.autoClear = auto; }
  }

  return {
    get on() { return on; },
    /** Whether the light is the real room and not the jewel box. */
    get real() { return real; },
    get room() { return rooms.sharp; },
    get gain() { return GAIN; },
    /** On or off, and which of the two lights. Only the one in use keeps its maps. */
    set(to, realRoom = real) {
      on = !!to;
      if (!on || realRoom !== real) bare();
      if (realRoom !== real) {
        real = realRoom; if (rooms) rooms.dispose(); rooms = null;
        turn.set(0, 0, 0); aim(); scene.environmentRotation.copy(turn);
      }
      if (on && !rooms) { rooms = makeRooms(renderer, roomSize, graded, real); if (glints) glints.uniforms.room.value = rooms.sharp; }
    },
    /** The watch's own material, of one the real room has put in its place; else undefined. */
    original: originalOf,
    get glareOn() { return glareOn; },
    /** false: without the glare, for a weak graphics card. */
    allowGlare(yes) { glareOn = !!yes; },
    /** Told each frame's length: a device that stays under about 36 frames a second in the case goes without the glare. */
    pace(dt) {
      if (!on || !glareOn) return;
      seen++; since += dt; if (dt > 0.028) slow++;
      if (seen < 60 && since < 2) return;
      if (slow > seen * 0.75) glareOn = false;
      seen = slow = since = 0;
    },
    wear, bare, strip, glare,
    drift(dt) {
      if (!on || !worn || real) return;      // a room does not move
      around = (around + dt * 2 * Math.PI / DRIFT_S) % (2 * Math.PI);
      turn.set(DRIFT * Math.sin(around), DRIFT * (Math.cos(around) - 1), 0);
      aim();
      scene.environmentRotation.copy(turn);
      for (const m of worn.keys()) m.envMapRotation.copy(turn);
    },
    dispose() {
      bare();
      if (rooms) rooms.dispose();
      if (glints) glints.dispose();
      if (glow) {
        for (const t of [glow.hot, glow.star, glow.a, glow.b, glow.picture]) if (t) t.dispose();
        for (const m of [glow.pick, glow.rays, glow.blur, glow.sum]) m.dispose();
        glow.geometry.dispose();
      }
      rooms = glow = glints = null; on = false;
    },
  };
}
