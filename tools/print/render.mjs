// Headless renderer for Bronco Raptor 3D print deliverables on preview port 8939.
// Drives headless Chromium directly over CDP WebSocket (Node 26 built-in WebSocket) and respects the shared GPU.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { rmSync, mkdtempSync } from 'node:fs';
import { FILAMENTS, SLOT_BY_NUM } from './lib/config.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const PRINT_ROOT = '/home/gray/Pictures/watch3d/bronco-raptor/print';
const PORT = 8939;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.stl': 'application/octet-stream',
  '.bin': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

function startPreviewServer(port = PORT) {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const u = new URL(req.url, `http://127.0.0.1:${port}`);
      const p = decodeURIComponent(u.pathname);
      let filePath = null;
      if (p.startsWith('/print/')) {
        filePath = path.join(PRINT_ROOT, p.slice('/print/'.length));
      } else {
        filePath = path.join(REPO_ROOT, p.replace(/^\/+/, ''));
      }
      if (existsSync(filePath) && statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!filePath || !existsSync(filePath) || statSync(filePath).isDirectory()) {
        res.writeHead(404).end('not found: ' + p);
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

function findChrome() {
  for (const p of ['/usr/bin/chromium', '/usr/bin/google-chrome-stable']) {
    if (existsSync(p)) return p;
  }
  throw new Error('No headless chromium/chrome found');
}

async function launchBrowser({ width = 1280, height = 800 } = {}) {
  const userDir = mkdtempSync(path.join(os.tmpdir(), 'print-render-'));
  const chrome = findChrome();
  const useSoftware = process.env.WATCH3D_RENDERER === 'software';
  const glFlags = useSoftware
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : ['--enable-gpu', '--ignore-gpu-blocklist'];
  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDir}`,
    `--window-size=${width},${height}`,
    '--hide-scrollbars',
    ...glFlags,
    'about:blank',
  ];
  const proc = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = '';
    const t = setTimeout(() => reject(new Error('Chromium DevTools timeout\n' + stderr)), 25000);
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(t); resolve(m[1]); }
    });
    proc.on('exit', (code) => { clearTimeout(t); reject(new Error(`Chromium exited ${code}\n${stderr}`)); });
  });

  // Get first page target WebSocket URL
  const httpBase = wsUrl.replace(/^ws:\/\//, 'http://').replace(/\/devtools\/browser\/.*$/, '');
  const targets = await (await fetch(`${httpBase}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let msgId = 1;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const data = JSON.parse(ev.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) reject(new Error(data.error.message));
      else resolve(data.result);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = msgId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  const evalJS = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res.result?.value;
  };

  const goto = async (url) => {
    await send('Page.navigate', { url });
    for (let i = 0; i < 120; i++) {
      const ok = await evalJS('document.readyState === "complete"');
      if (ok) break;
      await new Promise((r) => setTimeout(r, 100));
    }
  };

  const screenshot = async (outPath) => {
    await new Promise((r) => setTimeout(r, 80));
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    mkdirSync(path.dirname(outPath), { recursive: true });
    writeFileSync(outPath, Buffer.from(data, 'base64'));
  };

  const close = () => {
    try { ws.close(); } catch {}
    try { proc.kill('SIGTERM'); } catch {}
    try { rmSync(userDir, { recursive: true, force: true }); } catch {}
  };

  return { send, evalJS, goto, screenshot, close };
}

function slotStyle(slot) {
  const f = SLOT_BY_NUM[slot];
  return {
    color: f.hex,
    roughness: f.roughness,
    metalness: f.metalness,
    translucent: f.translucent,
    opacity: f.opacity ?? 1.0,
  };
}

function legendFor(slots) {
  return [...new Set(slots)].sort((a, b) => a - b).map((s) => ({
    color: SLOT_BY_NUM[s].hex,
    label: `S${s}: ${SLOT_BY_NUM[s].name}`,
  }));
}

