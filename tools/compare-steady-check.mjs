#!/usr/bin/env node
// Checks that the compare view's tiles stand steady on a fractional display scale (where tile edges land on half
// device pixels, as on a 125% or 150% desktop screen), in both watch-only and on-wrist modes:
//   - paused (frozen clock): no tile's picture shifts between frames (including across shadow-map update frames),
//     each tile keeps a single WebGL viewport, and the pixel difference stays near zero;
//   - turning (linked): every tile's outline stays on its smooth quadratic path without frame-to-frame jitter,
//     and linked tiles share the same azimuth on every frame;
//   - four watches (2x2 grid, paused): vertical tile edges stay steady across all four shadow-map frames;
//   - on wrist (2x2 grid, paused and turning): switching to On wrist keeps every tile steady at the same fractional scale.
//
//   node tools/compare-steady-check.mjs [site-url]
//
// Serves site/ on a free local port when no site-url is given. Uses tools/watch3d-browser.mjs (respects
// WATCH3D_RENDERER, CHROME, W, H, SCALE).

import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(TOOLS, '..', 'site');

// Limits set from measurements on an RTX 5090 at 1400x900 @ 1.25:
//   before fix: paused 0.44 / 1.38 / 0.46 px (2.7–6.9% >8), turning stray 0.25 / 0.91–1.08 / 0.24 px, 4-watch vertical 0.44–0.49 px
//   after fix:  paused <0.002 px (0.000% >8),                turning stray <0.05 px,                  4-watch vertical <0.002 px
const PAUSED_SHIFT_MAX = 0.05;     // px, max frame-to-frame sub-pixel shift on any paused tile
const PAUSED_OVER8_MED = 0.05;     // %, median pixels differing by >8 grey levels across consecutive frozen frames
const TURNING_STRAY_MAX = 0.15;    // px, max single-frame stray from smooth quadratic rotation path

const WATCHES = ['horage-supersede', 'gmt-master-ii', 'jlc-master-control-chronometre-date'];
const FOURTH_NAME = 'Navitimer';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

