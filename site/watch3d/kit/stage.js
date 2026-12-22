// The stage: a 3D watch in one element of the page. Renderer, studio, lamps, camera, views, pointer handling and the
// frame loop are here and shared by every watch; which watch it shows is a watch id, whose folder under watches/ is
// imported when it is asked for. Adapted from the first watch's own full-window page. The differences: it fills and
// follows a container instead of the window, it draws on a transparent ground (and the crystal's blending is set to
// suit one), the wheel over the watch zooms it (see wheelZoom), it can fill the screen (see Full screen, below),
// options take the place of the page-address parameters, and the loop can be stopped and the whole thing disposed.
import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { makeEnvironment } from './env.js';
import { makeMaterials } from './materials.js';
import { makeNight } from './night.js';
import { makeDisplay, GROUND, LIGHT } from './display.js';
import { readOptions } from './options.js';
import { makePicker } from './picker.js';
export { fullName, makePicker } from './picker.js';   // for the page, which has a picker and a caption of its own

// The reader's zoom limits: the camera's distance in mm from the point it looks at. From the nearest, dial text and a
// bezel's teeth fill the stage; the camera is also kept out of the watch itself (see guard()).
const NEAREST = 30, FARTHEST = 520;

// The drawing buffer: at most 2 device pixels a CSS pixel, and at most about a 4K screen's worth of pixels in all, so
// a large high-density screen in full screen does not swamp the graphics card. The masthead's stage (400 px square)
// is far under the budget, so there it is the device's pixel ratio capped at 2, as it always was.
const MAX_RATIO = 2, PIXEL_BUDGET = 3840 * 2160;
export function pixelRatioFor(w, h) {
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_RATIO);
  return w > 0 && h > 0 ? Math.min(dpr, Math.sqrt(PIXEL_BUDGET / (w * h))) : dpr;
}

// Named views: camera direction from the target, distance, and where to look.
const VIEWS = {
  hero: { dir: [0.38, 0.41, 0.83], dist: 172, target: [0, 0, -9] },   // from the upper right, as if held in the hand
  front: { dir: [0, 0, 1], dist: 166, target: [0, 0, 2] },
  side: { dir: [1, 0.06, 0.03], dist: 182, target: [0, 0, -19] },
  back: { dir: [0.6, 0.1, -0.79], dist: 164, target: [0, 0, -8] },
  clasp: { dir: [0.12, -0.16, -1], dist: 170, target: [0, 0, -30] },
  bracelet: { dir: [0.5, -0.9, 0.33], dist: 165, target: [0, -6, -19] },
};

/** The textures a material holds: its own maps, and those in a ShaderMaterial's uniforms (a value or an array). */
export function texturesOf(m) {
  const found = [];
  for (const v of Object.values(m)) if (v && v.isTexture) found.push(v);
  if (m.uniforms) {
    for (const u of Object.values(m.uniforms)) {
      for (const v of [].concat(u && u.value)) if (v && v.isTexture) found.push(v);
    }
  }
  return found;
}

/**
 * A camera position written as text, for close-ups from a page address (the page's ?cam=):
 *   'az,el,dist' or 'az,el,dist,x,y,z'
 * az: degrees round the watch from the front, positive towards 3 o'clock (0 front, 90 the 3 o'clock side, 180 behind);
 * el: degrees up towards 12 o'clock (negative towards 6), more than -90 and less than 90; dist: millimetres from the
 * camera to the point looked at, from 30 to 520 (the reader's zoom limits); x,y,z: that point in millimetres (the
 * watch's axes: dial +Z, 12 o'clock +Y, 3 o'clock +X, z = 0 the underside of the mid-case), each from -200 to 200,
 * 0,0,0 if left out.
 * As with a view, a window narrower than the views are composed for stands back by the same factor.
 * Returns a view ({ dir, dist, target }), or null when the text is not of that form or out of range.
 */
export function parseCam(text) {
  if (typeof text !== 'string' || !/^-?[\d.]+(,-?[\d.]+){2}((,-?[\d.]+){3})?$/.test(text)) return null;
  const n = text.split(',').map(Number);
  if (!n.every(Number.isFinite)) return null;
  const [az, el, dist, x = 0, y = 0, z = 0] = n;
  if (!(el > -90 && el < 90) || !(dist >= NEAREST && dist <= FARTHEST)) return null;
  if (![x, y, z].every(v => Math.abs(v) <= 200)) return null;
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return { dir: [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)], dist, target: [x, y, z] };
}

/** What is wrong with a watch's about.light (see the watch contract below), or '' when nothing is. */
function lightFault(a) {
  if (a == null) return '';
  const factor = v => v === undefined || (typeof v === 'number' && v >= 0 && v <= 4);
  if (typeof a !== 'object') return 'about.light must be an object';
  for (const k of Object.keys(a)) {
    if (k === 'exposure' || k === 'environment') { if (!factor(a[k])) return `about.light.${k} must be a number from 0 to 4`; continue; }
    if (k !== 'key' && k !== 'rim' && k !== 'back') return `about.light.${k} is not something a watch may set`;
    const l = a[k];
    if (!l || typeof l !== 'object') return `about.light.${k} must be an object`;
    for (const f of Object.keys(l)) if (f !== 'strength' && f !== 'dir') return `about.light.${k}.${f} is not something a watch may set`;
    if (!factor(l.strength)) return `about.light.${k}.strength must be a number from 0 to 4`;
    if (l.dir !== undefined && !(Array.isArray(l.dir) && l.dir.length === 3 && l.dir.every(Number.isFinite) && l.dir.some(v => v !== 0))) {
      return `about.light.${k}.dir must be [x, y, z], not all zero`;
    }
  }
  return '';
}

/** What is wrong with a watch's about.views (see the watch contract below), or '' when nothing is. */
function viewsFault(views) {
  if (views == null) return '';
  if (typeof views !== 'object') return 'about.views must be an object';
  const triple = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  for (const name of Object.keys(VIEWS)) {
    if (!Object.prototype.hasOwnProperty.call(views, name)) continue;
    const v = views[name];
    if (!v || typeof v !== 'object') return `about.views.${name} must be { dir, dist, target }`;
    if (!triple(v.dir) || !v.dir.some(x => x !== 0)) return `about.views.${name}.dir must be [x, y, z], not all zero`;
    if (!(Number.isFinite(v.dist) && v.dist >= NEAREST && v.dist <= FARTHEST)) return `about.views.${name}.dist must be a number from ${NEAREST} to ${FARTHEST}`;
    if (!triple(v.target)) return `about.views.${name}.target must be [x, y, z]`;
  }
  return '';
}

/** A watch's about.options, read by kit/options.js; null when it has none. Throws on one that is not sound. */
export function optionsOf(about) {
  if (about.options == null) return null;
  if (about.straps != null) throw new Error('about has both options and straps; a strap belongs in the options, as an axis');
  try { return readOptions(about.options); } catch (err) { throw new Error(`about.options: ${err && err.message}`); }
}

/** Wall-clock source. A time of 'HH:MM:SS' pins it, so screenshots are comparable, on today's date or on date
 *  ('YYYY-MM-DD'), both in the machine's local time zone. */
export function makeClock(time, date) {
  if (!time) return () => new Date();
  const [h, m, s] = String(time).split(':').map(Number);
  const fixed = new Date();
  if (date) { const [y, mo, d] = String(date).split('-').map(Number); fixed.setFullYear(y, mo - 1, d); }
  fixed.setHours(h || 0, m || 0, s || 0, 0);
  // A new Date each frame, so a watch that changes the one it is given (to show another zone, say) cannot move the clock.
  return () => new Date(fixed.getTime());
}

// ---- What the compare view (kit/bench.js) shares with the stage ----------------------------------------------------------

/** The kit's three lamps, put in the scene, and how each is set: a watch's about.light, the display case and the night
 *  change them, and unload() puts this back. */
export function makeLamps(scene, shadowSize) {
  // A key lamp for cast shadows (hands on the dial, bezel on the case) and for the sunray sweep.
  const key = new THREE.DirectionalLight(0xfff4e6, 2.3);
  key.position.set(-70, 85, 100);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  const sc = key.shadow.camera;
  sc.left = -75; sc.right = 75; sc.top = 75; sc.bottom = -75; sc.near = 20; sc.far = 320;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 2.2;
  key.target.position.set(0, -4, -22);
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xdde8ff, 0.9);
  rim.position.set(95, 20, 50);
  scene.add(rim);
  const back = new THREE.DirectionalLight(0xe8eeff, 1.1);
  back.position.set(-45, 45, -95);
  scene.add(back);
  const lamps = { key, rim, back }, kitLight = {};
  for (const [k, l] of Object.entries(lamps)) kitLight[k] = { strength: l.intensity, position: l.position.clone(), color: l.color.clone() };
  return { lamps, kitLight };
}

/** The crystal only adds its reflections to what is behind it. On a transparent canvas it must not add to the alpha as
 *  well, or the glass shows as an opaque dark shape wherever the page, not the watch, is behind it. */
export function clearGlass(M) {
  for (const glass of [M.crystal, M.crystalInner]) {
    glass.blending = THREE.CustomBlending;
    glass.blendEquation = THREE.AddEquation;
    glass.blendSrc = THREE.SrcAlphaFactor; glass.blendDst = THREE.OneFactor;
    glass.blendSrcAlpha = THREE.ZeroFactor; glass.blendDstAlpha = THREE.OneFactor;
  }
}

/** Free a watch's geometries, and every material and texture of it that is not in `shared`, the kit's own; then
 *  call its own dispose(), for what the stage cannot find. */
export function freeGroup(group, shared, own) {
  group.removeFromParent();
  const seen = new Set();
  const drop = (x) => { if (x && typeof x.dispose === 'function' && !seen.has(x) && !shared.has(x)) { seen.add(x); x.dispose(); } };
  group.traverse((o) => {
    drop(o.geometry);
    for (const m of [].concat(o.material || [])) {
      for (const t of texturesOf(m)) drop(t);
      drop(m);
    }
  });
  if (typeof own === 'function') {
    try { own(); } catch (err) { console.error('The 3D watch threw while releasing what it made.', err); }
  }
}

