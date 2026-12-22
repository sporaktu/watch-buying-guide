// PLACEHOLDER: a plain body of the right size, until the real part replaces it.
import * as THREE from '../../vendor/three.module.js';

export function buildStrap({ S }) {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x202022, roughness: 0.7 });
  for (const [name, line, length, wide] of [['short', S.shortLine, S.o.short, S.width], ['long', S.longLine, S.o.long, (s) => 2 * S.longHalf(s)]]) {
    const P = [], ix = [], n = 80;
    for (let i = 0; i <= n; i++) {
      const s = length * i / n, q = line(s), f = S.faces(name === 'short' ? s : Math.min(s, 2 * S.half - s)), w = Math.max(0.2, wide(s) / 2);
      for (const [x, h] of [[-w, -f.under], [w, -f.under], [w, f.top], [-w, f.top]]) P.push(x, q.P[0] + q.N[0] * h, q.P[1] + q.N[1] * h);
      if (i) for (let k = 0; k < 4; k++) { const a = 4 * i - 4 + k, b = 4 * i - 4 + (k + 1) % 4; ix.push(a, b, a + 4, b, b + 4, a + 4); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, mat); m.name = `strap ${name}, leather`; group.add(m);
  }
  return { group };
}
