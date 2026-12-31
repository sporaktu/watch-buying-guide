#!/usr/bin/env node
// Checks Compare -> View on wrist -> Back to comparison, Compare-on-wrist (Watch only <-> On wrist switch without
// reloading watches, address round-trip, Back/Forward, per-cell Configure, shared Wrist settings, Overlay Layers/Wipe/Flip,
// single wrist -> Compare keeping wrist settings, View on wrist -> Back returning to on-wrist mode), browser Back/Forward,
// reload, new-tab share links, Configure edits, Overlay/Free/night/bracelets/zoom/turn restoration, full screen,
// 390 px phone layout, keyboard and screen reader names, and direct wrist view (no Back to comparison button).
//
//   node tools/compare-wrist-check.mjs <site-url>
//   SHOTS=/some/folder node tools/compare-wrist-check.mjs <site-url>    also saves desktop & 390 px proof screenshots

import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const TOOLS = path.dirname(fileURLToPath(import.meta.url)), SITE = path.join(TOOLS, '..', 'site');

const FIRST = 'explorer';
const MID = 'datejust-41-126300';
const MID_REF = '126300-0002';      // blue dial, jubilee
const MID_REF_2 = '126300-0008';    // slate dial, jubilee
const THIRD = 'portugieser-chrono';
const THIRD_STRAP = 'brown';
const TIME = '10:10:36';            // crisp hands for screenshots

const AUDIT = `(root) => {
  const W = innerWidth, H = innerHeight, wrong = [], box = (e) => e.getBoundingClientRect(), n = Math.round;
  const word = (e) => (e.getAttribute('aria-label') || e.textContent || e.id || e.className).trim().replace(/\\s+/g, ' ').slice(0, 48);
  const at = (b) => n(b.left) + ',' + n(b.top) + ' to ' + n(b.right) + ',' + n(b.bottom);
  const inside = (b, o) => b.left >= o.left - 1 && b.top >= o.top - 1 && b.right <= o.right + 1 && b.bottom <= o.bottom + 1;
  const win = { left: 0, top: 0, right: W, bottom: H };
  const shows = (e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible' && (!e.checkVisibility || e.checkVisibility()) && !e.closest('.vh');
  const was = scrollY;
  for (const e of [...root.querySelectorAll('button,a[href],select,input,[role="slider"]')].filter(shows)) {
    if (e.closest('.wl-row')) continue;
    const scroller = [...(function* () { for (let p = e.parentElement; p; p = p.parentElement) yield p; })()].some(p => /auto|scroll/.test(getComputedStyle(p).overflowY + getComputedStyle(p).overflowX) && p !== document.documentElement && p !== document.body);
    if (!inside(box(e), win) || scroller) e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const b = e.tagName === 'A' ? e.getClientRects()[0] : box(e);
    if (b.width < 2 || b.height < 2) { wrong.push('no size: ' + word(e)); continue; }
    if (!inside(b, win)) { wrong.push('outside the window: ' + word(e) + ' at ' + at(b)); continue; }
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const o = getComputedStyle(p); if (o.position === 'fixed' && o.overflow === 'visible') break;
      if (/hidden|auto|scroll|clip/.test(o.overflowX + o.overflowY) && !inside(b, box(p))) { wrong.push('cut off by ' + (p.className || p.tagName) + ': ' + word(e) + ' at ' + at(b)); break; }
    }
    const dx = Math.min(4, b.width / 4), dy = Math.min(4, b.height / 4);
    for (const [x, y] of [[(b.left + b.right) / 2, (b.top + b.bottom) / 2], [b.left + dx, b.top + dy], [b.right - dx, b.top + dy], [b.left + dx, b.bottom - dy], [b.right - dx, b.bottom - dy]]) {
      const hit = document.elementFromPoint(x, y);
      if (hit && (e.contains(hit) || (e.labels && [...e.labels].some(l => l.contains(hit))))) continue;
      wrong.push('covered: ' + word(e) + ' at ' + n(x) + ',' + n(y) + ' by ' + (hit ? hit.tagName.toLowerCase() + '.' + (hit.className.baseVal ?? hit.className) : 'nothing')); break;
    }
    if (e.tagName === 'BUTTON' && !e.matches('.wl-btn,.dock-secs,.dock-find,.news-btn,.wl-rail *') && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2)) {
      wrong.push('words cut: ' + word(e) + ' ' + e.scrollWidth + 'x' + e.scrollHeight + ' in ' + e.clientWidth + 'x' + e.clientHeight);
    }
  }
  if (scrollY !== was) scrollTo({ top: was, behavior: 'instant' });
  if (document.documentElement.scrollWidth > W) wrong.push('horizontal scroll: ' + document.documentElement.scrollWidth);
  return wrong;
}`;

