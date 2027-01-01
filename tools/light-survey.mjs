#!/usr/bin/env node
// Measures how the light falls on the metal of 3D watches, the same eight angles over 90 degrees in each view, so that a fault of one view or of one
// watch shows in numbers. For every watch it saves pictures, masks that say which part each dot belongs to, and a list of the parts with their material.
// tools/light-survey.py then gives, for the polished and the brushed parts of each view: the darkest and brightest 5%, the share near black and near
// white, the steps from dark to bright, the contrast of the grain, and how far the light moves as the watch turns.
//
//   node tools/light-survey.mjs <site-url> <out-dir> <watch>[@<reference>] [...more] [--views case,wrist] [--trial file.js] [--list]
//   python3 tools/light-survey.py <out-dir>                      writes <out-dir>/survey.json and survey.csv
//
// Views: case (the jewel box, what visitors see), real (the real room), classic (the studio), night (the case with the light turned down), and the wrist by day in each of its
// rooms: wrist (the one it opens in), wrist-beach, wrist-studio, wrist-stone. --list saves only the parts and the choices each watch is sold with.
// --trial runs a file in the page once the watch is up, with T (three.js), S (the scene) and H (the stage's handle), and VIEW before each view's pictures:
// it is for trying a change of light without changing the site; if it sets window.TRIAL, that is called before every frame is drawn.
//
// Serve the site first (tools/serve.mjs). The camera and its lens are the same in all views, and the glare is off, so that views can be compared.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { withPage, run, UsageError } from './watch3d-browser.mjs';
import { standIn } from './watch3d-built.mjs';

const ANGLES = [-45, -32, -19, -6, 6, 19, 32, 45], ELEVATION = 12, DISTANCE = 130, SIZE = 1000, FOV = 26;
const VIEWS = { case: {}, real: { light: 'real' }, classic: { light: 'classic' }, night: { night: 1 }, wrist: { wrist: {} }, 'wrist-beach': { wrist: { scene: 'beach' } }, 'wrist-studio': { wrist: { scene: 'studio' } }, 'wrist-stone': { wrist: { scene: 'stone' } } };

const args = process.argv.slice(2), take = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const flag = (name) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };

/** Puts one watch on an empty page, with the scene in S and the stage's handle in H, and the loop stopped. */
const open = (base, watch, ref, light) => `(async () => {
  document.documentElement.innerHTML = '<head><link rel="stylesheet" href="${base}fonts/fonts.css"><style>html,body{margin:0;height:100%;background:#17181a}#s{position:fixed;inset:0}#s *{visibility:hidden!important}#s canvas{visibility:visible!important}</style></head><body><div id="s"></div></body>';
  const T = window.T = await import('${base}watch3d/vendor/three.module.js'), scenes = new Set(), add = T.Object3D.prototype.add, fit = T.PerspectiveCamera.prototype.updateProjectionMatrix;
  T.Object3D.prototype.add = function (...a) { if (this.isScene) scenes.add(this); return add.apply(this, a); };
  const { mount } = await import('${base}watch3d/kit/stage.js');
  window.H = await mount(document.getElementById('s'), { watch: ${JSON.stringify(watch)}, time: '10:08:30', date: '2026-11-26', light: ${JSON.stringify(light)}, glare: false, fullscreen: false${ref ? `, model: ${JSON.stringify(ref)}` : ''} }); H.stop();
  const meshes = (s) => { let n = 0; s.traverse((o) => { if (o.isMesh) n++; }); return n; };
  window.S = [...scenes].sort((a, b) => meshes(b) - meshes(a))[0];
  // The camera is placed from the watch, not from the room: on the wrist the watch lies turned in the room, and the angles must be the same on its metal in every view.
  const before = S.onBeforeRender, dir = new T.Vector3(), up = new T.Vector3(), mid = new T.Vector3(), q = new T.Quaternion();
  S.onBeforeRender = function (...a) {
    const camera = a[2], from = window.FROM;
    if (from && camera.isPerspectiveCamera) {
      const g = window.WATCH = S.children.find((o) => { let n = 0; if (!onArm(o)) o.traverse((x) => { if (x.isMesh) n++; }); return n > 8; }), az = from[0] * Math.PI / 180, el = from[1] * Math.PI / 180;
      g.updateWorldMatrix(true, true); g.getWorldQuaternion(q); g.getWorldPosition(mid);
      dir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q);
      camera.up.copy(up); camera.position.copy(mid).addScaledVector(dir, from[2]); camera.lookAt(mid); camera.up.set(0, 1, 0); camera.near = 5; camera.far = 4000; camera.fov = window.LENS || camera.fov; fit.call(camera); camera.updateMatrixWorld(true);
    }
    before.apply(this, a); if (window.TRIAL) window.TRIAL(...a);
  };
  window.pathOf = (x) => { const p = []; for (; x && x !== S; x = x.parent) if (x.name) p.unshift(x.name); return p.join('/'); };
  window.onArm = (x) => { for (; x && x !== S; x = x.parent) if (/^(wrist|sleeve|cuff|arm)/.test(x.name || '')) return true; return false; };
})()`;