/**
 * @param {HTMLElement} container  the watch fills this element and follows its size
 * @param {{ watch: string, shadowSize?: 4096|2048, reducedMotion?: boolean, onLost?: () => void, onError?: (err: Error) => void, onInteract?: () => void, time?: string, date?: string }} options
 *        watch: the id of the watch to show first, the name of its folder under watches/ (required)
 *        time: 'HH:MM:SS' freezes the hands, for comparable screenshots
 *        date: 'YYYY-MM-DD' with time, the date the frozen clock shows (today's without it); both are local time, so
 *              a watch showing another zone (UTC for a 24-hour hand) depends on the machine's time zone too
 *        onError: called once if the watch showing throws after show() has resolved (its tick or idle, while the loop
 *                 runs or a frame is drawn on request). The loop is stopped and the watch freed first, so no watch is
 *                 showing; without onError the error goes to the console, once.
 *        onInteract: called when the reader starts to turn or zoom the watch by hand, so a named view no longer applies
 *        onTurn: called when the slow turn (below) starts to move the camera; not onInteract, as the reader did nothing
 *        onView: called with the view's name when the reader resets the camera (a double-click, the reset button or the
 *                0 key), which puts back the view last set (the three-quarter one after setCamera)
 *        wheelZoom: 'always' (the default), 'auto' or 'modifier'. Who the mouse wheel and a trackpad's scroll over the
 *                watch belong to. With Ctrl or Cmd held (and a trackpad's pinch, which comes as a wheel with Ctrl) the
 *                wheel zooms the watch, towards the pointer, always. Without, it zooms under 'always'; under 'auto'
 *                only when the page has nothing to scroll or the watch's element is full screen; under 'modifier'
 *                never. When it does not zoom, it scrolls the page. Off the watch, the wheel is always the page's.
 *        fullscreen: false leaves out the full-screen button and the F key (see Full screen, below); on by default
 *        viewLabels: { [view name]: string }, the names the view list shows in full screen ('hero' shows as
 *                'Three-quarter' unless given); a view left out shows its own name
 *        onFullscreen: called with true when the watch has filled the screen, and with false when it has left it and
 *                the camera is back where it was on entering
 *        strap: the id of the strap (from the watch's about.straps) the first watch is built with; its first by default
 *        onStrap: called with the strap's id when the reader chooses a strap in the full-screen strap list (below), once
 *                the watch wears it, so the page's own list and address can follow
 *        model: the reference of the model (from the watch's about.options) the first watch is built as; the first by
 *                default, and when it has no such model
 *        onModel: called with the reference and what to tell a screen reader when the reader chooses a model in the
 *                full-screen picker (below), once the watch wears it, so the page's own picker and address can follow
 *        watchList: { items: [{ id, name }], onPick(id) }, the watches the reader can switch to in full screen: a list
 *                of their names with previous and next buttons, on a row above the buttons, and the left and right
 *                arrow keys (not while the focus is in a field or a list). The stage only calls onPick(id); the page
 *                shows the watch with show(), as for its own list. Left out, or with fewer than two, there is none.
 *        night: true (or a level from 0 to 1) to open at night (see Night, below); day by default
 *        onNight: called with true or false when the reader turns night on or off (the button or N), so the page's
 *                address can follow
 *        wrist: true, or the wrist's size in mm (130 to 230), to open on the wrist (see On the wrist, below); wristStop: the
 *                stop to open at, 'wearer', 'far', 'above' or 'side'
 *        onWrist: called with { on, mm, stop } when the reader goes in or out of that view, or changes its size or stop
 *        onCompare: called when the reader presses the Compare button or C, to open the compare view (kit/compare.js). The
 *                button is there only when this is given
 *        light: 'classic' for the studio's broad soft light; anything else, or none, is the display case (below), the
 *                light of every watch by day. It holds as long as the stage does. glare: false leaves the case's glare out
 *
 * Zoom: the stage puts zoom-in, zoom-out and reset buttons in the bottom left corner of the container (they follow the
 * canvas's hidden attribute, and go with dispose), and with the watch focused + and - zoom and 0 resets; a
 * two-finger pinch zooms on a touch screen. Distances run from 30 to 520 mm, the bounds of views and cams below.
 * Zooming calls onInteract once for a run of zoom steps, as turning the watch does.
 *
 * Night: a moon button after the turn button (a sun while it is night), and the N key with the watch or its buttons
 * focused (not in a list), turn the room dark: the lamps and the studio's reflections drop to a few per cent, the rim
 * lamp becomes a faint cool moonlight so the case's outline still reads, the canvas takes a night-sky ground, and the
 * watch's lume (see Lume, in the watch module, below) glows in its own colour with a soft halo. It fades over a second.
 * By day nothing is drawn or made for it. kit/night.js has the details.
 *
 * Display case: by day the watch is under a jeweller's lamps: many small, very bright ones in a dark room, slowly
 * drifting, so polished facets snap from dark to brilliant as they pass one, with a little glare on the hottest pixels,
 * while brushed parts and the dial stay calm. Night is the studio gone dark, so the lamps' glints do not show in it: the
 * case fades out and the rooms change over once it is dark. kit/display.js has the details, and the sparkle tag.
 *
 * On the wrist: a button and the W key put the watch at its true size on an arm in a room, with camera stops of its own
 * and a control for the size of the wrist. kit/wrist.js does it, and is fetched when it is first asked for. The room is then
 * the light, by day and at dusk, and the slow turn waits. setView leaves it; another watch or strap stays on the wrist.
 *
 * Full screen (fullscreen: false leaves it out): a button after the zoom buttons, and the F key with the watch or its
 * buttons focused, make the container fill the screen through the Fullscreen API; Esc, F or the button again leave.
 * Where the API is missing or refuses (iPhone Safari has no full screen for an element), the container is maximized
 * instead: fixed over the whole window, the page under it kept from scrolling, and Esc, F or the button leave. Either
 * way the container takes the colour of the page behind it, the renderer follows its new size at the device's pixel
 * ratio (capped, see pixelRatioFor), the key lamp's shadow map is 4096 even if shadowSize asked for 2048 (once the
 * stage is more than 720 px across), and a list of the named views shows beside the buttons, since the page's own
 * controls are out of reach. The controls (44 px each) sit in rows along the bottom while the screen is taller than wide,
 * under the watch; on a screen wider than tall they are a panel down the bottom of the left side, and the watch is
 * framed in the rest of the screen, to its right, so that no control covers it in its own view (see sideLayout).
 * A watch with about.options has an Options button there too, which opens the picker (kit/picker.js): in the side panel,
 * above the other controls, or in their place on a short screen; on a screen taller than wide, in their place along the
 * bottom, with the watch framed in the rest of the screen above it. So it never covers the watch in its own view.
 * The maximized stand-in is as tall as the visible window (100dvh), with or without the browser's own bars, and the
 * controls keep clear of a notch and a home bar (the safe-area insets).
 * Zoom, drag, the slow turn and the watch's own presses work as they do at the normal size.
 * Leaving puts back the container's size, the shadow map, and the camera exactly where it was on entering (the view,
 * the reader's zoom and the framing): what the reader did in full screen is not carried back to the page. A watch
 * shown in full screen (show() while it is on) stays in full screen, and leaving then puts it in its three-quarter view. Leaving
 * also happens when the stage is disposed or its canvas hidden. The handle's fullscreen says whether it is on, and
 * setFullscreen(on) asks for it (the API's full screen only from a reader's press or key, else it maximizes).
 *
 * Slow turn (autoTurn: false leaves it out): FIRST ms after the loop first starts (the watch is in sight), and after
 * IDLE ms with nothing from the reader once they have done something, the camera eases into the watch turning as if
 * held in a perfectly balanced display: two steady rotations at constant speed, with no wobble and no slowing. It
 * spins evenly on an axle tipped TIP degrees from upright, once every SPIN_S seconds, so the camera passes over the
 * dial, the crown side, the back and the 9 o'clock side, rising to TIP degrees above and sinking to TIP below; and
 * that axle itself turns slowly round the upright, once every SPIN_S times the golden ratio. The two never
 * line up, so each spin shows the watch from a new slant (the highest point moves on by the golden angle, 137.5
 * degrees, each time) and dial, sides, lugs, back, bracelet, clasp, top and underside all come round in time.
 * Placing the camera instantly (setView or setCamera with instant) is the page's doing, not the reader's, and does
 * not lengthen the first wait. It keeps the distance (the reader's zoom). Dragging, zooming, pressing a part or a new view (setView, setCamera, a reset) stops
 * it at once, and it picks up from wherever the camera then is once the reader has been idle for IDLE ms again. A
 * pause / play button beside the zoom buttons, and the space bar with the watch focused, turn it off and on. It starts
 * off under reducedMotion (the button turns it on), and is left out, button and all, when time is given, so frozen
 * screenshots never move.
 * @returns {Promise<Handle>} resolves when the first frame has been drawn; rejects if WebGL is missing or the build throws
 *
 * Handle:
 *   canvas: HTMLCanvasElement          appended to container by mount
 *   views: string[]                    ['hero', 'front', 'side', 'back', 'clasp', 'bracelet']
 *   about: object                      the about of the watch showing (null while show() is replacing it)
 *   report: object                     the report of the watch showing (null while none is), as below
 *   setView(name: string, instant?: boolean): boolean
 *   setCamera(cam: string, instant?: boolean): boolean
 *                                      put the camera where cam says (the form is parseCam's, above), as setView does
 *                                      for a named view; false, and nothing moves, when cam is malformed
 *   start(): void                      begin the frame loop (idempotent; does nothing while no watch is showing)
 *   stop(): void                       cancel it (idempotent)
 *   running: boolean
 *   turning: boolean                   whether the slow turn is moving the camera now
 *   fullscreen: boolean                whether the watch fills the screen (or the window, maximized)
 *   setFullscreen(on: boolean): void   enter or leave full screen, as the button does
 *   strap: string | null               the id of the strap the watch showing wears (null for a watch with no straps list)
 *   night: boolean                     whether it is night (or going to be: true from the moment it was asked for)
 *   setNight(on: boolean | number, instant?: boolean): void
 *                                      day (false), night (true) or a level between (a number 0 to 1, for screenshots
 *                                      of the fade). Fades over a second while the loop runs; at once (and drawn) with
 *                                      instant, while the loop is stopped, when the time is frozen or under reduced motion
 *   wrist: object | null               { on, mm, stop, ... } while on the wrist
 *   setWrist(on: boolean | number, stop?: string, instant?: boolean): Promise<boolean>
 *                                      on the wrist (a number is its size in mm), or off it
 *   light: string                      'case', or 'classic' when it was asked for: the light by day
 *                                      (see options.light and Display case, above)
 *   glare: boolean                     false once the glare was left out (glare: false, or a slow device)
 *   setStrap(id: string): Promise<boolean>
 *                                      put the watch showing on another of its straps (about.straps) without rebuilding
 *                                      the rest of it: resolves true once it wears it and a frame has been drawn, false
 *                                      when the id is not one of its straps, the watch has none, or another watch or
 *                                      strap was asked for meanwhile. The report is brought up to date (the counts are
 *                                      then those of the frame drawn after the change, not the three-quarter view's)
 *   model: string | null               the reference of the model the watch showing wears (null for a watch with no options)
 *   options: object | null             the options of the watch showing, as readOptions (kit/options.js) gives them, or null
 *   setModel(ref: string): Promise<boolean>
 *                                      make the watch showing another of its models, as setStrap does for a strap. The
 *                                      last call wins, also when it asks for the model still worn: an earlier one
 *                                      resolves false and never shows. False too when the watch has no such model
 *   show(id: string, { strap, model }?): Promise<void>
 *                                      stop the loop, free the watch showing (but not the kit's own materials, their
 *                                      textures and the studio), import and build watches/<id>/index.js, put it in the three-quarter
 *                                      view and draw one frame. Calls run in turn and the last one wins: one overtaken
 *                                      by a later call resolves without showing its watch. If the build throws,
 *                                      returns something that is not a group and a tick, or the first frame throws,
 *                                      the promise rejects and no watch is showing. The loop is left stopped.
 *   dispose(): void                    stop, free GL resources, remove the canvas and every listener
 *
 * A watch module (watches/<id>/index.js) exports
 *   about: { id, label, hint, caption?, views?, light?, straps?, options? }
 *                                                  label is the canvas's aria-label while the watch shows (it is
 *                                                  '3D watch' while none does); label and hint must be strings, and
 *                                                  caption one if given, or show() rejects before building. views
 *                                                  replaces any of the six views by name; other names are ignored, so
 *                                                  a watch cannot add a view. Each is { dir, dist, target }, as in
 *                                                  VIEWS above: dir the direction from target to the camera, [x, y, z]
 *                                                  not all zero (any length); dist the distance in mm, 30 to 520;
 *                                                  target the point looked at, [x, y, z] in mm. One of the six that is
 *                                                  not of that form makes show() reject before building
 *   about.light, if given, adjusts the kit's light for this watch only. Every field is optional:
 *     { key?: { strength?, dir? }, rim?: { strength?, dir? }, back?: { strength?, dir? }, exposure?, environment? }
 *   strength, exposure and environment multiply the kit's own value (a number from 0 to 4; 1 leaves it as it is): the
 *   key lamp's 2.3, the rim's 0.9, the back's 1.1, the tone mapping's exposure 1.0 and the studio's strength 1.0. dir
 *   is the direction from the point the lamp aims at to the lamp, [x, y, z] in the watch's axes (any length but zero);
 *   the lamp keeps its distance from that point, and the key lamp its shadow. A watch cannot replace the studio, the
 *   lamps' colours, the shadows or the tone mapping. The stage applies it when the watch is shown and puts its own
 *   values back when the watch is freed (another is shown, it fails, or the stage is disposed). Anything else in it,
 *   or a value out of range, makes show() reject before building. List each change in the watch's notes with why.
 *   about.straps, if given, is [{ id, name }], two or more straps (and their clasps) the watch can wear, the first its
 *   own; the stage then shows a strap list in full screen (the page may show one too). Its build is then also given
 *   strap, the id to wear (one of the list; the first when none was asked for), and must return strap (the id it
 *   wears) and setStrap(id): Promise<boolean>, which builds the other strap and its clasp, puts them in place of the
 *   old ones (freeing those, but not M) and resolves true, or false when overtaken by a later call or by dispose().
 *   about.options, if given, is { axes, models }, for a watch sold in many versions (metal, bezel, bracelet, dial and so
 *   on): kit/options.js says what is in them, kit/picker.js what a choice may carry for the picker and the caption
 *   (swatch, group, phrase). A watch gives options or straps, not both, and show() rejects a table that is not sound. Its build
 *   is then also given model, the one to wear: one of the models listed, the object itself, the first when none or an
 *   unknown one was asked for. (watch3d/flat.js gives none: build must then take the first.) It must return model, the
 *   reference it wears now (a getter), and setModel(model): Promise<boolean>, given a model of the list as build is.
 *   setModel loads and builds only what the new model needs, puts it in place of the old parts, frees those (but not M),
 *   and resolves true once they are in place, or false when overtaken by a later call or by dispose(), having freed what
 *   it built. Asked for the model it wears, it drops a change still on its way and resolves true. The entries of report
 *   that depend on the model, warnings included, must be the new model's by then, in the same report object.
 *   Both builds run while the watch is showing, its materials dressed for the display case or the night. m.clone() gives a
 *   copy of the material itself all the same; envMap, envMapIntensity, emissive or colour read off m directly are the dressing's.
 *   Lume: a material whose userData.lume is { color: '#rrggbb' (or a number), strength: 0 to 1 } glows that colour at
 *   night, strength being its share of the brightest lume (1: a fresh Rolex Chromalight or Super-LumiNova C3 dial; thin
 *   or sparing lume less). Tag every material that is lume on the real watch and nothing else; clones carry the tag
 *   (Material.clone copies userData), so tagging M.lume before cloning tags them all. Everything else goes dark at
 *   night: lamps and studio drop, and the stage turns down what lights itself (emissive, MeshBasicMaterial colours,
 *   Color uniforms of a ShaderMaterial), so a watch need do nothing else. Say in its notes which parts glow, in what
 *   colour, and the sources. A watch with no lume (no tag) simply goes dark.
 *   Sparkle: a material may carry userData.sparkle = { gem?, room?, strength? } for the display case; most need none.
 *   gem: true, a cut stone, which then gets the lamps' glints and fire drawn over it. room: 'sharp' or 'soft', which
 *   lamps it mirrors, when the rule (sharp under a roughness of 0.2) picks the wrong one. strength: a share of the
 *   light it mirrors (1 for polished metal). Set it before cloning, as for lume.
 *   build({ M, renderer, frozen, strap?, model? }): Promise<{ group, tick(date, dt, camera),
 *                                             press: [{ object, down(), up?() }], idle?(seconds), dispose?(), report?,
 *                                             strap?, setStrap?, model?, setModel? }>
 *   group must be a THREE.Object3D and tick a function, or show() rejects. Each press entry's object must be an
 *   Object3D in group and its down a function (up, if given, a function too), or show() rejects; an error thrown by
 *   down() or up() stops and frees the watch as one thrown by tick does (onError).
 *   frozen is true when the page pinned the time (?time=, as the shots do). The picture must then not depend on how
 *   many frames have run or how long they took: tick(date, dt) shows the time date gives, and nothing that moves by
 *   dt may move (a balance wheel, a rotor, a sweeping seconds hand that counts frames, a running stopwatch); leave
 *   each where it stands at that time, or at rest. The shots are taken in real time after a varying number of frames,
 *   so anything that moves by dt when frozen shows as noise, and can fail the compare script's limits. (The
 *   first watch's balance and rotor still move by dt when frozen, which is part of why its back and clasp views have
 *   wide limits; a new watch should not copy that.)
 *   date is a new Date each frame; a watch may change it.
 *   M is this build's own copies of the kit's materials (materials.js), made afresh for each build: a watch may change
 *   them, and the change ends with the watch, because the stage frees the copies with it. The copies share the kit's
 *   textures (M.brushN, M.brushC and the maps the materials hold), which are the kit's for every watch: never change a
 *   texture you did not make; clone it and change the clone. renderer is the stage's, shared with every watch. A
 *   watch should leave it as it is; whatever it does change of the renderer's settings, and of the scene's and
 *   camera's (tone mapping and exposure, output colour space, shadow map on, type and auto update, local clipping and
 *   clipping planes, sorting, auto clear, clear colour and alpha, pixel ratio, render target; the scene's environment,
 *   background, fog, override material, environment rotation and background strength; the camera's fov, near, far
 *   and zoom) is put back when the watch is freed, as about.light is.
 *   report is the watch's own account of its build: any entries it likes (plain data, so it can be written as JSON),
 *   and warnings: string[], one line for each check of its own that failed (a bracelet loop that does not close, say).
 *   A watch must put every check of its own that fails there (kit/loop.js's reportLoop does it for a bracelet loop),
 *   and not only in the console. A report that is not plain data (it cannot be written as JSON), or whose warnings
 *   is not a list, is kept as far as it can be and gets a warning saying so.
 *   A warning is for the builder, not the reader: the watch is still shown. The stage's handle gives out a copy with
 *   the stage's own figures for the first frame (the three-quarter view, the shadow pass included) put over the top:
 *     { watch: id, triangles, drawCalls, geometries, textures, warnings: string[], ...the watch's own entries }
 *   triangles and drawCalls are renderer.info.render, geometries and textures renderer.info.memory (all the renderer
 *   holds, the studio and shared materials included). warnings is [] when the watch gives none.
 *   When the watch is freed (another is shown, or the stage is disposed) the stage disposes every geometry, material
 *   and texture it finds on the meshes in group: material properties, and textures in a ShaderMaterial's uniforms.
 *   It also disposes the watch's copies of the kit's materials (M), whether it used them or not, but not the kit's
 *   own materials, their textures, or the studio. Anything else the watch made on the graphics card is
 *   the watch's to release in its dispose(), which the stage calls at that moment: render targets, textures kept only
 *   in userData, closures or objects outside group, and geometry or materials taken out of group after the build.
 */
