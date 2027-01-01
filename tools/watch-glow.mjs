// Which parts of a watch shine without any light to shine in (used by light-check.mjs). In each dark light, and in the night view off the wrist, the watch is
// drawn from a few sides beside two balls that stand in the same light, a matte white one and a polished one. A part glows when it is more than 3 times as bright
// as the brighter ball, and more than twice what it is beside them by day; a part of which less than half is bright only catches the lamp. The lume is left out of the picture while it is measured: it does shine by itself.
// Where there is light left, metal that takes no notice of it going down is not that bright, so there the watch's metal is measured together (all of the watch, if hardly any
// of it is metal): of its brightness by day it may keep so many times what the white ball keeps (KEEPS). Of 114 watches the most that is right was 1.44 by evening and 1.64 at
// blue hour, the middle 0.86 and 0.85. The Serpenti, when its steel was still as bright by evening as at noon, kept 1.78 and 4.86; three watches that went down by evening but
// not at blue hour kept 1.95 to 2.34 there.

import { standIn } from './watch3d-built.mjs';

const KEEPS = { dusk: 1.6, blue: 1.8 };

/** Runs in the page: puts the watch on the wrist in the studio and leaves window.measure(views) behind. */
async function setUp(base, watch) {
  document.head.innerHTML = '<style>html,body{margin:0;height:100%}#s{position:fixed;inset:0}</style>'; document.body.innerHTML = '<div id="s"></div>';
  const T = await import(`${base}watch3d/vendor/three.module.js`), add = T.Object3D.prototype.add; let scene = null, renderer = null;
  T.Object3D.prototype.add = function (...all) { if (this.isScene && all.some((o) => o && o.isDirectionalLight)) scene = this; return add.apply(this, all); };      // the stage hands out no scene
  const { mount } = await import(`${base}watch3d/kit/stage.js`);
  window.H = await mount(document.getElementById('s'), { watch, time: '10:08:30', date: '2026-12-30', glare: false, fullscreen: false }); H.stop();
  const before = scene.onBeforeRender; scene.onBeforeRender = function (r, ...rest) { renderer = r; before.call(this, r, ...rest); };
  const path = (o) => { const names = []; for (; o && o !== scene; o = o.parent) if (o.name) names.unshift(o.name); return names.join('/'); }, first = (m) => [].concat(m || [])[0];
  const N = 420, camera = new T.PerspectiveCamera(26, 1, 5, 4000), target = new T.WebGLRenderTarget(N, N, { type: T.FloatType }), light = new Float32Array(N * N * 4), whose = new Float32Array(N * N * 4), ids = new Map();
  const ball = (roughness, metalness) => new T.Mesh(new T.SphereGeometry(4, 32, 24), new T.MeshStandardMaterial({ color: 0xffffff, roughness, metalness })), balls = [ball(1, 0), ball(0.12, 1)];
  const flat = (id) => new T.ShaderMaterial({ side: T.DoubleSide, fragmentShader: `void main() { gl_FragColor = vec4( ${id}.0, 0.0, 0.0, 1.0 ); }`,
    vertexShader: 'void main() {\n vec4 p = vec4( position, 1.0 );\n #ifdef USE_INSTANCING\n p = instanceMatrix * p;\n #endif\n gl_Position = projectionMatrix * modelViewMatrix * p;\n}' });
  const draw = (into) => { renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, N, N, into); };
  window.measure = (views) => {
    const body = scene.children.find((o) => { let n = 0; if (/^watch/.test(o.name)) o.traverse((x) => { n += x.isMesh ? 1 : 0; }); return n > 8; }), turn = new T.Quaternion(), middle = new T.Vector3(), seen = new Map(); let holes = 0;      // dots a shader gave no number for
    body.updateWorldMatrix(true, true); body.getWorldQuaternion(turn); body.getWorldPosition(middle);
    for (const [round, high] of views) {
      const a = round * Math.PI / 180, e = high * Math.PI / 180, to = new T.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)).applyQuaternion(turn), up = new T.Vector3(0, 1, 0).applyQuaternion(turn);
      const right = new T.Vector3().crossVectors(up, to).normalize(), over = new T.Vector3().crossVectors(to, right);
      camera.position.copy(middle).addScaledVector(to, 150); camera.up.copy(up); camera.lookAt(middle); camera.updateMatrixWorld(true);
      balls.forEach((b, i) => { b.position.copy(middle).addScaledVector(to, 20).addScaledVector(over, 22).addScaledVector(right, i ? 21 : -21); add.call(scene, b); b.updateMatrixWorld(true); });
      renderer.setRenderTarget(target); renderer.setClearColor(0, 0); const shadows = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      const lume = new Map(); scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.userData.lume && m.emissive && !lume.has(m)) { lume.set(m, m.emissiveIntensity); m.emissiveIntensity = 0; } });
      draw(light); for (const [m, k] of lume) m.emissiveIntensity = k;
      const was = new Map(); scene.traverse((o) => {      // the same picture again, each part in a colour that is its number
        if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; const m = first(o.material); was.set(o, [o.material, o.visible]);
        if (!o.isMesh || /wrist (hair|room)/.test(o.name) || m.transmission > 0 || !m.depthWrite || (m.transparent && !balls.includes(o))) { o.visible = false; return; }
        if (!ids.has(o)) ids.set(o, ids.size + 1); o.material = flat(ids.get(o));
      });
      const back = scene.background; scene.background = null; draw(whose); scene.background = back;
      for (const [o, [m, visible]] of was) { if (o.material !== m) o.material.dispose(); o.material = m; o.visible = visible; }
      scene.remove(...balls); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = shadows;
      for (let i = 0; i < light.length; i += 4) { const id = Math.round(whose[i]); if (!id) continue; const y = 0.2126 * light[i] + 0.7152 * light[i + 1] + 0.0722 * light[i + 2]; if (!Number.isFinite(y)) { holes++; continue; } if (!seen.has(id)) seen.set(id, []); seen.get(id).push(y); }
    }
    const parts = {}, every = [0, 0], metal = [0, 0]; let beside = 0, white = 0;      // [how bright in all, dots]
    for (const [o, id] of ids) {
      const all = seen.get(id); if (!all || all.length < 12) continue; all.sort((a, b) => a - b); const mid = all[all.length >> 1], high = all[Math.floor(all.length * 0.9)];
      const total = all.reduce((a, b) => a + b, 0);
      if (balls.includes(o)) { beside = Math.max(beside, high); if (o === balls[0]) white = total / all.length; } else if (path(o).startsWith('watch')) { for (const s of first(o.material).metalness === 1 ? [every, metal] : [every]) { s[0] += total; s[1] += all.length; } const p = path(o), had = parts[p]; if (!had || high > had.high) parts[p] = { mid, high }; }
    }
    const of = metal[1] > 0.1 * every[1] ? metal : every; return { parts, beside, holes, bright: of[0] / of[1] / white };
  };
}