/** The parts, each with the number it has in the masks, and what its material is. Numbered once: a part keeps its number in every view. */
const PARTS = `(() => {
  window.IDS = window.IDS || new Map(); const out = [], round = (v) => (typeof v === 'number' ? +v.toFixed(4) : v);
  S.traverse((x) => {
    if (!x.isMesh || onArm(x)) return; if (!IDS.has(x)) IDS.set(x, IDS.size + 1);
    for (let shown = x; shown; shown = shown.parent) if (!shown.visible) return;
    const m = [].concat(x.material)[0], tex = (t) => (t ? t.name || t.uuid.slice(0, 6) : null);
    out.push({ id: IDS.get(x), name: pathOf(x), type: m.type, material: m.name || '', color: m.color && '#' + m.color.getHexString(), rough: round(m.roughness), metal: round(m.metalness), env: tex(m.envMap), envStrength: round(m.envMapIntensity),
      glow: round(m.emissive ? Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * m.emissiveIntensity : 0), glowMap: !!m.emissiveMap, aniso: round(m.anisotropy || 0), brushed: !!(m.defines && 'BRUSHED_ROOM' in m.defines), sparkle: m.userData.sparkle || null,
      coat: round(m.clearcoat || 0), roughMap: !!m.roughnessMap, metalMap: !!m.metalnessMap, map: !!m.map, normalMap: !!m.normalMap, painted: !!m.vertexColors, clear: !!m.transparent, opacity: round(m.opacity), toned: m.toneMapped,
      own: Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? String(m.onBeforeCompile).length : 0, each: Object.prototype.hasOwnProperty.call(x, 'onBeforeRender') });
  });
  return out;
})()`;
const LIGHTS = `(() => { const l = []; S.traverse((o) => { if (o.isLight) l.push({ type: o.type, name: o.name, strength: +o.intensity.toFixed(3), color: '#' + o.color.getHexString() }); }); return { lamps: l, room: S.environmentIntensity, about: H.about && H.about.light || null }; })()`;

/** Paints every part in its number (red the low byte, green the high) and hides what is clear, so a picture says what each dot is. The arm stays, as number 0: it covers parts.
 *  With place, it paints instead where on the watch the dot is, half a millimetre a step, so a spot on the metal can be followed as the watch turns. */
const mask = (place) => `(() => { window.WAS = new Map(); const inv = WATCH.matrixWorld.clone().invert(); S.traverse((x) => { if (!x.isMesh && !x.isPoints && !x.isLine && !x.isSprite) return; const m = [].concat(x.material)[0]; WAS.set(x, [x.material, x.visible]);
  const arm = onArm(x);
  if (!x.isMesh || /wrist (hair|room)/.test(x.name) || (!arm && (m.transparent || m.transmission > 0 || /crystal(?! seat)|glint/.test(pathOf(x).replace(/dial: [^/]*/, 'dial'))))) { x.visible = false; return; }
  const id = arm ? 0 : IDS.get(x) || 0;
  x.material = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { inv: { value: inv } }, vertexShader: 'uniform mat4 inv; varying vec3 at; void main(){ vec4 q=vec4(position,1.0);\\n#ifdef USE_INSTANCING\\n q=instanceMatrix*q;\\n#endif\\n at=(inv*modelMatrix*q).xyz; gl_Position=projectionMatrix*modelViewMatrix*q; }',
    fragmentShader: ${place} ? 'varying vec3 at; void main(){ gl_FragColor=vec4(floor(clamp(at*2.0+128.0,0.0,255.0))/255.0,1.0); }' : 'varying vec3 at; void main(){ gl_FragColor=vec4(' + ((id & 255) / 255).toFixed(6) + ',' + ((id >> 8) * 16 / 255).toFixed(6) + ',' + (id ? '1.0' : '0.0') + ',1.0); }' }); }); })()`;
const UNMASK = '(() => { for (const [x, [m, v]] of WAS) { if (x.material !== m) x.material.dispose(); x.material = m; x.visible = v; } })()';