/** Render all Stage 1 test piece pictures (wheel+tire assembled & exploded, front corner at rest/exploded/joints, plates). */
export async function renderStage1() {
  const server = await startPreviewServer(PORT);
  const browser = await launchBrowser({ width: 1280, height: 800 });
  const base = `http://127.0.0.1:${PORT}`;
  const outWheel = path.join(PRINT_ROOT, 'test-pieces', 'wheel-and-tire');
  const outCorner = path.join(PRINT_ROOT, 'test-pieces', 'front-corner');
  const manifest = JSON.parse(readFileSync(path.join(PRINT_ROOT, 'test-pieces', 'stage1-manifest.json'), 'utf8'));

  try {
    await browser.goto(`${base}/tools/print/preview.html`);
    for (let i = 0; i < 40; i++) {
      if (await browser.evalJS('!!window.__printPreview?.ready')) break;
      await new Promise((r) => setTimeout(r, 100));
    }

    // 1. Test Piece A: Assembled Wheel + TPU KO2 Tire (3/4 view showing sidewall lettering + tread + beadlock ring)
    const wheelItems = [
      { url: '/print/test-pieces/wheel-and-tire/stl/ko2-tire__slot8-tpu-black.stl', ...slotStyle(8) },
      { url: '/print/test-pieces/wheel-and-tire/stl/wheel-64t-rim__slot2-charcoal-black.stl', ...slotStyle(2), pos: [0, 0, 5.2] },
      { url: '/print/test-pieces/wheel-and-tire/stl/wheel-64t-beadlock-ring__slot4-cast-silver.stl', ...slotStyle(4), pos: [0, 0, 5.2] },
    ];
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: wheelItems,
      floorZ: 0,
      title: 'Test Piece A — Ford 64T Wheel + BFGoodrich 37" KO2 TPU Tire (1:10)',
      subtitle: '92.6 mm OD x 31.8 mm W | Mechanical beadlock seat (no glue) | 18 compliant internal ribs | Raised sidewall lettering',
      legend: legendFor([2, 4, 8]),
    })})`);
    await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: 35, elDeg: 42, pad: 1.25 })`);
    await browser.screenshot(path.join(outWheel, 'wheel-and-tire-assembled.png'));

    // 2. Test Piece A: Exploded Wheel + Tire + Bushing + Clip + Center Cap
    const wheelExploded = [
      { url: '/print/test-pieces/wheel-and-tire/stl/ko2-tire__slot8-tpu-black.stl', ...slotStyle(8), pos: [-45, 0, 0] },
      { url: '/print/test-pieces/wheel-and-tire/stl/wheel-64t-rim__slot2-charcoal-black.stl', ...slotStyle(2), pos: [40, 0, 0] },
      { url: '/print/test-pieces/wheel-and-tire/stl/wheel-64t-beadlock-ring__slot4-cast-silver.stl', ...slotStyle(4), pos: [40, 0, 12] },
      { url: '/print/test-pieces/wheel-and-tire/stl/wheel-hub-bushing__slot2-charcoal-black.stl', ...slotStyle(2), pos: [40, 0, -22] },
      { url: '/print/test-pieces/wheel-and-tire/stl/wheel-hub-retainer-clip__slot2-charcoal-black.stl', ...slotStyle(2), pos: [40, 0, 34] },
      { url: '/print/test-pieces/wheel-and-tire/stl/wheel-center-cap-disc__slot3-hardtop-grey.stl', ...slotStyle(3), pos: [40, 0, 46] },
    ];
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: wheelExploded,
      floorZ: -25,
      title: 'Test Piece A — Exploded Wheel, Bushing, Retainer Clip & TPU Tire',
      subtitle: 'Printed-only bushing slides into Ø16.15 mm dual 688ZZ bearing seats; tire stretches over 48 mm beadlock lip',
      legend: legendFor([2, 3, 4, 8]),
    })})`);
    await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: 28, elDeg: 26, pad: 1.3 })`);
    await browser.screenshot(path.join(outWheel, 'wheel-and-tire-exploded.png'));

    // 3. Test Piece B: Front Suspension Corner Assembled on Stand (with Wheel+Tire mounted)
    const asmBase = '/print/test-pieces/_assembled';
    const cornerAsm = [
      { url: `${asmBase}/stand.stl`, ...slotStyle(2) },
      { url: `${asmBase}/lowerArm.stl`, ...slotStyle(4) },
      { url: `${asmBase}/upperArm.stl`, ...slotStyle(2) },
      { url: `${asmBase}/lowerGimbal.stl`, ...slotStyle(2) },
      { url: `${asmBase}/upperGimbal.stl`, ...slotStyle(2) },
      { url: `${asmBase}/knuckle.stl`, ...slotStyle(4) },
      { url: `${asmBase}/tieRod.stl`, ...slotStyle(4) },
      { url: `${asmBase}/rackSlider.stl`, ...slotStyle(4) },
      { url: `${asmBase}/shockLowBlack.stl`, ...slotStyle(2) },
      { url: `${asmBase}/shockLowOrange.stl`, ...slotStyle(5) },
      { url: `${asmBase}/shockTop.stl`, ...slotStyle(4) },
      { url: `${asmBase}/springRest.stl`, ...slotStyle(2) },
    ];
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: cornerAsm,
      floorZ: -43.5,
      title: 'Test Piece B — Working Front Suspension Corner on Test Stand (1:10)',
      subtitle: '33.0 mm scaled wheel travel | 2-DOF gimbal ball joints | Linked rack steering (±25°) | Printed PETG-HF FOX coil-over',
      legend: legendFor([2, 4, 5]),
    })})`);
    await browser.evalJS(`window.__printPreview.autoFrame({
      azDeg: 24, elDeg: 18, pad: 1.35,
      callouts: [
        { pos: [3.3, -73.0, 39.5], dx: 55, dy: -45, text: 'Upper 2-DOF gimbal (0.225 mm radial clr)' },
        { pos: [-9.5, -59.0, 19.0], dx: -70, dy: -55, text: 'FOX 3.1 coil-over (0.28 mm rod clr, 2.55 mm spring)' },
        { pos: [-0.8, -83.5, -15.0], dx: 60, dy: 45, text: 'Lower 2-DOF gimbal + Ø7.90 mm hub spindle' },
        { pos: [-19.5, -24.0, 2.4], dx: -80, dy: 30, text: 'Rack slider (0.28 mm clr, ±25° steer)' },
      ]
    })`);
    await browser.screenshot(path.join(outCorner, 'front-corner-joints-closeup.png'));

    // 4. Test Piece B with Wheel+Tire mounted on stand!
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: [
        ...cornerAsm,
        { url: `${asmBase}/wheelRim.stl`, ...slotStyle(2) },
        { url: `${asmBase}/wheelRing.stl`, ...slotStyle(4) },
        { url: `${asmBase}/tire.stl`, ...slotStyle(8) },
      ],
      floorZ: -46.3,
      title: 'Test Piece A + B — Wheel & TPU Tire Mounted on Front Corner Stand',
      subtitle: 'Zero collisions verified across full droop (-21.5 mm), rest (0 mm), full bump (+11.5 mm), and ±25° steering lock',
      legend: legendFor([2, 4, 5, 8]),
    })})`);
    await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: 36, elDeg: 16, pad: 1.28 })`);
    await browser.screenshot(path.join(outCorner, 'front-corner-with-wheel.png'));

    // 5. Stage 1 Plate Layout Renders (using EXACT .3mf placement coordinates from stage1-manifest.json!)
    const stlUrl = (subdir, name, slot) => `/print/${subdir}/stl/${name}__slot${slot}-${SLOT_BY_NUM[slot].id}.stl`;
    const mapPlacements = (placements, subdir, nameOverrideFn = (n) => n) => {
      const out = [];
      for (const p of placements) {
        if (p.parts) {
          for (const sub of p.parts) {
            out.push({ url: stlUrl(subdir, nameOverrideFn(sub.name), sub.slot), ...slotStyle(sub.slot), pos: [p.cx, p.cy, 0], rotZ: p.rotZ || 0 });
          }
        } else {
          out.push({ url: stlUrl(subdir, nameOverrideFn(p.name), p.slot), ...slotStyle(p.slot), pos: [p.cx, p.cy, 0], rotZ: p.rotZ || 0 });
        }
      }
      return out;
    };

    const cornerNameMap = (n) => n.startsWith('pin-main') ? 'pin-main-3mm' : n.startsWith('pin-steer') ? 'pin-steer-2.4mm' : n;
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: mapPlacements(manifest.corner3mf.placements, 'test-pieces/front-corner', cornerNameMap),
      bed: { bedX: 330, bedY: 320, showPrimeTower: true },
      title: 'H3C Plate Layout — Test Piece B: Front Suspension Corner (330 × 320 mm)',
      subtitle: `Est. ${manifest.corner3mf.estimate.totalGrams} g PETG-HF | ~${manifest.corner3mf.estimate.totalHours} h | 0.16 mm layers | Slots 2, 4, 5 | All 20 parts fit cleanly`,
      legend: legendFor([2, 4, 5]),
    })})`);
    await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: -90, elDeg: 62, pad: 1.15 })`);
    await browser.screenshot(path.join(outCorner, 'plate-front-corner.png'));

    const wheelNameMap = (n) => n === 'wheel-64t-ring' ? 'wheel-64t-beadlock-ring' : n;
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: mapPlacements(manifest.wheel3mf.placements, 'test-pieces/wheel-and-tire', wheelNameMap),
      bed: { bedX: 330, bedY: 320, showPrimeTower: true },
      title: 'H3C Plate Layout — Test Piece 1A: Ford 64T Wheel Rigid Plate (330 × 320 mm)',
      subtitle: `Est. ${manifest.wheel3mf.estimate.totalGrams} g PETG-HF | ~${manifest.wheel3mf.estimate.totalHours} h | Slots 2, 3, 4 | Zero supports`,
      legend: legendFor([2, 3, 4]),
    })})`);
    await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: -90, elDeg: 62, pad: 1.15 })`);
    await browser.screenshot(path.join(outWheel, 'plate-wheel-rigid.png'));

    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: [{ url: stlUrl('test-pieces/wheel-and-tire', 'ko2-tire', 8), ...slotStyle(8), pos: [165, 160, 0] }],
      bed: { bedX: 330, bedY: 320, showPrimeTower: false },
      title: 'H3C Plate Layout — Test Piece 1B: BFGoodrich KO2 Tire TPU Plate (330 × 320 mm)',
      subtitle: `Est. ${manifest.tire3mf.estimate.totalGrams} g TPU 75A (2.85 mm Slot 8) | ~${manifest.tire3mf.estimate.totalHours} h | Outer lettering UP | Zero supports`,
      legend: legendFor([8]),
    })})`);
    await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: -90, elDeg: 62, pad: 1.15 })`);
    await browser.screenshot(path.join(outWheel, 'plate-tire-tpu.png'));

    console.log('Stage 1 renders saved cleanly!');
  } finally {
    browser.close();
    server.close();
  }
}

/** Render all Stage 2 rolling chassis pictures (assembled, exploded, droop/rest/bump triptych, rear joint closeup, all 4 H3C plates). */
export async function renderStage2() {
  const server = await startPreviewServer(PORT);
  const browser = await launchBrowser({ width: 1280, height: 800 });
  const base = `http://127.0.0.1:${PORT}`;
  const outDir = path.join(PRINT_ROOT, 'chassis');
  const manifest = JSON.parse(readFileSync(path.join(outDir, 'stage2-manifest.json'), 'utf8'));

  try {
    await browser.goto(`${base}/tools/print/preview.html`);
    for (let i = 0; i < 40; i++) {
      if (await browser.evalJS('!!window.__printPreview?.ready')) break;
      await new Promise((r) => setTimeout(r, 100));
    }

    const toSceneItems = (list, explodeFn = null) => list.map((it) => ({
      url: it.url,
      ...slotStyle(it.slot),
      explode: explodeFn ? explodeFn(it.name) : undefined,
    }));

    // 1. Assembled Rolling Chassis — Front 3/4 View (at Rest / Ride Height)
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: toSceneItems(manifest.assembledManifest.rest),
      floorZ: -46.3,
      title: 'Stage 2 — 1:10 Working Rolling Chassis (Ride Height / Rest)',
      subtitle: `Wheelbase 294.9 mm | 33.0 mm F / 35.6 mm R travel | Linked +26.1°/-24.3° steering | Springs sized for ${manifest.weightBudget.estimatedTotalModelG} g model`,
      legend: legendFor([2, 4, 5, 8]),
    })})`);
    await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: 34, elDeg: 18, pad: 1.25 })`);
    await browser.screenshot(path.join(outDir, 'chassis-rest-front-3q.png'));

    // 2. Assembled Rolling Chassis — Rear 3/4 View (showing 5-link solid axle, silver Raptor diff cover, FOX piggyback shocks)
    await browser.evalJS(`window.__printPreview.autoFrame({
      azDeg: 215, elDeg: 20, pad: 1.25,
      callouts: [
        { pos: [305, -2, 0], dx: 70, dy: -45, text: 'Cast-silver Raptor diff cover + R badge' },
        { pos: [274, -52, 42], dx: -85, dy: -55, text: 'FOX 3.1 piggyback shock (0.28 mm rod clr)' },
        { pos: [250, -50, -4], dx: -75, dy: 50, text: '5-link pivots (0.275 mm radial clr)' },
      ]
    })`);
    await browser.screenshot(path.join(outDir, 'chassis-rest-rear-3q.png'));

    // 3. Exploded Chassis View
    const explodeChassis = (n) => {
      if (n.includes('frame-front')) return [-35, 0, 28];
      if (n.includes('frame-rear')) return [35, 0, 28];
      if (n.includes('belly-skid')) return [0, 0, -28];
      if (n.includes('wheel-FL') || n.includes('tire-FL')) return [0, -45, 0];
      if (n.includes('wheel-FR') || n.includes('tire-FR')) return [0, 45, 0];
      if (n.includes('wheel-RL') || n.includes('tire-RL')) return [25, -45, 0];
      if (n.includes('wheel-RR') || n.includes('tire-RR')) return [25, 45, 0];
      if (n.startsWith('r-axle') || n.startsWith('r-diff')) return [30, 0, -22];
      return [0, 0, 0];
    };
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: toSceneItems(manifest.assembledManifest.rest, explodeChassis),
      floorZ: -75,
      title: 'Stage 2 — Rolling Chassis Exploded Assembly View',
      subtitle: 'Interlocking 2-piece ladder frame + front IFS + 5-link rear solid axle + linked rack + 4 wheels/tires',
      legend: legendFor([2, 4, 5, 8]),
    })})`);
    await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: 38, elDeg: 24, pad: 1.28 })`);
    await browser.screenshot(path.join(outDir, 'chassis-exploded.png'));

    // 4. Articulated Suspension Views: Full Droop, Rest, Full Bump, Full Steer Left
    for (const [poseKey, label, sub] of [
      ['droop', 'Chassis — Full Droop (-21.5 mm F / -24.0 mm R)', '0 collisions verified across all 4 corners, shocks extended to 75.6 mm F / 82.3 mm R'],
      ['rest', 'Chassis — Ride Height / Rest (0 mm)', 'Sprung mass settled at Ford ride height (GROUND = -43.5 mm below hubs)'],
      ['bump', 'Chassis — Full Bump (+11.5 mm F / +11.6 mm R)', '0 collisions verified at max compression (shocks at 55.9 mm F / 49.1 mm R, >8 mm coil-bind margin)'],
      ['steerLeft', 'Chassis — Linked Hand Steering (+26° Left Lock)', 'One-piece silver rack links left & right tie rods with 0.28 mm tunnel clearance, 0 collisions'],
    ]) {
      await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
        items: toSceneItems(manifest.assembledManifest[poseKey]),
        floorZ: poseKey === 'droop' ? -70 : -46.3,
        title: label,
        subtitle: sub,
        legend: legendFor([2, 4, 5, 8]),
      })})`);
      await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: ${poseKey === 'steerLeft' ? 18 : 90}, elDeg: ${poseKey === 'steerLeft' ? 28 : 8}, pad: 1.22 })`);
      await browser.screenshot(path.join(outDir, `chassis-pose-${poseKey}.png`));
    }

    // 5. Annotated Joint Close-Ups (Front IFS & Steering + Rear 5-Link & FOX Piggyback Shock)
    const noWheels = manifest.assembledManifest.rest.filter((it) => !it.name.startsWith('wheel-') && !it.name.startsWith('tire-'));
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: toSceneItems(noWheels),
      floorZ: -46.3,
      title: 'Joint Close-Up — Front IFS Wishbones, Gimbal Ball Joints, Steering Rack & FOX Shock',
      subtitle: 'All pivots verified 0 collisions through 33.0 mm travel & +26.1°/-24.3° steering',
      legend: legendFor([2, 4, 5]),
    })})`);
    await browser.evalJS(`window.__printPreview.setCamera({
      eye: [-145, -155, 62], target: [8, -42, 4], fov: 28,
      callouts: [
        { pos: [-5, -72, 16], dx: -95, dy: -50, text: 'Upper gimbal: 0.25 mm radial / 0.28 mm axial clr' },
        { pos: [6, -75, -13], dx: -90, dy: 55, text: 'Lower gimbal: 0.25 mm radial clr (M3 drop-in)' },
        { pos: [8, -56, 26], dx: 65, dy: -55, text: 'FOX 3.1 piston-in-bore: 0.28 mm radial clr' },
        { pos: [-16, -32, -8], dx: 80, dy: 45, text: 'Rack tunnel: 0.28 mm clr | Tie-rod: 0.24 mm' },
        { pos: [0, -90, 0], dx: -80, dy: 5, text: 'Spindle Ø7.90 -> 688ZZ / bushing (0.20 mm clr)' },
      ]
    })`);
    await browser.screenshot(path.join(outDir, 'joint-closeup-front-ifs.png'));

    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: toSceneItems(noWheels),
      floorZ: -46.3,
      title: 'Joint Close-Up — Rear Solid Axle, 5-Link Pivots, Panhard Bar & FOX Piggyback Shock',
      subtitle: '35.6 mm rear travel verified 0 collisions (4 trailing links + Panhard bar + piggyback shocks)',
      legend: legendFor([2, 4, 5]),
    })})`);
    await browser.evalJS(`window.__printPreview.setCamera({
      eye: [455, -180, 78], target: [280, -18, 8], fov: 28,
      callouts: [
        { pos: [302, 0, 0], dx: -95, dy: -55, text: 'Cast-silver Raptor diff cover + R badge' },
        { pos: [274, -54, 24], dx: -70, dy: -65, text: 'FOX 3.1 piggyback: 0.28 mm piston clr' },
        { pos: [250, -48, -10], dx: 55, dy: 65, text: '5-link pivots: Ø3.0 pin / Ø3.55 bore (0.275 mm)' },
        { pos: [311, 20, -2], dx: -110, dy: 55, text: 'Panhard track bar: 0.275 mm radial clr' },
      ]
    })`);
    await browser.screenshot(path.join(outDir, 'joint-closeup-rear-5link.png'));

    // 6. All 4 Chassis Print Plate Layouts on H3C 330 x 320 mm Textured PEI bed!
    const stlUrl = (name, slot) => `/print/chassis/stl/${name}__slot${slot}-${SLOT_BY_NUM[slot].id}.stl`;
    for (const plate of manifest.plates) {
      const items = [];
      const slots = new Set();
      for (const p of plate.placements) {
        if (p.parts) {
          for (const sub of p.parts) {
            slots.add(sub.slot);
            items.push({ url: stlUrl(sub.stlKey || sub.name, sub.slot), ...slotStyle(sub.slot), pos: [p.cx, p.cy, 0], rotZ: p.rotZ || 0 });
          }
        } else {
          slots.add(p.slot);
          items.push({ url: stlUrl(p.stlKey || p.name, p.slot), ...slotStyle(p.slot), pos: [p.cx, p.cy, 0], rotZ: p.rotZ || 0 });
        }
      }
      await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
        items,
        bed: { bedX: 330, bedY: 320, showPrimeTower: slots.size > 1 },
        title: `H3C Plate Layout — ${plate.name} (330 × 320 mm)`,
        subtitle: `Est. ${plate.estimate.totalGrams} g | ~${plate.estimate.totalHours} h | 0.16 mm layers | Slots ${[...slots].sort((a,b)=>a-b).join(', ')} | allFit=${plate.allFit}`,
        legend: legendFor([...slots]),
      })})`);
      await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: 90, elDeg: 89, pad: 1.08 })`);
      await browser.screenshot(path.join(outDir, `${plate.id}-layout.png`));
    }

    console.log('Stage 2 renders saved cleanly!');
  } finally {
    browser.close();
    server.close();
  }
}

