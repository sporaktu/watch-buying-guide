// Can one look through the band where it meets the case? Used by held-depth.mjs, not run by itself.
//
// Steel and leather are drawn from the outside only. Where a part of the band is open and one looks in at the inner side of its far wall, nothing is
// drawn there, and the hand shows. watch3d-seams.mjs finds a link that the page has pulled open; this finds every such hole, also one that the
// watch was built with. It draws the watch near each lug from 32 sides, those inner sides in a signal colour, and counts what of the hand (or
// of the air) is seen through them. An inner side with something solid behind it is not a hole and does not count.
//
// through(THREE) runs in the page (it is sent there as text, so it may use nothing from this file). It gives
//   lugs(watch)                      how far out the watch reaches without its band; call it with the watch as built, before it is worn
//   look(watch, arm, back, blind)    the holes in the band, the largest of each mesh, largest first: [{ mm2, mesh, lug: 12 | 6, up, round }], up and round the
//                                    direction it is seen from, in degrees. back: the watch is turned over. blind: with a sheet hung before the watch
//                                    that shows only its inner side, to prove that a hole is noticed

export function through(THREE) {
  const N = 512, MM = 0.08, BAND = /bracelet|strap|clasp|buckle/i, UP = [25, 40, 55, 75], ROUND = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];      // N pixels of MM millimetres
  const banded = (o, watch) => { for (let q = o; q && q !== watch; q = q.parent) if (BAND.test(q.name)) return true; return false; };
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; const m = [].concat(o.material)[0]; return m && m.visible; }, solid = (m) => !(m.transmission > 0) && !(m.transparent && m.opacity < 0.99) && m.depthWrite !== false;
  const VERTEX = 'void main() { vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n gl_Position = projectionMatrix * modelViewMatrix * p; }', FRAGMENT = 'uniform vec3 c; void main() { gl_FragColor = vec4(c, 1.); }';
  const flat = (c, side) => new THREE.ShaderMaterial({ side, uniforms: { c: { value: new THREE.Vector3(...c) } }, vertexShader: VERTEX, fragmentShader: FRAGMENT });
  let renderer = null, target = null, reach = 0;

  return {
    lugs(watch) {
      watch.updateMatrixWorld(true); reach = 0; const v = new THREE.Vector3();
      watch.traverse((o) => { const p = o.isMesh && !o.isInstancedMesh && o.geometry.getAttribute('position'); if (!p || !shown(o) || banded(o, watch)) return; for (let i = 0; i < p.count; i++) reach = Math.max(reach, Math.abs(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y)); });
      return reach;
    },
    look(watch, arm, back, blind = false) {
      if (!renderer) { renderer = new THREE.WebGLRenderer({ antialias: false }); target = new THREE.WebGLRenderTarget(N, N); }
      // all: the watch, black, with its undrawn inner sides red and numbered, and the hand blue; bare: the same without those inner sides
      const all = new THREE.Scene(), bare = new THREE.Scene(), made = [], names = [], up = back ? -1 : 1; watch.updateMatrixWorld(true); arm.updateMatrixWorld(true);
      const put = (scene, o, m) => { const c = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, o.count) : new THREE.Mesh(o.geometry, m); if (o.isInstancedMesh) c.instanceMatrix = o.instanceMatrix; c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); c.frustumCulled = false; scene.add(c); made.push(m); };
      const inner = (name) => { const k = names.push(name); return flat([1, (k >> 8) / 255, (k & 255) / 255], THREE.BackSide); };
      watch.traverse((o) => {
        if (!o.isMesh || !o.geometry.getAttribute('position') || o.name === 'glints' || !shown(o)) return; const m = [].concat(o.material)[0], band = banded(o, watch);
        if (!solid(m)) { if (!band) for (const s of [all, bare]) put(s, o, flat([0, 0, 0], THREE.DoubleSide)); return; }      // the crystal: what is seen in it is no hole
        for (const s of [all, bare]) put(s, o, flat([0, 0, 0], m.side)); if (m.side === THREE.FrontSide && band) put(all, o, inner(o.name));
      });
      for (const s of [all, bare]) put(s, arm, flat([0, 0, 1], THREE.FrontSide));
      const sheet = blind ? new THREE.Mesh(new THREE.PlaneGeometry(200, 200), inner('the sheet of the self-test')) : null; if (sheet) { all.add(sheet); made.push(sheet.material); }
      const camera = new THREE.OrthographicCamera(-N / 2 * MM, N / 2 * MM, N / 2 * MM, -N / 2 * MM, 1, 400), a = new Uint8Array(4 * N * N), b = new Uint8Array(4 * N * N), best = new Map(), d = new THREE.Vector3(), t = new THREE.Vector3();
      const draw = (scene, to) => { renderer.setClearColor(0x00ff00, 1); renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, N, N, to); }, hit = (i) => a[i] === 255 && (b[i + 1] === 255 || b[i + 2] === 255);
      renderer.setRenderTarget(target);
      for (const side of [1, -1]) for (const high of blind ? UP.slice(-1) : UP) for (const round of blind ? ROUND.slice(0, 1) : ROUND) {
        const e = high * Math.PI / 180, r = round * Math.PI / 180, by = new Map(); d.set(Math.cos(e) * Math.cos(r), Math.cos(e) * Math.sin(r), up * Math.sin(e)); t.set(0, side * (reach - 2), 0);
        camera.up.set(0, 0, up); camera.position.copy(t).addScaledVector(d, 150); camera.lookAt(t);
        if (sheet) { sheet.position.copy(t).addScaledVector(d, 120); sheet.lookAt(t); }      // its outer side away from the camera
        draw(all, a); draw(bare, b);
        // a pixel counts with its four neighbours: the thin line along an edge is not a hole
        for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = 4 * (y * N + x); if (hit(i) && hit(i - 4) && hit(i + 4) && hit(i - 4 * N) && hit(i + 4 * N)) { const k = a[i + 1] * 256 + a[i + 2] - 1; by.set(k, (by.get(k) || 0) + MM * MM); } }
        for (const [k, mm2] of by) { const was = best.get(names[k]); if (!was || was.mm2 < mm2) best.set(names[k], { mm2, mesh: names[k], lug: side > 0 ? 12 : 6, up: high, round }); }
      }
      renderer.setRenderTarget(null); for (const m of made) m.dispose(); if (sheet) sheet.geometry.dispose();
      return [...best.values()].sort((p, q) => q.mm2 - p.mm2);
    },
  };
}
