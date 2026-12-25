// STAND-IN: replaced by the builder of the bezel.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
export default (size) => {
  const { D, bezelZ, glassZ } = size;
  function buildBezel({ trim, surface, model }) {
    const group = new THREE.Group(); group.name = 'bezel';
    const top = []; for (let i = 0; i <= 12; i++) { const r = D.bezelShoulderR + (D.bezelIn - D.bezelShoulderR) * i / 12; top.push([r, bezelZ(r)]); }
    group.add(new THREE.Mesh(lathe([[[D.bezelR, D.bezelFootZ], [D.bezelR, D.bezelEdgeZ], ...top, [D.bezelIn, D.rehautTopZ - 0.3]]]), trim(model)[surface(model)]));
    return { group };
  }
  function buildClaws({ trim, model }) {
    const group = new THREE.Group(); group.name = 'claws';
    for (const s of [1, -1]) for (const t of [1, -1]) {
      const w = D.clawX - D.bezelIn, m = new THREE.Mesh(new THREE.BoxGeometry(w, D.clawY1 - D.clawY0, D.bezelCrestZ + D.clawUp - D.clawFootZ), trim(model).polished);
      m.position.set(s * (D.bezelIn + w / 2), t * (D.clawY0 + D.clawY1) / 2, (D.bezelCrestZ + D.clawUp + D.clawFootZ) / 2); group.add(m);
    }
    return { group };
  }
  function buildCrystal({ M }) {
    const group = new THREE.Group(); group.name = 'crystal';
    const up = []; for (let i = 0; i <= 10; i++) { const r = D.glassR * (1 - i / 10); up.push([r, glassZ(r) + D.glassThick]); }
    const m = new THREE.Mesh(lathe([up]), M.crystal); m.name = 'crystal top'; group.add(m);
    return { group };
  }
  return { buildBezel, buildClaws, buildCrystal };
};