/** Render Stage 3 body plates, full assembled 9-color Bronco Raptor (all 5 angles, exploded, droop/rest/bump/steer,
 *  body-clip closeup), AND matching-angle reference captures of site/garage/ for side-by-side comparison! */
export async function renderStage3AndFull() {
  const server = await startPreviewServer(PORT);
  const browser = await launchBrowser({ width: 1280, height: 800 });
  const base = `http://127.0.0.1:${PORT}`;
  const outDir = path.join(PRINT_ROOT, 'body');
  const refDir = path.join(outDir, '_garage-ref');
  mkdirSync(refDir, { recursive: true });
  const m2 = JSON.parse(readFileSync(path.join(PRINT_ROOT, 'chassis', 'stage2-manifest.json'), 'utf8'));
  const m3 = JSON.parse(readFileSync(path.join(outDir, 'stage3-manifest.json'), 'utf8'));

  const toSceneItems = (list, explodeFn = null) => list.map((it) => ({
    url: it.url,
    ...slotStyle(it.slot),
    explode: explodeFn ? explodeFn(it.name) : undefined,
  }));

  try {
    // -------------------------------------------------------------------------
    // PART A: Render our full assembled 9-colour printed 1:10 Bronco Raptor!
    // -------------------------------------------------------------------------
    await browser.goto(`${base}/tools/print/preview.html`);
    for (let i = 0; i < 40; i++) {
      if (await browser.evalJS('!!window.__printPreview?.ready')) break;
      await new Promise((r) => setTimeout(r, 100));
    }

    const fullRestItems = [...toSceneItems(m2.assembledManifest.rest), ...toSceneItems(m3.assembledBody)];
    const all9 = [1, 2, 3, 4, 5, 6, 7, 8, 9];

    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: fullRestItems,
      floorZ: -46.3,
      title: '1:10 Printable Bronco Raptor — Full 9-Filament Bambu Lab H3C Assembly',
      subtitle: 'Velocity Blue Metallic + Molded Hard Top + Ford 64T Beadlocks + 37" TPU KO2 Tires + FOX 3.1 Suspension',
      legend: legendFor(all9),
    })})`);

    const compareAngles = [
      { id: 'front-3q', label: 'Front 3/4', az: 38, el: 10, dist: 820, gDist: 8200 },
      { id: 'side',     label: 'Driver Side', az: 90, el: 5, dist: 800, gDist: 8000 },
      { id: 'rear-3q',  label: 'Rear 3/4', az: 142, el: 10, dist: 820, gDist: 8200 },
      { id: 'front',    label: 'Front View', az: 0, el: 4, dist: 700, gDist: 7000 },
      { id: 'rear',     label: 'Rear View', az: 180, el: 4, dist: 700, gDist: 7000 },
    ];
    // Match exact 1:10 camera distance & target of site/garage/ ([150, 0, 46] in Z-up!) so both trucks fill identical screen size!
    for (const a of compareAngles) {
      const ar = (a.az * Math.PI) / 180, er = (a.el * Math.PI) / 180;
      const cx = 150, cy = 0, cz = 46;
      const eye = [
        cx - Math.cos(ar) * Math.cos(er) * a.dist,
        cy - Math.sin(ar) * Math.cos(er) * a.dist,
        cz + Math.sin(er) * a.dist,
      ];
      await browser.evalJS(`window.__printPreview.setCamera({ eye: ${JSON.stringify(eye)}, target: [${cx}, ${cy}, ${cz}], fov: 24 })`);
      await browser.screenshot(path.join(outDir, `full-truck-${a.id}.png`));
    }

    // 2. Full-Truck Exploded Assembly View (separates chassis, front clip, cab, hard top, grille, bumpers, flares, glass, wheels, spare!)
    const explodeFull = (n) => {
      if (n.includes('hard-top')) return [0, 0, 95];
      if (n.includes('glass-quarter') || n.includes('glass-rear')) return [18, 0, 75];
      if (n.includes('glass-windshield')) return [-35, 0, 62];
      if (n.includes('glass-front-L') || n.includes('glass-rear-L')) return [0, -32, 48];
      if (n.includes('glass-front-R') || n.includes('glass-rear-R')) return [0, 32, 48];
      if (n.includes('cab-blue') || n.includes('cab-black')) return [10, 0, 34];
      if (n.includes('front-clip')) return [-58, 0, 34];
      if (n.includes('grille') || n.includes('lens-head')) return [-108, 0, 34];
      if (n.includes('bumper-front')) return [-112, 0, -6];
      if (n.includes('bumper-rear')) return [72, 0, -6];
      if (n.includes('flare-FL')) return [-58, -36, 34];
      if (n.includes('flare-FR')) return [-58, 36, 34];
      if (n.includes('flare-RL')) return [10, -36, 34];
      if (n.includes('flare-RR')) return [10, 36, 34];
      if (n.includes('step-L')) return [10, -38, -14];
      if (n.includes('step-R')) return [10, 38, -14];
      if (n.includes('mir-L')) return [-25, -45, 55];
      if (n.includes('mir-R')) return [-25, 45, 55];
      if (n.includes('tail-L')) return [55, -28, 38];
      if (n.includes('tail-R')) return [55, 28, 38];
      if (n.includes('spare-carrier') || n.includes('brake-3rd')) return [62, 0, 42];
      if (n.includes('spare-')) return [112, 0, 42];
      if (n.includes('wheel-FL') || n.includes('tire-FL')) return [-10, -48, -36];
      if (n.includes('wheel-FR') || n.includes('tire-FR')) return [-10, 48, -36];
      if (n.includes('wheel-RL') || n.includes('tire-RL')) return [18, -48, -36];
      if (n.includes('wheel-RR') || n.includes('tire-RR')) return [18, 48, -36];
      return [0, 0, -36]; // chassis drops cleanly below body!
    };
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: [
        ...toSceneItems(m2.assembledManifest.rest, explodeFull),
        ...toSceneItems(m3.assembledBody, explodeFull),
      ],
      floorZ: -105,
      title: 'Full Bronco Raptor — Exploded Multi-Colour Assembly View (7 H3C Plates)',
      subtitle: 'Removable hard top + snap-in glass + 2-piece body shell + multi-colour grille & bumpers + rolling chassis + 5 TPU KO2 tires',
      legend: legendFor(all9),
    })})`);
    await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: 38, elDeg: 22, pad: 1.24 })`);
    await browser.screenshot(path.join(outDir, 'full-truck-exploded.png'));

    // 3. Full-Truck Articulation: Droop, Rest, Full Bump, Full Steer Left (proving wheel-to-arch & bumper clearance!)
    for (const [poseKey, label, sub, az, el] of [
      ['droop', 'Full Truck — Full Droop (-21.5 mm F / -24.0 mm R)', '0 collisions across all suspension & arch envelopes', 90, 5],
      ['rest',  'Full Truck — Ride Height / Rest (0 mm)', 'Sprung mass (1085.5 g) sits at exact Ford Bronco Raptor stance', 90, 5],
      ['bump',  'Full Truck — Full Bump (+11.5 mm F / +11.6 mm R)', '37" TPU tires tuck cleanly inside body-color flares with 0 collisions', 90, 5],
      ['steerLeft', 'Full Truck — Full Lock Steer (+26.1° Left)', '37" TPU tires clear front bumper wings, bash plate & fender arches (0 collisions)', 28, 12],
    ]) {
      await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
        items: [...toSceneItems(m2.assembledManifest[poseKey]), ...toSceneItems(m3.assembledBody)],
        floorZ: poseKey === 'droop' ? -70 : -46.3,
        title: label,
        subtitle: sub,
        legend: legendFor(all9),
      })})`);
      await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: ${az}, elDeg: ${el}, pad: 1.20, fov: 24 })`);
      await browser.screenshot(path.join(outDir, `full-truck-pose-${poseKey}.png`));
    }

    // 4. Annotated Body-to-Chassis Clip Mount & Front Clip Split Joint Close-Up (frame + transparent-cutaway body focus!)
    const clipViewItems = [
      ...toSceneItems(m2.assembledManifest.rest.filter((x) => x.name.includes('frame') || x.name.includes('belly'))),
      ...toSceneItems(m3.assembledBody.filter((x) => x.name.includes('cab-blue') || x.name.includes('front-clip-blue') || x.name.includes('bumper-front'))),
    ];
    await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
      items: clipViewItems,
      floorZ: -46.3,
      title: 'Joint Close-Up — Body-to-Chassis Removable Pin Mounts & Front-Clip Splice',
      subtitle: '8x Ø3.0 mm printed snap-pins lock body to chassis outriggers (0.25 mm radial clr; pull pins to lift body off)',
      legend: legendFor([1, 2, 4]),
    })})`);
    await browser.evalJS(`window.__printPreview.setCamera({
      eye: [110, -470, -45], target: [145, -20, 26], fov: 28,
      callouts: [
        { pos: [-47, -53.5, 16], dx: 115, dy: 70, text: 'Front mount pin (Ø3.0 / Ø3.50, 0.25 mm clr)' },
        { pos: [70, -82, 45], dx: -20, dy: -80, text: 'Front-clip to cab flange (4x pins)' },
        { pos: [74, -54.5, 8], dx: 15, dy: 85, text: 'Mid-front outrigger clip (0.25 mm clr)' },
        { pos: [225, -54.5, 14], dx: -20, dy: 85, text: 'Mid-rear outrigger + frame splice (0.25 mm clr)' },
        { pos: [336, -53.5, 24], dx: -115, dy: -75, text: 'Rear chassis body mount clip (0.25 mm clr)' },
      ]
    })`);
    await browser.screenshot(path.join(outDir, 'joint-closeup-body-clips.png'));

    // 5. All 3 Body Print Plate Layouts on H3C 330 x 320 mm Bed!
    const stlUrl = (name, slot) => `/print/body/stl/${name}__slot${slot}-${SLOT_BY_NUM[slot].id}.stl`;
    for (const plate of m3.plates) {
      const items = [];
      const slots = new Set();
      for (const p of plate.placements) {
        if (p.parts) {
          for (const sub of p.parts) {
            slots.add(sub.slot);
            items.push({ url: stlUrl(sub.stlKey || sub.name, sub.slot), ...slotStyle(sub.slot), pos: [p.cx, p.cy, 0], rotZ: p.rotZ || 0 });
          }
        } else {
          slots.add(p.slot);
          items.push({ url: stlUrl(p.stlKey || p.name, p.slot), ...slotStyle(p.slot), pos: [p.cx, p.cy, 0], rotZ: p.rotZ || 0 });
        }
      }
      await browser.evalJS(`window.__printPreview.setScene(${JSON.stringify({
        items,
        bed: { bedX: 330, bedY: 320, showPrimeTower: slots.size > 1 },
        title: `H3C Plate Layout — ${plate.name} (330 × 320 mm)`,
        subtitle: `Est. ${plate.estimate.totalGrams} g | ~${plate.estimate.totalHours} h | 0.16 mm layers | Slots ${[...slots].sort((a,b)=>a-b).join(', ')} | allFit=${plate.allFit}`,
        legend: legendFor([...slots]),
      })})`);
      await browser.evalJS(`window.__printPreview.autoFrame({ azDeg: 90, elDeg: 89, pad: 1.08 })`);
      await browser.screenshot(path.join(outDir, `${plate.id}-layout.png`));
    }

    // -------------------------------------------------------------------------
    // PART B: Capture Live site/garage/ Bronco Raptor from Exact Matching Angles!
    // (Read-only capture of base default configuration, zero changes to site/!)
    // -------------------------------------------------------------------------
    await browser.goto(`${base}/site/garage/?still=1`);
    for (let i = 0; i < 120; i++) {
      const ready = await browser.evalJS('!!window.__garage?.ready');
      if (ready) break;
      await new Promise((r) => setTimeout(r, 150));
    }
    // Hide garage overlay chrome cleanly inside this headless tab only
    await browser.evalJS(`(() => {
      for (const sel of ['header', 'nav', '#views', '#status', '#panel']) {
        const el = document.querySelector(sel);
        if (el) el.style.display = 'none';
      }
      window.__garage.turn(false);
    })()`);
    for (const a of compareAngles) {
      await browser.evalJS(`(async () => {
        window.__garage.setView({ az: ${a.az}, el: ${a.el}, dist: ${a.gDist}, x: 1500, y: 460, z: 0, fov: 24 });
        for (let i = 0; i < 4; i++) {
          await new Promise((r) => requestAnimationFrame(r));
          window.__garage.draw();
        }
        window.__garage.three.renderer.getContext().finish();
      })()`);
      await browser.screenshot(path.join(refDir, `garage-${a.id}.png`));
    }

    console.log('Stage 3 + Full-Truck + Garage reference renders saved cleanly!');
  } finally {
    browser.close();
    server.close();
  }
  // Stitch side-by-side comparison plates and suspension articulation triptychs
  const { execFileSync } = await import('node:child_process');
  try {
    execFileSync('python3', [path.join(import.meta.dirname, 'stitch.py'), PRINT_ROOT], { stdio: 'inherit' });
  } catch (err) {
    console.warn('stitch.py skipped:', err.message);
  }
}

export { startPreviewServer, launchBrowser, slotStyle, legendFor, PORT, PRINT_ROOT, REPO_ROOT };

if (import.meta.url === `file://${process.argv[1]}`) {
  const all = process.argv.includes('--all');
  if (all || process.argv.includes('--stage1')) {
    await renderStage1();
  }
  if (all || process.argv.includes('--stage2')) {
    await renderStage2();
  }
  if (all || process.argv.includes('--stage3')) {
    await renderStage3AndFull();
  }
}
