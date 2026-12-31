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
const WASH = { solid: 0.42, clear: 0.72 };

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';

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
  const passes = new Map();        // how many watches -> the last pass's material
  let scratch = null, w = 0, h = 0;
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false });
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
  function rest() { for (const s of [...layers.keys()]) drop(s); free(scratch); scratch = null; w = h = 0; }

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

  return {
    draw, drop, rest, glassOf,
    dispose() { rest(); for (const m of passes.values()) m.dispose(); white.dispose(); pack.dispose(); geometry.dispose(); },
  };
}