/** What of a watch glows, for each of the lights asked for ('night' is the night view off the wrist): [[light, part, how many times the brighter ball]], and, with no part named,
 *  [light, null, how many times what the white ball keeps of the day]. */
export async function glowing(page, base, watch, lights) {
  const FRONT = [[-25, 10], [18, 38]], ev = (x) => page.evaluate(x), found = [], by = {}; let day = 0;
  await standIn(page, base); await page.goto(`${base}blank?${watch}`);
  await ev(`(${setUp})(${JSON.stringify(base)}, ${JSON.stringify(watch)})`);
  for (const l of [null, ...lights]) {
    const off = l === 'night';
    await ev(`(async () => { await H.setNight(${off ? 1 : 0}, true); await H.setWrist(${off ? 'false' : 193}); ${off ? '' : `await H.setWristLook(${JSON.stringify({ seed: 'usual', shirt: 'none', scene: 'studio', lit: l })});`} })()`);
    await page.frames(5, 150); const { parts, beside, bright } = await ev(`measure(${JSON.stringify(off ? [...FRONT, [165, 10]] : FRONT)})`);
    if (!beside) throw new Error(`${watch}, ${l}: the balls beside the watch are not in the picture`);
    if (!l) day = bright; else if (KEEPS[l] && !(bright / day < KEEPS[l])) found.push([l, null, +(bright / day).toFixed(2)]);
    for (const [name, { mid, high }] of Object.entries(parts)) {
      if (!l) { by[name] = high / beside; continue; }
      if (mid > 2 * beside && Math.max(mid, 0.6 * high) > 3 * beside && high / beside > 2 * (by[name] || 0)) found.push([l, name, +(high / beside).toFixed(1)]);
    }
    if (l && !Object.keys(parts).length) throw new Error(`${watch}, ${l}: no part of the watch is in the picture`);
  }
  return found;
}
