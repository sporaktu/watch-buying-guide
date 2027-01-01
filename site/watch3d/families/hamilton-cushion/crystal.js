// The crystal: a low sapphire dome cut to the cushion, its wall standing a little over the ring, a fine ground bevel round its edge, and the
// dark seal under it. Its clear faces are seen only by what they reflect.
import * as THREE from '../../vendor/three.module.js';
import { builder, cross, sharpAt, unit } from './shape.js';
import { headOf } from './case.js';

const BEVEL = 0.11, SEAT = 3.68, AROUND = 20, ACROSS = 26;      // [R] the gray line round the edge; [E] the ledge it lies on; the mesh

export default (size) => ({
  async buildCrystal({ M }) {
    const D = headOf(size), group = new THREE.Group(), mesh = (name, part, material) => { const m = new THREE.Mesh(part.geometry(), material); m.name = name; m.castShadow = m.receiveShadow = false; group.add(m); return m; };
    group.name = 'crystal';
    const ts = Array.from({ length: AROUND * 2 + 1 }, (_, i) => i / AROUND - 1), bevel = [D.glass[0] - BEVEL, D.glass[1] - BEVEL, D.glass[2] - BEVEL * 1.12];
    const dome = (f, s) => (x, y) => { const r = Math.hypot(x, y), k = 1 / Math.sqrt(D.domeR ** 2 - r * r), n = unit([x * k * s, y * k * s, s]); return { p: [x, y, f(r)], n }; };
    const cap = (f, s, line) => { const out = builder(), at = dome(f, s); for (let q = 0; q < 4; q++) out.grid(Array.from({ length: ACROSS + 1 }, (_, j) => ts.map((t) => { const [x, y] = sharpAt(line, q, t), k = 1 - j / ACROSS; return at(x * k, y * k); })), { flip: s < 0 }); return out; };
    const strip = (rows) => { const out = builder(); for (let q = 0; q < 4; q++) out.grid(rows.map(([L, z], j) => ts.map((t) => {
      const e = 1e-3, a = sharpAt(L, q, Math.max(-1, t - e)), b = sharpAt(L, q, Math.min(1, t + e)), o = rows[j ? 0 : 1], s = j ? 1 : -1, p = sharpAt(L, q, t), c = sharpAt(o[0], q, t), zz = z(Math.hypot(...p)), up = [(p[0] - c[0]) * s, (p[1] - c[1]) * s, (zz - o[1](Math.hypot(...c))) * s];
      return { p: [...p, zz], n: unit(cross([b[0] - a[0], b[1] - a[1], 0], up)) };
    }))); return out; };
    const clear = M.crystal.clone(), low = M.crystalInner.clone(); clear.specularIntensity = 0.07; low.specularIntensity = 0.025;
    // the ground bevel scatters light: gray and matt, and the steel behind it stays visible through it
    const ground = new THREE.MeshStandardMaterial({ color: 0xaeb4b8, metalness: 0, roughness: 0.55, transparent: true, opacity: 0.42, depthWrite: false });
    const under = mesh('crystal underside', cap(size.domeUnder, -1, D.glass), low), top = mesh('crystal', cap(size.domeTop, 1, bevel), clear);
    const shoulder = (r) => size.domeTop(r) - BEVEL, edge = mesh('crystal bevel', strip([[D.glass, shoulder], [bevel, size.domeTop]]), ground), wall = mesh('crystal wall', strip([[D.glass, () => SEAT], [D.glass, shoulder]]), clear);
    under.renderOrder = 2; top.renderOrder = wall.renderOrder = 3; edge.renderOrder = 4;
    const seal = D.glass.map((v) => v + 0.02); mesh('gasket', strip([[seal, () => SEAT - 0.01], [seal, () => D.ringZ - 0.16]]), M.gasket);
    return { group, dispose() { clear.dispose(); low.dispose(); ground.dispose(); } };
  },
});
