// On the wrist inside the compare view: shares one arm, one set of skin maps, one room, one environment reflection map
// and one sleeve shader across up to four watch cells (grid) or overlaid on one arm (overlay). Fetched lazily by
// kit/bench.js only when "On wrist" is opened.
//
// Scale & alignment: every cell uses the exact same camera distance, lens and arm height (`REF_TOP`). Where a watch's
// case back sits higher or lower in its own axes, the camera shifts by `seat.wrist.top - REF_TOP` and the arm moves to
// `seat.wrist.mid`, so in camera space the skin top is at the exact same pixel in every cell and every watch sits flush
// on the skin, rising above it by its true worn height.
import * as THREE from '../vendor/three.module.js';
import { GIRTH, sectionOf } from './wrist-fit.js';
import { ARMS, STYLES } from './wrist-look.js';
import { D, FAR, STOPS, CLOSE, SCENES, makeWrist } from './wrist.js';

export const WRIST_STOPS = { wearer: 'Wearer', far: 'Room', above: 'Above', side: 'Side', cuff: 'Cuff' };
export const WRIST_STOP_NAMES = Object.keys(WRIST_STOPS);
export const WRIST_ZOOM = { min: 0.65, max: 6.0 };
export const REF_TOP = -2.5;   // mm: reference skin height in camera space so every arm lines up across cells & overlay

const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
const camForward = new THREE.Vector3(), dialAt = new THREE.Vector3();

/** Default wrist camera pose for a stop. */
export function wristPoseOf(stop = 'wearer') {
  const s = WRIST_STOPS[stop] ? stop : 'wearer';
  return { stop: s, az: 0, el: 0, roll: 0, zoom: 1, at: [0, 0, 0] };
}

/**
 * Shared wrist rig for kit/bench.js.
 * @param {{ renderer, scene, camera, lamps, quality, askedLook?, onSettingsChange?(what) }} opts
 */
