// Independent band checks for tools/wrist-depth.mjs and tools/held-depth.mjs, not run by itself.
//
// Two checks, both sent into the page as text (so they may use nothing outside this function):
//   width(watch, blind?)   on the watch as built, before it is worn: checks whether the band (strap, bracelet, or sprung coil)
//                          has enough points inside the wrist view's measuring strip (|x| <= 9 mm, kit/wrist.js measure()) to
//                          trace its inside line all the way round, or across the flat width of a sprung coil. Names the meshes
//                          that were missed. blind hides the band from the measuring strip to prove an unmeasured band is noticed.
//   buried(watch, arm, mid, swell?)
//                          on the watch as drawn on the wrist: renders the drawn band and the drawn arm from 24 directions
//                          round the wrist, looking radially in to the arm's middle line, once without the arm and once with it.
//                          Counts where the drawn arm's skin covers the drawn band (eroded so thin seams between links do not
//                          count) and any contiguous arc where the band vanishes completely beneath the skin. Uses only the drawn
//                          meshes in the scene, nothing from kit/wrist-fit.js.
//                          swell pushes the arm's skin out by that many world mm along its normals to prove buried skin is noticed.

export function bandSeen(THREE) {
  const BAND = /bracelet|strap|clasp|buckle/i, STRIP = 9, BINS = 90, PRESSED = 0.25;
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return [].concat(o.material).some((m) => m && m.visible); };
  const banded = (o, watch) => { if (o.userData && o.userData.coil) return true; for (let q = o; q && q !== watch; q = q.parent) if (BAND.test(q.name)) return true; return false; };
  const solid = (m) => !(m.transmission > 0) && !(m.transparent && m.opacity < 0.99) && m.depthWrite !== false;
  const meshName = (o, watch) => o.name || (o.parent && o.parent !== watch && o.parent.name) || '(unnamed)';

  /** Clips a 3D polygon to -lim <= x <= lim. */
  function clipX(poly, lim) {
    let pts = poly;
    for (const [sign, edge] of [[1, -lim], [-1, lim]]) {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], da = sign * (a[0] - edge), db = sign * (b[0] - edge);
        if (da >= 0) out.push(a);
        if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
      }
      pts = out; if (!pts.length) break;
    }
    return pts;
  }

  /** World-space corners of a mesh (with `give` cushions pressed as kit/wrist.js does), copies after each other. */
  function cornersOf(o) {
    const p = o.geometry.getAttribute('position'), w = o.geometry.getAttribute('give'), n = p.count, copies = o.isInstancedMesh ? o.count : 1;
    const out = new Float32Array(3 * n * copies), M = new THREE.Matrix4(), one = new THREE.Matrix4();
    for (let c = 0; c < copies; c++) {
      M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(c, one); M.multiply(one); }
      const e = M.elements;
      for (let i = 0; i < n; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (w) { x += w.getX(i) * (1 - PRESSED); y += w.getY(i) * (1 - PRESSED); z += w.getZ(i) * (1 - PRESSED); }
        const j = 3 * (c * n + i);
        out[j] = e[0] * x + e[4] * y + e[8] * z + e[12];
        out[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        out[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
    }
    return out;
  }

  /** The smoothed polar inside radius of one side, matching innerLine() in kit/wrist-fit.js. */
  function smoothLine(near) {
    const n = near.length, r = near.slice();
    for (let i = 0; i < n; i++) {
      if (Number.isFinite(r[i])) continue;
      let a = i - 1, b = i + 1;
      while (a >= 0 && !Number.isFinite(near[a])) a--;
      while (b < n && !Number.isFinite(near[b])) b++;
      r[i] = a < 0 ? (b < n ? near[b] : Infinity) : b >= n ? near[a] : near[a] + (near[b] - near[a]) * (i - a) / (b - a);
    }
    const low = r.map((_, i) => { let m = Infinity; for (let k = Math.max(0, i - 2); k <= Math.min(n - 1, i + 2); k++) m = Math.min(m, r[k]); return m; });
    return low.map((_, i) => {
      let s = 0, w = 0;
      for (let k = -4; k <= 4; k++) { let j = i + k; if (j < 0) j = -j - 1; if (j >= n) j = 2 * n - 1 - j; const g = Math.exp(-k * k / 6); s += low[j] * g; w += g; }
      return s / w;
    });
  }

  function width(watch, blind = false) {
    watch.updateMatrixWorld(true);
    const meshes = [], coils = []; let back = 0, hasStrap = false, hasBracelet = false;
    watch.traverse((o) => {
      const p = o.isMesh && o.geometry && o.geometry.getAttribute('position');
      if (!p || o.name === 'glints' || !shown(o)) return;
      const isCoil = !!(o.userData && o.userData.coil), band = banded(o, watch);
      if (isCoil) coils.push(o);
      if (band) for (let q = o; q && q !== watch; q = q.parent) { if (/\bstrap\b/i.test(q.name)) hasStrap = true; if (/bracelet/i.test(q.name)) hasBracelet = true; }
      const P = cornersOf(o), n = p.count, copies = o.isInstancedMesh ? o.count : 1;
      let y0 = Infinity, z0 = Infinity;
      for (let i = 0; i < P.length; i += 3) {
        const x = P[i], y = P[i + 1], z = P[i + 2], u = Math.abs(y);
        y0 = Math.min(y0, u); z0 = Math.min(z0, z);
        if (u < 14 && z > -6 && !isCoil && Math.abs(x) < 14) back = Math.min(back, z);
      }
      meshes.push({ o, P, n, copies, head: z0 > -9 && y0 < 12, band, isCoil });
    });

    // Sprung coil: laid by wornPath() from its flat shape (u across, s along). Check that every flat mesh spanning the middle has points there.
    if (coils.length) {
      const missedBy = new Map(); let missed = 0, run = 0;
      for (const o of coils) {
        const { flat, band } = o.userData.coil, p = flat.getAttribute('position'), ix = flat.index, count = ix ? ix.count : p.count;
        const inBins = new Set(), need = new Set();
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i), s = p.getY(i), lim = Math.min(STRIP, band.widthAt(s) * 0.4);
          if (!blind && Math.abs(u) <= lim) inBins.add(Math.floor(s / 2));
        }
        for (let t = 0; t + 2 < count; t += 3) {
          const a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t + 1) : t + 1, d = ix ? ix.getX(t + 2) : t + 2;
          if (a === b || b === d || d === a) continue;
          const ms = (p.getY(a) + p.getY(b) + p.getY(d)) / 3, lim = Math.min(STRIP, band.widthAt(ms) * 0.4);
          const loU = Math.min(p.getX(a), p.getX(b), p.getX(d)), hiU = Math.max(p.getX(a), p.getX(b), p.getX(d));
          if (hiU >= -lim && loU <= lim) need.add(Math.floor(ms / 2));
        }
        const sorted = [...need].sort((a, b) => a - b); let cur = 0, prev = -999, mMissed = 0;
        for (const bin of sorted) {
          if (!inBins.has(bin)) { mMissed++; missed++; cur = bin === prev + 1 ? cur + 1 : 1; run = Math.max(run, cur); prev = bin; }
          else cur = 0;
        }
        if (mMissed) missedBy.set(meshName(o, watch), (missedBy.get(meshName(o, watch)) || 0) + mMissed * 2);
      }
      const meshesOut = [...missedBy].sort((a, b) => b[1] - a[1]).map(([name, span]) => ({ name, span }));
      return { coil: true, missedMm: missed * 2, missedRunMm: run * 2, missedDeg: 0, missedRunDeg: 0, maxErr: 0, errDeg: 0, meshes: meshesOut };
    }

    const mid = back - 24, isStrap = hasStrap && !hasBracelet;
    const nearKit = [new Array(BINS).fill(Infinity), new Array(BINS).fill(Infinity)];
    const nearReal = [new Array(BINS).fill(Infinity), new Array(BINS).fill(Infinity)];
    const nearRealMesh = [new Array(BINS).fill(''), new Array(BINS).fill('')];
    const nearAll = [new Array(BINS).fill(Infinity), new Array(BINS).fill(Infinity)];
    const nearAllMesh = [new Array(BINS).fill(''), new Array(BINS).fill('')];
    const mark = (arr, mArr, name, y, z) => {
      const side = y < 0 ? 0 : 1, i = Math.min(BINS - 1, Math.floor(Math.atan2(Math.abs(y), z - mid) / Math.PI * BINS));
      const r = Math.hypot(y, z - mid);
      if (r < arr[side][i]) { arr[side][i] = r; if (mArr) mArr[side][i] = name; }
    };

    let stray = 0; const strays = new Set();
    for (const b of meshes) {
      const { o, P, n, copies, head, band } = b, ix = o.geometry.index, count = ix ? ix.count : n;
      const along = !head && !o.isInstancedMesh && (isStrap || n < 600), name = meshName(o, watch);
      if (!(blind && !head && band)) {
        for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) <= STRIP) mark(nearKit, null, '', P[i + 1], P[i + 2]);
        if (along) {
          for (let t = 0; t + 2 < count; t += 3) {
            const idx = [0, 1, 2].map((j) => 3 * (ix ? ix.getX(t + j) : t + j));
            if (idx[0] === idx[1] || idx[1] === idx[2] || idx[2] === idx[0]) continue;
            for (let k = 0; k < 3; k++) {
              const a = idx[k], c = idx[(k + 1) % 3], dx = P[c] - P[a], dy = P[c + 1] - P[a + 1], dz = P[c + 2] - P[a + 2], steps = Math.ceil(Math.hypot(dy, dz));
              for (let s = 1; s < steps; s++) if (Math.abs(P[a] + dx * s / steps) <= STRIP) mark(nearKit, null, '', P[a + 1] + dy * s / steps, P[a + 2] + dz * s / steps);
            }
          }
        }
      }
      // Points a part states for a wide face with no corner near its middle (userData.inside, read by kit/wrist.js). Each must lie on the part.
      for (const q of blind && !head && band ? [] : o.userData.inside || []) {
        const at = new THREE.Vector3(...q).applyMatrix4(o.matrixWorld), tri = new THREE.Triangle(), near = new THREE.Vector3(); let off = Infinity;
        for (let t = 0; t + 2 < count; t += 3) { [tri.a, tri.b, tri.c].forEach((v, j) => v.fromArray(P, 3 * (ix ? ix.getX(t + j) : t + j))); off = Math.min(off, tri.closestPointToPoint(at, near).distanceTo(at)); }
        if (off > 0.05) { stray = Math.max(stray, off); strays.add(name); }
        mark(nearKit, null, '', at.y, at.z);
      }
      if (head || !band) continue;
      for (let i = 0; i < P.length; i += 3) mark(nearAll, nearAllMesh, name, P[i + 1], P[i + 2]);
      for (let c = 0; c < copies; c++) {
        const off = c * n;
        for (let t = 0; t + 2 < count; t += 3) {
          const a = 3 * ((ix ? ix.getX(t) : t) + off), b_ = 3 * ((ix ? ix.getX(t + 1) : t + 1) + off), d = 3 * ((ix ? ix.getX(t + 2) : t + 2) + off);
          if (a === b_ || b_ === d || d === a) continue;
          const ax = P[a], bx = P[b_], dx = P[d], loX = Math.min(ax, bx, dx), hiX = Math.max(ax, bx, dx);
          if (hiX < -STRIP || loX > STRIP) continue;
          if (loX >= -STRIP && hiX <= STRIP) {
            mark(nearReal, nearRealMesh, name, P[a + 1], P[a + 2]);
            mark(nearReal, nearRealMesh, name, P[b_ + 1], P[b_ + 2]);
            mark(nearReal, nearRealMesh, name, P[d + 1], P[d + 2]);
            if (along) for (const [u, v] of [[a, b_], [b_, d], [d, a]]) {
              const dy = P[v + 1] - P[u + 1], dz = P[v + 2] - P[u + 2], steps = Math.ceil(Math.hypot(dy, dz));
              for (let s = 1; s < steps; s++) mark(nearReal, nearRealMesh, name, P[u + 1] + dy * s / steps, P[u + 2] + dz * s / steps);
            }
            continue;
          }
          const clipped = clipX([[ax, P[a + 1], P[a + 2]], [bx, P[b_ + 1], P[b_ + 2]], [dx, P[d + 1], P[d + 2]]], STRIP);
          for (let k = 0; k < clipped.length; k++) {
            const p = clipped[k], q = clipped[(k + 1) % clipped.length];
            mark(nearReal, nearRealMesh, name, p[1], p[2]);
            if (along) {
              const steps = Math.min(30, Math.ceil(Math.hypot(q[1] - p[1], q[2] - p[2])));
              for (let s = 1; s < steps; s++) mark(nearReal, nearRealMesh, name, p[1] + (q[1] - p[1]) * s / steps, p[2] + (q[2] - p[2]) * s / steps);
            }
          }
        }
      }
    }

    let missed = 0, missedRun = 0, errBins = 0, maxErr = 0;
    const byMesh = new Map();
    const note = (name, err) => {
      if (!name) return;
      const e = byMesh.get(name) || { name, bins: 0, maxErr: 0 };
      e.bins++; if (Number.isFinite(err)) e.maxErr = Math.max(e.maxErr, err);
      byMesh.set(name, e);
    };

    for (let s = 0; s < 2; s++) {
      const truth = nearKit[s].map((v, i) => Math.min(v, nearReal[s][i]));
      const lineKit = smoothLine(nearKit[s]), lineTruth = smoothLine(truth);
      const errHere = new Uint8Array(BINS);
      for (let i = 0; i < BINS; i++) {
        const diff = lineKit[i] - lineTruth[i];
        if (Number.isFinite(diff)) {
          if (diff > maxErr) maxErr = diff;
          if (diff > 0.5) { errBins++; errHere[i] = 1; }
        }
      }
      let loBand = BINS, hiBand = -1;
      for (let i = 0; i < BINS; i++) if (Number.isFinite(nearAll[s][i]) || Number.isFinite(nearReal[s][i])) { loBand = Math.min(loBand, i); hiBand = Math.max(hiBand, i); }
      let runM = 0;
      for (let i = 0; i < BINS; i++) {
        const hasAll = Number.isFinite(nearAll[s][i]), hasKit = Number.isFinite(nearKit[s][i]), hasReal = Number.isFinite(nearReal[s][i]);
        if (hasKit) runM = 0;
        else if (i >= loBand && i <= hiBand) {
          runM++; missedRun = Math.max(missedRun, runM);
          if (hasAll || hasReal) { missed++; note(nearRealMesh[s][i] || nearAllMesh[s][i], Infinity); }
        }
        // Blame only meshes whose own bin had a real miss inside |x| <= 9 contributing to an inside-line error nearby.
        if (hasReal && (!hasKit || nearKit[s][i] - nearReal[s][i] > 0.3)) {
          let nearErr = 0;
          for (let j = Math.max(0, i - 4); j <= Math.min(BINS - 1, i + 4); j++) if (errHere[j]) nearErr = Math.max(nearErr, lineKit[j] - lineTruth[j]);
          if (nearErr > 0.5) note(nearRealMesh[s][i], nearErr);
        }
      }
    }
    for (const name of strays) note(name, stray);
    maxErr = Math.max(maxErr, stray);
    const meshesOut = [...byMesh.values()].sort((a, b) => (b.maxErr - a.maxErr) || (b.bins - a.bins)).map((e) => ({ name: e.name, deg: e.bins * 2, maxErr: e.maxErr ? +e.maxErr.toFixed(2) : null }));
    return { coil: false, missedMm: 0, missedRunMm: 0, missedDeg: missed * 2, missedRunDeg: missedRun * 2, maxErr: +maxErr.toFixed(2), errDeg: errBins * 2, meshes: meshesOut };
  }

  // ---- Independent drawn-band vs drawn-arm check (WebGL signal-color render from 24 directions round the wrist) ----
  const VERT = 'uniform float swell;\nvoid main() { vec3 q = position + normal * swell; vec4 p = vec4(q, 1.);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n gl_Position = projectionMatrix * modelViewMatrix * p; }';
  const FRAG = 'uniform vec3 c; void main() { gl_FragColor = vec4(c, 1.); }';
  const flatMat = (c, side, swell = 0) => new THREE.ShaderMaterial({ side, uniforms: { c: { value: new THREE.Vector3(...c) }, swell: { value: swell } }, vertexShader: VERT, fragmentShader: FRAG });
  let renderer = null, target = null, curW = 0, curH = 0;

  function buried(watch, arm, mid, swell = 0) {
    watch.updateMatrixWorld(true); arm.updateMatrixWorld(true);
    const bare = new THREE.Scene(), worn = new THREE.Scene(), made = [], names = [];
    let xMin = Infinity, xMax = -Infinity, rMax = 0;
    const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), one = new THREE.Matrix4();
    const put = (scene, o, mat) => {
      const c = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, mat, o.count) : new THREE.Mesh(o.geometry, mat);
      if (o.isInstancedMesh) c.instanceMatrix = o.instanceMatrix;
      c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); c.frustumCulled = false; scene.add(c); made.push(mat);
    };
    const markBand = (name, side) => { const k = names.push(name); return flatMat([1, (k >> 8) / 255, (k & 255) / 255], side); };

    watch.traverse((o) => {
      const p = o.isMesh && o.geometry && o.geometry.getAttribute('position');
      if (!p || o.name === 'glints' || !shown(o)) return;
      const mats = [].concat(o.material), solidMat = mats.find((m) => m && m.visible && solid(m)), isB = banded(o, watch);
      if (!solidMat) { if (!isB) for (const sc of [bare, worn]) put(sc, o, flatMat([0, 0, 0], THREE.DoubleSide)); return; }
      if (isB) {
        const bm = markBand(meshName(o, watch), solidMat.side);
        for (const sc of [bare, worn]) put(sc, o, bm);
        const copies = o.isInstancedMesh ? o.count : 1;
        for (let c = 0; c < copies; c++) {
          m4.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(c, one); m4.multiply(one); }
          for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).applyMatrix4(m4);
            if (v.x < xMin) xMin = v.x; if (v.x > xMax) xMax = v.x;
            const r = Math.hypot(v.y, v.z - mid); if (r > rMax) rMax = r;
          }
        }
      } else {
        const hm = flatMat([0, 0, 0], solidMat.side);
        for (const sc of [bare, worn]) put(sc, o, hm);
      }
    });
    if (!Number.isFinite(xMin)) { for (const m of made) m.dispose(); return { areaMm2: 0, vanishedDeg: 0, vanishedRunDeg: 0, meshes: [] }; }
    const armScale = arm.scale && arm.scale.x ? arm.scale.x : 1;
    put(worn, arm, flatMat([0, 0, 1], THREE.FrontSide, swell ? swell / armScale : 0));

    // 24 orthographic cameras spaced every 15 degrees radially round (xc, 0, mid), stopping at the arm's axis (far = DIST).
    // Render ERODE extra rows top and bottom so eroded neighborhoods cross view boundaries without blind seams or double counting.
    const VIEWS = 24, STEP_DEG = 360 / VIEWS, PX = 0.25, DIST = 200, ERODE = 2;
    const padX = 2, spanX = Math.max(20, (xMax - xMin) + 2 * padX), xc = (xMin + xMax) / 2;
    const rApprox = Math.min(60, Math.max(34 * armScale, rMax)), halfArc = Math.max(3.5, rApprox * Math.sin((STEP_DEG / 2) * Math.PI / 180));
    const W = Math.min(1024, Math.max(64, Math.ceil(spanX / PX))), Hi = Math.min(240, Math.max(20, Math.ceil((2 * halfArc) / PX))), H = Hi + 2 * ERODE;
    const halfH = halfArc * (H / Hi), mmX = spanX / W, mmY = (2 * halfArc) / Hi, pxArea = mmX * mmY;

    if (!renderer) renderer = new THREE.WebGLRenderer({ antialias: false });
    if (!target || curW !== W || curH !== H) { if (target) target.dispose(); target = new THREE.WebGLRenderTarget(W, H); curW = W; curH = H; }
    const cam = new THREE.OrthographicCamera(-spanX / 2, spanX / 2, halfH, -halfH, 1, DIST);
    const a = new Uint8Array(4 * W * H), b = new Uint8Array(4 * W * H), mask = new Uint8Array(W * H);
    const draw = (sc, buf) => { renderer.setClearColor(0x00ff00, 1); renderer.render(sc, cam); renderer.readRenderTargetPixels(target, 0, 0, W, H, buf); };

    const byMesh = new Map(), vanished = new Uint8Array(VIEWS * Hi);
    let totalEroded = 0;

    renderer.setRenderTarget(target);
    for (let vi = 0; vi < VIEWS; vi++) {
      const deg = vi * STEP_DEG, rad = deg * Math.PI / 180, sy = Math.sin(rad), cz = Math.cos(rad);
      cam.position.set(xc, sy * DIST, mid + cz * DIST);
      cam.up.set(0, cz, -sy);
      cam.lookAt(xc, 0, mid);
      cam.updateMatrixWorld();
      draw(bare, a); draw(worn, b);

      for (let p = 0; p < W * H; p++) {
        const i = 4 * p;
        mask[p] = (a[i] === 255 && b[i] === 0 && b[i + 2] === 255) ? 1 : 0;
      }

      const viewMm2 = new Map();
      for (let y = ERODE; y < H - ERODE; y++) {
        let bareBand = 0, wornWatch = 0;
        for (let x = 0; x < W; x++) {
          const i = 4 * (y * W + x);
          if (a[i] === 255) bareBand++;
          if (b[i] === 255 || (b[i] === 0 && b[i + 1] === 0 && b[i + 2] === 0)) wornWatch++;
        }
        if (bareBand >= 8 && wornWatch === 0) vanished[vi * Hi + (y - ERODE)] = 1;

        for (let x = ERODE; x < W - ERODE; x++) {
          if (!mask[y * W + x]) continue;
          let ok = true;
          for (let dy = -ERODE; dy <= ERODE && ok; dy++) for (let dx = -ERODE; dx <= ERODE; dx++) if (!mask[(y + dy) * W + (x + dx)]) { ok = false; break; }
          if (!ok) continue;
          totalEroded += pxArea;
          const i = 4 * (y * W + x), k = a[i + 1] * 256 + a[i + 2] - 1, nm = names[k] || '(unnamed)';
          viewMm2.set(nm, (viewMm2.get(nm) || 0) + pxArea);
        }
      }
      for (const [nm, mm2] of viewMm2) {
        const e = byMesh.get(nm) || { name: nm, mm2: 0, worstDeg: deg, worstViewMm2: 0 };
        e.mm2 += mm2;
        if (mm2 > e.worstViewMm2) { e.worstViewMm2 = mm2; e.worstDeg = deg; }
        byMesh.set(nm, e);
      }
    }
    renderer.setRenderTarget(null);
    for (const m of made) m.dispose();

    let vanishedRows = 0, maxRun = 0;
    for (let i = 0; i < vanished.length; i++) if (vanished[i]) vanishedRows++;
    for (let i = 0, run = 0; i < 2 * vanished.length; i++) { run = vanished[i % vanished.length] ? run + 1 : 0; maxRun = Math.max(maxRun, Math.min(vanished.length, run)); }
    const vanishedDeg = +(vanishedRows / vanished.length * 360).toFixed(1);
    const vanishedRunDeg = +(maxRun / vanished.length * 360).toFixed(1);
    const meshesOut = [...byMesh.values()].map((e) => ({ name: e.name, mm2: +e.mm2.toFixed(2), deg: e.worstDeg })).sort((p, q) => q.mm2 - p.mm2);
    return { areaMm2: +totalEroded.toFixed(2), vanishedDeg, vanishedRunDeg, meshes: meshesOut };
  }

  return { width, buried };
}