export async function mount(container, options = {}) {
  if (typeof options.watch !== 'string' || !/^[a-z0-9-]+$/.test(options.watch)) throw new Error('mount needs a watch id');
  const reducedMotion = !!options.reducedMotion;
  const shadowSize = options.shadowSize === 2048 ? 2048 : 4096;

  // The lettering is drawn on canvases in Jost, which the page's stylesheet declares.
  await document.fonts.load('600 40px Jost');

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab';
  canvas.setAttribute('role', 'img');
  // The canvas's name while no watch is showing (being built, or after a failure); a watch's own label replaces it.
  const UNNAMED = '3D watch';
  canvas.setAttribute('aria-label', UNNAMED);

  // Everything that has to be undone; dispose works back through it.
  const undo = [];
  const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); undo.push(() => target.removeEventListener(type, fn, opts)); };
  let renderer = null, scene = null, disposed = false, ready = false, raf = 0;
  let releaseWatch = null;   // the dispose() of the watch showing, if it has one

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    while (undo.length) { try { undo.pop()(); } catch (e) { /* keep undoing */ } }
    if (releaseWatch) { try { releaseWatch(); } catch (e) { /* the GL context goes anyway */ } releaseWatch = null; }
    if (scene) {
      const seen = new Set();
      const drop = (x) => { if (x && typeof x.dispose === 'function' && !seen.has(x)) { seen.add(x); x.dispose(); } };
      scene.traverse((o) => {
        drop(o.geometry);
        for (const m of [].concat(o.material || [])) {
          for (const t of texturesOf(m)) drop(t);
          drop(m);
        }
        if (o.isLight && o.shadow) drop(o.shadow);
      });
      drop(scene.environment);
    }
    if (renderer) {
      renderer.dispose();
      // Browsers allow only a few live contexts; give this one back now rather than when the canvas is collected.
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    }
    canvas.remove();
  }

  try {
    container.append(canvas);
    // 'default', not 'high-performance': the built watch is kept for the rest of the visit, and a context that asked for
    // the discrete GPU of a laptop with two would keep that GPU awake all that time.
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
    renderer.setPixelRatio(pixelRatioFor(container.clientWidth, container.clientHeight));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0x000000, 0);   // the page's own ground shows round the watch

    scene = new THREE.Scene();
    scene.environment = makeEnvironment(renderer, 512);
    scene.environmentIntensity = 1.0;

    const camera = new THREE.PerspectiveCamera(26, 1, 2, 3000);
    // The wheel is the stage's own (zoomWheel, below), not the controls': this listener is on the same element, in the
    // capture phase and added first, so it runs before theirs and stops it in every case.
    listen(canvas, 'wheel', (ev) => { ev.stopImmediatePropagation(); zoomWheel(ev); }, { capture: true, passive: false });
    const controls = new OrbitControls(camera, canvas);
    undo.push(() => controls.dispose());
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = NEAREST;
    controls.maxDistance = FARTHEST;
    controls.rotateSpeed = 0.8;
    controls.zoomSpeed = 0.9;
    controls.enablePan = false;

    const { lamps, kitLight } = makeLamps(scene, shadowSize), { key } = lamps;
    // Night (kit/night.js): the lamps, studio and clear colour dimmed, the lume glowing. Off (level 0) it changes nothing.
    const night = makeNight({ renderer, scene, camera, lamps });
    undo.push(() => night.dispose());
    // The display case (kit/display.js): small hard lamps in a dark room, so facets flash. It is the light by day, unless
    // the stage was asked for the classic one, the studio; then it is never on and changes nothing.
    const classic = options.light === 'classic';
    const display = makeDisplay({ renderer, scene });
    let wrist = null, worn = false, wristAsked = 0;   // kit/wrist.js once fetched; whether the watch is on the wrist
    let studio = 1;   // the strength of the room's light by day, for the case (the scene's own is dimmed at night)
    undo.push(() => { night.adopt(null); display.dispose(); if (dayRoom) scene.environment = dayRoom; });
    const dayRoom = scene.environment;
    function light(a) {
      const shop = display.on ? LIGHT : null;
      for (const [k, l] of Object.entries(lamps)) {
        const mine = (a && a[k]) || {};
        l.color.copy(kitLight[k].color);   // night tints one
        l.intensity = kitLight[k].strength * (mine.strength ?? 1) * (shop ? shop[k] : 1);
        if (mine.dir) {
          const reach = kitLight[k].position.distanceTo(l.target.position);
          l.position.copy(l.target.position).addScaledVector(new THREE.Vector3(...mine.dir).normalize(), reach);
        } else {
          l.position.copy(kitLight[k].position);
        }
      }
      renderer.toneMappingExposure = 1.0 * ((a && a.exposure) ?? 1);
      studio = scene.environmentIntensity = 1.0 * ((a && a.environment) ?? 1) * (shop ? shop.environment / display.gain : 1);
      if (worn) wrist.light(lamps);
      night.lampsSet();   // these are the day's; night dims them from here
    }

    const M = makeMaterials(renderer);
    clearGlass(M);
    undo.push(() => { M.brushN.dispose(); M.brushC.dispose(); });
    // The kit's own materials and textures, and the studio: kept when a watch is freed, so the next one can use them.
    const shared = new Set([scene.environment]);
    for (const v of Object.values(M)) {
      if (v && v.isTexture) shared.add(v);
      if (v && v.isMaterial) {
        shared.add(v);
        for (const t of texturesOf(v)) shared.add(t);
      }
    }
    // Each build gets its own copies of the kit's materials, so a watch that changes one (a colour, a flag) changes
    // only its own: the copies share the kit's textures and shader programs, and are freed with the watch.
    function materialsFor() {
      const mine = {}, made = [];
      for (const [k, v] of Object.entries(M)) {
        if (v && v.isMaterial) { const c = v.clone(); made.push(c); mine[k] = c; } else mine[k] = v;
      }
      return { mine, made };
    }
    // The renderer's, scene's and camera's settings as the kit leaves them; a watch may change any of them through the
    // renderer it is given (or the scene and camera it can reach), and unload() puts them all back.
    const kitSettings = {
      toneMapping: renderer.toneMapping, outputColorSpace: renderer.outputColorSpace,
      shadowMapEnabled: renderer.shadowMap.enabled, shadowMapType: renderer.shadowMap.type,
      shadowMapAutoUpdate: renderer.shadowMap.autoUpdate,
      localClippingEnabled: renderer.localClippingEnabled, clippingPlanes: renderer.clippingPlanes.slice(),
      sortObjects: renderer.sortObjects, autoClear: renderer.autoClear, autoClearColor: renderer.autoClearColor,
      autoClearDepth: renderer.autoClearDepth, autoClearStencil: renderer.autoClearStencil,
      clearColor: renderer.getClearColor(new THREE.Color()), clearAlpha: renderer.getClearAlpha(),
      environment: scene.environment, background: scene.background, fog: scene.fog, overrideMaterial: scene.overrideMaterial,
      environmentRotation: scene.environmentRotation.clone(), backgroundIntensity: scene.backgroundIntensity,
      fov: camera.fov, near: camera.near, far: camera.far, zoom: camera.zoom,
    };
    // Night from the start (the address asked for it) only once the day's settings above are noted, or they would note
    // the night's clear colour as the kit's.
    if (options.night) night.set(options.night === true ? 1 : Number(options.night), true);
    display.allowGlare(options.glare !== false);
    function restoreSettings() {
      const k = kitSettings;
      renderer.toneMapping = k.toneMapping; renderer.outputColorSpace = k.outputColorSpace;
      if (renderer.shadowMap.enabled !== k.shadowMapEnabled || renderer.shadowMap.type !== k.shadowMapType) renderer.shadowMap.needsUpdate = true;
      renderer.shadowMap.enabled = k.shadowMapEnabled; renderer.shadowMap.type = k.shadowMapType;
      renderer.shadowMap.autoUpdate = k.shadowMapAutoUpdate;
      renderer.localClippingEnabled = k.localClippingEnabled; renderer.clippingPlanes = k.clippingPlanes.slice();
      renderer.sortObjects = k.sortObjects; renderer.autoClear = k.autoClear; renderer.autoClearColor = k.autoClearColor;
      renderer.autoClearDepth = k.autoClearDepth; renderer.autoClearStencil = k.autoClearStencil;
      renderer.setClearColor(k.clearColor, k.clearAlpha);
      const ratio = ratioFor(width, height);   // the stage's own, for its size now (see resize)
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
      renderer.setRenderTarget(null);
      scene.environment = k.environment; scene.background = k.background; scene.fog = k.fog;
      scene.overrideMaterial = k.overrideMaterial; scene.environmentRotation.copy(k.environmentRotation);
      scene.backgroundIntensity = k.backgroundIntensity;
      if (camera.fov !== k.fov || camera.near !== k.near || camera.far !== k.far || camera.zoom !== k.zoom) {
        camera.fov = k.fov; camera.near = k.near; camera.far = k.far; camera.zoom = k.zoom; camera.updateProjectionMatrix();
      }
      if (display.on) showcase();
      if (worn) { camera.fov = wrist.lens(camera.aspect); camera.updateProjectionMatrix(); wrist.enter(); }
      night.clearSet();
    }
    // The display case's room and ground, over the kit's own settings just put back.
    function showcase() {
      scene.environment = display.room;
      renderer.setClearColor(GROUND, 1);
    }
    // Puts the watch in the room its light calls for: the display case, unless the light is the classic one or it is full
    // night, which is the studio's. Morning (night on its way out) is the case's from its first frame.
    function relight(anew) {
      const on = !worn && !classic && !(night.on && night.level === 1);
      if (on === display.on && !anew) return;
      night.adopt(null);   // night's notes of the materials are taken again below, in the new light
      if (wrist) wrist.bare();
      night.mood = worn ? wrist.mood : null;
      display.set(on);
      if (on) showcase();
      else {
        scene.environment = dayRoom; scene.environmentRotation.copy(kitSettings.environmentRotation);
        renderer.setClearColor(kitSettings.clearColor, kitSettings.clearAlpha);
      }
      camera.fov = worn ? wrist.lens(camera.aspect) : kitSettings.fov; camera.updateProjectionMatrix();
      if (worn) wrist.enter();
      night.clearSet();
      light(current ? current.about.light : null);
      if (current) dress(current.group);
    }
    // The light of the place on a watch's materials: the case's room or the wrist's, then the night's shade over that. A watch may copy a material while it is
    // so dressed, to build another strap or model: the copy is then of the material itself, not of its dressing, or the new part
    // would be dimmed twice.
    function dress(group) {
      display.wear(group, studio);
      if (worn) wrist.wear(group, studio);
      night.adopt(group);
      group.traverse((o) => {
        for (const m of [].concat(o.material || [])) {
          m.clone = function () {
            const copy = Object.getPrototypeOf(this).clone.call(this);
            night.strip(copy, this); if (wrist) wrist.strip(copy, this); display.strip(copy, this);
            return copy;
          };
        }
      });
    }
    const clock = makeClock(options.time, options.date);
    const frozen = !!options.time;

    // The watch showing: { about, group, tick, press, idle }, or null while there is none.
    let current = null;
    relight();   // the first light, before there is a watch to put in it
    let views = VIEWS;

    let flight = null;
    // Views are composed for a wide window; a narrow one stands further back by this factor: max(1, NARROW / aspect) of
    // the frame (see reframe), so a frame NARROW wide for its height or wider shows the watch at its full size.
    const NARROW = 0.86;
    let fit = 1;
    let width = 0, height = 0;   // the container's size in CSS pixels, as resize() last found it
    // Where the camera was last put (a named view, or a cam): the reader's zoom works about its point, and resetting
    // goes back to it (to the named view, or the three-quarter one after a cam).
    const home = { name: 'hero', target: new THREE.Vector3(), dist: 0 };
    function place(name, instant) {
      if (!placeAt(Object.prototype.hasOwnProperty.call(views, name) ? views[name] : null, instant, name)) return false;
      syncList(worn ? '' : name);
      return true;
    }
    function placeAt(v, instant, name) {
      if (!v || disposed) return false;
      const dir = new THREE.Vector3(...v.dir).normalize();
      const target = new THREE.Vector3(...v.target);
      const pos = target.clone().addScaledVector(dir, v.dist * fit);
      home.name = name || (worn ? wrist.stop : 'hero');
      const u = v.up ? new THREE.Vector3(...v.up) : worn ? camera.up.clone() : new THREE.Vector3(0, 1, 0);
      home.target.copy(target); home.dist = v.dist * fit;
      syncList('');   // a cam; place() names the view when it is one
      zoomLeft = 0;
      if (instant) settle(); else hold();   // instant: the page placing it (on load, from the address); else the reader
      if (instant || reducedMotion) {
        upright(u); if (worn) { wrist.pose(home.name, 1); reframe(); relit(); }
        camera.position.copy(pos); controls.target.copy(target); controls.update(); flight = null;
      } else {
        flight = { t: 0, p0: camera.position.clone(), p1: pos, q0: controls.target.clone(), q1: target, u0: camera.up.clone(), u1: u };
        if (worn) wrist.pose(home.name, 0);
      }
      return true;
    }
    /** Which way is up for the camera and for a drag: 12 o'clock, but the room's own up at some stops on the wrist. */
    function upright(u) {
      camera.up.copy(u).normalize();
      controls._quat.setFromUnitVectors(camera.up, new THREE.Vector3(0, 1, 0)); controls._quatInverse.copy(controls._quat).invert();
    }
    /** The lamps again, for the way the arm is held now. */
    function relit() { if (current) light(current.about.light); }
    function setView(name, instant = false) {
      if (worn && Object.prototype.hasOwnProperty.call(VIEWS, name)) setWrist(false, null, true, true);   // the watch's own view: off the wrist
      if (!place(name, instant)) return false;
      if ((instant || reducedMotion) && ready && !raf) redraw();   // the loop is stopped, so show the new view now
      return true;
    }
    function setCamera(cam, instant = false) {
      if (!placeAt(parseCam(cam), instant)) return false;
      if ((instant || reducedMotion) && ready && !raf) redraw();
      return true;
    }
    controls.addEventListener('start', () => {
      flight = null; turn.dragging = true; hold();
      syncList('');
      if (typeof options.onInteract === 'function') options.onInteract();
    });
    controls.addEventListener('end', () => { turn.dragging = false; hold(); });

    // The slow turn (see mount's comment): the watch in a balanced display. It moves the camera round the point looked
    // at, keeping the distance, and only in the loop, by dt, so it is smooth whatever the frame rate.
    // Spin: the camera goes evenly round a great circle tipped TIP from level, at angle th (a turn every SPIN_S):
    //   c(th) = (sin th cos TIP, sin th sin TIP, cos th),   height asin(sin th sin TIP), round th's azimuth atan2(...).
    // Axle: that circle's tilted axle turns about the upright by ps (a turn every SPIN_S * PHI seconds), adding ps to
    // the azimuth. Both grow at constant rates, so the watch turns like a rigid body on a gimbal; PHI is irrational,
    // so the path never closes and in time passes every direction between TIP below and TIP above.
    // Picking up: th and ps are found from the camera's azimuth and height, so the turn carries on from wherever the
    // reader left it (th's branch keeps the direction the height was going, rising first, so the first spin is seen
    // from above). A height the circle cannot reach (above or below TIP) is an offset that fades over SETTLE_S seconds,
    // and the speed eases in from rest over EASE_IN, once, as it picks up: after that it never changes.
    // FIRST: until the reader first does something, the turn sets out this soon after the loop starts, not after IDLE.
    const D = Math.PI / 180, PHI = (1 + Math.sqrt(5)) / 2;
    const SPIN_S = 72, AXLE_S = SPIN_S * PHI, IDLE = 6000, FIRST = 800, EASE_IN = 2.5, SETTLE_S = 4;
    const TIP = 58 * D;
    const turn = {
      able: !frozen && options.autoTurn !== false,   // never with a frozen clock: the shots must not move
      on: false,             // the reader's choice (the button, the space bar)
      moving: false, ramp: 0, dragging: false,
      th: 0, ps: 0,          // the spin's angle round its circle, and the axle's angle round the upright
      offAz: 0, offEl: 0,    // what the circle could not reach when the turn picked up; fades over SETTLE_S
      settled: 0,            // seconds since the turn picked up, for that fade
      rising: 1,             // the first spin rises, looking further down on the watch as it turns
      quietFrom: performance.now(),
      wait: FIRST,           // IDLE once the reader has done something
    };
    turn.on = turn.able && !reducedMotion;
    const turnOff = new THREE.Vector3();
    /** The reader did something: stop turning now, and wait IDLE ms from here. */
    function hold() { settle(); turn.wait = IDLE; }
    /** The camera was put somewhere without the reader (the page's first view): stop, and wait as before from here. */
    function settle() { turn.moving = false; turn.ramp = 0; turn.quietFrom = performance.now(); }
    const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));   // to -pi..pi
    /** Where the turn puts the camera at spin th and axle ps: azimuth and height in radians. */
    function turnPose(th, ps) {
      return {
        az: ps + Math.atan2(Math.sin(th) * Math.cos(TIP), Math.cos(th)),
        el: Math.asin(Math.sin(th) * Math.sin(TIP)),
      };
    }
    function turnStep(dt) {
      if (worn || !turn.on || !current || flight || zoomLeft || turn.dragging || held) return;
      if (performance.now() - turn.quietFrom < turn.wait) return;
      const off = turnOff.copy(camera.position).sub(controls.target);
      const len = off.length();
      if (!(len > 0)) return;
      const smooth = (x) => x * x * (3 - 2 * x);
      if (!turn.moving) {
        turn.moving = true;
        const az = Math.atan2(off.x, off.z), el = Math.asin(Math.max(-1, Math.min(1, off.y / len)));
        const a = Math.asin(Math.max(-1, Math.min(1, Math.sin(el) / Math.sin(TIP))));
        turn.th = turn.rising > 0 ? a : Math.PI - a;
        turn.ps = 0;
        const at = turnPose(turn.th, 0);
        turn.ps = wrap(az - at.az);
        turn.offAz = 0; turn.offEl = el - at.el;
        turn.settled = 0;
        syncList('', true);
        if (typeof options.onTurn === 'function') options.onTurn();
      }
      turn.ramp = Math.min(1, turn.ramp + dt / EASE_IN);
      const k = smooth(turn.ramp) * dt;   // eases in from rest, then steady
      turn.th += (2 * Math.PI / SPIN_S) * k;
      turn.ps += (2 * Math.PI / AXLE_S) * k;
      turn.settled += dt;
      turn.rising = Math.cos(turn.th) >= 0 ? 1 : -1;
      const fade = 1 - smooth(Math.min(1, turn.settled / SETTLE_S));
      const at = turnPose(turn.th, turn.ps);
      const az = at.az + fade * turn.offAz;
      const e = Math.max(-1.45, Math.min(1.45, at.el + fade * turn.offEl));
      off.set(Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az)).multiplyScalar(len);
      camera.position.copy(controls.target).add(off);
    }
    function setTurn(on) {
      if (!turn.able) return;
      turn.on = !!on;
      turn.moving = false; turn.ramp = 0;
      // Turned on by the reader: start now, easing in, rather than after the idle wait.
      turn.quietFrom = turn.on ? -Infinity : performance.now();
      syncTurn();
    }
    let syncTurn = () => {};

    // Full screen (see mount's comment). on: the reader's full screen is on, by the API (native) or maximized.
    const full = {
      able: options.fullscreen !== false,
      on: false, native: false, waiting: 0,
      leaving: false,   // the stage asked the browser to leave, and waits for its event
      told: false,      // onFullscreen(true) has been called, and onFullscreen(false) is owed
      saved: null,      // the camera and framing on entering, put back on leaving
      style: null,      // the container's style attribute before, put back as it was
      rootOverflow: null,
    };
    let syncFull = () => {};
    let syncNight = () => {};
    // Day or night (or a level between, for screenshots of the fade). It fades over a second while the loop runs;
    // otherwise (stopped, frozen screenshots, reduced motion, or asked to) it is there at once and drawn.
    function setNight(on, instant) {
      const to = typeof on === 'number' ? Math.max(0, Math.min(1, on)) : (on ? 1 : 0);
      const now = !!instant || reducedMotion || frozen || !raf;
      night.set(to, now);
      relight();
      syncNight();
      if (now && ready && current && !disposed) redraw();
    }
    // The reader changed it (their button or key): the page is told, so its address can follow.
    function told() {
      if (typeof options.onNight === 'function') { try { options.onNight(night.on); } catch (err) { console.error(err); } }
    }
    let syncWrist = () => {};
    let syncList = () => {};   // (name, turning): the full-screen view list names this view, or '' turned by hand
    let syncWatch = () => {};  // (id): the full-screen watch list names this watch
    let stepWatch = null;      // (by): ask for the watch by places on in the list (-1 the previous one), round the ends
    let watchRow = null;       // the full-screen row of the watch list and its arrows, when there is one
    let syncStraps = () => {}; // the full-screen strap list follows the watch showing and the strap it wears
    let syncOptions = () => {}; // (fit): the full-screen picker follows the watch showing and its model; fit: and finds its place

    // Zoom. The wheel zooms towards the pointer, the buttons and keys towards the middle, and a two-finger pinch (the
    // controls' own) about the point looked at. Zooming towards the pointer moves the point looked at, but never more
    // than REACH mm from the view's own point; zooming out brings it back there by the view's own distance. However
    // the reader then turns the watch, guard() keeps the camera out of the watch.
    const REACH = 16;
    let zoomLeft = 0, zoomX = null, zoomY = null;   // zoom still to come (a log of the factor), smoothed over frames
    let zoomedAt = -Infinity;                        // when the last zoom came, so a run of them reports one interaction
    const ndcZ = new THREE.Vector3();
    /** Move the camera to factor times its distance (within the limits); towards the pointer at (x, y) when zooming
     *  in, if one is given. False when it is at the limit already. */
    function zoomBy(factor, x, y) {
      const off = camera.position.clone().sub(controls.target);
      const d = off.length();
      const d2 = Math.max(NEAREST, Math.min(controls.maxDistance, d * factor));
      if (!(Math.abs(d2 - d) > 1e-6)) return false;
      if (d2 < d && x != null) {
        // Along the ray through the pointer, so what is under it stays there; the camera does not turn.
        const r = canvas.getBoundingClientRect();
        ndcZ.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1, 0.5).unproject(camera);
        const ray = ndcZ.sub(camera.position).normalize();
        const fwd = off.clone().negate().normalize();
        camera.position.addScaledVector(ray, d - d2);
        controls.target.copy(camera.position).addScaledVector(fwd, d2);
        const away = controls.target.clone().sub(home.target);
        if (away.length() > REACH) {
          controls.target.copy(home.target).addScaledVector(away.setLength(1), REACH);
          camera.position.copy(controls.target).addScaledVector(fwd, -d2);
        }
      } else {
        if (d2 > d) {
          // Out: back towards the view's own point, reaching it at the view's own distance.
          const k = home.dist > d ? Math.min(1, (d2 - d) / (home.dist - d)) : 1;
          controls.target.lerp(home.target, k);
        }
        camera.position.copy(controls.target).addScaledVector(off.setLength(1), d2);
      }
      return true;
    }
    function interacted() {
      flight = null;
      hold();
      syncList('');
      const now = performance.now();
      if (now - zoomedAt > 500 && typeof options.onInteract === 'function') options.onInteract();
      zoomedAt = now;
    }
    /** Zoom by factor, smoothly over the next frames while the loop runs (at once when it does not, or for reduced
     *  motion). x, y: the pointer, for zooming towards it. */
    function zoom(factor, x = null, y = null) {
      if (!current || disposed || !(factor > 0)) return;
      interacted();
      if (raf && !reducedMotion) { zoomLeft += Math.log(factor); zoomX = x; zoomY = y; return; }
      zoomLeft = 0;
      if (zoomBy(factor, x, y)) { controls.update(); if (ready && !raf) redraw(); }
    }
    function zoomStep(dt) {
      if (!zoomLeft) return;
      const part = Math.abs(zoomLeft) < 1e-3 ? zoomLeft : zoomLeft * Math.min(1, dt * 14);
      zoomLeft -= part;
      if (!zoomBy(Math.exp(part), zoomX, zoomY)) zoomLeft = 0;   // at a limit: drop the rest
    }
    // The camera is kept out of the watch: out of the box round the watch's group, grown by CLEAR mm (the near plane
    // is 2), which also keeps it out of a bracelet's loop. A camera that would be inside is moved straight away from
    // the point it looks at to the box's surface, as if zoomed out that far. No named view comes near it.
    // The box is measured the first time the camera comes within 120 mm (no named view does), from the vertices and
    // the world matrices as they stand, touching nothing of the watch: Box3.setFromObject would compute and keep each
    // geometry's bounding box and update matrices out of turn, and that alone changed the Navitimer's crystal in some
    // views.
    const CLEAR = 4;
    const keepOut = new THREE.Box3(), outward = new THREE.Ray();
    let measured = false;
    function measure(group) {
      const part = new THREE.Box3(), m = new THREE.Matrix4(), one = new THREE.Box3();
      group.traverse((o) => {
        const pos = o.geometry && o.geometry.getAttribute && o.geometry.getAttribute('position');
        if (!pos || !(o.isMesh || o.isLine || o.isPoints)) return;
        part.setFromBufferAttribute(pos);
        if (part.isEmpty()) return;
        if (o.isInstancedMesh) {
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, m);
            keepOut.union(one.copy(part).applyMatrix4(m.premultiply(o.matrixWorld)));
          }
        } else keepOut.union(part.applyMatrix4(o.matrixWorld));
      });
      if (!keepOut.isEmpty()) keepOut.expandByScalar(CLEAR);
    }
    function guard() {
      if (worn) wrist.guard(controls.target);
      if (!measured) {
        if (!current || camera.position.distanceTo(controls.target) > 120) return;
        measured = true;
        keepOut.makeEmpty();
        measure(current.group);
      }
      if (keepOut.isEmpty() || !keepOut.containsPoint(camera.position)) return;
      outward.origin.copy(camera.position);
      outward.direction.copy(camera.position).sub(controls.target);
      if (outward.direction.lengthSq() < 1e-9) return;
      outward.direction.normalize();
      if (outward.intersectBox(keepOut, camera.position)) camera.position.addScaledVector(outward.direction, 0.01);
    }
    // Whether a plain wheel (no Ctrl or Cmd) over the watch zooms it; see wheelZoom.
    function wheelIsOurs() {
      if (options.wheelZoom === 'modifier') return false;
      if (options.wheelZoom !== 'auto') return true;   // 'always', the default
      const fs = document.fullscreenElement;
      if (fs && (fs === container || fs.contains(container))) return true;
      if (full.on) return true;   // maximized: there is no page to scroll
      const se = document.scrollingElement || document.documentElement;
      return se.scrollHeight <= se.clientHeight + 1 && se.scrollWidth <= se.clientWidth + 1;
    }
    function zoomWheel(ev) {
      if (!current || !ready) return;
      if (!(ev.ctrlKey || ev.metaKey) && !wheelIsOurs()) return;   // the page's: it scrolls
      ev.preventDefault();   // neither the page's scroll nor the browser's own Ctrl+wheel zoom
      const dy = ev.deltaY * (ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? 400 : 1);
      if (!dy) return;
      // A trackpad pinch comes as a wheel with ctrlKey and small fractional steps; a mouse's notch as about 100.
      const rate = ev.ctrlKey && !Number.isInteger(ev.deltaY) ? 0.01 : 0.0015;
      zoom(Math.exp(Math.max(-0.7, Math.min(0.7, dy * rate))), ev.clientX, ev.clientY);
    }
    /** Back to the framing of the view last put (the three-quarter one after a cam), and tell the page which. */
    function reset() {
      if (!current || disposed) return;
      const name = Object.prototype.hasOwnProperty.call(views, home.name) ? home.name : 'hero';
      if (worn) { place(name); if ((reducedMotion || !raf) && ready) redraw(); return; }
      setView(name);
      if (typeof options.onView === 'function') options.onView(name);
    }
    listen(canvas, 'dblclick', (ev) => { if (!hit(ev)) reset(); });

    // The zoom buttons, in the stage's bottom left corner. They follow the canvas: hidden while it is, and taken away
    // with it.
    const STEP = 1.35;
    const ui = document.createElement('div');
    ui.className = 'watch3d-zoom';
    ui.setAttribute('role', 'group');
    ui.setAttribute('aria-label', 'Zoom and turn the 3D watch');
    ui.style.cssText = 'position:absolute;left:8px;bottom:8px;z-index:2;display:flex;touch-action:manipulation';
    const button = (text, label, act) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.title = label;
      b.setAttribute('aria-label', label);
      b.style.cssText = 'width:34px;height:34px;margin:0 -1px 0 0;padding:0;border:1px solid var(--ink,#111);border-radius:0;'
        + 'background:var(--paper,#fff);color:var(--ink,#111);font-family:inherit;font-size:20px;font-weight:500;line-height:1;cursor:pointer;opacity:.92';
      listen(b, 'click', () => { act(); });
      ui.append(b);
      return b;
    };
    button('+', 'Zoom in', () => zoom(1 / STEP));
    button('−', 'Zoom out', () => zoom(STEP));
    button('↺', 'Reset the view', reset).style.fontSize = '17px';
    if (turn.able) {
      const tb = button('', 'Turn the watch slowly', () => setTurn(!turn.on));
      // Drawn, not a glyph: fonts draw pause and play marks at odd sizes, or as emoji.
      const NS = 'http://www.w3.org/2000/svg';
      const icon = document.createElementNS(NS, 'svg');
      icon.setAttribute('viewBox', '0 0 12 12'); icon.setAttribute('width', '12'); icon.setAttribute('height', '12');
      icon.setAttribute('aria-hidden', 'true'); icon.style.display = 'block'; icon.style.margin = 'auto';
      const mark = document.createElementNS(NS, 'path');
      mark.setAttribute('fill', 'currentColor');
      icon.append(mark);
      tb.append(icon);
      syncTurn = () => {
        mark.setAttribute('d', turn.on ? 'M2 1h3v10H2zM7 1h3v10H7z' : 'M3 1l8 5-8 5z');
        tb.setAttribute('aria-pressed', turn.on ? 'true' : 'false');
        tb.title = turn.on ? 'Pause the slow turn (space)' : 'Turn the watch slowly (space)';
      };
      syncTurn();
    }
    {
      // Day and night: a moon by day (press for night), a sun by night.
      const nb = button('', 'Night view', () => { setNight(!night.on); told(); });
      const NS = 'http://www.w3.org/2000/svg';
      const icon = document.createElementNS(NS, 'svg');
      icon.setAttribute('viewBox', '0 0 12 12'); icon.setAttribute('width', '13'); icon.setAttribute('height', '13');
      icon.setAttribute('aria-hidden', 'true'); icon.style.display = 'block'; icon.style.margin = 'auto';
      const mark = document.createElementNS(NS, 'path');
      icon.append(mark);
      nb.append(icon);
      syncNight = () => {
        const on = night.on;
        if (on) {
          mark.setAttribute('d', 'M6 3.6a2.4 2.4 0 1 0 0 4.8a2.4 2.4 0 1 0 0-4.8zM6 .4v1.6M6 10v1.6M.4 6H2M10 6h1.6M2 2l1.1 1.1M8.9 8.9L10 10M2 10l1.1-1.1M8.9 3.1L10 2');
          mark.setAttribute('fill', 'none'); mark.setAttribute('stroke', 'currentColor'); mark.setAttribute('stroke-width', '1.3');
          mark.setAttribute('stroke-linecap', 'round');
        } else {
          mark.setAttribute('d', 'M7.6 1.1A5 5 0 1 0 10.9 8.4A4.1 4.1 0 0 1 7.6 1.1z');
          mark.setAttribute('fill', 'currentColor'); mark.removeAttribute('stroke');
        }
        nb.setAttribute('aria-pressed', on ? 'true' : 'false');
        // The name stays "Night view" and aria-pressed says whether it is on, as full screen does.
        nb.title = on ? 'Back to day (N)' : 'Night view: the lume in the dark (N)';
      };
      syncNight();
    }
    {
      // On the wrist: a watch head on a band across an arm.
      const wb = button('', 'On the wrist (W)', () => setWrist(!worn));
      wb.innerHTML = '<svg viewBox="0 0 12 12" width="15" height="15" aria-hidden="true" style="display:block;margin:auto" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M0 3.2h2.6M9.4 3.2H12M0 8.8h2.6M9.4 8.8H12M4.3 2.9V.4h3.4v2.5M4.3 9.1v2.5h3.4V9.1"/><circle cx="6" cy="6" r="3.3"/></svg>';
      wb.setAttribute('aria-label', 'On the wrist');
      syncWrist = () => { wb.setAttribute('aria-pressed', worn ? 'true' : 'false'); wb.title = worn ? 'Off the wrist (W)' : 'On the wrist, at its true size (W)'; };
      syncWrist();
    }
    if (typeof options.onCompare === 'function') {
      const cb = button('Compare', 'Compare with other watches (C)', () => options.onCompare());
      Object.assign(cb.style, { width: 'auto', padding: '0 10px', fontSize: '15px' });
      cb.className = 'watch3d-wide';
    }
    if (full.able) {
      const fb = button('', 'Full screen', () => setFull(!full.on));
      const NS = 'http://www.w3.org/2000/svg';
      const icon = document.createElementNS(NS, 'svg');
      icon.setAttribute('viewBox', '0 0 12 12'); icon.setAttribute('width', '13'); icon.setAttribute('height', '13');
      icon.setAttribute('aria-hidden', 'true'); icon.style.display = 'block'; icon.style.margin = 'auto';
      const mark = document.createElementNS(NS, 'path');
      mark.setAttribute('fill', 'none'); mark.setAttribute('stroke', 'currentColor'); mark.setAttribute('stroke-width', '1.6');
      mark.setAttribute('stroke-linecap', 'square');
      icon.append(mark);
      fb.append(icon);
      // The named views, shown only in full screen, where the page's own list is out of reach.
      const list = document.createElement('select');
      list.setAttribute('aria-label', 'View of the watch');
      list.style.cssText = 'display:none;height:34px;margin:0 0 0 8px;padding:0 8px;border:1px solid var(--ink,#111);border-radius:0;'
        + 'background:var(--paper,#fff);color:var(--ink,#111);font-family:inherit;font-size:15px;font-weight:500;line-height:1;cursor:pointer;opacity:.92;flex:0 1 auto;min-width:0;text-overflow:ellipsis';
      const blank = document.createElement('option');
      blank.value = ''; blank.hidden = true; blank.textContent = 'Turned by hand';
      list.append(blank);
      const labels = options.viewLabels && typeof options.viewLabels === 'object' ? options.viewLabels : {};
      const labelOf = n => (typeof labels[n] === 'string' && labels[n]) || (n === 'hero' ? 'Three-quarter' : n[0].toUpperCase() + n.slice(1));
      for (const n of Object.keys(VIEWS)) { const o = document.createElement('option'); o.value = n; o.textContent = labelOf(n); list.append(o); }
      list.value = 'hero';
      listen(list, 'change', () => {
        const n = list.value;
        if (!n || !setView(n)) return;
        if (typeof options.onView === 'function') options.onView(n);
      });
      ui.append(list);
      // The straps of a watch that offers more than one (about.straps), shown only in full screen beside the views.
      const straps = document.createElement('select');
      straps.setAttribute('aria-label', 'Strap of the watch');
      straps.style.cssText = list.style.cssText;
      listen(straps, 'change', () => {
        const id = straps.value;
        setStrap(id).then(done => { if (done && typeof options.onStrap === 'function') options.onStrap(id); }, broken);
      });
      ui.append(straps);
      syncStraps = () => {
        const offered = current && current.straps ? current.straps : [];
        if (straps.dataset.watch !== (current ? current.about.id : '')) {
          straps.dataset.watch = current ? current.about.id : '';
          straps.replaceChildren(...offered.map(t => { const o = document.createElement('option'); o.value = t.id; o.textContent = t.name; return o; }));
        }
        if (current && current.strap) straps.value = current.strap();
        straps.style.display = full.on && offered.length > 1 ? 'block' : 'none';
      };
      // The options of a watch that has them (about.options), shown only in full screen: a button, and the picker it opens
      // (kit/picker.js) above the other controls or in their place (see fitPicker).
      let choosing = false;
      const picker = makePicker({
        onPick: (ref, words) => setModel(ref).then((done) => {
          if (done && typeof options.onModel === 'function') options.onModel(ref, words);
          return done;
        }, (err) => { broken(err); return false; }),
        worn: () => (current && current.model ? current.model() : null),
        onClose: () => choose(false),
      });
      const pickBtn = button('Options', 'Options of the watch', () => choose(!choosing));
      Object.assign(pickBtn.style, { fontSize: '15px', padding: '0 12px' });
      pickBtn.setAttribute('aria-expanded', 'false');
      ui.append(picker.el);
      const choose = (open) => {
        choosing = open;
        syncFull();
        if (open) picker.focus(); else pickBtn.focus({ preventScroll: true });
      };
      syncOptions = (fit) => {
        const sold = current ? current.options : null;
        if (sold) picker.show(sold, current.model());
        if (!sold || !full.on) choosing = false;
        pickBtn.style.display = full.on && sold ? 'block' : 'none';
        pickBtn.setAttribute('aria-expanded', choosing ? 'true' : 'false');
        pickBtn.style.background = choosing ? 'var(--ink,#111)' : 'var(--paper,#fff)';
        pickBtn.style.color = choosing ? 'var(--paper,#fff)' : 'var(--ink,#111)';
        if (fit) fitPicker();
      };
      // Where the picker goes: beside the watch, above the controls, when the screen is wider than tall and has the room;
      // otherwise in their place. Its height is held while it is open. Upright, the watch is framed above it (see framed);
      // beside the watch it stands on its lower edge, and its rows would move up when a line comes under them (LINE, its room).
      const ROOM = 640, LINE = 20;
      const fitPicker = () => {
        const el = picker.el, side = width > height, above = side && height >= ROOM;
        el.hidden = !choosing; el.style.height = '';
        ui.classList.toggle('choosing', choosing && !above);
        if (!choosing) return;
        const s = safeInsets(), clear = Math.max(12, s.top) + Math.max(12, s.bottom);
        const most = above ? height - clear - (ui.offsetHeight - el.offsetHeight) : side ? height - clear : Math.round(height * 0.46);
        el.style.maxHeight = `${most}px`;
        if (side) { el.style.height = `${Math.min(most, el.offsetHeight + LINE)}px`; return; }
        ui.style.width = 'min(460px, calc(100% - 24px))';   // as with the watch row, should there be none
        el.style.height = `${el.offsetHeight}px`;
      };
      // The watches (options.watchList), shown only in full screen on a row of their own above the buttons: the
      // previous one, the list, the next one. The stage only asks: onPick(id) is the page's, which shows the watch
      // through show() as it would for its own list, so the page's list and address follow.
      const wl = options.watchList && Array.isArray(options.watchList.items) && typeof options.watchList.onPick === 'function'
        ? options.watchList.items.filter(w => w && typeof w.id === 'string' && typeof w.name === 'string') : [];
      if (wl.length > 1) {
        const row = document.createElement('div');
        row.setAttribute('role', 'group');
        row.setAttribute('aria-label', 'Switch watch');
        row.style.cssText = 'display:none;flex:0 0 100%;margin:0 0 8px;min-width:0';
        const pick = document.createElement('select');
        pick.setAttribute('aria-label', 'Choose a 3D watch');
        pick.style.cssText = list.style.cssText;   // as the view list, but always shown in its row, and filling it
        Object.assign(pick.style, { display: 'block', margin: '0 -1px 0 0', flex: '1 1 auto', width: 'auto', minWidth: '0' });
        for (const w of wl) { const o = document.createElement('option'); o.value = w.id; o.textContent = w.name; pick.append(o); }
        const ask = (id) => {
          if (!wl.some(w => w.id === id)) return;
          pick.value = id;
          options.watchList.onPick(id);
        };
        stepWatch = (by) => {
          const at = wl.findIndex(w => w.id === pick.value);
          ask(wl[((at < 0 ? 0 : at) + by + wl.length) % wl.length].id);
        };
        const prev = button('‹', 'Previous watch (←)', () => stepWatch(-1));
        prev.setAttribute('aria-keyshortcuts', 'ArrowLeft');
        const next = button('›', 'Next watch (→)', () => stepWatch(1));
        next.setAttribute('aria-keyshortcuts', 'ArrowRight');
        for (const b of [prev, next]) { b.style.fontSize = '26px'; b.style.lineHeight = '0'; b.style.paddingBottom = '3px'; }
        listen(pick, 'change', () => ask(pick.value));
        row.append(prev, pick, next);
        ui.prepend(row);
        syncWatch = (id) => { if (wl.some(w => w.id === id)) pick.value = id; };
        watchRow = row;
      }
      let shareBtn = null, shareWrap = null;
      if (options.share && typeof options.share.act === 'function') {
        const NS = 'http://www.w3.org/2000/svg';
        shareWrap = document.createElement('span');
        shareWrap.style.cssText = 'position:relative;display:inline-flex;flex:0 0 auto;margin-left:8px';
        // In the side panel the button is at the panel's right edge: what it opens (a toast, the link to copy) goes over
        // the panel instead, which has room for it (.watch3d-zoom.side in style.css).
        shareBtn = button('', 'Share this watch', () => options.share.act(shareBtn, sideLayout() ? ui : shareWrap));
        shareBtn.className = 'watch3d-share';
        shareBtn.style.margin = '0';
        shareBtn.style.display = 'grid';
        shareBtn.style.placeItems = 'center';
        const sIcon = document.createElementNS(NS, 'svg');
        sIcon.setAttribute('viewBox', '0 0 24 24'); sIcon.setAttribute('width', '17'); sIcon.setAttribute('height', '17');
        sIcon.setAttribute('fill', 'none'); sIcon.setAttribute('stroke', 'currentColor'); sIcon.setAttribute('stroke-width', '1.8');
        sIcon.setAttribute('stroke-linecap', 'square'); sIcon.setAttribute('aria-hidden', 'true');
        sIcon.style.display = 'block';
        const sPath = document.createElementNS(NS, 'path');
        sPath.setAttribute('d', 'M12 3v12M7.5 7.5L12 3l4.5 4.5M5 13v7h14v-7');
        sIcon.append(sPath);
        shareBtn.append(sIcon);
        shareWrap.append(shareBtn);
        if (watchRow) watchRow.append(shareWrap);
        else { shareWrap.style.display = 'none'; ui.append(shareWrap); }
      }
      const placeShare = () => {
        if (!shareBtn || !shareWrap) return;
        const native = typeof options.share.canShare === 'function' && options.share.canShare();
        const sLabel = native ? 'Share this watch' : 'Copy link to this watch';
        shareBtn.title = sLabel;
        shareBtn.setAttribute('aria-label', sLabel);
        if (sideLayout()) {
          // Full screen, wider than tall: in the side panel, on the line of the view list (see syncFull).
          if (shareWrap.previousElementSibling !== list) list.after(shareWrap);
          Object.assign(shareWrap.style, {
            position: 'relative', left: '', top: '', right: '', bottom: '',
            marginLeft: '8px', zIndex: '', display: 'inline-flex',
          });
          shareBtn.style.width = '44px'; shareBtn.style.height = '44px'; shareBtn.style.flexShrink = '0';
        } else {
          const homeParent = watchRow || ui;
          if (shareWrap.parentElement !== homeParent || shareWrap.previousElementSibling === list) homeParent.append(shareWrap);
          Object.assign(shareWrap.style, {
            position: 'relative', left: '', top: '', right: '', bottom: '',
            marginLeft: watchRow ? '8px' : '0', zIndex: '',
            display: !watchRow && !full.on ? 'none' : 'inline-flex',
          });
        }
      };
      undo.push(() => { if (shareWrap) shareWrap.remove(); });
      // turning: the slow turn has set out from the view named, so the list keeps naming it, and choosing it goes back.
      syncList = (name, turning) => {
        if (turning) {
          const was = list.value;
          if (!was) return;
          blank.textContent = labelOf(was);
        } else blank.textContent = worn ? 'On the wrist' : 'Turned by hand';
        list.value = name;
      };
      syncFull = () => {
        mark.setAttribute('d', full.on ? 'M4 1v3H1M8 1v3h3M11 8H8v3M1 8h3v3' : 'M1 4V1h3M8 1h3v3M11 8v3H8M4 11H1V8');
        fb.setAttribute('aria-pressed', full.on ? 'true' : 'false');
        fb.title = full.on ? 'Leave full screen (F or Esc)' : 'Full screen (F)';
        // Larger targets for a finger in full screen, clear of a phone's notch and home bar; as before otherwise.
        const size = full.on ? '44px' : '34px';
        for (const b of ui.querySelectorAll('button')) { if (b.closest('.share-pop,.watch-opts')) continue; b.style.width = b === pickBtn || b.className === 'watch3d-wide' ? 'auto' : size; b.style.height = size; b.style.flexShrink = '0'; }
        if (full.on) {   // the row of buttons fits a phone's width, or the side panel's
          const row = [...ui.children].filter(b => b.tagName === 'BUTTON' && b !== pickBtn && b.className !== 'watch3d-wide'), beside = sideLayout();
          const worded = ui.querySelector('.watch3d-wide'), room = (beside ? beside.panel : width - 24) - (worded ? worded.offsetWidth : 0);
          for (const b of row) b.style.width = Math.min(44, Math.floor((room - 1) / row.length) + 1) + 'px';
        }
        ui.style.maxWidth = full.on ? 'calc(100% - 24px)' : '';   // a narrow screen narrows the list, not the buttons
        for (const sel of ui.querySelectorAll('select')) sel.style.height = size;
        list.style.display = full.on ? 'block' : 'none';
        syncStraps();
        if (shareBtn) placeShare();
        ui.style.left = full.on ? 'max(12px, env(safe-area-inset-left))' : '8px';
        ui.style.bottom = full.on ? 'max(12px, env(safe-area-inset-bottom))' : '8px';
        ui.style.flexWrap = full.on ? 'wrap' : 'nowrap';
        if (watchRow) {
          // A set width, so the row of watches can take all of it and the buttons and view list go on the line below.
          watchRow.style.display = full.on ? 'flex' : 'none';
          ui.style.width = full.on ? 'min(460px, calc(100% - 24px))' : '';
        }
        // A short, wide screen: the same controls as a panel at the bottom of the left side (see sideLayout), a line
        // each: the watch row, the buttons, the view list with Share, the strap list. The watch is framed beside it.
        const side = sideLayout();
        ui.classList.toggle('side', !!side);
        ui.classList.toggle('full', full.on);
        if (side) {
          ui.style.left = side.left + 'px';
          ui.style.width = side.panel + 'px';
          ui.style.maxWidth = 'none';
          ui.style.rowGap = '8px';
          ui.style.alignContent = 'flex-end';
          if (watchRow) watchRow.style.margin = '0';
          // Wider than what the buttons leave, so it starts a line; Share (8 + 44) beside it, or it takes the line.
          Object.assign(list.style, { margin: '0', flex: '1 1 calc(100% - 52px)' });
          for (const one of [straps, pickBtn]) Object.assign(one.style, { margin: '0', flex: '0 0 100%' });
        } else {
          if (!watchRow) ui.style.width = '';
          ui.style.rowGap = '';
          ui.style.alignContent = '';
          if (watchRow) watchRow.style.margin = '0 0 8px';
          for (const sel of [list, straps, pickBtn]) Object.assign(sel.style, { margin: '0 0 0 8px', flex: '0 1 auto' });
        }
        syncOptions(true);
        if (reframe() && ready && !raf && !disposed) redraw();
      };
      syncFull();
    }
    undo.push(() => { ui.remove(); });
    container.append(ui);
    // (display rather than hidden, which the inline display would override)
    const follow = () => {
      const off = canvas.hidden || !ready;
      ui.style.display = off ? 'none' : 'flex';
      if (off && full.on) setFull(false);
    };
    const mo = new MutationObserver(follow);
    mo.observe(canvas, { attributes: true, attributeFilter: ['hidden'] });
    undo.push(() => mo.disconnect());
    follow();

    // Keys, while the watch or its buttons have the focus: + and - zoom, 0 resets. With Ctrl or Cmd they are the
    // browser's own page zoom, and are left to it.
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-keyshortcuts', ['+ - 0', turn.able ? 'Space' : '', full.able ? 'F' : '', 'N', 'W', options.onCompare ? 'C' : ''].filter(Boolean).join(' '));
    const onKey = (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.target.closest && ev.target.closest('.share-pop,.watch-opts')) return;   // the link to copy, opened over the side panel; the picker
      if (!current && !(full.on && (ev.key === 'f' || ev.key === 'F'))) return;   // F still leaves while the next watch builds
      if (ev.key === '+' || ev.key === '=') zoom(1 / STEP);
      else if (ev.key === '-' || ev.key === '_') zoom(STEP);
      else if (ev.key === '0' && ev.target === canvas) reset();
      else if (ev.key === ' ' && ev.target === canvas && turn.able) setTurn(!turn.on);   // on a button, space presses it
      else if ((ev.key === 'f' || ev.key === 'F') && full.able && ev.target.tagName !== 'SELECT') setFull(!full.on);   // in the list, F picks Front
      else if ((ev.key === 'n' || ev.key === 'N') && ev.target.tagName !== 'SELECT') { setNight(!night.on); told(); }
      else if ((ev.key === 'w' || ev.key === 'W') && ev.target.tagName !== 'SELECT') setWrist(!worn);
      else if ((ev.key === 'c' || ev.key === 'C') && ev.target.tagName !== 'SELECT' && typeof options.onCompare === 'function') options.onCompare();
      else return;
      ev.preventDefault();
    };
    listen(canvas, 'keydown', onKey);
    listen(canvas, 'pointerdown', () => { canvas.focus({ preventScroll: true }); });
    listen(ui, 'keydown', onKey);

    // Parts the reader can press (a watch's press list): pressing one calls its down(), letting go its up(), and the
    // orbit controls sit that gesture out. Everywhere else a drag turns the watch. A part is pressed only where it shows:
    // the dial over a movement, the bracelet over the back or the arm under it stops the press. What is clear does not
    // (a crystal, an unseen press zone).
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), met = [];
    const local = new THREE.Ray(), inverse = new THREE.Matrix4(), at = new THREE.Vector3();
    const solid = (m) => !!m && m.visible && m.depthWrite && !m.transparent;
    /** Whether a mesh's box begins nearer than ray.far. A mesh tests its every triangle, too slow for each move of the mouse. */
    const begins = (o) => {
      const own = o.isInstancedMesh ? o : o.geometry;
      if (!own.boundingBox) own.computeBoundingBox();
      local.copy(ray.ray).applyMatrix4(inverse.copy(o.matrixWorld).invert());
      if (own.boundingBox.containsPoint(local.origin)) return true;
      return !!local.intersectBox(own.boundingBox, at) && at.applyMatrix4(o.matrixWorld).distanceTo(ray.ray.origin) < ray.far;
    };
    /** Whether anything solid in `o` lies nearer than ray.far. The pressable parts are left out: the nearest is the one asked about. */
    const covers = (o, parts) => {
      if (!o.visible || parts.includes(o)) return false;
      if (o.isMesh && [].concat(o.material).some(solid) && begins(o)) {
        met.length = 0; o.raycast(ray, met);
        if (met.some(h => solid(Array.isArray(o.material) ? o.material[h.face.materialIndex] : o.material))) return true;
      }
      return o.children.some(c => covers(c, parts));
    };
    const hit = (ev) => {
      const press = current ? current.press : null;
      if (!press || !press.length) return null;
      const r = canvas.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera); ray.far = Infinity;
      const targets = press.map(p => p.object);
      const found = ray.intersectObjects(targets, true)[0];
      if (!found) return null;
      ray.far = found.distance - 0.01;   // mm: a zone laid on a surface is not under it
      if (covers(scene, targets)) return null;
      let o = found.object;
      while (o && !targets.includes(o)) o = o.parent;
      return o ? press[targets.indexOf(o)] : null;
    };
    let held = null;
    // capture phase, so the orbit controls can be told to sit this gesture out before they see it
    listen(canvas, 'pointerdown', (ev) => {
      held = hit(ev);
      if (!held) return;
      hold();
      controls.enabled = false;
      try { held.down(); } catch (err) { broken(err); }   // as an error in tick: the watch is stopped and freed
    }, { capture: true });
    const release = () => {
      if (!held) return;
      const was = held;
      held = null; controls.enabled = true;
      hold();
      if (typeof was.up === 'function') { try { was.up(); } catch (err) { broken(err); } }
    };
    listen(window, 'pointerup', release);
    listen(window, 'pointercancel', release);
    listen(canvas, 'pointermove', (ev) => {
      if (ev.buttons === 0) canvas.style.cursor = hit(ev) ? 'pointer' : 'grab';
    });

    // The frame: the scene, then the case's glare and (at night) the lume's halo over it. The counts the report gives are
    // the scene's alone.
    const drawn = { triangles: 0, calls: 0 };
    function draw() {
      if (worn) { wrist.evening(night.level); wrist.backdrop(); }
      renderer.render(scene, camera);
      drawn.triangles = renderer.info.render.triangles; drawn.calls = renderer.info.render.calls;
      if (display.on) display.glare();   // also while it fades to night: what is no longer hot has none
      if (night.level > 0) { if (worn) wrist.mute(true); night.halo(); if (worn) wrist.mute(false); }
    }
    function renderOnce() {
      controls.update();
      guard();
      if (current) current.tick(clock(), 0, camera);
      draw();
    }
    // A watch that throws once it is showing is stopped and freed, and the error reported once, not every frame.
    function broken(err) {
      stop();
      unload();
      if (typeof options.onError === 'function') options.onError(err);
      else console.error('The 3D watch stopped: its code threw.', err);
    }
    // A frame asked for outside the loop (a new view, a resize): the same, guarded.
    function redraw() {
      try { renderOnce(); } catch (err) { broken(err); }
    }

    // A browser short of memory may give the canvas a smaller drawing buffer than its width and height ask for (Chromium
    // does, under load, for a large one). three.js would still draw at the asked size, so the picture would land magnified
    // in the corner. The pixel ratio is lowered until the buffer is whole, and kept lower for that size.
    let capped = null;   // { w, h, ratio } the ratio the browser allowed at that size
    function ratioFor(w, h) {
      const ratio = pixelRatioFor(w, h);
      return capped && capped.w === w && capped.h === h ? Math.min(ratio, capped.ratio) : ratio;
    }
    function fitBuffer() {
      const gl = renderer.getContext();
      const s = Math.min(gl.drawingBufferWidth / canvas.width, gl.drawingBufferHeight / canvas.height);
      if (!(s < 1) || !(s > 0)) return;
      const ratio = renderer.getPixelRatio() * s;
      capped = { w: width, h: height, ratio };
      renderer.setPixelRatio(ratio);   // sets the canvas size again, to what the buffer holds
    }
    function resize() {
      const w = Math.round(container.clientWidth), h = Math.round(container.clientHeight);
      const ratio = ratioFor(w, h);
      if (!w || !h || (w === width && h === height && ratio === renderer.getPixelRatio())) return false;
      width = w; height = h;
      if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      fitBuffer();
      shadowFor(full.on);
      reframe();
      return true;
    }
    // Full screen on a screen wider than tall (a phone held sideways, a desktop): rows of controls along the bottom
    // would sit over the watch, which is framed for the full height (on a phone they took over a quarter of it). So
    // the controls go in a panel at the bottom of the left side (see syncFull), and the views are framed in the rest
    // of the screen, to its right: the frame. Width is what a wide screen has to spare, and the watch keeps the whole
    // height. The panel is as wide as leaves the frame NARROW wide for its height, between PANEL_MIN (the buttons
    // in one row) and PANEL_MAX. Null while not in full screen and on a screen not wider than tall (a phone held
    // upright), where the controls stay in their rows along the bottom, under the watch.
    const PANEL_MIN = 303, PANEL_MAX = 320, PANEL_GAP = 12;
    let insetProbe = null;
    /** The screen's safe-area insets (a notch, a home bar) in CSS pixels; 0 where there are none. */
    function safeInsets() {
      if (!insetProbe) {
        insetProbe = document.createElement('div');
        insetProbe.setAttribute('aria-hidden', 'true');
        insetProbe.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;'
          + 'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
        container.append(insetProbe);
        undo.push(() => insetProbe.remove());
      }
      const cs = getComputedStyle(insetProbe), n = (v) => parseFloat(v) || 0;
      return { top: n(cs.paddingTop), right: n(cs.paddingRight), bottom: n(cs.paddingBottom), left: n(cs.paddingLeft) };
    }
    /** The side panel and the frame beside it, in CSS pixels from the container's top left; null when there is none. */
    function sideLayout() {
      if (!full.on || !(width > height)) return null;
      const s = safeInsets();
      const left = Math.max(12, s.left);
      const panel = Math.round(Math.max(PANEL_MIN, Math.min(PANEL_MAX, width - left - PANEL_GAP - s.right - NARROW * height)));
      const x = left + panel + PANEL_GAP;
      return { left, panel, frame: { x, y: 0, w: Math.max(1, width - x - s.right), h: height } };
    }
    /** The part of the canvas the views are framed in, or null for all of it: beside the side panel, or on a screen taller
     *  than wide, above the picker while it is open in place of the controls. */
    function framed() {
      const side = sideLayout();
      if (side) return side.frame;
      if (!full.on || !ui.classList.contains('choosing')) return null;
      return { x: 0, y: 0, w: width, h: Math.max(1, ui.offsetTop - 8) };
    }
    /** Frame the views in the frame (all of the canvas unless framed gives a part): the camera's lens is shifted so
     *  the frame's middle is where the canvas's would be, and the canvas still draws all of it, so the watch zoomed in
     *  can pass under the panel. Then stand back by fit for a narrow frame, keeping the watch the same size across the
     *  frame when its shape changes. True when anything changed. */
    function reframe() {
      if (!width || !height) return false;
      const was = camera.projectionMatrix.clone();
      const f = framed();
      if (worn) camera.fov = wrist.lens(f ? f.w / f.h : width / height);
      if (f) {
        camera.setViewOffset(f.w, f.h, -f.x, -f.y, width, height);   // also sets the aspect, the frame's
      } else {
        camera.clearViewOffset();
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }
      const next = worn ? 1 : Math.max(1, NARROW / camera.aspect);   // on the wrist the lens does it
      if (next === fit) return !was.equals(camera.projectionMatrix);
      camera.position.sub(controls.target).multiplyScalar(next / fit).add(controls.target);
      if (flight) flight.p1.sub(flight.q1).multiplyScalar(next / fit).add(flight.q1);
      home.dist *= next / fit;
      fit = next;
      return true;
    }
    // Resizing clears the canvas, and the observer runs after this frame's draw, so draw again at once. A canvas that
    // is stopped and not displayed is left alone; start() fits it before its first frame.
    const ro = new ResizeObserver(() => {
      if (disposed || (!raf && !canvas.getClientRects().length)) return;
      if (resize()) { if (full.on) syncFull(); redraw(); }
    });
    ro.observe(container);
    undo.push(() => ro.disconnect());
    resize();

    // Full screen. The browser's full screen is driven by its fullscreenchange event, not by the button: Esc leaves it
    // without any key event reaching the page. The prefixed names are Safari's before 16.4 (and iPad's).
    const api = {
      element: () => document.fullscreenElement || document.webkitFullscreenElement || null,
      enabled: () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled)
        && typeof (container.requestFullscreen || container.webkitRequestFullscreen) === 'function',
      request: () => (container.requestFullscreen || container.webkitRequestFullscreen).call(container),
      exit: () => (document.exitFullscreen || document.webkitExitFullscreen).call(document),
    };
    /** The colour of what is behind the container, which it takes while it fills the screen (the canvas is clear). */
    function groundColour() {
      for (let el = container.parentElement; el; el = el.parentElement) {
        const c = getComputedStyle(el).backgroundColor;
        if (c && c !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(c)) return c;
      }
      return '#fff';
    }
    function setFull(on) {
      if (!full.able || disposed) return;
      if (on && !full.on && current) enterFull();
      else if (!on && full.on) leaveFull();
    }
    function enterFull() {
      const at = flight ? { pos: flight.p1.clone(), target: flight.q1.clone() } : { pos: camera.position.clone(), target: controls.target.clone() };
      full.saved = { ...at, home: { name: home.name, target: home.target.clone(), dist: home.dist }, fit, watch: current };
      full.on = true; full.native = false;
      full.style = container.getAttribute('style');
      container.style.background = groundColour();
      container.style.overflow = 'hidden';
      if (api.enabled()) {
        let asked;
        try { asked = api.request(); } catch (e) { asked = Promise.reject(e); }
        if (asked && typeof asked.then === 'function') asked.then(null, () => { if (full.on && !full.native) maximize(); });
        else {
          // An old Safari gives no promise: if its event has not come soon, it refused.
          clearTimeout(full.waiting);
          full.waiting = setTimeout(() => { if (full.on && !full.native) maximize(); }, 1000);
        }
      } else maximize();
      entered();
    }
    /** The stand-in where the API is missing or refuses: fixed over the whole window, above the page. */
    function maximize() {
      const st = container.style;
      st.position = 'fixed'; st.inset = '0'; st.left = '0'; st.top = '0'; st.right = '0'; st.bottom = '0';
      st.width = 'auto'; st.height = 'auto'; st.maxWidth = 'none'; st.maxHeight = 'none'; st.margin = '0';
      // The visible height, with or without the browser's own bars (a browser without dvh ignores it and keeps the
      // insets above); top, bottom and height all set, the bottom gives way.
      st.height = '100dvh';
      st.aspectRatio = 'auto'; st.zIndex = '2147483000'; st.transform = 'none';
      const root = document.documentElement;
      if (full.rootOverflow === null) { full.rootOverflow = root.style.overflow; root.style.overflow = 'hidden'; }
      entered();
    }
    function entered() {
      if (resize()) redraw();
      syncFull();
      if (typeof options.onFullscreen === 'function' && !full.told) { full.told = true; options.onFullscreen(true); }
    }
    function leaveFull() {
      clearTimeout(full.waiting);
      if (api.element() === container) {
        // The browser leaves first; its fullscreenchange finishes the job, once the container has its size again.
        full.leaving = true;
        try { const p = api.exit(); if (p && typeof p.then === 'function') p.then(null, () => left()); } catch (e) { left(); }
        return;
      }
      left();
    }
    /** Put everything back: the container's style, the page's scroll, the size, the shadow map, then the camera. */
    function left() {
      if (!full.on) return;
      full.on = false; full.native = false; full.leaving = false;
      clearTimeout(full.waiting);
      if (full.style === null) container.removeAttribute('style'); else container.setAttribute('style', full.style);
      if (full.rootOverflow !== null) { document.documentElement.style.overflow = full.rootOverflow; full.rootOverflow = null; }
      resize();   // first, at once: the observer's resize, later, would find nothing to do and so not move the camera again
      reframe();  // the whole canvas again, should the size not have changed
      const s = full.saved;
      full.saved = null;
      if (s && s.watch === current && current && !disposed) {
        flight = null; zoomLeft = 0;
        // Drop what is left of a drag's glide first, or the next update would carry it on from the restored camera.
        controls.enableDamping = false; controls.update(); controls.enableDamping = true;
        // As it was; scaled only if the window itself changed shape meanwhile, as resize() would have.
        const k = fit / s.fit;
        if (worn) placeAt(views[s.home.name], true, s.home.name);   // the arm as it was held, too
        home.name = s.home.name; home.target.copy(s.home.target); home.dist = s.home.dist * k;
        controls.target.copy(s.target);
        camera.position.copy(s.pos).sub(s.target).multiplyScalar(k).add(s.target);
        controls.update();
        hold();
      }
      syncFull();
      if (!disposed && ready && !raf) redraw();
      if (full.told) { full.told = false; if (!disposed && typeof options.onFullscreen === 'function') options.onFullscreen(false); }
    }
    for (const type of ['fullscreenchange', 'webkitfullscreenchange']) {
      listen(document, type, () => {
        const el = api.element();
        if (el === container) {
          if (full.on) { full.native = true; clearTimeout(full.waiting); }
          else api.exit();   // the reader left before the browser had finished going full screen: finish leaving
          return;
        }
        if (full.on && (full.native || full.leaving)) left();
      });
    }
    // Esc leaves the maximized stand-in (the browser's own full screen handles Esc itself).
    listen(document, 'keydown', (ev) => {
      if (ev.key === 'Escape' && full.on && !full.native && api.element() !== container) { ev.preventDefault(); setFull(false); }
    });
    // In full screen, the left and right arrow keys ask for the previous and next watch (options.watchList), unless the
    // focus is in a field or list, whose own arrows they are.
    listen(document, 'keydown', (ev) => {
      if (!full.on || !stepWatch || disposed || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      // Only from the watch, its controls or nowhere in particular: not from the page under the maximized stand-in.
      const t = ev.target;
      if (!(t === document.body || t === document.documentElement || container.contains(t))) return;
      if (t.closest && t.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')) return;
      ev.preventDefault();
      if (ev.repeat) return;   // a held key is one press, not a run of builds
      stepWatch(ev.key === 'ArrowLeft' ? -1 : 1);
    });
    // In full screen the reader sees the watch several times larger, so the shadow of the hands needs the finer map
    // even where the page asked for the smaller one (a narrow window, chosen at mount). The normal size keeps the
    // map the page asked for.
    function shadowFor(on) {
      const size = on && shadowSize < 4096 && Math.min(width, height) > 720 ? 4096 : shadowSize;
      if (key.shadow.mapSize.x === size) return;
      key.shadow.mapSize.set(size, size);
      if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
    }
    undo.push(() => {
      // Disposed while full: give the screen and the page back.
      if (!full.on) return;
      full.on = false;
      clearTimeout(full.waiting);
      if (full.style === null) container.removeAttribute('style'); else container.setAttribute('style', full.style);
      if (full.rootOverflow !== null) { document.documentElement.style.overflow = full.rootOverflow; full.rootOverflow = null; }
      if (api.element() === container) { try { const p = api.exit(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* gone */ } }
      if (full.told && typeof options.onFullscreen === 'function') { full.told = false; try { options.onFullscreen(false); } catch (e) { /* the page is tearing down */ } }
    });

    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let last = 0, stoppedAt = performance.now();
    function frame(now) {
      raf = requestAnimationFrame(frame);
      try { step(now); } catch (err) { broken(err); }
    }
    function step(now) {
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
      if (flight) {
        flight.t = Math.min(1, flight.t + dt / 1.1);
        const k = ease(flight.t);
        // Swing round the target rather than cutting through the watch.
        const a = flight.p0.clone().sub(flight.q0), b = flight.p1.clone().sub(flight.q1);
        const la = a.length(), lb = b.length();
        const q = new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
        const dirNow = a.clone().normalize().applyQuaternion(new THREE.Quaternion().slerp(q, k));
        const tgt = flight.q0.clone().lerp(flight.q1, k);
        camera.position.copy(tgt).addScaledVector(dirNow, la + (lb - la) * k);
        controls.target.copy(tgt);
        upright(flight.u0.clone().lerp(flight.u1, k));
        if (worn) { wrist.pose(home.name, k); reframe(); relit(); }
        if (flight.t >= 1) flight = null;
      }
      zoomStep(dt);
      turnStep(dt);
      controls.update();
      guard();
      if (current) current.tick(clock(), dt, camera);
      if (night.step(dt)) relight();   // out of the case once it is dark
      if (!frozen) { display.pace(dt); if (!reducedMotion) display.drift(dt); }
      draw();
    }
    // The loop runs only with a watch to show; show() stops it, and the caller starts it again when it wants it.
    function start() {
      if (raf || disposed || !current) return;
      const now = performance.now();
      // A watch whose works count frame by frame is told how long the loop was stopped.
      if (typeof current.idle === 'function' && stoppedAt !== null) {
        try { current.idle(Math.max(0, now - stoppedAt) / 1000); } catch (err) { broken(err); return; }
      }
      stoppedAt = null;
      last = now;
      if (turn.wait === FIRST) turn.quietFrom = now;   // the first turn sets out FIRST ms after the watch is in sight
      resize();
      raf = requestAnimationFrame((t) => { last = t; frame(t); });
    }
    function stop() {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
      stoppedAt = performance.now();
      turn.moving = false; turn.ramp = 0;   // eases in again when the loop starts
    }

    // A context lost during a build is reported by show's rejection; onLost is for one lost afterwards.
    listen(canvas, 'webglcontextlost', () => {
      stop();
      if (ready && !disposed && typeof options.onLost === 'function') options.onLost();
    });

    // The watch's copies of the kit's materials, used on its meshes or not (their textures are the kit's and stay).
    function dropCopies(made) {
      for (const m of made || []) { try { m.dispose(); } catch (e) { /* freed already */ } }
    }
    function unload() {
      if (held) { held = null; controls.enabled = true; }
      canvas.style.cursor = 'grab';
      canvas.setAttribute('aria-label', UNNAMED);
      if (current) { const was = current; current = null; releaseWatch = null; night.adopt(null); display.bare(); if (wrist) { wrist.bare(); wrist.unfit(); } freeGroup(was.group, shared, was.dispose); dropCopies(was.copies); }
      views = worn ? wrist.views : VIEWS;
      keepOut.makeEmpty(); measured = false;
      restoreSettings();
      light(null);
    }

    // The watch's report, if it is plain data, with the counts of the frame last drawn; one that is not, or whose
    // warnings are not a list, becomes a warning itself, so a check the watch failed cannot drop out of sight with it.
    function account(report, id) {
      let given = report == null ? {} : report;
      const problems = [];
      if (typeof given !== 'object' || Array.isArray(given)) { problems.push('report is not an object'); given = {}; }
      try { given = JSON.parse(JSON.stringify(given)) || {}; } catch (err) {
        problems.push(`report is not plain data: ${err && err.message}`);
        given = { warnings: given.warnings };
      }
      const text = (w) => { if (typeof w === 'string') return w; try { return JSON.stringify(w) ?? String(w); } catch (e) { return String(w); } };
      let warnings = [];
      if (Array.isArray(given.warnings)) warnings = given.warnings.map(text);
      else if (given.warnings !== undefined) {
        problems.push('report.warnings is not a list of strings');
        if (given.warnings !== null) warnings = [text(given.warnings)];
      }
      const info = renderer.info;
      return {
        ...given, watch: id,
        triangles: drawn.triangles, drawCalls: drawn.calls,
        geometries: info.memory.geometries, textures: info.memory.textures,
        warnings: [...problems, ...warnings],
      };
    }
    // show() calls run one after another, and only the last one asked for puts its watch in the scene: an earlier call
    // that finds a later one waiting resolves without showing anything.
    let latest = 0, queue = Promise.resolve();
    async function load(id, ticket, strap, model) {
      if (disposed) throw new Error('The 3D watch has been disposed');
      if (ticket !== latest) return;
      stop();
      unload();
      const mod = await import(`../watches/${id}/index.js`);
      if (disposed || ticket !== latest) return;
      if (!mod.about || mod.about.id !== id || typeof mod.build !== 'function') throw new Error(`watches/${id}/index.js does not export about and build`);
      const a = mod.about;
      if (typeof a.label !== 'string' || typeof a.hint !== 'string' || (a.caption != null && typeof a.caption !== 'string')) {
        throw new Error(`watches/${id}/index.js: about.label and about.hint must be strings, and about.caption one if given`);
      }
      const fault = lightFault(a.light) || viewsFault(a.views)
        || (a.straps != null && !(Array.isArray(a.straps) && a.straps.length > 1
          && a.straps.every(t => t && typeof t.id === 'string' && typeof t.name === 'string')) ? 'about.straps must be a list of two or more { id, name }' : '');
      if (fault) throw new Error(`watches/${id}/index.js: ${fault}`);
      let sold;
      try { sold = optionsOf(a); } catch (err) { throw new Error(`watches/${id}/index.js: ${err.message}`); }
      const copies = materialsFor();
      let built;
      try {
        const offered = a.straps ? a.straps.map(t => t.id) : [];
        built = await mod.build({ M: copies.mine, renderer, frozen, ...(offered.length ? { strap: offered.includes(strap) ? strap : offered[0] } : {}),
          ...(sold ? { model: sold.model(model) || sold.first } : {}) });
      } catch (err) {
        dropCopies(copies.made); restoreSettings();
        throw err;
      }
      const group = built && built.group && built.group.isObject3D ? built.group : null;
      const own = built && typeof built.dispose === 'function' ? () => built.dispose() : null;
      // Frees what the build made when it is not to be shown: its group, its own dispose(), the material copies.
      const discard = () => {
        if (group) freeGroup(group, shared, own);
        else if (own) { try { own(); } catch (e) { console.error('The 3D watch threw while releasing what it made.', e); } }
        dropCopies(copies.made);
        restoreSettings();
      };
      if (disposed || ticket !== latest) { if (!disposed) discard(); return; }
      if (!group || typeof built.tick !== 'function') {
        discard();
        throw new Error(`watches/${id}/index.js: build() must return a group (an Object3D) and a tick function`);
      }
      // Each part the reader can press is an Object3D in the group, with down() and, if given, up() functions.
      const inGroup = (o) => { for (let p = o; p; p = p.parent) if (p === group) return true; return false; };
      const press = built.press == null ? [] : built.press;
      const badPress = !Array.isArray(press) ? 'press must be a list'
        : press.map((p, k) => (!p || !p.object || !p.object.isObject3D || !inGroup(p.object) ? `press[${k}].object must be an Object3D in group`
          : typeof p.down !== 'function' ? `press[${k}].down must be a function`
            : p.up != null && typeof p.up !== 'function' ? `press[${k}].up must be a function if given` : '')).find(Boolean);
      if (!badPress && a.straps && (typeof built.setStrap !== 'function' || !a.straps.some(t => t.id === built.strap))) {
        discard();
        throw new Error(`watches/${id}/index.js: a watch with about.straps must return strap (one of them) and setStrap`);
      }
      if (!badPress && sold && (typeof built.setModel !== 'function' || !sold.model(built.model))) {
        discard();
        throw new Error(`watches/${id}/index.js: a watch with about.options must return model (the reference of one of its models) and setModel`);
      }
      if (badPress) {
        discard();
        throw new Error(`watches/${id}/index.js: ${badPress}`);
      }
      scene.add(built.group);
      if (worn) wrist.fit(built.group);
      light(mod.about.light);
      dress(built.group);   // its lume glows (and the rest goes dark) from the first frame when it is night
      current = {
        about: mod.about, group: built.group, tick: built.tick,
        press, idle: built.idle, dispose: own, report: null,
        copies: copies.made, given: built.report,
        straps: a.straps || null, strap: a.straps ? () => built.strap : null, setStrap: a.straps ? id => built.setStrap(id) : null,
        options: sold, model: sold ? () => built.model : null, setModel: sold ? m => built.setModel(m) : null, changing: 0,
      };
      releaseWatch = own;
      // A watch's views replace the kit's by name. Only the kit's six names are taken: the page offers only those.
      if (!worn) views = viewsOf(mod.about);
      canvas.setAttribute('aria-label', mod.about.label);
      syncWatch(id);
      syncStraps();
      syncOptions(true);
      if (full.on) reframe();   // the picker, if open, has closed for a watch with no options
      if (full.on) turn.wait = FIRST;   // switched in full screen: it sets out on its slow turn as the first watch did
      try {
        place(worn ? wrist.stop : 'hero', true);
        // Shown in full screen: leaving full screen puts back this watch's own three-quarter view, not the camera
        // the watch before it had on entering.
        if (full.on && full.saved) {
          full.saved = { pos: camera.position.clone(), target: controls.target.clone(),
            home: { name: home.name, target: home.target.clone(), dist: home.dist }, fit, watch: current };
        }
        renderOnce();   // the first frame, which also compiles the shaders
      } catch (err) {
        unload();
        throw err;
      }
      current.report = account(built.report, id);
      if (renderer.getContext().isContextLost()) {
        unload();
        throw new Error('The WebGL context was lost while the watch was being built');
      }
      stoppedAt = performance.now();
    }
    function show(id, { strap, model } = {}) {
      if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) return Promise.reject(new Error(`Not a watch id: ${id}`));
      const ticket = ++latest;
      const job = queue.then(() => load(id, ticket, strap, model));
      queue = job.catch(() => {});
      return job;
    }

    // Another strap for the watch showing: the watch swaps it; the stage draws a frame and brings the report up to date.
    // A strap swap that throws stops and frees the watch, as an error in its tick does.
    async function setStrap(id) {
      const was = current;
      if (!was || !was.setStrap || !was.straps.some(t => t.id === id)) return false;
      if (was.strap() === id) { syncStraps(); return true; }
      const done = await was.setStrap(id);
      if (!done || was !== current || disposed) return false;
      refit(was);
      return true;
    }
    /** The watch showing has new parts, of a strap or a model: draw a frame with them and bring the report up to date. */
    function refit(was) {
      keepOut.makeEmpty(); measured = false;   // the strap is a new shape: measure again before the next close approach
      night.adopt(null); if (worn) wrist.fit(was.group);
      dress(was.group);   // the new strap's materials, by day, then shaded for the level
      renderOnce();   // a frame with the new strap, also when the loop runs, so the counts below are the new strap's
      was.report = account(was.given, was.about.id);
      syncStraps();
      syncOptions();
    }

    // Another model of the watch showing (about.options), as setStrap for a strap. The last one asked for wins, also when it
    // is the one still worn: the watch is then told so, and drops the change on its way.
    let modelTicket = 0;
    async function setModel(ref) {
      const was = current, to = was && was.options ? was.options.model(ref) : null;
      if (!to) return false;
      const ticket = ++modelTicket;
      if (!was.changing && was.model() === to.ref) { syncOptions(); return true; }
      const late = () => ticket !== modelTicket || was !== current || disposed;
      let done;
      was.changing++;
      try { done = await was.setModel(to); } catch (err) {
        if (!late()) throw err;
        console.warn(`The 3D watch could not be made a ${ref}, which was no longer wanted.`, err);
      } finally { was.changing--; }
      if (!done || late()) return false;
      refit(was);
      return true;
    }

    /** A watch's six views: the kit's, or its own in their place. */
    function viewsOf(about) {
      const all = { ...VIEWS }, mine = about.views || {};
      for (const name of Object.keys(VIEWS)) if (Object.prototype.hasOwnProperty.call(mine, name)) all[name] = mine[name];
      return all;
    }

    // On the wrist (kit/wrist.js), or off it again. to: true, false, or the wrist's size in mm. Resolves true once it is so.
    // silent: another view is about to be put, so no camera of its own.
    async function setWrist(to, stop, instant, silent) {
      const mine = ++wristAsked;
      if (to !== false && !wrist) {
        const kit = await import('./wrist.js');
        if (disposed) return false;
        if (!wrist) {
          wrist = kit.makeWrist({ renderer, scene, camera, container, ask: {
            stop: (name) => { place(name); if (ready && !raf) redraw(); toldWrist(); },
            size: (mm) => { if (wrist.resize(mm)) { keepOut.makeEmpty(); measured = false; if (!raf) redraw(); toldWrist(); } },
          } });
          undo.push(() => { worn = false; night.adopt(null); wrist.dispose(); });
        }
      }
      if (mine !== wristAsked || disposed) return false;
      if (typeof to === 'number') wrist.resize(to);
      const on = to !== false, was = worn;
      if (on !== was) {
        if (full.saved) full.saved.watch = null;   // leaving full screen then has no camera to go back to
        flight = null; night.adopt(null); display.bare();
        worn = on;
        if (on) wrist.open(current && current.group); else wrist.close();
        controls.maxDistance = on ? wrist.far : FARTHEST;
        views = on ? wrist.views : current ? viewsOf(current.about) : VIEWS;
        keepOut.makeEmpty(); measured = false;
        relight(true); reframe();
      }
      if (silent || !(on || was)) { if (on !== was) upright(new THREE.Vector3(0, 1, 0)); }
      else place(on ? (Object.prototype.hasOwnProperty.call(wrist.views, stop) ? stop : on === was ? home.name : 'wearer') : 'hero', on !== was || instant);
      syncWrist();
      if (ready && current && !raf) redraw();
      if (ready) toldWrist();
      return true;
    }
    function toldWrist() { if (typeof options.onWrist === 'function') options.onWrist({ on: worn, mm: wrist ? wrist.mm : 0, stop: worn ? home.name : '' }); }

    await show(options.watch, { strap: options.strap, model: options.model });
    if (!current) throw new Error('The watch was not shown');
    if (options.wrist) await setWrist(options.wrist, options.wristStop, true).catch(err => console.error('The wrist view could not be opened.', err));
    ready = true;
    follow();

    return {
      canvas,
      get views() { return Object.keys(views); },
      get about() { return current ? current.about : null; },
      get report() { return current ? current.report : null; },
      setView,
      setCamera,
      start,
      stop,
      get running() { return raf !== 0; },
      get turning() { return turn.moving; },
      get fullscreen() { return full.on; },
      setFullscreen: setFull,
      get night() { return night.on; },
      setNight,
      get wrist() { return worn ? { on: true, mm: wrist.mm, stop: home.name, ...wrist.report } : null; },
      setWrist,
      get light() { return classic ? 'classic' : 'case'; },
      get glare() { return display.glareOn; },
      get strap() { return current && current.strap ? current.strap() : null; },
      setStrap: (id) => setStrap(id).catch((err) => { broken(err); throw err; }),
      get model() { return current && current.model ? current.model() : null; },
      get options() { return current ? current.options : null; },
      setModel: (ref) => setModel(ref).catch((err) => { broken(err); throw err; }),
      show,
      dispose,
    };
  } catch (err) {
    dispose();
    throw err;
  }
}
