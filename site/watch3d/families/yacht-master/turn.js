// The bezel turns both ways in clicks, and only its grip edge is taken hold of, so a drag that starts on the scale or the dial
// still turns the watch.
// - A press on the edge turns it one minute of the scale (two clicks): clockwise on the 3 o'clock side of the watch, back on
//   the 9 o'clock side. A single click would be too small a move to see.
// - A drag that starts on the edge turns the bezel with the pointer, click by click, as a thumb on the grip would.
// The parts pressed are two unseen half-rings over the edge that stay put while the bezel turns under them. The stage tells a
// watch only that a part was pressed and let go, not where the pointer is, so the watch listens for the pointer itself while the
// edge is held, and stops when it is freed (dispose).
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

const PRESS = 2;   // clicks to a press: 6 degrees, one minute of the scale

export default ({ D }) => {
  const CLICK = (2 * Math.PI) / D.bezelClicks;   // 3 degrees

  /** group: the watch's, which gets the two zones. ring(): the turning part of the bezel it wears now. */
  function makeTurn({ renderer, group, ring, frozen }) {
    const canvas = renderer.domElement;
    let clicks = 0, shown = 0, cam = null, grab = null;
    const tick = (dt, camera) => {
      if (camera) cam = camera;
      const target = clicks * CLICK, r = ring();
      shown = frozen ? target : shown + (target - shown) * Math.min(1, dt * 16);
      if (r) r.rotation.z = shown;
    };

    // The angle about the watch's axis of the point of the bezel under the pointer: where the pointer's ray meets the plane of
    // the rim when the bezel is seen from in front, and the near wall of the grip when it is seen from the side. Returns
    // [angle, which] or null when there is nothing to read (no camera yet).
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inverse = new THREE.Matrix4(), point = new THREE.Vector3();
    const rimPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -D.rimZ);
    const angleAt = (ev) => {
      if (!cam) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      ray.ray.applyMatrix4(inverse.copy(group.matrixWorld).invert());
      const o = ray.ray.origin, d = ray.ray.direction;
      if (Math.abs(d.z) >= 0.5) return ray.ray.intersectPlane(rimPlane, point) ? [Math.atan2(point.y, point.x), 'rim'] : null;
      const a = d.x * d.x + d.y * d.y, b = 2 * (o.x * d.x + o.y * d.y), c = o.x * o.x + o.y * o.y - D.gripR * D.gripR;
      const disc = b * b - 4 * a * c;
      if (a < 1e-9 || disc < 0) return null;
      const near = (-b - Math.sqrt(disc)) / (2 * a), t = near > 0 ? near : (-b + Math.sqrt(disc)) / (2 * a);
      return t > 0 ? [Math.atan2(o.y + t * d.y, o.x + t * d.x), 'wall'] : null;
    };
    // Runs after the stage's own listener has called down(), so the hold exists by now and gets its starting point.
    const onDown = (ev) => {
      if (!grab || grab.x !== null) return;
      grab.x = ev.clientX; grab.y = ev.clientY; grab.angle = angleAt(ev);
    };
    const onMove = (ev) => {
      if (!grab || grab.x === null) return;
      grab.far = Math.max(grab.far, Math.hypot(ev.clientX - grab.x, ev.clientY - grab.y));
      const at = angleAt(ev);
      // Only a move read the same way as the last one counts, so changing from rim to wall mid-drag cannot jump.
      if (at && grab.angle && at[1] === grab.angle[1]) {
        const d = at[0] - grab.angle[0];
        grab.turn += Math.atan2(Math.sin(d), Math.cos(d));   // the short way round
        const steps = Math.round(grab.turn / CLICK);
        if (steps !== 0) grab.turned = true;
        clicks = grab.from + steps;   // rotation about +Z is anticlockwise from the front, as the angle is
      }
      grab.angle = at;
    };
    canvas.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointermove', onMove);
    const dispose = () => {
      canvas.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointermove', onMove);
    };

    const press = [], unseen = new THREE.MeshBasicMaterial({ visible: false });
    const edge = [[[D.gripR + 0.3, D.gripZ0], [D.gripR + 0.3, D.rimZ + 0.1]], [[D.gripR + 0.3, D.rimZ + 0.1], [D.rimR0, D.rimZ + 0.1]]];
    for (const [name, phi0, step] of [['bezel edge, 3 o\'clock side', -Math.PI / 2, -PRESS], ['bezel edge, 9 o\'clock side', Math.PI / 2, PRESS]]) {
      const zone = new THREE.Mesh(lathe(edge, { segs: 48, phi0, phiLen: Math.PI }), unseen);
      zone.name = name;
      group.add(zone);
      press.push({
        object: zone,
        down() { grab = { step, from: clicks, turn: 0, turned: false, far: 0, x: null, y: null, angle: null }; },
        // Let go without having dragged: a plain press, one minute of the scale.
        up() { if (grab && !grab.turned && grab.far < 5) clicks = grab.from + grab.step; grab = null; },
      });
    }
    return { tick, press, dispose };
  }

  return { makeTurn };
};
