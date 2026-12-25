// placeholder: a plain shape in the right place, replaced by the part's builder
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({ buildStrap({ leather, path, model, report }) {
  const band = path(model), group = new THREE.Group(); group.name = 'strap';
  const mat = new THREE.MeshStandardMaterial({ color: leather(model).hex, roughness: 0.7, side: THREE.DoubleSide });
  for (const p of [band.short, band.long]) {
    const pos = [], idx = [], n = Math.ceil(p.length), ring = [[-1, 0], [1, 0], [1, 1], [-1, 1]];
    for (let i = 0; i <= n; i++) { const s = p.length * i / n; for (const [v, w] of ring) pos.push(...p.point(s, v * p.half(s), w * p.thick(s))); }
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, b, b + 4, a, b + 4, a + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.name = `strap-${p.name}`; m.userData.cut = true; group.add(m);
  }
  for (const f of band.failures) report.warnings.push(`strap: ${f}`);
  return { group };
} });
