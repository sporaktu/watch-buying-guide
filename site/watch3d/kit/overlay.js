// The overlay of the compare view: up to four watches laid over each other in one space. kit/bench.js draws each watch by
// itself into a picture here, with its depth, exactly as it looks alone; the last pass puts the pictures together:
//   - fill: at each pixel the watches are sorted by their depth, so two solid ones cut into each other as real things
//     would, and a see-through one is a single clear sheet, not a tangle of its own back and inside;
//   - tint: each watch is washed with its own colour, more when it is see-through, as its colours then say less;
//   - lines: every watch's outline is drawn over everything, whatever is in front of it. An outline-only watch also has the
//     edges inside it, where its depth jumps (the bezel, the lugs, the links).
// The crystal writes no depth and next to no colour, so it is drawn once more by itself for the outline: a watch's
// thickness is measured over its crystal.
import * as THREE from '../vendor/three.module.js';

const PIXELS = 2560 * 1440;      // the most a watch's picture holds: each is kept with four samples a pixel and a depth
const GLASS = 1;                 // the layer the crystals are also on
const LINE = 1.15;               // half an outline's width, CSS pixels
const WRIST_LINE = 1.35;         // slightly firmer outline on skin, with a dark contrast casing behind it
const WASH = { solid: 0.42, clear: 0.72 };
const WRIST_WASH = { solid: 0.0, clear: 0.44 };

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';

/** Last pass for n watches overlaid on one wrist (`arm` holds the room, arm, hair, ring and sleeve).
 *  Solid watches stay in natural colour; outlines get a thin dark contrast casing so they read clearly on every skin tone. */
