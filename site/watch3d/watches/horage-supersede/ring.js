// Turning the bezel: one way, anticlockwise seen from the front, a tooth (one minute) at a time. The maker's page says both "unidirectional"
// (spec list, manual) and "bi-directional" (story); a diver's bezel and two of three sources say one way. The size of a click is [E].
//
// Only the toothed edge is taken hold of, so a drag that starts on the scale or the dial turns the watch. A press moves the ring on by one
// minute; a drag along the edge takes it round click by click and does nothing going back. The stage only says that a part was pressed,
// not where the pointer is, so this listens for the pointer itself and stops in dispose().
import * as THREE from '../../vendor/three.module.js';
import { lathe, TAU } from '../../kit/geo.js';
import { D } from './dims.js';

const CLICK = TAU / D.teeth, SPEED = 18;   // radians; how fast the ring catches up, per second

/** root: the watch's group. ring: the bezel's. Returns { zone, press, tick, dispose }. */
export function bezelTurn({ root, ring, canvas, frozen }) {
  const R = D.row1R[1] + 0.25, top = D.row2Z[1] + 0.1, level = (D.row1Z[0] + D.row2Z[1]) / 2;
  const zone = new THREE.Mesh(lathe([[[R, D.bezelZ0], [R, top]], [[R, top], [D.insertR1 + 0.15, top + 0.2]]], { segs: 96 }), new THREE.MeshBasicMaterial({ visible: false }));
  zone.name = 'bezel edge';
  let clicks = 0, shown = 0, camera = null, hold = null;
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(), back = new THREE.Matrix4();

  // The pointer's angle round the watch, in the plane half way up the teeth; null when the watch is seen too much from the side to read one.
  const angle = (ev) => {
    const box = canvas.getBoundingClientRect();
    if (!camera || !box.width || !box.height) return null;
    at.set((ev.clientX - box.left) / box.width * 2 - 1, 1 - (ev.clientY - box.top) / box.height * 2);
    ray.setFromCamera(at, camera); ray.ray.applyMatrix4(back.copy(root.matrixWorld).invert());
    const { origin: o, direction: d } = ray.ray;
    if (Math.abs(d.z) < 0.35) return null;
    const t = (level - o.z) / d.z;
    return Math.atan2(o.y + t * d.y, o.x + t * d.x);
  };
  const down = (ev) => { if (hold && !hold.from) Object.assign(hold, { from: [ev.clientX, ev.clientY], angle: angle(ev) }); };
  const move = (ev) => {
    if (!hold || !hold.from) return;
    if (Math.hypot(ev.clientX - hold.from[0], ev.clientY - hold.from[1]) > 5) hold.dragged = true;
    const a = angle(ev);
    if (a !== null && hold.angle !== null) {
      hold.sum = Math.max(0, hold.sum + Math.atan2(Math.sin(a - hold.angle), Math.cos(a - hold.angle)));   // never backwards
      const n = Math.floor(hold.sum / CLICK); clicks += n; hold.sum -= n * CLICK;
    }
    hold.angle = a;
  };
  // the stage's own listener (capture phase, added first) has called press.down() by the time ours runs
  canvas.addEventListener('pointerdown', down, true); window.addEventListener('pointermove', move);

  return {
    zone,
    press: { object: zone, down() { hold = { from: null, angle: null, sum: 0, dragged: false }; }, up() { if (hold && !hold.dragged) clicks++; hold = null; } },
    tick(dt, cam) {
      if (cam) camera = cam;
      const to = clicks * CLICK;
      shown = frozen || Math.abs(to - shown) < 1e-4 ? to : shown + (to - shown) * Math.min(1, dt * SPEED);
      ring.rotation.z = shown;
    },
    dispose() { canvas.removeEventListener('pointerdown', down, true); window.removeEventListener('pointermove', move); zone.material.dispose(); },
  };
}
