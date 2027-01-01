// The stage: a 3D watch in one element of the page. Renderer, studio, lamps, camera, views, pointer handling and the
// frame loop are here and shared by every watch; which watch it shows is a watch id, whose folder under watches/ is
// imported when it is asked for. Adapted from the first watch's own full-window page. The differences: it fills and
// follows a container instead of the window, it draws on a transparent ground (and the crystal's blending is set to
// suit one), the wheel over the watch zooms it (see wheelZoom), it can fill the screen (see Full screen, below),
// options take the place of the page-address parameters, and the loop can be stopped and the whole thing disposed.
import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { makeEnvironment, roomFor, askTheMap } from './env.js';
import { bring, join } from './load.js';
import { makeMaterials, prepareBrush } from './materials.js';
import { makeNight } from './night.js';
import { makeDisplay, GROUND, LIGHT } from './display.js';
import { makeDome, keyOnly, CASE } from './dome.js';
import { readOptions } from './options.js';
import { familyOf, joinSizes } from './family.js';
import { makePicker } from './picker.js';
import { pictureMark, markWords, unofficialLine } from './mark.js';
import { expect } from './kept.js';
import { rotorOf, rotorWay } from './rotor.js';
import { makeLater } from './later.js';
import { QUALITY, pickQuality, stepDown, goLightest, watchOver, holdTo, shrinkData, forgetPictures, pickLook, pickBaked } from './quality.js';
export { pickQuality, stepDown, goLightest };   // for the page, which decides what to do when a watch fails

/** The parts of a watch that go round the wrist, among its group's children. */
export const BAND = /^(band|worn)\b|bracelet|clasp|strap|buckle/i;
export { fullName, makePicker, modelLine, refName } from './picker.js';   // for the page, which has a picker and a caption of its own

// The reader's zoom limits: the camera's distance in mm from the point it looks at. From the nearest, dial text and a
// bezel's teeth fill the stage; the camera is also kept out of the watch itself (see guard()).
const NEAREST = 30, FARTHEST = 520, REACH = 16;

// The drawing buffer: at most 2 device pixels a CSS pixel, and at most about a 4K screen's worth of pixels in all, so
// a large high-density screen in full screen does not swamp the graphics card. The masthead's stage (400 px square)
// is far under the budget, so there it is the device's pixel ratio capped at 2, as it always was.
// Phones and tablets have a smaller budget (kit/quality.js).
export function pixelRatioFor(w, h, quality = QUALITY.full) {
  const dpr = Math.min(window.devicePixelRatio || 1, quality.ratio);
  return w > 0 && h > 0 ? Math.min(dpr, Math.sqrt(quality.pixels / (w * h))) : dpr;
}

// The ways of showing a watch taken apart (setParts).
const WAYS = ['exploded', 'movement', 'table'];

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

const families = new Map();   // by id: one table for all of a family's sizes and every view, so a picker keeps its place
/** What the picker offers for a watch: its own options, or, for a size of a family (known: window.WBMFamilies), those of
 *  every size with the size as the first choice (kit/family.js). That needs the other sizes' about, so their files are
 *  fetched. Never rejects: without them the watch has its own options only, and fault says why. */
