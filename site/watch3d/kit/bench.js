// The bench: up to four watches in one canvas, for the compare view (kit/compare.js, which owns the page round it). This
// file has the drawing only: what each watch is built in, the camera, side by side and overlay, light and night.
//
// One renderer, one scene, one canvas. The watches stand on the same spot in that scene and are drawn one at a time, each
// with the others hidden, so every one has the light, the shadows and the materials it has by itself in the stage. Side by
// side, each is drawn into its own part of the canvas (a scissored viewport). In the overlay each is drawn into a picture
// of its own, with its depth, and one last pass lays the pictures over each other (kit/overlay.js).
//
// Scale. All watches are drawn at the same number of pixels a millimetre. The stage's lens would not do: it stands 166 mm
// away, where a bezel 5 mm nearer comes out 3% wider. Here the camera stands FAR away with a lens to match, so depth makes
// under 0.5% between any two watches, and zooming narrows the lens instead of moving the camera. A view is a pose:
//   { up: 'y' | 'z', az, el, zoom, at: [x, y, z] }
// up 'y': the watch stands with 12 up, and az turns it about that axis (0 the front, 90 the crown's side), el looks down
// from 12. up 'z': the watch lies on its back, dial up, so thickness is height; az 0 looks from 6, 90 from 3.
import { join } from './load.js';
import * as THREE from '../vendor/three.module.js';
import { makeEnvironment, roomFor } from './env.js';
import { makeMaterials } from './materials.js';
import { makeNight } from './night.js';
import { makeDisplay, GROUND, LIGHT } from './display.js';
import { makeOverlay } from './overlay.js';
import { BAND, makeLamps, makeClock, clearGlass, freeGroup, optionsOf, soldAs, pixelRatioFor, texturesOf } from './stage.js';
import { pickQuality, watchOver, holdTo, shrinkData, forgetPictures } from './quality.js';

export const FAR = 1200;                      // mm from the camera to the point looked at
const DEPTH = 220;                            // mm drawn in front of that point and behind it
const SPAN = { whole: 84, head: 58 };         // mm across the smaller side of a tile at zoom 1: with the bracelets, and heads only
const HOME = { whole: -17, head: 4 };         // the height (z) of the point looked at, for the same two
const NARROW = 0.96;                          // a tile this wide for its height, or wider, is filled by its height
const BACK_AT = -2, MIDDLE_AT = 4;            // where every case back, or every case's middle, is put
export const ZOOM = { min: 0.45, max: 9 };
const REACH = 45;                             // mm the point looked at may be moved from the middle
const TURN_S = 40;                            // seconds for one turn of the slow turn
const FLIGHT_S = 0.8;
const D2R = Math.PI / 180;

// Anti-aliasing per quality tier. Each watch in a side-by-side grid occupies far fewer pixels than in the single view,
// so canvas 4x MSAA alone leaves steps on thin hands, bezel teeth and bright speculars (which MSAA shades only 1x/px).
// On `full`, each tile draws into one shared supersampled MSAA target and resolves in linear light onto its tile box;
// `pace()` steps supersampling down before touching glare or canvas scale. Lighter tiers avoid extra phone VRAM/cost.
const AA = {
  full:     { ss: 2,   samples: 8, maxTilePx: 3840 * 2160, maxWristTilePx: 2.4e6, overlayPixels: 3840 * 2160, overlaySamples: 8, overlaySS: 2 },
  tablet:   { ss: 1.5, samples: 4, maxTilePx: 1.8e6,       maxWristTilePx: 1.4e6, overlayPixels: 2560 * 1440, overlaySamples: 4, overlaySS: 1, lowDprOnly: true },
  light:    { ss: 1,   samples: 4, maxTilePx: 0,           maxWristTilePx: 0,     overlayPixels: 2560 * 1440, overlaySamples: 4, overlaySS: 1 },
  lightest: { ss: 1,   samples: 4, maxTilePx: 0,           maxWristTilePx: 0,     overlayPixels: 2560 * 1440, overlaySamples: 4, overlaySS: 1 },
};
const BLIT_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const BLIT_FRAG = `
  uniform sampler2D map;
  uniform vec2 uvMax, off, clampMin, clampMax;
  varying vec2 vUv;
  vec3 toLin( vec3 c ) { return mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( vec3( 0.04045 ), c ) ); }
  vec3 toSrgb( vec3 c ) { return mix( c * 12.92, 1.055 * pow( max( c, vec3( 0.0 ) ), vec3( 1.0 / 2.4 ) ) - 0.055, step( vec3( 0.0031308 ), c ) ); }
  vec4 tap( vec2 o ) {
    vec4 c = texture2D( map, clamp( vUv * uvMax + o, clampMin, clampMax ) );
    vec3 lin = c.a > 0.001 ? toLin( min( c.rgb / c.a, 1.0 ) ) * c.a + toLin( max( c.rgb - c.a, 0.0 ) ) : toLin( c.rgb );
    return vec4( lin, c.a );
  }
  void main() {
    vec4 s = 0.25 * ( tap( vec2( -off.x, -off.y ) ) + tap( vec2( off.x, -off.y ) )
                    + tap( vec2( -off.x,  off.y ) ) + tap( vec2( off.x,  off.y ) ) );
    vec3 rgb = s.a > 0.001 ? toSrgb( min( s.rgb / s.a, 1.0 ) ) * s.a + toSrgb( max( s.rgb - s.a, 0.0 ) ) : toSrgb( s.rgb );
    gl_FragColor = vec4( rgb, s.a );
  }`;

export { BAND };

export const VIEWS = {
  hero: { up: 'y', az: 24.6, el: 24.2 },
  front: { up: 'y', az: 0, el: 0 },
  side9: { up: 'z', az: -90, el: 0 },
  side3: { up: 'z', az: 90, el: 0 },
  from12: { up: 'z', az: 180, el: 0 },
  from6: { up: 'z', az: 0, el: 0 },
  back: { up: 'y', az: 180, el: 0 },
};

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), basis = new THREE.Matrix4();
/** A pose's direction from the point looked at to the camera, and the camera's turn. */
function aim(p, q) {
  const a = p.az * D2R, e = p.el * D2R, c = Math.cos(e);
  if (p.up === 'z') { Z.set(c * Math.sin(a), -c * Math.cos(a), Math.sin(e)); Y.set(0, 0, 1); }
  else { Z.set(c * Math.sin(a), Math.sin(e), c * Math.cos(a)); Y.set(0, 1, 0); }
  X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X);
  return q.setFromRotationMatrix(basis.makeBasis(X, Y, Z));
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ classic?: boolean, glare?: boolean, night?: boolean, time?: string, date?: string, reducedMotion?: boolean,
 *           families?: object[], onSizing(seat): void, onBuild?(seat): Promise | void, onStep?(seat, step, done?, of?): void, onError(seat, err): void, onLost(): void, onFrame?(): void }} options
 *        onBuild: a seat's turn to be built has come; what it returns is waited for. onStep: how far it has got, as the stage's
 *        families: as the stage's; onSizing: another size is being built in the seat, whose id and ref are already the new ones
 */
