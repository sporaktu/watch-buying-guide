// Night: the studio goes dark and the lume glows.
//
// The stage owns one of these. `level` runs from 0 (day: everything exactly as it is without this file) to 1 (night).
// At night:
//   - the three lamps drop to a few per cent, and the rim lamp turns into a faint cool moonlight, so the case's outline
//     still reads; the studio's reflections drop with them;
//   - every material tagged `userData.lume = { color, strength }` glows: its emissive becomes the lume's colour;
//   - anything else that gives its own light (a ruby's emissive, an unlit tint or overlay) goes dark with the room;
//   - a halo: the lume alone is drawn again, small, into a target of its own (everything else as black, so what hides
//     the lume still hides its glow), blurred at four sizes and added over the frame.
// Nothing here is made, and nothing extra is drawn, until the level first leaves 0.

import * as THREE from '../vendor/three.module.js';

const NIGHT_SKY = new THREE.Color(0x05070b);   // the room at night, behind the watch
const MOON = new THREE.Color(0x8fa9d6);        // the rim lamp's colour at night: cool and grey
const LAMP_FLOOR = 0.035;                      // what the key and back lamps keep at night
const MOON_STRENGTH = 0.45;                    // the rim lamp at night (absolute, not a share of the day's)
// Where the moon is: up, to the right and a little behind, so it grazes the case's edges, lugs and bracelet and
// leaves the dial (which faces the viewer) to its lume.
const MOON_DIR = new THREE.Vector3(0.62, 0.5, -0.6).normalize();
const ENV_FLOOR = 0.006;                       // what the studio's reflections keep
const GLOW_CORE = 1.0;                         // the lume's own emissive at full strength (before tone mapping)
const HALO = 1.5;                              // the halo's strength
const LEVELS = 4;                              // blur sizes, each half the one before
const SHARES = [0.8, 0.45, 0.16, 0.05];        // how much of each goes into the halo

const smooth = (t) => t * t * (3 - 2 * t);

