// STAND-IN for the bracelet.
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({
  buildBracelet({ metal, model }) {
    const B = size.bracelet(model), o = B.spec, F = metal(model), group = new THREE.Group(); group.name = 'bracelet';
    const put = (f, x, w, l, t, m) => { const g = new THREE.Mesh(new THREE.BoxGeometry(w, l, t), m); g.position.set(x, f.P[0], f.P[1]); g.rotation.x = f.th; group.add(g); };
    for (const f of B.links) { for (const s of [1, -1]) put(f, s * (o.width - o.padW) / 2, o.padW, o.padL, o.padT, F.polished); put(f, 0, o.plateW, o.barL, o.padT - 0.5, F.brushed); }
    for (const f of B.plates) put(f, 0, o.plateW, o.plateL, o.padT - 0.2, F.polished);
    for (const f of B.ends) put(f, 0, o.plateW, o.end + 1.5, o.padT - 0.2, F.polished);
    return { group };
  },
});