await lib.run(async () => {
  const [url] = process.argv.slice(2);
  if (!url) throw new lib.UsageError('usage: node tools/compare-wrist-check.mjs <site-url>');
  const base = url.replace(/\/?$/, '/');
  const shotsDir = process.env.SHOTS || '';
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });

  const reasons = [];
  const check = (ok, msg) => {
    if (ok) console.log(`ok   ${msg}`);
    else { console.log(`FAIL ${msg}`); reasons.push(msg); }
  };

  await lib.withPage({ width: 1440, height: 900, scale: 1 }, async (page) => {
    const ev = (x) => page.evaluate(x);
    const until = async (expr, what, ms = 45000) => {
      for (const t = Date.now(); Date.now() - t < ms;) {
        try { if (await ev(`!!(${expr})`)) return true; } catch {}
        await lib.sleep(100);
      }
      reasons.push(`timed out waiting for ${what}`);
      console.log(`FAIL timed out waiting for ${what}`);
      return false;
    };
    const settle = () => page.frames(4, 200);
    const resize = async (w, h, touch = false) => {
      await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
      await page.send('Emulation.setTouchEmulationEnabled', touch ? { enabled: true, maxTouchPoints: 1 } : { enabled: false });
      await settle();
    };
    const clickEl = async (expr) => {
      const pt = await ev(`(() => { const e = ${expr}; if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); const b = e.getBoundingClientRect(); return b.width && b.height ? [b.x + b.width / 2, b.y + b.height / 2] : null; })()`);
      if (!pt) throw new Error(`element not visible for click: ${expr}`);
      for (const type of ['mousePressed', 'mouseReleased']) {
        await page.send('Input.dispatchMouseEvent', { type, x: pt[0], y: pt[1], button: 'left', clickCount: 1 });
      }
      await settle();
    };
    const keyPress = async (k, code = k) => {
      const VKS = { Enter: 13, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
      const vk = VKS[k] || k.toUpperCase().charCodeAt(0);
      const text = k === 'Enter' ? { text: '\r', unmodifiedText: '\r' } : k.length === 1 ? { text: k, unmodifiedText: k } : {};
      await page.send('Input.dispatchKeyEvent', { type: text.text ? 'keyDown' : 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk, ...text });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
      await settle();
    };
    const shot = async (name) => {
      if (!shotsDir) return;
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
      await page.frames(4, 250);
      writeFileSync(`${shotsDir}/${name}.png`, await page.screenshot());
      console.log(`shot ${shotsDir}/${name}.png`);
    };
    const backBtnExpr = `[...document.querySelectorAll('button')].find(b => b.offsetWidth > 0 && b.textContent.trim() === 'Back to comparison')`;
    const cmpReady = (n) => `document.querySelectorAll('.cmp-tile.up').length === ${n} && document.querySelector('.cmp')?.report?.()?.seats?.filter(s => s.ready).length === ${n}`;
    const wristReady = (id) => `(() => {
      const s = document.getElementById('dialStage');
      if (!s || !s.classList.contains('full') || s.classList.contains('loading')) return false;
      if (document.documentElement.dataset.worn !== 'yes') return false;
      const r = s.dataset.watch3dReport && JSON.parse(s.dataset.watch3dReport);
      return r && r.watch === ${JSON.stringify(id)};
    })()`;

    // ---- 1. Start on a prior page (/watch/explorer/), then navigate to a 3-watch comparison ----
    await page.goto(`${base}watch/${FIRST}/?time=${TIME}`);
    await page.waitForWatch();
    await settle();
    const priorHref = await ev('location.pathname + location.search');

    // Open Compare directly from the single watch via the Compare button, or navigate so history has [prior, compare].
    // Navigating via location.assign gives a real prior entry before a direct compare link too.
    /** Opens Scene or Camera, in the comparison (id cmp...) or on one watch (id room...), and shuts it with its cross. */
    const openSide = async (id) => {
      const button = id.startsWith('cmp') ? `.cmp-foot .cmp-side-b[aria-controls="${id}"]` : `.r-low button[data-id="${id.slice(4).toLowerCase()}"]`;
      await clickEl(`document.querySelector('${button}')`);
      await until(`!!document.querySelector('#${id}:not([hidden])')`, `the ${id} menu`, 5000);
    };
    const closeSide = (id) => clickEl(`document.querySelector('#${id} .sm-x')`);
    /** The comparison laid out with each of its two menus open. */
    const auditMenus = async (where) => {
      for (const id of ['cmpScene', 'cmpCamera']) {
        await openSide(id);
        await lib.sleep(360); await settle();
        const audit = await ev(`(${AUDIT})(document.querySelector('.cmp'))`);
        check(audit.length === 0, `${where} with the ${id.slice(3)} menu open passes layout audit (${audit.join('; ') || 'ok'})`);
        await closeSide(id);
        await lib.sleep(360); await settle();
      }
    };
    const cmpUrl = `${base}watch/${FIRST}/?compare=${FIRST},${MID}~${MID_REF},${THIRD}~${THIRD_STRAP}&time=${TIME}`;
    await page.goto(cmpUrl);
    await until(cmpReady(3), 'three watches in Compare', 60000);
    await settle();

    // Check every cell has a "View on wrist" control with screen-reader name and clean layout
    const cmpInfo = await ev(`(() => {
      const tiles = [...document.querySelectorAll('.cmp-tile')];
      return {
        tiles: tiles.length,
        buttons: tiles.map(t => {
          const b = t.querySelector('button.cmp-wrist');
          return b ? { text: b.textContent.trim(), aria: b.getAttribute('aria-label'), w: b.offsetWidth, h: b.offsetHeight } : null;
        }),
        audit: (${AUDIT})(document.querySelector('.cmp')),
      };
    })()`);
    check(cmpInfo.tiles === 3 && cmpInfo.buttons.every(b => b && b.text === 'View on wrist' && /^View on wrist: /.test(b.aria) && b.w > 0), `3 compare cells each show "View on wrist" with accessible name (${JSON.stringify(cmpInfo.buttons.map(b => b?.aria))})`);
    check(cmpInfo.audit.length === 0, `desktop compare layout audit clean (${cmpInfo.audit.join('; ') || 'ok'})`);

    await auditMenus('desktop compare');

    await shot('desktop-compare-three');

    // ---- 1b. Configure panel takes its own room at 1440 px (side-by-side and full screen) ----
    const boxSnap = `(() => {
      const box = (e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
      const p = document.querySelector('.cmp > .watch-opts:not([hidden])');
      const tiles = [...document.querySelectorAll('.cmp-tile')].map((t) => ({
        ...box(t),
        cfg: t.classList.contains('configuring'),
        exp: t.querySelector('button.cmp-opt')?.getAttribute('aria-expanded') || null,
      }));
      return { stage: box(document.querySelector('.cmp-stage')), panel: p ? box(p) : null, tiles };
    })()`;
    const overlaps = (a, b) => !(a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1);
    const sameBoxes = (a, b) => a.length === b.length && a.every((x, i) => ['l', 't', 'r', 'b'].every(k => Math.abs(x[k] - b[i][k]) <= 1));

    const boxesBefore1440 = await ev(boxSnap);
    await clickEl(`document.querySelectorAll('.cmp-tile')[1].querySelector('button.cmp-opt')`);
    await lib.sleep(360);
    await settle();
    const boxesOpen1440 = await ev(boxSnap);
    const cfgAudit1440 = await ev(`(${AUDIT})(document.querySelector('.cmp'))`);
    check(!!boxesOpen1440.panel && boxesOpen1440.panel.w >= 320 && boxesOpen1440.stage.w < boxesBefore1440.stage.w - 300, `1440 px Configure narrowed stage (${boxesBefore1440.stage.w} -> ${boxesOpen1440.stage.w}) for ${boxesOpen1440.panel?.w}px panel`);
    check(!!boxesOpen1440.panel && boxesOpen1440.tiles.every(t => !overlaps(t, boxesOpen1440.panel)), `1440 px Configure does not overlap any cell box`);
    check(boxesOpen1440.tiles[1].cfg && boxesOpen1440.tiles[1].exp === 'true' && !boxesOpen1440.tiles[0].cfg && !boxesOpen1440.tiles[2].cfg, `1440 px Configure marks only the configured cell`);
    check(cfgAudit1440.length === 0, `1440 px compare with Configure open passes layout audit (${cfgAudit1440.join('; ') || 'ok'})`);
    await keyPress('Escape', 'Escape');
    await lib.sleep(360);
    await settle();
    const boxesClosed1440 = await ev(boxSnap);
    check(!boxesClosed1440.panel && sameBoxes(boxesClosed1440.tiles, boxesBefore1440.tiles), `1440 px closing Configure restored all cell boxes`);

    // Full screen in Compare: Configure also moves the grid over with no overlap
    await clickEl(`document.querySelector('.cmp-bar button[aria-label^="Full"]')`);
    await lib.sleep(250);
    await settle();
    const fsBefore = await ev(boxSnap);
    await clickEl(`document.querySelectorAll('.cmp-tile')[1].querySelector('button.cmp-opt')`);
    await lib.sleep(360);
    await settle();
    const fsOpen = await ev(boxSnap);
    check(!!fsOpen.panel && fsOpen.stage.w < fsBefore.stage.w - 300 && fsOpen.tiles.every(t => !overlaps(t, fsOpen.panel)), `1440 px full screen Configure narrowed stage (${fsBefore.stage.w} -> ${fsOpen.stage.w}) with no cell overlap`);
    await clickEl(`document.querySelector('.cmp > .watch-opts:not([hidden]) .wo-x')`);
    await lib.sleep(360);
    await settle();
    const fsClosed = await ev(boxSnap);
    check(!fsClosed.panel && sameBoxes(fsClosed.tiles, fsBefore.tiles), `1440 px full screen closing Configure restored cell boxes`);
    if (await ev(`!!document.fullscreenElement`)) {
      await clickEl(`document.querySelector('.cmp-bar button[aria-label^="Full"]')`);
      await lib.sleep(250);
      await settle();
    }

    // Customize comparison state before opening wrist: switch to Free, Hide bracelets, focus middle tile, Zoom in, Turn via arrows
    await clickEl(`[...document.querySelectorAll('.cmp-bar .cmp-seg button')].find(b => b.textContent.trim() === 'Free')`);
    await clickEl(`document.querySelector('.cmp-band')`);   // Hide bracelets
    await ev(`document.querySelectorAll('.cmp-tile')[1].focus({ preventScroll: true })`);
    await openSide('cmpCamera');
    await clickEl(`[...document.querySelectorAll('#cmpCamera button')].find(b => b.getAttribute('aria-label')?.startsWith('Zoom in'))`);
    await closeSide('cmpCamera');
    await lib.sleep(360);
    await settle();
    await ev(`document.querySelectorAll('.cmp-tile')[1].focus({ preventScroll: true })`);
    await keyPress('ArrowRight', 'ArrowRight');
    await keyPress('ArrowRight', 'ArrowRight');
    await keyPress('ArrowUp', 'ArrowUp');
    await settle();

    const cmpBefore = await ev(`({
      href: location.pathname + location.search,
      histLen: history.length,
      report: document.querySelector('.cmp').report(),
    })`);
    check(cmpBefore.report.seats[1].pose.zoom > 1.3 && cmpBefore.report.seats[1].pose.az !== cmpBefore.report.seats[0].pose.az, `middle cell independently zoomed (${cmpBefore.report.seats[1].pose.zoom.toFixed(2)}) and turned (${cmpBefore.report.seats[1].pose.az.toFixed(1)}°) in Free mode`);
    check(cmpBefore.href.includes(`compare=${FIRST},${MID}~${MID_REF},${THIRD}~${THIRD_STRAP}`) && cmpBefore.href.includes('turn=free') && cmpBefore.href.includes('bracelets=off'), `compare address records watches, refs, turn=free, bracelets=off: ${cmpBefore.href}`);

    // ---- 2. Activate "View on wrist" in middle cell via keyboard (focus + Enter) ----
    await ev(`document.querySelectorAll('.cmp-tile')[1].querySelector('button.cmp-wrist').focus()`);
    await keyPress('Enter', 'Enter');
    await until(wristReady(MID), 'middle watch on wrist', 45000);
    await settle();

    const wrist1 = await ev(`(() => {
      const b = ${backBtnExpr};
      const r = JSON.parse(document.getElementById('dialStage').dataset.watch3dReport);
      const q = new URLSearchParams(location.search);
      return {
        path: location.pathname,
        search: location.search,
        ref: q.get('ref'),
        wrist: q.get('wrist'),
        back: q.get('back'),
        watch: r.watch,
        refText: document.querySelector('.r-bar-ref')?.textContent?.trim() || '',
        hasBackBtn: !!b,
        backLabel: b?.getAttribute('aria-label') || '',
        histLen: history.length,
        audit: (${AUDIT})(document.body),
      };
    })()`);
    check(wrist1.watch === MID && wrist1.ref === MID_REF && wrist1.refText.includes(MID_REF), `wrist view opened on middle watch ${MID} ref ${MID_REF} (got watch=${wrist1.watch}, ref=${wrist1.ref}, bar="${wrist1.refText}")`);
    check(wrist1.hasBackBtn && wrist1.backLabel === 'Back to comparison', `wrist view shows "Back to comparison" button with accessible name`);
    check(!!wrist1.back && wrist1.back.includes(`compare=${FIRST},${MID}~${MID_REF},${THIRD}~${THIRD_STRAP}`), `wrist address carries shareable back= parameter`);
    check(wrist1.histLen === cmpBefore.histLen + 1, `opening wrist from compare pushed exactly 1 history entry (${cmpBefore.histLen} -> ${wrist1.histLen})`);
    check(wrist1.audit.length === 0, `desktop wrist view with Back to comparison passes layout audit (${wrist1.audit.join('; ') || 'ok'})`);

    await shot('desktop-wrist-with-back');

    // ---- 3. Change wrist settings (stop + Wrist settings) -> must NOT pile up history entries ----
    const pickStop = async (stopLabel) => {
      // The stops are the tiles in Camera. Where the line is short, Camera is under More.
      if (await ev(`!!document.querySelector('.r-low button[data-id="camera"]')?.offsetWidth`)) await openSide('roomCamera');
      else {
        await clickEl(`[...document.querySelectorAll('.r-low button')].find(b => b.offsetWidth > 0 && b.dataset.id === 'more')`);
        await clickEl(`[...document.querySelectorAll('.r-menu button')].find(b => b.textContent.trim().startsWith('Camera'))`);
      }
      await clickEl(`[...document.querySelectorAll('#roomCamera .sm-grid:not([hidden]) > .sm-tile')].find(b => b.textContent.trim() === '${stopLabel}')`);
      await closeSide('roomCamera');
    };
    await pickStop('Side');
    await clickEl(`[...document.querySelectorAll('.r-low button')].find(b => b.offsetWidth > 0 && b.textContent.trim() === 'Wrist settings')`);
    await settle();
    await clickEl(`[...document.querySelectorAll('.w3-wrist button')].find(b => b.getAttribute('aria-label') === 'Larger wrist')`);
    await settle();
    await keyPress('Escape', 'Escape');
    await settle();
    const afterWristChanges = await ev(`({ histLen: history.length, search: location.search, hasBackBtn: !!(${backBtnExpr}) })`);
    check(afterWristChanges.histLen === wrist1.histLen, `changing stop and wrist size did NOT add history entries (still ${afterWristChanges.histLen})`);
    check(afterWristChanges.search.includes('from=side') && afterWristChanges.search.includes('back=') && afterWristChanges.hasBackBtn, `wrist settings kept back= in URL and Back to comparison button`);
    // Return to wearer stop for clean screenshots later
    await pickStop('Wearer');

    // ---- 4. history.back() returns to the exact comparison (watches, order, refs, mode, free, bracelets, zoom & turn) ----
    await ev('history.back()');
    await until(cmpReady(3), 'comparison after history.back()', 45000);
    await settle();
    const cmpAfterBack = await ev(`({
      href: location.pathname + location.search,
      report: document.querySelector('.cmp').report(),
    })`);
    const seatsSame = (a, b) => a.length === b.length && a.every((s, i) => s.id === b[i].id && s.ref === b[i].ref && s.strap === b[i].strap);
    const poseClose = (a, b) => a.up === b.up && Math.abs(a.az - b.az) < 0.5 && Math.abs(a.el - b.el) < 0.5 && Math.abs(a.zoom - b.zoom) < 0.02;
    check(cmpAfterBack.href === cmpBefore.href, `history.back() landed on exact compare URL (${cmpAfterBack.href})`);
    check(seatsSame(cmpAfterBack.report.seats, cmpBefore.report.seats), `history.back() restored all 3 watches in order with exact refs/straps`);
    check(cmpAfterBack.report.mode === cmpBefore.report.mode && cmpAfterBack.report.linked === cmpBefore.report.linked && cmpAfterBack.report.bands === cmpBefore.report.bands && cmpAfterBack.report.night === cmpBefore.report.night, `history.back() restored mode, linked/free, bracelets, night`);
    check(poseClose(cmpAfterBack.report.seats[1].pose, cmpBefore.report.seats[1].pose) && poseClose(cmpAfterBack.report.seats[0].pose, cmpBefore.report.seats[0].pose), `history.back() restored zoom and turn (middle before=${JSON.stringify(cmpBefore.report.seats[1].pose)}, after=${JSON.stringify(cmpAfterBack.report.seats[1].pose)})`);

    // ---- 5. history.forward() returns to the wrist view ----
    await ev('history.forward()');
    await until(wristReady(MID), 'wrist view after history.forward()', 45000);
    await settle();
    const afterFwd = await ev(`({ path: location.pathname, ref: new URLSearchParams(location.search).get('ref'), hasBackBtn: !!(${backBtnExpr}) })`);
    check(afterFwd.path.includes(MID) && afterFwd.ref === MID_REF && afterFwd.hasBackBtn, `history.forward() returned to wrist view of ${MID} (${MID_REF}) with Back to comparison button`);

    // ---- 6. Clicking "Back to comparison" button does the same as Back ----
    await clickEl(backBtnExpr);
    await until(cmpReady(3), 'comparison after clicking Back to comparison', 45000);
    await settle();
    const cmpAfterBtn = await ev(`({ href: location.pathname + location.search, report: document.querySelector('.cmp').report() })`);
    check(cmpAfterBtn.href === cmpBefore.href && seatsSame(cmpAfterBtn.report.seats, cmpBefore.report.seats) && poseClose(cmpAfterBtn.report.seats[1].pose, cmpBefore.report.seats[1].pose), `"Back to comparison" button returned to exact comparison with zoom & turn`);

    await shot('desktop-compare-returned');

    // ---- 7. Back again from comparison goes to whatever came BEFORE the comparison (no loop!) ----
    await ev('history.back()');
    await until(`!document.querySelector('.cmp') && location.pathname.includes('${FIRST}') && !location.search.includes('compare=')`, 'prior page before comparison', 30000);
    await settle();
    const beforeCmpPage = await ev(`({ href: location.pathname + location.search, worn: document.documentElement.dataset.worn, hasBackBtn: !!(${backBtnExpr}) })`);
    check(beforeCmpPage.href === priorHref && beforeCmpPage.worn === 'no' && !beforeCmpPage.hasBackBtn, `second history.back() went to prior page (${beforeCmpPage.href}), not a loop`);

    // Forward -> Compare -> Forward -> Wrist
    await ev('history.forward()');
    await until(cmpReady(3), 'compare after forward from prior', 45000);
    await ev('history.forward()');
    await until(wristReady(MID), 'wrist after second forward', 45000);
    await settle();

    // ---- 8. Reload on the wrist address keeps the button and still returns to the comparison ----
    const wristHrefBeforeReload = await ev('location.href');
    await page.goto(wristHrefBeforeReload);
    await until(wristReady(MID), 'wrist after reload', 45000);
    await settle();
    const afterReload = await ev(`({ hasBackBtn: !!(${backBtnExpr}), ref: new URLSearchParams(location.search).get('ref') })`);
    check(afterReload.hasBackBtn && afterReload.ref === MID_REF, `reload on wrist address keeps watch/ref and "Back to comparison" button`);

    // ---- 9. Switch reference under Configure on the wrist -> comparison cell follows! ----
    const histBeforeCfg = await ev('history.length');
    const cfgOpen = await ev(`!!document.querySelector('#dialOptsPanel:not([hidden])')`);
    if (!cfgOpen) await clickEl(`[...document.querySelectorAll('.r-low button')].find(b => b.textContent.trim() === 'Configure')`);
    await until(`!!document.querySelector('#dialOptsPanel:not([hidden])')`, 'Configure panel open', 10000);
    // Switch dial from Blue to Slate (126300-0002 -> 126300-0008)
    await clickEl(`[...document.querySelectorAll('#dialOptsPanel button')].find(b => /slate/i.test(b.getAttribute('aria-label') || b.title || b.textContent))`);
    await until(`new URLSearchParams(location.search).get('ref') === '${MID_REF_2}'`, 'reference switched to ' + MID_REF_2, 20000);
    await settle();
    const afterCfg = await ev(`({ histLen: history.length, ref: new URLSearchParams(location.search).get('ref'), back: new URLSearchParams(location.search).get('back') })`);
    check(afterCfg.histLen === histBeforeCfg, `switching reference under Configure did NOT add a history entry (still ${afterCfg.histLen})`);
    check(afterCfg.back && afterCfg.back.includes(`${MID}~${MID_REF_2}`), `wrist URL back= updated middle cell to ${MID_REF_2}`);

    // Click "Back to comparison" after reload + Configure edit -> comparison middle cell shows NEW reference!
    await clickEl(backBtnExpr);
    await until(cmpReady(3), 'comparison after reload + Configure edit', 45000);
    await settle();
    const cmpAfterEdit = await ev(`({ href: location.pathname + location.search, seats: document.querySelector('.cmp').report().seats })`);
    check(cmpAfterEdit.seats[1].id === MID && cmpAfterEdit.seats[1].ref === MID_REF_2 && cmpAfterEdit.href.includes(`${MID}~${MID_REF_2}`), `comparison middle cell followed Configure reference edit to ${MID_REF_2}`);

    // ---- 10. Switch watch via Watch picker while on wrist -> pushes new entry, hides Back to comparison, Back restores it ----
    await clickEl(`document.querySelectorAll('.cmp-tile')[1].querySelector('button.cmp-wrist')`);
    await until(wristReady(MID), 'wrist before watch picker switch', 45000);
    await settle();
    const histBeforePick = await ev('history.length');
    await clickEl(`[...document.querySelectorAll('.r-bar .r-pick button')].find(b => b.getAttribute('aria-label') === 'Next watch')`);
    await until(`(() => { const s = document.getElementById('dialStage'); const r = s?.dataset?.watch3dReport && JSON.parse(s.dataset.watch3dReport); return s?.classList.contains('full') && !s.classList.contains('loading') && r && r.watch !== '${MID}'; })()`, 'next watch from picker', 45000);
    await settle();
    const afterPick = await ev(`({ histLen: history.length, hasBackBtn: !!(${backBtnExpr}), search: location.search })`);
    check(afterPick.histLen === histBeforePick + 1 && !afterPick.hasBackBtn && !afterPick.search.includes('back='), `switching watch via picker pushed new entry (${histBeforePick} -> ${afterPick.histLen}) and hid Back to comparison`);
    await ev('history.back()');
    await until(wristReady(MID), 'back to compare wrist watch after picker', 45000);
    await settle();
    check(await ev(`!!(${backBtnExpr})`), `history.back() from picked watch restored wrist watch with Back to comparison`);
    await clickEl(backBtnExpr);
    await until(cmpReady(3), 'comparison before overlay test', 45000);
    await settle();

    // ---- 11. Overlay mode + align=middle + night=1 round-trip ----
    await clickEl(`[...document.querySelectorAll('.cmp-bar .cmp-seg button')].find(b => b.textContent.trim() === 'Overlay')`);
    await clickEl(`[...document.querySelectorAll('.cmp-side .cmp-seg button')].find(b => b.textContent.trim() === 'Case middles')`);
    await openSide('cmpScene');
    await clickEl(`document.querySelector('#cmpScene button[aria-keyshortcuts="N"]')`);
    await closeSide('cmpScene');
    await lib.sleep(360);
    await settle();
    const ovAudit = await ev(`(${AUDIT})(document.querySelector('.cmp'))`);
    check(ovAudit.length === 0, `overlay panel with View on wrist passes layout audit (${ovAudit.join('; ') || 'ok'})`);
    // Configure in Overlay mode: stage narrows cleanly with no overlap against overlay side panel or Configure panel
    const ovBefore = await ev(boxSnap);
    await clickEl(`document.querySelectorAll('.cmp-row')[1].querySelector('button.cmp-opt')`);
    await lib.sleep(360);
    await settle();
    const ovOpen = await ev(`(() => {
      const box = (e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
      const p = document.querySelector('.cmp > .watch-opts:not([hidden])');
      const s = document.querySelector('.cmp-side');
      const r1 = document.querySelectorAll('.cmp-row')[1];
      return { stage: box(document.querySelector('.cmp-stage')), side: s ? box(s) : null, panel: p ? box(p) : null, rowCfg: r1?.classList.contains('configuring'), audit: (${AUDIT})(document.querySelector('.cmp')) };
    })()`);
    check(!!ovOpen.panel && ovOpen.stage.w < ovBefore.stage.w - 300 && !overlaps(ovOpen.stage, ovOpen.panel) && (!ovOpen.side || !overlaps(ovOpen.stage, ovOpen.side) && !overlaps(ovOpen.side, ovOpen.panel)), `1440 px Overlay Configure narrowed stage (${ovBefore.stage.w} -> ${ovOpen.stage.w}) with no overlap`);
    check(!!ovOpen.rowCfg && ovOpen.audit.length === 0, `1440 px Overlay Configure marks active row and passes layout audit (${ovOpen.audit.join('; ') || 'ok'})`);
    await clickEl(`document.querySelector('.cmp > .watch-opts:not([hidden]) .wo-x')`);
    await lib.sleep(360);
    await settle();
    const ovRestored = await ev(boxSnap);
    check(!ovRestored.panel && Math.abs(ovRestored.stage.w - ovBefore.stage.w) <= 1, `1440 px Overlay closing Configure restored stage width (${ovRestored.stage.w})`);
    await clickEl(`document.querySelectorAll('.cmp-row')[1].querySelector('button.cmp-wrist')`);
    await until(wristReady(MID), 'wrist from overlay row', 45000);
    await settle();
    const ovWristUrl = await ev('location.href');
    await ev('history.back()');
    await until(cmpReady(3), 'overlay comparison after back', 45000);
    await settle();
    const ovBack = await ev(`document.querySelector('.cmp').report()`);
    check(ovBack.mode === 'overlay' && ovBack.align === 'middle' && ovBack.night === true && ovBack.bands === false, `overlay mode, align=middle, night=1, bracelets=off all preserved on return`);

    // ---- 11. Full screen in wrist view reached from comparison ----
    await ev('history.forward()');
    await until(wristReady(MID), 'wrist before full screen', 45000);
    await settle();
    await ev(`document.querySelector('canvas.watch3d').focus({ preventScroll: true })`);
    await keyPress('f', 'KeyF');
    await until(`document.documentElement.dataset.full === 'yes'`, 'full screen in wrist view', 6000);
    await settle();
    const fsCheck = await ev(`({ hasBackBtn: !!(${backBtnExpr}), audit: (${AUDIT})(document.body) })`);
    check(fsCheck.hasBackBtn && fsCheck.audit.length === 0, `full screen wrist view keeps Back to comparison cleanly (${fsCheck.audit.join('; ') || 'ok'})`);
    await keyPress('f', 'KeyF');
    await until(`document.documentElement.dataset.full !== 'yes'`, 'exit full screen', 6000);

    // ---- 12. Pasted share URL in a brand-new history context (no prior Compare entry) ----
    await lib.withPage({ width: 1440, height: 900, scale: 1 }, async (tab2) => {
      const ev2 = (x) => tab2.evaluate(x);
      const until2 = async (expr, what, ms = 45000) => {
        for (const t = Date.now(); Date.now() - t < ms;) {
          try { if (await ev2(`!!(${expr})`)) return true; } catch {}
          await lib.sleep(100);
        }
        reasons.push(`new tab timed out waiting for ${what}`);
        return false;
      };
      await tab2.goto(ovWristUrl);
      await until2(wristReady(MID), 'pasted wrist URL in new tab', 45000);
      await tab2.frames(3, 150);
      const newTabHasBtn = await ev2(`!!(${backBtnExpr})`);
      check(newTabHasBtn, `pasted wrist URL in a new tab shows "Back to comparison" button`);
      const pt = await ev2(`(() => { const b = ${backBtnExpr}.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      for (const type of ['mousePressed', 'mouseReleased']) await tab2.send('Input.dispatchMouseEvent', { type, x: pt[0], y: pt[1], button: 'left', clickCount: 1 });
      await until2(cmpReady(3), 'comparison from pasted wrist URL in new tab', 45000);
      await tab2.frames(3, 150);
      const newTabCmp = await ev2(`document.querySelector('.cmp').report()`);
      check(newTabCmp.seats.length === 3 && newTabCmp.mode === 'overlay' && newTabCmp.align === 'middle' && newTabCmp.night === true && newTabCmp.bands === false && poseClose(newTabCmp.seats[1].pose, cmpBefore.report.seats[1].pose), `pasted wrist URL returns to exact comparison including overlay, align, night, bracelets & zoom/turn`);
    });

    // ---- 13. Direct wrist view (NOT from a comparison) has NO "Back to comparison" button ----
    await page.goto(`${base}watch/${FIRST}/?wrist=1&time=${TIME}`);
    await until(wristReady(FIRST), 'direct wrist URL', 45000);
    await settle();
    const directHasBtn = await ev(`!!(${backBtnExpr})`);
    check(!directHasBtn, `direct wrist view (?wrist=1) has NO "Back to comparison" button`);

    // Also entering wrist via the watch page's own "View on wrist" button has no Back to comparison button
    await page.goto(`${base}watch/${FIRST}/?time=${TIME}`);
    await page.waitForWatch();
    await settle();
    await clickEl(`[...document.querySelectorAll('.r-low button')].find(b => b.textContent.trim() === 'View on wrist')`);
    await until(wristReady(FIRST), 'wrist via watch page button', 45000);
    await settle();
    const fromWatchHasBtn = await ev(`!!(${backBtnExpr})`);
    check(!fromWatchHasBtn, `wrist view opened from single watch page has NO "Back to comparison" button`);

    // ---- 14. 390 px phone viewport (compare -> wrist -> Back to comparison) ----
    await resize(390, 844, true);
    await page.goto(`${base}watch/${MID}/?compare=${MID}~${MID_REF},${THIRD}~${THIRD_STRAP}&time=${TIME}`);
    await until(cmpReady(2), 'phone compare of 2', 60000);
    await settle();
    const phoneCmp = await ev(`({
      audit: (${AUDIT})(document.querySelector('.cmp')),
      tiles: [...document.querySelectorAll('.cmp-tile')].map(t => {
        const w = t.querySelector('.cmp-words').getBoundingClientRect();
        const b = t.querySelector('button.cmp-wrist').getBoundingClientRect();
        const rm = [...t.querySelectorAll('button')].find(x => x.textContent.trim() === 'Remove').getBoundingClientRect();
        return { wordsW: Math.round(w.width), wristH: Math.round(b.height), overlap: !(b.right <= rm.left + 1 || rm.right <= b.left + 1 || b.bottom <= rm.top + 1 || rm.bottom <= b.top + 1) };
      }),
    })`);
    check(phoneCmp.audit.length === 0, `390 px phone compare passes layout audit (${phoneCmp.audit.join('; ') || 'ok'})`);
    check(phoneCmp.tiles.every(t => t.wordsW >= 200 && t.wristH >= 44 && !t.overlap), `390 px phone cells leave name/price uncrowded and 44px touch target (${JSON.stringify(phoneCmp.tiles)})`);

    await auditMenus('390 px phone compare');

    await shot('phone-compare');

    // 390 px phone Configure: bottom sheet with both cells re-laid above it, zero overlap, closing restores stacked cells
    const phoneBoxesBefore = await ev(boxSnap);
    await clickEl(`document.querySelectorAll('.cmp-tile')[0].querySelector('button.cmp-opt')`);
    await lib.sleep(360);
    await settle();
    const phoneBoxesOpen = await ev(boxSnap);
    const phoneCfgAudit = await ev(`(${AUDIT})(document.querySelector('.cmp'))`);
    check(!!phoneBoxesOpen.panel && phoneBoxesOpen.panel.h >= 240 && phoneBoxesOpen.stage.h < phoneBoxesBefore.stage.h - 200, `390 px phone Configure docked below stage (stage h ${phoneBoxesBefore.stage.h} -> ${phoneBoxesOpen.stage.h}, panel h ${phoneBoxesOpen.panel?.h})`);
    check(!!phoneBoxesOpen.panel && phoneBoxesOpen.tiles.every(t => !overlaps(t, phoneBoxesOpen.panel)), `390 px phone Configure does not overlap any cell box`);
    check(phoneBoxesOpen.tiles[0].cfg && phoneBoxesOpen.tiles[0].exp === 'true' && !phoneBoxesOpen.tiles[1].cfg, `390 px phone Configure marks only the configured cell`);
    check(phoneCfgAudit.length === 0, `390 px phone compare with Configure open passes layout audit (${phoneCfgAudit.join('; ') || 'ok'})`);
    await clickEl(`document.querySelector('.cmp > .watch-opts:not([hidden]) .wo-x')`);
    await lib.sleep(360);
    await settle();
    const phoneBoxesClosed = await ev(boxSnap);
    check(!phoneBoxesClosed.panel && sameBoxes(phoneBoxesClosed.tiles, phoneBoxesBefore.tiles), `390 px phone closing Configure restored all cell boxes`);

    await clickEl(`document.querySelectorAll('.cmp-tile')[0].querySelector('button.cmp-wrist')`);
    await until(wristReady(MID), 'phone wrist from compare', 45000);
    await settle();
    const phoneWrist = await ev(`(() => {
      const b = ${backBtnExpr};
      const br = b && b.getBoundingClientRect();
      const stage = document.getElementById('dialStage').getBoundingClientRect();
      return {
        hasBackBtn: !!b,
        btnRect: br && { left: Math.round(br.left), top: Math.round(br.top), right: Math.round(br.right), bottom: Math.round(br.bottom), h: Math.round(br.height) },
        stageBottom: Math.round(stage.bottom),
        thumbZone: !!br && br.top >= innerHeight - 90 && br.height >= 44,
        clearsWatch: !!br && br.top >= stage.bottom - 1,
        audit: (${AUDIT})(document.body),
      };
    })()`);
    check(phoneWrist.hasBackBtn && phoneWrist.thumbZone && phoneWrist.clearsWatch, `390 px phone "Back to comparison" is thumb-reachable and clears watch stage (${JSON.stringify(phoneWrist.btnRect)}, stageBottom=${phoneWrist.stageBottom})`);
    check(phoneWrist.audit.length === 0, `390 px phone wrist view passes layout audit (${phoneWrist.audit.join('; ') || 'ok'})`);

    await shot('phone-wrist-with-back');

    await clickEl(backBtnExpr);
    await until(cmpReady(2), 'phone compare after Back to comparison', 60000);
    await settle();
    const phoneBackOk = await ev(`document.querySelector('.cmp').report().seats.map(s => s.id + '~' + (s.ref || s.strap || '')).join(',')`);
    check(phoneBackOk === `${MID}~${MID_REF},${THIRD}~${THIRD_STRAP}`, `390 px phone returned to exact comparison (${phoneBackOk})`);

    await shot('phone-compare-returned');

    // ---- 14b. Compare on wrist: switch in both directions (no watch reload), Back/Forward, Configure, shared Wrist settings,
    //           Overlay (Layers / Wipe / Flip), address round-trip, single wrist -> Compare, View on wrist -> Back, 390 px phone ----
    await resize(1440, 900, false);
    await ev(`try { localStorage.clear(); } catch {}`);
    const cmpOnWristReady = (n) => `(() => {
      const c = document.querySelector('.cmp'), r = c?.report?.();
      return !!c?.classList.contains('on-wrist') && !!r?.wrist && r.seats.length === ${n} && r.seats.every(s => s.ready && s.wrist);
    })()`;
    await page.goto(`${base}watch/${FIRST}/?compare=${FIRST},${MID}~${MID_REF},${THIRD}~${THIRD_STRAP}&time=${TIME}`);
    await until(cmpReady(3), 'watch-only compare before wrist switch', 60000);
    await settle();
    const watchOnlyTiles = await ev(`(() => {
      const ts = [...document.querySelectorAll('.cmp-tile')];
      ts.forEach((t, i) => t.dataset.keepCheck = 'tile-' + i);
      return {
        href: location.pathname + location.search,
        histLen: history.length,
        seats: document.querySelector('.cmp').report().seats.map(s => s.id + '~' + (s.ref || s.strap || '')),
      };
    })()`);

    // Switch Watch only -> On wrist (must keep existing tiles & watches without rebuilding)
    await clickEl(`[...document.querySelectorAll('.cmp-bar .cmp-worn button')].find(b => b.textContent.trim() === 'On wrist')`);
    await until(cmpOnWristReady(3), 'compare switched to On wrist', 60000);
    await settle();
    const switchedOn = await ev(`(() => {
      const r = document.querySelector('.cmp').report();
      const ts = [...document.querySelectorAll('.cmp-tile')];
      const scales = r.seats.map(s => s.pxPerMm);
      return {
        keptDom: ts.every((t, i) => t.dataset.keepCheck === 'tile-' + i),
        href: location.pathname + location.search,
        histLen: history.length,
        seats: r.seats.map(s => s.id + '~' + (s.ref || s.strap || '')),
        wrist: r.wrist,
        scaleSpread: Math.max(...scales) - Math.min(...scales),
        mm: r.wristState?.mm,
        audit: (${AUDIT})(document.querySelector('.cmp')),
      };
    })()`);
    check(switchedOn.keptDom && switchedOn.wrist && switchedOn.seats.join(',') === watchOnlyTiles.seats.join(','), `Watch only -> On wrist kept same watches, order, refs/straps and DOM tiles without reload`);
    const defScene = await ev(`document.querySelector('.cmp').report().wristState?.scene`);
    check(defScene === 'studio' && switchedOn.href.includes('wrist=193') && switchedOn.href.includes('scene=studio') && switchedOn.mm === 193 && switchedOn.scaleSpread < 0.01, `On wrist defaults to studio scene, 193 mm and identical px/mm across cells (scene=${defScene}, spread=${switchedOn.scaleSpread.toFixed(4)})`);
    check(switchedOn.histLen === watchOnlyTiles.histLen + 1, `Watch only -> On wrist pushed a history entry (${watchOnlyTiles.histLen} -> ${switchedOn.histLen})`);
    check(switchedOn.audit.length === 0, `1440 px Compare on wrist layout audit clean (${switchedOn.audit.join('; ') || 'ok'})`);

    // Back -> Watch only in place (no reload), Forward -> On wrist in place (no reload)
    await ev('history.back()');
    await until(`!document.querySelector('.cmp')?.report?.()?.wrist && document.querySelectorAll('.cmp-tile.up').length === 3`, 'back to watch-only in place', 30000);
    await settle();
    const backWatchOnly = await ev(`({ keptDom: [...document.querySelectorAll('.cmp-tile')].every((t, i) => t.dataset.keepCheck === 'tile-' + i), wrist: document.querySelector('.cmp').report().wrist, search: location.search })`);
    check(backWatchOnly.keptDom && !backWatchOnly.wrist && !backWatchOnly.search.includes('wrist='), `Back stepped to Watch only in place without reloading watches`);
    await ev('history.forward()');
    await until(cmpOnWristReady(3), 'forward to on-wrist in place', 30000);
    await settle();
    const fwdOnWrist = await ev(`({ keptDom: [...document.querySelectorAll('.cmp-tile')].every((t, i) => t.dataset.keepCheck === 'tile-' + i), wrist: document.querySelector('.cmp').report().wrist, search: location.search })`);
    check(fwdOnWrist.keptDom && fwdOnWrist.wrist && fwdOnWrist.search.includes('wrist='), `Forward stepped back to On wrist in place without reloading watches`);

    // Configure in cell 1 changes ONLY cell 1 on the wrist (ref 126300-0002 -> 126300-0008), leaving cells 0 and 2 untouched
    await clickEl(`document.querySelectorAll('.cmp-tile')[1].querySelector('button.cmp-opt')`);
    await lib.sleep(320);
    await settle();
    await clickEl(`[...document.querySelectorAll('.cmp > .watch-opts:not([hidden]) button')].find(b => /slate/i.test(b.getAttribute('aria-label') || b.title || b.textContent))`);
    await until(`document.querySelector('.cmp')?.report?.()?.seats?.[1]?.ref === '${MID_REF_2}'`, 'cell 1 ref updated on wrist', 25000);
    await settle();
    const afterCellCfg = await ev(`document.querySelector('.cmp').report().seats.map(s => s.id + '~' + (s.ref || s.strap || ''))`);
    check(afterCellCfg[0] === `${FIRST}~124270-0001` && afterCellCfg[1] === `${MID}~${MID_REF_2}` && afterCellCfg[2] === `${THIRD}~${THIRD_STRAP}`, `Configure in cell 1 changed only cell 1 on wrist (${afterCellCfg.join(', ')})`);

    // Scene menu on wrist: Room thumbnails + Light panel (closes Configure; changes apply to all cells)
    await openSide('cmpScene');
    await lib.sleep(240);
    await settle();
    const sceneMenuOnWrist = await ev(`({
      cfgHidden: !document.querySelector('.cmp > .watch-opts:not([hidden])'),
      rooms: [...document.querySelectorAll('#cmpScene [data-scene]')].map(b => b.dataset.scene),
      hasImgs: [...document.querySelectorAll('#cmpScene [data-scene] img')].every(i => i.complete && i.naturalWidth > 0),
      hasLightPanel: !!document.querySelector('#cmpScene .w3-lights'),
      audit: (${AUDIT})(document.querySelector('.cmp')),
    })`);
    check(sceneMenuOnWrist.cfgHidden && sceneMenuOnWrist.rooms.includes('studio') && sceneMenuOnWrist.rooms.includes('beach') && sceneMenuOnWrist.hasImgs && sceneMenuOnWrist.hasLightPanel && sceneMenuOnWrist.audit.length === 0, `Scene menu on wrist shows room pictures & Light panel, closed Configure, passes audit (${sceneMenuOnWrist.audit.join('; ') || 'ok'})`);
    await clickEl(`document.querySelector('#cmpScene [data-scene="beach"]')`);
    await clickEl(`[...document.querySelectorAll('#cmpScene .w3-lights-keys button')].find(b => b.title === 'Golden hour')`);
    await settle();
    const afterSceneLight = await ev(`({ r: document.querySelector('.cmp').report(), search: location.search })`);
    check(afterSceneLight.r.wristState?.scene === 'beach' && afterSceneLight.r.wristState?.lit === 'golden' && afterSceneLight.search.includes('scene=beach') && afterSceneLight.search.includes('lit=golden'), `Scene menu updated scene=beach and lit=golden across all cells (${afterSceneLight.search})`);

    // Camera menu on wrist: replaces Scene, shows 5 wrist stops
    await openSide('cmpCamera');
    await lib.sleep(240);
    await settle();
    const camMenuOnWrist = await ev(`({
      sceneClosed: !!document.querySelector('#cmpScene')?.hidden,
      stops: [...document.querySelectorAll('#cmpCamera [data-section="where"] .sm-grid:not([hidden]) .sm-tile')].map(b => b.textContent.trim()),
      audit: (${AUDIT})(document.querySelector('.cmp')),
    })`);
    check(camMenuOnWrist.sceneClosed && camMenuOnWrist.stops.length === 5 && camMenuOnWrist.stops.includes('Wearer') && camMenuOnWrist.stops.includes('Cuff') && camMenuOnWrist.audit.length === 0, `Camera menu on wrist shows 5 wrist stops and passes audit (${camMenuOnWrist.stops.join(', ')})`);
    await clickEl(`[...document.querySelectorAll('#cmpCamera [data-section="where"] .sm-grid:not([hidden]) .sm-tile')].find(b => b.textContent.trim() === 'Side')`);
    await settle();
    check(await ev(`document.querySelector('.cmp').report().wristState?.stop === 'side' && location.search.includes('from=side')`), `Camera menu switched wrist stop to Side across all cells`);

    // Shared Wrist settings panel: opening closes Camera; has no Room/Light inside; changes (size, band wear) apply to ALL cells
    await clickEl(`document.querySelector('button.cmp-wrist-set')`);
    await settle();
    const wristMenuCheck = await ev(`({
      camHidden: !!document.querySelector('#cmpCamera')?.hidden,
      menuOpen: !!document.querySelector('.cmp > .cmp-wrist-opts:not([hidden])'),
      noRoomInside: !document.querySelector('.cmp-wrist-opts [data-scene]'),
      audit: (${AUDIT})(document.querySelector('.cmp')),
    })`);
    check(wristMenuCheck.camHidden && wristMenuCheck.menuOpen && wristMenuCheck.noRoomInside && wristMenuCheck.audit.length === 0, `Wrist settings panel replaced Camera cleanly without duplicating rooms and passes audit (${wristMenuCheck.audit.join('; ') || 'ok'})`);
    await clickEl(`[...document.querySelectorAll('.cmp-wrist-opts button')].find(b => b.textContent.trim() === 'Smaller')`);
    await clickEl(`[...document.querySelectorAll('.cmp-wrist-opts button')].find(b => b.getAttribute('aria-label') === 'Wedding band: Worn')`);
    await settle();
    const afterSharedWrist = await ev(`({
      r: document.querySelector('.cmp').report(),
      search: location.search,
    })`);
    check(afterSharedWrist.r.wristState?.mm === 190 && afterSharedWrist.r.wristState?.wear === 'worn' && afterSharedWrist.search.includes('wrist=190') && afterSharedWrist.search.includes('wear=worn'), `shared Wrist settings updated wrist=190 and wear=worn across all cells (${afterSharedWrist.search})`);
    await clickEl(`document.querySelector('.cmp > .cmp-wrist-opts:not([hidden]) .wo-x')`);
    await settle();

    // Address round-trip: reload the on-wrist URL and verify full restoration
    const wristCmpUrl = await ev('location.href');
    await page.goto(wristCmpUrl);
    await until(cmpOnWristReady(3), 'reloaded on-wrist URL', 60000);
    await settle();
    const reloadedWristCmp = await ev(`document.querySelector('.cmp').report()`);
    check(reloadedWristCmp.wrist && reloadedWristCmp.wristState?.scene === 'beach' && reloadedWristCmp.wristState?.lit === 'golden' && reloadedWristCmp.wristState?.stop === 'side' && reloadedWristCmp.wristState?.mm === 190 && reloadedWristCmp.wristState?.wear === 'worn', `reloading on-wrist comparison URL restored scene, light, stop, size and band wear`);

    // View on wrist from an On-wrist comparison -> keeps wrist settings -> Back to comparison returns to On-wrist!
    await clickEl(`document.querySelectorAll('.cmp-tile')[1].querySelector('button.cmp-wrist')`);
    await until(wristReady(MID), 'single wrist from on-wrist compare', 45000);
    await settle();
    const singleFromOnWrist = await ev(`({
      search: location.search,
      hasBack: !!(${backBtnExpr}),
      q: Object.fromEntries(new URLSearchParams(location.search)),
    })`);
    check(singleFromOnWrist.hasBack && singleFromOnWrist.q.scene === 'beach' && singleFromOnWrist.q.lit === 'golden' && singleFromOnWrist.q.wrist === '190' && singleFromOnWrist.q.wear === 'worn', `View on wrist from on-wrist cell preserved scene=beach, lit=golden, wear=worn, wrist=190 (${singleFromOnWrist.search})`);
    await clickEl(backBtnExpr);
    await until(cmpOnWristReady(3), 'back to on-wrist comparison', 60000);
    await settle();
    const returnedOnWrist = await ev(`document.querySelector('.cmp').report()`);
    check(returnedOnWrist.wrist && returnedOnWrist.mode === 'side' && returnedOnWrist.wristState?.scene === 'beach' && returnedOnWrist.wristState?.lit === 'golden' && returnedOnWrist.wristState?.wear === 'worn', `Back to comparison returned to On-wrist grid (Beach, Golden hour, Worn band)`);

    // Single wrist view -> Compare button opens Comparison ON THE WRIST with that watch first, Add list open, keeping wrist settings
    await page.goto(`${base}watch/${FIRST}/?wrist=175&arm=f&scene=beach&from=side&wear=worn&lit=golden&time=${TIME}`);
    await until(wristReady(FIRST), 'direct single wrist before Compare', 45000);
    await settle();
    await keyPress('c', 'KeyC');
    await until(cmpOnWristReady(1), 'Compare opened on wrist from single wrist view', 60000);
    await settle();
    const fromSingleWrist = await ev(`({
      r: document.querySelector('.cmp').report(),
      listOpen: !!document.querySelector('.cmp > .wl:not([hidden])'),
      search: location.search,
    })`);
    check(fromSingleWrist.r.wrist && fromSingleWrist.r.seats[0].id === FIRST && fromSingleWrist.listOpen && fromSingleWrist.r.wristState?.mm === 175 && fromSingleWrist.r.wristState?.arm === 'f' && fromSingleWrist.r.wristState?.scene === 'beach' && fromSingleWrist.r.wristState?.stop === 'side' && fromSingleWrist.r.wristState?.wear === 'worn' && fromSingleWrist.r.wristState?.lit === 'golden', `Compare from single wrist view opened on wrist with ${FIRST} first, Add list open, keeping arm=f, 175 mm, beach, side, worn, golden`);

    // Switch On wrist -> Watch only button works cleanly too
    await keyPress('Escape', 'Escape');
    await settle();
    await clickEl(`[...document.querySelectorAll('.cmp-bar .cmp-worn button')].find(b => b.textContent.trim() === 'Watch only')`);
    await until(`!document.querySelector('.cmp')?.report?.()?.wrist`, 'switched back to Watch only', 30000);
    await settle();
    check(await ev(`!document.querySelector('.cmp').report().wrist && !location.search.includes('wrist=')`), `On wrist -> Watch only switched cleanly`);

    // 390 px phone on-wrist: Grid on Studio backdrop, Scene/Camera/Wrist settings, Configure (ranks above Wrist settings & immediately visible), no overlap
    await resize(390, 844, true);
    await page.goto(`${base}watch/${FIRST}/?compare=${FIRST},${MID}~${MID_REF}&wrist=193&time=${TIME}`);
    await until(cmpOnWristReady(2), '390 px phone compare on wrist', 60000);
    await settle();
    const p390 = await ev(`({
      barH: Math.round(document.querySelector('.cmp-bar').getBoundingClientRect().height),
      scene: document.querySelector('.cmp').report().wristState?.scene,
      cfgBtnsVisible: [...document.querySelectorAll('.cmp-tile button.cmp-opt')].every(b => b.offsetWidth > 0 && b.offsetHeight >= 44),
      audit: (${AUDIT})(document.querySelector('.cmp')),
    })`);
    check(p390.scene === 'studio' && p390.barH <= 105 && p390.cfgBtnsVisible && p390.audit.length === 0, `390 px phone on-wrist grid defaults to studio, bar fits on 2 rows (${p390.barH}px), Configure visible in cells, audit clean (${p390.audit.join('; ') || 'ok'})`);
    await clickEl(`document.querySelector('button.cmp-wrist-set')`);
    await settle();
    const p390WristMenu = await ev(`(() => {
      const box = (e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom) }; };
      const p = document.querySelector('.cmp > .cmp-wrist-opts:not([hidden])');
      const tiles = [...document.querySelectorAll('.cmp-tile')].map(box);
      return { panel: p ? box(p) : null, tiles, cfgBtns: [...document.querySelectorAll('.cmp-tile button.cmp-opt')].every(b => b.offsetWidth > 0), audit: (${AUDIT})(document.querySelector('.cmp')) };
    })()`);
    check(!!p390WristMenu.panel && p390WristMenu.tiles.every(t => !overlaps(t, p390WristMenu.panel)) && p390WristMenu.cfgBtns && p390WristMenu.audit.length === 0, `390 px phone Wrist settings docks below watches without overlap, Configure remains visible, audit clean (${p390WristMenu.audit.join('; ') || 'ok'})`);
    // Clicking Configure while Wrist settings is open closes Wrist settings and opens Configure cleanly (Configure ranks above Wrist settings)
    await clickEl(`document.querySelectorAll('.cmp-tile')[1].querySelector('button.cmp-opt')`);
    await lib.sleep(320);
    await settle();
    const p390CfgOver = await ev(`(() => {
      const box = (e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom) }; };
      const p = document.querySelector('.cmp > .watch-opts:not([hidden])');
      const wm = document.querySelector('.cmp > .cmp-wrist-opts:not([hidden])');
      const tiles = [...document.querySelectorAll('.cmp-tile')].map(box);
      return { panel: p ? box(p) : null, wristMenuClosed: !wm, tiles, audit: (${AUDIT})(document.querySelector('.cmp')) };
    })()`);
    check(!!p390CfgOver.panel && p390CfgOver.wristMenuClosed && p390CfgOver.tiles.every(t => !overlaps(t, p390CfgOver.panel)) && p390CfgOver.audit.length === 0, `390 px phone Configure supersedes Wrist settings with zero overlap and passes audit (${p390CfgOver.audit.join('; ') || 'ok'})`);

    // Check console errors across the whole run
    const errs = page.messages.filter(m => m.kind === 'error' || m.kind === 'uncaught');
    check(errs.length === 0, `no console or uncaught errors (${errs.map(e => e.text).join('; ') || 'ok'})`);
  });

  // ---- 15. Service worker offline check for cached compare & wrist-from-compare pages ----
  const swTmp = mkdtempSync(path.join(os.tmpdir(), 'cmp-wrist-sw-'));
  let swSrv = null;
  try {
    const swDir = path.join(swTmp, 'site');
    cpSync(SITE, swDir, { recursive: true, filter: (p) => path.relative(SITE, p) !== 'img' });
    symlinkSync(path.join(SITE, 'img'), path.join(swDir, 'img'));
    await new Promise((resolve, reject) => spawn(process.execPath, [path.join(TOOLS, 'stamp.mjs'), 'cmp-sw-1', swDir], { stdio: 'ignore' })
      .on('exit', (c) => (c ? reject(new Error('stamp.mjs failed')) : resolve())));
    const swPort = 8939;
    swSrv = spawn(process.execPath, [path.join(TOOLS, 'serve.mjs'), '--max-age', '600', swDir, String(swPort)], { stdio: ['ignore', 'pipe', 'inherit'] });
    await new Promise((resolve, reject) => {
      swSrv.stdout.on('data', (b) => { if (String(b).includes('serving')) resolve(); });
      swSrv.on('exit', (c) => reject(new Error(`sw server exited (${c})`)));
    });
    const swBase = `http://127.0.0.1:${swPort}/`;
    await lib.withPage({ width: 1280, height: 720, scale: 1 }, async (swPage) => {
      const evs = (x) => swPage.evaluate(x);
      const waitFor = async (expr, what, ms = 45000) => {
        for (const t = Date.now(); Date.now() - t < ms;) {
          try { if (await evs(`!!(${expr})`)) return true; } catch {}
          await lib.sleep(150);
        }
        reasons.push(`sw offline timed out waiting for ${what}`);
        return false;
      };
      const swBackBtn = `[...document.querySelectorAll('button')].find(b => b.offsetWidth > 0 && b.textContent.trim() === 'Back to comparison')`;
      // Warm cache online: open compare of 2, wait for SW control + shell cache, open View on wrist so wrist files are cached
      await swPage.goto(`${swBase}watch/${FIRST}/?compare=${FIRST},${THIRD}~${THIRD_STRAP}&time=${TIME}`);
      await waitFor(`!!navigator.serviceWorker.controller && document.querySelectorAll('.cmp-tile.up').length === 2`, 'SW active and compare loaded', 60000);
      await waitFor(`caches.has('wbm-shell-cmp-sw-1')`, 'SW shell cache', 20000);
      const pt = await evs(`(() => { const b = document.querySelectorAll('.cmp-tile')[1].querySelector('button.cmp-wrist').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      for (const type of ['mousePressed', 'mouseReleased']) await swPage.send('Input.dispatchMouseEvent', { type, x: pt[0], y: pt[1], button: 'left', clickCount: 1 });
      await waitFor(`document.getElementById('dialStage')?.classList.contains('full') && !document.getElementById('dialStage').classList.contains('loading') && document.documentElement.dataset.worn === 'yes'`, 'wrist online under SW', 60000);
      const cachedWristUrl = await evs('location.href');
      await lib.sleep(1000);   // let background SW cache writes settle

      // Go offline!
      const gone = new Promise((r) => swSrv.on('exit', r));
      swSrv.kill(); swSrv = null; await gone;

      // Navigate offline to the wrist-from-compare URL -> served by SW, shows Back to comparison
      await swPage.goto(cachedWristUrl);
      await waitFor(`document.getElementById('dialStage')?.classList.contains('full') && !document.getElementById('dialStage').classList.contains('loading') && document.documentElement.dataset.worn === 'yes' && !!(${swBackBtn})`, 'wrist-from-compare offline under SW', 60000);
      check(true, `service worker serves wrist-from-compare URL offline with "Back to comparison" button`);

      // Click Back to comparison offline -> returns to the 2-watch comparison from cache!
      const bpt = await evs(`(() => { const b = (${swBackBtn}).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      for (const type of ['mousePressed', 'mouseReleased']) await swPage.send('Input.dispatchMouseEvent', { type, x: bpt[0], y: bpt[1], button: 'left', clickCount: 1 });
      await waitFor(`document.querySelectorAll('.cmp-tile.up').length === 2`, 'compare offline after Back to comparison', 60000);
      const offlineSeats = await evs(`document.querySelector('.cmp').report().seats.map(s => s.id + (s.strap ? '~' + s.strap : '')).join(',')`);
      check(offlineSeats === `${FIRST},${THIRD}~${THIRD_STRAP}`, `service worker returns offline to exact cached comparison (${offlineSeats})`);
    });
  } finally {
    if (swSrv) swSrv.kill();
    rmSync(swTmp, { recursive: true, force: true });
  }

  return lib.finish(reasons);
});
