// On the wrist: the watch at its true size on an arm, in a room (docs/watch3d-wrist-view.md). The stage fetches this file
// the first time the view is asked for, and makes one of these. It owns
//   - the arm (wrist-arm.js, or for the feminine one wrist-woman.js as well) and its skin, with the soft shadow the watch lays on it;
//   - the fit: the watch's bracelet or strap laid round this wrist (wrist-fit.js), and put back as it was on leaving;
//   - the room (wrist-room.js, or wrist-kyoto.js): drawn small, put out of focus and laid behind the watch, and mirrored by its steel;
//   - the open hand (wrist-open.js, wrist-held.js, wrist-palm.js) of the two stops where the watch is off the wrist and lies in it;
//   - the hand round a cup of latte, and the cup (wrist-latte.js), in the scene that has one;
//   - what the arm wears (wrist-shirt.js, fetched when it wears something), and how far its cuff goes over the watch (wrist-over.js);
//   - the camera stops, and the controls: the stops over the picture; which arm, the wrist's size, the skin's tone and the
//     wedding band (wrist-look.js) in a group the stage puts among its own.
// Nothing of a watch is scaled, and a watch needs to do nothing for it, unless its case is very short (userData.caseEnd, in measure()).
import * as THREE from '../vendor/three.module.js';
import { rng } from './geo.js';
import { goesBy } from './env.js';
import { join } from './load.js';
import { GIRTH, sectionOf, radiusOf, innerLine, outline, pitchOf, wrap, layers, settles, topOf } from './wrist-fit.js';
import { MAP, MAN, makeArm } from './wrist-arm.js';
import { ARMS, TONES, BANDS, WEARS, STYLES, CUFFS, HAIR, hairOf, hairSaid, lookOf, SCENE_KEEP, clampMm, armEqual, randomArm, saveArm, forgetArm, rerollVisitArm, keepVisitArm, handSetHair, switchedHair, initialArm } from './wrist-look.js';
import { makeBulk } from './wrist-over.js';
import { makeRoom } from './wrist-room.js';
import { ringMetal } from './wrist-ring.js';
import * as KYOTO from './wrist-kyoto.js';
import * as STUDIO from './wrist-studio.js';
import { makeGarden } from './wrist-garden.js';
import { makeOffice } from './wrist-office.js';
import { makeLightPanel } from './light-panel.js';
import { makeDome } from './dome.js';
import { LIGHTS, NIGHT, FIRST as PLAIN, lightOf, inWords, resolve, warmth, brighter, lumeAfter, makeEye } from './wrist-light.js';
import { open as opened, palmMap, PALM } from './wrist-open.js';
import { layIn, LIES, SHEET } from './wrist-palm.js';
import { openAhead, gripAhead, plainAhead, PALM_SEED, SKIN_SEED, HAIR_SEED } from './wrist-ahead.js';
import { atOnce, between } from './work.js';
import * as LATTE from './wrist-latte.js';
import { coilsOf, freePath, relay, wornPath } from './coil.js';

const D = Math.PI / 180;
const FAR = 520;                                 // how far off the camera may go

// How the arm is held at each stop: tipped towards the wearer, slanting away from him, and the hand a little higher than
// the elbow. dir is the way to the camera and target what it looks at, in the watch's axes; up is what is up in the picture
// (the room's, unless given). tall is the lens up and down, wide the least it takes in across, both as the half-angle's
// tangent: a narrow frame gets a wider lens, not a camera further off, so the watch keeps its share of the width.
// The wearer's stop is a photograph its owner took of his own wrist: the eye 34 cm off, 13 degrees round to 6 o'clock and
// 11 to the elbow (worked out from the marks on the dial), with the watch a fifth of the picture's width.
const HELD = { tip: 32, slant: 19.3, lift: -2 }, EYE = [-0.27, -0.248, 0.93], FLAT = { tip: 0, slant: 0, lift: 0 };
const STOPS = {
  wearer: { ...HELD, name: 'Wearer', dir: EYE, dist: 338, target: [25, 9, 8.5], tall: 0.208, wide: 0.269 },
  far: { ...HELD, name: 'Room', dir: [-0.36, -0.42, 0.833], dist: 510, target: [-125, 58, 0], tall: 0.43, wide: 0.54, short: { target: [-168, 66, 0], tall: 0.47, wide: 0.59 } },
  above: { ...FLAT, name: 'Above', dir: [0, 0, 1], up: [0, 1, 0], dist: 320, target: [0, 0, 0], tall: 0.364, wide: 0.313 },
  side: { ...FLAT, name: 'Side', dir: [0, -1, 0.09], up: [0, 0, 1], dist: 300, target: [0, 0, -4], tall: 0.364, wide: 0.313 },
  // From the hand's side and low, to look in under a cuff.
  cuff: { ...FLAT, name: 'Cuff', dir: [0.66, -0.6, 0.46], up: [0, 0, 1], dist: 290, target: [-6, 0, 1], tall: 0.25, wide: 0.27 },
  // Off the wrist, in the open hand: held out in front, the fingers to the right and a little away, the palm tipped towards whoever holds it.
  // eye is the way to the camera in the room's axes. In the second the watch is turned over, so all the rest is turned round it.
  hand: { tip: 24, slant: 17, lift: 0, name: 'In hand', eye: [0.02, -0.5, 0.86], dist: 380, target: [5, 13, 0], tall: 0.24, wide: 0.258, lies: LIES.hand },
  handback: { tip: 24, slant: 17, lift: 0, over: true, name: 'Case back', eye: [0.02, -0.5, 0.86], dist: 380, target: [-5, 13, 0], tall: 0.24, wide: 0.258, lies: LIES.handback },
};
export const NAMES = Object.keys(STOPS);
// Zoomed in all the way the dial's middle is the frame's, seen through this lens, and the dial fills FILLS of the frame's shorter side.
const CLOSE = { tall: 0.208, wide: 0.269 }, FILLS = 0.92;

/** The rooms, by the word the address has for each (?scene=). The first is the one the view opens in. lights: which of wrist-light.js there are in it;
 *  own: the two of them that are its day and its evening, the first the one it opens in, the second what an evening in another scene becomes here; lit: what is different about one of them here, such as which way the sun comes in. */
const ALL = ['day', 'dusk', 'desk', 'office', 'window', 'sun', 'overcast', 'shade', 'golden', 'blue', 'moon', 'dark', 'street', 'candle'];
const COFFEE = { own: ['day', 'dusk'],
    lights: ['day', 'dusk', 'window', 'overcast', 'golden', 'blue', 'moon', 'dark', 'desk', 'candle'], lit: { day: { sun: [48, -62], key: [1.45, 0xfff7ea, 3.5, 1], lens: 22, pane: [25, 19, 6], rim: { at: [40, 120], share: 0.14, color: 0xffd9ae }, back: { at: [-9, 82], share: 0.10, color: 0xffcf96 }, mirror: 1.4, room: { day: [0.50, 0.49, 0.48], dusk: [0, 0, 0], sun: 1.4 } }, dusk: { sun: [48, -50], key: [1.38, 0xffebc6, 3.5, 1], lens: 12, pane: [12, 0, 8], hung: 1.5, rim: { at: [21, 109], share: 0.10, color: 0xffd9b0 }, mirror: 1.8, room: { day: [0, 0, 0], dusk: [1.10, 1.26, 1.42], sun: 0 } }, window: { pane: [50, 42, 3] }, overcast: { sun: [48, -62], key: [0.34, 0xf3f7ff, 6, 0.5], lens: 22, pane: [25, 19, 3.5] }, golden: { room: { day: [0.60, 0.51, 0.385], dusk: [0.7, 0.66, 0.62], sun: 0 } }, blue: { sun: [48, -62], lens: 22, pane: [25, 19, 0.6] }, moon: { sun: [50, -60] }, dark: { sun: [48, -62] }, desk: { pane: [8, 0, 12], hung: 0.6 }, candle: { pane: [3, 0, 14], hung: 0.5 } } };
export const SCENES = {
  kyoto: { name: 'Kyoto coffee shop', said: 'Coffee shop', make: KYOTO.makeKyoto, ...COFFEE },
  // There too, with the cup in the hand that wears the watch (wrist-latte.js): cup says so, and stops has the camera's stops for it.
  latte: { name: 'Latte in hand', said: 'Latte', make: KYOTO.makeTable, ...COFFEE, cup: true, stops: LATTE.STOPS },
  beach: { name: 'Beach home', said: 'Beach home', make: makeRoom,
    own: ['day', 'dusk'],
    lights: ['day', 'dusk', 'sun', 'window', 'overcast', 'golden', 'blue', 'moon', 'dark', 'desk', 'candle'], lit: { day: { sun: [48, -62], key: [1.65, 0xfffaf2, 3, 1], lens: 22, pane: [25, 19, 7], rim: { at: [-20, 150], share: 0.20, color: 0xffe9cf }, back: { at: [40, 100], share: 0.10, color: 0xffffff }, mirror: 1.35, room: { day: [0.54, 0.54, 0.535], dusk: [0, 0, 0], sun: 1.5 } }, dusk: { sun: [48, -48], key: [1.38, 0xffebc6, 3.5, 1], lens: 12, pane: [12, 0, 8], hung: 1.5, rim: { at: [21, 109], share: 0.10, color: 0xffd9b0 }, mirror: 1.8, room: { day: [0, 0, 0], dusk: [1.12, 1.27, 1.30], sun: 0 } }, sun: { sun: [37, -141] }, window: { pane: [50, 42, 3] }, overcast: { sun: [48, -62], key: [0.34, 0xf3f7ff, 6, 0.5], lens: 22, pane: [25, 19, 3.5] }, blue: { sun: [48, -62], lens: 22, pane: [25, 19, 0.6] }, moon: { sun: [37, -141] }, dark: { sun: [48, -62] }, desk: { pane: [8, 0, 12], hung: 0.6 }, candle: { pane: [3, 0, 14], hung: 0.5 } } },
  studio: { name: 'Studio, charcoal', said: 'Studio', word: 'Studio', make: () => STUDIO.makeStudio('charcoal'), own: ['day', 'dusk'], lights: ALL },
  stone: { name: 'Studio, stone', said: 'Pale studio', word: 'Stone', make: () => STUDIO.makeStudio('stone'), own: ['day', 'dusk'], lights: ALL },
  garden: { name: 'Garden path', said: 'Garden', make: makeGarden, own: ['sun', 'blue'],
    lights: ['sun', 'overcast', 'shade', 'golden', 'blue', 'moon', 'dark', 'street'], lit: { shade: { beyond: [2.1, 2.0, 1.75] }, blue: { lamps: 0.55, open: { zen: [0.050, 0.092, 0.185], hor: [0.125, 0.172, 0.262], ground: [0.036, 0.043, 0.060], glow: [0.10, 0.062, 0.046, 10] } }, street: { lamps: 1 } } },
  office: { name: 'Office', said: 'Office', make: makeOffice, own: ['office', 'desk'],
    lights: ['office', 'window', 'desk', 'blue', 'moon', 'dark'], lit: { office: { beyond: [1.75, 1.95, 2.15], lamps: 0.75 }, window: { beyond: [2.9, 3.1, 3.3], lamps: 0.55 }, desk: { beyond: [0.020, 0.026, 0.044], lamps: 0.42 }, blue: { beyond: [0.20, 0.27, 0.42], lamps: 0.16 }, moon: { sun: [36, -78], beyond: [0.050, 0.060, 0.082] }, dark: { beyond: [0.0016, 0.0019, 0.0027] } } },
};
export const sceneOf = (asked, now = 'kyoto') => (asked && Object.prototype.hasOwnProperty.call(SCENES, asked.scene) ? asked.scene : now);

// A window is a wide lamp: what the watch shades, on skin and on cloth, has an edge some millimetres soft.
const SHADOW = `#include <shadowmap_pars_fragment>
          #if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF )
            // a window is a wide lamp: the watch's shadow on the skin has an edge some millimetres soft
            float held_ = 1.0, tight = 1.0;      // how much of the first lamp's light arrives, for what comes after three's own sums; how much of its width the edge has here
            float wideShadow( sampler2DShadow map, vec2 size, float strength, float bias, float radius, vec4 at ) {
              at.xyz /= at.w; at.z += bias; if ( at.z > 1.0 || at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0 ) return 1.0;
              float s = 0.0, phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2, wide = radius * mix( 0.0028, 0.0045, smoothstep( 2.0, 3.0, radius ) ) * tight;      // a hard lamp's edge on skin and cloth stays sharp: the 2 it has is what the low sun needs on the dial, where a finer edge shows the map's steps
              for ( int i = 0; i < 18; i ++ ) s += texture( map, vec3( at.xy + vogelDiskSample( i, 18, phi ) * wide, at.z ) );
              vec2 end_ = smoothstep( 0.5, 0.42, abs( at.xy - 0.5 ) ); return held_ = mix( 1.0, s / 18.0, strength * end_.x * end_.y );
            }
            #define getShadow wideShadow
            #define HELD
          #endif`;

