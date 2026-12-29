// Whether the garage truck's baked light is of the shapes it has now. Plain node, no browser: tools/data.mjs runs it, in the pull request's checks too.
// The truck is built at each cut as the page builds it, and every mesh is compared with what the bake says it was made of (site/garage/baked.js, printOf).
import './node-page.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
const SITE = fileURLToPath(new URL('../../site/', import.meta.url));

export async function checkTruck(bad) {
  const again = 'run node tools/garage-bake.mjs';
  const THREE = await import('../../site/watch3d/vendor/three.module.js'), { LEVELS, meshesOf, printOf, nameOf, readBake, standing } = await import('../../site/garage/baked.js'), { EXTRAS, makePart } = await import('../../site/garage/bronco-raptor/parts.js'), { detail } = await import('../../site/garage/detail.js'), { buildTruck } = await import('../../site/garage/bronco-raptor/truck.js'), { stanceOf } = await import('../../site/garage/bronco-raptor/pose.js'), { standWheels, shoeTires } = await import('../../site/garage/bronco-raptor/wheels.js');
  for (const [level, L] of Object.entries(LEVELS)) {
    const file = `${SITE}garage/bronco-raptor/light-${level}.bin`; if (!existsSync(file)) { bad(`garage: light-${level}.bin is missing: ${again}`); continue; }
    let known; try { known = readBake(new Uint8Array(gunzipSync(readFileSync(file)))); } catch (e) { bad(`garage: light-${level}.bin cannot be read (${e.message}): ${again}`); continue; }
    const M = new Proxy({}, { get: (c, n) => (typeof n === 'string' ? c[n] ||= Object.assign(new THREE.MeshStandardMaterial(), { name: n }) : undefined) }), failed = []; detail.k = L.detail;
    const truck = buildTruck(M, { fine: L.fine, near: L.reach > 0, most: 256, note: (s) => { if (/failed/.test(s)) failed.push(s); } }); if (failed.length) { bad(`garage: ${failed[0]}`); continue; }
    // sums differ in the last digits from one engine's sine to another's: a hundredth of a millimetre a corner is let pass
    const differ = (head, list) => { const was = new Map(head.meshes.map(([key, ...p]) => [key, p])), odd = []; for (const { key, o } of list) { const a = was.get(key), b = printOf(o.geometry); was.delete(key); if (!a || a[0] !== b[0] || [1, 2, 3].some((k) => Math.abs(a[k] - b[k]) > 0.01 * b[0] + Math.abs(b[k]) * 1e-6)) odd.push(key); } return [...odd, ...was.keys()]; };
    const odd = differ(known.head, meshesOf(truck)); if (odd.length) { bad(`garage: the baked light of ${odd.length} parts at level ${level} is of another shape (${odd.slice(0, 3).join(', ')}): ${again}`); detail.k = 1; continue; }
    const taken = new Map(meshesOf(truck).map(m => [m.key, 'the truck']));      // parts stand on the truck side by side once each has been on, so no two may share a name
    for (const extra of EXTRAS) {
      const f = `${SITE}garage/bronco-raptor/parts/${extra.name}-${level}.bin`, redo = `${again} --only ${extra.name}`; if (!existsSync(f)) { bad(`garage: the light of ${extra.name} at level ${level} is missing: ${redo}`); continue; }
      let own; try { own = readBake(new Uint8Array(gunzipSync(readFileSync(f)))); } catch (e) { bad(`garage: ${extra.name}-${level}.bin cannot be read (${e.message}): ${redo}`); continue; }
      if (own.head.base !== nameOf(known.head.meshes)) { bad(`garage: the light of ${extra.name} at level ${level} goes with an earlier truck: ${redo}`); continue; }
      const g = await makePart(M, extra, { fine: L.fine, near: L.reach > 0, most: 256, gear: truck.userData.gear, note: (s) => { if (/failed/.test(s)) failed.push(s); } }); if (failed.length) { bad(`garage: ${extra.name}: ${failed[0]}`); break; }
      // a suspension or a ground also sets how the truck stands, and on a ground each tire has its own shape
      const land = g.userData.scene || null, pose = stanceOf(extra.slot.id === 'add' ? {} : { [extra.slot.id]: extra.item.id }, land), now = standing(pose); if (!own.head.stance || now.some((v, i) => Math.abs(v - own.head.stance[i]) > 0.05)) { bad(`garage: with ${extra.name} the truck stands otherwise than its light at level ${level} was worked out for: ${redo}`); continue; }
      const twin = land ? null : meshesOf(g).find(m => taken.has(m.key)); if (twin) { bad(`garage: ${extra.name} and ${taken.get(twin.key)} both have a part named ${twin.key}: once both have been on, one stays without its light`); continue; } if (!land) for (const m of meshesOf(g)) taken.set(m.key, extra.name);
      const list = meshesOf(g); if (land) { const tires = [truck.children.find(o => o.name === 'wheels').children.find(o => o.name === 'tire ko2'), await makePart(M, EXTRAS.find(e => e.name === 'tire-grappler'), { fine: L.fine, near: L.reach > 0, most: 256 })]; for (const [t, tire] of [[tires[0]], [tires[1], 'grappler']]) { const p = stanceOf({ terrain: extra.item.id, tire }, land); standWheels(t, p.wheels); shoeTires(t, p); list.push(...meshesOf(t.children.find(o => / shod$/.test(o.name)))); t.userData.shoe(null); } }
      const lost = differ(own.head, list); if (lost.length) bad(`garage: the baked light of ${extra.name} at level ${level} is of another shape (${lost.slice(0, 3).join(', ')}): ${redo}`);
    }
    detail.k = 1;
  }
}