function startServer() {
  const server = createServer((req, res) => {
    const clean = decodeURIComponent(new URL(req.url.replace(/^\/+/, '/'), 'http://x').pathname);
    let file = path.join(SITE, clean);
    if (!file.startsWith(SITE)) { res.writeHead(403).end(); return; }
    try { if (statSync(file).isDirectory()) file = path.join(file, 'index.html'); statSync(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : readFileSync(file));
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/` }));
  });
}

// In-page observer: hooks the compare canvas's WebGL context and bench's rAF callback so it can capture exact
// consecutive frames in memory (no PNG round-trip) and run sub-pixel Lucas-Kanade shift analysis in-place.
const HOOK = `(() => {
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  const origRAF = window.requestAnimationFrame.bind(window);
  const st = window.__steady = { gl: null, armed: false, warmup: 0, need: 0, vps: [], samples: [], done: null };
  HTMLCanvasElement.prototype.getContext = function(type, attrs) {
    const ctx = origGetContext.call(this, type, attrs);
    if (ctx && (type === 'webgl2' || type === 'webgl') && this.classList && this.classList.contains('cmp-canvas')) {
      st.gl = ctx;
      const origDE = ctx.drawElements.bind(ctx), origDA = ctx.drawArrays.bind(ctx);
      const rec = () => {
        if (!st.armed || st.warmup > 0) return;
        if (ctx.getParameter(ctx.FRAMEBUFFER_BINDING) !== null) return;
        if (!ctx.getParameter(ctx.SCISSOR_TEST)) return;
        const vp = Array.from(ctx.getParameter(ctx.VIEWPORT));
        const key = vp.join(',');
        if (!st.vps.length || st.vps[st.vps.length - 1].key !== key) st.vps.push({ key, vp });
      };
      ctx.drawElements = function(...a) { rec(); return origDE(...a); };
      ctx.drawArrays = function(...a) { rec(); return origDA(...a); };
    }
    return ctx;
  };
  let rgba = null;
  window.requestAnimationFrame = function(cb) {
    const isBench = typeof cb === 'function' && cb.name === 'frame' && cb.toString().includes('display.drift');
    return origRAF(function(ts) {
      if (st.armed && isBench) st.vps = [];
      const res = cb(ts);
      if (st.armed && isBench) {
        if (st.warmup > 0) { st.warmup--; return res; }
        const gl = st.gl, cmp = document.querySelector('.cmp');
        if (gl && cmp && cmp.report) {
          const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
          gl.finish();
          if (!rgba || rgba.length !== W * H * 4) rgba = new Uint8Array(W * H * 4);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
          // Flip Y into grayscale Float32Array (one byte per pixel would lose precision; Float32 is fast and exact)
          const luma = new Float32Array(W * H);
          for (let y = 0; y < H; y++) {
            const srcRow = (H - 1 - y) * W * 4, dstRow = y * W;
            for (let x = 0; x < W; x++) {
              const i = srcRow + x * 4;
              luma[dstRow + x] = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
            }
          }
          st.samples.push({ ts, W, H, luma, vps: st.vps.map(v => v.vp), report: cmp.report() });
          if (st.samples.length >= st.need && st.done) {
            st.armed = false;
            const fn = st.done; st.done = null;
            fn();
          }
        }
      }
      return res;
    });
  };

  /** Iterative Huber-weighted Lucas-Kanade sub-pixel shift (dx, dy) from I0 to I1 inside box [x0,y0,x1,y1]. */
  function lkShift(I0, I1, W, x0, y0, x1, y1) {
    const xs = [], ys = [], gx = [], gy = [], v0 = [];
    for (let y = y0 + 1; y < y1 - 1; y++) {
      const row = y * W;
      for (let x = x0 + 1; x < x1 - 1; x++) {
        const ix = 0.5 * (I0[row + x + 1] - I0[row + x - 1]);
        const iy = 0.5 * (I0[row + W + x] - I0[row - W + x]);
        if (ix * ix + iy * iy > 25) { xs.push(x); ys.push(y); gx.push(ix); gy.push(iy); v0.push(I0[row + x]); }
      }
    }
    const n = xs.length;
    if (n < 20) return [0, 0];
    let dx = 0, dy = 0;
    for (let it = 0; it < 8; it++) {
      let a00 = 0, a01 = 0, a11 = 0, b0 = 0, b1 = 0;
      for (let i = 0; i < n; i++) {
        const sx = Math.max(x0, Math.min(x1 - 1.0001, xs[i] + dx));
        const sy = Math.max(y0, Math.min(y1 - 1.0001, ys[i] + dy));
        const ix0 = sx | 0, iy0 = sy | 0, fx = sx - ix0, fy = sy - iy0;
        const p = iy0 * W + ix0;
        const v1 = (I1[p] * (1 - fx) + I1[p + 1] * fx) * (1 - fy) + (I1[p + W] * (1 - fx) + I1[p + W + 1] * fx) * fy;
        const r = v0[i] - v1, ar = Math.abs(r), w = ar <= 4 ? 1 : 4 / ar;
        const ex = gx[i], ey = gy[i];
        a00 += w * ex * ex; a01 += w * ex * ey; a11 += w * ey * ey;
        b0 += w * ex * r; b1 += w * ey * r;
      }
      const det = a00 * a11 - a01 * a01;
      if (det < 1e-9) break;
      const ddx = (a11 * b0 - a01 * b1) / det, ddy = (-a01 * b0 + a00 * b1) / det;
      dx += ddx; dy += ddy;
      if (Math.abs(ddx) < 1e-5 && Math.abs(ddy) < 1e-5) break;
    }
    return [dx, dy];
  }

  /** Least-squares quadratic fit y(u) = c0 + c1*u + c2*u^2; returns residuals y_i - y_hat(u_i). */
  function quadResidual(u, y) {
    let s0 = u.length, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
    for (let i = 0; i < u.length; i++) {
      const a = u[i], a2 = a * a, yi = y[i];
      s1 += a; s2 += a2; s3 += a2 * a; s4 += a2 * a2;
      t0 += yi; t1 += a * yi; t2 += a2 * yi;
    }
    const M = [[s0, s1, s2, t0], [s1, s2, s3, t1], [s2, s3, s4, t2]];
    for (let c = 0; c < 3; c++) {
      let piv = c;
      for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      [M[c], M[piv]] = [M[piv], M[c]];
      const d = M[c][c] || 1e-12;
      for (let j = c; j < 4; j++) M[c][j] /= d;
      for (let r = 0; r < 3; r++) if (r !== c) {
        const f = M[r][c];
        for (let j = c; j < 4; j++) M[r][j] -= f * M[c][j];
      }
    }
    const [c0, c1, c2] = [M[0][3], M[1][3], M[2][3]];
    return u.map((a, i) => y[i] - (c0 + c1 * a + c2 * a * a));
  }

  window.__measureSteady = (warmup, need) => new Promise((resolve) => {
    st.samples = []; st.warmup = warmup; st.need = need; st.armed = true;
    st.done = () => {
      const S = st.samples, f0 = S[0], rep0 = f0.report, seats = rep0.seats;
      const kx = f0.W / rep0.canvas[0], ky = f0.H / rep0.canvas[1];
      let azSpread = 0;
      if (rep0.linked && seats.length > 1) {
        for (const f of S) {
          const azs = f.report.seats.map(s => s.pose.az);
          azSpread = Math.max(azSpread, Math.max(...azs) - Math.min(...azs));
        }
      }
      const tiles = seats.map((seat, si) => {
        const r = seat.rect;
        const x0 = Math.max(0, Math.round(r.x * kx)), y0 = Math.max(0, Math.round(r.y * ky));
        const x1 = Math.min(f0.W, Math.round((r.x + r.w) * kx)), y1 = Math.min(f0.H, Math.round((r.y + r.h) * ky));
        const area = Math.max(1, (x1 - x0) * (y1 - y0));
        const dxs = [], dys = [], over8 = [];
        const vps = new Set();
        for (const f of S) if (f.vps[si]) vps.add(f.vps[si].join(','));
        for (let t = 1; t < S.length; t++) {
          const a = S[t - 1].luma, b = S[t].luma;
          let n8 = 0;
          for (let y = y0; y < y1; y++) {
            const row = y * f0.W;
            for (let x = x0; x < x1; x++) if (Math.abs(b[row + x] - a[row + x]) > 8) n8++;
          }
          over8.push((n8 / area) * 100);
          const [dx, dy] = lkShift(a, b, f0.W, x0, y0, x1, y1);
          dxs.push(dx); dys.push(dy);
        }
        const sorted8 = [...over8].sort((a, b) => a - b);
        const medOver8 = sorted8[Math.floor(sorted8.length / 2)] || 0;
        const maxOver8 = sorted8[sorted8.length - 1] || 0;
        const turning = S.some(f => f.report.seats[si].turning);
        let maxShift = 0, maxStray = 0;
        if (turning) {
          // Unwrap azimuth in degrees
          const az = [S[0].report.seats[si].pose.az];
          for (let t = 1; t < S.length; t++) {
            let d = S[t].report.seats[si].pose.az - S[t - 1].report.seats[si].pose.az;
            while (d > 180) d -= 360; while (d < -180) d += 360;
            az.push(az[t - 1] + d);
          }
          const u = az.map(a => a - az[0]);
          const X = [0], Y = [0];
          for (let i = 0; i < dxs.length; i++) { X.push(X[i] + dxs[i]); Y.push(Y[i] + dys[i]); }
          const rx = quadResidual(u, X), ry = quadResidual(u, Y);
          for (let t = 1; t < rx.length; t++) maxStray = Math.max(maxStray, Math.hypot(rx[t] - rx[t - 1], ry[t] - ry[t - 1]));
          maxShift = maxStray;
        } else {
          for (let i = 0; i < dxs.length; i++) maxShift = Math.max(maxShift, Math.hypot(dxs[i], dys[i]));
        }
        return { idx: si, id: seat.id, turning, maxShift, medOver8, maxOver8, vps: [...vps] };
      });
      st.samples = [];
      resolve({ count: S.length, ratio: rep0.ratio, canvas: [f0.W, f0.H], azSpread, tiles });
    };
  });
})();`;

await lib.run(async () => {
  const [given] = process.argv.slice(2);
  if (process.argv.length > 3) throw new lib.UsageError('usage: node tools/compare-steady-check.mjs [site-url]');
  const owned = given ? null : await startServer();
  const base = (given || owned.url).replace(/\/?$/, '/');
  const width = lib.envNumber('W', 1400), height = lib.envNumber('H', 900), scale = lib.envNumber('SCALE', 1.25);

  try {
    return await lib.withPage({ width, height, scale }, async (page) => {
      await page.send('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
      const url = `${base}watch/${WATCHES[0]}/?compare=${WATCHES.join(',')}&time=10:08:30&date=2026-11-26`;
      await page.goto(url);

      const waitReady = async (wantCount) => {
        const limit = lib.envNumber('TIMEOUT', 60) * 1000, t0 = Date.now();
        while (Date.now() - t0 < limit) {
          const ok = await page.evaluate(`(() => {
            const c = document.querySelector('.cmp'), r = c && c.report && c.report();
            return r && r.seats.length === ${wantCount} && r.seats.every(s => s.ready);
          })()`);
          if (ok) return true;
          await lib.sleep(250);
        }
        return false;
      };

      const reasons = [];
      if (!await waitReady(3)) {
        reasons.push('compare view did not finish building 3 watches');
        return lib.finish(reasons);
      }

      const renderer = await page.evaluate(`(() => {
        const gl = window.__steady && window.__steady.gl;
        if (!gl) return 'none';
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      })()`);
      console.log(`renderer asked for: ${page.render.words}`);
      console.log(`renderer in use:    ${renderer}`);
      if (page.render.mode === 'gpu' && /swiftshader|llvmpipe|software/i.test(renderer)) {
        reasons.push('the graphics card was asked for but a software renderer is in use; run again with WATCH3D_RENDERER=software');
      }

      const checkPaused = (label, res) => {
        console.log(`${label} (${width}x${height} @ ${res.ratio}, buffer ${res.canvas.join('x')}, ${res.count} frames):`);
        for (const t of res.tiles) {
          const bad = [];
          if (t.vps.length !== 1) bad.push(`viewport changed between frames (${t.vps.join(' vs ')})`);
          if (t.maxShift > PAUSED_SHIFT_MAX) bad.push(`shift ${t.maxShift.toFixed(4)} px > ${PAUSED_SHIFT_MAX}`);
          if (t.medOver8 > PAUSED_OVER8_MED) bad.push(`median >8 diff ${t.medOver8.toFixed(4)}% > ${PAUSED_OVER8_MED}%`);
          console.log(`  ${bad.length ? 'FAIL' : 'ok  '} tile ${t.idx} (${t.id}): maxShift=${t.maxShift.toFixed(4)} px, med>8=${t.medOver8.toFixed(4)}%, vps=[${t.vps.join(' | ')}]`);
          for (const b of bad) reasons.push(`${label} tile ${t.idx} (${t.id}): ${b}`);
        }
      };

      // 1. Paused, 3 watches (18 warmup frames so ANGLE MSAA settles, then 9 frames = 3 full shadow cycles)
      const paused3 = await page.evaluate(`window.__measureSteady(18, 9)`);
      checkPaused('3 watches paused', paused3);

      // 2. Turning (linked), 3 watches
      await page.evaluate(`document.querySelector('#cmpCamera button[aria-label*="Turn"]').click()`);
      const turning3 = await page.evaluate(`window.__measureSteady(12, 12)`);
      console.log(`3 watches turning (${turning3.count} frames, linked azSpread=${turning3.azSpread.toFixed(6)} deg):`);
      if (turning3.azSpread > 1e-6) reasons.push(`3 watches turning: linked tiles disagreed in azimuth by ${turning3.azSpread} deg`);
      for (const t of turning3.tiles) {
        const bad = [];
        if (t.vps.length !== 1) bad.push(`viewport changed between frames (${t.vps.join(' vs ')})`);
        if (t.maxShift > TURNING_STRAY_MAX) bad.push(`stray ${t.maxShift.toFixed(4)} px > ${TURNING_STRAY_MAX}`);
        console.log(`  ${bad.length ? 'FAIL' : 'ok  '} tile ${t.idx} (${t.id}): maxStray=${t.maxShift.toFixed(4)} px, vps=[${t.vps.join(' | ')}]`);
        for (const b of bad) reasons.push(`3 watches turning tile ${t.idx} (${t.id}): ${b}`);
      }
      await page.evaluate(`document.querySelector('#cmpCamera button[aria-label*="Turn"]').click()`);

      // 3. Paused, 4 watches (2x2 grid — catches vertical viewport jumps too)
      await page.evaluate(`document.querySelector('.cmp-add').click()`);
      await lib.sleep(300);
      await page.evaluate(`(() => {
        const row = [...document.querySelectorAll('.wl-row')].find(r => r.textContent.includes(${JSON.stringify(FOURTH_NAME)}));
        if (!row) throw new Error('4th watch not found in list: ' + ${JSON.stringify(FOURTH_NAME)});
        row.click();
      })()`);
      if (!await waitReady(4)) {
        reasons.push('compare view did not finish building 4th watch');
      } else {
        const paused4 = await page.evaluate(`window.__measureSteady(18, 12)`);
        checkPaused('4 watches paused', paused4);

        // 4. On wrist (2x2 grid, paused and turning at the same fractional scale)
        await page.evaluate(`[...document.querySelectorAll('.cmp-bar .cmp-worn button')].find(b => b.textContent.trim() === 'On wrist')?.click()`);
        const wristWait = async () => {
          const limit = lib.envNumber('TIMEOUT', 60) * 1000, t0 = Date.now();
          while (Date.now() - t0 < limit) {
            const ok = await page.evaluate(`(() => {
              const c = document.querySelector('.cmp'), r = c && c.report && c.report();
              return !!(r && r.wrist && r.seats.length === 4 && r.seats.every(s => s.ready && s.wrist));
            })()`);
            if (ok) return true;
            await lib.sleep(200);
          }
          return false;
        };
        if (!await wristWait()) {
          reasons.push('compare view did not finish switching 4 watches to On wrist');
        } else {
          const wristPaused4 = await page.evaluate(`window.__measureSteady(18, 12)`);
          checkPaused('4 watches on wrist paused', wristPaused4);

          await page.evaluate(`document.querySelector('#cmpCamera button[aria-label*="Turn"]').click()`);
          const wristTurn4 = await page.evaluate(`window.__measureSteady(12, 12)`);
          console.log(`4 watches on wrist turning (${wristTurn4.count} frames, linked azSpread=${wristTurn4.azSpread.toFixed(6)} deg):`);
          if (wristTurn4.azSpread > 1e-6) reasons.push(`4 watches on wrist turning: linked tiles disagreed in azimuth by ${wristTurn4.azSpread} deg`);
          for (const t of wristTurn4.tiles) {
            const bad = [];
            if (t.vps.length !== 1) bad.push(`viewport changed between frames (${t.vps.join(' vs ')})`);
            if (t.maxShift > TURNING_STRAY_MAX) bad.push(`stray ${t.maxShift.toFixed(4)} px > ${TURNING_STRAY_MAX}`);
            console.log(`  ${bad.length ? 'FAIL' : 'ok  '} tile ${t.idx} (${t.id}): maxStray=${t.maxShift.toFixed(4)} px, vps=[${t.vps.join(' | ')}]`);
            for (const b of bad) reasons.push(`4 watches on wrist turning tile ${t.idx} (${t.id}): ${b}`);
          }
          await page.evaluate(`document.querySelector('#cmpCamera button[aria-label*="Turn"]').click()`);
        }
      }

      return lib.finish(reasons);
    });
  } finally {
    if (owned) owned.server.close();
  }
});