/** ask: { stop(name), size(mm), look({ scene, arm, skin or ring }), arm(action, next?) }, called for a press; fine: 1, or less for a coarser sleeve; look: the scene, and the arm, tone and band asked for (wrist-look.js); mm: wrist size from the address, if any; early: what soonOn() gave, if the page opened on the wrist; caseRoom: a side of the display case's map, 512 but on a phone (env.js says why it matters here). */
export function makeWrist({ renderer, scene, camera, container, ask, look: asked, mm: mmAsked = null, fine = 1, shell = null, addSceneSection = null, addWristSection = null, frozen = false, early = null, caseRoom = 512 }) {
  let on = false, stop = 'wearer';
  let arm = null, made = null, is = '', woman = null, wardrobe = null, sleeve = null, room = null,   // made: what makeArm gave for the arm that is there, is: which one; woman and wardrobe: wrist-woman.js and wrist-shirt.js, once wanted; sleeve: what is worn
     fitted = [], worn = null, press = null, girths = null, held = null;
  // Two arms take turns: the one that wears the watch and the one it lies in. Whichever is not there is kept in `other`.
  let grips = false, cup = null, kept = null;                  // grips: the hand is round a cup, and the cup; kept: the arm that wears the watch with its hand the other way, once both were wanted
  let holds = false, other = null, mesh = null, lain = null;   // holds: the open hand is there; mesh: its corners before anything lay in it; lain: what layIn() did
  const maps = {};                         // 'stop's pose|dusk' -> the room as a map
  const from = new THREE.Quaternion(), to = new THREE.Quaternion(), pose = new THREE.Quaternion();
  // The Room stop with a short sleeve looks further up the arm and wider, or the sleeve would be out of the picture.
  const stopOf = (n) => { const own = SCENES[look.scene].stops; return own && own[n] ? { ...STOPS[n], ...own[n] } : STOPS[n]; };
  const framed = (n) => { const s = stopOf(n); return n === 'far' && STYLES[look.shirt].short ? { ...s, ...s.short } : s; };
  let tall = STOPS.wearer.tall, wide = STOPS.wearer.wide, lens0 = [tall, wide];   // the lens now, and what it was when the last move began
  // The zoom (see zoomed()): how far out it is, 1 at the stop's own distance to 0 at the closest; the camera's distance when last seen,
  // or 0; the frame's width for its height; the dial's middle and half its width.
  let out = 1, stood = 0, shape = 1;
  const dial = { at: new THREE.Vector3(0, 0, 6), r: 17 }, behindDial = { at: new THREE.Vector3(0, 0, -2), r: 17 }, aimed = () => (STOPS[stop].over ? behindDial : dial);   // what a zoom goes to: turned over, the back's middle
  // Where the camera would be if the arm were not in its way (want: from which side, wish: how far off), from which side it is, and
  // how far it has been turned since the last zoom.
  const want = new THREE.Vector3(), got = new THREE.Vector3(), cur = new THREE.Vector3(); let wish = 0, swung = 0;
  const sat = new THREE.Vector3(); let zooming = false;   // where it was before this step, and whether the step is a zoom
  let hair = null, grown = null, watchFrom = -21;      // grown: of this arm, the hairs worked out so far, and what they were made for; watchFrom: where the watch worn begins, from the elbow's side, mm
  let felt = null, under = null;                       // felt: the watch worn as a cuff feels it; under: what became of the cuff that was to go over it
  const init = initialArm(asked, mmAsked);
  let saved = init.saved, armSource = init.source, saveErr = false;
  const startScene = firstScene(asked);
  let look = { ...init.look, scene: startScene, ...lightOf(asked, PLAIN, SCENES[startScene]) };
  look.words = inWords(look);
  const visitMm = { m: ARMS.m.home, f: ARMS.f.home }; visitMm[look.arm] = init.mm;
  let mm = init.mm;
  const currentArm = () => ({ ...look, mm });

  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3(), q = new THREE.Quaternion();
  const OVER = new THREE.Quaternion(0, 1, 0, 0), poseOf = (s) => { const p = heldOut(s); return STOPS[s].over ? p.premultiply(OVER) : p; };
  const heldOut = (s) => new THREE.Quaternion().setFromAxisAngle(Z, stopOf(s).slant * D).multiply(q.setFromAxisAngle(Y, -stopOf(s).lift * D)).multiply(q.setFromAxisAngle(X, stopOf(s).tip * D)).invert();
  const viewOf = (n) => {
    const s = framed(n), p = poseOf(n), way = (a) => new THREE.Vector3(...a).applyQuaternion(p).toArray();
    return { dir: s.dir || way(s.eye), up: s.up || way([0, 0, 1]), dist: s.dist, target: s.target };
  };
  const views = Object.fromEntries(NAMES.map((n) => [n, viewOf(n)]));

  /** The stops' places, which go with the scene, and the Room stop's with the sleeve. */
  function frame() { for (const n of NAMES) Object.assign(views[n], viewOf(n)); }
  frame();

  // ---- The fit --------------------------------------------------------------------------------------------------------
  const shown = (o) => o.isMesh && o.geometry && o.geometry.getAttribute('position') && o.name !== 'glints';
  const M = new THREE.Matrix4(), one = new THREE.Matrix4();
  // Soft cushions under a strap (its shape has `give`: the way from each corner to where it is when pressed quite flat) lie pressed
  // under the wrist, down to this share of their height.
  const PRESSED = 0.25;
  /** Calls fn(x, y, z, vertex, copy) for every corner of a mesh, in the watch's axes, its cushions pressed. from, to: only for those, counted on through its copies. */
  function corners(o, fn, from = 0, to = Infinity) {
    const p = o.geometry.getAttribute('position'), w = o.geometry.getAttribute('give'), n = o.isInstancedMesh ? o.count : 1, per = p.count;
    for (let c = Math.floor(from / (per || 1)); c < n && c * per < to; c++) {
      M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(c, one); M.multiply(one); }
      const e = M.elements;
      for (let i = Math.max(0, from - c * per), end = Math.min(per, to - c * per); i < end; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (w) { x += w.getX(i) * (1 - PRESSED); y += w.getY(i) * (1 - PRESSED); z += w.getZ(i) * (1 - PRESSED); }
        fn(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], i, c);
      }
    }
  }
  /** The same as a generator that can be left after every few thousand. */
  function* turns(o, fn) { const n = o.geometry.getAttribute('position').count * (o.isInstancedMesh ? o.count : 1), MANY = 4000; let from = 0; do { corners(o, fn, from, from + MANY); yield; } while ((from += MANY) < n); }
  const BINS = 90;
  /** What the fit needs to know of a watch, taken from its finished shape: the lowest point of the head, how far out its lugs
   *  reach, and the inside line of its bracelet on each side. */
  /** The dial's middle, on the axis of the hands, and half its width: from the widest of the parts named for the dial. */
  function findDial(group) {
    dial.at.set(0, 0, 6); dial.r = 17; let most = 0;
    group.traverse((o) => {
      let q = o; while (q && q !== group && !/^dial/i.test(q.name)) q = q.parent;
      if (!q || q === group || !shown(o)) return;
      let r = 0, low = Infinity, high = -Infinity;
      corners(o, (x, y, z) => { r = Math.max(r, Math.abs(x), Math.abs(y)); low = Math.min(low, z); high = Math.max(high, z); });
      if (r > most && r < 30) { most = r; dial.r = r; dial.at.z = (low + high) / 2; }
    });
  }
  function measure(group, strap) {
    group.updateMatrixWorld(true); findDial(group);
    const meshes = [], coils = new Set(coilsOf(group)); let back = 0, rim = 0, lug = 18;      // lug: where the case ends, from the dial's middle
    group.traverse((o) => {
      if (!shown(o)) return;
      if (o.userData.caseEnd > 0) lug = Math.min(lug, o.userData.caseEnd);      // a shorter case says so itself (docs/watch3d-wrist-view.md)
      const b = { o, x: 0, y0: Infinity, y1: 0, z0: Infinity, z1: -Infinity };
      corners(o, (x, y, z) => {
        const u = Math.abs(y); b.x = Math.max(b.x, Math.abs(x)); b.y0 = Math.min(b.y0, u); b.y1 = Math.max(b.y1, u); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z);
        if (u < 14 && z > -6 && !coils.has(o)) { if (Math.abs(x) < 14) back = Math.min(back, z); else if (Math.abs(x) < 26) rim = Math.min(rim, z); }
      });
      b.head = b.z0 > -9 && b.y0 < 12;   // it is over the middle and never goes down the wrist
      meshes.push(b);
    });
    for (const b of meshes) if (b.head) lug = Math.max(lug, b.y1);
    lug = Math.min(lug, 27);
    const mid = back - 24, near = [new Array(BINS).fill(Infinity), new Array(BINS).fill(Infinity)];
    const mark = (x, y, z) => {
      if (Math.abs(x) > 9) return;
      const side = y < 0 ? 0 : 1, i = Math.min(BINS - 1, Math.floor(Math.atan2(Math.abs(y), z - mid) / Math.PI * BINS));
      near[side][i] = Math.min(near[side][i], Math.hypot(y, z - mid));
    };
    for (const b of meshes) {
      for (const q of b.o.userData.inside || []) { v.set(...q).applyMatrix4(b.o.matrixWorld); mark(v.x, v.y, v.z); }      // a wide face with no corner near its middle: where it lies there (docs/watch3d-wrist-view.md)
      const p = [], along = !b.head && !b.o.isInstancedMesh && (strap || b.o.geometry.getAttribute('position').count < 600);
      corners(b.o, (x, y, z) => { mark(x, y, z); if (along) p.push(x, y, z); });
      // A plate of a clasp may have corners at its ends only: its long edges are followed too, and all of them where a strap has
      // to lie on such a plate.
      if (along) faces(b.o.geometry, (t) => {
        for (let i = 0; i < 3; i++) {
          const a = 3 * t[i], c = 3 * t[(i + 1) % 3], dx = p[c] - p[a], dy = p[c + 1] - p[a + 1], dz = p[c + 2] - p[a + 2], steps = Math.ceil(Math.hypot(dy, dz));
          for (let k = 1; k < steps; k++) mark(p[a] + dx * k / steps, p[a + 1] + dy * k / steps, p[a + 2] + dz * k / steps);
        }
      });
    }
    back = Math.min(back, rim + 0.03);      // a crown or a case's edge that hangs lower than the back carries the watch too
    return { meshes, back, lug, lines: near.map(n => innerLine(n, mid)) };
  }
  /** Which piece each corner of a shape belongs to: pieces are what its triangles hold together (one link's top, one screw). */
  function piecesOf(g) {
    const p = g.getAttribute('position'), n = p.count, up = new Int32Array(n), seen = new Map(), used = new Uint8Array(n), ix = g.index, t = ix ? ix.count : n;
    const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < n; i++) {
      const k = `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`, w = seen.get(k);
      if (w === undefined) { seen.set(k, i); up[i] = i; } else up[i] = w;
    }
    for (let i = 0; i < t; i += 3) {
      const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; used[a] = used[b] = used[c] = 1;
      up[root(a)] = root(b); up[root(c)] = root(b);
    }
    const of = new Int32Array(n).fill(-1), number = new Map();
    for (let i = 0; i < n; i++) { if (!used[i]) continue; const r = root(i); if (!number.has(r)) number.set(r, number.size); of[i] = number.get(r); }
    return { of, count: number.size };
  }
  /** Where one mesh of the band ends and another goes on: [piece, piece, mm of edge they share]. A link of two finishes is two such pieces or more.
   *  kept: the band's meshes that belong to the case and never move; all of them are the one piece CASE. */
  const CASE = { case: true };
  function* meeting(moving, kept) {
    const parts = [...moving, ...kept.map(o => ({ o, of: new Int32Array(o.geometry.getAttribute('position').count), pieces: o.isInstancedMesh ? new Array(o.count).fill(CASE) : [CASE] }))];
    // Corners at one place, to 1/200 mm as in tools/watch3d-seams.mjs, get one number; `two`: more than one piece has a corner there. Only an edge between two such places can be shared.
    const places = new Map(), first = [], two = [], numbers = []; for (const b of parts) {
      const n = b.o.geometry.getAttribute('position').count, many = b.o.isInstancedMesh, of = new Int32Array(n * (many ? b.o.count : 1)).fill(-1), at = new Float32Array(3 * of.length);
      yield* turns(b.o, (x, y, z, i, c) => {
        const j = many ? c * n + i : i, k = many ? c : b.of[i]; at[3 * j] = x; at[3 * j + 1] = y; at[3 * j + 2] = z; if (k < 0) return;
        const key = ((Math.round(x * 200) + 65536) * 131072 + Math.round(y * 200) + 65536) * 131072 + Math.round(z * 200) + 65536, q = b.pieces[k];
        let w = places.get(key); if (w === undefined) { w = first.length; places.set(key, w); first.push(q); two.push(false); } else if (first[w] !== q) two[w] = true; of[j] = w;
      });
      numbers.push({ b, n, many, of, at });
    }
    const edges = new Map(), pairs = new Map();
    for (const { b, n, many, of, at } of numbers) for (let c = 0, all = b.o.geometry.index ? b.o.geometry.index.count : n, MANY = 9000, done = 0; c < of.length / n; c++) for (let from = 0; from < all; from += MANY) { faces(b.o.geometry, (t) => {
      const q = b.pieces[many ? c : b.of[t[0]]];
      for (let j = 0; j < 3; j++) {
        const i = t[j] + c * n, k = t[(j + 1) % 3] + c * n, v = of[i], w = of[k]; if (v === w || !two[v] || !two[w]) continue;
        const id = Math.min(v, w) * first.length + Math.max(v, w); let e = edges.get(id); if (!e) edges.set(id, e = { long: Math.hypot(at[3 * i] - at[3 * k], at[3 * i + 1] - at[3 * k + 1], at[3 * i + 2] - at[3 * k + 2]), on: [] }); e.on.push(q);
      }
    }, from, from + MANY); if ((done += Math.min(MANY, all - from)) >= MANY) { done = 0; yield; } }
    // an edge with one face of each of two pieces: both are open there, and each closes the other
    for (const { long, on: [p, q, more] } of edges.values()) { if (!q || more || p === q) continue; if (!pairs.has(p)) pairs.set(p, new Map()); const m = pairs.get(p).has(q) || !pairs.has(q) || !pairs.get(q).has(p) ? pairs.get(p) : pairs.get(q), k = m === pairs.get(p) ? q : p; m.set(k, (m.get(k) || 0) + long); }
    return [...pairs].flatMap(([p, m]) => [...m].map(([q, long]) => [p, q, long])).sort((a, b) => b[2] - a[2]);
  }
  /** Gives each piece its `body`: the link it is a part of, as { u, long, of: its pieces, tied: it goes on in a part of the case }. All of a link goes
   *  where its body goes, or it opens at the edge between two finishes and one looks through it. most: no body is longer; a strip of shade that runs
   *  on under the next link does not tie the two together. A generator, as what it asks is. */
  function* embody(parts, kept, has, most, apart) {
    // Within the case the loop may turn back on itself, and a place there can count as far behind the lug: 10 mm is as far as an end piece goes.
    const body = (u0, u1, of, tied) => { const b = { u0, u1, u: (u0 + u1) / 2, long: u1 - u0, of, tied }; for (const q of of) q.body = b; return b; }, within = (u) => Math.max(-10, Math.min(has + 10, u));
    for (const b of parts) for (const q of b.pieces) if (q.n) body(within(q.u0), within(q.u1), [q], false);
    for (const [p, q] of yield* meeting(parts, kept)) {
      if (p === CASE || q === CASE) { (p === CASE ? q : p).body.tied = true; continue; }
      const a = p.body, b = q.body, u0 = Math.min(a.u0, b.u0), u1 = Math.max(a.u1, b.u1);
      if (a !== b && u1 - u0 <= most && apart(p) === apart(q)) body(u0, u1, [...a.of, ...b.of], a.tied || b.tied);
    }
  }
  /** Makes the copies of a link straight. A bracelet narrows on its way to the clasp, and a copied link would narrow again and again: a
   *  saw's edge. Links that are added on a real one are as wide as the bracelet is there, so each copy gets the width of its link's own
   *  end towards the clasp. copied: the pieces copied on one side, `copies` times; way: 1 where u grows towards the clasp, else -1. Each
   *  gets `even`: for a corner of copy c (0: the piece itself), how much less x now grows along the link there, how far the corner is
   *  moved, and the link's direction. A link that is a wedge itself, with the next one as wide again, stays one. */
  function straighten(copied, all, W, pitch, way, copies) {
    const seen = (q) => (q.seen ||= outline((fn) => q.part.each(q, fn), W.locate)), LESS = 0.02;
    const on = (o, y, z) => (y - o.y) * o.ty + (z - o.z) * o.tz, edge = (o, k, w) => o.edges[k][0] + o.edges[k][1] * w, start = (o, k) => edge(o, k, -way * o.long * 0.35);
    const links = copied.filter(q => q.long > pitch * 0.6 && q.long < pitch * 1.7 && !q.part.o.isInstancedMesh).map((q) => {
      // the same piece of the next link and of the one before: they tell whether the bracelet narrows here
      const miss = (r) => Math.abs(r.x0 - q.x0) + Math.abs(r.x1 - q.x1);
      const [next, last] = [way, -way].map(w => all.filter(r => r.part === q.part && r.off !== null && Math.abs(r.u - q.u - w * pitch) < pitch * 0.2 && Math.abs(r.long / q.long - 1) < 0.3 && miss(r) < 4).sort((a, b) => miss(a) - miss(b))[0]).map(r => r && seen(r));
      const o = seen(q), whole = pitch * o.long / q.long;
      const lean = o.edges.map(([, s], k) => {
        const by = way * s * whole, step = next ? start(next, k) - start(o, k) : last ? start(o, k) - start(last, k) : 0;
        return Math.abs(by) > LESS && step * by > 0 && Math.abs(step) > 0.35 * Math.abs(by);
      });
      // as wide as it is at its end towards the clasp, or as the next link begins, where the narrowing stops within this one
      const end = way * whole / 2, goal = [-1, 1].map((s, k) => { const a = edge(o, k, end), b = next ? edge(next, k, -end) : a; return s * (b - a) > 0 && Math.abs(b - a) < Math.abs(o.edges[k][1] * whole) ? b : a; });
      return { q, o, next, last, lean, goal, end };
    });
    if (!links.some(l => l.lean[0] || l.lean[1])) return;
    const NONE = [0, 0, 0, 0], leans = links.filter(l => l.lean[0] || l.lean[1]), lead = new Map();
    // the finishes of one link are moved alike, by the largest of them: each by its own outline, they would part
    for (const l of links) if (l.q.body.of.length > 1) { const k = lead.get(l.q.body); if (!k || l.q.size * l.q.long > k.q.size * k.q.long) lead.set(l.q.body, l); }
    for (const piece of copied) {
      const led = lead.get(piece.body), q = led ? led.q : piece;
      let own = links.filter(l => l.q === q), on_it = links;
      // a wedge that lies under a link as wide as itself is part of that link, and goes with it as its screws do
      const over = own.length && !leans.includes(own[0]) ? leans.filter(l => Math.abs(l.q.x0 - q.x0) < 0.5 && Math.abs(l.q.x1 - q.x1) < 0.5 && Math.abs(l.q.u - q.u) < pitch * 0.5) : [];
      if (over.length) { own = []; on_it = over; }
      piece.even = (x, y, z, c) => {
        if (own.length && !c) return NONE;
        // The link this corner is on: its own, or for a screw or a pin the nearest one, which can be the next or the last but one.
        let least = Infinity, l, o, w, past, a, b;
        for (const k of own.length ? own : on_it) {
          let on_ = k.o, w_ = on(k.o, y, z), past_ = own.length ? 0 : way * (w_ - k.end) > 0 ? 1 : way * (w_ + k.end) < 0 ? -1 : 0;
          if (past_) { on_ = past_ > 0 ? k.next : k.last; if (on_) w_ = on(on_, y, z); else { on_ = k.o; past_ = 0; } }
          const a_ = edge(on_, 0, w_), b_ = edge(on_, 1, w_), d = Math.max(a_ - x, x - b_, 0);
          if (d < least) { least = d; l = k; o = on_; w = w_; past = past_; a = a_; b = b_; }
        }
        // and the one its copy comes to lie on: a straight one, or the first or the last of them, which stay as they are
        if (past > 0 ? c === copies : !c) return NONE;
        const first = past < 0 && c === 1, to = [a, b].map((e, k) => (l.lean[k] ? (first ? edge(l.o, k, w) : l.goal[k]) - e : 0)), less = l.lean.map((yes, k) => (yes ? o.edges[k][1] - (first ? l.o.edges[k][1] : 0) : 0));
        const t = b > a ? Math.max(0, Math.min(1, (x - a) / (b - a))) : 0.5, mix = (e) => e[0] + (e[1] - e[0]) * t;
        return [mix(less), mix(to), o.ty, o.tz];
      };
    }
  }
  /** The stretch [from, to] of links to copy or take out, moved a little where it must be so that it holds as many of the outer links as
   *  of the middle ones. Links lie a little closer together or further apart than the pitch, which is a mean: a stretch that begins just
   *  before one outer link can end just after the next, and one pair too many would go. list: the pieces of this half; at(q): how far
   *  one is from its lug; n: the links put on, or (below nought) taken off. */
  function whole([from, to], list, at, pitch, n) {
    if (!n) return [from, to];
    const k = Math.max(1, -n), near = new Map(), pairs = [];
    for (const q of list) if (q.long > 1) { if (!near.has(q.part)) near.set(q.part, []); near.get(q.part).push(q); }
    const next = (q) => {
      let best = null, least = pitch * 0.2;
      for (const r of near.get(q.part)) { const d = Math.abs(at(r) - at(q) - pitch) + (Math.abs(r.x0 - q.x0) + Math.abs(r.x1 - q.x1)) * 0.2; if (d < least && Math.abs(r.long / q.long - 1) < 0.3) { least = d; best = r; } }
      return best;
    };
    // each piece and the one like it k links on: the stretch must hold just one of the two
    for (const q of [...near.values()].flat()) { let r = q; for (let i = 0; i < k && r; i++) r = next(r); if (r) pairs.push([at(q), at(r), q.size * q.long]); }
    const wrong = (by) => { let w = 0; for (const [a, b, size] of pairs) if (a >= from + by ? b < to + by : b >= to + by) w += size; return w; };
    let best = 0, least = wrong(0);
    for (let i = 1; i <= 30 && least; i++) for (const by of [-i, i]) { const w = wrong(by * pitch / 100); if (w < least) { least = w; best = by * pitch / 100; } }
    return [from + best, to + best];
  }
  /** What is put on, taken off and slid along so that the bracelet is as long as this wrist is round. Each piece gets `off`, how
   *  far it slides, and `more`, the slides of its copies; off null: it is taken out. Returns what was done. */
  function lengthen(parts, W, lines, section, top, lug, kept) {
    const all = parts.flatMap(b => b.pieces), { has, sides } = W, short = W.needs - has;
    for (const q of all) { q.u = (q.u0 + q.u1) / 2; q.long = q.u1 - q.u0; q.size = q.x1 - q.x0 + 0.3; q.off = 0; q.more = []; q.body = q; }
    // What the watch calls its clasp or its buckle, by a group's name or by the mesh's own.
    const isClasp = (o) => { for (; o && o !== worn; o = o.parent) if (/clasp|buckle/i.test(o.name)) return true; return false; };
    // A strap sold in lengths (userData.cut), its two halves screwed to a clasp: another length each side of the clasp, which stays whole.
    if (parts.some(b => b.o.userData.cut)) {
      const own = all.filter(q => isClasp(q.part.o)), u0 = Math.min(...own.map(q => q.u0)), u1 = Math.max(...own.map(q => q.u1)), near = Math.max(8, u0 * 0.25);
      return { W, how: 'cut', links: 0, pitch: 0, loose: 0, drawn: W.ease([[near, u0 - 1], [u1 + 1, has - near]], 0) };
    }
    // A strap of two halves: the half from the lugs at 6 slides through the buckle, as it does from one hole to another.
    const body = all.filter(q => q.long > 25 && !isClasp(q.part.o)), six = body.filter(q => q.u1 > has - 10), twelve = body.filter(q => q.u0 < 10 && !six.includes(q));
    if (six.length && twelve.length) {
      const cell = 1.2, grid = new Map(), key = (y, z) => Math.round(y / cell) * 4096 + Math.round(z / cell);
      for (const q of [...twelve, ...six]) q.part.each(q, (x, y, z) => { const k = key(y, z), g = grid.get(k); const m = six.includes(q) ? 2 : 1; grid.set(k, (g || 0) | m); });
      // It slides as far as leaves its end in the buckle and clear of the lugs; what is then missing is spread over the strap.
      const tail = Math.min(...six.map(q => q.u0)), buckle = Math.max(...twelve.map(q => q.u1)), slide = Math.max(4 - tail, Math.min(buckle - 10 - tail, short));
      // The buckle is on the short half, and stays there; the long one runs through it, and climbs where the buckle is.
      const six6 = has - tail > buckle, long = six6 ? six : twelve, held_ = six6 ? 0 : slide, by = six6 ? slide : -slide;
      const line = (list) => { const p = []; for (const part of new Set(list.map(q => q.part))) part.along(list.filter(q => q.part === part), (y, z) => { const u = W.locate(y, z); p.push([u, W.height(y, z, u)]); }); return p; };
      const on = layers(line(long), line(six6 ? twelve : six), has, six6 ? 1 : 0), tip = on.rise(by);
      const first = (q) => q.part.o.name.split(',')[0], named = (list, q) => q.part.o.name && list.some(s => first(s) === first(q));
      let c0 = six6 ? buckle - 14 : tail - 8, c1 = six6 ? buckle + 8 : tail + 14;
      for (const q of all) {
        const mine = (yes) => { q.off = yes ? slide : 0; q.tip = yes === six6 ? tip : null; };
        if (body.includes(q)) { mine(six.includes(q)); continue; }
        if (isClasp(q.part.o)) { mine(!six6); c0 = Math.min(c0, q.u0 - 1); c1 = Math.max(c1, q.u1 + 1); continue; }
        if (q.u0 > has - 9) { mine(true); continue; }
        if (q.u1 < 9) { mine(false); continue; }
        // a loop goes round both halves: it is the short one's
        const at_ = on.low(q.u); let h0 = Infinity, h1 = -Infinity;
        if (at_ > 0.8) q.part.each(q, (x, y, z) => { const h = W.height(y, z, q.u); h0 = Math.min(h0, h); h1 = Math.max(h1, h); });
        if (h0 < at_ - 0.8 && h1 > at_ + 0.8) { mine(!six6); continue; }
        // small things on it (stitches, holes, edges) go with the half they lie on
        const same = named(six, q), other = named(twelve, q);
        if (same !== other) { mine(same); continue; }
        let on6 = 0, on12 = 0; q.part.each(q, (x, y, z) => { const g = grid.get(key(y, z)) || 0; if (g & 2) on6++; if (g & 1) on12++; });
        mine(q.long < 8 && (same || q.size < 6) && on6 > on12);
      }
      // A free end that lay under the short half and has slid out from there: the short half, and the clasp's blade on it, come down.
      const short_ = six6 ? twelve : six, still = (u, slid) => { const by = slid ? slide : 0; return (six6 ? u >= tail + by : u <= buckle - by) ? on.low(u) : Infinity; };
      const sunk = settles(line(short_), line(all.filter(q => !q.tip && !short_.includes(q))), still, has, (section.a + section.b) / 2);
      for (const q of all) q.sinks = q.tip ? null : sunk;      // a name of its own: in the open hand (wrist-palm.js) tip tells the long half from the short one
      return { W, how: 'strap', links: 0, pitch: 0, slid: slide, loose: 0, drawn: W.ease([[3, c0 + held_], [c1 + held_, has + slide - 3]], slide) };
    }
    const flip = all.map(q => ({ ...q, u: has - q.u })), end = has * 0.5 + 4;
    const right = pitchOf(all, 2, end), left = pitchOf(flip, 2, end);
    if (right && left && Math.abs(right.pitch / left.pitch - 1) < 0.1) {
      // Links. As many whole ones as bring it nearest; a link more and a little slack where it would else be drawn out too far.
      const pitch = (right.pitch + left.pitch) / 2, GIVE = 0.08;
      atOnce(embody(parts, kept, has, pitch * 1.7, q => isClasp(q.part.o)));
      // The clasp moves as one: a link whose middle lies under its lid is part of it, and is neither copied nor taken out.
      const lids = all.filter(q => q.long > pitch * 2.2 && q.long < has * 0.6 && q.size > 6 && q.u0 < has / 2 && q.u1 > has / 2);
      // A hidden clasp has no lid, or a short one: what the watch calls its clasp goes with it too.
      const inClasp = (o) => { for (; o; o = o.parent) if (o.name === 'clasp') return true; return false; };
      const own = all.filter(q => inClasp(q.part.o)), u0 = Math.min(...own.map(q => q.u0)), u1 = Math.max(...own.map(q => q.u1));
      if (u0 < has / 2 && u1 > has / 2 && u1 - u0 < has * 0.6 && !lids.some(q => q.long > (u1 - u0) / 2)) lids.push({ u0, u1 });
      const before = (last, lid) => { while (last > lid && last > pitch * 3) last -= pitch; return last; };
      right.last = before(right.last, Math.min(...lids.map(q => q.u0))); left.last = before(left.last, Math.min(...lids.map(q => has - q.u1)));
      const e12 = right.last + pitch / 2, e6 = left.last + pitch / 2;
      const room = (n) => Math.max(14, e12 - Math.min(sides[1], e12 - 8) + e6 - Math.min(sides[0], e6 - 8) + n * pitch);
      let n = Math.round(short / pitch), loose = 0;
      if (short - n * pitch > GIVE * room(n)) n++;
      if (short - n * pitch < -GIVE * room(n)) loose = n * pitch - short - GIVE * room(n);
      const n12 = right.last / pitch > left.last / pitch ? Math.floor(n / 2) : Math.ceil(n / 2), n6 = n - n12, sum = n * pitch;
      // The link that is copied is the last but one before the clasp; those taken out are the ones from there up.
      const cut = (e, k) => { const to_ = Math.max(e - pitch, pitch); return k >= 0 ? [to_ - pitch, to_] : [to_ + k * pitch, to_]; };
      const ours = (q, six) => (q.body.u >= has / 2) === six && q.body.long < pitch * 1.7;
      const [a0, a1] = whole(cut(e12, n12), all.filter(q => ours(q, false)), q => q.body.u, pitch, n12), [b0, b1] = whole(cut(e6, n6), all.filter(q => ours(q, true)), q => has - q.body.u, pitch, n6);
      for (const q of all) {
        const { u, long } = q.body, v = has - u;
        if (u < has / 2) {
          q.off = u >= a1 ? n12 * pitch : 0;
          if (long < pitch * 1.7 && u >= a0 && u < a1) { if (n12 < 0) q.off = null; else for (let i = 1; i <= n12; i++) q.more.push(i * pitch); }
        } else {
          q.off = v >= b1 ? sum - n6 * pitch : sum;
          if (long < pitch * 1.7 && v >= b0 && v < b1) { if (n6 < 0) q.off = null; else for (let i = 1; i <= n6; i++) q.more.push(sum - i * pitch); }
        }
      }
      const twice = all.filter(q => q.more.length);
      straighten(twice.filter(q => q.body.u < has / 2), all, W, pitch, 1, n12); straighten(twice.filter(q => q.body.u >= has / 2), all, W, pitch, -1, n6);
      const w = loose > 0 ? wrap(lines, section, top, lug, loose) : W, z12 = e12 + n12 * pitch, z6 = e6 + n6 * pitch;
      const drawn = w.ease([[Math.min(w.sides[1], z12 - 8), z12], [has + sum - z6, has + sum - Math.min(w.sides[0], z6 - 8)]], sum);
      return { W: w, how: 'links', links: n, pitch, drawn, loose };
    }
    // Neither: what is under the wrist is drawn out or pushed together.
    const clasp = Math.min(18, (has / 2 - sides[1]) * 0.3);
    return { W, how: 'drawn', links: 0, pitch: 0, loose: 0, drawn: W.ease([[Math.min(sides[1], has * 0.36), has / 2 - clasp], [has / 2 + clasp, has - Math.min(sides[0], has * 0.36)]], 0) };
  }
  /** Calls fn([a, b, c]) for every triangle of a shape but those without area, which only tie its parts together. from, to: only for those corners of its list. */
  function faces(g, fn, from = 0, to = Infinity) {
    const ix = g.index, n = Math.min(to, ix ? ix.count : g.getAttribute('position').count);
    for (let i = from; i + 2 < n; i += 3) { const t = [i, i + 1, i + 2].map(j => (ix ? ix.getX(j) : j)); if (t[0] !== t[1] && t[1] !== t[2] && t[2] !== t[0]) fn(t); }
  }
  /** A shape with its pieces slid, copied and taken out: the corners to make, [corner, slide, which copy], and the triangles over them. */
  const traces = new WeakMap();      // for the baked shade (shell: kit/baked.js), which goes on after the bending: the corners such a shape's corners were made from
  function relaid(g, part) {
    const n = part.of.length, ix = g.index, from_ = [], off = [], copy = [], first = part.pieces.map(() => []);
    for (let i = 0; i < n; i++) { from_.push(i); off.push(part.of[i] < 0 ? 0 : part.pieces[part.of[i]].off || 0); copy.push(0); }
    part.pieces.forEach((q, k) => { if (!q.more.length) return; const mine = []; for (let i = 0; i < n; i++) if (part.of[i] === k) mine.push(i);
      q.more.forEach((m, c) => { const at = new Map(); for (const i of mine) { at.set(i, from_.length); from_.push(i); off.push(m); copy.push(c + 1); } first[k].push(at); }); });
    const plain = from_.length === n && part.pieces.every(q => q.off !== null);
    if (plain) return { now: g.clone(), from: from_, off, copy };
    const now = new THREE.BufferGeometry(), index = [], groups = g.groups.length ? g.groups : [{ start: 0, count: ix ? ix.count : n, materialIndex: 0 }];
    for (const [name, a] of Object.entries(g.attributes)) {
      const s = a.itemSize, src = a.isInterleavedBufferAttribute ? a.clone() : a, d = new src.array.constructor(from_.length * s);
      for (let i = 0; i < from_.length; i++) for (let k = 0; k < s; k++) d[i * s + k] = src.array[from_[i] * s + k];
      now.setAttribute(name, new THREE.BufferAttribute(d, s, a.normalized));
    }
    for (const r of groups) {
      const start = index.length, stop_ = Math.min(r.start + r.count, ix ? ix.count : n);
      for (let i = r.start; i < stop_; i += 3) {
        const t = [0, 1, 2].map(j => (ix ? ix.getX(i + j) : i + j)), k = part.of[t[0]];
        if (part.pieces[k].off === null) continue;
        index.push(...t); for (const at of first[k]) index.push(...t.map(j => at.get(j)));
      }
      if (g.groups.length) now.addGroup(start, index.length - start, r.materialIndex);
    }
    now.setIndex(index);
    if (shell) traces.set(now, from_);
    return { now, from: from_, off, copy };
  }
  /** A watch taken in: what measure() finds, and its bracelet sorted into the pieces it is made of, each with its place along the loop. */
  function taken(group, strap) {
    const { meshes, back, lug, lines } = measure(group, strap), section = sectionOf(mm), top = topOf(section, back, lines, lug), mid = top - section.b;
    const W = wrap(lines, section, top, lug);
    const parts = [], kept = [], ofBand = (o) => { for (; o && o !== group; o = o.parent) if (/bracelet|strap|clasp|buckle/i.test(o.name)) return true; return false; };
    for (const b of meshes) {
      if (b.head || (b.y1 < lug && b.z0 > back - 3)) { if (ofBand(b.o)) kept.push(b.o); continue; }
      const o = b.o, many = o.isInstancedMesh, { of, count } = many ? { of: null, count: o.count } : piecesOf(o.geometry);
      const part = { o, of, us: many ? null : new Float32Array(of.length), pieces: Array.from({ length: count }, () => ({ part: null, n: 0, y: 0, z: 0, u0: Infinity, u1: -Infinity, x0: Infinity, x1: -Infinity })) };
      corners(o, (x, y, z, i, c) => { const k = many ? c : of[i]; if (k < 0) return; const u = W.locate(y, z), q = part.pieces[k]; if (!many) part.us[i] = u; q.n++; q.y += y; q.z += z; q.u0 = Math.min(q.u0, u); q.u1 = Math.max(q.u1, u); q.x0 = Math.min(q.x0, x); q.x1 = Math.max(q.x1, x); });
      // The corners of each piece, sorted out once, when they are first asked for: there can be thousands of pieces.
      let P = null, start, list;
      const sort = () => {
        const n = o.geometry.getAttribute('position').count * (many ? o.count : 1), own = new Int32Array(n).fill(-1), N = n / (many ? o.count : 1); P = new Float32Array(3 * n);
        corners(o, (x, y, z, i, c) => { const a = many ? c * N + i : i; P[3 * a] = x; P[3 * a + 1] = y; P[3 * a + 2] = z; own[a] = many ? c : of[i]; });
        start = new Int32Array(count + 2); for (const k of own) if (k >= 0) start[k + 2]++;
        for (let k = 2; k < start.length; k++) start[k] += start[k - 1];
        list = new Int32Array(start[count + 1]); for (let a = 0; a < n; a++) if (own[a] >= 0) list[start[own[a] + 1]++] = a;
      };
      part.each = (q, fn) => { if (!P) sort(); for (let i = start[q.k]; i < start[q.k + 1]; i++) { const a = 3 * list[i]; fn(P[a], P[a + 1], P[a + 2]); } };
      // along the edges of the pieces named too, which can be long: fn(y, z) for points a millimetre apart
      part.along = (some, fn) => {
        if (!P) sort(); if (many) { for (const q of some) part.each(q, (x, y, z) => fn(y, z)); return; }
        const mine = new Set(some.map(q => q.k));
        faces(o.geometry, (t) => { if (!mine.has(of[t[0]])) return; for (let j = 0; j < 3; j++) { const a = 3 * t[j], b = 3 * t[(j + 1) % 3], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], n = Math.max(1, Math.ceil(Math.hypot(dy, dz))); for (let i = 0; i < n; i++) fn(P[a + 1] + dy * i / n, P[a + 2] + dz * i / n); } });
      };
      part.pieces.forEach((q, k) => { q.part = part; q.k = k; q.kind = `${[].concat(o.material)[0].uuid}|${q.n}|${Math.sign(Math.round((q.x0 + q.x1) / 4))}`; });
      parts.push(part);
    }
    return { group, meshes, back, lug, section, top, mid, parts, kept, W, did: lengthen(parts, W, lines, section, top, lug, kept) };
  }
  let shaded = null;      // what the shade round the wrist was last drawn for: { group, mm, press }
  function fit(group, strap = false, same = false) {
    forget(); unfit();
    worn = group;
    const coils = coilsOf(group); if (coils.length) return wind(group, coils, same);
    const t = taken(group, strap), { meshes, back, lug, section, top, mid, parts, did } = t, W = did.W;
    if (did.how === 'strap' && !strap) return fit(group, true, same);
    measured = { group, mm, t };      // the hand asks for the same
    // Nothing goes deeper into the skin than it gives.
    const lie = (y, z) => { const r = Math.hypot(y, z - mid), need = radiusOf(section, y, z - mid) - 0.25; return r < need ? need / (r || 1) : 1; };
    const beside = goesTwice(parts) ? lifted(parts, W, section, mid) : null;
    // Links drawn from one shape are turned and set down whole. One that would lie deeper is lifted out whole, and with it all else
    // that is drawn at its place along the bracelet, so that a row keeps together.
    const links = [];
    for (const part of parts) {
      const o = part.o; if (!o.isInstancedMesh) continue;
      const c = new THREE.Vector3(), p = o.geometry.getAttribute('position'); o.geometry.computeBoundingBox(); o.geometry.boundingBox.getCenter(c);
      part.links = [];
      part.pieces.forEach((q, i) => { if (q.off !== null) for (const off of [q.off, ...q.more]) {
        const now = new THREE.Matrix4(); o.getMatrixAt(i, now); now.premultiply(o.matrixWorld); v.copy(c).applyMatrix4(now);
        // the finishes of one link turn about one point, the middle of them all
        if (q.body.of && q.body.of.length > 1) { const all = q.body.of, n = all.reduce((s, r) => s + r.n, 0); v.y = all.reduce((s, r) => s + r.y, 0) / n; v.z = all.reduce((s, r) => s + r.z, 0) / n; }
        const u = W.locate(v.y, v.z), [y, z, a] = W.carry(v.y, v.z, off, u, q.tip || q.sinks);
        now.premultiply(M.makeTranslation(0, -v.y, -v.z)).premultiply(M.makeRotationX(a)).premultiply(M.makeTranslation(0, y, z));
        let deep = 0;
        for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(now); deep = Math.max(deep, radiusOf(section, v.y, v.z - mid) - Math.hypot(v.y, v.z - mid)); }
        const link = { i, now, y, z: z - mid, at: u + off, lift: Math.max(0, deep - 0.27) };
        part.links.push(link); links.push(link);
      } });
    }
    const sunk = links.filter(l => l.lift > 0).map(l => [l.at, l.lift]);
    // The rest is moved corner by corner. A flat face, as a plate of a clasp has, can still lie deeper between its corners: there
    // everything is lifted, along the whole of that face, and evenly back down on either side of it.
    const moved = [], RISE = new Float32Array(Math.ceil(W.place(W.needs + 60)) + 80), EASE = 5;
    for (const part of parts) {
      const o = part.o; if (o.isInstancedMesh) continue;
      const { now, from: src, off, copy } = relaid(o.geometry, part), p = now.getAttribute('position'), n = p.count, xyz = new Float32Array(3 * n), turn = new Float32Array(n), at = new Float32Array(n), same = new Uint8Array(n);
      const leans = part.pieces.some(q => q.even) ? new Float32Array(3 * n) : null;   // of the copies that are made straight: straighten, above
      const soft = now.getAttribute('give'), full = new THREE.Vector3(); now.deleteAttribute('give');
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(p, i); const gives = soft && (soft.getY(i) || soft.getZ(i));
        if (gives) { full.copy(v).applyMatrix4(o.matrixWorld); v.x += soft.getX(i) * (1 - PRESSED); v.y += soft.getY(i) * (1 - PRESSED); v.z += soft.getZ(i) * (1 - PRESSED); }
        v.applyMatrix4(o.matrixWorld);
        const k = part.of[src[i]], even = leans && k >= 0 && part.pieces[k].even; let by = 0;
        if (even) { let ty, tz; [leans[3 * i], by, ty, tz] = even(v.x, v.y, v.z, copy[i]); v.x += by; leans[3 * i + 1] = ty; leans[3 * i + 2] = tz; }
        const u = k < 0 ? 0 : part.us[src[i]], put = (c) => (k < 0 ? [c.y, c.z, 0] : W.carry(c.y, c.z, off[i], u, part.pieces[k].tip || part.pieces[k].sinks));
        let [y, z, a] = put(v);
        // a cushion stands as far out of the strap as there is room for between it and the skin
        if (gives) {
          const [fy, fz] = put(full); let lo = 0, hi = 1;
          for (let j = 0; j < 7; j++) { const t = j ? (lo + hi) / 2 : 1, cy = y + (fy - y) * t, cz = z + (fz - z) * t; if (Math.hypot(cy, cz - mid) >= radiusOf(section, cy, cz - mid) - 0.1) { lo = t; if (!j) break; } else hi = t; }
          y += (fy - y) * lo; z += (fz - z) * lo;
        }
        if (beside && k >= 0 && o.userData.straight) { const m = beside(v.x, y, z); y *= m; z = mid + (z - mid) * m; }
        const l = k < 0 ? 1 : lie(y, z);
        same[i] = k < 0 || (!gives && !by && a === 0 && l === 1 && y === v.y && z === v.z) ? 1 : 0; turn[i] = a; at[i] = W.place(u + off[i]);
        xyz[3 * i] = v.x; xyz[3 * i + 1] = y * l; xyz[3 * i + 2] = (z - mid) * l;
      }
      moved.push({ part, now, xyz, turn, at, same, leans });
    }
    const rise = (w) => { const i = Math.floor(w); return i < 0 || i + 1 >= RISE.length ? 0 : RISE[i] + (RISE[i + 1] - RISE[i]) * (w - i); };
    // (more than once: the middle of a plate rises less than its ends do)
    const deep = (y, z) => radiusOf(section, y, z) - Math.hypot(y, z);
    for (let more = true, round = 0; more && round < 4; round++) {
      more = false; const add = new Float32Array(RISE.length);
      for (const { now, xyz: from, at, same } of moved) {
        const xyz = round ? from.slice() : from;
        if (round) for (let i = 0; i < at.length; i++) if (!same[i]) { const y = xyz[3 * i + 1], z = xyz[3 * i + 2], k = 1 + rise(at[i]) / (Math.hypot(y, z) || 1); xyz[3 * i + 1] = y * k; xyz[3 * i + 2] = z * k; }
        faces(now, ([a, b, c]) => {
          if (same[a] && same[b] && same[c]) return;
          const [ay, az, by, bz, cy, cz] = [a, b, c].flatMap(i => [xyz[3 * i + 1], xyz[3 * i + 2]]), long = Math.max(Math.hypot(ay - by, az - bz), Math.hypot(by - cy, bz - cz), Math.hypot(cy - ay, cz - az));
          if (long < 1.5 || Math.max(deep(ay, az), deep(by, bz), deep(cy, cz)) + long * long / 100 < 0.28) return;
          let most = 0; const s = Math.ceil(long / 0.7);
          for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) { const f = i / s, g = j / s, h = 1 - f - g; most = Math.max(most, deep(ay * h + by * f + cy * g, az * h + bz * f + cz * g)); }
          if (most <= 0.28) return;
          const lo = Math.min(at[a], at[b], at[c]), hi = Math.max(at[a], at[b], at[c]);
          for (let i = Math.max(0, Math.floor(lo - EASE)); i <= Math.min(RISE.length - 1, hi + EASE + 1); i++) { const x = Math.max(0, lo - i - 1, i - hi - 1) / EASE; if (x < 1) add[i] = Math.max(add[i], (most - 0.25) * (1 - x * x * (3 - 2 * x))); }
          more = true;
        });
      }
      for (let i = 0; i < add.length; i++) RISE[i] += add[i];
    }
    for (const l of links) {
      let lift = rise(W.place(l.at)); for (const [at, by] of sunk) if (Math.abs(at - l.at) < 0.6) lift = Math.max(lift, by);
      if (lift) { const r = lift / Math.hypot(l.y, l.z); l.now.premultiply(M.makeTranslation(0, l.y * r, l.z * r)); }
    }
    for (const part of parts) {
      const o = part.o;
      if (o.isInstancedMesh) {
        const was = o.instanceMatrix, count = o.count, tint = o.instanceColor, list = part.links;
        const now = new THREE.InstancedBufferAttribute(new Float32Array(16 * list.length), 16), back_ = o.matrixWorld.clone().invert();
        list.forEach((l, k) => { now.array.set(l.now.premultiply(back_).elements, 16 * k); });
        if (tint) { const t = new THREE.InstancedBufferAttribute(new Float32Array(3 * list.length), 3); list.forEach(({ i }, k) => { for (let j = 0; j < 3; j++) t.array[3 * k + j] = tint.array[3 * i + j]; }); o.instanceColor = t; }
        o.instanceMatrix = now; o.count = list.length; o.boundingSphere = null; o.boundingBox = null;
        fitted.push({ o, matrices: was, count, tint });
        continue;
      }
    }
    for (const { part: { o }, now, xyz, turn, at, same, leans } of moved) {
      const was = o.geometry, p = now.getAttribute('position'), n = now.getAttribute('normal'), inv = o.matrixWorld.clone().invert(), i3 = new THREE.Matrix3().setFromMatrix4(inv), w3 = new THREE.Matrix3().setFromMatrix4(o.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        const up = same[i] ? 0 : rise(at[i]); if (same[i] && !up) continue;
        const y = xyz[3 * i + 1], z = xyz[3 * i + 2], k = 1 + up / (Math.hypot(y, z) || 1), a = turn[i];
        v.set(xyz[3 * i], y * k, mid + z * k).applyMatrix4(inv); p.setXYZ(i, v.x, v.y, v.z);
        if (!n) continue;
        v.fromBufferAttribute(n, i).applyMatrix3(w3);
        if (leans && leans[3 * i]) { const s = leans[3 * i] * v.x; v.y += s * leans[3 * i + 1]; v.z += s * leans[3 * i + 2]; }
        const c = Math.cos(a), s = Math.sin(a), ny = v.y, nz = v.z;
        v.y = ny * c - nz * s; v.z = ny * s + nz * c; v.applyMatrix3(i3).normalize(); n.setXYZ(i, v.x, v.y, v.z);
      }
      now.boundingSphere = null; now.boundingBox = null; o.geometry = now;
      fitted.push({ o, was });
    }
    arm.scale.setScalar(mm / GIRTH); arm.position.set(0, 0, mid); arm.updateMatrixWorld(true);
    held = { top, section, back, lug, short: W.needs - did.loose - W.has, how: did.how, links: did.links, pitch: did.pitch, drawn: did.drawn, loose: did.loose, slid: did.slid || 0 };
    if (same && press && shaded && shaded.press === press && shaded.group === group && shaded.mm === mm) return;      // back from the hand: it is still there
    shade(meshes, section, mid); shaded = { group, mm, press };
  }
  /** Whether the strap goes round twice: its second turn lies to one side of the first, where a strap that goes round once is as wide on
   *  either side of the watch's middle. (userData.straight does not tell: a single turn with a long end may have it too.) */
  function goesTwice(parts) {
    const box = new THREE.Box3(), all = new THREE.Box3();
    for (const { o } of parts) if (o.userData.straight) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); all.union(box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); }
    return !all.isEmpty() && Math.abs(all.min.x + all.max.x) > 0.25 * (all.max.x - all.min.x);
  }
  /** A strap that goes round twice (wrist-twice.js) lies in two turns beside each other, and the line the band is fitted by is that of what
   *  lies under the watch's middle. Where the other turn was made lower than that line it would come down into the arm, and its leather be
   *  pressed flat to keep out. This says how far to lift it there, all its thickness alike: (x, y, z) => a factor from the middle line. */
  function lifted(parts, W, section, mid) {
    const X = 4, TURN = Math.PI / 60, NX = 40, NT = 120, deep = new Float32Array(NX * NT), v = new THREE.Vector3();
    const cell = (x, y, z) => [x / X + NX / 2, (Math.atan2(y, z - mid) / TURN + NT) % NT];
    for (const part of parts) {
      if (!part.o.userData.straight) continue;
      const { now, from, off } = relaid(part.o.geometry, part), p = now.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const k = part.of[from[i]]; if (k < 0) continue;
        v.fromBufferAttribute(p, i).applyMatrix4(part.o.matrixWorld);
        const [y, z] = W.carry(v.y, v.z, off[i], part.us[from[i]], part.pieces[k].tip || part.pieces[k].sinks), [a, b] = cell(v.x, y, z), i0 = Math.min(NX - 1, Math.max(0, Math.round(a))) * NT + Math.round(b) % NT;
        deep[i0] = Math.max(deep[i0], radiusOf(section, y, z - mid) - 0.2 - Math.hypot(y, z - mid));
      }
    }
    // the deepest near by, then evened out, so that the strap rises and comes down again gently
    const near = (src, n, fn) => src.map((_, i) => { const a = Math.floor(i / NT), b = i % NT, all = []; for (let d = -n; d <= n; d++) for (let e = -1; e <= 1; e++) if (a + e >= 0 && a + e < NX) all.push(src[(a + e) * NT + (b + d + NT) % NT]); return fn(all); });
    const most = near(deep, 3, (l) => Math.max(...l)), even = near(most, 3, (l) => l.reduce((s, q) => s + q, 0) / l.length);
    return (x, y, z) => {
      const [a, b] = cell(x, y, z), i = Math.min(NX - 2, Math.max(0, Math.floor(a))), j = Math.floor(b), f = Math.min(1, Math.max(0, a - i)), g = b - j, at = (m, n) => even[m * NT + n % NT];
      return 1 + ((at(i, j) * (1 - g) + at(i, j + 1) * g) * (1 - f) + (at(i + 1, j) * (1 - g) + at(i + 1, j + 1) * g) * f) / (Math.hypot(y, z - mid) || 1);
    };
  }
  /** A watch on a sprung coil (coil.js), as taken() gives any other: a coil has no links to add, no clasp and no two halves, so nothing of it is a part to move. */
  function sprung(group) {
    const { meshes, back, lug } = measure(group), section = sectionOf(mm), top = back + 0.25;
    return { group, meshes, back, lug, section, top, mid: top - section.b, parts: [], W: { has: 0, needs: 0, built: () => [1e4, 0, 0, 1] }, did: { how: 'coil', links: 0, pitch: 0, drawn: 1, loose: 0 } };
  }
  /** That coil laid round the arm: the same length of it on every wrist, so it goes less far round a larger one. */
  function wind(group, coils, same) {
    const t = sprung(group), { meshes, back, lug, section, top, mid } = t, k = mm / GIRTH, skin = (x, y, z) => k * made.skinAt(x / k, y / k, (z - mid) / k);
    measured = { group, mm, t }; fitted.push(...relay(coils, (band) => wornPath(band, { skin, mid })));
    arm.scale.setScalar(k); arm.position.set(0, 0, mid); arm.updateMatrixWorld(true);
    held = { top, section, back, lug, short: 0, how: 'coil', links: 0, pitch: 0, drawn: 1, loose: 0, slid: 0 };
    if (same && press && shaded && shaded.press === press && shaded.group === group && shaded.mm === mm) return;
    shade(meshes, section, mid); shaded = { group, mm, press };
  }
  const ASIDE = 22;         // mm: how far a coil is drawn open in the hand, for its case back to be seen
  let measured = null;      // what the last fit or hold() found of the watch: { group, mm, t }
  const bareNow = () => !BANDS[look.ring].swatch;
  /** The watch laid in the open hand (wrist-palm.js) as it is at the stop `at`, and how far the hand comes to it: { t, r }. hand: { made, mesh } of the
   *  open arm. t: what taken() found of the watch, if that is known. A generator: it can be left at every yield, and wants the watch as it was built
   *  each time it goes on. It changes nothing but the shapes of the band. */
  function* laying(group, at, { made, mesh }, t = null) {
    const coils = coilsOf(group);
    if (!t) {
      if (coils.length) t = sprung(group);
      else { t = taken(group, false); if (t.did.how === 'strap') t = taken(group, true); }
    }
    if (!coils.length && t.did.how !== 'links' && !t.whole) { yield* embody(t.parts, t.kept, t.W.has, 0, () => 0); t.whole = true; }
    const back = !!STOPS[at].over, drawn = back ? relay(coils, (band) => freePath(band, { open: ASIDE })) : [];
    const r = yield* layIn({ kit: { corners, faces, turns }, made, list: made.list, mesh, t, k: mm / GIRTH, back, lies: STOPS[at].lies, bare: bareNow() });
    r.fitted.unshift(...drawn); return { t, r };
  }
  /** The watch laid in the open hand, and the hand brought to it. same: it is the watch that was there, with the same band. */
  function hold(group, same) {
    const job = laid && laid.going && suits(laid, group) && laid.at === stop && laid.mesh === mesh ? laid : null; forget();
    unfit(); worn = group; if (job) put(job.shapes.filter((s) => job.band.has(s.o)));      // as far as it was done ahead
    const { t, r } = job ? job.done || atOnce(job.going) : atOnce(laying(group, stop, { made, mesh }, same && measured && measured.group === group && measured.mm === mm ? measured.t : null)), g = arm.geometry.attributes;
    measured = { group, mm, t }; lain = r;
    for (const n of ['position', 'normal', 'finger']) { g[n].array.set(r[n]); g[n].needsUpdate = true; } arm.geometry.boundingSphere = null;
    fitted = r.fitted; r.bare = bareNow(); r.matrix.decompose(arm.position, arm.quaternion, v); arm.scale.setScalar(mm / GIRTH); arm.updateMatrixWorld(true); follow();
    if (!press) { press = new THREE.DataTexture(new Uint8Array(SHEET.side ** 2), SHEET.side, SHEET.side, THREE.RedFormat); press.minFilter = press.magFilter = THREE.LinearFilter; press.unpackAlignment = 1; arm.material.userData.press.value = press; }
    press.image.data.set(r.shade); press.needsUpdate = true; seat(r.ring);
    held = { top: r.report.up, section: t.section, back: t.back, lug: t.lug, short: 0, how: t.did.how, links: 0, pitch: t.did.pitch, drawn: 1, loose: 0, slid: 0, hand: r.report };
    behindDial.at.set(0, 0, t.back); behindDial.r = dial.r;
  }
  // ---- Ahead of the tap. Turned over in the hand is the view that takes longest to come, and nearly all of it can be known before it is asked for: so
  // once the watch has been worn for a moment, and is in the picture, it is laid in the open hand in what the frames leave over, unseen. hold() takes
  // that; tapped before it is done, it does the rest at once, as it does all of it where nothing was done ahead.
  const NEXT = 'handback', SPARE = 5;      // the stop it is done for; ms of each frame
  let laid = null;         // { group, mm, is, bare, at, run: between(), mesh: the hand's, going: laying(), band: the meshes it bends, shapes: every mesh of the watch as it has come to be there, done }
  const suits = (job, group) => job.group === group && job.mm === mm && job.is === look.arm && job.bare === bareNow();
  function forget() { if (laid) laid.run.stop(); laid = null; }
  /** The shapes the meshes have now, and given back to them. */
  const shapesOf = (list) => list.map((o) => ({ o, now: { geometry: o.geometry, ...(o.isInstancedMesh ? { instanceMatrix: o.instanceMatrix, count: o.count, instanceColor: o.instanceColor, boundingSphere: o.boundingSphere, boundingBox: o.boundingBox } : null) } }));
  const put = (shapes) => { for (const { o, now } of shapes) Object.assign(o, now); };
  function asBuilt(list) {
    const now = shapesOf(list); if (shell) shell.off();
    for (const { o, was, matrices, count, tint } of fitted) if (matrices) Object.assign(o, { instanceMatrix: matrices, count, instanceColor: tint, boundingSphere: null, boundingBox: null }); else o.geometry = was;
    const built = shapesOf(list); put(now); if (shell) shell.on((g) => traces.get(g)); return built;
  }
  /** The open hand that is laid by, dressed as the arm that is worn and its shaders asked for; made first, if it is not there yet. */
  function* readyHand() {
    if (other && other.is !== look.arm) { free(other); other = null; }
    if (!other) { const own = opened(is === 'f' ? woman.WOMAN : MAN, ahead.table); ahead.made = makeArm(own); ahead.made.list = own.hand.digits; yield; }
    const meanwhile = (fn) => { const now = state(); take(other); other = now; holds = true; try { fn(); } finally { other = arm ? state() : null; take(now); holds = false; } };
    meanwhile(build); yield; meanwhile(() => { lain = null; wearLook(); hems(); renderer.compile(arm, camera, scene); });
  }
  function layAhead() {
    if (!on || holds || !worn || is !== look.arm || !(handOf(is) || (ahead && ahead.is === is && ahead.mesh))) return;
    if (!pictures) { later = setTimeout(layAhead, 300); return; }      // the first picture comes first
    if (laid && laid.going && suits(laid, worn)) { atOnce(readyHand()); return; }      // only the look has changed
    forget(); const job = laid = { group: worn, mm, is, bare: bareNow(), at: NEXT, done: null };
    job.run = between(readyHand(), SPARE, (go) => go(), () => {
      if (!measured || measured.group !== job.group || measured.mm !== mm) { laid = null; return; }
      const { t } = measured; job.mesh = other.mesh; job.band = new Set([...t.parts.map((p) => p.o), ...coilsOf(job.group)]); job.shapes = asBuilt(t.meshes.map((b) => b.o)); job.going = laying(job.group, job.at, other, t);
      job.run = between(job.going, SPARE, (go) => { const now = shapesOf(job.shapes.map((s) => s.o)); put(job.shapes); try { go(); } finally { job.shapes = shapesOf(job.shapes.map((s) => s.o)); put(now); } }, (got) => { job.done = got; });
    });
  }
  /** The watch as it was built: its own geometry again. A strap taken off meanwhile only has what it left here freed. */
  function unfit() {
    for (const { o, was, matrices, count, tint } of fitted) {
      let p = o; while (p && p !== worn) p = p.parent;
      if (matrices) { o.instanceMatrix = matrices; o.count = count; o.instanceColor = tint; o.boundingSphere = null; o.boundingBox = null; matrices.needsUpdate = true; continue; }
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
  const vec = (a) => `vec3( ${a.map(q => q.toFixed(4)).join(', ')} )`;
  /** What soonOn() had ready for this arm, 'mesh' or 'maps', to be used once; or null. */
  const soon_ = (what) => { const it = early && early.is === is && early[what] || null; if (it) early[what] = null; return it; };
  function skin(palm) {
    const RING = made.RING, shared = other && other.is === is ? other.arm.material.userData : kept && kept.is === is ? kept.arm.material.userData : null, { under, tone, grain, size } = shared ? {} : soon_('maps') || (holds || grips ? makeArm(is === 'f' ? woman.WOMAN : MAN) : made).skinMaps(rng(SKIN_SEED)), map = (d, w, h, mips) => {
      const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; if (mips) t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = 4; t.needsUpdate = true; return t;
    };
    const own = shared ? { ...shared, press: { value: null }, girth: { value: 1 } } : { under: { value: map(under, MAP.w, MAP.h, false) }, tone: { value: map(tone, MAP.w / 2, MAP.h / 2, false) }, grain: { value: map(grain, size, size, true) }, press: { value: null }, girth: { value: 1 },
      base: { value: new THREE.Vector3() }, palm: { value: new THREE.Vector3() }, flush: { value: new THREE.Vector3() }, bed0: { value: new THREE.Vector3() }, shows: { value: new THREE.Vector2() }, hemAt: { value: new THREE.Vector3() }, hemWay: { value: new THREE.Vector3() } };
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.53, metalness: 0, specularIntensity: 0.6 });
    if (holds) { const p = palm || palmMap(rng(PALM_SEED)); own.lines = { value: map(p.data, p.w, p.h, true) }; own.lines.value.wrapS = own.lines.value.wrapT = THREE.ClampToEdgeWrapping; own.ringAt = { value: new THREE.Vector3() }; own.ringWay = { value: new THREE.Vector3(1, 0, 0) }; m.defines = { ...m.defines, PALM: '' }; }
    const key_ = `wrist ${is}${holds ? ' open' : grips ? ' cup' : ''}`, ringAt = holds ? 'ringAt' : vec(RING.at), ringWay = holds ? 'ringWay' : vec(RING.way);
    m.userData = own; m.customProgramCacheKey = () => key_;      // where its ring sits is written into the shader
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, own);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 finger; attribute float open; varying float vOpen; varying vec4 vFinger; varying vec3 vArm; varying vec3 vOut;\n#ifdef PALM\nvarying vec3 vLay;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArm = position; vOut = normal; vFinger = finger; vOpen = open;\n#ifdef PALM\nvLay = ( modelMatrix * vec4( position, 1.0 ) ).xyz;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vOpen; varying vec4 vFinger; varying vec3 vArm; varying vec3 vOut; uniform sampler2D under, tone, grain, press; uniform float girth;
        float speck( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
        float cloud( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); const vec2 o = vec2( 0.0, 1.0 );
          return mix( mix( mix( speck( i ), speck( i + o.yxx ), f.x ), mix( speck( i + o.xyx ), speck( i + o.yyx ), f.x ), f.y ), mix( mix( speck( i + o.xxy ), speck( i + o.yxy ), f.x ), mix( speck( i + o.xyy ), speck( i + o.yyy ), f.x ), f.y ), f.z ); }
        #ifdef TONED
          uniform vec3 base, palm, flush, bed0; uniform vec2 shows;   // one of the other tones (wrist-look.js)
        #endif
        #ifdef SLEEVED
          uniform vec3 hemAt, hemWay;   // where a sleeve ends
        #endif
        float nail; float shut; vec3 fold;
        #ifdef PALM
          uniform mat3 normalMatrix; uniform sampler2D lines; uniform vec3 ringAt, ringWay; varying vec3 vLay; vec4 crease; float inside;   // the open hand: its palm's own lines, and how much of the palm's side a place is on
          // a line across the inside of a finger, where it bends: as folds() gives it
          vec3 rule( float q, float y, float n ) { float p = q + 0.32 * sin( y * 0.55 + n ) + 0.12 * sin( y * 1.9 + 2.0 * n ), h = - 1.3 * exp( - p * p / 0.32 - y * y / 70.0 ), s = - h * p / 0.16; return vec3( h, s, s * ( 0.176 * cos( y * 0.55 + n ) + 0.228 * cos( y * 1.9 + 2.0 * n ) ) ); }
        #endif
        // the folds over a finger's two joints: their height, and how it changes with q, how far past the joint, and y, how far to its side
        vec3 folds( float q, float y, float n ) {
          float a = 6.2832 * ( q / 1.75 + 0.16 * sin( y * 0.5 + n ) + 0.05 * sin( y * 1.7 + 2.0 * n ) ), c = 0.5 + 0.5 * cos( a ), e = exp( - q * q / 13.0 - y * y / 42.0 ) * ( 0.62 + 0.38 * sin( q * 2.3 + y * 0.35 + 1.7 * n ) ), s = 1.5 * c * c * sin( a ) * 6.2832 * e, h = - c * c * c * e;
          return vec3( h, s / 1.75 - h * q / 6.5, s * ( 0.08 * cos( y * 0.5 + n ) + 0.085 * cos( y * 1.7 + 2.0 * n ) ) - h * y / 21.0 );
        }`)
        .replace('#include <shadowmap_pars_fragment>', SHADOW)
        .replace('#include <color_fragment>', `
          float round_ = atan( vArm.y, vArm.z ) / 6.2831853 + 0.5, other = fract( round_ + 0.5 ) - 0.5;
          float lay = fwidth( round_ ) <= fwidth( other ) + 1e-5 ? round_ : other;   // no seam where the angle starts again
          float at0 = vArm.x < ${MAP.x0.toFixed(1)} ? ${MAP.x0.toFixed(1)} + 240.0 * abs( fract( ( vArm.x - ${MAP.x0.toFixed(1)} ) / 480.0 + 0.5 ) * 2.0 - 1.0 ) : vArm.x;   // past the elbow the forearm's maps again, there and back
          vec2 on_ = vec2( ( at0 - ${MAP.x0.toFixed(1)} ) / ${(MAP.x1 - MAP.x0).toFixed(1)}, lay ); float digit = clamp( vFinger.w, 0.0, 1.0 ), hand = 1.0 - digit;
          vec4 deep = mix( texture2D( under, on_ ), vec4( 0.0, 0.35, 0.50196, 0.50196 ), digit ), hue = mix( texture2D( tone, on_ ), vec4( 0.0, 0.0, 0.5, 0.0 ), digit );
          // the maps are drawn for the wrist's girth: up the arm they would be stretched round it, so the blotches there are a noise in space
          float up_ = smoothstep( -70.0, -150.0, vArm.x );
          if ( up_ > 0.0 ) { deep.g = mix( deep.g, 0.35 + 0.16 * ( cloud( vArm / 24.0 ) - 0.5 ), up_ ); hue.b = mix( hue.b, 0.5 + 0.7 * ( 0.45 * cloud( vArm / 13.0 ) + 0.35 * cloud( vArm / 6.4 + 9.0 ) + 0.2 * cloud( vArm / 3.1 + 5.0 ) - 0.5 ), up_ ); }
          vec3 side = pow( abs( normalize( vOut ) ), vec3( 4.0 ) ); side /= side.x + side.y + side.z;
          vec4 gx = texture2D( grain, vArm.yz / 9.5 ), gy = texture2D( grain, vArm.xz / 9.5 ), gz = texture2D( grain, vArm.xy / 9.5 ), fine = gx * side.x + gy * side.y + gz * side.z;
          vec4 broad = texture2D( grain, ( side.z > 0.4 ? vArm.xy : vArm.xz ) / 73.0 );
          shut = 0.0; if ( abs( vArm.x ) * girth < ${(SPAN / 2).toFixed(1)} ) shut = texture2D( press, vec2( vArm.x * girth / ${SPAN.toFixed(1)} + 0.5, lay ) ).r;
          #ifdef PALM
            inside = mix( smoothstep( 0.15, -0.35, normalize( vOut ).z ) * smoothstep( 22.0, 50.0, vArm.x ), smoothstep( 2.5, -2.0, vFinger.z ), digit );
            crease = mix( vec4( 0.50196, 0.50196, 0.35, 0.0 ), texture2D( lines, ( vec2( 24.0 + ( vArm.x - 24.0 ) / ${made.size[0].toFixed(3)}, vArm.y / ${made.size[1].toFixed(3)} ) - vec2( ${PALM.x0.toFixed(1)}, ${PALM.y0.toFixed(1)} ) ) / ${PALM.size.toFixed(1)} ), max( inside, smoothstep( 0.15, -0.35, normalize( vOut ).z ) * smoothstep( 4.0, 11.0, vArm.x ) ) * hand );
            shut = texture2D( press, vLay.xy / ${SHEET.wide.toFixed(1)} + 0.5 ).r * smoothstep( -0.1, 0.35, - normalize( vOut ).z ); deep.r *= 1.0 - inside; hue.g *= 1.0 - inside; hue.r *= 1.0 - inside;
          #endif
          #ifdef HELD
            tight = mix( 1.0, 0.3, smoothstep( 0.1, 0.8, shut ) );      // close to the watch its shadow has a sharper edge than further off
          #endif
          float at1 = vFinger.x - 40.0, at2 = vFinger.x - 80.0, top_ = smoothstep( 0.0, 4.0, vFinger.z ) * digit;
          // not where a triangle spans two joints and the count runs from one to the next, nor where the folds are finer than the picture
          vec2 run = fwidth( vFinger.xy ); float px = length( fwidth( vViewPosition ) ), whole = 1.0 - smoothstep( 1.5, 2.2, max( run.x, run.y ) / px ); top_ *= whole * ( 1.0 - smoothstep( 0.45, 0.9, run.x ) );
          fold = 0.45 * ( folds( at1, vFinger.y, 1.0 ) + 0.8 * folds( at2, vFinger.y, 3.0 ) ) * top_;
          #ifdef PALM
            fold += ( rule( at1 + 1.6, vFinger.y, 1.0 ) + 0.7 * rule( at1 - 1.5, vFinger.y, 1.4 ) + 0.6 * rule( at2 + 0.3, vFinger.y, 2.0 ) ) * vec3( 1.0, 0.35, 0.35 ) * smoothstep( 1.0, -3.0, vFinger.z ) * digit * whole * ( 1.0 - smoothstep( 0.45, 0.9, run.x ) );
          #endif
          float fleck = texture2D( grain, ( side.z > 0.4 ? vArm.xy : vArm.xz ) / 41.0 ).b * hand;      // the blood under it lies in a faint net
          float pink = ( deep.g - 0.35 ) * 1.5 + ( hue.b - 0.5 ) * 1.1 + 0.09 * ( fleck - 0.3 ) + digit * ( 0.30 * exp( - at1 * at1 / 60.0 ) + 0.2 * exp( - at2 * at2 / 26.0 ) + 0.42 * smoothstep( 101.0, 118.0, vFinger.x ) + 0.10 );
          #ifdef TONED
            // the palm side of the hand is lighter, and the inside of the arm a little
            float inner = smoothstep( 0.1, -0.55, normalize( vOut ).z ); inner = mix( inner * mix( 0.2, 1.0, smoothstep( 28.0, 52.0, vArm.x ) ), smoothstep( 1.5, -4.5, vFinger.z ), digit );
            deep.r *= shows.x; hue.r *= shows.y;
            vec3 own_ = mix( base, palm, inner ), rosy = mix( flush, vec3( 0.95, 0.76, 0.73 ), inner ), shade_ = own_ * mix( vec3( 0.42, 0.24, 0.19 ), vec3( 0.50, 0.32, 0.27 ), inner );
          #else
            #ifdef PALM
              vec3 own_ = mix( vec3( 0.92, 0.635, 0.52 ), vec3( 0.93, 0.64, 0.56 ), inside );      // a palm is paler and pinker than the back of the hand
              const vec3
            #else
              const vec3 own_ = vec3( 0.92, 0.605, 0.465 ),
            #endif
            rosy = vec3( 0.985, 0.73, 0.735 ), shade_ = vec3( 0.36, 0.10, 0.055 );
          #endif
          #ifdef PALM
            pink = mix( pink, ( crease.b - 0.35 ) * 1.5 + ( hue.b - 0.5 ) * 0.9 + 0.12 * ( fleck - 0.3 ) + digit * ( 0.12 + 0.3 * smoothstep( 82.0, 120.0, vFinger.x ) + 0.12 * exp( - pow( at1 - 14.0, 2.0 ) / 60.0 ) - 0.16 * exp( - at1 * at1 / 10.0 ) - 0.08 * exp( - at2 * at2 / 14.0 ) ) + 0.62 * ( 0.4 * cloud( vArm / 7.0 + 3.0 ) + 0.35 * cloud( vArm / 3.4 + 7.0 ) + 0.25 * cloud( vArm / 1.5 ) - 0.5 ), inside );
          #endif
          vec3 pale = own_ * ( 0.98 + 0.04 * broad.a );
          pale *= mix( vec3( 1.0 ), rosy, clamp( pink, -0.35, 1.0 ) );                      // pinker over the knuckles, blotched elsewhere
          pale *= mix( vec3( 1.0 ), vec3( 1.02, 1.03, 0.97 ), hue.g );                                         // pale over cord and bone
          pale *= mix( vec3( 1.0 ), vec3( 0.80, 0.82, 0.87 ), deep.r * 0.8 );                                   // a vein: a faint cool shadow
          pale *= mix( vec3( 1.0 ), vec3( 0.62, 0.45, 0.36 ), hue.r );                                          // freckles
          #ifdef PALM
            pale *= mix( vec3( 1.0 ), vec3( 0.74, 0.63, 0.60 ), crease.a );      // blood shows in a palm's lines, and less light comes out of them
          #endif
          pale *= 1.0 - vec3( 0.04, 0.06, 0.06 ) * fine.b; pale *= 1.0 - 0.018 * fleck; pale *= 1.0 + vec3( 0.10, 0.17, 0.18 ) * fold.x;
          vec2 nq = vec2( vFinger.x - 113.6, vFinger.y ); float rim_ = pow( pow( abs( nq.x / 6.6 ), 3.0 ) + pow( abs( nq.y / 5.6 ), 3.0 ), 1.0 / 3.0 );
          nail = smoothstep( 1.03, 0.98, rim_ ) * whole * step( 0.5, digit ) * smoothstep( 1.0, 2.5, vFinger.z );
          pale *= 1.0 - 0.16 * smoothstep( 1.2, 1.03, rim_ ) * ( 1.0 - nail ) * whole * step( 0.5, digit ) * smoothstep( 1.0, 2.5, vFinger.z );
          #ifdef TONED
            vec3 bed_ = bed0, moon = mix( bed0, vec3( 0.88, 0.76, 0.70 ), 0.45 );
          #else
            const vec3 bed_ = vec3( 0.87, 0.67, 0.61 ), moon = vec3( 0.90, 0.80, 0.755 );
          #endif
          vec3 bed = mix( bed_, moon, smoothstep( -3.4, -5.0, nq.x + nq.y * nq.y * 0.06 ) );   // its half moon, and the free edge
          pale = mix( pale, mix( bed, vec3( 0.90, 0.86, 0.80 ), smoothstep( 4.9, 5.6, nq.x + nq.y * nq.y * 0.05 ) ), nail );
          diffuseColor.rgb = mix( shade_, pale, smoothstep( 0.0, 0.3, vOpen ) );   // where two fingers close on each other, red and dark`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( roughness + 0.12 * fine.b - 0.05 * broad.a - 0.05 * hue.g, 0.27, nail );')
        .replace('#include <normal_fragment_maps>', `{
          vec3 o = normalize( vOut ), r = normalize( vec3( 0.0, vArm.yz ) + 1e-5 );
          vec3 slope = ( deep.b - 0.50196 ) * ${(2 * MAP.slope).toFixed(2)} * vec3( 1.0, 0.0, 0.0 ) + ( deep.a - 0.50196 ) * ${(2 * MAP.slope).toFixed(2)} * vec3( 0.0, r.z, - r.y );
          vec2 a = gx.xy - 0.50196, b = gy.xy - 0.50196, c = gz.xy - 0.50196;
          float net = mix( 0.22, 0.62, smoothstep( 0.035, 0.12, px ) );      // from further off the picture evens the grain out: kept, or the skin looks airbrushed
          #ifdef PALM
            net *= mix( 1.0, 0.4, max( inside, 0.6 * smoothstep( 0.15, - 0.35, o.z ) ) );      // a palm has no net of lozenges
          #endif
          slope += net * ( side.x * vec3( 0.0, a ) + side.y * vec3( b.x, 0.0, b.y ) + side.z * vec3( c, 0.0 ) );
          #ifdef PALM
            slope *= 1.0 - 0.6 * smoothstep( 0.15, - 0.35, o.z );      // the lines inside the wrist, and the palm's: shallow. Skin lets light through, so a furrow is a darker line and has no bright bank
            slope += vec3( crease.rg - 0.50196, 0.0 ) * 0.4;
          #endif
          slope *= 0.75 * ( 1.0 - nail ); slope -= o * dot( o, slope );
          #ifdef PALM
            normal = normalize( normal - normalMatrix * slope / length( normalMatrix[ 0 ] ) );      // this arm is turned palm up, and its skin's relief with it: by the camera alone every furrow would be lit as a ridge
          #else
          normal = normalize( normal - ( viewMatrix * vec4( slope, 0.0 ) ).xyz );
          #endif
          // the folds on the fingers, from how their height changes across the picture
          vec3 dx = dFdx( vViewPosition ), dy = dFdy( vViewPosition ), rx = cross( dy, normal ), ry = cross( normal, dx ); float det = dot( dx, rx ), h = 0.07 * nail; vec2 lean = 0.16 * fold.yz;
          vec3 grad = sign( det ) * ( ( dFdx( h ) + dot( lean, dFdx( vFinger.xy ) ) ) * rx + ( dFdy( h ) + dot( lean, dFdy( vFinger.xy ) ) ) * ry ); if ( digit > 0.02 ) normal = normalize( abs( det ) * normal + grad );
        }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          {
            // Light goes in, scatters and comes out a few millimetres on, the red of it furthest: past the edge of the light
            // the skin glows warm instead of going grey, and so do thin edges against it.
            #ifdef BARE
              const float hold = 0.0, near = 0.0;
            #else
            float hold = dot( vArm - ${ringAt}, ${ringWay} ), near = 1.0 - smoothstep( ${RING.near.map(q => q.toFixed(1)).join(', ')}, distance( vArm, ${ringAt} ) );   // the ring's edge
            #endif
            vec3 open = pow( vec3( ( 1.0 - 0.94 * shut ) * vOpen * ( 1.0 - 0.55 * near * exp( - pow( max( abs( hold ) - ${RING.half.toFixed(1)}, 0.0 ) / 1.1, 2.0 ) ) ) ), vec3( 0.7, 1.0, 1.12 ) );
            #ifdef SLEEVED
              { float d = dot( vArm - hemAt, hemWay ) * girth; open *= 1.0 - vec3( 0.62, 0.74, 0.78 ) * exp( - max( d, 0.0 ) / 5.5 ); }
            #endif
            float edge = pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 3.0 );
            #if NUM_DIR_LIGHTS > 0
              vec3 lamp = directionalLights[ 0 ].direction, sent = RECIPROCAL_PI * directionalLights[ 0 ].color; float nl = dot( geometryNormal, lamp ), w = saturate( ( nl + 0.42 ) / 1.42 );
              float held = 1.0;
              #ifdef HELD
                held = held_; vec3 bleed = pow( vec3( held ), vec3( 0.62, 1.0, 1.15 ) ) - held; reflectedLight.directDiffuse += material.diffuseColor * sent * max( nl, 0.0 ) * bleed;      // the edge of a shadow is red for the same reason
              #endif
              reflectedLight.directDiffuse += material.diffuseColor * sent * vec3( 0.52, 0.22, 0.15 ) * max( w * w - max( nl, 0.0 ), 0.0 ) * mix( 0.25, 1.0, held );
              // thin edges with a strong light behind them let some through, and it comes out red: fingers, and the web of the thumb
              float thin = pow( saturate( - dot( geometryViewDir, lamp ) * 0.6 + 0.4 ), 2.0 ) * edge * ( 0.35 + 0.65 * digit ); reflectedLight.directDiffuse += sent * vec3( 0.85, 0.22, 0.09 ) * thin * 0.9;
              // the down again, and the skin's own oil: a broad pale sheen where the light comes in low
              float graze = pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 2.0 ) * saturate( nl + 0.15 ) * ( 1.2 - saturate( nl ) ); reflectedLight.directSpecular += sent * held * graze * vec3( 0.34, 0.31, 0.29 );
            #endif
            // down on the skin, too fine to see, catches light that grazes it: a soft sheen, not a gloss
            #if NUM_DIR_LIGHTS > 1
              reflectedLight.directSpecular += edge * 0.05 * directionalLights[ 1 ].color * saturate( dot( geometryNormal, directionalLights[ 1 ].direction ) + 0.35 );
            #endif
            // whoever wears it stands on the thumb's side, and takes that side's light from the room
            #ifdef PALM
              float body = 1.0 - 0.3 * smoothstep( 0.1, 1.0, dot( normalize( vOut ), vec3( -0.2, 0.93, -0.3 ) ) );      // here on the little finger's
            #else
            float body = 1.0 - 0.42 * smoothstep( 0.05, 1.0, dot( normalize( vOut ), ${grips ? vec(LATTE.place(0, 0, -1)) : 'vec3( 0.0, -0.88, -0.47 )'} ) );
            #endif
            reflectedLight.indirectDiffuse *= vec3( 0.95, 0.86, 0.82 ) * open * pow( vec3( body ), vec3( 0.8, 1.1, 1.2 ) ) * ( 1.0 + edge * vec3( 0.30, 0.10, 0.05 ) );
            reflectedLight.directDiffuse *= mix( vec3( 1.0 ), open, 0.6 );
            reflectedLight.indirectSpecular *= open; reflectedLight.directSpecular *= open.g;
          }`);
    };
    return m;
  }

  // Fine sparse hair on the forearm: ribbons a few hundredths of a millimetre wide, drawn at least most of a pixel wide and as
  // much fainter, so that from arm's length they all but vanish.
  // The slider (wrist-look.js, hairOf): at HAIR they are the ones there always were; below it some of those, shorter; above it all of
  // them and others between them, longer and a little thicker. None reaches the watch: one that would is cut off a millimetre from it.
  function hairShape() {
    const { many, long: far } = hairOf(look.hair), own = grown.own ||= made.hairs(rng(HAIR_SEED)), n = Math.round(own.length * Math.min(1, many)), extra = Math.round(own.length * Math.max(0, many - 1) * fine), k = mm / GIRTH;
    grown.more ||= made.moreHairs(rng(23));
    const list = extra ? [...own, ...grown.more(extra).slice(0, extra)] : own.slice(0, n), stop = worn && !holds ? watchFrom / k - 1 : Infinity;
    const P = new Float32Array(list.length * 24), T = new Float32Array(list.length * 24), N = new Float32Array(list.length * 24), E = new Float32Array(list.length * 16), I = new Uint32Array(list.length * 18); let v = 0, q = 0;
    for (const { root, way, lift, long: long_, bend: bend_ } of list) {
      let long = long_ * far; const bend = far > 1 ? bend_ / far : bend_; if (look.hair > HAIR && root[0] + way[0] * long > stop) { long = (stop - root[0]) / way[0]; if (!(long > 1.2)) continue; }
      for (let i = 0; i < 4; i++) {
        const t = i / 3, up = bend * long * t * (1 - 0.55 * t), lean = bend * (1 - 1.1 * t);
        if (i) for (const c of [v - 2, v - 1, v + 1, v - 2, v + 1, v]) I[q++] = c;
        for (const e of [-1, 1]) { for (let j = 0; j < 3; j++) { P[3 * v + j] = root[j] + way[j] * long * t + lift[j] * up; T[3 * v + j] = way[j] + lift[j] * lean; N[3 * v + j] = lift[j]; } E[2 * v] = e; E[2 * v + 1] = t; v++; }
      }
    }
    const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(I.slice(0, q), 1));
    for (const [n, a, k] of [['position', P, 3], ['way', T, 3], ['normal', N, 3], ['edge', E, 2]]) g.setAttribute(n, new THREE.BufferAttribute(a.slice(0, v * k), k));
    return g;
  }
  /** The hairs as the slider, the wrist and the watch are now. */
  function grow() {
    if (!hair) return; const key = `${look.hair}|${look.hair > HAIR ? `${mm}|${worn && !holds ? watchFrom.toFixed(1) : ''}` : ''}`; if (key === grown.key) return;
    grown.key = key; const g = hairShape(); hair.geometry.dispose(); hair.geometry = g; hair.material.uniforms.thick.value = hairOf(look.hair).wide;
  }
  function makeHair(own = null) {      // own: its hairs, where a worker has them
    grown = { own, more: null, key: '' }; const g = new THREE.BufferGeometry();
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { pixel: { value: 1 }, thick: { value: 1 }, sun: { value: new THREE.Vector3() }, sky: { value: new THREE.Vector3() }, day: { value: 1 }, strand: { value: new THREE.Vector3() }, gleam: { value: 1 }, hemAt: arm.material.userData.hemAt, hemWay: arm.material.userData.hemWay },
      vertexShader: `attribute vec3 way; attribute vec2 edge; uniform float pixel, thick; uniform vec3 hemAt, hemWay; varying vec3 vWay, vN, vE; varying float vA;
        void main() {
          vec4 p = modelViewMatrix * vec4( position, 1.0 ); vec3 d = normalize( normalMatrix * way ); vec2 s = normalize( vec2( - d.y, d.x ) + 1e-5 );
          float real = 0.026 * thick * ( 1.0 - 0.8 * edge.y ), wide = max( real, 0.55 * pixel * - p.z ); vA = real / wide * smoothstep( 0.0, 0.2, edge.y );
          p.xy += s * edge.x * wide; vWay = normalize( way ); vN = normal; vE = normalize( cameraPosition - ( modelMatrix * vec4( position, 1.0 ) ).xyz );
          #ifdef SLEEVED
            vA *= step( 0.5, dot( position - hemAt, hemWay ) );   // none through the cloth
          #endif
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `uniform vec3 sun, sky, strand; uniform float day, gleam; varying vec3 vWay, vN, vE; varying float vA;
        float shine( vec3 l, float n ) { float c = dot( normalize( vWay ), normalize( l + vE ) ); return pow( sqrt( max( 0.0, 1.0 - c * c ) ), n ) * smoothstep( -0.3, 0.4, dot( vN, l ) ); }
        void main() {
          vec3 c = strand * ( 0.4 + 0.6 * max( dot( vN, sun ), 0.0 ) ) + gleam * vec3( 0.36, 0.26, 0.17 ) * shine( sun, 40.0 ) + gleam * vec3( 0.12, 0.12, 0.12 ) * shine( sky, 24.0 );
          gl_FragColor = vec4( c * day, min( 0.85, vA * sqrt( vA ) * 1.5 ) );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    hair = new THREE.Mesh(g, m); hair.name = 'wrist hair'; hair.raycast = () => {}; hair.renderOrder = 2; arm.add(hair); grow();
  }

  // The wedding band: plain yellow gold, 4.8 mm wide, a little domed.
  // The tone and the band chosen, put on what is there. The other tones are a branch of the skin's shader (TONED), so that the
  // first, the owner's, is drawn by the very lines it always was; no band is another (BARE), and a finger no band has pressed.
  let banded = null, plain = null;         // where the finger that wears it lies in the mesh; its corners with a band and without
  function wearLook() {
    const t = TONES[look.skin - 1], b = BANDS[look.ring], bare = !b.swatch, m = arm.material, u = m.userData, h = hair.material.uniforms;
    if (t.base) { u.base.value.set(...t.base); u.palm.value.set(...t.palm); u.flush.value.set(...t.flush); u.bed0.value.set(...t.bed); u.shows.value.set(t.vein, t.freckle); }
    h.strand.value.set(...(t.hair || [0.30, 0.165, 0.09])); h.gleam.value = t.base ? t.gleam : 1;
    if (t.base) room.state.skin.value.set(t.base[0] * 0.87, t.base[1] * 1.02, t.base[2] * 1.14); else room.state.skin.value.set(0.80, 0.62, 0.53);
    for (const [d, yes] of [['TONED', !!t.base], ['BARE', bare]]) if (yes !== (d in m.defines)) { if (yes) m.defines[d] = ''; else delete m.defines[d]; m.needsUpdate = true; }
    ring.visible = !bare; if (!bare) { const m_ = (ring.metal || ring).material; m_.color.set(b.color); m_.roughness = b.roughness + (look.wear === 'worn' ? 0.09 : 0); m_.userData.wear(look.wear === 'worn'); }
    if (holds) { if (lain && bare !== lain.bare && on && worn) settle(worn); if (lain) lain.bare = bare; return; }
    if (bare !== (plain !== null && plain.on)) {
      const g = arm.geometry.attributes, names = ['position', 'normal', 'finger', 'open'];
      if (!plain) plain = { on: false, without: made.bareFinger(), with: Object.fromEntries(names.map((n) => [n, g[n].array.slice(banded[0] * g[n].itemSize, banded[1] * g[n].itemSize)])) };
      for (const n of names) { g[n].array.set((bare ? plain.without : plain.with)[n], banded[0] * g[n].itemSize); g[n].needsUpdate = true; }
      plain.on = bare;
    }
  }
  let ring = null, mirrors = [];           // the ring, and what of it mirrors the room: its metal and its stones
  /** The ring where its finger is now: the open hand's fingers close as far as the watch lets them. */
  function seat({ at, way, up }) {
    ring.position.set(...at);
    const y = new THREE.Vector3(...way), z = new THREE.Vector3(...up).addScaledVector(y, -y.dot(v.set(...up))).normalize(); ring.quaternion.setFromRotationMatrix(M.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
    const u = arm.material.userData; if (u.ringAt) u.ringAt.value.set(...at); if (u.ringWay) u.ringWay.value.set(...way);
  }
  function makeRing() {
    if (is === 'f') { ring = woman.makeRings(made.RING, (own) => ringMetal(room.state.skin, own)); ring.metal.onBeforeRender = ring.metal.material.userData.place; arm.add(ring); mirrors = ring.children.map((o) => o.material); return; }
    const at = [], n = 14, RING = made.RING, r = RING.r - 0.2;
    at.push([r, -2.4]); for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * Math.PI; at.push([r + 0.75 + 0.75 * Math.cos(a) ** 0.7, 2.4 * Math.sin(a)]); } at.push([r, 2.4]);
    const g = new THREE.LatheGeometry(at.map(([x, y]) => new THREE.Vector2(x, y)), 96);
    ring = new THREE.Mesh(g, ringMetal(room.state.skin, RING.r)); ring.onBeforeRender = ring.material.userData.place; mirrors = [ring.material];
    arm.add(ring); seat(RING); ring.receiveShadow = true; ring.raycast = () => {}; ring.name = 'wrist ring';
  }

  // ---- The room behind ---------------------------------------------------------------------------------------------------
  const eye = new THREE.PerspectiveCamera(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene(), size = new THREE.Vector2();
  let sharp = null, blurred = null, quad = null, behind = null, soften = null, far_ = null;      // far_: the room out of focus, as behind draws it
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
          float d = texture2D( map, vUv ).a, r = 0.0165 * clamp( 1.0 - focus / max( d, focus ), 0.12, 1.0 ); vec4 s = vec4( 0.0 );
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
    far_ = behind.material; behind.material = room.plain || far_; behind.frustumCulled = false; behind.renderOrder = -1000; behind.raycast = () => {}; behind.name = 'wrist room';
    quad = new THREE.Mesh(g, soften); quad.frustumCulled = false; quadScene.add(quad);
  }
  /** Draws the room as the camera sees it now, ready for the frame. */
  function backdrop() {
    for (const m of mirrors) m.envMapIntensity = scene.environmentIntensity;      // a map of its own is not dimmed with the room, so a ring would glow in the evening
    if (moved) lamps(); domed(); if (room.taken) room.taken(grips);
    renderer.getDrawingBufferSize(size); behind.material = room.plain || far_; hairLight(); if (room.plain) { room.state.dusk.value = Number(shone().name === 'dusk'); drawn.calls = drawn.triangles = 1; return; }      // a plain backdrop is one triangle of the picture itself
    const h = Math.max(1, Math.min(600, Math.round(size.y / 2))), w = Math.max(1, Math.round(h * size.x / size.y));
    if (sharp.samples !== (room.fine || 0)) { sharp.dispose(); sharp.samples = room.fine || 0; }      // things close behind the watch are hardly blurred, and their edges would show steps
    if (sharp.width !== w || sharp.height !== h) { sharp.setSize(w, h); blurred.setSize(w, h); }
    eye.position.copy(camera.position).multiplyScalar(0.001); eye.quaternion.copy(camera.quaternion); eye.updateMatrixWorld(true);
    eye.fov = camera.fov; eye.zoom = camera.zoom; eye.aspect = camera.aspect; eye.view = camera.view; eye.near = 0.05; eye.far = 30; eye.updateProjectionMatrix();
    const was = { target: renderer.getRenderTarget(), clear: renderer.autoClear, shadows: renderer.shadowMap.autoUpdate };
    room.state.dusk.value = 0;
    renderer.shadowMap.autoUpdate = false; renderer.autoClear = true;
    renderer.setRenderTarget(sharp); renderer.render(room.scene, eye);
    drawn.calls = renderer.info.render.calls; drawn.triangles = renderer.info.render.triangles;
    soften.uniforms.map.value = sharp.texture; soften.uniforms.aspect.value = behind.material.uniforms.aspect.value = w / h;
    soften.uniforms.focus.value = camera.position.length() * 0.001;
    renderer.setRenderTarget(blurred); renderer.render(quadScene, flat);
    renderer.setRenderTarget(was.target); renderer.autoClear = was.clear; renderer.shadowMap.autoUpdate = was.shadows;
  }
  /** The hairs are lit by the room's two main lamps. */
  function hairLight() {
    const h_ = hair.material.uniforms; h_.pixel.value = 2 * Math.tan(camera.fov * D / 2) / camera.zoom / size.y; const l = shone();
    h_.day.value = l.hair * brighter(0); h_.sun.value.set(...l.dir).applyQuaternion(pose); h_.sky.value.set(0, 0.3, 0.95).applyQuaternion(pose);
  }
  const drawn = { calls: 0, triangles: 0 }, rooms = {};      // rooms: those made so far
  function enterRoom() { room = rooms[look.scene] || (rooms[look.scene] = SCENES[look.scene].make()); room.light(shone()); room.pose(pose); room.state.own.value = is === 'f' ? mm / GIRTH : 1; }

  // ---- Light -----------------------------------------------------------------------------------------------------------
  // The light chosen (wrist-light.js), worked out for the scene and for where the reader has put the sun.
  let shines = null, shinesFor = '', quick = false, since = 0, faded = 1;      // quick: a slider is on its way, and the map can wait; since: when the lights went out
  const shone = () => {
    const k = `${look.scene}|${look.lit}|${look.sun || ''}`; if (k !== shinesFor) { shines = resolve(look, SCENES[look.scene]); shinesFor = k; } return shines;
  };
  let heldAs = 'wearer';                   // the stop whose pose the map now worn was made for
  let mapped = '';                         // the wrist and the height of the watch over it that the maps were made for
  function freeMaps() { for (const k in maps) { maps[k].dispose(); delete maps[k]; } }
  /** How high over the watch's middle the room is taken in from: over the glass, and over the cloth where a cuff lies on it. */
  const eyeOver = () => Math.max(held.top + 14, under && sleeve ? sleeve.cut.wrap(Math.min(0, sleeve.cut.from) - 2, 0) + arm.position.z + 4 : -Infinity);
  function mapOf(name, steel = false) {      // steel: the one for metal, where the room has one
    shone(); const key = (STOPS[name].lies ? name : stopOf(name).tip ? 'held' : 'level') + (steel ? '|steel' : '') + `|lit ${shinesFor}`, now = `${mm}|${held.top}|${holds}|${grips}|${sleeve ? sleeve.as : ''}`;
    if (now !== mapped) { freeMaps(); mapped = now; }      // another size of wrist, or a watch that sits higher
    if (!maps[key]) {
      for (const k in maps) if (!k.endsWith(shinesFor)) { maps[k].dispose(); delete maps[k]; }      // one light's at a time
      room.pose(poseOf(name)); room.state.gain.value = 1 / shines.env;
      if (room.taken) room.taken(grips);
      maps[key] = room.bake(renderer, arm, holds ? (STOPS[name].over ? -14 : 14) : eyeOver(), sleeve, steel, cup && { mesh: cup, plain: CLAY }); if (caseRoom !== 512) goesBy(maps[key], caseRoom);
      room.state.gain.value = 1; room.pose(pose);
    }
    return maps[key].texture;
  }
  // Some steel here has the tint taken out of what it mirrors (its shader weighs the colours, 0.7152 for green), to look a
  // neutral grey under the studio's lamps. In a room lit by one warm lamp a neutral grey looks blue, so it warms with the rest.
  const v3_ = new THREE.Color();
  const greyed = (m) => m.metalness > 0.5 && String(m.onBeforeCompile).includes('0.7152') && Math.max(m.color.r, m.color.g, m.color.b) - Math.min(m.color.r, m.color.g, m.color.b) < 0.12;
  // Matt paint gives back what light falls on it, and this room's maps give it less of that than the studio does: a cream dial went tan.
  const PAINT = 1.35;
  const painted = (m) => m.metalness < 0.5 && !m.transparent && !(m.userData && m.userData.lume);
  const warm = () => { if (dressed) for (const [m, was] of dressed) if (was.color) { m.color.copy(was.color); if (!was.paint) m.color.multiply(v3_.setRGB(...shone().grey)); } };
  const spin = new THREE.Euler();
  let dressed = null;                      // Map(material -> what it had)
  /** Puts the room on the watch's materials that carry a room of their own, and turns down what a bright one would wash out. */
  function wear(group, strength) {
    bare(); if (!on || !group) return;
    dressed = new Map();
    group.traverse((o) => {
      for (const m of [].concat(o.material || [])) {
        if (!m.isMeshStandardMaterial || dressed.has(m)) continue;
        dressed.set(m, { envMap: m.envMap, intensity: m.envMapIntensity, rotation: m.envMapRotation.clone(), color: greyed(m) || painted(m) ? m.color.clone() : null, paint: painted(m) });
        const clear = m.transparent && m.metalness < 0.5;
        m.envMapIntensity = strength * (clear ? 0.5 : m.metalness < 0.5 ? (m.roughness >= 0.45 ? PAINT : 0.95) : m.defines && 'BRUSHED_ROOM' in m.defines && !room.steel ? 1.35 : 1);   // where the metal has no map of its own, brushed steel would sit back
      }
    });
    hang(); warm(); dome.wear(group);
  }
  /** Takes the room off `copy`, a copy made of the material `m` while m wore it. */
  function strip(copy, m) {
    const was = dressed && dressed.get(m);
    if (was) { copy.envMap = was.envMap; copy.envMapIntensity = was.intensity; copy.envMapRotation.copy(was.rotation); if (was.color) copy.color.copy(was.color); }
  }
  function bare() {
    if (dressed) for (const m of dressed.keys()) strip(m, m);
    dressed = null; dome.bare();
  }
  /** The map for the pose and hour now, turned by what the arm has moved since the pose it was made for. */
  function hang() {
    if (quick && scene.environment) return;
    const map = mapOf(heldAs), forMetal = room.steel && dressed ? mapOf(heldAs, true) : map;
    spin.setFromQuaternion(q.copy(poseOf(heldAs)).invert().premultiply(pose));
    scene.environment = map; scene.environmentRotation.copy(spin);
    if (dressed) for (const m of dressed.keys()) { m.envMap = m.metalness >= 0.5 ? forMetal : map; m.envMapRotation.copy(spin); }
    for (const m of mirrors) { m.envMap = room.steel ? forMetal : null; m.envMapRotation.copy(spin); }
  }
  let lit = null, moved = false;           // the stage's lamps as it last set them; whether the room has changed since
  function light(lamps_) {
    lit = Object.entries(lamps_).map(([k, l]) => ({ k, l, full: l.intensity, far: l.position.distanceTo(l.target.position) })); moved = false;
    for (const one of lit) place(one);
    if (look.bright) renderer.toneMappingExposure *= brighter(look.bright);      // the stage has just set it
    dusken();
  }
  function place({ k, l, full, far }) {
    const c = shone(), w = k === 'key' ? { dir: c.dir, share: c.key.share, color: c.key.color } : c[k];
    if (l.shadow && k === 'key') { l.shadow.radius = c.key.soft; l.shadow.intensity = c.key.shade; }
    l.intensity = full * w.share; l.color.set(w.color);
    l.position.copy(l.target.position).addScaledVector(v.set(...w.dir).normalize().applyQuaternion(pose), far);
  }
  /** What a domed crystal does to the lamps (kit/dome.js), in a light that is hard enough for it. */
  function domed() {
    const c = shone(); dome.before(lit && c.lens ? lit.map(({ k, l }) => ({ dir: v3_two.subVectors(l.position, l.target.position).toArray(), share: c[k].share, wide: c[k].wide })) : null, quick || stirring);
  }
  /** The lamps for a room or a light chosen while the watch is worn. The stage sets them for a new pose or watch. */
  function lamps() { for (const one of lit || []) place(one); }
  let retina = null, stirring = false; const v3_two = new THREE.Vector3(), dome = makeDome({ renderer, scene, camera, frozen, ready: ask.drawn, gently: true, ...(fine < 0.8 && { size: 512 }) });      // stirring: the arm is on its way to another pose
  const mood = { color: new THREE.Color(), dir: new THREE.Vector3() };       // the stage and night.js hold this one
  function dusken() {
    const c = shone(), rim = (lit || []).find((o) => o.k === 'rim');
    // The lamps are as the condition has them, and night.js is only to light the lume and put out what else lights itself.
    Object.assign(mood, { follows: true, env: c.dark ? c.env ** (1 / c.dark) : 1, lamp: 1, core: glows(c), halo: [0.30, 0.055, 0.012, 0].map((x) => x * Math.min(1, c.lume / 0.6) ** 1.5), strength: rim ? rim.l.intensity : 0 }); mood.color.set(c.rim.color); mood.dir.set(...c.rim.dir).normalize().applyQuaternion(pose);
  }
  /** How strong the lume looks: in the new moon it fades from the moment the lights go out, a minute for every second, or as long as the reader has set. */
  function glows(c) {
    if (c.moves !== 'since') return c.lume;
    const min = look.sun ? look.sun[0] : frozen || !since ? 0 : Math.min(480, (performance.now() - since) / 1000); return faded = c.lume * lumeAfter(min);
  }
  dusken();

  // ---- The panel ----------------------------------------------------------------------------------------------------------
  const panel = document.createElement('div'), keys = {}, note = document.createElement('span');
  {
    panel.className = 'watch3d-wrist'; panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'On the wrist');
    panel.style.display = 'none';
    const row = (label) => { const r = document.createElement('div'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', label); panel.append(r); return r; };
    const key = (r, text, label, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.title = label; b.setAttribute('aria-label', label.startsWith(text) ? label : `${text}: ${label}`); b.addEventListener('click', act); r.append(b); return b; };
    const at = row('Where you look from');
    keys.wearer = key(at, 'Wearer', 'Looking down at your own wrist', () => ask.stop('wearer'));
    keys.far = key(at, 'Room', 'Your wrist and the room around it', () => ask.stop('far'));
    keys.above = key(at, 'Above', 'From straight above', () => ask.stop('above'));
    keys.side = key(at, 'Side', 'From the side, to see how high it sits', () => ask.stop('side'));
    keys.cuff = key(at, 'Cuff', 'From the hand, to look in under a cuff', () => ask.stop('cuff'));
    keys.hand = key(at, 'In hand', 'Lying in your hand, dial up', () => ask.stop('hand'));
    keys.handback = key(at, 'Case back', 'Lying in your hand, turned over to show the back', () => ask.stop('handback'));
    container.append(panel);
  }
  // The wrist itself: which arm, its size, its skin and the ring, each with its name and what is chosen now in words. In the stage's
  // row of controls, not over the picture.
  const choices = document.createElement('div'), swatches = { scene: {}, arm: {}, skin: {}, ring: {}, wear: {}, shirt: {}, cuff: {} }, chosen = {}, cloths = { of: '', keys: null, now: null, all: {} }; let hairs = null, styles_ = null;
  const saveUi = {};
  // Its light: a block of its own, which stands wherever it is put.
  const lights = makeLightPanel({ name: addSceneSection ? '' : 'Light', ask: (l, passing) => ask.look(l, passing), read() {
    const c = shone(); return { lit: look.lit, lights: SCENES[look.scene].lights, stands: c.stands, moves: c.moves, since: look.sun ? look.sun[0] : 0, bright: look.bright, warm: look.warm };
  } });
  const makePress = (to, label, title, act) => { const b = document.createElement('button'); b.type = 'button'; b.title = title; b.setAttribute('aria-label', label); b.addEventListener('click', act); to.append(b); return b; };
  {
    const el = (tag, cls, ...inside) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
    choices.className = 'w3-wrist'; choices.style.display = 'none';
    const group = (name, words) => {
      const now = el('span', 'w3-now'), g = el('div', 'w3-choice', el('span', 'w3-name', el('b', '', name), now)), keys_ = el('div', 'w3-swatches');
      for (const w of words) now.append(el('span', '', w));     // all of them, one showing: the row keeps the widest one's width
      g.setAttribute('role', 'group'); g.setAttribute('aria-label', name); g.append(keys_); choices.append(g); return [keys_, now];
    };
    const press = makePress;
    {
      const row = el('div', 'w3-choice w3-save'), top = el('b', ''), stateNow = el('span', 'w3-now'), name = el('span', 'w3-name', top, stateNow), btns = el('div', 'w3-save-btns');
      row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Saved arm'); stateNow.setAttribute('role', 'status');
      btns.addEventListener('click', (ev) => ev.stopPropagation());   // swapping buttons inside tell() detaches ev.target before document's outside-click listener sees it
      const saveB = press(btns, 'Save this arm', 'Save this arm for future visits', () => {
        if (saveArm(currentArm())) { saved = currentArm(); armSource = 'saved'; saveErr = false; keepVisitArm(saved); tell(); if (ask.arm) ask.arm('save'); }
        else { saveErr = true; tell(); }
      });
      saveB.className = 'w3-save-main';
      const forgetB = press(btns, 'Forget saved arm', 'Return to a random arm each visit', () => {
        forgetArm(); saved = null; armSource = 'random'; saveErr = false; keepVisitArm(currentArm()); tell(); if (ask.arm) ask.arm('forget');
      });
      forgetB.className = 'w3-save-sub';
      const randB = press(btns, 'New random arm', 'Draw another random arm now', () => {
        const next = rerollVisitArm(currentArm()); armSource = 'random'; saveErr = false;
        if (ask.arm) ask.arm('random', next); else ask.look(next);
      });
      randB.className = 'w3-save-sub w3-save-rand'; randB.textContent = 'New random';
      row.append(name, btns); choices.append(row);
      Object.assign(saveUi, { top, now: stateNow, btns, save: saveB, forget: forgetB, rand: randB, shown: '' });
    }
    const [scenes, sceneNow] = group('Scene', Object.values(SCENES).map((s) => s.said)); chosen.scene = sceneNow; scenes.parentElement.classList.add('w3-size');
    for (const [id, s] of Object.entries(SCENES)) (swatches.scene[id] = press(scenes, `Scene: ${s.name}`, s.name, () => ask.look({ scene: id }))).textContent = s.word || s.name.split(' ')[0];
    for (const [id, b] of Object.entries(swatches.scene)) b.dataset.scene = id;
    if (addSceneSection) addSceneSection({ id: 'room', name: 'Room', el: scenes.parentElement, shown: () => on });      // the page's Scene menu takes the row out of these settings; a page without one keeps it here
    if (addSceneSection) addSceneSection({ id: 'light', name: 'Light', el: lights.el, shown: () => on }); else choices.append(lights.el);      // and the light with it
    const [arms, armNow] = group('Arm', Object.values(ARMS).map((a) => a.name)); chosen.arm = armNow; arms.parentElement.classList.add('w3-size');
    for (const [id, a] of Object.entries(ARMS)) (swatches.arm[id] = press(arms, `Arm: ${a.name}`, `${a.name} arm`, () => ask.look({ arm: id }))).textContent = a.name;
    const [size, said] = group('Wrist size', []); said.append(note); note.setAttribute('role', 'status'); size.parentElement.classList.add('w3-size');
    press(size, 'Smaller wrist', 'Smaller wrist', () => ask.size(step(-1))).textContent = 'Smaller';
    press(size, 'Larger wrist', 'Larger wrist', () => ask.size(step(1))).textContent = 'Larger';
    const [styles, styleNow] = group('Sleeve', Object.values(STYLES).map((t) => t.name)); chosen.shirt = styleNow; styles_ = styles; styles.parentElement.classList.add('w3-size', 'w3-styles');
    for (const [id, t] of Object.entries(STYLES)) (swatches.shirt[id] = press(styles, `Sleeve: ${t.name}`, t.name, () => ask.look({ shirt: id }))).textContent = t.word;
    if (typeof ResizeObserver === 'function') new ResizeObserver(showStyle).observe(styles);      // as the settings open
    [cloths.keys, cloths.now] = group('Color', ['']); cloths.keys.parentElement.classList.add('w3-cloths');
    const [cuffs, cuffNow] = group('Cuff', [...Object.values(CUFFS).map((c) => c.said), 'Stops at the case', 'No cuff']); chosen.cuff = cuffNow; cuffs.parentElement.classList.add('w3-size', 'w3-cuffs'); cuffNow.setAttribute('role', 'status');
    for (const [id, c] of Object.entries(CUFFS)) (swatches.cuff[id] = press(cuffs, `Cuff: ${c.said}`, c.said, () => ask.look({ cuff: id }))).textContent = c.name;
    const [skins, skinNow] = group('Skin tone', TONES.map((t) => t.name));
    {
      const [row, now] = group('Arm hair', ['None', 'Very light', 'Light', 'Medium', 'Thick', 'Heavy']), s = hairs = el('input', 'w3-slide'); hairs.now = now; s.type = 'range'; s.min = 0; s.max = 100; s.step = 5; s.setAttribute('aria-label', 'Arm hair'); s.title = 'Arm hair, from none to heavy';
      let due = 0; s.addEventListener('input', () => { if (!due) due = requestAnimationFrame(() => { due = 0; ask.look({ hair: Number(s.value) }, true); }); }); s.addEventListener('change', () => { cancelAnimationFrame(due); due = 0; ask.look({ hair: Number(s.value) }, false); });
      row.append(s);
    }
    const [rings, ringNow] = group('Wedding band', Object.values(BANDS).map((b) => b.name)); rings.parentElement.classList.add('w3-ring');
    chosen.skin = skinNow; chosen.ring = ringNow;
    TONES.forEach((t, i) => { const b = swatches.skin[i + 1] = press(skins, `Skin tone: ${t.name}`, t.name, () => ask.look({ skin: i + 1 })), dot = el('i', 'w3-tone'); dot.style.background = t.swatch; b.append(dot); });
    for (const [id, t] of Object.entries(BANDS)) { const b = swatches.ring[id] = press(rings, `Wedding band: ${t.name}`, t.name, () => ask.look({ ring: id })), dot = el('i', t.swatch ? 'w3-band' : 'w3-band w3-none'); if (t.swatch) dot.style.borderColor = t.swatch; b.append(dot); }
    const [wears, wearNow] = group('Band wear', Object.values(WEARS).map((w) => w.name)); chosen.wear = wearNow; wears.parentElement.classList.add('w3-size', 'w3-wear');
    for (const [id, w] of Object.entries(WEARS)) (swatches.wear[id] = press(wears, `Wedding band: ${w.name}`, w.said, () => ask.look({ wear: id }))).textContent = w.name;
  }
  const given = new Map();
  /** The rows other parts of the kit gave to these settings (addWristSection in stage.js), after its own: { id, name, el, shown, now }. */
  function sections(parts) {
    for (const p of parts) {
      let r = given.get(p.id);
      if (!r || r.el !== p.el) {
        if (r) r.row.remove();
        const row = document.createElement('div'), head = document.createElement('span'), name = document.createElement('b'), now = document.createElement('span');
        row.className = 'w3-choice w3-size'; row.dataset.section = p.id; row.setAttribute('role', 'group'); row.setAttribute('aria-label', p.name);
        head.className = 'w3-name'; name.textContent = p.name; now.className = 'w3-now'; head.append(name, now); row.append(head, p.el); choices.append(row);
        given.set(p.id, r = { el: p.el, row, now });
      }
      const words = p.now ? p.now() : ''; if (r.now.textContent !== words) r.now.textContent = words;
      r.row.style.display = !p.shown || p.shown() ? '' : 'none';
    }
  }
  /** The next size up or down: every 5 mm, and the wrist this arm was made for, so that one can always be come back to. */
  function step(by) {
    const GIRTH = ARMS[look.arm].home;
    const next = by < 0 ? mm - (mm % 5 || 5) : mm + (5 - mm % 5);
    return (GIRTH - mm) * by > 0 && (next - GIRTH) * by > 0 ? GIRTH : next;
  }
  /** On a phone the sleeves are one line that runs on sideways: the one worn is brought into sight. */
  function showStyle() {
    const row = styles_, b = swatches.shirt[look.shirt]; if (!row || !b || !row.clientWidth || row.scrollWidth <= row.clientWidth) return;
    const x = b.offsetLeft - row.offsetLeft; if (x < row.scrollLeft || x + b.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = x - 24;
  }
  function tell() {
    const style = STYLES[look.shirt];
    if (cloths.of !== look.shirt) {      // each style has cloths of its own
      cloths.of = look.shirt; cloths.all = {}; cloths.keys.replaceChildren();
      for (const [id, c] of Object.entries(style.cloths)) { const b = cloths.all[id] = makePress(cloths.keys, `Color: ${c.name}`, c.name, () => ask.look({ cloth: id })), dot = document.createElement('i'); dot.className = 'w3-tone'; dot.style.background = c.swatch; b.append(dot); }
    }
    showStyle();
    for (const id in cloths.all) cloths.all[id].setAttribute('aria-pressed', String(id === look.cloth));
    const c = style.cloths[look.cloth]; cloths.now.textContent = c ? c.word || c.name : 'None';
    hairs.value = look.hair; hairs.style.setProperty('--at', `${look.hair}%`); const said = hairSaid(look.hair); hairs.setAttribute('aria-valuetext', said); for (const w of hairs.now.children) w.classList.toggle('w3-not', w.textContent !== said);
    note.textContent = `${(mm / 25.4).toFixed(1)} in · ${(mm / 10).toFixed(1)} cm`;
    for (const n of NAMES) { const here = n === stop; keys[n].setAttribute('aria-pressed', here ? 'true' : 'false'); }
    lights.tell();
    for (const k in swatches) Object.entries(swatches[k]).forEach(([id, b], i) => { const here = id === String(look[k]); b.setAttribute('aria-pressed', here ? 'true' : 'false'); chosen[k].children[i].classList.toggle('w3-not', !here); });
    const cuffNow = !style.cuffed ? 4 : under && under.stops && look.cuff !== 'back' ? 3 : Object.keys(CUFFS).indexOf(look.cuff);
    [...chosen.cuff.children].forEach((w, i) => w.classList.toggle('w3-not', i !== cuffNow)); for (const b of Object.values(swatches.cuff)) b.disabled = !style.cuffed;
    for (const b of Object.values(swatches.wear)) b.disabled = look.ring === 'none';
    const matchesSaved = !!(saved && armEqual(currentArm(), saved)), edited = !!(saved && !matchesSaved);
    let showBtns;
    if (saveErr) {
      saveUi.top.textContent = armSource === 'link' ? 'From link' : saved ? 'Saved arm' : 'Random arm';
      saveUi.now.textContent = 'Could not save';
      saveUi.save.textContent = 'Could not save'; saveUi.save.setAttribute('aria-label', 'Could not save: browser storage is blocked');
      saveUi.forget.textContent = 'Forget';
      showBtns = saved ? [saveUi.save, saveUi.forget, saveUi.rand] : [saveUi.save, saveUi.rand];
    } else if (matchesSaved) {
      saveUi.top.textContent = 'This arm'; saveUi.now.textContent = 'Your saved arm';
      saveUi.forget.textContent = 'Forget saved arm';
      showBtns = [saveUi.forget, saveUi.rand];
    } else if (edited) {
      saveUi.top.textContent = armSource === 'link' ? 'From link' : 'Saved arm'; saveUi.now.textContent = armSource === 'link' ? 'Not saved' : 'Unsaved';
      saveUi.save.textContent = armSource === 'link' ? 'Save this arm' : 'Save changes';
      saveUi.save.setAttribute('aria-label', armSource === 'link' ? 'Save this arm' : 'Save changes to your arm');
      saveUi.forget.textContent = 'Forget';
      showBtns = [saveUi.save, saveUi.forget, saveUi.rand];
    } else {
      saveUi.top.textContent = armSource === 'link' ? 'From link' : 'This arm'; saveUi.now.textContent = armSource === 'link' ? 'Not saved' : 'Random arm';
      saveUi.save.textContent = 'Save this arm'; saveUi.save.setAttribute('aria-label', 'Save this arm');
      showBtns = [saveUi.save, saveUi.rand];
    }
    const keyBtns = showBtns.map((b) => b.className).join('|');
    if (saveUi.shown !== keyBtns) { saveUi.shown = keyBtns; saveUi.btns.replaceChildren(...showBtns); }
  }
  /** Another scene, arm, tone or band (only the scene is remembered automatically; the arm stays for this visit until saved). Returns whether anything changed. An arm that is not
   *  here yet is put on by fetched(), once ready() has it. */
  function setLook(l, passing = false) {
    const was = look, base = l && l.seed ? randomArm(l.seed, l.arm && ARMS[l.arm] ? { arm: l.arm } : undefined) : was;
    const scene__ = sceneOf(l, was.scene); look = { ...lookOf(l, base), scene: scene__, ...lightOf(l, was, SCENES[scene__]) };
    if (l && l.hair !== undefined && l.arm === undefined) handSetHair();      // the slider; a whole new arm names both
    else if (l && !l.seed && l.hair === undefined && look.arm !== was.arm && armSource === 'random') { const h = switchedHair(look.arm); if (h !== null) { look.hair = h; look.plainHair = h === HAIR; } }
    look.words = inWords(look);
    const shine_ = look.lit !== was.lit || String(look.sun) !== String(was.sun) || quick, tuned = shine_ || look.bright !== was.bright || look.warm !== was.warm; quick = passing;
    if (look.lit !== was.lit) since = performance.now();
    if (tuned) turned = look.lit !== was.lit || look.scene !== was.scene ? 'anew' : turned || 'lamps'; const skin = look.skin !== was.skin, other_ = look.arm !== was.arm, scene_ = look.scene !== was.scene;
    const dress = look.shirt !== was.shirt || look.cloth !== was.cloth || look.cuff !== was.cuff, bristle = look.hair !== was.hair;
    const wantMm = l && typeof l.mm === 'number' ? clampMm(look.arm, l.mm) : l && l.seed ? (look.arm === base.arm ? base.mm : ARMS[look.arm].home) : null;
    const sized_ = !other_ && wantMm !== null && wantMm !== mm;
    if (!skin && !other_ && !scene_ && !dress && !bristle && !tuned && !sized_ && look.ring === was.ring && look.wear === was.wear) return false;
    frame();
    if (other_) { mm = wantMm !== null ? wantMm : visitMm[look.arm]; visitMm[look.arm] = mm; }
    else if (sized_) { mm = wantMm; visitMm[look.arm] = mm; }
    if (l && l.seed) armSource = 'link';
    if (skin || other_ || dress || bristle || sized_ || look.ring !== was.ring || look.wear !== was.wear) { saveErr = false; if (armSource === 'random') keepVisitArm(currentArm()); }
    if (scene_) try { localStorage.setItem(SCENE_KEEP, look.scene); } catch (e) { /* no storage */ }
    if (scene_) { dusken(); moved = true; turned = 'anew'; if (room) enterRoom(); } else if (shine_ && room) { room.light(shone()); if (dressed) hang(); }
    if (scene_ && (SCENES[look.scene].stops || SCENES[was.scene].stops)) restaged = true;
    if (other_) fetched();
    else if (scene_ && on && arm && is === look.arm && !holds && grips !== grasps() && !lacks(stop)) { freeMaps(); fetched(); }      // the hand goes round the cup, or lets it go
    else if (arm && is === look.arm) {
      if (sized_) { girth(); if (on && worn) settle(worn); }
      wearLook(); if (bristle || sized_) grow();
      if ((dress || sized_) && on) clothe();
      if (skin || scene_ || dress || sized_) { freeMaps(); if (on) hang(); }   // the steel mirrors the arm
    }
    if (on && !holds) { if (laid && !suits(laid, worn)) forget(); soon(); }
    tell(); return true;
  }
  /** Puts the chosen arm on the watch that is worn, if what it needs is here. */
  let restaged = false;                    // whether a scene with stops of its own came or went, and the camera has still to go there
  let turned = '';                         // what the stage has still to do about another light: 'anew', or only its lamps
  function fetched() {
    if (!on || (ARMS[look.arm].file && !woman) || lacks(stop)) return;
    soon();
    if (is === look.arm && grips === grasps()) { const as = sleeve && sleeve.as; clothe(); if ((sleeve && sleeve.as) !== as) hang(); return; }
    build(); scene.add(arm); girth();
    if (worn) settle(worn);
    clothe();
    hang();
  }
  tell();
  /** The arm that is chosen, if it is not there yet: one is ever there, the other is freed. */
  function build() {
    const id = ARMS[look.arm].file && !woman ? 'm' : look.arm, round = grasps(); if (arm && is === id && grips === round) return;      // its file may still be on the way: then the first one
    if (arm && is === id && !holds) {      // the same arm with its hand the other way: the one there is laid by for when it is wanted again
      const was = kept; kept = state(); arm.removeFromParent(); take(was && was.is === id && was.grips === round ? was : null); if (arm) return; if (was) free(was);
    } else { if (!holds && kept) { free(kept); kept = null; } drop(); }
    grips = round;
    is = id; const form = is === 'f' ? woman.WOMAN : MAN, got = holds && ahead && ahead.is === id ? ahead : grips && clasp && clasp.is === id && clasp.mesh ? clasp : null, own = holds ? opened(form, got && got.table) : grips ? LATTE.grip(form, id) : form; made = got && got.made; if (!made) { made = makeArm(own); made.list = own.hand.digits; }
    if (holds) ahead = null; const round_ = grips ? got || LATTE.gripped(made, id) : null; if (grips) clasp = null;
    const m = round_ ? round_.mesh : got && got.mesh || !holds && soon_('mesh') || made.armMesh(), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3)); g.setAttribute('finger', new THREE.BufferAttribute(m.finger, 4)); g.setAttribute('open', new THREE.BufferAttribute(m.open, 1)); g.setIndex(new THREE.BufferAttribute(m.index, 1));
    if (holds) mesh = { ...m, position: m.position.slice(), normal: m.normal.slice(), finger: m.finger.slice() };
    arm = new THREE.Mesh(g, skin(got && got.palm)); arm.receiveShadow = arm.castShadow = true; arm.name = 'wrist'; banded = m.banded; makeHair(got && got.hairs); makeRing(); if (round_) makeCup(round_);
    wearLook();
  }
  /** Whether the hand is to be round a cup. */
  const grasps = () => !holds && !!SCENES[look.scene].cup;
  const CLAY = new THREE.Vector3(0.80, 0.785, 0.75);
  /** The cup as the worker gave it: glazed clay, white, and the latte in it. It hangs on the arm, so it is where and as large as the hand is. */
  function makeCup({ clay, art }) {
    const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['extra', 2], ['uv', 2]]) g.setAttribute(n, new THREE.BufferAttribute(clay[n], k)); g.setIndex(new THREE.BufferAttribute(clay.index, 1));
    const t = new THREE.DataTexture(art.data, art.side, art.side, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.14, metalness: 0, specularIntensity: 0.9 }); m.userData = { art: { value: t } }; m.customProgramCacheKey = () => 'wrist cup';
    m.onBeforeCompile = (s) => {
      s.uniforms.art = m.userData.art; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 extra; varying vec2 vExtra, vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvExtra = extra; vOn = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vExtra, vOn; uniform sampler2D art;')
        .replace('#include <color_fragment>', `diffuseColor.rgb = ${vec(CLAY.toArray())}; if ( vExtra.x > 1.5 ) diffuseColor.rgb = texture2D( art, vOn ).rgb;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif ( vExtra.x > 1.5 ) roughnessFactor = 0.42;      // milk foam: a soft sheen')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= vExtra.y; reflectedLight.indirectSpecular *= vExtra.y; reflectedLight.directDiffuse *= mix( 1.0, vExtra.y, 0.6 ); reflectedLight.directSpecular *= vExtra.y;');
    };
    cup = new THREE.Mesh(g, m); cup.name = 'wrist cup'; cup.raycast = () => {}; cup.receiveShadow = true; cup.userData.room = LATTE.ball(is); arm.add(cup);
  }
  // ---- The sleeve -------------------------------------------------------------------------------------------------------
  const GAP = 3;                           // between the cuff and the watch, mm
  /** The watch worn as a cuff feels it (wrist-over.js): walked over once, every face of it, for as long as it lies as it does. */
  function feel() {
    if (felt && felt.group === worn && felt.mm === mm) return felt.bulk;
    const bulk = makeBulk(), z0 = arm.position.z;
    worn.traverse((o) => {
      if (!shown(o)) return; const p = []; corners(o, (x, y, z) => { p.push(x, y, z - z0); });
      const per = o.geometry.getAttribute('position').count, copies = p.length / 3 / per;
      faces(o.geometry, (t) => { for (let c = 0; c < copies; c++) {
        const [a, b, d] = t.map((i) => 3 * (i + c * per)); let far = 0; for (let k = 0; k < 3; k++) far = Math.max(far, Math.abs(p[b + k] - p[a + k]), Math.abs(p[d + k] - p[a + k]), Math.abs(p[d + k] - p[b + k]));
        const n = Math.max(1, Math.min(90, Math.ceil(far / 0.7))); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, w = j / n, s = 1 - u - w; bulk.add(p[a] * s + p[b] * u + p[d] * w, p[a + 1] * s + p[b + 1] * u + p[d + 1] * w, p[a + 2] * s + p[b + 2] * u + p[d + 2] * w); }
      } });
    });
    felt = { group: worn, mm, bulk }; return bulk;
  }
  /** Puts on what is chosen, if it is here, cut for this wrist and this watch. Pushed back, a cuff ends GAP short of whatever of the watch
   *  or its bracelet comes nearest the elbow, all the way round. Else it goes half over the watch or all, if it is wide enough to, and
   *  stops where it is not (wrist-over.js). */
  function clothe() {
    const { shirt, cloth, cuff } = look, on_ = arm && is === look.arm && shirt !== 'none' && wardrobe && wardrobe.here(shirt, cloth), m = arm && arm.material; under = null;
    if (sleeve && sleeve.of !== is) { sleeve.dispose(); sleeve = null; }      // cut for the other arm
    if (!on_) { if (arm && shirt !== 'none' && sleeve) return; if (sleeve) { sleeve.dispose(); sleeve = null; } }
    else {
      if (!sleeve) sleeve = wardrobe.makeSleeve(made, { fine, shadow: SHADOW });
      // on the open hand the wrist is bare: a cuff comes to where it bends
      let edge = holds ? -12 : Infinity; if (worn && !holds) worn.traverse((o) => { if (shown(o)) corners(o, (x) => { if (x < edge) edge = x; }); });
      edge = Math.max(-60, Math.min(holds ? -12 : -15, edge === Infinity ? -21 : edge)) - GAP;
      let over = null; if (STYLES[shirt].cuffed && cuff !== 'back' && worn && !holds) {
        const bulk = feel(), go = under = sleeve.goes(shirt, cloth, mm / GIRTH, bulk, cuff === 'half' ? 0 : bulk.to + 6);
        if (go.edge > edge + GAP) { edge = go.edge; over = bulk; }
      }
      sleeve.wear(shirt, cloth, mm / GIRTH, edge, over); sleeve.as = `${is} ${shirt} ${cloth} ${cuff}`; sleeve.of = is; follow(); scene.add(sleeve.mesh);
      warm(); m.userData.hemAt.value.set(...sleeve.cut.hem.at); m.userData.hemWay.value.set(...sleeve.cut.hem.way);
    }
    if (arm) hems();
    if (hair && worn && !holds) { watchFrom = Infinity; worn.traverse((o) => { if (shown(o)) corners(o, (x) => { if (x < watchFrom) watchFrom = x; }); }); } grow(); tell();
  }

  /** Whether the arm's shaders are to leave out what is under a sleeve. */
  const hems = () => { for (const o of [arm, hair]) if (!!sleeve !== 'SLEEVED' in (o.material.defines ||= {})) { if (sleeve) o.material.defines.SLEEVED = ''; else delete o.material.defines.SLEEVED; o.material.needsUpdate = true; } };
  /** The sleeve goes where the arm is. */
  const follow = () => { if (sleeve) { sleeve.mesh.position.copy(arm.position); sleeve.mesh.quaternion.copy(arm.quaternion); } };

  /** The arm is drawn as large as the wrist is; the large stone of the ring stays the size it is. */
  function girth() { arm.material.userData.girth.value = mm / GIRTH; room.state.own.value = is === 'f' ? mm / GIRTH : 1; if (ring.head) ring.head(GIRTH / mm); }
  function drop(all = false) {
    if (all && other) { swap(); drop(); swap(); }
    if (!arm) return;
    if (all && kept) { free(kept); kept = null; }
    free(state());
    freeMaps();      // the steel mirrors the arm
    if (sleeve) { sleeve.dispose(); sleeve = null; }
    take(null);
  }
  /** All that belongs to the arm that is there, and another put in its place, or none. */
  const state = () => ({ arm, made, is, hair, ring, mirrors, plain, banded, press, mesh, lain, grips, cup, grown });
  function take(s) { ({ arm, made, is, hair, ring, mirrors, plain, banded, press, mesh, lain, grips, cup, grown } = s || { arm: null, made: null, is: '', hair: null, ring: null, mirrors: [], plain: null, banded: null, press: null, mesh: null, lain: null, grips: false, cup: null, grown: null }); }
  function free(s) {
    const u = s.arm.material.userData, lent = [arm, other && other.arm, kept && kept.arm].some((a) => a && a !== s.arm && a.material.userData.under === u.under); s.arm.removeFromParent();      // they share the maps of the skin
    for (const t of [...(lent ? [] : [u.under, u.tone, u.grain]), u.press, u.lines]) if (t && t.value) t.value.dispose();
    for (const o of [s.arm, s.hair, s.cup]) if (o) { o.geometry.dispose(); o.material.dispose(); } if (s.cup) s.cup.material.userData.art.value.dispose();
    s.ring.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }
  /** The other of the two arms takes this one's place. */
  function swap() {
    const now = state(); if (arm) arm.removeFromParent();
    take(other);
    other = now.arm ? now : null; holds = !holds;
  }
  /** Lays the watch as the stop asks: round the wrist or in the hand. */
  const settle = (group, same) => { felt = null; if (shell) shell.off(); if (holds) hold(group, same); else { fit(group, false, same); soon(); } if (shell) shell.on((g) => traces.get(g)); };
  /** The arm for the stop that is asked for now, if the other one is there. True when it changed. */
  function change() {
    if (!!STOPS[stop].lies === holds) return false;
    unfit_(); swap(); build(); lain = null; wearLook(); scene.add(arm); girth(); return true;
  }
  const unfit_ = () => { const g = worn; unfit(); worn = g; };
  /** What the chosen arm still needs, as a promise, or null. If it cannot be had the arm goes back to the first one. */
  let coming = null;
  // The open hand's skin comes from a worker (wrist-ahead.js): ahead is what it gave, { is, mesh, palm }, or only { is } where there is none.
  let ahead = null, asking = null, later = 0, pictures = 0;      // pictures: how many have been drawn since the watch was put on
  const handOf = (id) => (holds ? is : other && other.is) === id;
  /** Whether a stop is in the hand and the chosen arm's open hand has yet to be asked for. */
  const lacks = (at) => (STOPS[at].lies ? !handOf(look.arm) && !(ahead && ahead.is === look.arm) : grip_(look.scene));
  /** Whether a scene has a cup, and the chosen arm's hand round it has yet to be asked for. */
  const grip_ = (name) => !!SCENES[name].cup && ![{ is, grips }, other, kept].some((s) => s && s.is === look.arm && s.grips) && !(clasp && clasp.is === look.arm);
  let clasp = null, clasping = null;       // what the worker gave of that: { is, mesh, clay, art }, or only { is }
  function fetchGrip() {
    const id = look.arm; if (clasping && clasping.is === id) return clasping.job;
    const mine = clasping = { is: id, job: gripAhead(id).then((r) => { if (clasping !== mine) return; clasping = null; clasp = { is: id, ...r }; }) }; return mine.job;
  }
  function fetchHand() {
    const id = look.arm; if (asking && asking.is === id) return asking.job;
    const mine = asking = { is: id, job: openAhead(id).then((r) => { if (asking !== mine) return; asking = null; ahead = { is: id, ...r }; }) }; return mine.job;
  }
  /** Asks for it once the reader has had the watch on the wrist for a moment, and then lays the watch in it. */
  function soon() {
    clearTimeout(later); later = setTimeout(() => { if (on && lacks('hand')) fetchHand().then(() => { if (ahead && !ahead.mesh) ahead = null; layAhead(); }); else layAhead(); }, 1200);
  }
  /** at: the stop that is wanted, if it is not the one that is there. */
  function ready(at) {
    const { shirt, cloth } = look, jobs = [];
    { const to_ = STOPS[at] ? at : stop; if (lacks(to_)) jobs.push(STOPS[to_].lies ? fetchHand() : fetchGrip()); }
    if (ARMS[look.arm].file && !woman) jobs.push(coming ||= join(ARMS[look.arm].file).then((m) => { woman = m; }, (err) => { console.error('The feminine arm could not be fetched.', err); setLook({ arm: 'm' }); }).finally(() => { coming = null; }));
    // without its files the arm is bare, and what was chosen is still remembered
    if (shirt !== 'none' && !(wardrobe && wardrobe.here(shirt, cloth))) jobs.push((wardrobe ? Promise.resolve(wardrobe) : join('./wrist-shirt.js')).then((m) => { wardrobe = m; return m.fetchDrapes(shirt, cloth); }).catch((err) => { console.error('The sleeve could not be fetched.', err); if (look.shirt === shirt) { look = { ...look, shirt: 'none' }; frame(); clothe(); tell(); } }));
    return jobs.length ? Promise.all(jobs) : null;
  }

  const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += (c.geometry.index || c.geometry.getAttribute('position')).count / 3; }); return n; };
  const dark = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const limb = new THREE.Line3(), stump = new THREE.Sphere(), sight = new THREE.Frustum(), seen = new THREE.Matrix4(), way = new THREE.Vector3();
  /** Whether the end of the arm is in the picture. */
  // The same for the open hand, which stands any way round: out of its bones (lines with a thickness), and turned from its fingers' end about the arm.
  const along = new THREE.Vector3(), aside = new THREE.Vector3();
  function offHand(target) {
    const p = camera.position, k = arm.scale.x, m = arm.matrixWorld, C = sleeve && sleeve.cut, clear = (a, b, ra, rb) => {
      limb.start.set(a[0], a[1], a[2]).applyMatrix4(m); limb.end.set(b[0], b[1], b[2]).applyMatrix4(m);
      const t = limb.closestPointToPointParameter(p, true), need = (ra + (rb - ra) * t) * k + 14; limb.at(t, v); const far = p.distanceTo(v); if (far < need) p.sub(v).multiplyScalar(need / (far || 1)).add(v);
    };
    for (let i = 1; i < made.UPPER.length; i++) clear(made.UPPER[i - 1], made.UPPER[i], ...[i - 1, i].map((j) => made.UPPER[j][3] + (C && (made.UPPER[i - 1][0] + made.UPPER[i][0]) / 2 * k < C.from ? (made.UPPER[i][0] < -285 ? 62 : 34) / k : 0)));      // wider in a sleeve
    { const on = C && STYLES[look.shirt].cuffed ? 34 / k : 0; clear(made.UPPER[0], [on ? -12 : 40, 0, 0], 34 + on, 32 + on); if (on) clear([-12, 0, 0], [40, 0, 0], 33, 32); } clear([40, 0, 0], [105, 0, 0], 36, 32);
    if (lain) for (const f of lain.digits) for (let i = 1; i < f.joints.length; i++) clear(f.joints[i - 1], f.joints[i], 11, 11);
    stump.center.set(...made.STUMP.at).applyMatrix4(m); stump.radius = Math.max(made.STUMP.r, C ? C.end + 2 : 0) * k; camera.lookAt(target); if (!inSight()) return;
    along.set(1, 0, 0).transformDirection(m); way.copy(p).sub(target); const d = way.length(), a0 = Math.acos(Math.max(-1, Math.min(1, way.dot(along) / d)));
    aside.copy(way).addScaledVector(along, -way.dot(along)); if (aside.lengthSq() < 1e-6) aside.set(0, 0, STOPS[stop].over ? -1 : 1); aside.normalize();
    const turn = (a) => { p.copy(target).addScaledVector(along, d * Math.cos(a)).addScaledVector(aside, d * Math.sin(a)); camera.lookAt(target); return inSight(); };
    let lo = a0, hi = a0; do { lo = hi; hi += 3 * D; } while (hi < Math.PI && turn(hi));
    for (let i = 0; i < 9; i++) { const q_ = (lo + hi) / 2; if (turn(q_)) lo = q_; else hi = q_; }
    turn(hi);
  }
  const inSight = () => { camera.updateMatrixWorld(); return sight.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(stump); };
  return {
    kit: { corners, faces, taken },
    far: FAR,
    /** The lens for a frame this wide for its height, in degrees up and down. */
    lens(aspect) { shape = aspect; return 2 * Math.atan(Math.max(tall, wide / aspect)) / D; },
    /** The nearest the camera comes to the point it looks at: there the dial fills the frame. home: the stage's. */
    nearest(home) { const t = Math.max(CLOSE.tall, CLOSE.wide / shape); return Math.min(home.dist || Infinity, aimed().r / (FILLS * t * Math.min(1, shape))); },
    /** The camera was put somewhere, or is on its way: what it does until the next look is no zoom. dist: how far off it was put, if
     *  that may be nearer than the stop's own distance (back from full screen). */
    rest(home, dist) {
      stood = 0; out = 1; if (!dist) return;
      const near = this.nearest(home), s = framed(stop); out = home.dist > near ? Math.max(0, Math.min(1, (dist - near) / (home.dist - near))) : 1;
      tall = CLOSE.tall + (s.tall - CLOSE.tall) * out; wide = CLOSE.wide + (s.wide - CLOSE.wide) * out;
    },
    /** Zoom, by whatever moved the camera nearer to the point it looks at (target) or further off: that point goes along, to the middle
     *  of the dial as the camera comes in and back to the stop's own point as it goes out, and the lens from the stop's to CLOSE.
     *  The camera keeps its direction and its distance; pushed aside by the arm on the way in, it goes back on the way out. The dial's place in the frame goes evenly from where the stop has it to the
     *  middle. True when the lens changed. */
    zoomed(target, home) {
      const seen_ = camera.position.distanceTo(target), last = stood; stood = seen_; zooming = false;
      cur.copy(camera.position).sub(target).normalize();
      if (!last) { want.copy(cur); wish = seen_; swung = 0; } else if (cur.distanceTo(got) > 1e-6) { swung += cur.angleTo(got); want.applyQuaternion(q.setFromUnitVectors(got, cur)); }
      if (swung > 4 * D) { want.copy(cur); wish = seen_; }   // a drag, not two fingers that turn a little as they pinch
      if (!last || Math.abs(seen_ - last) < 1e-6) return false;
      const was = wish, now = wish = seen_ > FAR - 0.01 ? FAR : Math.max(this.nearest(home), Math.min(FAR, was * seen_ / last));
      zooming = true; swung = 0; camera.position.copy(target).addScaledVector(want, now); camera.lookAt(target);
      const near = this.nearest(home), span = home.dist - near, s = framed(stop); if (!(span > 1)) return false;
      const along = (d) => Math.max(0, Math.min(1, (d - near) / span)), a = along(was), b = along(now), out0 = out;
      out = now < was ? (a > 0 ? out * b / a : 0) : a < 1 ? 1 - (1 - out) * (1 - b) / (1 - a) : 1;
      if (out === out0) return false;
      const half = (l) => Math.max(l.tall, l.wide / shape), lensAt = (k) => half({ tall: CLOSE.tall + (s.tall - CLOSE.tall) * k, wide: CLOSE.wide + (s.wide - CLOSE.wide) * k });
      const off = (k) => k * (near + span * k) * lensAt(k) / (home.dist * half(s));   // how much of the way from the dial to the stop's point is left
      const aim = now < was ? aimed().at : home.target, k = now < was ? off(out) / off(out0) : (1 - off(out)) / (1 - off(out0));
      const lens = now < was ? CLOSE : s, m = now < was ? out / out0 : (1 - out) / (1 - out0);
      v.copy(target); target.sub(aim).multiplyScalar(k).add(aim); camera.position.add(target).sub(v);
      const t0 = tall, w0 = wide; tall = lens.tall + (tall - lens.tall) * m; wide = lens.wide + (wide - lens.wide) * m;
      return tall !== t0 || wide !== w0;
    },
    get dial() { return aimed(); },
    /** After the camera has been kept out of the arm and the watch: that was no zoom. */
    stands(target) { stood = camera.position.distanceTo(target); sat.copy(camera.position); got.copy(sat).sub(target).normalize(); },
    get on() { return on; }, get mm() { return mm; }, get stop() { return stop; }, get look() { return look; }, setLook, ready, fetched,
    /** Whether it is the light the N key goes to. */
    get night() { return look.lit === NIGHT; },
    /** What of the light has changed since this was last asked: 'anew' (the stage's lamps, the watch's dressing, the night), 'lamps' or ''. */
    turned() { const t = turned; turned = ''; return t; },
    /** What must be fetched before another scene can be shown, as a promise, or null: until then the one there stays. */
    before(l) { return l && l.scene !== look.scene && SCENES[l.scene] && !holds && grip_(l.scene) ? fetchGrip() : null; },
    /** Whether the scene has moved the camera's stops since this was last asked. */
    restaged() { const r = restaged; restaged = false; return r; },
    /** How far into the night the light chosen is, 0 to 1, or null where the room has its own day and evening. */
    get hour() { return shone().dark; },
    /** The eye over the finished picture (wrist-light.js); box: the part of it that is this watch's. */
    see(box) { pictures++; const { rods } = shone(); if (rods || look.warm) (retina ||= makeEye(renderer)).look({ rods, tint: look.warm ? warmth(look.warm) : null }, box); },
    wants: (at) => !!STOPS[at] && lacks(at), views, mood, panel, choices, sections, poseOf,
    /** Up: the arm, the room and the panel are there, and the watch is on the wrist. */
    open(group, at) {
      if (at && STOPS[at]) stop = at;
      if (!room) { enterRoom(); makeBackdrop(); }
      if (!!STOPS[stop].lies !== holds) swap();
      build(); wearLook();
      on = true; scene.add(arm, behind); panel.style.display = choices.style.display = 'flex';
      this.pose(stop, 1); if (group) settle(group);
      girth(); clothe(); soon();
    },
    /** Down again. What was made is kept for the next time; dispose() frees it. */
    close() { if (!on) return; on = false; for (const { k, l } of lit || []) if (k === 'key' && l.shadow) { l.shadow.radius = 2.2; l.shadow.intensity = 1; } measured = shaded = null; pictures = 0; clearTimeout(later); forget(); bare(); this.unfit(); arm.removeFromParent(); if (sleeve) sleeve.mesh.removeFromParent(); behind.removeFromParent(); panel.style.display = choices.style.display = 'none'; },
    fit(group) { if (on) { shaded = null; settle(group); clothe(); } },
    /** Whether the way to this stop is a cut: the watch is taken off the wrist, put back on, or turned over in the hand. */
    cuts(name) { return name !== stop && !!(STOPS[name].lies || STOPS[stop].lies); },
    unfit() { forget(); unfit(); if (shell) shell.on(); }, wear, bare, strip, light, backdrop,
    resize(to_) {
      const a = ARMS[look.arm], n = Math.round(Math.max(a.least, Math.min(a.most, Number(to_) || a.home)));
      if (n === mm) return false;
      mm = n; visitMm[look.arm] = mm; saveErr = false; if (armSource === 'random') keepVisitArm(currentArm());
      if (arm && is === look.arm) { girth(); if (on && worn) settle(worn); if (on) clothe(); if (dressed) hang(); }
      tell(); return true;
    },
    /** The arm on its way to the way it is held at a stop: k from 0 to 1. The stage moves the camera with it. */
    pose(name, k) {
      if (name !== stop || k === 0) {
        const anew = this.cuts(name); from.copy(pose); lens0 = [tall, wide]; stop = name; tell();
        if (anew && on) { heldAs = name; const g = worn; change(); if (g) settle(g, true); clothe(); }
      }
      to.copy(poseOf(name)); pose.slerpQuaternions(from, to, k); stirring = k < 1; if (k >= 1) from.copy(pose);
      const s = framed(name), full = { tall: CLOSE.tall + (s.tall - CLOSE.tall) * out, wide: CLOSE.wide + (s.wide - CLOSE.wide) * out };
      tall = lens0[0] + (full.tall - lens0[0]) * k; wide = lens0[1] + (full.wide - lens0[1]) * k;
      if (k >= 0.5) heldAs = name;
      room.pose(pose); mood.dir.set(...shone().rim.dir).normalize().applyQuaternion(pose);
      if (dressed) hang();
    },
    /** The hour: 0 day to 1 dusk. */
    evening(n) {
      if (look.lit === 'dark' && !look.sun && !frozen) { const was = faded; if (Math.abs(glows(shone()) - mood.core) > 0.004) { mood.core = faded; return true; } faded = was; }
      return false;
    },
    /** The room for the scene's own light, before the watch's materials are dressed. */
    enter() { scene.environment = mapOf(heldAs); scene.environmentRotation.set(0, 0, 0); },
    /** While the lume's halo is drawn the arm only hides what is behind it, and the room is not there. */
    mute(yes) { behind.visible = hair.visible = !yes; if (cup) { if (yes) { cup.userData.clay = cup.material; cup.material = dark; } else cup.material = cup.userData.clay; } ring.visible = !yes && look.ring !== 'none'; if (yes) { arm.userData.skin = arm.material; arm.material = dark; } else arm.material = arm.userData.skin; if (sleeve) { if (yes) { sleeve.skin = sleeve.mesh.material; sleeve.mesh.material = dark; } else sleeve.mesh.material = sleeve.skin; sleeve.veil.visible = !yes && !!sleeve.cut.mouth; } },
    /** Keeps the camera out of the arm, and from turning so far to the fingertips' end that the end of the arm would be
     *  in the picture: there it is turned back about the arm just far enough, whatever the frame's shape and the zoom. */
    guard(target) {
      if (holds) { offHand(target); return; }
      const p = camera.position, z = p.z - arm.position.z, need = radiusOf(held.section, p.y, z) + 16, r = Math.hypot(p.y, z);
      if (Math.abs(p.x) < 300 && r < need) {
        const y0 = sat.y, z0 = sat.z - arm.position.z, over = zooming && p.y * y0 + z * z0 < 0;   // a zoom stays on its side of the arm
        const y = over ? y0 : p.y, z_ = over ? z0 : z, s = need / (Math.hypot(y, z_) || 1); p.y = y * s; p.z = arm.position.z + z_ * s;
      }
      const k = arm.scale.x, C = sleeve && sleeve.cut;
      if (C && p.x < C.from + 14 && p.x > -240 * k) {       // nor inside a sleeve
        const y = p.y, z = p.z - arm.position.z, far = Math.hypot(y, z) || 1, least = C.wrap(Math.min(p.x, C.from), Math.atan2(y, z)) + 14; if (far < least) { p.y = y * least / far; p.z = arm.position.z + z * least / far; }
      }
      const clear = () => { if (cup) { const [x, y, z, r] = cup.userData.room; v.set(x, y, z).multiplyScalar(k).add(arm.position); const far = p.distanceTo(v), least = r * k + 16; if (far < least) p.sub(v).multiplyScalar(least / (far || 1)).add(v); }
        for (let i = 1; i < made.UPPER.length; i++) {       // the elbow and the upper arm, a length at a time
        const a = made.UPPER[i - 1], b = made.UPPER[i]; limb.start.set(a[0], a[1], a[2]).multiplyScalar(k).add(arm.position); limb.end.set(b[0], b[1], b[2]).multiplyScalar(k).add(arm.position);
        const t = limb.closestPointToPointParameter(p, true), room_ = (a[3] + (b[3] - a[3]) * t) * k + 16 + (C && (a[0] + b[0]) / 2 * k < C.from ? (b[0] < -285 ? 62 : 34) : 0); limb.at(t, v); const far = p.distanceTo(v);
        if (far < room_) p.sub(v).multiplyScalar(room_ / (far || 1)).add(v);
      } };
      clear();
      stump.center.set(...made.STUMP.at).multiplyScalar(k).add(arm.position); stump.radius = Math.max(made.STUMP.r, C ? C.end + 2 : 0) * k;
      camera.lookAt(target);   // it may have been moved
      if (!inSight()) return;
      way.copy(p).sub(target); const d = way.length(), side = Math.hypot(way.y, way.z) || 1, y = way.y / side, z_ = side === 1 && !way.y && !way.z ? 1 : way.z / side;
      const turn = (a) => { p.set(target.x + d * Math.cos(a), target.y + d * Math.sin(a) * y, target.z + d * Math.sin(a) * z_); camera.lookAt(target); return inSight(); };
      let lo = Math.acos(way.x / d), hi = lo; do { lo = hi; hi += 3 * D; } while (hi < Math.PI && turn(hi));
      for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (turn(m)) lo = m; else hi = m; }
      turn(hi);
      // A sleeve is wider than the arm: the turn may have brought the camera to it, or its end may show even from right behind. Then it comes nearer.
      if (C) { clear(); camera.lookAt(target); for (let i = 0; i < 40 && p.distanceTo(target) > 90 && inSight(); i++) { p.sub(target).multiplyScalar(0.95).add(target); clear(); camera.lookAt(target); } }
    },
    get report() {
      return { dome: dome.now, mm, ...look, ...(held && held.hand ? { hand: held.hand } : {}), ahead: laid && (laid.done ? 'done' : laid.going ? 'laying' : 'begun'), top: held && +held.top.toFixed(2), width: held && +(2 * held.section.a).toFixed(2), short: held && +held.short.toFixed(1), how: held && held.how, links: held && held.links, pitch: held && +held.pitch.toFixed(2), drawn: held && +held.drawn.toFixed(3), loose: held && +held.loose.toFixed(1), slid: held && +held.slid.toFixed(1),
        triangles: room && arm ? (arm.geometry.index.count + hair.geometry.index.count) / 3 + trisOf(ring) + (cup ? trisOf(cup) : 0) + (sleeve ? trisOf(sleeve.mesh) : 0) + room.triangles + 2 : 0, passes: drawn.calls + (is === 'f' ? 6 : 5) + (sleeve ? 1 : 0), cuffAt: sleeve && +sleeve.cut.from.toFixed(1), eye: held && !holds && arm ? +eyeOver().toFixed(1) : null, under: under && { stops: under.stops, girth: +under.girth.toFixed(1), cuff: +under.cuff.toFixed(1) } };
    },
    dispose() {
      this.close(); dome.dispose(); panel.remove(); choices.remove(); dark.dispose(); drop(true);
      if (room) { for (const r of Object.values(rooms)) r.dispose(); sharp.dispose(); blurred.dispose(); behind.geometry.dispose(); far_.dispose(); soften.dispose(); if (retina) retina.dispose(); }
    },
  };
}

/** The scene a wrist opens in: the address's, or the one last chosen. */
function firstScene(asked) {
  let kept = 'kyoto'; try { kept = sceneOf({ scene: localStorage.getItem(SCENE_KEEP) }); } catch (e) { /* no storage */ }
  return sceneOf(asked, kept);
}
/**
 * For a page that opens on the wrist: starts, while the watch is still being built, what its arm will need. The skin is worked out
 * on another thread, and the files of the feminine arm and of the sleeve are fetched; open() asks for both itself if they do not come.
 * asked, mm: as for makeWrist(). Gives a promise of makeWrist()'s `early`: { is: which arm, mesh, maps }, or null.
 */
export function soonOn(asked, mm = null) {
  const { look } = initialArm(asked, mm), is = look.arm;
  if (ARMS[is].file) join(ARMS[is].file).catch(() => {});
  if (look.shirt !== 'none') join('./wrist-shirt.js').then((m) => m.fetchDrapes(look.shirt, look.cloth)).catch(() => {});
  return plainAhead(is, !!SCENES[firstScene(asked)].cup).then((made) => made && { is, ...made });
}
