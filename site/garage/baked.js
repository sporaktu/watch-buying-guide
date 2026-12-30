// The light worked out ahead of time by tools/garage-bake.mjs, and how it finds its way back onto the truck's parts.
//
// One file for each way the truck is cut into triangles (LEVELS): a header in JSON, then the air round the truck (for places in a box: how much
// light passes, and from which way), then the floor (how much light reaches it), then a number for every corner of every mesh (how much of an
// evenly lit room reaches it, counting what comes off the floor and off other parts), as its square root in one byte. Each part that can be
// swapped (bronco-raptor/parts.js) has such files too, with its own corners and with what it changes on the rest of the truck.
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
/** How the truck stood when a light was worked out: each wheel's travel, the body's height and lean. */
export const standing = ({ stance: s, body: b }) => [...s.travel, ...b.t, b.R[0][1], b.R[1][2], b.R[0][2]].map(v => +v.toFixed(4));
/** A short name for the shapes a bake was made of, for telling whether a part's own file goes with the truck's. */
export function nameOf(meshes) { let h = 2166136261; for (const c of JSON.stringify(meshes)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); }
/** The truck's file, or a part's: that one holds what is different with the part on (one byte each, the difference round 256) and the part's own corners. */
export function readBake(b) {
  const n = new DataView(b.buffer, b.byteOffset, 4).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))); if (head.format !== FORMAT) throw new Error('the baked light is of another format');
  let o = 4 + n; const take = (k) => b.subarray(o, o += k), air = take(4 * head.air.n[0] * head.air.n[1] * head.air.n[2]), floor = take(head.ground.n[0] * head.ground.n[1]), lit = new Map(), moved = new Map(); for (const [key, count] of head.meshes) lit.set(key, take(count)); for (const [key, count] of head.moved || []) moved.set(key, take(count)); if (o !== b.length) throw new Error('the baked light is cut short');
  return { head, air, floor, lit, moved };
}
const unpack = async (url) => { const a = await fetch(url); if (!a.ok) throw new Error('light ' + a.status); return readBake(new Uint8Array(await new Response(a.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); };
/** Fetches it. Without it the truck is paler, not broken. */
export async function loadShade(url) {
  let r = null, failed = ''; try { r = await unpack(url); } catch (e) { failed = String(e.message || e); }
  const [nx, ny, nz] = r ? r.head.air.n : [1, 1, 1], B = r ? r.head.air.box : [-1000, -435, 0, 4300, 1540, 1300], [fx, fz] = r ? r.head.ground.n : [1, 1], G = r ? r.head.ground.box : [-2700, -3000, 6000, 3000], Y = B[1];
  const volume = new THREE.Data3DTexture(r ? r.air.slice() : new Uint8Array([128, 128, 128, 255]), nx, ny, nz); volume.format = THREE.RGBAFormat; volume.type = THREE.UnsignedByteType; volume.minFilter = volume.magFilter = THREE.LinearFilter; volume.needsUpdate = true;
  const floor = new THREE.DataTexture(r ? r.floor.slice() : new Uint8Array([255]), fx, fz, THREE.RedFormat); floor.minFilter = floor.magFilter = THREE.LinearFilter; floor.unpackAlignment = 1; floor.needsUpdate = true;
  const parts = new Map(); let on = [], lastAir = '';
  // [differences, how many parts in 255 one of their steps is]
  const sum = (base, L, to) => { if (L.length < 2) to.set(base); const all = L.length > 1 ? Float32Array.from(base) : to; for (const [d, k] of L) for (let i = 0; i < to.length; i++) { const v = d[i]; if (v) { const w = all[i] + (v > 127 ? v - 256 : v) * k; all[i] = L.length > 1 ? w : Math.max(0, Math.min(255, w)); } } if (all !== to) for (let i = 0; i < to.length; i++) to[i] = Math.max(0, Math.min(255, all[i])); }, step = (p) => p.head.step || 1;
  /** Fetches the light of a part: what it changes on the truck, and its own. */
  const add = async (name, address) => { if (!r || parts.has(name)) return ''; try { const p = await unpack(address); if (p.head.base !== nameOf(r.head.meshes)) throw new Error('it goes with another truck'); parts.set(name, p); return ''; } catch (e) { return `no light for ${name}: ${e.message || e}`; } };
  /** Says which parts are on. */
  const wear = (names) => { on = names.filter(n => parts.has(n)); const key = on.join(); if (!r || key === lastAir) return; lastAir = key; sum(r.air, on.map(n => [parts.get(n).air, step(parts.get(n))]), volume.image.data); volume.needsUpdate = true; sum(r.floor, on.map(n => [parts.get(n).floor, step(parts.get(n))]), floor.image.data); floor.needsUpdate = true; };
  /** Gives every mesh its corners' light. A mesh the bake does not know (another browser may cut a corner more or less) keeps to the air's. */
  const onto = (root) => {
    const odd = [], done = new Set(), P = on.map(n => parts.get(n));
    for (const { key, o } of meshesOf(root)) {
      const g = o.geometry; if (done.has(g)) continue; done.add(g); const D = P.map(p => [p.moved.get(key), step(p)]).filter(d => d[0]), by = on.filter((n, i) => P[i].moved.has(key)).join(); if (g.attributes.lit && g.userData.litBy === by) continue;
      const n = g.attributes.position.count, v = r?.lit.get(key) || [...parts.values()].map(p => p.lit.get(key)).find(Boolean), a = g.attributes.lit ? g.attributes.lit.array : new Uint8Array(2 * n); g.userData.litBy = by;
      if (v && v.length === n) { let w = v; if (D.length) { w = new Uint8Array(n); sum(v, D.filter(d => d[0].length === n), w); } for (let i = 0; i < n; i++) { a[2 * i] = w[i]; a[2 * i + 1] = 255; } } else if (g.userData.like?.attributes.lit?.array.length === a.length) a.set(g.userData.like.attributes.lit.array); else if (r) odd.push(key);
      if (g.attributes.lit) g.attributes.lit.needsUpdate = true; else g.setAttribute('lit', new THREE.BufferAttribute(a, 2, true));
    }
    return odd;
  };
  return { on: r ? 1 : 0, volume, floor, box: B, ground: [G[0], Y, G[1], G[2], Y, G[3]], onto, add, wear, failed };
}