export function makeWristCompare({ renderer, scene, camera, lamps, quality, askedLook, onSettingsChange }) {
  const fine = { full: 1, tablet: 0.8 }[quality.id] || 0.6;
  const roomSize = quality.room || 512;
  const capDesktop = quality.id === 'full' ? 600 : quality.id === 'tablet' ? 420 : 320;

  let active = false;
  let sharedSleeve = null;     // cached cut for non-cuffed sleeves (short / rolled), shared across all cells
  let overlaySleeve = null;    // cached cut for overlay mode when cuffed
  let overlayPress = null;     // DataTexture (192x384 R8): max of visible seats' contact shadows for overlay Layers
  let blankPress = null;       // empty 4x4 R8 texture used while a seat has no watch built yet
  let backdropKey = '';        // cache key for the shared blurred room backdrop
  let pendingLook = null;

  const freeCut = (cut) => {
    if (!cut) return;
    if (cut.geo) cut.geo.dispose();
    if (cut.veilGeo) cut.veilGeo.dispose();
  };

  const wrist = makeWrist({
    renderer, scene, camera, container: null, fine, roomSize, compare: true,
    look: askedLook || {},
    ask: {
      stop: (name) => onSettingsChange?.({ type: 'stop', stop: name }),
      size: (mm) => onSettingsChange?.({ type: 'size', mm }),
      look: (l, passing) => onSettingsChange?.({ type: 'look', look: l, passing: !!passing }),
    },
  });
  const M = wrist.multi;

  function ensureBlankPress() {
    if (!blankPress) {
      blankPress = new THREE.DataTexture(new Uint8Array(16), 4, 4, THREE.RedFormat);
      blankPress.wrapT = THREE.RepeatWrapping;
      blankPress.minFilter = blankPress.magFilter = THREE.LinearFilter;
      blankPress.unpackAlignment = 1;
      blankPress.needsUpdate = true;
    }
    return blankPress;
  }

  function invalidateBackdrop() { backdropKey = ''; }

  function clearAllSleeves(seats) {
    M.detachSleeve();
    freeCut(sharedSleeve); sharedSleeve = null;
    freeCut(overlaySleeve); overlaySleeve = null;
    for (const s of seats || []) {
      if (s.wrist?.sleeve) { freeCut(s.wrist.sleeve); s.wrist.sleeve = null; }
    }
  }

  /** Re-cuts shared or per-seat sleeve geometries for the current wrist settings. */
  function syncSleeves(seats) {
    clearAllSleeves(seats);
    if (!active || !M.canClothe()) {
      M.bindSleeve(null);
      M.setCuffStatus(false);
      return;
    }
    const { shirt, cuff } = wrist.look;
    const cuffed = !!STYLES[shirt].cuffed;
    if (!cuffed) {
      // Short sleeve or rolled up ends well above the watch: one geometry shared by every cell.
      sharedSleeve = M.cutSleeveFor(null, REF_TOP - sectionOf(wrist.mm).b, -21);
      M.bindSleeve(sharedSleeve);
      M.setCuffStatus(false);
      return;
    }
    let anyStops = false, allStops = true, count = 0;
    for (const s of seats) {
      if (!s.group || !s.wrist) continue;
      count++;
      s.wrist.sleeve = M.cutSleeveFor(s.group, s.wrist.mid, s.wrist.watchFrom);
      const stops = !!(s.wrist.sleeve?.under?.stops && cuff !== 'back');
      anyStops ||= stops;
      allStops &&= stops;
    }
    // Pushed-back / bare-arm fallback cut for empty loading cells and overlay layers.
    let minFrom = -21;
    for (const s of seats) if (s.wrist) minFrom = Math.min(minFrom, s.wrist.watchFrom);
    overlaySleeve = M.cutSleeveFor(null, REF_TOP - sectionOf(wrist.mm).b, minFrom);
    const first = seats.find(s => s.wrist?.sleeve)?.wrist.sleeve || overlaySleeve;
    M.bindSleeve(first);
    M.setCuffStatus(count > 0 && allStops);
  }

  function syncHair(seats) {
    let minFrom = -21;
    for (const s of seats) if (s.wrist) minFrom = Math.min(minFrom, s.wrist.watchFrom);
    M.setHairStop(minFrom);
  }

  /** Builds a combined contact shadow texture (max of visible watches' press maps) for Overlay Layers mode. */
  function syncOverlayPress(seats) {
    const ready = seats.filter(s => s.group && s.wrist?.pressData && s.shown && s.opacity > 0);
    if (!ready.length) return ensureBlankPress();
    if (ready.length === 1) return ready[0].wrist.press;
    const len = ready[0].wrist.pressData.length;
    if (!overlayPress || overlayPress.image.data.length !== len) {
      if (overlayPress) overlayPress.dispose();
      const t = new THREE.DataTexture(new Uint8Array(len), 192, 384, THREE.RedFormat);
      t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1;
      overlayPress = t;
    }
    const out = overlayPress.image.data;
    out.set(ready[0].wrist.pressData);
    for (let k = 1; k < ready.length; k++) {
      const src = ready[k].wrist.pressData;
      for (let i = 0; i < len; i++) if (src[i] > out[i]) out[i] = src[i];
    }
    overlayPress.needsUpdate = true;
    return overlayPress;
  }

  /** Fits a single seat's watch onto the shared wrist and cuts its sleeve if needed. */
  function fitSeat(seat, seats) {
    if (!active || !seat.group) return;
    if (seat.wrist) unfitSeat(seat);
    seat.wrist = M.fitSeat(seat.group);
    seat.wrist.sleeve = null;
    if (M.canClothe()) {
      const { shirt } = wrist.look;
      if (STYLES[shirt].cuffed) {
        seat.wrist.sleeve = M.cutSleeveFor(seat.group, seat.wrist.mid, seat.wrist.watchFrom);
        // Refresh overlay fallback cut so pushed-back cuff clears the new watch too.
        let minFrom = -21;
        for (const s of seats) if (s.wrist) minFrom = Math.min(minFrom, s.wrist.watchFrom);
        freeCut(overlaySleeve);
        overlaySleeve = M.cutSleeveFor(null, REF_TOP - sectionOf(wrist.mm).b, minFrom);
        const ready = seats.filter(s => s.wrist?.sleeve);
        M.setCuffStatus(ready.length > 0 && wrist.look.cuff !== 'back' && ready.every(s => s.wrist.sleeve?.under?.stops));
      } else if (!sharedSleeve) {
        sharedSleeve = M.cutSleeveFor(null, REF_TOP - sectionOf(wrist.mm).b, -21);
      }
    }
    syncHair(seats);
    seat.due = true;
  }

  /** Restores a seat's watch to its original off-wrist geometry and releases its per-seat wrist buffers. */
  function unfitSeat(seat) {
    if (!seat.wrist) return;
    M.detachSleeve();
    if (seat.wrist.sleeve) { freeCut(seat.wrist.sleeve); seat.wrist.sleeve = null; }
    M.unfitSeat(seat.wrist, seat.group);
    seat.wrist = null;
    seat.due = true;
  }

  /** Opens wrist mode on the current seats without reloading any watches. */
  async function open(seats, root, { mm, stop, look } = {}) {
    if (look && Object.keys(look).length) wrist.setLook(look);
    const chosenStop = WRIST_STOPS[stop] ? stop : 'wearer';
    await wrist.ready(chosenStop);
    if (typeof mm === 'number' && Number.isFinite(mm) && mm > 1) wrist.resize(mm);
    wrist.open(null, chosenStop);
    active = true;
    // Set lamps and shared reflection map once for the room & arm.
    wrist.pose(chosenStop, 1);
    for (const s of seats) if (s.group) s.wrist = M.fitSeat(s.group);
    syncHair(seats);
    syncSleeves(seats);
    M.setArmPose(REF_TOP - sectionOf(wrist.mm).b, ensureBlankPress());
    wrist.light(lamps);
    M.syncMaps(REF_TOP);
    wrist.wear(root, 1);
    invalidateBackdrop();
  }

  /** Leaves wrist mode, restoring every seat's watch to its original watch-only geometry. */
  function close(seats) {
    if (!active) return;
    active = false;
    for (const s of seats) unfitSeat(s);
    clearAllSleeves(seats);
    wrist.bare();
    wrist.close();
    invalidateBackdrop();
  }

  /** Applies a wrist settings change (arm, size, sleeve, skin, hair, ring, scene) to all cells at once. */
  async function applyLook(patch, seats, root, passing = false) {
    const prevArm = wrist.look.arm, prevShirt = wrist.look.shirt, prevCloth = wrist.look.cloth, prevCuff = wrist.look.cuff;
    const prevScene = wrist.look.scene, prevSkin = wrist.look.skin;
    const changed = wrist.setLook(patch);
    if (!changed) return false;
    const job = wrist.ready();
    if (job) {
      pendingLook = job;
      await job;
      if (pendingLook !== job) return false;
      pendingLook = null;
    }
    if (!active) return true;
    const armChanged = wrist.look.arm !== prevArm;
    const dressChanged = wrist.look.shirt !== prevShirt || wrist.look.cloth !== prevCloth || wrist.look.cuff !== prevCuff;
    const lightChanged = armChanged || dressChanged || wrist.look.scene !== prevScene || wrist.look.skin !== prevSkin;
    if (armChanged) {
      for (const s of seats) unfitSeat(s);
      clearAllSleeves(seats);
      wrist.fetched();
      for (const s of seats) if (s.group) s.wrist = M.fitSeat(s.group);
      syncHair(seats);
      syncSleeves(seats);
    } else if (dressChanged) {
      // Ensure wardrobe is loaded into wrist.js via fetched() when switching from none -> sleeve.
      wrist.fetched();
      syncHair(seats);
      syncSleeves(seats);
    } else if (patch.hair !== undefined) {
      syncHair(seats);
    }
    if (lightChanged) {
      M.setArmPose(REF_TOP - sectionOf(wrist.mm).b, ensureBlankPress());
      M.freeMaps();
      wrist.light(lamps);
      M.syncMaps(REF_TOP);
      wrist.wear(root, 1);
    }
    invalidateBackdrop();
    return true;
  }

  function applySize(mm, seats, root) {
    const changed = wrist.resize(mm);
    if (!changed) return false;
    if (!active) return true;
    for (const s of seats) unfitSeat(s);
    for (const s of seats) if (s.group) s.wrist = M.fitSeat(s.group);
    syncHair(seats);
    syncSleeves(seats);
    M.setArmPose(REF_TOP - sectionOf(wrist.mm).b, ensureBlankPress());
    M.freeMaps();
    M.syncMaps(REF_TOP);
    wrist.wear(root, 1);
    invalidateBackdrop();
    return true;
  }

  function setStop(stop, root) {
    const chosen = WRIST_STOPS[stop] ? stop : 'wearer';
    if (!active) return;
    wrist.pose(chosen, 1);
    wrist.light(lamps);
    M.syncMaps(REF_TOP);
    wrist.wear(root, 1);
    invalidateBackdrop();
  }

  /** Computes the wrist camera for `seat` at tile dimensions (w, h), keeping all cells at one px/mm scale. */
  function lookSeat(seat, w, h, { noShift = false, useFlight = true, muted = false } = {}) {
    const wp = seat.wristPose || wristPoseOf(wrist.stop);
    const stop = WRIST_STOPS[wp.stop] ? wp.stop : 'wearer';
    const s = M.framed(stop), vw = wrist.views[stop];
    const z = Math.max(WRIST_ZOOM.min, Math.min(WRIST_ZOOM.max, wp.zoom || 1));
    // As zoom climbs past 1, slide the aim point toward the dial's middle and narrow lens toward CLOSE (like wrist.js zoomed()).
    const u = z > 1 ? Math.min(1, (1 - 1 / z) * 1.35) : 0;
    const tx = s.target[0] * (1 - u) + (wp.at ? wp.at[0] : 0);
    const ty = s.target[1] * (1 - u) + (wp.at ? wp.at[1] : 0);
    const tz = s.target[2] * (1 - u) + 6 * u + (wp.at ? wp.at[2] : 0);
    const tall = s.tall + (CLOSE.tall - s.tall) * u;
    const wide = s.wide + (CLOSE.wide - s.wide) * u;
    const aspect = Math.max(0.05, w / Math.max(1, h));
    const fov = 2 * Math.atan(Math.max(tall, wide / aspect)) / D;
    const effDist = Math.max(58, Math.min(FAR, s.dist / z));

    // Base orthonormal camera frame from the stop's direction and up vector.
    vA.set(...vw.dir).normalize();             // forward from target to camera
    vB.set(...vw.up).normalize();              // up
    vC.crossVectors(vB, vA).normalize();       // right
    vB.crossVectors(vA, vC).normalize();       // orthogonal up

    // Orbit offset (az around stop-up, el around stop-right) plus optional slow-turn roll around the arm axis (X).
    const az = (wp.az || 0) * D, el = Math.max(-75, Math.min(75, wp.el || 0)) * D, roll = (wp.roll || 0) * D;
    qA.setFromAxisAngle(vB, az).multiply(qB.setFromAxisAngle(vC, -el));
    if (roll) qA.premultiply(qB.setFromAxisAngle(X, roll));
    vA.applyQuaternion(qA).normalize();
    vB.applyQuaternion(qA).normalize();

    const baseTarget = new THREE.Vector3(tx, ty, tz);
    camera.fov = fov;
    camera.aspect = aspect;
    camera.near = 2;
    camera.far = 2000;
    camera.clearViewOffset();
    camera.up.copy(vB);
    camera.position.copy(baseTarget).addScaledVector(vA, effDist);
    camera.lookAt(baseTarget);
    camera.updateProjectionMatrix();

    // Run wrist.js's collision & stump guard in the shared REF_TOP arm frame so linked cells get identical cameras.
    const refMid = REF_TOP - sectionOf(wrist.mm).b;
    M.setHeld({ top: REF_TOP, section: sectionOf(wrist.mm) });
    M.setArmPose(refMid, ensureBlankPress());
    M.bindSleeve(sharedSleeve || overlaySleeve || seat.wrist?.sleeve || null, muted);
    wrist.guard(baseTarget);

    // Save the unshifted base camera for shared backdrop rendering & px/mm measurement.
    const basePos = camera.position.clone();
    const baseQuat = camera.quaternion.clone();

    // Shift camera by this watch's skin-top difference so its skin aligns bit-for-bit with REF_TOP.
    const shiftZ = noShift || !seat.wrist ? 0 : seat.wrist.top - REF_TOP;
    if (shiftZ) {
      camera.position.z += shiftZ;
      baseTarget.z += shiftZ;
      camera.lookAt(baseTarget);
    }
    camera.updateMatrixWorld(true);
    return { basePos, baseQuat, baseTarget, fov, aspect, shiftZ };
  }

  /** True pixels per millimetre at the shared dial plane (identical across all linked cells). */
  function headScale(seat) {
    const r = seat.rect;
    if (!r || !r.w || !r.h) return 0;
    const info = lookSeat(seat, r.w, r.h, { noShift: true });
    camForward.set(0, 0, -1).applyQuaternion(info.baseQuat);
    dialAt.set(0, 0, REF_TOP + 8.5);
    const d = Math.max(20, dialAt.sub(info.basePos).dot(camForward));
    return r.h / (2 * d * Math.tan(info.fov * D / 2));
  }

  /** Normalized screen X (0..1) of the dial's centre on the wrist, so Wipe starts right across the dial. */
  function dialScreenX(seat) {
    const r = seat && seat.rect;
    if (!r || !r.w || !r.h) return 0.5;
    lookSeat(seat, r.w, r.h, { noShift: true });
    dialAt.set(0, 0, REF_TOP + 8.5).project(camera);
    return Math.max(0.15, Math.min(0.85, 0.5 + dialAt.x * 0.5));
  }

  /** Renders (or reuses cached) blurred room backdrop for the current camera & tile size. */
  const tmpCam = new THREE.PerspectiveCamera();
  function prepareBackdrop(camInfo, vw, vh, { shared = true, capH = capDesktop } = {}) {
    tmpCam.position.copy(camInfo.basePos);
    tmpCam.quaternion.copy(camInfo.baseQuat);
    tmpCam.fov = camInfo.fov;
    tmpCam.zoom = 1;
    tmpCam.aspect = vw / Math.max(1, vh);
    const p = camInfo.basePos, q = camInfo.baseQuat;
    const key = [
      wrist.look.scene, wrist.stop, wrist.look.arm, wrist.mm, M.level.toFixed(4),
      vw, vh, capH,
      p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2),
      q.x.toFixed(4), q.y.toFixed(4), q.z.toFixed(4), q.w.toFixed(4),
      camInfo.fov.toFixed(3),
    ].join('|');
    const skip = shared && key === backdropKey;
    M.backdropFor(tmpCam, vw, vh, capH, skip);
    if (!skip) backdropKey = key;
  }

  /** Positions the shared arm, contact shadow, and sleeve right before drawing a single cell (or wipe/flip pass). */
  function prepareSeat(seat, { pressOverride = null, showBackdrop = true, showArm = true, muted = false } = {}) {
    const mid = seat.wrist ? seat.wrist.mid : REF_TOP - sectionOf(wrist.mm).b;
    const pressTex = pressOverride || seat.wrist?.press || ensureBlankPress();
    M.setHeld(seat.wrist ? seat.wrist.held : { top: REF_TOP, section: sectionOf(wrist.mm) });
    M.setArmPose(mid, pressTex);
    const cut = STYLES[wrist.look.shirt].cuffed ? (seat.wrist?.sleeve || overlaySleeve) : sharedSleeve;
    M.bindSleeve(showArm ? cut : null, muted);
    if (M.arm) M.arm.visible = showArm;
    if (M.behind) M.behind.visible = showBackdrop && !muted;
  }

  /** Positions the shared arm at REF_TOP for Overlay Layers base pass (arm + sleeve + combined contact shadow). */
  function prepareOverlayBase(seats, primarySeat) {
    const mid = REF_TOP - sectionOf(wrist.mm).b;
    const pressTex = syncOverlayPress(seats);
    M.setHeld({ top: REF_TOP, section: sectionOf(wrist.mm) });
    M.setArmPose(mid, pressTex);
    const cut = STYLES[wrist.look.shirt].cuffed ? (primarySeat?.wrist?.sleeve || overlaySleeve) : sharedSleeve;
    M.bindSleeve(cut);
    if (M.arm) M.arm.visible = true;
    if (M.behind) M.behind.visible = true;
  }

  /** Sets arm & sleeve depth-only at `seat.wrist.mid` to occlude watch `seat` cleanly inside Overlay Layers. */
  function prepareOverlayDepth(seat, primarySeat, on) {
    if (on) {
      const mid = seat.wrist ? seat.wrist.mid : REF_TOP - sectionOf(wrist.mm).b;
      M.setArmPose(mid, ensureBlankPress());
      const cut = STYLES[wrist.look.shirt].cuffed ? (primarySeat?.wrist?.sleeve || overlaySleeve) : sharedSleeve;
      M.bindSleeve(cut);
      if (M.arm) M.arm.visible = true;
      M.depthOnly(true);
    } else {
      M.depthOnly(false);
    }
  }

  function setArmVisible(yes) {
    if (M.arm) M.arm.visible = yes;
    if (M.sleeve) M.sleeve.mesh.visible = yes && !!(sharedSleeve || overlaySleeve || M.sleeve.cut);
    if (M.behind) M.behind.visible = yes;
  }

  /** Redresses all watch materials in `root` when a new watch finishes building or changes in Configure. */
  function dressRoot(root) {
    if (!active) return;
    wrist.wear(root, 1);
  }

  return {
    get active() { return active; },
    get mm() { return wrist.mm; },
    get stop() { return wrist.stop; },
    get look() { return wrist.look; },
    get mood() { return wrist.mood; },
    get choices() { return wrist.choices; },
    get arm() { return M.arm; },
    get behind() { return M.behind; },
    open, close, fitSeat, unfitSeat, applyLook, applySize, setStop,
    lookSeat, headScale, dialScreenX, prepareBackdrop, prepareSeat, prepareOverlayBase, prepareOverlayDepth, setArmVisible, dressRoot,
    invalidateBackdrop,
    evening(n) { wrist.evening(n); invalidateBackdrop(); },
    lamps() { M.lamps(); },
    mute(yes) { wrist.mute(yes); },
    strip(copy, m) { wrist.strip(copy, m); },
    bare() { wrist.bare(); },
    report() {
      return {
        mm: wrist.mm, stop: wrist.stop, ...wrist.look,
        cuffed: !!STYLES[wrist.look.shirt].cuffed,
        plainHair: wrist.look.hair === 30,
      };
    },
    dispose(seats) {
      close(seats);
      if (overlayPress) { overlayPress.dispose(); overlayPress = null; }
      if (blankPress) { blankPress.dispose(); blankPress = null; }
      wrist.dispose();
    },
  };
}
