// STAND-IN for the hands.
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({
  buildHands({ model }) {
    const D = size.of(model), group = new THREE.Group(), mat = new THREE.MeshPhysicalMaterial({ color: 0x1f5f9a, metalness: 1, roughness: 0.2 }); group.name = 'hands';
    const hand = (l, w, z) => { const h = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, l, D.handT), mat); m.position.set(0, l / 2, z + D.handT / 2); h.add(m); group.add(h); return h; };
    const hour = hand(D.hourL, D.hourW, D.hourZ), minute = hand(D.minuteL, D.minuteW, D.minuteZ);
    const tick = (date) => { const m = date.getMinutes() + date.getSeconds() / 60; minute.rotation.z = -m * Math.PI / 30; hour.rotation.z = -((date.getHours() % 12) + m / 60) * Math.PI / 6; };
    return { group, tick };
  },
});
