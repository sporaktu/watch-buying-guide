// Whether the garage truck's baked light is of the shapes it has now. Plain node, no browser: tools/data.mjs runs it, in the pull request's checks too.
// The truck is built at each cut as the page builds it, and every mesh is compared with what the bake says it was made of (site/garage/baked.js, printOf).
import './node-page.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
const SITE = fileURLToPath(new URL('../../site/', import.meta.url));

export async function checkTruck(bad) {
  const again = 'run node tools/garage-bake.mjs';
  const THREE = await import('../../site/watch3d/vendor/three.module.js'), { LEVELS, meshesOf, printOf, readBake } = await import('../../site/garage/baked.js'), { detail } = await import('../../site/garage/detail.js'), { buildTruck } = await import('../../site/garage/bronco-raptor/truck.js');
  for (const [level, L] of Object.entries(LEVELS)) {
    const file = `${SITE}garage/bronco-raptor/light-${level}.bin`; if (!existsSync(file)) { bad(`garage: light-${level}.bin is missing: ${again}`); continue; }
    let known; try { known = readBake(new Uint8Array(gunzipSync(readFileSync(file)))); } catch (e) { bad(`garage: light-${level}.bin cannot be read (${e.message}): ${again}`); continue; }
    const M = new Proxy({}, { get: (c, n) => (typeof n === 'string' ? c[n] ||= Object.assign(new THREE.MeshStandardMaterial(), { name: n }) : undefined) }), failed = []; detail.k = L.detail;
    const truck = buildTruck(M, { fine: L.fine, near: L.reach > 0, most: 256, note: (s) => { if (/failed/.test(s)) failed.push(s); } }); if (failed.length) { bad(`garage: ${failed[0]}`); continue; }
    truck.traverse((o) => { if (o.userData.wheels) { o.userData.wheels('standard'); o.userData.wheels('forged'); } }); detail.k = 1;
    // sums differ in the last digits from one engine's sine to another's: a hundredth of a millimetre a corner is let pass
    const was = new Map(known.head.meshes.map(([key, ...p]) => [key, p])), odd = []; for (const { key, o } of meshesOf(truck)) { const a = was.get(key), b = printOf(o.geometry); was.delete(key); if (!a || a[0] !== b[0] || [1, 2, 3].some((k) => Math.abs(a[k] - b[k]) > 0.01 * b[0] + Math.abs(b[k]) * 1e-6)) odd.push(key); } odd.push(...was.keys());
    if (odd.length) bad(`garage: the baked light of ${odd.length} parts at level ${level} is of another shape (${odd.slice(0, 3).join(', ')}): ${again}`);
  }
}