export async function makeBench(canvas, options) {
  await document.fonts.load('600 40px Jost');
  const reduced = !!options.reducedMotion, frozen = !!options.time, clock = makeClock(options.time, options.date);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
  const quality = pickQuality(), endWatch = watchOver();   // full on a desktop; lighter on a phone or a tablet
  holdTo(renderer, quality);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;   // each watch has a shadow map of its own; see paint()
  renderer.setClearColor(0x000000, 0);
  // Some watches listen on the renderer's canvas for presses, and would take one meant for a neighbour. They are built with
  // a renderer whose canvas is not on the page.
  const deaf = Object.create(renderer, { domElement: { value: document.createElement('canvas') } });

  const scene = new THREE.Scene(), root = new THREE.Group();
  const room = roomFor(renderer, quality);
  const dayRoom = scene.environment = makeEnvironment(renderer, room);
  scene.add(root);
  const camera = new THREE.PerspectiveCamera(4, 1, FAR - DEPTH, FAR + DEPTH);
  const { lamps, kitLight } = makeLamps(scene, Math.min(2048, quality.shadow || 2048));
  const night = makeNight({ renderer, scene, camera, lamps }), display = makeDisplay({ renderer, scene, room });
  display.allowGlare(options.glare !== false && quality.glare);
  const M = makeMaterials(renderer);
  clearGlass(M);
  const shared = new Set([dayRoom]);
  for (const v of Object.values(M)) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of texturesOf(v)) shared.add(t); }
  }
  const aaTier = AA[quality.id] || AA.light;
  const maxSamples = Math.max(0, renderer.capabilities.maxSamples || 0);
  const maxTex = Math.min(4096, renderer.capabilities.maxTextureSize || 4096);
  const overlay = makeOverlay({ renderer, scene, camera, pixels: aaTier.overlayPixels, samples: aaTier.overlaySamples, ss: aaTier.overlaySS });

  // One shared supersampled MSAA target reused across side-by-side tiles, plus its linear-light downsample quad.
  let tileRT = null, tileRTW = 0, tileRTH = 0, aaCut = aaTier.ss, activeAA = { ss: 1, samples: 4 };
  const blitScene = new THREE.Scene(), blitCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const blitGeo = new THREE.BufferGeometry();
  blitGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  blitGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const blitMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, uvMax: { value: new THREE.Vector2(1, 1) }, off: { value: new THREE.Vector2() }, clampMin: { value: new THREE.Vector2() }, clampMax: { value: new THREE.Vector2(1, 1) } },
    vertexShader: BLIT_VERT, fragmentShader: BLIT_FRAG, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
  });
  const blitQuad = new THREE.Mesh(blitGeo, blitMat); blitQuad.frustumCulled = false; blitScene.add(blitQuad);
  function restTile() { if (tileRT) { tileRT.dispose(); tileRT = null; tileRTW = tileRTH = 0; } }
  function ensureTileRT(w, h, samples) {
    if (tileRT && tileRTW === w && tileRTH === h && tileRT.samples === samples) return tileRT;
    restTile();
    const t = new THREE.WebGLRenderTarget(w, h, { samples, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.internalFormat = 'RGBA8';
    tileRT = t; tileRTW = w; tileRTH = h;
    return t;
  }

  const seats = [];
  let studio = 1, disposed = false, raf = 0, last = 0, frames = 0;
  let mode = 'side', bands = true, align = 'back', linked = true, dirty = true;
  let touched = null;   // the seat last turned or zoomed by hand: the others go to it when they are linked
  const size = { w: 0, h: 0, ratio: 1, cut: 1 };
  let wristOn = false, wristCmp = null, wristKit = null, wristStop = 'wearer', wristTicket = 0;
  let overlayHow = 'layers', wipeAt = 0.5, wipePair = [0, 1], flipIndex = 0, wristOutlines = true, wristBands = 'one';

  // ---- Light: the stage's, without a watch's own changes to it (about.light), so all are compared in the same light ----
  function relight(anew) {
    if (wristOn && wristCmp) {
      wristCmp.evening(night.level);
      dirty = true;
      return;
    }
    const on = !options.classic && !(night.on && night.level === 1);
    if (on === display.on && !anew) return;
    night.adopt(null);
    display.set(on);
    scene.environment = on ? display.room : dayRoom;
    if (!on) scene.environmentRotation.set(0, 0, 0);
    renderer.setClearColor(on ? GROUND : 0x000000, on ? 1 : 0);
    night.clearSet();
    for (const [k, l] of Object.entries(lamps)) {
      l.color.copy(kitLight[k].color); l.position.copy(kitLight[k].position);
      l.intensity = kitLight[k].strength * (on ? LIGHT[k] : 1);
    }
    studio = scene.environmentIntensity = on ? LIGHT.environment / display.gain : 1;
    night.lampsSet();
    dress();
  }
  /** The light of the room on every watch's materials. A copy made of a material meanwhile is of the material itself. */
  function dress() {
    night.adopt(null);
    if (wristOn && wristCmp) wristCmp.dressRoot(root); else display.wear(root, studio);
    night.adopt(root);
    root.traverse((o) => {
      for (const m of [].concat(o.material || [])) {
        m.clone = function () {
          const copy = Object.getPrototypeOf(this).clone.call(this);
          night.strip(copy, this);
          if (wristOn && wristCmp) wristCmp.strip(copy, this); else display.strip(copy, this);
          return copy;
        };
      }
    });
    dirty = true;
  }

  /** Restores the kit's base day lamps before wrist.light(lamps) applies the wrist room's lighting. */
  function resetKitLamps() {
    for (const [k, l] of Object.entries(lamps)) {
      l.color.copy(kitLight[k].color); l.position.copy(kitLight[k].position);
      l.intensity = kitLight[k].strength;
    }
    scene.environmentIntensity = 1;
  }
  /** Switches between watch-only and on-wrist in place without reloading any watches. */
  async function setWrist(on, opts = {}) {
    const mine = ++wristTicket;
    if (!on) {
      if (!wristOn) return true;
      wristOn = false;
      night.adopt(null);
      if (wristCmp) wristCmp.close(seats);
      night.mood = null;
      overlay.rest();
      camera.near = FAR - DEPTH; camera.far = FAR + DEPTH; camera.up.set(0, 1, 0);
      relight(true);
      dirty = true;
      return true;
    }
    if (!wristKit) wristKit = await join('./wrist-compare.js');
    if (disposed || mine !== wristTicket) return false;
    if (!wristCmp) {
      wristCmp = wristKit.makeWristCompare({
        renderer, scene, camera, lamps, quality, askedLook: opts.look,
        onSettingsChange: (what) => options.onWristSetting?.(what),
      });
    }
    const stop = opts.stop && wristKit.WRIST_STOPS[opts.stop] ? opts.stop : wristStop;
    if (wristOn) {
      let changed = false;
      if (opts.look && Object.keys(opts.look).length) changed = await wristCmp.applyLook(opts.look, seats, root) || changed;
      if (disposed || mine !== wristTicket) return false;
      if (typeof opts.mm === 'number' && opts.mm > 1) changed = wristCmp.applySize(opts.mm, seats, root) || changed;
      if (opts.stop && wristKit.WRIST_STOPS[opts.stop] && opts.stop !== wristStop) {
        wristStop = opts.stop;
        wristCmp.setStop(wristStop, root);
        if (!opts.keepPoses) for (const s of seats) s.wristPose = wristKit.wristPoseOf(wristStop);
        changed = true;
      }
      if (changed) { dress(); dirty = true; }
      return true;
    }
    night.adopt(null);
    display.set(false); display.bare();
    resetKitLamps();
    await wristCmp.open(seats, root, { mm: opts.mm, stop, look: opts.look });
    if (disposed || mine !== wristTicket) return false;
    wristOn = true;
    wristStop = wristCmp.stop;
    if (!opts.keepPoses) {
      for (const s of seats) s.wristPose = wristKit.wristPoseOf(wristStop);
    }
    overlay.rest();
    night.mood = wristCmp.mood;
    renderer.setClearColor(0x000000, 1);
    night.clearSet();
    night.lampsSet();
    dress();
    wristCmp.evening(night.level);
    slow.n = slow.t = 0;
    dirty = true;
    return true;
  }
  async function setWristLook(patch, passing = false) {
    if (!wristCmp) return false;
    if (wristOn) resetKitLamps();
    const ok = await wristCmp.applyLook(patch, seats, root, passing);
    if (wristOn && !disposed) {
      if (ok) {
        resetKitLamps();
        wristCmp.lamps();
        night.mood = wristCmp.mood;
        night.lampsSet();
        dress();
        wristCmp.evening(night.level);
        dirty = true;
      } else {
        wristCmp.lamps();
        night.lampsSet();
      }
    }
    return ok;
  }
  function setWristSize(mm) {
    if (!wristCmp) return false;
    const ok = wristCmp.applySize(mm, seats, root);
    if (ok && wristOn && !disposed) { dress(); wristCmp.evening(night.level); dirty = true; }
    return ok;
  }
  function setWristStop(stop) {
    if (!wristCmp || !wristKit || !wristKit.WRIST_STOPS[stop]) return false;
    wristStop = stop;
    if (wristOn) {
      resetKitLamps();
      wristCmp.setStop(stop, root);
      night.mood = wristCmp.mood;
      night.lampsSet();
      dress();
      wristCmp.evening(night.level);
    }
    for (const s of both(touched || seats[0])) s.wristPose = wristKit.wristPoseOf(stop);
    dirty = true;
    return true;
  }

  // ---- The watches ---------------------------------------------------------------------------------------------------
  const pose = (name = 'hero') => ({ ...VIEWS[name], zoom: 1, at: [0, 0, bands ? HOME.whole : HOME.head] });
  const defaultWristPose = () => ({ stop: wristStop, az: 0, el: 0, roll: 0, zoom: 1, at: [0, 0, 0] });
  function addSeat({ id, ref, strap }) {
    const wp0 = seats.length && seats[0].wristPose ? { ...seats[0].wristPose, at: [...seats[0].wristPose.at] } : defaultWristPose();
    const seat = {
      id, ref: ref || null, strap: strap || null, about: null, sold: null, built: null, group: null,
      rect: null, pose: seats.length ? { ...seats[0].pose, at: [...seats[0].pose.at] } : pose(), wristPose: wp0, wrist: null,
      glide: null, flight: null, turning: false,
      shown: true, style: 'solid', opacity: 1, tint: '#ffffff', back: 0, top: 0, reach: 0, shadow: null, due: true, gone: false,
    };
    seats.push(seat);
    return seat;
  }
  let queue = Promise.resolve();
  /** Builds a seat's watch, after those asked for before it. False when the seat was taken away meanwhile, or is to have
   *  another size. */
  function build(seat) {
    const ticket = seat.ticket || 0, over = () => seat.gone || disposed || (seat.ticket || 0) !== ticket;
    const job = queue.then(async () => {
      if (over()) return false;
      const step = (...what) => { if (options.onStep && !over()) options.onStep(seat, ...what); };
      if (options.onBuild) await options.onBuild(seat);
      if (over()) return false;
      const open = async () => {
        const mod = await join(`../watches/${seat.id}/index.js`, (n, of) => step('files', n, of)), a = mod.about;
        if (!a || a.id !== seat.id || typeof mod.build !== 'function') throw new Error(`watches/${seat.id}/index.js does not export about and build`);
        return { mod, a, own: optionsOf(a), ...(await soldAs(a, options.families)) };
      };
      let { mod, a, own, sold } = await open();
      if (over()) return false;
      const asked = seat.ref && own && !own.model(seat.ref) ? sold.model(seat.ref) : null;
      if (asked) { seat.id = asked.watch; ({ mod, a, own, sold } = await open()); if (over()) return false; }   // the reference of another size
      const straps = a.straps || null;
      const mine = {}, made = [];
      for (const [k, v] of Object.entries(M)) { if (v && v.isMaterial) made.push(mine[k] = v.clone()); else mine[k] = v; }
      const drop = () => { for (const m of made) m.dispose(); };
      let built;
      try {
        built = await mod.build({ M: mine, renderer: deaf, frozen,
          ...(straps ? { strap: straps.some(t => t.id === seat.strap) ? seat.strap : straps[0].id } : {}),
          ...(own ? { model: own.model(seat.ref) || own.first } : {}) });
        if (!built || !built.group || typeof built.tick !== 'function') throw new Error(`watches/${seat.id}/index.js: build() must return a group and a tick function`);
      } catch (err) { drop(); throw err; }
      seat.free = () => {
        if (seat.shadow) { seat.shadow.depthTexture?.dispose(); seat.shadow.dispose(); seat.shadow = null; }
        freeGroup(built.group, shared, typeof built.dispose === 'function' ? () => built.dispose() : null);
        drop();
      };
      if (over()) { seat.free(); return false; }
      step('parts');
      Object.assign(seat, { about: a, sold, straps, built, group: built.group });
      root.add(built.group);
      refit(seat);
      slow.n = slow.t = 0;
      return true;
    });
    queue = job.catch(() => {});
    return job;
  }
  /** The seat's watch has new parts: dress them, and measure it again. */
  function refit(seat) {
    seat.ref = seat.sold ? seat.built.model : null;
    seat.strap = seat.straps ? seat.built.strap : null;
    shrinkData(seat.group, quality, shared, texturesOf);
    seat.group.visible = true;
    seat.group.updateMatrixWorld(true);
    measure(seat);
    overlay.glassOf(seat);
    if (wristOn && wristCmp) wristCmp.fitSeat(seat, seats);
    seat.due = seat.painted = true;
    dress();
  }
  /** Another model or strap for a watch already built. A model of another size of its family is another watch: it is built
   *  in the seat, once the one before has been freed. */
  async function change(seat, { ref, strap }) {
    const b = seat.built, to = ref ? seat.sold && seat.sold.model(ref) : null;
    if (!b && !to) return false;
    const ticket = seat.ticket = (seat.ticket || 0) + 1;
    if (to && (!b || (to.watch && to.watch !== seat.id))) {
      empty(seat);
      Object.assign(seat, { id: to.watch, ref: to.ref });
      options.onSizing(seat);
      try { return await build(seat) && ticket === seat.ticket; } catch (err) { if (!seat.gone && ticket === seat.ticket) fail(seat, err); return false; }
    }
    if (ref ? !to : !(seat.straps && seat.straps.some(t => t.id === strap))) return false;
    if (wristOn && wristCmp && seat.wrist) wristCmp.unfitSeat(seat);
    let done;
    try { done = await (to ? b.setModel(to) : b.setStrap(strap)); } catch (err) { if (!seat.gone) fail(seat, err); return false; }
    if (!done || seat.gone || disposed || ticket !== seat.ticket) {
      if (!seat.gone && !disposed && wristOn && wristCmp && seat.group && !seat.wrist) { wristCmp.fitSeat(seat, seats); dress(); }
      return false;
    }
    refit(seat);
    return true;
  }
  function empty(seat) {
    if (seat.group) {
      night.adopt(null);
      if (wristOn && wristCmp) { wristCmp.bare(); wristCmp.unfitSeat(seat); } else display.bare();
      seat.free(); seat.group = seat.built = null; dress();
    }
    overlay.drop(seat);
    dirty = true;
  }
  function remove(seat) {
    const i = seats.indexOf(seat);
    if (i < 0) return;
    seats.splice(i, 1);
    seat.gone = true;
    empty(seat);
  }
  function fail(seat, err) { remove(seat); options.onError(seat, err); }

  const ray = new THREE.Raycaster(), v = new THREE.Vector3(), one = new THREE.Matrix4(), m4 = new THREE.Matrix4();
  /** From the finished meshes: the case back's lowest point, the crystal's highest, and half the case's width at 9 (or at
   *  3, should the crown be at 9). The lugs are left out of the heights, as they may reach below the back, and
   *  so is a date magnifier: makers give the thickness without it. */
  function measure(seat) {
    let back = Infinity, top = -Infinity, left = 0, right = 0;
    for (const child of seat.group.children) {
      if (BAND.test(child.name)) continue;
      child.traverseVisible((o) => {
        const p = o.isMesh && o.geometry.getAttribute('position');
        if (!p || [].concat(o.material).every(m => !m.visible)) return;
        for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
          if (o.isInstancedMesh) { o.getMatrixAt(k, one); m4.multiplyMatrices(o.matrixWorld, one); } else m4.copy(o.matrixWorld);
          for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).applyMatrix4(m4);
            const r2 = v.x * v.x + v.y * v.y;
            if (r2 < 225 && v.z < back) back = v.z;
            if (r2 < 36 && v.z > top) top = v.z;
            if (Math.abs(v.y) < 0.6) { if (-v.x > left) left = -v.x; if (v.x > right) right = v.x; }
          }
        }
      });
      // a flat crystal may have no points near its middle: what a line down the axis meets first is as high as any
      ray.set(v.set(0.05, 0.05, 60), to.set(0, 0, -1));
      const hit = ray.intersectObject(child, true).find(h => [].concat(h.object.material).some(m => m.visible));
      if (hit && hit.point.z > top) top = hit.point.z;
    }
    Object.assign(seat, { back, top, reach: Math.min(left, right) });
  }
  /** How far a watch stands above its place in the overlay (and in its tile, so that linked side views line up too). */
  const lift = (seat) => (!seat.group ? 0 : align === 'middle' ? (seat.back + seat.top) / 2 - MIDDLE_AT : seat.back - BACK_AT);

  // ---- The camera ----------------------------------------------------------------------------------------------------
  /** Pixels a millimetre at zoom 1, in a tile of w by h CSS pixels. */
  const fit = (r) => Math.min(r.h, r.w / NARROW) / (bands ? SPAN.whole : SPAN.head);
  const scaleOf = (seat) => { const r = seat.rect; return r ? fit(r) * seat.pose.zoom : 0; };
  const turnQ = new THREE.Quaternion(), to = new THREE.Vector3();
  /** Pixels a millimetre at the height of the dial, which from the front stands a little nearer than the point looked at. */
  function headScale(seat) {
    if (wristOn && wristCmp) return wristCmp.headScale(seat);
    const s = scaleOf(seat);
    if (!s) return 0;
    aim(seat.pose, turnQ);
    return s * FAR / (FAR - v.set(0, 0, 6).sub(to.set(...seat.pose.at)).dot(Z));
  }
  /** Puts the camera where the seat's pose says, for a picture w by h at s pixels a millimetre. Nothing of the watch moves:
   *  where it should stand lower, the camera stands higher. */
  function look(seat, w, h, s) {
    const p = seat.pose;
    camera.quaternion.copy(seat.flight ? seat.flight.q : aim(p, turnQ));
    camera.position.set(p.at[0], p.at[1], p.at[2] + lift(seat)).addScaledVector(to.set(0, 0, 1).applyQuaternion(camera.quaternion), FAR);
    camera.fov = 2 * Math.atan(h / s / 2 / FAR) / D2R; camera.aspect = w / h;
    if (mode === 'overlay' && size.w && size.h && (Math.abs(w - size.w) > 0.5 || Math.abs(h - size.h) > 0.5)) camera.setViewOffset(w, h, 0, 0, size.w, size.h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }
  const both = (seat) => (linked || mode === 'overlay' ? seats : [seat]);
  function copyPose(from) {
    for (const s of seats) if (s !== from) Object.assign(s, {
      pose: { ...from.pose, at: [...from.pose.at] },
      wristPose: from.wristPose ? { ...from.wristPose, at: [...from.wristPose.at] } : s.wristPose,
      glide: null, flight: from.flight && { ...from.flight }, turning: from.turning,
    });
  }
  function moved(seat) { if (both(seat).length > 1) copyPose(seat); dirty = true; }
  /** Stops what moves by itself. A flight cut short leaves the watch where it had got to. */
  function hold(seat) {
    for (const s of both(seat)) {
      if (s.flight) {
        const p = s.pose, d = to.set(0, 0, 1).applyQuaternion(s.flight.q);
        if (p.up === 'z') { p.el = Math.asin(d.z) / D2R; p.az = Math.atan2(d.x, -d.y) / D2R; } else { p.el = Math.asin(d.y) / D2R; p.az = Math.atan2(d.x, d.z) / D2R; }
      }
      s.flight = null; s.glide = null;
    }
  }
  /** Turns by degrees; a glide after it (degrees a second) dies away. */
  function turnBy(seat, az, el, glide) {
    if (wristOn && wristCmp) {
      for (const s of both(seat)) { s.glide = null; s.flight = null; }
      const wp = seat.wristPose;
      wp.az = Math.max(-180, Math.min(180, (wp.az + az + 540) % 360 - 180));
      wp.el = Math.max(-75, Math.min(75, wp.el + el));
      moved(seat);
      seat.glide = glide || null;
      return;
    }
    hold(seat);
    const p = seat.pose;
    p.az = (p.az + az) % 360; p.el = Math.max(-89.5, Math.min(89.5, p.el + el));
    moved(seat);
    seat.glide = glide || null;
  }
  /** Moves the point looked at by CSS pixels across the screen. */
  function panBy(seat, dx, dy) {
    if (wristOn && wristCmp) {
      for (const s of both(seat)) { s.glide = null; s.flight = null; }
      const wp = seat.wristPose, s = headScale(seat) || 1;
      const info = seat.rect ? wristCmp.lookSeat(seat, seat.rect.w, seat.rect.h, { noShift: true }) : null;
      v.set(-dx / s, dy / s, 0).applyQuaternion(info ? info.baseQuat : camera.quaternion).add(to.set(...wp.at));
      v.clampLength(0, REACH);
      wp.at = [v.x, v.y, v.z];
      moved(seat);
      return;
    }
    hold(seat);
    const p = seat.pose, s = scaleOf(seat) || 1, home = bands ? HOME.whole : HOME.head;
    aim(p, turnQ);
    v.set(-dx / s, dy / s, 0).applyQuaternion(turnQ).add(to.set(...p.at));
    to.set(0, 0, home); v.sub(to).clampLength(0, REACH).add(to);
    p.at = [v.x, v.y, v.z];
    moved(seat);
  }
  /** Zooms by a factor, keeping what is under (x, y), CSS pixels from the tile's middle, where it is. */
  function zoomBy(seat, factor, x = 0, y = 0) {
    if (wristOn && wristCmp && wristKit) {
      const wp = seat.wristPose, lim = wristKit.WRIST_ZOOM;
      const z = Math.max(lim.min, Math.min(lim.max, wp.zoom * factor));
      if (z === wp.zoom) return;
      for (const s of both(seat)) { s.glide = null; s.flight = null; }
      if (z < wp.zoom) {
        const t = wp.zoom > 1 ? Math.min(1, (wp.zoom - z) / (wp.zoom - 1)) : 1;
        wp.at = wp.at.map(c => c * (1 - t));
      }
      wp.zoom = z;
      moved(seat);
      return;
    }
    const p = seat.pose, z = Math.max(ZOOM.min, Math.min(ZOOM.max, p.zoom * factor)), k = z / p.zoom;
    if (k === 1) return;
    hold(seat);
    if (k > 1) panBy(seat, x * (1 / k - 1), y * (1 / k - 1));
    else {   // out: back towards the middle, reaching it at zoom 1
      const t = p.zoom > 1 ? Math.min(1, (p.zoom - z) / (p.zoom - 1)) : 1, home = bands ? HOME.whole : HOME.head;
      p.at = [p.at[0] * (1 - t), p.at[1] * (1 - t), p.at[2] + (home - p.at[2]) * t];
    }
    p.zoom = z;
    moved(seat);
  }
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  /** To a named view, or a pose. */
  function fly(seat, name, instant) {
    if (wristOn && wristCmp && wristKit) {
      if (typeof name === 'string' && wristKit.WRIST_STOPS[name]) {
        seat.glide = null; seat.flight = null;
        setWristStop(name);
        return;
      }
      if (name && typeof name === 'object' && name.stop) {
        seat.glide = null; seat.flight = null;
        seat.wristPose = { stop: wristKit.WRIST_STOPS[name.stop] ? name.stop : 'wearer', az: name.az || 0, el: name.el || 0, roll: name.roll || 0, zoom: name.zoom || 1, at: [...(name.at || [0, 0, 0])] };
        moved(seat);
        return;
      }
    }
    const end = typeof name === 'string' ? pose(name) : name, from = seat.flight ? seat.flight.q : aim(seat.pose, new THREE.Quaternion());
    seat.glide = null;
    seat.flight = instant || reduced || !raf ? null : { t: 0, a: from.clone(), b: aim(end, new THREE.Quaternion()), q: from.clone(), zoom: [seat.pose.zoom, end.zoom], at: [seat.pose.at, end.at] };
    seat.pose = seat.flight ? { ...end, zoom: seat.pose.zoom, at: [...seat.pose.at] } : { ...end, at: [...end.at] };
    moved(seat);
  }
  function setTurning(seat, on) {
    if (on && seat.flight) { hold(seat); moved(seat); }
    for (const s of both(seat)) { s.turning = on; if (on) s.glide = null; }
    dirty = true;
  }
  /** One step of time for the seats that move by themselves. Linked ones are moved by the first and copied. */
  function move(dt) {
    const movers = linked || mode === 'overlay' ? seats.slice(0, 1) : seats;
    // a glide belongs to the seat that was dragged
    for (const s of seats) {
      if (!s.glide) continue;
      const g = s.glide, k = Math.exp(-dt * 6);
      turnBy(s, g.az * dt, g.el * dt, Math.hypot(g.az, g.el) > 1.5 ? { az: g.az * k, el: g.el * k } : null);
    }
    for (const s of movers) {
      if (s.flight) {
        const f = s.flight, k = ease(f.t = Math.min(1, f.t + dt / FLIGHT_S));
        f.q.slerpQuaternions(f.a, f.b, k);
        s.pose.zoom = f.zoom[0] + (f.zoom[1] - f.zoom[0]) * k;
        s.pose.at = f.at[0].map((x, i) => x + (f.at[1][i] - x) * k);
        if (f.t >= 1) s.flight = null;
        moved(s);
      } else if (s.turning && !s.glide && !s.held && !(movers.length === 1 && seats.some(o => o.held || o.glide))) {
        if (wristOn && s.wristPose) s.wristPose.roll = (s.wristPose.roll + 360 / TURN_S * dt) % 360;
        else s.pose.az = (s.pose.az + 360 / TURN_S * dt) % 360;
        moved(s);
      }
    }
  }

  // ---- Drawing -------------------------------------------------------------------------------------------------------
  const drawn = { triangles: 0, calls: 0 };
  /** The scene with one watch in it, where the renderer now points. The camera is set already. */
  function paint(seat) {
    for (const s of seats) if (s.group) s.group.visible = s === seat;
    lamps.key.shadow.map = seat.shadow;
    renderer.shadowMap.needsUpdate = seat.due || !seat.shadow;
    renderer.render(scene, camera);
    seat.shadow = lamps.key.shadow.map; seat.due = false;
    // Its pictures are on the graphics card now: on a phone or a tablet the painted canvases are let go, as in the stage.
    if (seat.painted && !quality.keep && !seat.sold) forgetPictures(renderer, seat.group, shared, texturesOf, seat.straps ? BAND : null);
    seat.painted = false;
    drawn.triangles += renderer.info.render.triangles; drawn.calls += renderer.info.render.calls;
  }
  /** The part of a picture w by h that the seat's tile covers, from its lower left corner. */
  function part(seat, w, h) {
    const r = seat.rect, kx = w / size.w, ky = h / size.h, x = Math.round(r.x * kx), y = Math.round((size.h - r.y - r.h) * ky);
    return [x, y, Math.round((r.x + r.w) * kx) - x, Math.round((size.h - r.y) * ky) - y];
  }
  const buf = new THREE.Vector2();
  /** Sets the viewport (and scissor) in exact device pixels: three.js rounds in setViewport/setScissor but floors in
   *  setRenderTarget(null) after a shadow pass, so fractional pixels would otherwise jump by 1 px on every shadow frame. */
  function frameBox(x, y, w, h, clip) {
    const k = size.ratio, a = (x + 0.25) / k, b = (y + 0.25) / k, c = (w + 0.25) / k, d = (h + 0.25) / k;
    renderer.setViewport(a, b, c, d);
    if (clip) renderer.setScissor(a, b, c, d);
  }
  const lit = (seat) => seat.group && seat.rect && (mode === 'side' || (seat.shown && seat.opacity > 0));
  const setBands = (seat, vis) => { if (seat.group) for (const c of seat.group.children) if (BAND.test(c.name)) c.visible = vis; };
  function drawWristFrame(when) {
    const show = seats.filter(s => s.group && s.rect && (mode === 'side' || overlayHow !== 'layers' || (s.shown && s.opacity > 0)));
    drawn.triangles = drawn.calls = 0;
    wristCmp.evening(night.level);
    if (show.length) show[frames++ % show.length].due = true;
    if (!raf) for (const s of show) s.due = true;
    for (const s of [...show]) {
      wristCmp.lookSeat(s, s.rect.w, s.rect.h);
      try { s.built.tick(new Date(when.getTime()), step.dt, camera); } catch (err) { show.splice(show.indexOf(s), 1); fail(s, err); }
    }
    renderer.getDrawingBufferSize(buf);
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    frameBox(0, 0, buf.x, buf.y);

    if (mode === 'side' || !show.length) {
      renderer.clear();
      for (const s of show) setBands(s, true);   // on the wrist in a grid every watch wears its band
      const boxes = show.map(s => part(s, buf.x, buf.y));
      const maxVW = boxes.reduce((m, b) => Math.max(m, b[2]), 0), maxVH = boxes.reduce((m, b) => Math.max(m, b[3]), 0);
      const allowSS = aaTier.ss > 1 && (!aaTier.lowDprOnly || size.ratio < 1.5);
      let ss = allowSS ? aaCut : 1;
      const capPx = aaTier.maxWristTilePx || aaTier.maxTilePx;
      if (ss > 1 && maxVW > 0 && maxVH > 0) {
        ss = Math.min(ss, Math.sqrt(capPx / (maxVW * maxVH)), maxTex / maxVW, maxTex / maxVH);
        if (ss < 1.15) ss = 1;
      }
      const rtSamples = Math.min(aaTier.samples, maxSamples);
      const freeCapH = !linked && show.length > 2 ? 360 : undefined;
      if (show.length && ss > 1) {
        const rtW = Math.max(1, Math.round(maxVW * ss)), rtH = Math.max(1, Math.round(maxVH * ss));
        const rt = ensureTileRT(rtW, rtH, rtSamples);
        activeAA = { ss: +ss.toFixed(3), samples: rtSamples, tileRT: [rtW, rtH] };
        const auto = renderer.autoClear;
        let linkedDone = false;
        for (let i = 0; i < show.length; i++) {
          const s = show[i], [vx, vy, vw, vh] = boxes[i];
          if (vw < 1 || vh < 1) continue;
          const tw = Math.min(rtW, Math.max(1, Math.round(vw * ss))), th = Math.min(rtH, Math.max(1, Math.round(vh * ss)));
          const camInfo = wristCmp.lookSeat(s, Math.max(1, vw) / size.ratio, Math.max(1, vh) / size.ratio);
          if (!linked || !linkedDone) { wristCmp.prepareBackdrop(camInfo, tw, th, { shared: true, ...(freeCapH ? { capH: freeCapH } : {}) }); linkedDone = true; }
          wristCmp.prepareSeat(s);
          rt.viewport.set(0, 0, tw, th); rt.scissorTest = false;
          renderer.setScissorTest(false);
          renderer.setRenderTarget(rt);
          paint(s);
          renderer.setRenderTarget(null);
          renderer.setScissorTest(true);
          frameBox(vx, vy, vw, vh, true);
          blitMat.uniforms.map.value = rt.texture;
          blitMat.uniforms.uvMax.value.set(tw / rtW, th / rtH);
          blitMat.uniforms.off.value.set(0.25 * (tw / vw) / rtW, 0.25 * (th / vh) / rtH);
          blitMat.uniforms.clampMin.value.set(0.5 / rtW, 0.5 / rtH);
          blitMat.uniforms.clampMax.value.set((tw - 0.5) / rtW, (th - 0.5) / rtH);
          renderer.autoClear = false;
          renderer.render(blitScene, blitCamera);
          renderer.autoClear = auto;
        }
        renderer.setScissorTest(false);
        frameBox(0, 0, buf.x, buf.y);
      } else {
        if (tileRT) restTile();
        activeAA = { ss: 1, samples: 4 };
        let linkedDone = false;
        for (let i = 0; i < show.length; i++) {
          const s = show[i], [vx, vy, vw, vh] = boxes[i];
          if (vw < 1 || vh < 1) continue;
          const camInfo = wristCmp.lookSeat(s, Math.max(1, vw) / size.ratio, Math.max(1, vh) / size.ratio);
          if (!linked || !linkedDone) { wristCmp.prepareBackdrop(camInfo, vw, vh, { shared: true, ...(freeCapH ? { capH: freeCapH } : {}) }); linkedDone = true; }
          wristCmp.prepareSeat(s);
          renderer.setRenderTarget(null);
          renderer.setScissorTest(true);
          frameBox(vx, vy, vw, vh, true);
          paint(s);
        }
        renderer.setScissorTest(false);
        frameBox(0, 0, buf.x, buf.y);
      }
    } else {
      if (tileRT) restTile();
      const ovSS = aaTier.overlaySS > 1 ? Math.min(aaTier.overlaySS, aaCut) : 1;
      activeAA = { ss: ovSS, samples: Math.min(aaTier.overlaySamples, maxSamples) };
      size.scale = headScale(show[0]);
      const primary = overlayHow === 'layers' ? (show.find(s => s.style === 'solid') || show[0]) : show[Math.min(flipIndex, show.length - 1)];
      const r0 = show[0].rect;
      const bw = Math.max(1, Math.round(r0.w * size.ratio * ovSS)), bh = Math.max(1, Math.round(r0.h * size.ratio * ovSS));
      overlay.drawWrist(show, {
        size, how: overlayHow, split: wipeAt, pair: wipePair, flipIndex, outlines: wristOutlines, ss: ovSS,
        lookBase: () => {
          const camInfo = wristCmp.lookSeat(show[0], r0.w, r0.h, { noShift: true });
          wristCmp.prepareBackdrop(camInfo, bw, bh, { shared: true });
        },
        lookSeat: (s) => { wristCmp.lookSeat(s, r0.w, r0.h); },
        paintBase: () => {
          for (const s of seats) if (s.group) s.group.visible = false;
          wristCmp.prepareOverlayBase(show, primary);
          const hadSh = renderer.shadowMap.enabled;
          lamps.key.shadow.map = primary.shadow;
          renderer.shadowMap.enabled = !!primary.shadow;
          renderer.shadowMap.needsUpdate = false;
          renderer.render(scene, camera);
          renderer.shadowMap.enabled = hadSh;
          drawn.triangles += renderer.info.render.triangles; drawn.calls += renderer.info.render.calls;
        },
        depthArm: (s, on) => {
          for (const o of seats) if (o.group) o.group.visible = false;
          wristCmp.prepareOverlayDepth(s, primary, on);
        },
        paintWatch: (s) => {
          // In Layers: default 'one' keeps only the primary watch's band so bands don't tangle while the wrist always wears one.
          // In Flip/Wipe outline capture: heads only so silhouettes around the active watch stay clean.
          setBands(s, overlayHow === 'layers' && (wristBands === 'all' || s === primary));
          wristCmp.setArmVisible(false);
          paint(s);
          wristCmp.setArmVisible(true);
        },
        paintFullSeat: (s) => {
          setBands(s, true);
          const camInfo = wristCmp.lookSeat(s, r0.w, r0.h);
          wristCmp.prepareBackdrop(camInfo, bw, bh, { shared: true });
          wristCmp.prepareSeat(s);
          paint(s);
        },
      });
    }
    if (night.level > 0) {
      wristCmp.mute(true);
      night.halo(glow);
      wristCmp.mute(false);
    }
    for (const s of seats) if (s.group) { s.group.visible = true; setBands(s, true); }
  }
  function draw() {
    const when = clock();
    if (wristOn && wristCmp) { drawWristFrame(when); return; }
    const show = seats.filter(lit);
    drawn.triangles = drawn.calls = 0;
    for (const s of seats) if (s.group) for (const c of s.group.children) if (BAND.test(c.name)) c.visible = bands;
    // The lamps do not move against a watch, so its shadows change only with its hands: one watch's are drawn a frame.
    if (show.length) show[frames++ % show.length].due = true;
    if (!raf) for (const s of show) s.due = true;
    for (const s of [...show]) {
      look(s, s.rect.w, s.rect.h, scaleOf(s));
      try { s.built.tick(new Date(when.getTime()), step.dt, camera); } catch (err) { show.splice(show.indexOf(s), 1); fail(s, err); }
    }
    renderer.getDrawingBufferSize(buf);
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    frameBox(0, 0, buf.x, buf.y);
    if (mode === 'side' || !show.length) {
      renderer.clear();
      const boxes = show.map(s => part(s, buf.x, buf.y));
      const maxVW = boxes.reduce((m, b) => Math.max(m, b[2]), 0), maxVH = boxes.reduce((m, b) => Math.max(m, b[3]), 0);
      const allowSS = aaTier.ss > 1 && (!aaTier.lowDprOnly || size.ratio < 1.5);
      let ss = allowSS ? aaCut : 1;
      if (ss > 1 && maxVW > 0 && maxVH > 0) {
        ss = Math.min(ss, Math.sqrt(aaTier.maxTilePx / (maxVW * maxVH)), maxTex / maxVW, maxTex / maxVH);
        if (ss < 1.15) ss = 1;
      }
      const rtSamples = Math.min(aaTier.samples, maxSamples);
      if (show.length && ss > 1) {
        const rtW = Math.max(1, Math.round(maxVW * ss)), rtH = Math.max(1, Math.round(maxVH * ss));
        const rt = ensureTileRT(rtW, rtH, rtSamples);
        activeAA = { ss: +ss.toFixed(3), samples: rtSamples, tileRT: [rtW, rtH] };
        const auto = renderer.autoClear;
        for (let i = 0; i < show.length; i++) {
          const s = show[i], [vx, vy, vw, vh] = boxes[i];
          if (vw < 1 || vh < 1) continue;
          const tw = Math.min(rtW, Math.max(1, Math.round(vw * ss))), th = Math.min(rtH, Math.max(1, Math.round(vh * ss)));
          rt.viewport.set(0, 0, tw, th); rt.scissorTest = false;
          renderer.setScissorTest(false);
          renderer.setRenderTarget(rt);
          look(s, Math.max(1, vw) / size.ratio, Math.max(1, vh) / size.ratio, scaleOf(s));
          paint(s);
          // Resolve and downsample in linear light onto the tile's exact device-pixel viewport.
          renderer.setRenderTarget(null);
          renderer.setScissorTest(true);
          frameBox(vx, vy, vw, vh, true);
          blitMat.uniforms.map.value = rt.texture;
          blitMat.uniforms.uvMax.value.set(tw / rtW, th / rtH);
          blitMat.uniforms.off.value.set(0.25 * (tw / vw) / rtW, 0.25 * (th / vh) / rtH);
          blitMat.uniforms.clampMin.value.set(0.5 / rtW, 0.5 / rtH);
          blitMat.uniforms.clampMax.value.set((tw - 0.5) / rtW, (th - 0.5) / rtH);
          renderer.autoClear = false;
          renderer.render(blitScene, blitCamera);
          renderer.autoClear = auto;
        }
        renderer.setScissorTest(false);
        frameBox(0, 0, buf.x, buf.y);
      } else {
        if (tileRT) restTile();
        activeAA = { ss: 1, samples: 4 };
        renderer.setScissorTest(true);
        for (let i = 0; i < show.length; i++) {
          const s = show[i], [vx, vy, vw, vh] = boxes[i];
          frameBox(vx, vy, vw, vh, true);
          look(s, Math.max(1, vw) / size.ratio, Math.max(1, vh) / size.ratio, scaleOf(s));
          paint(s);
        }
        renderer.setScissorTest(false);
        frameBox(0, 0, buf.x, buf.y);
      }
    } else {
      if (tileRT) restTile();
      const ovSS = aaTier.overlaySS > 1 ? Math.min(aaTier.overlaySS, aaCut) : 1;
      activeAA = { ss: ovSS, samples: Math.min(aaTier.overlaySamples, maxSamples) };
      size.scale = scaleOf(show[0]);
      overlay.draw(show, { size, ss: ovSS, look: (s) => look(s, s.rect.w, s.rect.h, scaleOf(s)), paint });
    }
    // Not over the overlay: it takes a white dial's tint and the outlines for reflections, and blurs what is to be measured.
    if (display.on && mode === 'side') display.glare();
    if (night.level > 0) night.halo(glow);
    for (const s of seats) if (s.group) s.group.visible = true;
  }
  /** The night's halo draws the lume once more, small, into `target`: here a watch at a time, each where it is seen. */
  function glow(target) {
    const all = mode === 'overlay';
    if (wristOn && wristCmp) {
      const ready = seats.filter(s => s.group && s.rect);
      let show = ready;
      if (all) {
        if (overlayHow === 'flip') show = ready.length ? [ready[Math.min(flipIndex, ready.length - 1)]] : [];
        else if (overlayHow === 'wipe' && ready.length >= 2) show = [ready[Math.min(wipePair[0] || 0, ready.length - 1)], ready[Math.min(wipePair[1] ?? 1, ready.length - 1)]];
        else show = ready.filter(s => s.shown && s.opacity > 0 && s.style !== 'outline');
      }
      renderer.clear();
      renderer.autoClear = false;
      target.scissorTest = true;
      show.forEach((s, idx) => {
        const r = part(s, target.width, target.height);
        if (all && overlayHow === 'wipe' && show.length === 2) {
          const sx = Math.round(r[0] + r[2] * wipeAt);
          if (idx === 0) target.scissor.set(r[0], r[1], Math.max(0, sx - r[0]), r[3]);
          else target.scissor.set(sx, r[1], Math.max(0, r[0] + r[2] - sx), r[3]);
          target.viewport.set(...r);
        } else {
          target.viewport.set(...r); target.scissor.set(...r);
        }
        renderer.setRenderTarget(target);
        for (const o of seats) if (o.group) o.group.visible = o === s;
        wristCmp.lookSeat(s, s.rect.w, s.rect.h, { muted: true });
        wristCmp.prepareSeat(s, { showBackdrop: false, showArm: true, muted: true });
        renderer.render(scene, camera);
      });
      target.scissorTest = false;
      target.viewport.set(0, 0, target.width, target.height); target.scissor.copy(target.viewport);
      return;
    }
    const show = seats.filter(s => lit(s) && !(all && s.style === 'outline'));
    renderer.clear();
    renderer.autoClear = false;
    target.scissorTest = true;
    for (const s of show) {
      const r = part(s, target.width, target.height);
      target.viewport.set(...r); target.scissor.set(...r);
      renderer.setRenderTarget(target);
      for (const o of seats) if (o.group) o.group.visible = o === s;
      look(s, s.rect.w, s.rect.h, scaleOf(s));
      renderer.render(scene, camera);
    }
    target.scissorTest = false;
    target.viewport.set(0, 0, target.width, target.height); target.scissor.copy(target.viewport);
  }

  // A device that cannot keep 30 frames a second steps down supersampling first, then glare (display.pace), then canvas scale.
  const slow = { n: 0, t: 0 };
  function pace(dt) {
    if (seats.some(s => !s.group)) return;   // a watch is being built, which holds the page up: that says nothing of the device
    if (aaCut > 1) {
      slow.n++; slow.t += dt;
      if (slow.t < 2) return;
      if (slow.t / slow.n > 1 / 30) { aaCut = aaCut > 1.5 ? 1.5 : 1; if (aaCut === 1) restTile(); dirty = true; }
      slow.n = slow.t = 0;
      return;
    }
    display.pace(dt);
    if (display.on && display.glareOn && options.glare !== false) return;
    slow.n++; slow.t += dt;
    if (slow.t < 2) return;
    if (slow.t / slow.n > 1 / 30 && size.cut > 0.5) { size.cut *= 0.8; resize(size.w, size.h, true); }
    slow.n = slow.t = 0;
  }
  const step = { dt: 0 };
  const times = [];   // of the last frames, for the report
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = step.dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    times.push(now - last); if (times.length > 240) times.shift();
    last = now;
    move(dt);
    if (night.step(dt)) relight();
    if (!frozen) { pace(dt); if (!reduced) display.drift(dt); }
    draw();
    if (dirty) { dirty = false; options.onFrame?.(); }
  }
  function start() { if (!raf && !disposed) { last = performance.now(); raf = requestAnimationFrame((t) => { last = t; frame(t); }); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function resize(w, h, anew) {
    if (!w || !h || (!anew && w === size.w && h === size.h && size.dpr === window.devicePixelRatio)) return;
    Object.assign(size, { w, h, dpr: window.devicePixelRatio, ratio: pixelRatioFor(w, h, quality) * size.cut });
    renderer.setPixelRatio(size.ratio);
    renderer.setSize(w, h, false);
    dirty = true;
    if (raf) draw();   // resizing clears the canvas
  }
  function setNight(on, now) {
    night.set(on ? 1 : 0, now || reduced || frozen || !raf);
    relight();
    dirty = true;
  }
  canvas.addEventListener('webglcontextlost', () => { stop(); if (!disposed) options.onLost(); });

  relight(true);
  if (options.night) setNight(true, true);

  return {
    seats, camera, renderer, addSeat, build, change, remove, turnBy, panBy, zoomBy, fly, setTurning, start, stop, resize, setNight,
    setWrist, setWristLook, setWristSize, setWristStop,
    get wrist() { return wristOn; },
    get wristState() { return wristCmp ? wristCmp.report() : null; },
    get wristChoices() { return wristCmp ? wristCmp.choices : null; },
    get wristStop() { return wristStop; },
    get overlayHow() { return overlayHow; },
    set overlayHow(h) { if (['layers', 'wipe', 'flip'].includes(h)) { overlayHow = h; dirty = true; } },
    get wipeAt() { return wipeAt; },
    set wipeAt(v) { wipeAt = Math.max(0.05, Math.min(0.95, Number(v) || 0.5)); dirty = true; },
    get wipePair() { return wipePair; },
    set wipePair(p) { if (Array.isArray(p) && p.length === 2) { wipePair = [p[0], p[1]]; dirty = true; } },
    get flipIndex() { return flipIndex; },
    set flipIndex(i) { flipIndex = Math.max(0, Number(i) || 0); dirty = true; },
    get wristOutlines() { return wristOutlines; },
    set wristOutlines(on) { wristOutlines = !!on; dirty = true; },
    get wristBands() { return wristBands; },
    set wristBands(v) { wristBands = v === 'all' ? 'all' : 'one'; dirty = true; },
    get night() { return night.on; },
    get mode() { return mode; },
    set mode(m) { mode = m; if (m === 'overlay' && seats.length) copyPose(seats.includes(touched) ? touched : seats[0]); if (m !== 'overlay') overlay.rest(); else restTile(); dirty = true; },
    get linked() { return linked; },
    /** Linked again, the others go to the tile last touched. */
    link(on) { linked = on; if (on && seats.length) copyPose(seats.includes(touched) ? touched : seats[0]); dirty = true; },
    touch(seat) { touched = seat; },
    get touched() { return seats.includes(touched) ? touched : seats[0]; },
    get bands() { return bands; },
    set bands(on) {
      if (on === bands) return;
      const was = bands ? HOME.whole : HOME.head;
      bands = on;
      for (const s of seats) {
        if (s.flight) hold(s);
        s.due = true; s.pose.at[2] += (on ? HOME.whole : HOME.head) - was;
      }
      dirty = true;
    },
    get align() { return align; },
    set align(a) { align = a; dirty = true; },
    headScale,
    dialScreenX() { return wristOn && wristCmp ? wristCmp.dialScreenX(touched || seats[0]) : 0.5; },
    /** Something the picture hangs on was changed from outside. */
    poke() { dirty = true; },
    /** Draws one frame now, in lock-step with a DOM layout change (such as sliding the Configure panel). */
    drawNow() { if (!disposed) { draw(); if (dirty) { dirty = false; options.onFrame?.(); } } },
    /** What was drawn, for the tools and the tests. */
    report() {
      const t = [...times].sort((a, b) => a - b), mean = times.reduce((a, b) => a + b, 0) / (times.length || 1);
      return {
        mode, wrist: wristOn, ...(wristOn && wristCmp ? { wristState: { ...wristCmp.report(), how: overlayHow, wipeAt, wipePair: [...wipePair], flipIndex, outlines: wristOutlines, wristBands } } : {}),
        linked, align, bands, night: night.on, light: options.classic ? 'classic' : 'case', glare: display.glareOn, ratio: size.ratio, aa: activeAA,
        canvas: [size.w, size.h], triangles: drawn.triangles, drawCalls: drawn.calls,
        geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
        fps: mean ? 1000 / mean : 0, slowest: t[Math.floor(t.length * 0.99)] || 0,
        seats: seats.map(s => ({ id: s.id, ref: s.ref, strap: s.strap, ready: !!s.group, rect: s.rect, pxPerMm: wristOn ? headScale(s) : scaleOf(s), headPxPerMm: headScale(s),
          pose: wristOn && s.wristPose ? { up: 'z', az: s.wristPose.az + (s.wristPose.roll || 0), el: s.wristPose.el, zoom: s.wristPose.zoom, at: [...s.wristPose.at], stop: s.wristPose.stop } : { ...s.pose },
          turning: s.turning, shown: s.shown, style: s.style, opacity: s.opacity,
          back: s.back, top: s.top, thickness: s.top - s.back, width: 2 * s.reach,
          ...(wristOn && s.wrist ? { wrist: { top: +s.wrist.top.toFixed(2), how: s.wrist.held.how, links: s.wrist.held.links, drawn: +s.wrist.held.drawn.toFixed(3), slid: +s.wrist.held.slid.toFixed(1) } } : {}),
          warnings: s.built?.report?.warnings || [],
          band: s.group ? s.group.children.filter(c => BAND.test(c.name)).map(c => c.name) : [] })),
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      endWatch();
      stop();
      night.adopt(null); display.bare();
      if (wristCmp) { wristCmp.dispose(seats); wristCmp = null; }
      for (const s of seats.splice(0)) { s.gone = true; if (s.free && s.group) s.free(); }
      overlay.dispose(); restTile(); blitGeo.dispose(); blitMat.dispose(); night.dispose(); display.dispose();
      for (const x of shared) x.dispose();
      M.brushN?.dispose(); M.brushC?.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    },
  };
}
