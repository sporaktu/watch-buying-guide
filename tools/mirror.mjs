#!/usr/bin/env node
// Measures whether a 3D watch's polished parts read as mirrors: takes it from eight angles over 90 degrees in the display case, and for each group of
// parts gives the darkest and brightest 5%, the share that is near black (under 45 of 255) and white (over 200), how many hard dark-to-bright steps there
// are for 1,000 dots, and how wide they are. A mirror has both ends and steps 2 to 4 dots wide; a flat or glowing metal has no near black at any angle.
//
//   node tools/mirror.mjs <site-url> <watch> <model|none> <out-dir> <group:regex>[,<group:regex>...]
//   node tools/mirror.mjs http://127.0.0.1:8812/site/ datejust-41-126300 126334-0001 /tmp/dj 'bezel:bezel,flank:case polished,links:bracelet polished'
//   node tools/mirror.mjs <site-url> <watch> <model|none> --names        lists the parts, with each one's roughness and glow
//
// A regex is tested on "grandparent/parent/part" names; the first group that fits takes the part. Crystals are left out of the masks. Needs python3 with
// numpy and Pillow. The pictures stay in out-dir: t1 to t8 .png, and .mask.png with group i in the grey (i + 1) * 20.
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withPage, run, UsageError } from './watch3d-browser.mjs';
import { standIn } from './watch3d-built.mjs';

const ANGLES = [-45, -32, -19, -6, 6, 19, 32, 45], HERE = path.dirname(fileURLToPath(import.meta.url));

run(async () => {
  const [url, watch, model, out, groups] = process.argv.slice(2), names = out === '--names';
  if (!url || !watch || !model || !out || (!names && !groups)) throw new UsageError('usage: node tools/mirror.mjs <site-url> <watch> <model|none> <out-dir> <group:regex,...>   or --names in place of the last two');
  const base = url.replace(/\/?$/, '/'), list = names ? [] : groups.split(/,(?=\w+:)/).map((g) => [g.slice(0, g.indexOf(':')), g.slice(g.indexOf(':') + 1)]);
  if (!names) mkdirSync(out, { recursive: true });
  const bad = await withPage({ width: 1200, height: 1200, scale: 1 }, async (page) => {
    await standIn(page, base); await page.goto(`${base}blank?n=${Date.now()}`);
    await page.evaluate(`(async () => {
      document.documentElement.innerHTML = '<head><link rel="stylesheet" href="${base}fonts/fonts.css"><style>html,body{margin:0;height:100%}#s{position:fixed;inset:0}button,select,.watch-opts,.w3-ref{display:none!important}</style></head><body><div id="s"></div></body>';
      const T = window.T = await import('${base}watch3d/vendor/three.module.js'), add = T.Object3D.prototype.add;
      T.Object3D.prototype.add = function (...a) { if (this.isScene && this.environment !== undefined && !(window.S && window.S.environment)) window.S = this; return add.apply(this, a); };
      const { mount } = await import('${base}watch3d/kit/stage.js');
      window.H = await mount(document.getElementById('s'), { watch: ${JSON.stringify(watch)}, time: '10:08:30', date: '2026-11-26', light: 'case', fullscreen: false${model === 'none' ? '' : `, model: ${JSON.stringify(model)}`} }); H.stop();
      window.full = (x) => [x.parent && x.parent.parent, x.parent, x].map((o) => (o && o.name) || '').join('/');
    })()`);
    if (names) { console.log(await page.evaluate(`(() => { const n = new Set(); S.traverse((x) => { if (x.isMesh) { const m = x.material, e = m.emissive ? Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * m.emissiveIntensity : 0; n.add(full(x) + '   rough ' + (m.roughness ?? '-') + '   metal ' + (m.metalness ?? '-') + '   glow ' + e.toFixed(3)); } }); return [...n].join('\\n'); })()`)); return 0; }
    for (const c of ['0,0,160,0,0,0', '40,20,170,0,0,-10', '180,0,170,0,0,-10']) { await page.evaluate(`H.setCamera('${c}', true)`); await page.frames(3, 150); }   // the first frames can lose a part
    for (const [i, az] of ANGLES.entries()) {
      const at = `H.setCamera('${az},12,130,0,0,0', true)`;
      await page.evaluate(at); await page.frames(3, 120); writeFileSync(path.join(out, `t${i + 1}.png`), await page.screenshot());
      await page.evaluate(`(() => { const G = ${JSON.stringify(list)}; window.was = new Map(); S.traverse((x) => { if (!x.isMesh) return; const n = full(x), k = G.findIndex(([, r]) => new RegExp(r).test(n)); was.set(x, [x.material, x.visible]);
        if (/crystal|glint|bezel edge/.test(n)) { x.visible = false; return; }
        x.material = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'void main(){ vec4 q=vec4(position,1.0);\\n#ifdef USE_INSTANCING\\n q=instanceMatrix*q;\\n#endif\\n gl_Position=projectionMatrix*modelViewMatrix*q; }', fragmentShader: 'void main(){ gl_FragColor=vec4(vec3(' + ((k + 1) * 20 / 255).toFixed(5) + '),1.0); }' }); }); })()`);
      await page.evaluate(at); await page.frames(2, 80); writeFileSync(path.join(out, `t${i + 1}.mask.png`), await page.screenshot());
      await page.evaluate('(() => { for (const [x, [m, v]] of was) { x.material = m; x.visible = v; } })()');
    }
    const said = page.messages.filter((m) => !/GPU stall|favicon/.test(m.text)); for (const m of said) console.log(`[${m.kind}] ${m.text}`.slice(0, 400)); return said.length;
  });
  if (names) return 0;
  const r = spawnSync('python3', ['-I', path.join(HERE, 'mirror.py'), `${watch}=${path.resolve(out)}/`, ...list.map(([n]) => n)], { stdio: 'inherit' });
  return bad || r.status ? 1 : 0;
});