function composeWristShader(n) {
  const each = (f) => Array.from({ length: n }, (_, i) => f(i)).join('\n');
  return `
    varying vec2 vUv;
    uniform vec2 px; uniform float near, far, mm, line;
    uniform sampler2D arm;
    uniform vec3 tint[ ${n} ]; uniform vec4 how[ ${n} ];   // how: opacity, wash, fillOn, innerOn
    uniform float rimOn[ ${n} ];
    ${each(i => `uniform sampler2D c${i}, d${i}, g${i};`)}
    float mmOf( float z ) { return near * far / ( far - z * ( far - near ) ); }
    ${each(i => `
    float solid${i}( vec2 o ) { vec2 p = clamp( vUv + o * px, vec2( 0.0 ), vec2( 1.0 ) ); return max( texture2D( c${i}, p ).a, texture2D( g${i}, p ).r ); }
    float deep${i}( vec2 o ) { return texture2D( d${i}, clamp( vUv + o * px, vec2( 0.0 ), vec2( 1.0 ) ) ).r; }
    vec2 edge${i}() {
      float m0 = solid${i}( vec2( 0.0 ) ), lo = m0, hi = m0, hlo = m0, hhi = m0;
      float outer = line * 1.75;
      for ( int k = 0; k < 8; k ++ ) {
        float a = float( k ) * 0.7853982; vec2 d = vec2( cos( a ), sin( a ) );
        float m = solid${i}( line * d ); lo = min( lo, m ); hi = max( hi, m );
        float mh = solid${i}( outer * d ); hlo = min( hlo, mh ); hhi = max( hhi, mh );
      }
      return vec2( hi - lo, hhi - hlo );
    }
    float inner${i}() {
      if ( solid${i}( vec2( 0.0 ) ) < 0.05 ) return 0.0;
      float z = deep${i}( vec2( 0.0 ) ); if ( z >= 1.0 ) return 0.0;
      float m = mmOf( z ), most = 0.0, w = max( 1.0, line * 0.75 );
      for ( int k = 0; k < 4; k ++ ) {
        float a = float( k ) * 0.7853982; vec2 o = w * vec2( cos( a ), sin( a ) );
        if ( solid${i}( o ) < 0.05 || solid${i}( - o ) < 0.05 ) continue;
        float p = deep${i}( o ), q = deep${i}( - o );
        if ( p < 1.0 && q < 1.0 ) most = max( most, abs( mmOf( p ) + mmOf( q ) - 2.0 * m ) );
      }
      float t = 0.16 + 1.6 * mm * w;
      return smoothstep( t, 2.4 * t, most );
    }`)}
    void main() {
      vec4 f[ ${n} ]; float z[ ${n} ]; vec4 rim = vec4( 0.0 ); float halo = 0.0;
      ${each(i => `{
        vec4 c = texture2D( c${i}, vUv );
        if ( how[ ${i} ].y > 0.001 ) {
          float light = dot( c.rgb, vec3( 0.3, 0.59, 0.11 ) );
          c.rgb = mix( c.rgb, tint[ ${i} ] * ( 0.14 * c.a + 1.12 * light ), how[ ${i} ].y );
        }
        f[ ${i} ] = c * how[ ${i} ].x * how[ ${i} ].z; z[ ${i} ] = deep${i}( vec2( 0.0 ) );
        if ( rimOn[ ${i} ] > 0.5 ) {
          vec2 eg = edge${i}();
          float inn = how[ ${i} ].w > 0.0 ? 0.75 * inner${i}() : 0.0;
          float k = mix( 0.45, 1.0, how[ ${i} ].x );
          float e = max( eg.x, inn ) * k;
          halo = max( halo, max( eg.y, inn * 0.85 ) * k );
          rim = rim + vec4( tint[ ${i} ] * e, e ) * ( 1.0 - 0.5 * rim.a );
        }
      }`)}
      for ( int a = 1; a < ${n}; a ++ ) for ( int b = a; b > 0; b -- ) if ( z[ b ] < z[ b - 1 ] ) {
        float t = z[ b ]; z[ b ] = z[ b - 1 ]; z[ b - 1 ] = t;
        vec4 u = f[ b ]; f[ b ] = f[ b - 1 ]; f[ b - 1 ] = u;
      }
      vec4 base = texture2D( arm, vUv );
      vec4 sum = vec4( 0.0 );
      for ( int a = 0; a < ${n}; a ++ ) sum += f[ a ] * ( 1.0 - sum.a );
      vec3 col = sum.rgb + base.rgb * ( 1.0 - sum.a );
      // Dark contrast casing behind every outline so bright watch colours read crisply on pale skin and light dials.
      col = mix( col, col * 0.25, clamp( halo * 0.75, 0.0, 0.75 ) );
      if ( rim.a > 1.0 ) rim /= rim.a;
      col = rim.rgb + col * ( 1.0 - rim.a );
      gl_FragColor = vec4( col, 1.0 );
    }`;
}

/** Simple split composite for Wipe mode (left of `split` from `a`, right from `b`), with optional watch outlines across the seam. */
function composeWipeShader() {
  return `
    varying vec2 vUv;
    uniform sampler2D a, b, ca, ga, cb, gb;
    uniform vec2 px; uniform float split, line, outlines;
    uniform vec3 tintA, tintB;
    float edgeOf( sampler2D c, sampler2D g, float r ) {
      float m0 = max( texture2D( c, vUv ).a, texture2D( g, vUv ).r ), lo = m0, hi = m0;
      for ( int k = 0; k < 8; k ++ ) {
        float ang = float( k ) * 0.7853982;
        vec2 p = clamp( vUv + r * vec2( cos( ang ), sin( ang ) ) * px, vec2( 0.0 ), vec2( 1.0 ) );
        float m = max( texture2D( c, p ).a, texture2D( g, p ).r );
        lo = min( lo, m ); hi = max( hi, m );
      }
      return hi - lo;
    }
    void main() {
      vec3 col = vUv.x < split ? texture2D( a, vUv ).rgb : texture2D( b, vUv ).rgb;
      if ( outlines > 0.5 ) {
        float ea = edgeOf( ca, ga, line ), ha = edgeOf( ca, ga, line * 1.75 );
        float eb = edgeOf( cb, gb, line ), hb = edgeOf( cb, gb, line * 1.75 );
        float halo = max( ha, hb );
        col = mix( col, col * 0.25, clamp( halo * 0.75, 0.0, 0.75 ) );
        vec4 rim = vec4( tintA * ea, ea );
        rim = rim + vec4( tintB * eb, eb ) * ( 1.0 - 0.5 * rim.a );
        if ( rim.a > 1.0 ) rim /= rim.a;
        col = rim.rgb + col * ( 1.0 - rim.a );
      }
      // Crisp 1 px divider along the split curtain.
      float seam = 1.0 - smoothstep( 0.5 * px.x, 1.5 * px.x, abs( vUv.x - split ) );
      col = mix( col, vec3( 0.94, 0.94, 0.91 ), seam * 0.85 );
      gl_FragColor = vec4( col, 1.0 );
    }`;
}