export async function soldAs(about, known) {
  const own = optionsOf(about), family = familyOf(known, about.id);
  if (!family) return { sold: own, fault: '' };
  if (families.has(family.id)) return { sold: families.get(family.id), fault: '' };
  try {
    const given = {};
    await Promise.all(family.sizes.map(async ({ watch }) => {
      given[watch] = watch === about.id ? about.options : (await bring(`../watches/${watch}/index.js`)).about.options;
    }));
    families.set(family.id, joinSizes(family, given));
    return { sold: families.get(family.id), fault: '' };
  } catch (err) { return { sold: own, fault: `the other sizes are missing: ${err && err.message}` }; }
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
 *        configure: { open(), told(open) } for the picker of a watch's options in full screen: whether the reader wants it
 *                open, asked each time it could be; told when it is opened or closed there. Without it: closed to begin with
 *        onFullscreen: called with true when the watch has filled the screen, and with false when it has left it and
 *                the camera is back where it was on entering
 *        strap: the id of the strap (from the watch's about.straps) the first watch is built with; its first by default
 *        onStrap: called with the strap's id when the reader chooses a strap in the full-screen strap list (below), once
 *                the watch wears it, so the page's own list and address can follow
 *        model: the reference of the model (from the watch's about.options) the first watch is built as; the first by
 *                default, and when it has no such model
 *        onModel: called with the reference and what to tell a screen reader when the reader chooses a model in the
 *                full-screen picker (below), once the watch wears it, so the page's own picker and address can follow
 *        families: the watches that are one model in several sizes, as window.WBMFamilies (site/watches.js) has them. Such a
 *                watch's options are then those of all its sizes, with the size as the first choice (kit/family.js)
 *        onSizing: called with true when another size starts to be built in place of the one showing, and with false when
 *                that has ended, whatever came of it. onModel follows, as for any other choice
 *        onStep: called as a watch is brought in and built: 'files' with how many are here and how many are known of, 'parts' once
 *                its parts are built, and 'ready' once the first picture of it can be drawn
 *        onWait: called with 'wrist', 'hand', 'look', 'strap' or 'model' when a change of that kind begins that can hold the picture
 *                up, and with null once none is left. It may return a promise, which is waited for first: the page needs a frame to
 *                say so in, as the work can hold up the whole page. painted(), such a promise for a watch about to be built
 *        onWant: called with { id, strap } or { id, ref } as soon as another strap or model is asked for, whoever asked, and
 *                with null once it is on the watch or came to nothing: what is said about the watch can follow the choice
 *                at once, before the new parts are built
 *        watchList: { items: [{ id, name, also? }], onPick(id) }, the watches the reader can switch to in full screen: a list
 *                of their names with previous and next buttons, on a row above the buttons, and the left and right
 *                arrow keys (not while the focus is in a field or a list). The stage only calls onPick(id); the page
 *                shows the watch with show(), as for its own list. Left out, or with fewer than two, there is none. also:
 *                the ids of other watches the same line stands for (a family's other sizes).
 *                words(id), if given, is a watch's entry in that list in place of its name, and label(id, worn) a few words
 *                about what the watch showing wears (worn: { ref, strap }), put after the list's own name: its price. Both are
 *                asked again when the document gets a wbm-prices event, and so is count(), a few words on how many there are,
 *                shown at the foot of the controls.
 *                dress(select, { host, frame }), if given, puts the page's own list in place of the menu and resolves with
 *                { sync(), close(), dispose() }: sync when the menu's value or words have changed (js/watch-list.js).
 *        priceOf(id, worn): what a watch costs as it is worn, in a few words, for the full-screen Configure panel
 *        night: true (or a level from 0 to 1) to open at night (see Night, below); day by default
 *        onNight: called with true or false when the reader turns night on or off (the button or N), so the page's
 *                address can follow
 *        rotor: how the rotor of an automatic movement behind a glass back stands to begin with: 'clear' (parked out of the way of the
 *                balance), 'hidden' (taken off, where the movement is finished under it), or the whole degrees it was turned to; free by default
 *        opens: where the page will turn the camera as soon as the watch is here, a view's name or a camera (parseCam()): from behind,
 *                the first picture has the movement in it (see docs/watch3d-loading.md); the front by default
 *        onRotor: called with the same words, or 'free', when the reader has turned it by hand (see The rotor, below)
 *        wrist: true, or the wrist's size in mm (130 to 230; 125 to 200 for the feminine arm), to open on the wrist (see On the wrist, below); wristStop: the
 *                stop to open at, 'wearer', 'far', 'above', 'side', 'cuff', 'hand' or 'handback'
 *        onWrist: called with { on, mm, stop, arm, skin, ring } when the reader goes in or out of that view, or changes any of them
 *        wristLook: { arm, skin, ring }, which arm (m or f), its skin tone (1 to 6) and wedding band to start with (kit/wrist-look.js); left
 *                out, what this device last had
 *        onCompare: called when the reader presses the Compare button or C, to open the compare view (kit/compare.js). The
 *                button is there only when this is given
 *        frame: () => ({ x, y, w, h }) or null: the part of the container, in CSS pixels from its top left, that the page
 *                leaves free for the watch outside full screen, whose views are then framed in it; the canvas still draws
 *                the whole container. Asked at each change of size, and when the page calls the handle's reframe()
 *        onControls: called whenever a control's name, picture or state has changed, for a page that draws a line of its own
 *                from the handle's controls. The stage's own row is still made; the page may leave it unseen
 *        look: 'sharp' or 'plain', whatever the address says (kit/sharp.js). onLook: called with nothing once the sharper look is
 *                in, a few seconds after the watch on a first visit; `look` and `report.look` on the handle then name its parts.
 *        onNear: called with true when the reader has come closer than the view they chose by a fifth, and with false when back
 *        light: 'classic' for the studio's broad soft light, 'real' for the real room (kit/real-room.js; setLight changes it); anything else, or none, is the display case (below), the
 *                light of every watch by day. It holds as long as the stage does. glare: false leaves the case's glare out
 *        embedded: true for a watch in a page's own picture frame (the cards on Picks): the light is the display case's but
 *                the page's ground shows round the watch, the row of controls is unseen and only its keys to zoom, reset and
 *                turn work, and a finger going up or down scrolls the page (sideways turns the watch, two fingers zoom)
 *
 * Controls: the stage puts a row of buttons, an icon and a plain-words label each, under the container (they follow the
 * canvas's hidden attribute, and go with dispose). They are the table CONTROLS, below: a new one is an entry there. The
 * container's property --w3-bar is the height they take, for the page to leave under it (style.css, .dial-stage.full).
 *
 * Zoom: buttons zoom in, zoom out and reset, and with the watch focused + and - zoom and 0 resets; a
 * two-finger pinch zooms on a touch screen. Distances run from 30 to 520 mm, the bounds of views and cams below.
 * Zooming calls onInteract once for a run of zoom steps, as turning the watch does.
 *
 * Night: a button (Night, or Day while it is night), and the N key with the watch or its buttons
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
 * The rotor: of a movement behind a glass back it hangs by its weight and follows the watch. Dragging it turns it about its bearing, and there
 * it stays; a tap on it gives it a push; a drag anywhere else turns the watch. setRotor('clear' | 'hidden' | 'free' | degrees) parks it, takes
 * it off or lets it go, and `rotor` on the handle says how it stands, or is null for a watch with none. Parked or taken off, it is so on the
 * next watch too. kit/rotor.js says what a movement gives for it.
 *
 * On the wrist: the first button (View on wrist, then Back to watch) and the W key put the watch at its true size on an arm in a room, with camera stops of its own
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
 * A watch with about.options has a Configure button there too, which opens the picker (kit/picker.js): in the side panel,
 * above the other controls, or in their place on a short screen; on a screen taller than wide, in their place along the
 * bottom, with the watch framed in the rest of the screen above it. So it never covers the watch in its own view.
 * The maximized stand-in is as tall as the visible window (100dvh), with or without the browser's own bars, and the
 * controls keep clear of a notch and a home bar (the safe-area insets).
 * options.fullPage() may give an element round the stage, as the home page gives the page itself (js/room.js): then that fills
 * the screen, the page draws the controls there too and frames the watch by options.frame, and the stage's own rows stay away.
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
 *   setWristLook(look: { skin?: number, ring?: string }): void     the arm's skin tone, its wedding band
 *   addSceneSection({ id, name, el, shown? }): void    a section of the page's Scene menu (see sceneParts, below)
 *   addWristSection({ id, name, el, shown?, now? }): void    a row of Wrist settings, at its end
 *   sceneSections: { id, name, el, shown: boolean }[]   those there are
 *   light: string                      'case', 'real', or 'classic' when it was asked for: the light by day
 *   setLight(light: 'case' | 'real'): void      the jewel box or the real room; nothing where the light is the classic one
 *                                      (see options.light and Display case, above)
 *   quality: string                    the level it is drawn at: full, tablet, light or lightest (kit/quality.js)
 *   glare: boolean                     false once the glare was left out (glare: false, or a slow device)
 *   setStrap(id: string): Promise<boolean>
 *                                      put the watch showing on another of its straps (about.straps) without rebuilding
 *                                      the rest of it: resolves true once it wears it and a frame has been drawn, false
 *                                      when the id is not one of its straps, the watch has none, or another watch or
 *                                      strap was asked for meanwhile. The report is brought up to date (the counts are
 *                                      then those of the frame drawn after the change, not the three-quarter view's)
 *   model: string | null               the reference of the model the watch showing wears (null for a watch with no options)
 *   options: object | null             the options of the watch showing, as readOptions (kit/options.js) gives them, or
 *                                      its family's (kit/family.js), or null
 *   first: string | null               the reference of the model the watch showing opens with (null with no options)
 *   setModel(ref: string): Promise<boolean>
 *                                      make the watch showing another of its models, as setStrap does for a strap. The
 *                                      last call wins, also when it asks for the model still worn: an earlier one
 *                                      resolves false and never shows. False too when the watch has no such model. A model
 *                                      of another size of its family puts that watch in its place (about is then the
 *                                      other's), with the camera, the night and the arm as they are; the loop is then left
 *                                      stopped, as by show()
 *   show(id: string, { strap, model }?): Promise<void>
 *                                      stop the loop, free the watch showing (but not the kit's own materials, their
 *                                      textures and the studio), import and build watches/<id>/index.js, put it in the three-quarter
 *                                      view and draw one frame. Calls run in turn and the last one wins: one overtaken
 *                                      by a later call resolves without showing its watch. If the build throws,
 *                                      returns something that is not a group and a tick, or the first frame throws,
 *                                      the promise rejects and no watch is showing. The loop is left stopped. A model
 *                                      of another size of the watch's family shows that size instead: ask about.id
 *   dispose(): void                    stop, free GL resources, remove the canvas and every listener
 *
 * A watch module (watches/<id>/index.js) exports
 *   about: { id, label, hint, crystal?, caption?, views?, light?, straps?, options? }
 *                                                  label is the canvas's aria-label while the watch shows (it is
 *                                                  '3D watch' while none does); label and hint must be strings, and
 *                                                  caption one if given, or show() rejects before building. views
 *                                                  replaces any of the six views by name; other names are ignored, so
 *                                                  a watch cannot add a view. Each is { dir, dist, target }, as in
 *                                                  VIEWS above: dir the direction from target to the camera, [x, y, z]
 *                                                  not all zero (any length); dist the distance in mm, 30 to 520;
 *                                                  target the point looked at, [x, y, z] in mm. One of the six that is
 *                                                  not of that form makes show() reject before building
 *   about.crystal: what the crystal is made of, 'sapphire' (when it says nothing), 'mineral' or 'acrylic': how much it bends light (kit/dome.js)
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
 *   about.options, if given, is { axes, models, refs?, reimagined? }, for a watch sold in many versions (metal, bezel, bracelet, dial and so
 *   on): kit/options.js says what is in them, kit/picker.js what a choice may carry for the picker and the caption
 *   (swatch, group, phrase). A watch gives options or straps, not both, and show() rejects a table that is not sound. Its build
 *   is then also given model, the one to wear: one of the models listed, the object itself, the first when none or an
 *   unknown one was asked for. (watch3d/flat.js gives none: build must then take the first.) It must return model, the
 *   reference it wears now (a getter), and setModel(model): Promise<boolean>, given a model of the list as build is.
 *   setModel loads and builds only what the new model needs, puts it in place of the old parts, frees those (but not M),
 *   and resolves true once they are in place, or false when overtaken by a later call or by dispose(), having freed what
 *   it built. A watch that is a size of a family has options even with one version only, so that the sizes fit together
 *   (its setModel is then only ever asked for the model it wears). Asked for the model it wears, it drops a change still on its way and resolves true. The entries of report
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
  expect(options.watch);
  const brush = prepareBrush();
  brush.catch(() => {});
  // Opening on the wrist: the wrist's files come beside the watch's, and its arm is worked out on another thread while the watch is built.
  const armSoon = options.wrist ? join('./wrist.js').then((kit) => kit.soonOn(options.wristLook, typeof options.wrist === 'number' ? options.wrist : null)).catch(() => null) : null;
  const reducedMotion = !!options.reducedMotion;
  const quality = pickQuality();   // full on a desktop; lighter on a phone or a tablet
  // The sharper look (?look=sharp, or options.look): fetched only when it is asked for, and not for a picture in a page's frame.
  let look = options.embedded ? null : pickLook(quality, options.look);
  // Before any shader is made: it adds to their text. If it cannot be had, the watch shows plain.
  const sharpKit = look ? await join('./sharp.js').catch((err) => { console.warn('watch3d: the sharper look could not be loaded; the watch is drawn plain.', err); return null; }) : null;
  if (!sharpKit) look = null;
  // Shading worked out ahead of time (?baked=1, or options.baked): fetched only when it is asked for, and after the sharper look, whose text it reads.
  const bakedKit = !options.embedded && pickBaked(options.baked) ? await join('./baked.js').catch((err) => { console.warn('watch3d: the baked shading could not be loaded; the watch is drawn plain.', err); return null; }) : null;
  const baked = bakedKit ? bakedKit.makeBaked() : null;
  const shadowSize = quality.shadow || (options.shadowSize === 2048 ? 2048 : 4096);

  // The lettering is drawn on canvases in Jost, which the page's stylesheet declares.
  await document.fonts.load('600 40px Jost');

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;cursor:grab';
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
    let said = '';
    listen(canvas, 'webglcontextcreationerror', (ev) => { said = ev.statusMessage || ''; });
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
    } catch (err) { throw Object.assign(err, { code3d: 'W1', detail3d: { refused: said } }); }
    holdTo(renderer, quality);
    undo.push(watchOver());
    renderer.setPixelRatio(pixelRatioFor(container.clientWidth, container.clientHeight, quality));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0x000000, 0);   // the page's own ground shows round the watch

    scene = new THREE.Scene();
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
    if (options.embedded) canvas.style.touchAction = 'pan-y';   // after the controls, which set it to none

    const { lamps, kitLight } = makeLamps(scene, shadowSize), { key } = lamps;
    // Night (kit/night.js): the lamps, studio and clear colour dimmed, the lume glowing. Off (level 0) it changes nothing.
    const night = makeNight({ renderer, scene, camera, lamps });
    undo.push(() => night.dispose());
    // The display case (kit/display.js): small hard lamps in a dark room, so facets flash. It is the light by day, unless
    // the stage was asked for the classic one, the studio; then it is never on and changes nothing.
    const classic = options.light === 'classic'; let realRoom = options.light === 'real';
    const room = look ? Math.max(look.room, roomFor(renderer, quality)) : roomFor(renderer, quality);
    if (room !== 512) askTheMap();      // the wrist's map is 512 on every screen
    const display = makeDisplay({ renderer, scene, room, graded: !!look });
    const sharp = look ? sharpKit.makeSharp({ renderer, scene, camera, level: look, frozen: !!options.time, keyLight: lamps.key, ready: () => { if (!raf && ready) redraw(); if (ready && typeof options.onLook === 'function') options.onLook(); } }) : null;
    // The key lamp's light through a domed crystal, in the display case. Its table is made after the first picture, which does not wait for it.
    const bend = makeDome({ renderer, scene, camera, frozen: !!options.time, domes: true, size: CASE, whole: () => lid() === 1, ready: () => { if (!raf && ready) redraw(); } });
    const lid = () => (taken ? taken.lid : 1);      // how far the crystal is over its dial: less as the watch comes apart (kit/apart-page.js)
    let bends = !!options.time, bentAt = 0;      // a pinned time is for pictures: there it is in the first one
    const bendSoon = () => { const mine = current; if (bends) return;
      bend.prepare(keyOnly(lamps.key), () => { if (disposed || current !== mine) return; bends = true; bentAt = raf ? performance.now() : 0; if (ready && !raf) redraw(); }); };
    if (sharp) undo.push(() => sharp.dispose());
    let wrist = null, worn = false, wristAsked = 0, lookAsked = options.wristLook;   // kit/wrist.js once fetched; whether the watch is on the wrist
    let studio = 1;   // the strength of the room's light by day, for the case (the scene's own is dimmed at night)
    undo.push(() => { night.adopt(null); bend.dispose(); display.dispose(); scene.environment = dayMap; });
    // The studio's reflections, drawn when they are first asked for: the display case has its own, and most visits never leave it.
    let dayMap = null;
    function dayRoom() {
      if (!dayMap) shared.add(dayMap = makeEnvironment(renderer, room));
      return dayMap;
    }
    function light(a) {
      const shop = display.on ? LIGHT : null; if (shop && display.real) a = null;      // the real room is the same for every watch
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

    const M = makeMaterials(renderer, await brush);
    clearGlass(M);
    undo.push(() => { M.brushN.dispose(); M.brushC.dispose(); });
    // The kit's own materials and textures, and the studio: kept when a watch is freed, so the next one can use them.
    const shared = new Set();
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
      background: scene.background, fog: scene.fog, overrideMaterial: scene.overrideMaterial,
      environmentRotation: scene.environmentRotation.clone(), backgroundIntensity: scene.backgroundIntensity,
      fov: camera.fov, near: camera.near, far: camera.far, zoom: camera.zoom,
    };
    // Night from the start (the address asked for it) only once the day's settings above are noted, or they would note
    // the night's clear colour as the kit's.
    if (options.night) night.set(options.night === true ? 1 : Number(options.night), true);
    display.allowGlare(options.glare !== false && quality.glare);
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
      scene.environment = display.on || worn ? null : dayRoom();   // the case's and the wrist's are put on below
      scene.background = k.background; scene.fog = k.fog;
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
      renderer.setClearColor(options.embedded ? 0x000000 : GROUND, options.embedded ? 0 : 1);
    }
    // Puts the watch in the room its light calls for: the display case, unless the light is the classic one or it is full
    // night, which is the studio's. Morning (night on its way out) is the case's from its first frame.
    function relight(anew) {
      const on = !worn && !classic && !(night.on && night.level === 1);
      if (on === display.on && !anew) return;
      night.adopt(null);   // night's notes of the materials are taken again below, in the new light
      if (sharp) sharp.bare();
      if (wrist) wrist.bare();
      bend.bare();
      night.mood = worn ? wrist.mood : null;
      display.set(on, realRoom);
      if (on) showcase();
      else {
        if (!worn) scene.environment = dayRoom();
        scene.environmentRotation.copy(kitSettings.environmentRotation);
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
    // parts: only the same watch's parts are new (setParts), which are of its materials, so its crystal is not read again.
    function dress(group, parts = false) {
      display.wear(group, studio);
      if (worn) wrist.wear(group, studio);
      if (display.on && !parts) bend.wear(group);
      if (sharp) sharp.wear(group);
      night.adopt(group);
      group.traverse((o) => {
        for (const m of [].concat(o.material || [])) {
          m.clone = function () {
            const own = display.original(this); if (own) return own.clone();
            const copy = Object.getPrototypeOf(this).clone.call(this);
            night.strip(copy, this); if (wrist) wrist.strip(copy, this); display.strip(copy, this);
            return copy;
          };
        }
      });
    }
    const clock = makeClock(options.time, options.date);
    const frozen = !!options.time;
    const later = makeLater({ renderer, scene, camera, key });   // the movement, drawn a moment after the front. Not with a pinned time, which is for pictures: there it is in the first one

    // The watch showing: { about, group, tick, press, idle }, or null while there is none.
    let current = null;
    relight();   // the first light, before there is a watch to put in it
    if (!display.on) scene.environment = dayRoom();
    let views = VIEWS;
    // The watch taken apart (kit/apart-page.js), while its parts are shown in its place: null otherwise. It frames its own views.
    let taken = null, partsAsked = 0;

    let flight = null;
    // Views are composed for a wide window; a narrow one stands further back by this factor: max(1, NARROW / aspect) of
    // the frame (see reframe), so a frame NARROW wide for its height or wider shows the watch at its full size.
    const NARROW = 0.86, LEAST = options.embedded ? 1.16 : 1;   // in a picture frame, with room round it as a photo has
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
      if (worn && name && wrist.cuts(name)) { instant = true; keepOut.makeEmpty(); measured = false; again(); }   // off the wrist into the hand, or back: no way between
      const dir = new THREE.Vector3(...v.dir).normalize();
      const target = new THREE.Vector3(...v.target);
      const pos = target.clone().addScaledVector(dir, v.dist * fit);
      home.name = name || (worn ? wrist.stop : 'hero');
      const u = v.up ? new THREE.Vector3(...v.up) : worn ? camera.up.clone() : new THREE.Vector3(0, 1, 0);
      home.target.copy(target); home.dist = v.dist * fit; if (taken) taken.placed(home.name);
      syncList('');   // a cam; place() names the view when it is one
      zoomLeft = 0; if (worn) wrist.rest(home);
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
    /** The picture once more when all that is new in it can be drawn: the first frame after the hand comes in leaves out what is not ready. */
    async function again() {
      const until = performance.now() + 5000;
      do await new Promise(done => setTimeout(done, 40)); while (!disposed && performance.now() < until && !renderer.info.programs.every(p => p.isReady()));
      if (!disposed && worn && ready && !raf) redraw();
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
      if (worn || (taken && taken.still) || !turn.on || !current || flight || zoomLeft || turn.dragging || held) return;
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
      syncKeys();
    }
    let syncArm = () => {};    // the wrist's own settings and their button: there on the wrist, open or closed
    let syncKeys = () => {};   // the controls' words and pictures follow what they stand for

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
    const ownFull = () => full.on && !full.page;   // the stage fills the screen by itself, with its own controls
    // What else the page's Scene menu holds (docs/watch3d-wrist-view.md, "The Scene menu"). Any part of the kit adds a section once:
    //   addSceneSection({ id, name, el, shown })   el: its element, moved into the menu as it is; name: the heading over it;
    //   shown(): whether it is there now (always, without it). 'light' takes the place of the menu's own day and night.
    const sceneParts = new Map();
    const addSceneSection = (part) => { sceneParts.set(part.id, part); tellControls(); };
    // And a row of Wrist settings, for what is about the person: the same four, with now(): the words for what is chosen, under the name.
    const wristParts = new Map();
    const addWristSection = (part) => { wristParts.set(part.id, part); tellControls(); };
    let syncFull = () => {};
    let barFoot = 0;      // the lower edge of full screen's reference bar along the top; 0 while it is not there
    let beside = false;   // full screen's picker is down the right side
    let insetProbe = null;   // measures the screen's safe-area insets (safeInsets)
    const PANEL_MIN = 303, PANEL_MAX = 320, PANEL_GAP = 12;   // full screen's side panel (sideLayout)
    // Day or night (or a level between, for screenshots of the fade). It fades over a second while the loop runs;
    // otherwise (stopped, frozen screenshots, reduced motion, or asked to) it is there at once and drawn.
    function setNight(on, instant) {
      if (worn) { setWristLook({ night: on === true || on > 0.5 }); tellNight(); return; }      // there night is one of the scene's lights, and the day whichever was on before it; the page is told so even when that light is on already, or it goes on asking
      const to = typeof on === 'number' ? Math.max(0, Math.min(1, on)) : (on ? 1 : 0);
      const now = !!instant || reducedMotion || frozen || !raf;
      night.set(to, now);
      relight();
      syncKeys();
      if (now && ready && current && !disposed) redraw();
    }
    function setLight(to) {
      const yes = to === 'real'; if (classic || yes === realRoom || disposed) return;
      realRoom = yes; if (display.on) relight(true);      // at night and on the wrist it waits for the day
      if (ready && current && !disposed) redraw();
    }
    // The reader changed it (their button or key): the page is told, so its address can follow.
    function told() {
      tellNight();
    }
    // The rotor (see The rotor, above): how the reader wants it, and the one of the watch showing. An angle it was turned to is that watch's own.
    let rotor = null, rotorFor = { way: rotorWay(options.rotor), id: null };
    /** How it stands: what was asked for, as far as this watch can do it. */
    const rotorNow = () => {
      const { way, id } = rotorFor;
      if (!rotor || (typeof way === 'number' && id !== null && id !== current.about.id)) return 'free';
      if (way === 'hidden' && !rotor.hides) return rotor.clear === null ? 'free' : 'clear';
      return way === 'clear' && rotor.clear === null ? 'free' : way;
    };
    /** Puts the rotor of the watch showing as it was asked for. After a change of the watch's parts it may be another one. */
    function fitRotor(atOnce) {
      rotor = current ? rotorOf(current.group) : null;
      if (!rotor) return;
      const way = rotorNow();
      if (typeof way === 'number' && rotorFor.id === null) rotorFor.id = current.about.id;
      rotor.hide(way === 'hidden');
      if (way === 'free') rotor.free(); else if (typeof way === 'number') rotor.hold(way * Math.PI / 180, atOnce); else if (rotor.clear !== null) rotor.hold(rotor.clear, atOnce || way === 'hidden');
    }
    function setRotor(asked) {
      if (disposed) return;
      rotorFor = { way: rotorWay(asked), id: current ? current.about.id : null };
      const now = reducedMotion || frozen || !raf;
      hold(); fitRotor(now); tellControls();
      if (now && ready && current) redraw();
    }
    let nightThen = false;      // whether it was night when the watch was last taken off the wrist
    /** Night as the N key and the page's address have it: on the wrist one light of them all, and another dark one is in the address by its own name. */
    const isNight = () => (worn ? wrist.night : night.on);
    const tellNight = () => { if (typeof options.onNight === 'function') { try { options.onNight(isNight()); } catch (err) { console.error(err); } } };
    let syncList = () => {};   // (name, turning): the full-screen view list names this view, or '' turned by hand
    let syncWatch = () => {};  // (id): the full-screen watch list names this watch
    let syncPrice = () => {};  // the price over that list follows the watch showing and what it wears
    let stepWatch = null;      // (by): ask for the watch by places on in the list (-1 the previous one), round the ends
    let watchRow = null;       // the full-screen row of the watch list and its arrows, when there is one
    let closeWatches = () => {};   // put the open watch list away
    let syncStraps = () => {}; // the full-screen strap list follows the watch showing and the strap it wears
    let remark = () => {};   // the words over the picture (kit/mark.js), kept up with what is shown
    let syncOptions = () => {}; // (fit): the full-screen picker follows the watch showing and its model; fit: and finds its place

    // Zoom. On the wrist all of it goes to the middle of the dial (see guard). Off it the wheel zooms towards the pointer, the
    // buttons and keys towards the middle, and a two-finger pinch (the controls' own) about the point looked at. Zooming towards the pointer moves the point looked at, but never more
    // than `reach` mm from the view's own point; zooming out brings it back there by the view's own distance. However
    // the reader then turns the watch, guard() keeps the camera out of the watch.
    let reach = REACH;
    let zoomLeft = 0, zoomX = null, zoomY = null;   // zoom still to come (a log of the factor), smoothed over frames
    let zoomedAt = -Infinity;                        // when the last zoom came, so a run of them reports one interaction
    const ndcZ = new THREE.Vector3();
    /** Move the camera to factor times its distance (within the limits); towards the pointer at (x, y) when zooming
     *  in, if one is given. False when it is at the limit already. */
    function zoomBy(factor, x, y) {
      const off = camera.position.clone().sub(controls.target);
      const d = off.length();
      const d2 = Math.max(controls.minDistance, Math.min(controls.maxDistance, d * factor));
      if (!(Math.abs(d2 - d) > 1e-6)) return false;
      if (worn) camera.position.copy(controls.target).addScaledVector(off.setLength(1), d2);   // about the dial: see guard()
      else if (d2 < d && x != null) {
        // Along the ray through the pointer, so what is under it stays there; the camera does not turn.
        const r = canvas.getBoundingClientRect();
        ndcZ.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1, 0.5).unproject(camera);
        const ray = ndcZ.sub(camera.position).normalize();
        const fwd = off.clone().negate().normalize();
        camera.position.addScaledVector(ray, d - d2);
        controls.target.copy(camera.position).addScaledVector(fwd, d2);
        const away = controls.target.clone().sub(home.target);
        if (away.length() > reach) {
          controls.target.copy(home.target).addScaledVector(away.setLength(1), reach);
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
      if (!worn) { keepClear(); return; }
      // On the wrist every zoom, a pinch too, goes to the middle of the dial and back to the stop's own framing (kit/wrist.js).
      if (!flight && wrist.zoomed(controls.target, home)) reframe();
      controls.minDistance = wrist.nearest(home);
      wrist.guard(controls.target); keepClear(); wrist.stands(controls.target);
    }
    function keepClear() {
      if (!measured) {
        if (!current || camera.position.distanceTo(controls.target) > 120) return;
        measured = true;
        keepOut.makeEmpty();
        if (taken) keepOut.copy(taken.box()).expandByScalar(CLEAR); else measure(current.group);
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
    // Safari's own pinch, which zooms the page: over the watch, two fingers zoom the watch.
    for (const type of ['gesturestart', 'gesturechange']) listen(canvas, type, (ev) => ev.preventDefault(), { passive: false });
    listen(canvas, 'dblclick', (ev) => { if (!hit(ev)) reset(); });

    // The controls: a row of buttons under the stage (over its bottom edge in full screen), each an icon with its name in
    // plain words. They follow the canvas: hidden while it is, and taken away with it. Their looks are in style.css.
    const STEP = 1.35;
    const make = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
    const ui = make('div', 'watch3d-zoom'), keyRow = make('div', 'w3-keys');
    ui.setAttribute('role', 'group');
    ui.setAttribute('aria-label', 'Controls of the 3D watch');
    ui.append(keyRow);
    // Drawn, not glyphs: fonts draw such marks at odd sizes, or as emoji. Lines in a 24 by 24 box; SOLID ones are filled.
    const LENS = 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13zM15.3 15.3L21 21M7.5 10.5h6';
    const ICONS = {
      hand: 'M8 22v-3.500L3.500 13.500a1.500 1.500 0 0 1 2.300-1.900L8 13.500V5a1.300 1.300 0 0 1 2.600 0v5.500V3.300a1.300 1.300 0 0 1 2.600 0v7.200V4.300a1.300 1.300 0 0 1 2.600 0v6.700V7a1.300 1.300 0 0 1 2.600 0v9l-1.900 3v3',
      wrist: 'M1 6.5h4.5M18.5 6.5H23M1 17.5h4.5M18.5 17.5H23M8.6 6V1.5h6.8V6M8.6 18v4.500h6.8V18M12 5.200a6.800 6.800 0 1 0 0 13.600a6.800 6.800 0 1 0 0-13.600zM12 8.500V12l2.500 1.500',
      watch: 'M12 5.200a6.800 6.800 0 1 0 0 13.600a6.800 6.800 0 1 0 0-13.600zM8.600 6l.8-4.500h5.200l.8 4.500M8.600 18l.8 4.500h5.200l.8-4.500M12 8.500V12l2.500 1.500',
      zoomIn: LENS + 'M10.5 7.5v6', zoomOut: LENS,
      reset: 'M5 4v5.500h5.500M5.600 9A7.800 7.800 0 1 1 4.300 13.500',
      turn: 'M7 4l13 8-13 8z', stop: 'M6 4h4v16H6zM14 4h4v16h-4z',
      moon: 'M14.500 3A9.500 9.500 0 1 0 21 16.500A8.200 8.200 0 0 1 14.500 3z',
      sun: 'M12 7.500a4.500 4.500 0 1 0 0 9a4.500 4.500 0 1 0 0-9zM12 1.500v2.500M12 20v2.500M1.500 12H4M20 12h2.500M4.600 4.600l1.700 1.700M17.700 17.700l1.700 1.700M4.600 19.400l1.700-1.700M17.700 6.300l1.700-1.700',
      full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', exit: 'M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5',
      previous: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
      back: 'M19 12H5M11 6l-6 6 6 6',
      options: 'M5 7.700V2.500h6v5.200M5 16.300v5.200h6v-5.200M8 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM16.500 8h6M16.500 16h6M20.500 5.700v4.600M18.300 13.700v4.600',
      share: 'M12 3v12M7.500 7.500L12 3l4.500 4.500M5 13v7h14v-7',
      compare: 'M7 7.500a4.500 4.500 0 1 0 0 9a4.500 4.500 0 1 0 0-9zM17 7.500a4.500 4.500 0 1 0 0 9a4.500 4.500 0 1 0 0-9zM5 7.500V3.500h4v4M5 16.500v4h4v-4M15 7.500V3.500h4v4M15 16.500v4h4v-4',
    };
    const SOLID = new Set(['turn', 'stop', 'moon']);
    const drawing = (name) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" stroke-width="1.8" stroke-linecap="square" ${SOLID.has(name) ? 'fill="currentColor"' : 'fill="none" stroke="currentColor"'}><path d="${ICONS[name]}"/></svg>`;
    // A control is one entry like those in CONTROLS below. Each gives, for how it stands now, { icon, label, title } and,
    // where the label alone is too short for a screen reader, name (which must hold the label's words). One with two
    // states gives off and on, and state(), which says which; the button keeps the width of the longer label.
    /** The button of a control, put in `row`. Its sync() writes the words, the picture and the title for the state now. */
    function tile(row, c) {
      const b = make('button', `w3-tile${c.main ? ' w3-main' : ''}`), picture = make('span', 'w3-icon'), words = make('span', 'w3-words');
      const faces = c.state ? [c.off, c.on] : [c];
      b.type = 'button';
      words.append(...faces.map((f) => { const w = make('span'); w.textContent = f.label; return w; }));
      b.append(picture, words);
      let drawn = null;
      b.sync = () => {
        const n = c.state && c.state() ? 1 : 0, f = faces[n], hint = f.hint || c.hint;
        if (drawn !== f.icon) { drawn = f.icon; picture.innerHTML = drawing(f.icon); }
        faces.forEach((_, i) => { words.children[i].classList.toggle('w3-not', i !== n); });
        b.title = hint ? `${f.title} (${hint})` : f.title;
        b.setAttribute('aria-label', f.name || f.label);
      };
      b.sync();
      listen(b, 'click', () => { c.act(); });
      row.append(b);
      return b;
    }
    /** A list with its name over the value it shows. */
    const field = (name, list) => { const f = make('label', 'w3-field'), n = make('span'); n.textContent = name; f.append(n, list); return f; };
    // THE CONTROLS, in the order they stand in. To add one, add an entry: an icon (drawn in ICONS), a label, a title and
    // act(). With keys, those keys press it too while the watch or its buttons have the focus (hint names them in the
    // title); onWatch: only on the watch itself; inLists: also in a list, where a letter otherwise picks an entry.
    const CONTROLS = [
      options.backCompare && typeof options.backCompare.act === 'function' && { id: 'back-compare', main: true, act: () => options.backCompare.act(),
        icon: 'back', label: 'Back to comparison', title: 'Back to comparison' },
      { id: 'wrist', main: true, keys: ['w'], hint: 'W', act: () => setWrist(!worn).catch(err => console.error('The wrist view could not be opened.', err)), state: () => worn,
        off: { icon: 'wrist', label: 'View on wrist', title: 'View on wrist, at its true size' },
        on: { icon: 'watch', label: 'Back to watch', title: 'Back to just the watch' } },
      { id: 'wrist-set', icon: 'hand', label: 'Wrist settings', title: 'Arm, wrist size, sleeve, cuff, skin tone, hair and wedding band', name: 'Wrist settings: arm, size, sleeve, cuff, skin tone, hair and wedding band', act: () => openArm(!armOpen) },
      { id: 'zoom-in', keys: ['+', '='], hint: '+', inLists: true, act: () => zoom(1 / STEP), icon: 'zoomIn', label: 'Zoom in', title: 'Zoom in' },
      { id: 'zoom-out', keys: ['-', '_'], hint: '-', inLists: true, act: () => zoom(STEP), icon: 'zoomOut', label: 'Zoom out', title: 'Zoom out' },
      { id: 'reset', keys: ['0'], hint: '0', onWatch: true, act: reset, icon: 'reset', label: 'Reset view', title: 'Reset view' },
      turn.able && { id: 'turn', keys: [' '], hint: 'Space', onWatch: true, act: () => setTurn(!turn.on), state: () => turn.on,   // on a button, space presses it
        off: { icon: 'turn', label: 'Turn', title: 'Turn the watch slowly', name: 'Turn the watch slowly' },
        on: { icon: 'stop', label: 'Stop turning', title: 'Stop turning' } },
      { id: 'night', keys: ['n'], hint: 'N', act: () => turnNight(), state: () => isNight(),
        off: { icon: 'moon', label: 'Night', title: 'See the lume in the dark', name: 'Night view' },
        on: { icon: 'sun', label: 'Day', title: 'Back to the light', name: 'Day view' } },
      typeof options.onCompare === 'function' && { id: 'compare', keys: ['c'], hint: 'C', act: () => options.onCompare(),
        icon: 'compare', label: 'Compare', title: 'Compare with other watches' },
      full.able && { id: 'full', keys: ['f'], hint: 'F', always: () => full.on, act: () => setFull(!full.on), state: () => full.on,   // F still leaves while the next watch builds
        off: { icon: 'full', label: 'Full screen', title: 'Full screen' },
        on: { icon: 'exit', label: 'Exit full screen', title: 'Exit full screen', hint: 'F or Esc' } },
    ].filter(Boolean);
    /** Day and night by turns; on the wrist, moonlight and the light that was on before it. */
    function turnNight() { setNight(!isNight()); told(); }
    const tiles = CONTROLS.map((c) => tile(keyRow, c));
    // Wrist settings: the button is there on the wrist, and opens the wrist's own rows (kit/wrist.js) under the controls. Closed
    // to begin with; left open or closed, it stays so for the visit. The button, Escape or a click elsewhere closes it, not a
    // drag, which turns the watch, nor the buttons for where to look from.
    const backCmpBtn = CONTROLS.some((c) => c.id === 'back-compare') ? tiles[CONTROLS.findIndex((c) => c.id === 'back-compare')] : null;
    const wristBtn = tiles[CONTROLS.findIndex((c) => c.id === 'wrist')];
    const armBtn = tiles[CONTROLS.findIndex((c) => c.id === 'wrist-set')], ARM = 'wbm-wrist-open';
    let armOpen = false, pressedAt = null;
    try { armOpen = sessionStorage.getItem(ARM) === '1'; } catch (e) { /* no storage */ }
    const syncBackCmp = () => {
      const fromCmp = !!(backCmpBtn && worn && options.backCompare && options.backCompare.shown());
      if (backCmpBtn) backCmpBtn.hidden = !fromCmp;
      if (wristBtn) wristBtn.classList.toggle('w3-main', !fromCmp);
    };
    syncArm = () => {
      syncBackCmp();
      armBtn.hidden = !worn;
      armBtn.setAttribute('aria-expanded', armOpen ? 'true' : 'false');
      if (wrist) wrist.choices.classList.toggle('w3-shut', !armOpen);
      syncFull();
    };
    if (backCmpBtn) backCmpBtn.hidden = true;
    armBtn.hidden = true;
    const openArm = (open) => {
      armOpen = open;
      try { sessionStorage.setItem(ARM, open ? '1' : '0'); } catch (e) { /* no storage */ }
      syncArm();
    };
    listen(document, 'pointerdown', (ev) => { pressedAt = [ev.clientX, ev.clientY]; }, true);
    listen(document, 'click', (ev) => {
      if (!armOpen || !worn || armBtn.contains(ev.target) || wrist.choices.contains(ev.target) || wrist.panel.contains(ev.target)) return;
      if (ev.detail && pressedAt && Math.hypot(ev.clientX - pressedAt[0], ev.clientY - pressedAt[1]) > 5) return;
      openArm(false);
    });
    listen(container, 'keydown', (ev) => {
      if (ev.key !== 'Escape' || !armOpen || !worn) return;
      ev.preventDefault(); ev.stopPropagation();
      if (wrist.choices.contains(document.activeElement)) armBtn.focus({ preventScroll: true });
      openArm(false);
    });
    syncKeys = () => { syncBackCmp(); for (const b of tiles) b.sync(); tellControls(); };
    /** The controls as they stand now, for a page that draws a line of its own from them (options.onControls). */
    const controlsNow = () => CONTROLS.map((c, i) => {
      const on = !!(c.state && c.state()), f = c.state ? (on ? c.on : c.off) : c;
      return { id: c.id, icon: drawing(f.icon), label: f.label, name: f.name || f.label, title: f.title, hint: f.hint || c.hint || '', on, hidden: tiles[i].hidden, open: tiles[i].getAttribute('aria-expanded') === 'true', act: c.act };
    });
    function tellControls() { if (wrist) wrist.sections(wristParts.values()); if (typeof options.onControls === 'function') options.onControls(); }
    // Under the stage the row takes room of its own, which the page leaves by this property (style.css).
    const leaveRoom = () => { if (!ownFull() && ui.offsetHeight) container.style.setProperty('--w3-bar', `${ui.offsetHeight + 16}px`); };
    // The side panel scrolls in itself (.tall) when its rows need more height than the screen has; the wrist's rows come and go.
    const fitTall = () => {
      const at = ui.scrollTop;
      ui.classList.remove('tall');
      if (ui.classList.contains('side') && !ui.classList.contains('choosing') && ui.offsetHeight > height - 16) { ui.classList.add('tall'); ui.scrollTop = at; }
    };
    if (full.able) {
      // The named views, shown only in full screen, where the page's own list is out of reach.
      const more = make('div', 'w3-more');
      const list = document.createElement('select');
      list.setAttribute('aria-label', 'View of the watch');
      const blank = document.createElement('option');
      blank.value = ''; blank.hidden = true; blank.textContent = 'Custom angle';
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
      more.append(field('View', list));
      // The straps of a watch that offers more than one (about.straps), shown only in full screen beside the views.
      const straps = document.createElement('select');
      straps.setAttribute('aria-label', 'Strap of the watch');
      listen(straps, 'change', () => {
        const id = straps.value;
        setStrap(id).then(done => { if (done && typeof options.onStrap === 'function') options.onStrap(id); }, broken);
      });
      const strapField = field('Strap', straps);
      more.append(strapField);
      syncStraps = () => {
        const offered = current && current.straps ? current.straps : [];
        if (straps.dataset.watch !== (current ? current.about.id : '')) {
          straps.dataset.watch = current ? current.about.id : '';
          straps.replaceChildren(...offered.map(t => { const o = document.createElement('option'); o.value = t.id; o.textContent = t.name; return o; }));
        }
        if (current && current.strap) straps.value = current.strap();
        strapField.hidden = offered.length < 2;
      };
      // The options of a watch that has them (about.options), shown only in full screen: a button, and the picker it opens
      // (kit/picker.js): see fitPicker for where. It is there unless the reader has closed it (options.configure), but where it
      // would take the controls' place only once the button is pressed (byHand).
      let choosing = false, byHand = false;
      const asked = options.configure || { open: () => byHand, told() {} };
      const picker = makePicker({
        onPick: (ref, words) => setModel(ref).then((done) => {
          if (done && typeof options.onModel === 'function') options.onModel(ref, words);
          return done;
        }, (err) => { broken(err); return false; }),
        worn: () => (current && current.model ? current.model() : null),
        onClose: () => choose(false),
        priceOf: (ref) => {   // of the size the reference is one of
          const m = current && current.options && current.options.model(ref);
          return m && typeof options.priceOf === 'function' ? options.priceOf(m.watch || current.about.id, { ref }) : '';
        },
      });
      const pickBtn = tile(more, { act: () => choose(!choosing), icon: 'options', label: 'Configure watch', title: 'Configure the watch: size, metal, dial and band', name: 'Configure the watch' });
      pickBtn.setAttribute('aria-expanded', 'false');
      ui.append(picker.el, more);
      // The reference, its price and description: a thin bar along the top while the picker is open, which leaves the picker's
      // height to the choices.
      const bar = picker.foot;
      bar.classList.add('w3-ref'); bar.hidden = true;
      container.append(bar);
      undo.push(() => { bar.remove(); picker.el.remove(); container.classList.remove('w3-picking'); for (const p of ['--w3-top', '--w3-right']) container.style.removeProperty(p); });
      const fitBar = () => {
        const s = safeInsets(), side = sideLayout();
        // A made-up version keeps its mark in sight with the picker closed too.
        const m = current && current.model && ownFull() ? current.options.model(current.model()) : null, shown = choosing || !!(m && m.reimagined);
        bar.hidden = !shown; container.classList.toggle('w3-picking', shown);
        bar.style.left = `${side ? side.frame.x : Math.max(12, s.left)}px`; bar.style.right = `${Math.max(12, s.right)}px`; bar.style.top = `${Math.max(12, s.top)}px`;
        barFoot = shown ? bar.offsetTop + bar.offsetHeight : 0;
        container.style.setProperty('--w3-top', `${barFoot + 8}px`);   // the wrist's own buttons stand under it (style.css),
        container.style.setProperty('--w3-right', `${beside ? side.panel + Math.max(12, s.right) + 8 : 8}px`);   // and beside the picker
      };
      const choose = (open) => {
        byHand = open; asked.told(open);
        syncFull();
        if (open) picker.focus(); else pickBtn.focus({ preventScroll: true });
      };
      syncOptions = (fit) => {
        const sold = current ? current.options : null;
        if (sold) picker.show(sold, current.model());
        if (!ownFull()) byHand = false;
        choosing = !!sold && ownFull() && (byHand || (asked.open() && placeOf() !== 'instead'));
        pickBtn.hidden = !sold;
        pickBtn.setAttribute('aria-expanded', choosing ? 'true' : 'false');
        if (fit) fitPicker();
      };
      // Where the picker goes: down the right side ('right'), under the reference, when that leaves the watch BETWEEN of the
      // height between it and the controls; or above the controls ('above') on a screen wider than tall that has the room;
      // otherwise in their place ('instead'). Upright, its height is held while it is open and the watch is framed above it.
      const ROOM = 740, BETWEEN = 0.5;
      const placeOf = () => {
        const side = sideLayout(true);
        return side && side.frame.w >= BETWEEN * height ? 'right' : side && height >= ROOM ? 'above' : 'instead';
      };
      const fitPicker = () => {
        const el = picker.el, place = placeOf(), s = safeInsets(), low = Math.max(12, s.bottom);
        beside = choosing && place === 'right';
        el.hidden = !choosing; el.style.cssText = '';
        fitBar();
        ui.classList.toggle('choosing', choosing && place === 'instead');
        const home = beside ? container : ui;
        if (el.parentElement !== home) {
          const had = el.contains(document.activeElement) ? document.activeElement : null;
          home.append(el);
          if (had) had.focus({ preventScroll: true });
        }
        if (!choosing) return;
        if (beside) {
          el.style.cssText = `right:${Math.max(12, s.right)}px;top:${barFoot + 8}px;width:${sideLayout().panel}px;max-height:${height - barFoot - 8 - low}px`;
          return;
        }
        const clear = Math.max(12, s.top) + low, side = width > height;
        const most = place === 'above' ? height - clear - (ui.offsetHeight - el.offsetHeight) : side ? height - clear : Math.round(height * 0.46);
        el.style.maxHeight = `${most}px`;
        el.style.height = `${el.offsetHeight}px`;
      };
      // The watches (options.watchList), shown only in full screen on a row of their own above the buttons: the
      // previous one, the list, the next one. The stage only asks: onPick(id) is the page's, which shows the watch
      // through show() as it would for its own list, so the page's list and address follow.
      const wl = options.watchList && Array.isArray(options.watchList.items) && typeof options.watchList.onPick === 'function'
        ? options.watchList.items.filter(w => w && typeof w.id === 'string' && typeof w.name === 'string') : [];
      if (wl.length > 1) {
        const row = make('div', 'w3-watch');
        row.setAttribute('role', 'group');
        row.setAttribute('aria-label', 'Switch watch');
        const pick = document.createElement('select');
        pick.setAttribute('aria-label', 'Choose a 3D watch');
        for (const w of wl) { const o = document.createElement('option'); o.value = w.id; o.textContent = w.name; pick.append(o); }
        const ask = (id) => {
          if (!wl.some(w => w.id === id)) return;
          pick.value = id;
          options.watchList.onPick(id);
        };
        stepWatch = (by) => {
          const ids = [...pick.options].map(o => o.value);   // in the order the reader sees them
          ask(ids[(Math.max(0, pick.selectedIndex) + by + ids.length) % ids.length]);
        };
        const prev = tile(row, { act: () => stepWatch(-1), hint: '←', icon: 'previous', label: 'Previous', title: 'Previous watch', name: 'Previous watch' });
        prev.setAttribute('aria-keyshortcuts', 'ArrowLeft');
        const pickField = field('Watch', pick);
        row.append(pickField);
        const next = tile(row, { act: () => stepWatch(1), hint: '→', icon: 'next', label: 'Next', title: 'Next watch', name: 'Next watch' });
        next.setAttribute('aria-keyshortcuts', 'ArrowRight');
        listen(pick, 'change', () => ask(pick.value));
        ui.prepend(row);
        // The page's own list in place of the menu (options.watchList.dress), once it is there; the menu works until then.
        let face = null;
        syncWatch = (id) => { const w = wl.find(x => x.id === id || (x.also && x.also.includes(id))); if (w) pick.value = w.id; if (face) face.sync(); };
        if (typeof options.watchList.dress === 'function') options.watchList.dress(pick, { host: () => container, frame: () => row }).then((f) => {
          if (disposed) { f.dispose(); return; }
          face = f; undo.push(() => f.dispose());
        }, () => {});
        closeWatches = () => { if (face) face.close(); };
        // What the watch showing costs as it is worn, after the list's name; and the entries' own words.
        const { words, label } = options.watchList, said = (f, ...a) => (typeof f === 'function' && f(...a)) || '';
        syncPrice = () => {
          const cost = current ? said(label, current.about.id, { ref: current.model && current.model(), strap: current.strap && current.strap(), ...(wanted && wanted.id === current.about.id ? wanted : null) }) : '';
          pickField.firstChild.textContent = cost ? `Watch · ${cost}` : 'Watch';
        };
        const rename = () => { for (const o of pick.options) o.textContent = said(words, o.value) || wl.find(w => w.id === o.value).name; syncPrice(); picker.priced(); if (face) face.sync(); };
        rename();
        listen(document, 'wbm-prices', rename);
        watchRow = row;
      }
      // Share, or Copy link where the browser cannot share. The page's act() writes "Link copied" in the label for a moment.
      let nameShare = () => {};
      if (options.share && typeof options.share.act === 'function') {
        const shareBtn = tile(more, { act: () => options.share.act(shareBtn, ui), icon: 'share', label: 'Copy link', title: 'Copy link to this watch' });
        const label = shareBtn.querySelector('.w3-words span');
        label.className = 'share-lbl'; shareBtn.classList.add('w3-share');
        nameShare = () => {
          const native = typeof options.share.canShare === 'function' && options.share.canShare();
          const words = native ? 'Share' : 'Copy link';
          shareBtn.title = native ? 'Share this watch' : 'Copy link to this watch';
          shareBtn.setAttribute('aria-label', shareBtn.title);
          shareBtn.dataset.label = words;
          if (!shareBtn.classList.contains('copied')) label.textContent = words;
        };
      }
      // turning: the slow turn has set out from the view named, so the list keeps naming it, and choosing it goes back.
      syncList = (name, turning) => {
        if (turning) {
          const was = list.value;
          if (!was) return;
          blank.textContent = labelOf(was);
        } else blank.textContent = worn ? 'On the wrist' : 'Custom angle';
        list.value = name;
      };
      // In full screen: the watch row, the controls, then the lists with Configure and Share. Upright they are along the
      // bottom, with the watch framed above them; on a screen wider than tall, a panel at the bottom of the left side, with
      // the watch framed beside it (see sideLayout and framed). Out of it, the controls alone, under the stage.
      syncFull = () => {
        const side = sideLayout();
        ui.classList.toggle('full', ownFull());
        ui.classList.toggle('side', !!side);
        ui.style.left = side ? `${side.left}px` : '';
        ui.style.width = side ? `${side.panel}px` : '';
        more.hidden = !ownFull();
        if (watchRow) watchRow.hidden = !ownFull();
        if (!ownFull()) closeWatches();
        syncKeys(); syncStraps(); syncPrice(); nameShare();
        syncOptions(true);
        fitTall();
        leaveRoom();
        if (reframe() && ready && !raf && !disposed) redraw();
      };
      syncFull();
    }
    const barSize = new ResizeObserver(() => {
      leaveRoom(); fitTall(); remark();
      if (full.on && ready && !disposed && reframe() && !raf) redraw();
    });
    barSize.observe(ui);
    undo.push(() => { barSize.disconnect(); container.style.removeProperty('--w3-bar'); });
    undo.push(() => { ui.remove(); });
    container.append(ui);
    // The words that go with the picture (kit/mark.js): after the controls, so nothing of theirs is drawn over them.
    const mark = pictureMark();
    container.append(mark.el);
    undo.push(() => mark.el.remove());
    const line = unofficialLine();
    container.append(line.el);
    undo.push(() => line.el.remove());
    remark = () => {
      mark.say(canvas.hidden || !current || !current.options || !current.model ? '' : markWords(current.options.model(current.model())));
      // In the stage's own full screen the controls lie over its foot, so the words stand above them.
      // Elsewhere they are at the foot, unless the page says otherwise (room.css, whose bar lies there).
      mark.el.style.top = ownFull() ? 'auto' : 'var(--w3-mark-top, auto)';
      mark.el.style.bottom = ownFull() ? `${ui.offsetHeight + 26}px` : 'var(--w3-mark-bottom, calc(var(--w3-line-bottom, 6px) + 20px))';
      line.shown(!canvas.hidden && !!current);
      line.el.style.top = ownFull() ? 'auto' : 'var(--w3-line-top, auto)';
      line.el.style.bottom = ownFull() ? `${ui.offsetHeight + 6}px` : 'var(--w3-line-bottom, 6px)';
    };
    // (display rather than hidden, which the inline display would override)
    const follow = () => {
      const off = canvas.hidden || !ready || options.embedded;
      ui.style.display = off ? 'none' : 'flex';
      remark();
      if (off && full.on) setFull(false);
    };
    const mo = new MutationObserver(follow);
    mo.observe(canvas, { attributes: true, attributeFilter: ['hidden'] });
    undo.push(() => mo.disconnect());
    follow();

    // Keys, while the watch or its buttons have the focus: those of CONTROLS. With Ctrl or Cmd, + - and 0 are the
    // browser's own page zoom, and are left to it.
    canvas.tabIndex = 0;
    const KEYED = options.embedded ? CONTROLS.filter((c) => ['zoom-in', 'zoom-out', 'reset', 'turn'].includes(c.id)) : CONTROLS;
    canvas.setAttribute('aria-keyshortcuts', KEYED.map((c) => c.hint).filter(Boolean).join(' '));
    const onKey = (ev, asWatch) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.target.closest && ev.target.closest('.share-pop,.watch-opts')) return;   // the link to copy, opened over the side panel; the picker
      const c = KEYED.find((x) => x.keys && x.keys.includes(ev.key.toLowerCase()));
      if (!c || (c.onWatch && ev.target !== canvas && asWatch !== true) || (!c.inLists && ev.target.tagName === 'SELECT')) return;
      if (!current && !(c.always && c.always())) return;
      c.act();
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
    // The rotor is pressed as such a part is, from behind: dragged, it turns about its bearing and stays where it is left; a tap gives it a push.
    const TAP = 4, PUSH = 16, axis = new THREE.Vector3(), plane = new THREE.Plane(), grip = { rotor: true, object: null, id: 0, x: 0, y: 0, moved: false, was: 0, from: 0 };
    const behind = () => !!current && at.copy(camera.position).applyMatrix4(inverse.copy(current.group.matrixWorld).invert()).z < 0;
    const pointAt = (ev) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera); ray.far = Infinity;
    };
    /** The pointer's direction from the bearing, in the plane the rotor was taken hold of in; null where the plane is seen from its edge. */
    const around = (ev) => {
      pointAt(ev);
      if (!ray.ray.intersectPlane(plane, at)) return null;
      rotor.rotor.parent.worldToLocal(at).sub(rotor.rotor.position);
      return Math.hypot(at.x, at.y) > 0.3 ? Math.atan2(at.y, at.x) : null;
    };
    const take = (ev) => {
      Object.assign(grip, { id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false, was: rotor.angle });
      axis.set(0, 0, 1).transformDirection(rotor.rotor.parent.matrixWorld); plane.setFromNormalAndCoplanarPoint(axis, grip.at);
      grip.from = around(ev);
    };
    const pull = (ev) => {
      if (!grip.moved && Math.hypot(ev.clientX - grip.x, ev.clientY - grip.y) < TAP) return;
      const now = around(ev); grip.moved = true;
      if (now === null) return;
      if (grip.from !== null) { grip.was += wrap(now - grip.from); rotor.hold(grip.was, true); }
      grip.from = now; canvas.style.cursor = 'grabbing';
      if (!raf) redraw();
    };
    const letGo = () => {
      if (!grip.moved) { if (rotorNow() === 'free' && rotor.kick) rotor.kick(PUSH); return; }
      rotorFor = { way: ((Math.round(grip.was * 180 / Math.PI) % 360) + 360) % 360, id: current.about.id };
      tellControls();
      if (typeof options.onRotor === 'function') { try { options.onRotor(rotorFor.way); } catch (err) { console.error(err); } }
    };
    const hit = (ev) => {
      let press = current ? current.press : null;
      if (rotor && !options.embedded && rotor.rotor.visible && behind()) { grip.object = rotor.rotor; press = [...press || [], grip]; }
      if (!press || !press.length) return null;
      pointAt(ev);
      const targets = press.map(p => p.object);
      const found = ray.intersectObjects(targets, true)[0];
      if (!found) return null;
      ray.far = found.distance - 0.01;   // mm: a zone laid on a surface is not under it
      grip.at = found.point;
      if (covers(scene, targets)) return null;
      let o = found.object;
      while (o && !targets.includes(o)) o = o.parent;
      return o ? press[targets.indexOf(o)] : null;
    };
    let held = null;
    // capture phase, so the orbit controls can be told to sit this gesture out before they see it
    listen(canvas, 'pointerdown', (ev) => {
      if (held && held.rotor && ev.pointerId !== held.id) { release(); return; }   // a second finger: the two of them zoom, and the rotor stays where it was brought
      held = hit(ev);
      if (!held) return;
      hold();
      if (held.rotor) { controls.enableRotate = false; take(ev); return; }   // not the controls as a whole: a second finger may still come
      controls.enabled = false;
      try { held.down(); } catch (err) { broken(err); }   // as an error in tick: the watch is stopped and freed
    }, { capture: true });
    const release = () => {
      if (!held) return;
      const was = held;
      held = null; controls.enabled = true; controls.enableRotate = true;
      hold();
      if (was.rotor) { canvas.style.cursor = 'grab'; letGo(); return; }
      if (typeof was.up === 'function') { try { was.up(); } catch (err) { broken(err); } }
    };
    listen(window, 'pointerup', release);
    listen(window, 'pointercancel', release);
    listen(canvas, 'pointermove', (ev) => {
      if (held && held.rotor && ev.pointerId === held.id) pull(ev);
      if (ev.buttons === 0) canvas.style.cursor = hit(ev) ? 'pointer' : 'grab';
    });

    // The frame: the scene, then the case's glare and (at night) the lume's halo over it. The counts the report gives are
    // the scene's alone.
    const drawn = { triangles: 0, calls: 0 };
    let stepped = 0;   // seconds since the frame before
    function draw() {
      if (worn) { if (wrist.evening(night.level)) night.set(night.level, true); wrist.backdrop(); }
      if (display.on && bends) { if (lid()) bend.before(keyOnly(lamps.key, bentAt, lid())); else bend.rest(); }
      if (sharp && sharp.before(night.level, !raf)) { renderer.render(scene, camera); sharp.again(); }
      renderer.render(scene, camera);
      drawn.triangles = renderer.info.render.triangles; drawn.calls = renderer.info.render.calls;
      if (sharp) sharp.after(controls.target, stepped, !raf, worn);
      if (display.on) display.glare();   // also while it fades to night: what is no longer hot has none
      if (worn) wrist.see();
      if (night.level > 0) { if (worn) wrist.mute(true); night.halo(); if (worn) wrist.mute(false); }
      if (taken) taken.drawn();
      if (later.fresh() && current) whole();
    }
    /** The movement has come (kit/later.js): the report counts it from now on, and what it was painted from is let go. */
    function whole() {
      current.report = account(current.given, current.about.id);
      if (raf) lookIn = 30; else enough();      // asking the graphics card waits until it has done all it was given: a while later that is nothing
      if (!quality.keep && !current.setModel) forgetPictures(renderer, current.group, shared, texturesOf, current.setStrap ? BAND : null);
      if (typeof options.onLook === 'function') options.onLook();
    }
    let lookIn = 0;
    const enough = () => { lookIn = 0; if (shortOfMemory()) throw Object.assign(new Error('The graphics card ran out of memory while the movement was drawn'), { code3d: 'W3' }); };
    /** Out of memory without losing the context: textures would be missing from the picture. */
    function shortOfMemory() {
      const gl = renderer.getContext(); let wrong, short = false;
      for (let i = 0; i < 8 && (wrong = gl.getError()) !== gl.NO_ERROR; i++) short = short || wrong === gl.OUT_OF_MEMORY;
      return short;
    }
    /** Whether the page is about to look at the back of the watch being shown first. */
    function opensBehind() {
      const to = options.wrist ? options.wristStop : options.opens, v = typeof to !== 'string' ? null : options.wrist ? null : Object.prototype.hasOwnProperty.call(views, to) ? views[to] : parseCam(to);
      return to === 'handback' || (!!v && v.target[2] + v.dist * v.dir[2] / Math.hypot(...v.dir) < 0);
    }
    function renderOnce() {
      controls.update();
      guard();
      if (current) current.tick(clock(), 0, camera);
      if (later.waiting && !later.extra && behind()) later.finish();
      draw();
    }
    /** Has the shaders of all that shows compiled, side by side and with the page free, before the first frame needs them. Drawn
     *  straight away, they are compiled one after another while the page waits: a third of the time to the first picture. */
    async function compiled() {
      controls.update();
      guard();
      if (current) current.tick(clock(), 0, camera);
      // Only what shows: a watch's hidden parts would be compiled too. The lights are taken from the scene itself.
      const shown = { traverse: f => scene.traverseVisible(o => { if (!later.has(o)) f(o); }), traverseVisible() {} };
      renderer.compile(shown, camera, scene);
      // Not renderer.compileAsync: it goes on asking after a watch that has been freed, and throws. Nor for ever.
      const mine = current, until = performance.now() + 20000;
      while (!disposed && current === mine && performance.now() < until && !renderer.info.programs.every(p => p.isReady())) await new Promise(done => setTimeout(done, 8));
    }
    /** The error, marked with the code if the context is gone: that is then why (three.js fails in ways of its own). */
    function gone(err, code) {
      if (err && !err.code3d && !disposed && renderer.getContext().isContextLost()) err.code3d = code;
      return err;
    }
    // A watch that throws once it is showing is stopped and freed, and the error reported once, not every frame.
    function broken(err) {
      gone(err, 'W4');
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
      const ratio = pixelRatioFor(w, h, quality);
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
    // height. The panel is as wide as leaves the frame NARROW wide for its height, between PANEL_MIN (three
    // of the wider buttons in a row) and PANEL_MAX. Null while not in full screen and on a screen not wider than tall (a phone held
    // upright), where the controls stay in their rows along the bottom, under the watch.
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
    /** The side panel and the frame beside it (both: with the picker down the other side), in CSS pixels from the
     *  container's top left; null when there is none. */
    function sideLayout(both = beside) {
      if (!ownFull() || !(width > height)) return null;
      const s = safeInsets();
      const left = Math.max(12, s.left);
      const panel = Math.round(Math.max(PANEL_MIN, Math.min(PANEL_MAX, width - left - PANEL_GAP - s.right - NARROW * height)));
      const x = left + panel + PANEL_GAP;
      return { left, panel, frame: { x, y: 0, w: Math.max(1, width - x - (both ? Math.max(12, s.right) + panel + PANEL_GAP : s.right)), h: height } };
    }
    /** The part of the canvas the page leaves free (options.frame), kept inside the canvas; null for all of it. */
    function pageFrame() {
      const f = typeof options.frame === 'function' ? options.frame() : null;
      if (!f || !(f.w > 0 && f.h > 0)) return null;
      // A frame of another window than the canvas is of yet: a sliver of it would send the camera to its limit, and it would not come all the way back.
      if (f.x + f.w > width * 1.25 || f.y + f.h > height * 1.25) return null;
      const x = Math.max(0, Math.min(width - 1, f.x)), y = Math.max(0, Math.min(height - 1, f.y));
      return { x, y, w: Math.max(1, Math.min(width - x, f.w)), h: Math.max(1, Math.min(height - y, f.h)) };
    }
    /** The part of the canvas the views are framed in, or null for all of it: beside the side panel, or on a screen taller
     *  than wide, above the controls (or the picker, while it is open in their place), whose width sets the watch's size, so
     *  that costs it nothing. The reference along the top is left out too, so it never lies over a dial. */
    function framed() {
      const side = sideLayout();
      if (side) return { ...side.frame, y: barFoot, h: height - barFoot };
      if (!ownFull()) return pageFrame();
      if (!(width && ui.offsetTop > 8)) return null;
      return { x: 0, y: barFoot, w: width, h: Math.max(1, ui.offsetTop - 8 - barFoot) };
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
      // On the wrist the lens does it. Never past FARTHEST: the controls would hold the camera there, and stepping back in from it
      // would then end too close.
      const next = worn ? 1 : Math.max(LEAST, Math.min(NARROW / camera.aspect, home.dist ? controls.maxDistance * fit / home.dist : Infinity));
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
        && typeof (target().requestFullscreen || target().webkitRequestFullscreen) === 'function',
      request: () => (target().requestFullscreen || target().webkitRequestFullscreen).call(target()),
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
    /** The page itself, while it fills the screen with the stage in it and draws the controls (options.fullPage); else null. */
    const target = () => full.page || container;
    function setFull(on) {
      if (!full.able || disposed) return;
      if (on && !full.on && current) enterFull();
      else if (!on && full.on) leaveFull();
    }
    function enterFull() {
      const at = flight ? { pos: flight.p1.clone(), target: flight.q1.clone() } : { pos: camera.position.clone(), target: controls.target.clone() };
      full.saved = { ...at, home: { name: home.name, target: home.target.clone(), dist: home.dist }, fit, watch: current };
      full.page = (typeof options.fullPage === 'function' && options.fullPage()) || null;
      full.on = true; full.native = false;
      full.style = container.getAttribute('style');
      if (!full.page) { container.style.background = groundColour(); container.style.overflow = 'hidden'; }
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
      if (full.page) { entered(); return; }   // the page fills the window already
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
      if (api.element() === target()) {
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
      if (full.page) full.page = null; else if (full.style === null) container.removeAttribute('style'); else container.setAttribute('style', full.style);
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
        if (worn) { wrist.rest(home, camera.position.distanceTo(s.target)); reframe(); }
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
        if (el && el === target()) {
          if (full.on) { full.native = true; clearTimeout(full.waiting); }
          else api.exit();   // the reader left before the browser had finished going full screen: finish leaving
          return;
        }
        if (full.on && (full.native || full.leaving)) left();
      });
    }
    // Esc leaves the maximized stand-in (the browser's own full screen handles Esc itself).
    listen(document, 'keydown', (ev) => {
      if (ev.key === 'Escape' && full.on && !full.native && !ev.defaultPrevented && api.element() !== target() && !document.querySelector('dialog[open]')) { ev.preventDefault(); setFull(false); }
    });
    // In full screen, the left and right arrow keys ask for the previous and next watch (options.watchList), unless the
    // focus is in a field or list, whose own arrows they are.
    listen(document, 'keydown', (ev) => {
      if (!ownFull() || !stepWatch || disposed || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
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
      const size = on && !quality.shadow && shadowSize < 4096 && Math.min(width, height) > 720 ? 4096 : shadowSize;
      if (key.shadow.mapSize.x === size) return;
      key.shadow.mapSize.set(size, size);
      if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
    }
    undo.push(() => {
      // Disposed while full: give the screen and the page back.
      if (!full.on) return;
      full.on = false;
      clearTimeout(full.waiting);
      const filled = target();
      if (!full.page) { if (full.style === null) container.removeAttribute('style'); else container.setAttribute('style', full.style); }
      if (full.rootOverflow !== null) { document.documentElement.style.overflow = full.rootOverflow; full.rootOverflow = null; }
      if (api.element() === filled) { try { const p = api.exit(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* gone */ } }
      if (full.told && typeof options.onFullscreen === 'function') { full.told = false; try { options.onFullscreen(false); } catch (e) { /* the page is tearing down */ } }
    });

    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let last = 0, stoppedAt = performance.now();
    function frame(now) {
      raf = requestAnimationFrame(frame);
      try { step(now); } catch (err) { broken(err); }
    }
    let near = false;   // told by onNear
    function step(now) {
      const took = Math.max(0, (now - last) / 1000), dt = Math.min(0.1, took); last = now;
      if (later.stops()) return;   // the picture is to be one from behind, and waits for the movement where it is
      if (lookIn && !--lookIn) enough();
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
        if (worn) { wrist.rest(home); wrist.pose(home.name, k); reframe(); relit(); }
        if (flight.t >= 1) flight = null;
      }
      zoomStep(dt);
      turnStep(dt);
      if (taken) taken.step(dt);
      controls.update();
      guard();
      const close = !flight && camera.position.distanceTo(controls.target) < home.dist * 0.8;
      if (close !== near && !flight) { near = close; if (typeof options.onNear === 'function') options.onNear(near); }
      if (current) current.tick(clock(), dt, camera);
      if (night.step(dt)) relight();   // out of the case once it is dark
      stepped = dt;
      if (later.waiting) { if (behind() && !later.extra) later.stop(); else if (ready) later.work(); if (later.stops()) return; }
      else if (!frozen) { if (!sharp || !sharp.pace(took)) display.pace(dt); if (!reducedMotion) display.drift(dt); }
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
      together(); later.drop(); lookIn = 0;
      if (held) { held = null; controls.enabled = true; controls.enableRotate = true; }
      rotor = null;
      canvas.style.cursor = 'grab';
      canvas.setAttribute('aria-label', UNNAMED);
      if (current) { const was = current; current = null; releaseWatch = null; night.adopt(null); if (sharp) sharp.bare(); display.bare(); bend.bare(); bends = !!options.time; if (wrist) { wrist.bare(); wrist.unfit(); } if (baked) baked.drop(); freeGroup(was.group, shared, was.dispose); dropCopies(was.copies); }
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
        ...(later.waiting ? { coming: later.left } : {}),   // parts of the movement still to be drawn: the counts go up when they are
        warnings: [...problems, ...warnings],
      };
    }
    // show() calls run one after another, and only the last one asked for puts its watch in the scene: an earlier call
    // that finds a later one waiting resolves without showing anything.
    let latest = 0, queue = Promise.resolve();
    const onStep = (...what) => { if (typeof options.onStep === 'function') options.onStep(...what); };
    // The changes that can hold the picture up, while they are on their way (options.onWait). done: ends it.
    const holding = new Set();
    function waitFor(what) {
      if (!ready || typeof options.onWait !== 'function') return { begun: null, done() {} };
      const mine = {};
      holding.add(mine);
      return { begun: options.onWait(what), done() { if (holding.delete(mine) && !holding.size) options.onWait(null); } };
    }
    // keep: another size takes this one's place, and is seen from where this one was (see setSize).
    async function load(id, ticket, strap, model, keep) {
      if (disposed) throw new Error('The 3D watch has been disposed');
      if (ticket !== latest) return;
      expect(id);
      stop();
      unload();
      if (baked) baked.begin(id);
      const [mod] = await Promise.all([bring(`../watches/${id}/index.js`, (n, of) => onStep('files', n, of)), ready && options.painted ? options.painted() : null]);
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
      let table;   // its own options
      try { table = optionsOf(a); } catch (err) { throw new Error(`watches/${id}/index.js: ${err.message}`); }
      const all = soldAs(a, options.families);   // the other sizes of its family are fetched while it is built
      if (model && table && !table.model(model)) {
        // The reference of another size, in an address say: that size is the watch asked for.
        const to = (await all).sold.model(model);
        if (disposed || ticket !== latest) return;
        if (to) return load(to.watch, ticket, strap, model, keep);
      }
      const copies = materialsFor();
      let built;
      try {
        const offered = a.straps ? a.straps.map(t => t.id) : [];
        built = await mod.build({ M: copies.mine, renderer, frozen, ...(offered.length ? { strap: offered.includes(strap) ? strap : offered[0] } : {}),
          ...(table ? { model: table.model(model) || table.first } : {}) });
      } catch (err) {
        dropCopies(copies.made); restoreSettings();
        throw err;
      }
      const { sold, fault: apart } = await all;
      const group = built && built.group && built.group.isObject3D ? built.group : null; if (group) group.userData.crystal = a.crystal;      // for kit/dome.js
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
      if (!badPress && table && (typeof built.setModel !== 'function' || !table.model(built.model))) {
        discard();
        throw new Error(`watches/${id}/index.js: a watch with about.options must return model (the reference of one of its models) and setModel`);
      }
      if (badPress) {
        discard();
        throw new Error(`watches/${id}/index.js: ${badPress}`);
      }
      const shades = baked && await baked.fetchFor(id, table && built.model, a.straps && built.strap);
      if (disposed || ticket !== latest) { if (!disposed) discard(); return; }
      onStep('parts');
      if (baked) baked.wear(built.group, shades);
      shrinkData(built.group, quality, shared, texturesOf);
      scene.add(built.group);
      if (worn) wrist.fit(built.group);
      light(mod.about.light);
      dress(built.group);   // its lume glows (and the rest goes dark) from the first frame when it is night
      current = {
        about: mod.about, group: built.group, tick: built.tick,
        press, idle: built.idle, dispose: own, report: null,
        copies: copies.made, given: built.report,
        straps: a.straps || null, strap: a.straps ? () => built.strap : null, setStrap: a.straps ? id => built.setStrap(id) : null,
        options: sold, model: sold ? () => built.model : null, setModel: sold ? m => built.setModel(m) : null, changing: 0, apart: built.apart || null,
      };
      releaseWatch = own;
      // A watch's views replace the kit's by name. Only the kit's six names are taken: the page offers only those.
      if (!worn) views = viewsOf(mod.about);
      canvas.setAttribute('aria-label', mod.about.label);
      syncWatch(id);
      syncStraps();
      syncPrice();
      syncOptions(true);
      remark();
      fitRotor(true);
      if (full.on) reframe();   // the picker, if open, has closed for a watch with no options
      if (full.on && !keep) turn.wait = FIRST;   // switched in full screen: it sets out on its slow turn as the first watch did
      try {
        if (!keep) place(worn ? wrist.stop : 'hero', true);
        else if (worn) { wrist.pose(home.name, 1); reframe(); relit(); }   // the lens and the lamps, which unload() put back
        // Shown in full screen: leaving full screen puts back this watch's own three-quarter view, not the camera
        // the watch before it had on entering; another size of the same one keeps it.
        if (keep) { if (full.saved && full.saved.watch) full.saved.watch = current; } else if (full.on && full.saved) {
          full.saved = { pos: camera.position.clone(), target: controls.target.clone(),
            home: { name: home.name, target: home.target.clone(), dist: home.dist }, fit, watch: current };
        }
        if (!frozen && !(ready ? behind() : opensBehind())) later.take(current.group, id);

        const mine = current;
        await compiled();
        if (disposed || current !== mine) return;   // freed meanwhile
        onStep('ready');
        renderOnce();
        bendSoon();
      } catch (err) {
        unload();
        throw err;
      }
      if (apart) { console.warn(`${id}: ${apart}`); current.given = { ...(built.report || {}), warnings: [...((built.report && built.report.warnings) || []), apart] }; }
      current.report = account(current.given, id);
      const gl = renderer.getContext();
      if (gl.isContextLost()) {
        unload();
        throw Object.assign(new Error('The WebGL context was lost while the watch was being built'), { code3d: 'W2' });
      }
      if (shortOfMemory()) {
        unload();
        throw Object.assign(new Error('The graphics card ran out of memory while the watch was being built'), { code3d: 'W3' });
      }
      // Not for a watch that can change its model, whose new parts may use a picture again; nor a strap that can be changed.
      if (!quality.keep && !current.setModel) forgetPictures(renderer, built.group, shared, texturesOf, current.setStrap ? BAND : null);
      stoppedAt = performance.now();
    }
    function show(id, { strap, model, keep } = {}) {
      if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) return Promise.reject(new Error(`Not a watch id: ${id}`));
      const ticket = ++latest;
      const job = queue.then(() => load(id, ticket, strap, model, keep)).catch((err) => { throw gone(err, 'W2'); });
      queue = job.catch(() => {});
      return job;
    }

    // The strap or model on its way to the watch showing, or null: its price shows from the moment it is asked for.
    let wanted = null;
    function want(what) {
      wanted = what;
      syncPrice();
      if (typeof options.onWant === 'function') options.onWant(what);
      return what;
    }

    // Another strap for the watch showing: the watch swaps it; the stage draws a frame and brings the report up to date.
    // A strap swap that throws stops and frees the watch, as an error in its tick does.
    async function setStrap(id) {
      const was = current;
      if (!was || !was.setStrap || !was.straps.some(t => t.id === id)) return false;
      if (was.strap() === id) { syncStraps(); return true; }
      const mine = want({ id: was.about.id, strap: id }), wait = waitFor('strap');
      let done;
      const way = taken && taken.way; together();      // its parts are others with another strap
      let shades = null;
      try { await wait.begun; if (baked) shades = await shadesOf(was, { strap: id }); done = was === current && !disposed && await was.setStrap(id); } finally { wait.done(); if (wanted === mine) want(null); }
      if (!done || was !== current || disposed) return false;
      refit(was, shades);
      if (way) setParts(way, true).catch(err => console.error('The watch could not be taken apart.', err));
      return true;
    }
    // The baked shades of the watch as it is, or as it will be with a strap or a model that is on its way: they are fetched before its parts change.
    const wears = (was) => ({ model: was.model ? was.model() : '', strap: was.strap ? was.strap() : '' });
    const shadesOf = async (was, to) => { const of = { ...wears(was), ...to }; return { of, parts: await baked.fetchFor(was.about.id, of.model, of.strap) }; };
    const isOf = (was, { of }) => { const now = wears(was); return now.model === of.model && now.strap === of.strap; };
    /** The watch showing has new parts, of a strap or a model: draw a frame with them and bring the report up to date. */
    function refit(was, shades) {
      keepOut.makeEmpty(); measured = false;   // the strap is a new shape: measure again before the next close approach
      if (baked) {      // onto the parts as they were built, not as the wrist bends them
        const fits = !!shades && isOf(was, shades); if (wrist) wrist.unfit(); baked.wear(was.group, fits ? shades.parts : null);
        // Two changes overtook each other, and these are of a watch that never was: plain, until those of this one are here.
        if (!fits) shadesOf(was).then((s) => { if (was === current && !disposed && isOf(was, s)) refit(was, s); });
      }
      night.adopt(null); if (worn) wrist.fit(was.group);
      shrinkData(was.group, quality, shared, texturesOf);
      dress(was.group);   // the new strap's materials, by day, then shaded for the level
      fitRotor(true);
      if (!frozen && ready && !behind()) later.take(was.group, was.about.id);
      renderOnce();   // a frame with the new strap, also when the loop runs, so the counts below are the new strap's
      was.report = account(was.given, was.about.id);
      syncStraps();
      syncPrice();
      syncOptions();
    }

    // Another model of the watch showing (about.options), as setStrap for a strap. The last one asked for wins, also when it
    // is the one still worn: the watch is then told so, and drops the change on its way.
    let modelTicket = 0, apartThen = null;   // how the watch was shown apart when the change was asked for
    let sizing = null;   // while another size is on its way: the options it is one of
    async function setModel(ref) {
      const was = current, sold = was ? was.options : sizing, to = sold ? sold.model(ref) : null;
      if (!to) return false;
      if (!was || (to.watch && to.watch !== was.about.id)) return setSize(to, sold);
      const ticket = ++modelTicket;
      if (!was.changing && was.model() === to.ref) { syncOptions(); return true; }
      const late = () => ticket !== modelTicket || was !== current || disposed;
      const mine = want({ id: was.about.id, ref: to.ref }), wait = waitFor('model');
      let done;
      if (taken) { apartThen = { way: taken.way, asked: partsAsked }; together(); } else if (!was.changing) apartThen = null;      // its parts are others in another version
      was.changing++;
      let shades = null;
      try { await wait.begun; if (baked) shades = await shadesOf(was, { model: to.ref }); done = !late() && await was.setModel(to); } catch (err) {
        if (!late()) throw err;
        console.warn(`The 3D watch could not be made a ${ref}, which was no longer wanted.`, err);
      } finally { wait.done(); was.changing--; if (wanted === mine) want(null); }
      if (!done || late()) return false;
      refit(was, shades);
      remark();
      const then = apartThen; apartThen = null; if (then && then.asked === partsAsked) setParts(then.way, true).catch(err => console.error('The watch could not be taken apart.', err));
      return true;
    }

    // Another size of the family: another watch in this one's place, at its true size, with the camera, the night and the arm
    // as they are. As with show(), the one before is freed first, and the loop stops: the caller starts it again.
    async function setSize(to, sold) {
      modelTicket++;   // a change of the watch that goes is dropped with it
      const tell = (on) => { if (typeof options.onSizing === 'function') options.onSizing(on); };
      const mine = sizing = { ...sold };
      tell(true);
      try { await show(to.watch, { model: to.ref, keep: true }); } finally { if (sizing === mine) { sizing = null; tell(false); } }
      return !sizing && !!current && current.about.id === to.watch && current.model() === to.ref;
    }

    /** A watch's six views: the kit's, or its own in their place. */
    function viewsOf(about) {
      const all = { ...VIEWS }, mine = about.views || {};
      for (const name of Object.keys(VIEWS)) if (Object.prototype.hasOwnProperty.call(mine, name)) all[name] = mine[name];
      return all;
    }

    // The watch taken apart: 'exploded', 'movement' or 'table' (kit/apart.js), or null for the watch itself. Only a watch that comes with its
    // parts (`apart`) has these, and only by itself, not on the wrist. They are made when first asked for, in slices, and drawn as the
    // movement behind a glass back is (kit/later.js), so the watch stands there until they can take its place. Resolves true once it is so.
    async function setParts(way, instant = false) {
      const was = current, mine = ++partsAsked, late = () => mine !== partsAsked || was !== current || disposed;
      if (way !== null && !WAYS.includes(way)) return false;
      if (!was || !was.apart || (taken ? taken.way : null) === way) return !!was && !way;
      if (!way) { together(); fitRotor(true); tellControls(); place('hero', instant); if (ready && !raf) redraw(); return true; }
      if (worn) await setWrist(false, null, true);
      if (late()) return false;
      if (!taken) {
        const kit = await join('./apart-page.js'); if (late()) return false;
        let from = performance.now();
        const parts = await was.apart.make(join, async () => { if (raf && performance.now() - from > 6) { await new Promise(done => setTimeout(done)); from = performance.now(); } });
        if (late() || !parts) return false;
        if (later.waiting) { if (raf) await later.ready; else later.finish(); if (late()) return false; }      // the watch's own movement first
        const page = await kit.openParts({ parts, container, canvas, camera, controls, home, key, scene, VIEWS, frame: () => framed() || { x: 0, y: 0, w: width, h: height }, fit: () => fit, place: placeAt,
          clock, upright, stop: () => { flight = null; zoomLeft = 0; }, moved: () => { keepOut.makeEmpty(); measured = false; }, held: () => !!held || turn.dragging, hold, standing: () => !raf, redraw: () => { if (ready && !raf) redraw(); } });
        if (late()) { page.dispose(); return false; }
        shrinkData(parts.root, quality, shared, texturesOf); dress(was.group, true);
        const swap = () => { was.apart.show(true); taken = page; reach = page.reach; controls.maxDistance = page.farthest; flight = null; zoomLeft = 0; keepOut.makeEmpty(); measured = false; };
        parts.root.visible = true;
        const shown = later.bring(parts.root, swap); if (!raf) { later.finish(); later.fresh(); }
        if (raf && !(await shown)) { page.dispose(); return false; }
        if (late()) { together(); return false; }
      }
      views = taken.views; taken.set(way, instant || reducedMotion || frozen || !raf);
      reach = taken.reach; controls.maxDistance = taken.farthest; keepOut.makeEmpty(); measured = false;
      fitRotor(true); tellControls(); syncList('hero');
      if (!raf) { if (ready) redraw(); } else { await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))); if (late() || !taken) return false; }      // once drawn, it can be counted
      was.report = account(was.given, was.about.id);
      return true;
    }
    /** The watch itself again, at once. */
    function together() {
      if (!taken) return;
      const was = taken; taken = null; was.dispose(); if (current && current.apart) current.apart.show(false);
      reach = REACH; controls.maxDistance = FARTHEST; views = current ? viewsOf(current.about) : VIEWS; keepOut.makeEmpty(); measured = false; flight = null;
    }

    // On the wrist (kit/wrist.js), or off it again. to: true, false, or the wrist's size in mm. Resolves true once it is so.
    // silent: another view is about to be put, so no camera of its own.
    async function setWrist(to, stop, instant, silent) {
      const mine = ++wristAsked, wait = to !== false && (!worn || (Object.prototype.hasOwnProperty.call(wrist.views, stop) && (wrist.wants(stop) || wrist.cuts(stop)))) ? waitFor(/^hand/.test(stop) ? 'hand' : 'wrist') : null;
      try { return await onWrist(mine, wait, to, stop, instant, silent); } finally { if (wait) wait.done(); }
    }
    async function onWrist(mine, wait, to, stop, instant, silent) {
      if (wait && wait.begun) await wait.begun;
      if (disposed) return false;
      if (to !== false && !wrist) {
        const kit = await join('./wrist.js'), early = await armSoon;
        if (disposed) return false;
        if (!wrist) {
          wrist = kit.makeWrist({ early, renderer, scene, camera, container, look: lookAsked, mm: typeof to === 'number' ? to : null, fine: { full: 1, tablet: 0.8 }[quality.id] || 0.6, caseRoom: room, shell: baked, frozen, addSceneSection, addWristSection, ask: {
            stop: (name) => setWrist(true, name),
            size: (mm) => { if (wrist.resize(mm)) { keepOut.makeEmpty(); measured = false; if (!raf) redraw(); toldWrist(); } },
            look: setWristLook, drawn: () => { if (!raf) redraw(); },
            arm: (action, next) => {
              if (action === 'random' && next) {
                const wait = worn ? waitFor('look') : null;
                if (wait && wait.begun) wait.begun.then(() => { if (!disposed) putLook(next, false, wait, true); }); else putLook(next, false, wait, true);
                return;
              }
              toldWrist(true);
            },
          } });
          keyRow.after(wrist.choices); wrist.sections(wristParts.values());
          undo.push(() => { worn = false; night.adopt(null); wrist.dispose(); });
        }
      }
      if (to !== false) await wrist.ready(stop);      // the feminine arm's own file and the shirt's, if they are chosen, and the open hand for the stops in it
      if (mine !== wristAsked || disposed) return false;
      if (typeof to === 'number') wrist.resize(to);
      const on = to !== false, was = worn;
      if (on !== was) {
        if (on) { partsAsked++; together(); fitRotor(true); }
        if (full.saved) full.saved.watch = null;   // leaving full screen then has no camera to go back to
        flight = null; night.adopt(null); if (sharp) sharp.bare(); display.bare();
        worn = on;
        if (on && night.on !== nightThen) wrist.setLook({ night: night.on });      // night goes with the watch, where it was turned on or off since it was last worn
        if (on) wrist.open(current && current.group, stop || 'wearer'); else wrist.close();
        night.set(on ? wrist.hour : wrist.night ? 1 : 0, true); nightThen = !on && night.on; wrist.turned();
        controls.maxDistance = on ? wrist.far : FARTHEST; controls.minDistance = NEAREST;   // guard() sets the wrist's own
        views = on ? wrist.views : current ? viewsOf(current.about) : VIEWS;
        keepOut.makeEmpty(); measured = false;
        relight(true); reframe();
      }
      if (silent || !(on || was)) { if (on !== was) upright(new THREE.Vector3(0, 1, 0)); }
      else place(on ? (Object.prototype.hasOwnProperty.call(wrist.views, stop) ? stop : on === was ? home.name : 'wearer') : 'hero', on !== was || instant);
      syncKeys(); syncArm();
      if (ready && current && !raf) redraw();
      if (ready) toldWrist();
      if (on) onceMore();
      return true;
    }
    /** Some graphics drivers leave out what is drawn the very first time by a shader just made, and a new cloth is that: so the picture,
     *  which is drawn only when something moves, is drawn again a moment after a sleeve is put on. Not for the usual one, whose shader comes with the arm. */
    let twice = [];
    function onceMore() { twice.forEach(clearTimeout); twice = []; if (wrist.look.shirt === 'none' || wrist.look.shirt === 'short' && wrist.look.cloth === 'gray') return; twice = [120, 600].map((ms) => setTimeout(() => { if (!disposed && worn && ready && !raf) redraw(); }, ms)); }
    /** Which arm, its skin tone, wedding band and shirt (kit/wrist-look.js): { arm, skin, hair, ring, shirt, cloth, cuff }, any of them. Kept until the wrist is asked for. */
    function setWristLook(look, passing = false) {
      if (!wrist) { lookAsked = { ...lookAsked, ...look }; return; }
      const wait = worn && !passing ? waitFor('look') : null;   // a slider on its way waits for nothing
      const mine = look.scene ? ++sceneAsked : sceneAsked, first = worn && !passing ? wrist.before(look) : null;      // a hand that holds something is fetched first, and the scene there stays until it is here
      const begun = first ? Promise.all([first, wait && wait.begun]) : wait && wait.begun, go = () => { if (!disposed) putLook(mine === sceneAsked || !look.scene ? look : { ...look, scene: undefined }, passing, wait); };
      if (begun) begun.then(go); else go();
    }
    let sceneAsked = 0;
    function putLook(look, passing, wait, unpin = false) {
      const was = wrist.look.arm, wasMm = wrist.mm, aim = wrist.views.far.target, end = () => { if (wait) wait.done(); };
      let changed = false;
      try { changed = wrist.setLook(look, passing); } finally { if (!changed) end(); }
      if (!changed) { if (unpin) toldWrist(true); return; }
      const coming = wrist.ready(), put = () => {
        if (disposed) return;
        wrist.fetched();
        const light_ = wrist.turned();
        if (worn && light_ === 'anew') { night.set(wrist.hour === null ? (night.on ? 1 : 0) : wrist.hour, true); relight(true); tellNight(); } else if (worn && light_) relit();
        if (wrist.look.arm !== was || wrist.mm !== wasMm) { keepOut.makeEmpty(); measured = false; }
        if (wrist.restaged() && worn) { keepOut.makeEmpty(); measured = false; place(home.name, true); again(); }      // another way of holding the arm: a cut, not a flight
        else if (worn && home.name === 'far' && wrist.views.far.target !== aim) place('far');   // a short sleeve is looked at from further round
        if (worn && ready && !raf) redraw();
        if (!passing) { toldWrist(unpin); onceMore(); }      // passing: a slider on its way
      };
      if (coming) coming.then(put).finally(end); else try { put(); } finally { end(); }
    }
    function toldWrist(unpin = false) { if (typeof options.onWrist === 'function') options.onWrist({ on: worn, mm: wrist ? wrist.mm : 0, stop: worn ? home.name : '', ...(wrist && wrist.look), ...(unpin ? { unpin: true } : {}) }); }

    await show(options.watch, { strap: options.strap, model: options.model });
    if (!current) throw new Error('The watch was not shown');
    if (options.wrist) await setWrist(options.wrist, options.wristStop, true).catch(err => console.error('The wrist view could not be opened.', err));
    ready = true;
    follow();
    if (options.parts && !worn) setParts(options.parts).catch(err => console.error('The watch could not be taken apart.', err));

    return {
      canvas,
      get views() { return Object.keys(views); },
      get about() { return current ? current.about : null; },
      get report() { return current && current.report && sharp ? { ...current.report, look: sharp.parts } : current ? current.report : null; },   // the look comes in after the watch, and may go again
      setView,
      setCamera,
      start,
      stop,
      get running() { return raf !== 0; },
      get turning() { return turn.moving; },
      get fullscreen() { return full.on; },
      setFullscreen: setFull,
      /** The controls as they stand: { id, icon (SVG), label, name, title, hint, on, hidden, open, act() }. */
      get controls() { return controlsNow(); },
      syncControls: () => { syncArm(); syncKeys(); },
      addSceneSection, addWristSection,
      get sceneSections() { return [...sceneParts.values()].map(({ id, name, el, shown }) => ({ id, name, el, shown: !shown || !!shown() })); },
      /** A key pressed elsewhere in the page, done as if the watch had the focus. */
      key: (ev) => onKey(ev, true),
      /** The page's frame (options.frame) has changed: the watch is framed in it anew. */
      reframe: () => { if (!disposed && (resize() || reframe()) && ready && !raf) redraw(); },   // the size first: the page may hear of a new window before the stage does
      get night() { return isNight(); },
      setNight, setLight,
      /** How the rotor stands: { way: 'free', 'clear', 'hidden' or the degrees it was turned to, hides: it can be taken off, seen: the watch is seen from behind }, or null. */
      get rotor() { return rotor ? { way: rotorNow(), hides: rotor.hides, seen: behind() } : null; },
      setRotor,
      get wrist() { return worn ? { on: true, mm: wrist.mm, stop: home.name, ...wrist.report } : null; },
      setWrist,
      setWristLook,
      /** The watch taken apart (setParts): { way, amount (how far, 0 to 1), named }, or null while it is whole. */
      get parts() { return taken ? taken.report : null; },
      /** Whether the watch showing comes with its parts, so that it can be taken apart. */
      get apart() { return !!(current && current.apart); },
      setParts,
      takeApart: (amount, instant) => { if (taken) taken.take(amount, instant); },
      /** The movement behind a glass back, which is drawn a moment after the first picture (kit/later.js). whole: it is in the watch. ready: a promise,
       *  kept with true once it has been drawn (false: that watch went first); it comes while the loop runs. hurry(ms): gives it that much of each
       *  frame from now on, for a motion of the watch that hides its coming, and returns ready. now(): all of it at once, with a picture.
       *  seen: the watch is seen from behind, whatever back it has. */
      movement: { get whole() { return !later.waiting; }, get seen() { return behind(); }, get ready() { return later.ready; }, hurry: later.hurry, now() { if (later.waiting) { later.finish(); if (!raf) redraw(); } } },
      get light() { return classic ? 'classic' : realRoom ? 'real' : 'case'; },
      get glare() { return display.glareOn; },
      /** The parts of the sharper look that are drawn now; null when it was not asked for. */
      get look() { return sharp ? sharp.parts : null; },
      get baked() { return baked ? baked.report : null; },
      quality: quality.id,
      get strap() { return current && current.strap ? current.strap() : null; },
      setStrap: (id) => setStrap(id).catch((err) => { broken(err); throw err; }),
      get model() { return current && current.model ? current.model() : null; },
      get options() { return current ? current.options : null; },
      get first() { return current && current.options ? current.options.firstOf(current.about.id).ref : null; },
      setModel: (ref) => setModel(ref).catch((err) => { broken(err); throw err; }),
      show,
      dispose,
    };
  } catch (err) {
    // Whatever threw, a context that is gone is why (three.js then fails in ways of its own). The page says what each code means.
    if (renderer && err && !err.code3d && renderer.getContext().isContextLost()) err.code3d = 'W2';
    if (renderer && err) err.detail3d = { ...err.detail3d, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, canvas: `${canvas.width}x${canvas.height}` };
    dispose();
    throw err;
  }
}
