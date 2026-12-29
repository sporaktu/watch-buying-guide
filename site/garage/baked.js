// The light worked out ahead of time by tools/garage-bake.mjs, and how it finds its way back onto the truck's parts.
//
// One file for each way the truck is cut into triangles (LEVELS): a header in JSON, then the air round the truck (for places in a box: how much
// light passes, and from which way), then the floor (how much light reaches it), then a number for every corner of every mesh (how much of an
// evenly lit room reaches it, counting what comes off the floor and off other parts), as its square root in one byte.
import * as THREE from '../watch3d/vendor/three.module.js';

export const FORMAT = 1;
/** What each quality level leaves out. The outlines, the paint and the light are the same at all four; `detail` is how finely rounded edges
 *  and curves are cut, `fine` the small bars deep in the tread, `reach` how near (mm) a tire has to be for its full tread (0: never). */
export const LEVELS = { full: { detail: 1, fine: 1, reach: 3400 }, light: { detail: 0.62, fine: 0, reach: 0 }, lightest: { detail: 0.33, fine: 0, reach: 0 } };

/** Every mesh with a name of its own that stays the same from one visit to the next. */
export function meshesOf(root) {
  const seen = {}, out = []; root.traverse((o) => { if (!o.isMesh) return; let top = o.parent; while (top && !top.name) top = top.parent; const name = `${top ? top.name : ''}/${o.name}`; seen[name] = (seen[name] || 0) + 1; out.push({ key: `${name}#${seen[name]}`, o }); });
  return out;
}
/** What a shape comes to, for telling whether a bake is of the shape there is now: how many corners, and the sums of their places and squares. */
export function printOf(g) {
  const p = g.attributes.position.array, s = [0, 0, 0, 0]; for (let i = 0; i < p.length; i += 3) { s[0] += p[i]; s[1] += p[i + 1]; s[2] += p[i + 2]; s[3] += p[i] * p[i] + p[i + 1] * p[i + 1] + p[i + 2] * p[i + 2]; }
  return [p.length / 3, ...s.map(v => +v.toPrecision(8))];
}
export function readBake(b) {
  const n = new DataView(b.buffer, b.byteOffset, 4).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))); if (head.format !== FORMAT) throw new Error('the baked light is of another format');
  let o = 4 + n; const take = (k) => b.subarray(o, o += k), air = take(4 * head.air.n[0] * head.air.n[1] * head.air.n[2]), floor = take(head.ground.n[0] * head.ground.n[1]), lit = new Map(); for (const [key, count] of head.meshes) lit.set(key, take(count)); if (o !== b.length) throw new Error('the baked light is cut short');
  return { head, air, floor, lit };
}
/** Fetches it. Without it the truck is paler, not broken. */
export async function loadShade(url) {
  let r = null, failed = ''; try { const a = await fetch(url); if (!a.ok) throw new Error('shade ' + a.status); r = readBake(new Uint8Array(await new Response(a.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); } catch (e) { failed = String(e.message || e); }
  const [nx, ny, nz] = r ? r.head.air.n : [1, 1, 1], B = r ? r.head.air.box : [-1000, -435, 0, 4300, 1540, 1300], [fx, fz] = r ? r.head.ground.n : [1, 1], G = r ? r.head.ground.box : [-2700, -3000, 6000, 3000], Y = B[1];
  const volume = new THREE.Data3DTexture(r ? r.air.slice() : new Uint8Array([128, 128, 128, 255]), nx, ny, nz); volume.format = THREE.RGBAFormat; volume.type = THREE.UnsignedByteType; volume.minFilter = volume.magFilter = THREE.LinearFilter; volume.needsUpdate = true;
  const floor = new THREE.DataTexture(r ? r.floor.slice() : new Uint8Array([255]), fx, fz, THREE.RedFormat); floor.minFilter = floor.magFilter = THREE.LinearFilter; floor.unpackAlignment = 1; floor.needsUpdate = true;
  /** Gives every mesh its corners' light. A mesh the bake does not know (another browser may cut a corner more or less) keeps to the air's. */
  const onto = (root) => { const odd = []; for (const { key, o } of meshesOf(root)) { const g = o.geometry; if (g.attributes.lit) continue; const n = g.attributes.position.count, v = r?.lit.get(key), a = new Uint8Array(2 * n); if (v && v.length === n) for (let i = 0; i < n; i++) { a[2 * i] = v[i]; a[2 * i + 1] = 255; } else if (r) odd.push(key); g.setAttribute('lit', new THREE.BufferAttribute(a, 2, true)); } return odd; };
  return { on: r ? 1 : 0, volume, floor, box: B, ground: [G[0], Y, G[1], G[2], Y, G[3]], onto, failed };
}
