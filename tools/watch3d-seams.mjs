// Is a link still whole once the band has been laid in the hand or fitted round a wrist? Used by held-depth.mjs and wrist-depth.mjs, not run by itself.
//
// A link of two finishes is drawn as two meshes that meet edge to edge: a brushed bar, say, and its satin underside. If the page moves the two by
// different joints the link opens, and since no mesh has a drawn inside one looks straight through it. So: every edge where one mesh of the band ends and
// another goes on, as the watch was built, must still have both sides afterwards, in the same place.
//
// seams(THREE) runs in the page (it is sent there as text, so it may use nothing from this file). It gives
//   mark(watch)     call with the watch as built, before it is worn: finds those edges and numbers the corners, so that they are known again in a
//                   shape that was made anew, with links put on or taken out
//   torn(pull?)     which of them have come apart: { seams, torn, long, open, worst }. long: mm of edge; open: the widest gap, mm ('gone': one side is not there);
//                   worst: the longest places, in words. pull moves one side of the first link that is whole by that many mm, to prove that it is noticed.

export function seams(THREE) {
  const APART = 0.1, FINE = 200, BAND = /bracelet|strap|clasp|buckle/i;      // mm that may show nowhere; corners are the same place to 1/FINE mm
  let watch = null, list = [], edges = [];
  const named = (o) => { for (let q = o; q && q !== watch; q = q.parent) if (BAND.test(q.name)) return true; return false; };
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return [].concat(o.material).some((m) => m && m.visible); };
  /** Every corner of a mesh, copies after each other, in the watch's axes. */
  function corners(o) {
    const p = o.geometry.getAttribute('position'), n = p.count, copies = o.isInstancedMesh ? o.count : 1, out = new Float32Array(3 * n * copies), m = new THREE.Matrix4(), one = new THREE.Matrix4(), v = new THREE.Vector3();
    for (let c = 0; c < copies; c++) { m.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(c, one); m.multiply(one); } for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); out.set([v.x, v.y, v.z], 3 * (c * n + i)); } }
    return out;
  }
  /** Calls fn(a, b) for each side of every triangle that has an area, by its corners' numbers in corners(). */
  function sides(o, P, fn) {
    const g = o.geometry, n = g.getAttribute('position').count, ix = g.index ? g.index.array : null, count = ix ? ix.length : n, same = (a, b) => P[3 * a] === P[3 * b] && P[3 * a + 1] === P[3 * b + 1] && P[3 * a + 2] === P[3 * b + 2];
    for (let c = 0; c < P.length / 3 / n; c++) for (let t = 0; t + 2 < count; t += 3) { const [a, b, d] = [0, 1, 2].map((j) => (ix ? ix[t + j] : t + j) + c * n); if (same(a, b) || same(b, d) || same(d, a)) continue; fn(a, b); fn(b, d); fn(d, a); }
  }
  const gap = (P, a, b, Q, c, d) => { const by = (i, j) => Math.hypot(P[3 * i] - Q[3 * j], P[3 * i + 1] - Q[3 * j + 1], P[3 * i + 2] - Q[3 * j + 2]); return Math.min(Math.max(by(a, c), by(b, d)), Math.max(by(a, d), by(b, c))); };

  return {
    mark(group) {
      watch = group; watch.updateMatrixWorld(true); list = []; const all = new Map();
      watch.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.getAttribute('position') && o.name !== 'glints' && shown(o) && named(o)) list.push(o); });
      list.forEach((o, k) => {
        const P = corners(o), n = o.geometry.getAttribute('position').count, key = Array.from({ length: P.length / 3 }, (_, i) => `${Math.round(P[3 * i] * FINE)},${Math.round(P[3 * i + 1] * FINE)},${Math.round(P[3 * i + 2] * FINE)}`), mine = new Map();
        sides(o, P, (a, b) => { if (key[a] === key[b]) return; const id = key[a] < key[b] ? `${key[a]}|${key[b]}` : `${key[b]}|${key[a]}`, e = mine.get(id); if (e) e.times++; else mine.set(id, { k, a: a % n, b: b % n, times: 1, long: gap(P, a, a, P, b, b), at: [P[3 * a], P[3 * a + 1], P[3 * a + 2]] }); });
        for (const [id, e] of mine) if (e.times === 1) { if (!all.has(id)) all.set(id, []); all.get(id).push(e); }      // drawn from one side only: the mesh ends here
        if (!o.geometry.getAttribute('corner')) o.geometry.setAttribute('corner', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1));      // copied along with the shape's others
      });
      edges = [...all.values()].filter((e) => e.length === 2);      // where three or more meet, or one alone ends, nothing can be said
    },
    torn(pull = 0) {
      watch.updateMatrixWorld(true);
      const id = (k, a, b) => `${k}|${Math.min(a, b)}|${Math.max(a, b)}`, want = new Map(); for (const [e, f] of edges) { want.set(id(e.k, e.a, e.b), []); want.set(id(f.k, f.a, f.b), []); }
      const now = list.map((o, k) => { const P = corners(o), n = o.geometry.getAttribute('position').count, own = o.geometry.getAttribute('corner').array; sides(o, P, (a, b) => { const l = want.get(id(k, own[a % n], own[b % n])); if (l) l.push([a, b]); }); return P; });
      const apart = (e, f) => {
        const E = want.get(id(e.k, e.a, e.b)), F = want.get(id(f.k, f.a, f.b)); let most = 0;
        for (const [one, P, two, Q] of [[E, now[e.k], F, now[f.k]], [F, now[f.k], E, now[e.k]]]) for (const [a, b] of one) { let least = Infinity; for (const [c, d] of two) least = Math.min(least, gap(P, a, b, Q, c, d)); most = Math.max(most, least); }
        return most;
      };
      if (pull) {
        // Pull one side of the first seam that still has both sides after links are taken out and is still whole.
        const whole = edges.find(([e, f]) => want.get(id(e.k, e.a, e.b)).length && want.get(id(f.k, f.a, f.b)).length && apart(e, f) <= APART);
        if (whole) { const [e] = whole, P = now[e.k], moved = new Set(); for (const [a, b] of want.get(id(e.k, e.a, e.b))) for (const i of [a, b]) if (!moved.has(i)) { moved.add(i); P[3 * i + 2] += pull; } }
      }
      const out = { seams: 0, torn: 0, long: 0, open: 0, worst: [] }, places = new Map();
      for (const [e, f] of edges) {
        const E = want.get(id(e.k, e.a, e.b)), F = want.get(id(f.k, f.a, f.b));
        if (!E.length && !F.length) continue;      // whole link was taken out for a smaller wrist
        out.seams++;
        const most = apart(e, f);
        if (most <= APART) continue;
        out.torn++; out.long += e.long; out.open = Math.max(out.open, most);
        const at = `${list[e.k].name || '?'} from ${list[f.k].name || '?'} near y ${Math.round(e.at[1] / 5) * 5}, z ${Math.round(e.at[2] / 5) * 5}`, w = places.get(at) || [0, 0]; w[0] += e.long; w[1] = Math.max(w[1], most); places.set(at, w);
      }
      out.worst = [...places].sort((p, q) => q[1][0] - p[1][0]).slice(0, 12).map(([at, [long, open]]) => `${at}: ${long.toFixed(1)} mm of edge, ${Number.isFinite(open) ? `${open.toFixed(2)} apart` : 'one side is gone'}`); out.long = +out.long.toFixed(1); out.open = Number.isFinite(out.open) ? +out.open.toFixed(3) : 'gone';
      return out;
    },
  };
}