run(async () => {
  const listing = flag('--list'), views = (take('--views') || 'case,wrist').split(','), trial = take('--trial'), [url, out, ...watches] = args;
  if (!url || !out || !watches.length) throw new UsageError('usage: node tools/light-survey.mjs <site-url> <out-dir> <watch>[@<reference>] [...] [--views case,wrist] [--trial file.js] [--list]');
  for (const v of views) if (!VIEWS[v]) throw new UsageError(`no such view: ${v} (${Object.keys(VIEWS).join(', ')})`);
  const base = url.replace(/\/?$/, '/'), code = trial ? readFileSync(path.resolve(trial), 'utf8') : '';
  let failed = 0;
  for (const name of watches) {
    const [watch, ref] = name.split('@'), dir = path.join(path.resolve(out), name.replace(/[^\w.@-]/g, '_')), began = Date.now();
    if (existsSync(path.join(dir, 'parts.json'))) { console.log(`${name}: there already`); continue; }
    mkdirSync(dir, { recursive: true });
    try {
      await withPage({ width: SIZE, height: SIZE, scale: 1 }, async (page) => {
        const said = { watch, ref: ref || null, views: {} }; await standIn(page, base);
        let light;
        for (const view of listing ? ['case'] : [...views].sort((a, b) => !!VIEWS[a].light - !!VIEWS[b].light)) {   // another light has the watch opened anew, so these come last
          const v = VIEWS[view];
          if (light === undefined || (v.light || null) !== light) {
            light = v.light || null;
            await page.goto(`${base}blank?n=${Date.now()}`);
            await page.evaluate(open(base, watch, ref, light));
            said.options = await page.evaluate('(() => { const a = H.about || {}; return { name: a.name, options: a.options ? { axes: a.options.axes.map((x) => ({ id: x.id, name: x.name, choices: x.choices.map((c) => c.id) })), models: a.options.models } : null, straps: (a.straps || []).map((s) => s.id) }; })()');
            if (code) await page.evaluate(`(async () => { ${code}\n })()`);
          }
          await page.evaluate('window.LENS = 0; window.FROM = null');
          await page.evaluate(`(async () => { window.VIEW = ${JSON.stringify(view)}; await H.setNight(${v.night || 0}, true); ${v.wrist ? `if (H.setWristLook) await H.setWristLook(${JSON.stringify({ scene: 'kyoto', seed: 'usual', ...v.wrist })}); await H.setWrist(true, 'wearer', true);` : 'if (H.wrist && H.wrist.on) await H.setWrist(false, null, true);'} H.stop(); })()`);
          await page.frames(3, 400);
          for (const c of ['0,0,160,0,0,0', '40,20,170,0,0,-10', '0,30,150,0,0,0']) { await page.evaluate(`H.setCamera('${c}', true)`); await page.frames(2, 120); }   // the first frames can lose a part
          await page.evaluate(`window.LENS = ${FOV}`);
          said.views[view] = { parts: await page.evaluate(PARTS), lights: await page.evaluate(LIGHTS) };
          if (listing) continue;
          for (const [i, az] of ANGLES.entries()) {
            const at = `window.FROM = [${az}, ${ELEVATION}, ${DISTANCE}]; H.setCamera('0,0,${DISTANCE},0,0,0', true)`, file = path.join(dir, `${view}-${i + 1}`);
            await page.evaluate(at); await page.frames(2, 60); writeFileSync(`${file}.png`, await page.screenshot());
            for (const [kind, place] of [['mask', false], ['place', true]]) { await page.evaluate(mask(place)); await page.evaluate(at); await page.frames(2, 40); writeFileSync(`${file}.${kind}.png`, await page.screenshot()); await page.evaluate(UNMASK); }
          }
        }
        said.messages = page.messages.filter((m) => !/GPU stall|favicon/.test(m.text)).map((m) => `[${m.kind}] ${m.text}`.slice(0, 300));
        writeFileSync(path.join(dir, 'parts.json'), JSON.stringify(said));
        console.log(`${name}: ${Object.entries(said.views).map(([k, v]) => `${k} ${v.parts.length} parts`).join(', ')}, ${((Date.now() - began) / 1000).toFixed(0)} s${said.messages.length ? `, ${said.messages.length} messages: ${said.messages[0]}` : ''}`);
      });
    } catch (e) { failed++; console.log(`${name}: FAILED ${e.message.slice(0, 300)}`); }
  }
  return failed ? 1 : 0;
});