/** The last pass for n watches: a sampler cannot be picked by a number worked out as it runs, so it is written out. */
function composeShader(n) {
  const each = (f) => Array.from({ length: n }, (_, i) => f(i)).join('\n');
  return `
    varying vec2 vUv;
    uniform vec2 px; uniform float near, far, mm, line; uniform vec4 ground;
    uniform vec3 tint[ ${n} ]; uniform vec4 how[ ${n} ];   // how: opacity, wash, 1 to fill, 1 for the lines inside
    ${each(i => `uniform sampler2D c${i}, d${i}, g${i};`)}
    float mmOf( float z ) { return near * far / ( far - z * ( far - near ) ); }
    ${each(i => `
    float solid${i}( vec2 o ) { vec2 p = vUv + o * px; return max( texture2D( c${i}, p ).a, texture2D( g${i}, p ).r ); }
    float deep${i}( vec2 o ) { return texture2D( d${i}, vUv + o * px ).r; }
    float edge${i}() {
      float lo = solid${i}( vec2( 0.0 ) ), hi = lo;
      for ( int k = 0; k < 8; k ++ ) {
        float a = float( k ) * 0.7853982, m = solid${i}( line * vec2( cos( a ), sin( a ) ) );
        lo = min( lo, m ); hi = max( hi, m );
      }
      return hi - lo;
    }
    float inner${i}() {
      // how much the depth bends from one side to the other: a flat face bends none, however it is tilted
      float z = deep${i}( vec2( 0.0 ) ); if ( z >= 1.0 ) return 0.0;
      float m = mmOf( z ), most = 0.0, w = max( 1.0, line * 0.7 );
      for ( int k = 0; k < 4; k ++ ) {
        float a = float( k ) * 0.7853982; vec2 o = w * vec2( cos( a ), sin( a ) );
        float p = deep${i}( o ), q = deep${i}( - o );
        if ( p < 1.0 && q < 1.0 ) most = max( most, abs( mmOf( p ) + mmOf( q ) - 2.0 * m ) );
      }
      float t = 0.16 + 1.6 * mm * w;
      return smoothstep( t, 2.4 * t, most );
    }`)}
    void main() {
      vec4 f[ ${n} ]; float z[ ${n} ]; vec4 rim = vec4( 0.0 );
      ${each(i => `{
        vec4 c = texture2D( c${i}, vUv );
        float light = dot( c.rgb, vec3( 0.3, 0.59, 0.11 ) );
        c.rgb = mix( c.rgb, tint[ ${i} ] * ( 0.12 * c.a + 1.15 * light ), how[ ${i} ].y );
        f[ ${i} ] = c * how[ ${i} ].x * how[ ${i} ].z; z[ ${i} ] = deep${i}( vec2( 0.0 ) );
        float e = max( edge${i}(), how[ ${i} ].w > 0.0 ? 0.8 * inner${i}() : 0.0 ) * mix( 0.35, 1.0, how[ ${i} ].x );
        rim = rim + vec4( tint[ ${i} ] * e, e ) * ( 1.0 - 0.5 * rim.a );
      }`)}
      for ( int a = 1; a < ${n}; a ++ ) for ( int b = a; b > 0; b -- ) if ( z[ b ] < z[ b - 1 ] ) {
        float t = z[ b ]; z[ b ] = z[ b - 1 ]; z[ b - 1 ] = t;
        vec4 u = f[ b ]; f[ b ] = f[ b - 1 ]; f[ b - 1 ] = u;
      }
      vec4 sum = vec4( 0.0 );
      for ( int a = 0; a < ${n}; a ++ ) sum += f[ a ] * ( 1.0 - sum.a );
      sum += vec4( ground.rgb * ground.a, ground.a ) * ( 1.0 - sum.a );
      if ( rim.a > 1.0 ) rim /= rim.a;
      gl_FragColor = rim + sum * ( 1.0 - rim.a );
    }`;
}