/** The parts of the stage night needs: its renderer, scene, camera and lamps ({ key, rim, back }). */
export function makeNight({ renderer, scene, camera, lamps }) {
  let level = 0;          // as drawn
  let target = 0;         // where it is going
  let t = 0;              // linear progress 0..1 behind `level` (level = smooth(t))
  let base = null;        // the lamps, studio and clear colour as the stage last set them (day)
  let watch = null;       // { materials: Map(material -> day state), meshes: [[mesh, glowMaterial(s)]] }
  let mood = null;        // another evening than this dark one (the wrist view's): { env, lamp, strength, color, dir, core, halo, follows }
  let glow = null;        // the halo's targets and materials, made on the first night frame

  // Each is taken just after the stage sets it by day (light() for the lamps and studio, restoreSettings() for the clear
  // colour), never while night has them.
  function captureLamps() {
    if (!base) captureClear();
    base.lamps = Object.fromEntries(Object.entries(lamps).map(([k, l]) => [k, { intensity: l.intensity, color: l.color.clone(), position: l.position.clone() }]));
    base.env = scene.environmentIntensity;
  }
  function captureClear() {
    if (!base) base = {};
    base.clear = renderer.getClearColor(new THREE.Color()); base.clearAlpha = renderer.getClearAlpha();
  }

  // The day state of each material of the watch, and the material each mesh wears in the halo's pass.
  const black = {};       // side -> a plain black material: hides the lume behind it, gives no light
  const blackFor = (side) => black[side] || (black[side] = new THREE.MeshBasicMaterial({ color: 0x000000, side }));
  const lumeGlow = new Map();   // day material -> its plain colour in the halo's pass
  function adopt(group) {
    forget();
    if (!group) return;
    const materials = new Map(), meshes = [];
    group.traverse((o) => {
      if (!o.isMesh && !o.isPoints && !o.isLine) return;
      const list = [].concat(o.material || []);
      const glows = list.map((m) => {
        if (!materials.has(m)) {
          const s = { emissive: m.emissive ? m.emissive.clone() : null, emissiveIntensity: m.emissiveIntensity,
            color: m.isMeshBasicMaterial && m.color ? m.color.clone() : null, uniforms: null, lume: lumeOf(m), stone: /^diamonds?$/i.test(o.name),
            // A map of its own to mirror (a stated trick of some watches) is not the studio's, so night dims it here.
            envMap: m.envMap && m.envMapIntensity !== undefined ? m.envMapIntensity : null };
          if (m.isShaderMaterial && m.uniforms) {
            s.uniforms = Object.entries(m.uniforms).filter(([, u]) => u && u.value && u.value.isColor).map(([k, u]) => [k, u.value.clone()]);
          }
          materials.set(m, s);
        }
        const s = materials.get(m);
        if (s.lume) {
          if (!lumeGlow.has(m)) lumeGlow.set(m, new THREE.MeshBasicMaterial({ color: s.lume.color.clone(), side: m.side, toneMapped: false }));
          return lumeGlow.get(m);
        }
        // What does not write depth (glass, tints, prints over other parts) hides nothing: left out of the halo's pass.
        if (m.transparent || !m.depthWrite || !m.colorWrite || !m.visible) return null;
        return blackFor(m.side);
      });
      if (o.isMesh) meshes.push([o, Array.isArray(o.material) ? glows : glows[0]]);
    });
    watch = { materials, meshes };
    shade();
  }
  function lumeOf(m) {
    const l = m.userData && m.userData.lume;
    if (!l || typeof l !== 'object') return null;
    const strength = Math.max(0, Math.min(1, Number(l.strength ?? 1)));
    let color;
    try { color = new THREE.Color(l.color ?? 0xffffff); } catch (e) { return null; }
    return strength > 0 ? { color, strength } : null;
  }
  // Puts the watch's materials back as they were by day (its materials may outlive this, as a strap's do).
  function forget() {
    if (watch) for (const [m, s] of watch.materials) dayOf(m, s);
    watch = null;
    for (const m of lumeGlow.values()) m.dispose();
    lumeGlow.clear();
  }
  /** Brings `copy`, a copy made of the material `m` while m was shaded for the night, back to its day. */
  function strip(copy, m) {
    const s = watch && watch.materials.get(m);
    if (s) dayOf(copy, s);
  }
  function dayOf(m, s) {
    if (s.emissive) { m.emissive.copy(s.emissive); m.emissiveIntensity = s.emissiveIntensity; }
    if (s.color) m.color.copy(s.color);
    if (s.uniforms) for (const [k, c] of s.uniforms) m.uniforms[k].value.copy(c);
    if (s.envMap !== null) m.envMapIntensity = s.envMap;
  }

  const tmp = new THREE.Color(), moonAt = new THREE.Vector3();
  // What a light keeps at level n of the way to its floor: by equal ratios, not equal steps, as the eye sees light
  // fall (half way to night is the square root of the floor, not half the light, which would still look like day).
  const dim = (floor, n) => Math.pow(floor, n);
  // Sets the lamps, studio, clear colour and materials for the level now. At level 0 everything is as by day.
  function shade() {
    if (!base || !base.lamps) captureLamps();
    const n = level;
    for (const [k, l] of Object.entries(lamps)) {
      const day = base.lamps[k];
      if (n === 0) { l.intensity = day.intensity; l.color.copy(day.color); l.position.copy(day.position); continue; }
      if (k === 'rim') {
        l.intensity = day.intensity + ((mood ? mood.strength : MOON_STRENGTH) - day.intensity) * n;
        l.color.copy(day.color).lerp(mood ? mood.color : MOON, n);
        const reach = day.position.distanceTo(l.target.position);
        moonAt.copy(l.target.position).addScaledVector(mood ? mood.dir : MOON_DIR, reach);
        l.position.copy(day.position).lerp(moonAt, n);
      } else {
        l.intensity = day.intensity * dim(mood ? mood.lamp : LAMP_FLOOR, n);
        l.color.copy(day.color);
      }
    }
    scene.environmentIntensity = n === 0 ? base.env : base.env * dim(mood ? mood.env : ENV_FLOOR, n);
    if (n === 0) renderer.setClearColor(base.clear, base.clearAlpha);
    else renderer.setClearColor(tmp.copy(base.clear).lerp(NIGHT_SKY, n), base.clearAlpha + (1 - base.clearAlpha) * n);
    if (!watch) return;
    // follows: in a light of the wrist view all that is not lume goes down as far as the room does, and the lume mirrors no more of that room than its neighbours.
    const left = mood && mood.follows ? dim(mood.env, n) : null;
    for (const [m, s] of watch.materials) {
      if (n === 0) { dayOf(m, s); continue; }
      if (left !== null && s.envMap !== null) m.envMapIntensity = s.envMap * left;
      if (s.lume) {
        m.emissive.copy(s.emissive).lerp(s.lume.color, n);
        m.emissiveIntensity = s.emissiveIntensity * (1 - n) + (mood ? mood.core : GLOW_CORE) * s.lume.strength * n;
        continue;
      }
      if (s.envMap !== null) m.envMapIntensity = s.envMap * dim(mood ? mood.env : ENV_FLOOR, n);
      // Anything else that lights itself goes dark with the room.
      if (s.emissive) m.emissiveIntensity = s.emissiveIntensity * Math.min(1 - n, left ?? 1);
      if (s.color) m.color.copy(s.color).multiplyScalar(left ?? 1 - 0.92 * n);
      if (s.uniforms) for (const [k, c] of s.uniforms) m.uniforms[k].value.copy(c).multiplyScalar(left !== null ? (s.stone ? Math.sqrt(left) : left) : 1 - (mood && s.stone ? 0.65 : 0.9) * n);   // a stone multiplies two of them, and keeps the light of a lamp-lit room
    }
    for (const [m, g] of lumeGlow) {
      const s = watch.materials.get(m);
      g.color.copy(s.lume.color).multiplyScalar(s.lume.strength * n);
    }
  }

  // ---- The halo ----------------------------------------------------------------------------------------------------
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeometry = new THREE.BufferGeometry();
  quadGeometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  quadGeometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(quadGeometry);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);

  const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  function makeGlow() {
    const gl = renderer.getContext();
    // A float target keeps the lume's brightness unclipped; without the extension the target is bytes and the colours
    // (which never pass 1 in that pass) still fit.
    const float = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    const opts = { type: float ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: false,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    const source = new THREE.WebGLRenderTarget(1, 1, { ...opts, depthBuffer: true });
    const across = [], down = [];
    for (let i = 0; i < LEVELS; i++) { across.push(new THREE.WebGLRenderTarget(1, 1, opts)); down.push(new THREE.WebGLRenderTarget(1, 1, opts)); }
    // A 9-tap gaussian along one direction, read with linear filtering (so 5 reads).
    const blur = new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, step: { value: new THREE.Vector2() } },
      vertexShader: VERTEX,
      fragmentShader: `uniform sampler2D map; uniform vec2 step; varying vec2 vUv;
        void main() {
          vec3 c = texture2D(map, vUv).rgb * 0.2270270270;
          c += (texture2D(map, vUv + step * 1.3846153846).rgb + texture2D(map, vUv - step * 1.3846153846).rgb) * 0.3162162162;
          c += (texture2D(map, vUv + step * 3.2307692308).rgb + texture2D(map, vUv - step * 3.2307692308).rgb) * 0.0702702703;
          gl_FragColor = vec4(c, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    // The sum of the blurs, on the frame: added, and brought from linear light to the screen's encoding.
    const sum = new THREE.ShaderMaterial({
      uniforms: { b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, strength: { value: 1 }, share: { value: new THREE.Vector4() } },
      vertexShader: VERTEX,
      // Mostly the small blurs: lume's halo is tight; the wide ones only soften its edge.
      fragmentShader: `uniform sampler2D b0, b1, b2, b3; uniform float strength; uniform vec4 share; varying vec2 vUv;
        void main() {
          vec3 g = texture2D(b0, vUv).rgb * share.x + texture2D(b1, vUv).rgb * share.y + texture2D(b2, vUv).rgb * share.z
                 + texture2D(b3, vUv).rgb * share.w;
          g = 1.0 - exp(-g * strength);
          vec3 c = pow(max(g, 0.0), vec3(1.0 / 2.2));
          gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));
        }`,
      depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    });
    return { source, across, down, blur, sum, w: 0, h: 0, gl };
  }
  function sizeGlow(w, h) {
    if (glow.w === w && glow.h === h) return;
    glow.w = w; glow.h = h;
    let x = Math.max(1, Math.round(w / 2)), y = Math.max(1, Math.round(h / 2));
    glow.source.setSize(x, y);
    for (let i = 0; i < LEVELS; i++) {
      x = Math.max(1, Math.round(x / 2)); y = Math.max(1, Math.round(y / 2));
      glow.across[i].setSize(x, y); glow.down[i].setSize(x, y);
    }
  }
  const size = new THREE.Vector2();
  /** Draws the halo over the frame just drawn. Called after the scene's own render, only while the level is above 0.
   *  paint, if given, draws the lume into the target it is handed, in place of the scene seen by the camera (kit/bench.js,
   *  which has several watches in one picture). */
  function halo(paint) {
    if (level === 0 || !watch || !watch.meshes.length) return;
    if (!glow) glow = makeGlow();
    renderer.getDrawingBufferSize(size);
    sizeGlow(size.x, size.y);
    const was = { target: renderer.getRenderTarget(), autoClear: renderer.autoClear, shadows: renderer.shadowMap.autoUpdate,
      clear: renderer.getClearColor(new THREE.Color()), clearAlpha: renderer.getClearAlpha(), background: scene.background };
    const worn = [];
    try {
      renderer.shadowMap.autoUpdate = false;
      renderer.autoClear = true;
      scene.background = null;
      renderer.setClearColor(0x000000, 1);
      for (const [mesh, g] of watch.meshes) {
        worn.push(mesh.material, mesh.visible);
        if (g === null || (Array.isArray(g) && g.every(x => x === null))) { mesh.visible = false; continue; }
        mesh.material = Array.isArray(g) ? g.map((x, i) => x || mesh.material[i]) : g;
      }
      renderer.setRenderTarget(glow.source);
      if (paint) paint(glow.source); else renderer.render(scene, camera);
    } finally {
      for (let i = 0; i < watch.meshes.length; i++) { const mesh = watch.meshes[i][0]; mesh.material = worn[2 * i]; mesh.visible = worn[2 * i + 1]; }
    }
    try {
      renderer.setClearColor(0x000000, 0);
      let from = glow.source;
      for (let i = 0; i < LEVELS; i++) {
        const a = glow.across[i], b = glow.down[i];
        quad.material = glow.blur;
        glow.blur.uniforms.map.value = from.texture;
        glow.blur.uniforms.step.value.set(1 / from.width, 0);
        renderer.setRenderTarget(a);
        renderer.render(quadScene, quadCamera);
        glow.blur.uniforms.map.value = a.texture;
        glow.blur.uniforms.step.value.set(0, 1 / a.height);
        renderer.setRenderTarget(b);
        renderer.render(quadScene, quadCamera);
        from = b;
      }
      quad.material = glow.sum;
      for (let i = 0; i < LEVELS; i++) glow.sum.uniforms[`b${i}`].value = glow.down[i].texture;
      glow.sum.uniforms.strength.value = HALO; glow.sum.uniforms.share.value.fromArray(mood ? mood.halo : SHARES);
      renderer.setRenderTarget(was.target);
      renderer.autoClear = false;
      renderer.render(quadScene, quadCamera);
    } finally {
      renderer.setRenderTarget(was.target);
      renderer.autoClear = was.autoClear;
      renderer.shadowMap.autoUpdate = was.shadows;
      renderer.setClearColor(was.clear, was.clearAlpha);
      scene.background = was.background;
    }
  }

  return {
    get level() { return level; },
    get on() { return target === 1; },
    get moving() { return level !== target; },
    /** The stage has just set its lamps and studio by day (light()): night works from these from now on. */
    lampsSet() { captureLamps(); shade(); },
    /** The evening to go to instead of the dark, or null; it counts from the next lampsSet(). */
    set mood(m) { mood = m; },
    /** The stage has just put its clear colour back (restoreSettings()). */
    clearSet() { captureClear(); shade(); },
    /** The watch now in the scene (or null): its materials are noted by day, then shaded for the level. */
    adopt, strip,
    /** Go to night (1) or day (0), or any level between; `now` skips the fade. */
    set(to, now) {
      target = Math.max(0, Math.min(1, Number(to) || 0));
      if (now) { t = target; level = target; shade(); }
    },
    /** Moves the fade on by dt seconds; true if the level changed. */
    step(dt) {
      if (level === target) return false;
      const dir = target > level ? 1 : -1;
      // From wherever the level is now (a fade turned back half way), along the same curve.
      if (smooth(t) !== level) t = inverse(level);
      t = Math.max(0, Math.min(1, t + dir * dt / 1.0));
      level = smooth(t);
      if ((dir > 0 && level >= target) || (dir < 0 && level <= target)) { level = target; t = target; }
      shade();
      return true;
    },
    halo,
    dispose() {
      forget();
      for (const m of Object.values(black)) m.dispose();
      quadGeometry.dispose();
      if (glow) {
        glow.source.dispose();
        for (const r of [...glow.across, ...glow.down]) r.dispose();
        glow.blur.dispose(); glow.sum.dispose();
        glow = null;
      }
    },
  };
}

// t for a level on the smoothstep curve (bisection: called only when a fade turns round).
function inverse(v) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (smooth(mid) < v) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
