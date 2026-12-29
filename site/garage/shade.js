// Reads the shade worked out ahead of time by tools/garage-shade.mjs: for places round and in the truck, how much of the room can be
// seen from there and which way (a mean and a direction, four bytes), and for the floor how much light reaches it.
import * as THREE from '../watch3d/vendor/three.module.js';

/** Header: 11 whole numbers of 16 bits (volume x, y, z; floor x, z; the box's y0, y1, x0, x1, half z; how much wider the floor is), then the volume (z from the middle out: the truck is taken as even on both sides), then the floor. */
export async function loadShade(url) {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error('shade ' + r.status);
    const b = await r.arrayBuffer(), h = new Int16Array(b, 0, 11), [nx, ny, nz, fx, fz, y0, y1, x0, x1, hz, far] = h, vol = new Uint8Array(b, 22, nx * ny * nz * 4), flo = new Uint8Array(b, 22 + vol.length, fx * fz);
    const volume = new THREE.Data3DTexture(vol, nx, ny, nz); volume.format = THREE.RGBAFormat; volume.type = THREE.UnsignedByteType; volume.minFilter = volume.magFilter = THREE.LinearFilter; volume.needsUpdate = true;
    const floor = new THREE.DataTexture(flo, fx, fz, THREE.RedFormat); floor.minFilter = floor.magFilter = THREE.LinearFilter; floor.unpackAlignment = 1; floor.needsUpdate = true;
    return { on: 1, volume, floor, box: [x0, y0, 0, x1, y1, hz], ground: [x0 - far, y0, -hz - far, x1 + far, y0, hz + far] };
  } catch (e) {        // no shade is a paler picture, not a broken one
    const volume = new THREE.Data3DTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); volume.needsUpdate = true;
    const floor = new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat); floor.needsUpdate = true;
    return { on: 0, volume, floor, box: [-1000, -435, 0, 4300, 1500, 1300], ground: [-1600, -435, -1900, 4900, -435, 1900], failed: String(e.message || e) };
  }
}