export function makeOverlay({ renderer, scene, camera, pixels = PIXELS, samples = 4, ss = 1 }) {
  const msaa = Math.min(samples, renderer.capabilities.maxSamples || 4);
  const quadScene = new THREE.Scene(), quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(geometry); quad.frustumCulled = false; quadScene.add(quad);

  const layers = new Map();        // seat -> { picture, glass }
  const passes = new Map();        // how many watches -> the last pass's material (watch-only)
  const wristPasses = new Map();   // how many watches -> wrist overlay compose material
  let wipePass = null, armPic = null, wipePic = null;
  let scratch = null, w = 0, h = 0;
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false });
  const whiteTest = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false, depthTest: true, depthWrite: false });
  const copyRed = new THREE.ShaderMaterial({
    uniforms: { c: { value: null } }, vertexShader: VERTEX,
    fragmentShader: 'uniform sampler2D c; varying vec2 vUv; void main() { gl_FragColor = vec4( texture2D( c, vUv ).r, 0.0, 0.0, 1.0 ); }',
    depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
  });
  // From the picture with four samples a pixel, which all the watches share, to the watch's own.
  const pack = new THREE.ShaderMaterial({
    uniforms: { c: { value: null }, d: { value: null } }, vertexShader: VERTEX,
    fragmentShader: 'uniform sampler2D c, d; varying vec2 vUv; void main() { gl_FragColor = texture2D( c, vUv ); gl_FragDepth = texture2D( d, vUv ).r; }',
    depthFunc: THREE.AlwaysDepth, toneMapped: false, blending: THREE.NoBlending,
  });

  function picture(samples) {
    const t = new THREE.WebGLRenderTarget(w, h, { samples, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    // Drawn as if on the page's canvas: tone mapped, and in the screen's own encoding. That is what three.js does for a
    // headset's picture, and it keeps every shader the one the tiles use. The texture is then read as it is.
    t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.internalFormat = 'RGBA8';
    return t;
  }
  const free = (t) => { if (t) { t.depthTexture?.dispose(); t.dispose(); } };
  function drop(seat) { const l = layers.get(seat); if (l) { free(l.picture); free(l.glass); layers.delete(seat); } }
  /** Gives back the pictures: side by side has no use for them. */
  function rest() { for (const s of [...layers.keys()]) drop(s); free(scratch); free(armPic); free(wipePic); scratch = armPic = wipePic = null; w = h = 0; }

  /** Notes the crystals of a seat's watch. */
  function glassOf(seat) {
    for (const child of seat.group.children) child.traverse((o) => {
      if (o.isMesh && /crystal|glass/i.test(o.name) && [].concat(o.material).some(m => m.visible && m.transparent)) o.layers.enable(GLASS);
    });
  }

  const clear = new THREE.Color();
  function draw(show, { size, look, paint, ss: liveSS = ss }) {
    const W = Math.round(size.w * size.ratio * liveSS), H = Math.round(size.h * size.ratio * liveSS), k = Math.min(1, Math.sqrt(pixels / (W * H)));
    if (w !== Math.round(W * k) || h !== Math.round(H * k)) { rest(); w = Math.round(W * k); h = Math.round(H * k); }
    scratch ||= picture(msaa);
    const alpha = renderer.getClearAlpha(); renderer.getClearColor(clear);
    const ground = [clear.clone().convertLinearToSRGB(), alpha];
    for (const seat of [...layers.keys()]) if (!show.includes(seat)) drop(seat);
    try {
      for (const seat of show) {
        let l = layers.get(seat);
        if (!l) layers.set(seat, l = { picture: picture(0), glass: new THREE.WebGLRenderTarget(w, h, { samples: msaa, format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false }) });
        look(seat);
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(scratch);
        paint(seat);
        scene.overrideMaterial = white; camera.layers.set(GLASS);
        renderer.setRenderTarget(l.glass);
        renderer.render(scene, camera);
        scene.overrideMaterial = null; camera.layers.set(0);
        quad.material = pack; pack.uniforms.c.value = scratch.texture; pack.uniforms.d.value = scratch.depthTexture;
        renderer.setRenderTarget(l.picture);
        renderer.render(quadScene, quadCamera);
      }
    } finally {
      scene.overrideMaterial = null; camera.layers.set(0);
      renderer.setClearColor(clear, alpha);
      renderer.setRenderTarget(null);
    }
    const n = show.length;
    if (!passes.has(n)) {
      const uniforms = { px: { value: new THREE.Vector2() }, near: { value: 0 }, far: { value: 0 }, mm: { value: 0 }, line: { value: 0 }, ground: { value: new THREE.Vector4() },
        tint: { value: show.map(() => new THREE.Color()) }, how: { value: show.map(() => new THREE.Vector4()) } };
      for (let i = 0; i < n; i++) for (const t of 'cdg') uniforms[t + i] = { value: null };
      passes.set(n, new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: composeShader(n), depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }));
    }
    const u = passes.get(n).uniforms, dense = w / size.w;
    u.px.value.set(1 / w, 1 / h); u.near.value = camera.near; u.far.value = camera.far;
    u.mm.value = 1 / (size.scale * dense); u.line.value = Math.max(1, LINE * dense);
    u.ground.value.set(ground[0].r, ground[0].g, ground[0].b, ground[1]);
    show.forEach((seat, i) => {
      const l = layers.get(seat), line = seat.style === 'outline';
      u['c' + i].value = l.picture.texture; u['d' + i].value = l.picture.depthTexture; u['g' + i].value = l.glass.texture;
      u.tint.value[i].set(seat.tint).convertLinearToSRGB();   // the pass works in the screen's own values
      u.how.value[i].set(seat.opacity, seat.style === 'clear' ? WASH.clear : WASH.solid, line ? 0 : 1, line ? 1 : 0);
    });
    quad.material = passes.get(n);
    renderer.render(quadScene, quadCamera);
  }

  /** Draws the wrist overlay: `layers` (solid/see-through/outline over one shared arm), `wipe` (split curtain), or `flip` (active watch + optional outlines). */
  function drawWrist(show, { size, how = 'layers', split = 0.5, pair = [0, 1], flipIndex = 0, outlines = true, ss: liveSS = ss,
    lookBase, lookSeat, paintBase, paintWatch, paintFullSeat, depthArm }) {
    const W = Math.round(size.w * size.ratio * liveSS), H = Math.round(size.h * size.ratio * liveSS), k = Math.min(1, Math.sqrt(pixels / (W * H)));
    if (w !== Math.round(W * k) || h !== Math.round(H * k)) { rest(); w = Math.round(W * k); h = Math.round(H * k); }
    scratch ||= picture(msaa);
    armPic ||= picture(0);
    const alpha = renderer.getClearAlpha(); renderer.getClearColor(clear);
    const auto = renderer.autoClear;
    const ensureLayer = (seat) => {
      let l = layers.get(seat);
      if (!l) layers.set(seat, l = { picture: picture(0), glass: new THREE.WebGLRenderTarget(w, h, { samples: 0, format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false }) });
      return l;
    };
    const packTo = (dest) => {
      quad.material = pack; pack.uniforms.c.value = scratch.texture; pack.uniforms.d.value = scratch.depthTexture;
      renderer.setRenderTarget(dest);
      renderer.autoClear = true;
      renderer.render(quadScene, quadCamera);
    };
    const captureWatch = (seat) => {
      const l = ensureLayer(seat);
      lookSeat(seat);
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(scratch);
      renderer.autoClear = true;
      renderer.clear();
      // Pre-populate MSAA depth buffer with the shared arm + sleeve (colorWrite: false) so bracelets behind the wrist and dials under cuffs clip cleanly.
      depthArm(seat, true);
      renderer.autoClear = false;
      renderer.render(scene, camera);
      depthArm(seat, false);
      paintWatch(seat);
      packTo(l.picture);
      // Crystal outline mask: clear only scratch colour, keeping its arm+sleeve+watch depth buffer so a crystal under a cuff is occluded too.
      renderer.setRenderTarget(scratch);
      renderer.setClearColor(0x000000, 0);
      renderer.clearColor();
      scene.overrideMaterial = whiteTest; camera.layers.set(GLASS);
      renderer.autoClear = false;
      renderer.render(scene, camera);
      scene.overrideMaterial = null; camera.layers.set(0);
      quad.material = copyRed; copyRed.uniforms.c.value = scratch.texture;
      renderer.setRenderTarget(l.glass);
      renderer.autoClear = true;
      renderer.render(quadScene, quadCamera);
      return l;
    };

    for (const seat of [...layers.keys()]) if (!show.includes(seat)) drop(seat);
    const dense = w / Math.max(1, size.w);

    try {
      if (how === 'wipe' && show.length >= 2) {
        const seatA = show[Math.min(pair[0] || 0, show.length - 1)];
        let seatB = show[Math.min(pair[1] ?? 1, show.length - 1)];
        if (seatB === seatA) seatB = show.find(s => s !== seatA) || seatA;
        wipePic ||= picture(0);
        renderer.setClearColor(0x000000, 1);
        renderer.setRenderTarget(scratch);
        renderer.autoClear = true;
        paintFullSeat(seatA);
        packTo(armPic);
        renderer.setRenderTarget(scratch);
        renderer.autoClear = true;
        paintFullSeat(seatB);
        packTo(wipePic);
        let la = null, lb = null;
        if (outlines) { la = captureWatch(seatA); lb = captureWatch(seatB); }
        renderer.setRenderTarget(null);
        renderer.autoClear = true;
        if (!wipePass) {
          wipePass = new THREE.ShaderMaterial({
            uniforms: {
              a: { value: null }, b: { value: null }, ca: { value: null }, ga: { value: null }, cb: { value: null }, gb: { value: null },
              px: { value: new THREE.Vector2() }, split: { value: 0.5 }, line: { value: 1.35 }, outlines: { value: 0 },
              tintA: { value: new THREE.Color() }, tintB: { value: new THREE.Color() },
            },
            vertexShader: VERTEX, fragmentShader: composeWipeShader(), depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
          });
        }
        const u = wipePass.uniforms;
        u.a.value = armPic.texture; u.b.value = wipePic.texture;
        u.ca.value = la ? la.picture.texture : armPic.texture; u.ga.value = la ? la.glass.texture : armPic.texture;
        u.cb.value = lb ? lb.picture.texture : wipePic.texture; u.gb.value = lb ? lb.glass.texture : wipePic.texture;
        u.px.value.set(1 / w, 1 / h); u.split.value = Math.max(0.05, Math.min(0.95, split));
        u.line.value = Math.max(1, WRIST_LINE * dense); u.outlines.value = outlines ? 1 : 0;
        u.tintA.value.set(seatA.tint).convertLinearToSRGB();
        u.tintB.value.set(seatB.tint).convertLinearToSRGB();
        quad.material = wipePass;
        renderer.render(quadScene, quadCamera);
        return;
      }

      if (how === 'flip') {
        const active = show[Math.min(Math.max(0, flipIndex), show.length - 1)];
        const others = outlines ? show.filter(s => s !== active) : [];
        renderer.setClearColor(0x000000, 1);
        renderer.setRenderTarget(scratch);
        renderer.autoClear = true;
        paintFullSeat(active);
        packTo(armPic);
        for (const s of others) captureWatch(s);
        renderer.setRenderTarget(null);
        renderer.autoClear = true;
        if (!others.length) {
          quad.material = pack; pack.uniforms.c.value = armPic.texture; pack.uniforms.d.value = armPic.depthTexture;
          renderer.render(quadScene, quadCamera);
          return;
        }
        const n = others.length;
        if (!wristPasses.has(n)) {
          const uniforms = { px: { value: new THREE.Vector2() }, near: { value: 0 }, far: { value: 0 }, mm: { value: 0 }, line: { value: 0 }, arm: { value: null },
            tint: { value: Array.from({ length: n }, () => new THREE.Color()) }, how: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, rimOn: { value: new Array(n).fill(1) } };
          for (let i = 0; i < n; i++) for (const t of 'cdg') uniforms[t + i] = { value: null };
          wristPasses.set(n, new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: composeWristShader(n), depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }));
        }
        const u = wristPasses.get(n).uniforms;
        u.px.value.set(1 / w, 1 / h); u.near.value = camera.near; u.far.value = camera.far;
        u.mm.value = 1 / (Math.max(0.1, size.scale) * dense); u.line.value = Math.max(1, WRIST_LINE * dense);
        u.arm.value = armPic.texture;
        others.forEach((seat, i) => {
          const l = layers.get(seat);
          u['c' + i].value = l.picture.texture; u['d' + i].value = l.picture.depthTexture; u['g' + i].value = l.glass.texture;
          u.tint.value[i].set(seat.tint).convertLinearToSRGB();
          u.how.value[i].set(1, 0, 0, 1);   // outlines + inner bezel/case lines only
          u.rimOn.value[i] = 1;
        });
        quad.material = wristPasses.get(n);
        renderer.render(quadScene, quadCamera);
        return;
      }

      // Default: `layers` — capture each watch first (refreshing primary.shadow), then room + shared arm once into armPic,
      // then depth-sort & composite watches with high-contrast outlines over the shared arm.
      for (const seat of show) captureWatch(seat);
      lookBase();
      renderer.setClearColor(0x000000, 1);
      renderer.setRenderTarget(scratch);
      renderer.autoClear = true;
      paintBase();
      packTo(armPic);
      renderer.setRenderTarget(null);
      renderer.autoClear = true;
      const n = show.length;
      if (!wristPasses.has(n)) {
        const uniforms = { px: { value: new THREE.Vector2() }, near: { value: 0 }, far: { value: 0 }, mm: { value: 0 }, line: { value: 0 }, arm: { value: null },
          tint: { value: Array.from({ length: n }, () => new THREE.Color()) }, how: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, rimOn: { value: new Array(n).fill(1) } };
        for (let i = 0; i < n; i++) for (const t of 'cdg') uniforms[t + i] = { value: null };
        wristPasses.set(n, new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: composeWristShader(n), depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }));
      }
      const u = wristPasses.get(n).uniforms;
      u.px.value.set(1 / w, 1 / h); u.near.value = camera.near; u.far.value = camera.far;
      u.mm.value = 1 / (Math.max(0.1, size.scale) * dense); u.line.value = Math.max(1, WRIST_LINE * dense);
      u.arm.value = armPic.texture;
      show.forEach((seat, i) => {
        const l = layers.get(seat), line = seat.style === 'outline';
        u['c' + i].value = l.picture.texture; u['d' + i].value = l.picture.depthTexture; u['g' + i].value = l.glass.texture;
        u.tint.value[i].set(seat.tint).convertLinearToSRGB();
        u.how.value[i].set(seat.opacity, seat.style === 'clear' ? WRIST_WASH.clear : WRIST_WASH.solid, line ? 0 : 1, line ? 1 : 0);
        u.rimOn.value[i] = 1;
      });
      quad.material = wristPasses.get(n);
      renderer.render(quadScene, quadCamera);
    } finally {
      scene.overrideMaterial = null; camera.layers.set(0);
      renderer.autoClear = auto;
      renderer.setClearColor(clear, alpha);
      renderer.setRenderTarget(null);
    }
  }

  return {
    draw, drawWrist, drop, rest, glassOf,
    dispose() { rest(); for (const m of passes.values()) m.dispose(); for (const m of wristPasses.values()) m.dispose(); wipePass?.dispose(); white.dispose(); whiteTest.dispose(); copyRed.dispose(); pack.dispose(); geometry.dispose(); },
  };
}
