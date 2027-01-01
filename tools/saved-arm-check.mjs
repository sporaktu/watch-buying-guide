#!/usr/bin/env node
// Checks random-arm-until-save and saved arm persistence in the 3D wrist view (headless Chromium):
//   1. no storage gives two different random arms on two loads, writes no arm params to the address or storage,
//      and stepping to the next watch in one visit keeps the same arm; New random draws another immediately;
//   2. Copy link writes the live arm on screen into the shared link;
//   3. Save this arm persists across reloads and across watches;
//   4. a change without Save applies for the visit, offers Save changes, and is gone after reload;
//   5. Save changes updates the saved arm;
//   6. Forget saved arm clears arm keys (keeping scene) and returns to random arms on reload;
//   7. an address with arm settings wins without overwriting the saved arm; &seed=usual and &seed=<n> stay steady;
//   8. blocked storage does not throw, still gives a random arm, and Save says it could not save;
//   9. old stored keys (including wbm-wrist-sleeve / polo and wbm-wrist-mm-f alone) are carried over as saved;
//  10. light=real in the address survives Save, Save changes, New random, Forget, unpinning a link, Copy link and Back to watch;
//  11. Wrist settings fits cleanly at desktop (1440x900) and phone (390x844, 360x640) in every state (<= 457 px on phones);
//  12. 500 seeded draws of each arm, and 500 of either, stay inside ARM_RANGES (wrist-look.js), weighted to the middle;
//  13. a hand-set value outside those limits still applies, from the controls or an address, and saves;
//  14. a random arm switched to the other one brings its drawn hair inside that arm's limits, but not hair set by hand.
//
//   node tools/saved-arm-check.mjs http://127.0.0.1:8951/     or the published site, https://grayswatchbox.com/

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const WATCH = 'nomos-ludwig-38-enamel', OTHER = 'explorer', TIME = 'time=10:08:30&date=2026-12-30', MOST = 457;
const ARM_URL_KEYS = ['arm', 'skin', 'hair', 'ring', 'wear', 'shirt', 'sleeve', 'cloth', 'cuff'];
const ARM_STORAGE_KEYS = ['wbm-wrist-arm', 'wbm-wrist-mm', 'wbm-wrist-mm-f', 'wbm-wrist-skin', 'wbm-wrist-ring', 'wbm-wrist-wear', 'wbm-wrist-shirt', 'wbm-wrist-sleeve', 'wbm-wrist-cloth', 'wbm-wrist-cuff', 'wbm-wrist-hair'];

/** 500 seeded draws of each arm and of either, from the module L (wrist-look.js). Also sent to the page as text, so it uses nothing outside itself. */
function drawLimits(L) {
  const out = { bad: [], arms: {} };
  for (const want of ['m', 'f', null]) for (let i = 1; i <= 500; i++) {
    const a = L.randomArm('check-' + i, want ? { arm: want } : undefined), R = L.ARM_RANGES[a.arm], within = (v, [lo, hi]) => v >= lo && v <= hi;
    if ((want && a.arm !== want) || !within(a.mm, R.mm) || !(within(a.hair, R.hair) || (R.bare && a.hair === 0)) || !R.shirts.includes(a.shirt) || !R.rings.some(([r]) => r === a.ring)) out.bad.push([want, i, a.arm, a.mm, a.hair, a.shirt, a.ring]);
    if (want) (out.arms[want] ||= []).push([a.mm, a.hair]);
  }
  for (const k of ['m', 'f']) {
    const R = L.ARM_RANGES[k], A = L.ARMS[k], mms = out.arms[k].map((x) => x[0]), third = (R.mm[1] - R.mm[0]) / 3;
    out.arms[k] = { inSliders: R.mm[0] >= A.least && R.mm[1] <= A.most && R.hair[0] >= 0 && R.hair[1] <= 100, mm: [Math.min(...mms), Math.max(...mms)], hair: Math.max(...out.arms[k].map((x) => x[1])), table: R,
      middle: mms.filter((v) => v >= R.mm[0] + third && v <= R.mm[1] - third).length / mms.length, said: L.hairSaid(R.hair[1]) };
  }
  out.usualHair = L.HAIR;
  return out;
}

await lib.run(async () => {
  const [url] = process.argv.slice(2);
  if (!url) throw new lib.UsageError('usage: node tools/saved-arm-check.mjs <site-url>');
  const base = url.replace(/\/?$/, '/');
  const reasons = []; let checked = 0;
  const check = (ok, what, detail = '') => {
    checked++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${!ok && detail ? ` (${detail})` : ''}`);
    if (!ok) reasons.push(`${what}${detail ? `: ${detail}` : ''}`);
  };
  const same = (what, is, want) => check(JSON.stringify(is) === JSON.stringify(want), what, `got ${JSON.stringify(is)}, want ${JSON.stringify(want)}`);

  await lib.withPage({ width: 1440, height: 900 }, async (page) => {
    const ev = (x) => page.evaluate(x);
    const until = async (x, what, ms = 35000) => {
      for (const t = Date.now(); Date.now() - t < ms; await lib.sleep(60)) if (await ev(`!!(${x})`)) return;
      throw new Error(`timed out: ${what}`);
    };
    const clearStorage = () => ev(`(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} })()`);
    const armStorage = () => ev(`(() => { const out = {}; for (const k of ${JSON.stringify(ARM_STORAGE_KEYS)}) { const v = localStorage.getItem(k); if (v !== null) out[k] = v; } return out; })()`);
    const open = async (id, query) => {
      await page.goto(`${base}watch/${id}/?${query}&${TIME}`);
      const s = await page.waitForWatch();
      if (!s.ready) throw new Error(`${id} did not show: ${s.why}`);
      await until(`document.querySelector('.w3-wrist .w3-save') && document.documentElement.dataset.worn === 'yes'`, 'wrist ready');
      await page.frames(3, 60);
    };
    const openSettings = async () => {
      if (await ev(`!!document.querySelector('.w3-wrist .w3-save')?.offsetWidth`)) return;
      const clickSel = async (sel) => {
        const p = await ev(`(() => { const e = ${sel}; if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
        if (!p) throw new Error(`missing control: ${sel}`);
        for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
        await page.frames(2, 60);
      };
      const foot = (w) => `[...document.querySelectorAll('.r-low button, .r-menu button')].find(b => b.offsetWidth && b.textContent.trim().startsWith('${w}'))`;
      if (!await ev(`!!(${foot('Wrist settings')})`)) await clickSel(foot('More'));
      await clickSel(foot('Wrist settings'));
      await until(`document.querySelector('.w3-wrist .w3-save')?.offsetWidth`, 'Wrist settings open');
    };
    const pressBtn = async (aria) => {
      const p = await ev(`(() => { const e = [...document.querySelectorAll('.w3-wrist button')].find(b => !b.hidden && b.offsetWidth > 0 && b.getAttribute('aria-label') === ${JSON.stringify(aria)}); if (!e) return null; e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      if (!p) throw new Error(`button not found or hidden: ${aria}`);
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
      await lib.sleep(300);
      await until(`!document.getElementById('dialStage').dataset.ld`, `idle after ${aria}`);
      await page.frames(3, 60);
    };
    const readArm = () => ev(`(() => {
      const on = (g) => { const b = document.querySelector('.w3-wrist [role="group"][aria-label="' + g + '"] button[aria-pressed="true"]'); return b ? b.getAttribute('aria-label').replace(/^.*?: /, '') : ''; };
      const line = (g) => { const e = document.querySelector('.w3-wrist [role="group"][aria-label="' + g + '"]'); return [...e.querySelectorAll('[role="status"] *')].filter(x => !x.classList.contains('w3-not')).map(x => x.textContent.trim()).join() || e.querySelector('[role="status"]')?.textContent.trim() || ''; };
      const s = document.querySelector('.w3-wrist input[type=range]');
      const save = document.querySelector('.w3-wrist .w3-save');
      const btns = [...save.querySelectorAll('button')].filter(b => !b.hidden).map(b => [b.textContent.trim(), b.getAttribute('aria-label')]);
      return {
        arm: on('Arm'), size: line('Wrist size'), sleeve: on('Sleeve'), color: on('Color'), cuff: line('Cuff'), cuffSet: on('Cuff'),      // what is said of the cuff depends on the watch ("Stops at the case"); how it is set does not
        skin: on('Skin tone'), hair: Number(s.value), ring: on('Wedding band'), wear: on('Band wear'),
        stateTop: save.querySelector('.w3-name b').textContent.trim(),
        stateNow: save.querySelector('.w3-name .w3-now').textContent.trim(),
        buttons: btns,
      };
    })()`);
    const armSig = (a) => JSON.stringify([a.arm, a.size, a.sleeve, a.color, a.cuffSet, a.skin, a.hair, a.ring, a.wear]);
    const copyLink = () => ev(`(() => {
      let got = '';
      const orig = navigator.clipboard && navigator.clipboard.writeText;
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { got = t; return Promise.resolve(); } } });
      const b = document.getElementById('dialCopy'), stop = (e) => e.stopPropagation();
      b.addEventListener('click', stop); b.click(); b.removeEventListener('click', stop);
      if (orig) Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: orig } });
      return got;
    })()`);
    const urlArmParams = () => ev(`(() => {
      const q = new URLSearchParams(location.search), out = { wrist: q.get('wrist') };
      for (const k of ${JSON.stringify(ARM_URL_KEYS)}) if (q.get(k) !== null) out[k] = q.get(k);
      return out;
    })()`);

    await page.goto(base + '?wrist=0');
    await clearStorage();

    // 1. No storage -> random arm, different across loads, not in address, not in storage, same across watches in one load
    const seen = new Set();
    let firstArm = null;
    for (let i = 0; i < 4; i++) {
      await open(WATCH, 'wrist=1');
      await openSettings();
      const a = await readArm();
      if (i === 0) {
        firstArm = a;
        same('no storage: state says Random arm', a.stateNow, 'Random arm');
        same('no storage: address stays wrist=1 with no arm params', await urlArmParams(), { wrist: '1' });
        same('no storage: localStorage has no arm keys', await armStorage(), {});
        // Copy link includes full arm on screen
        const link = await copyLink();
        const lq = new URL(link).searchParams;
        check(Number(lq.get('wrist')) > 1 && !!lq.get('skin') && !!lq.get('ring') && !!lq.get('shirt'), 'Copy link writes the random arm on screen into the link', link);
        // Stepping to next watch in same visit keeps the exact same arm
        await ev(`document.querySelector('.r-pick [aria-label^="Next"]').click()`);
        await until(`!location.pathname.includes('${WATCH}') && document.getElementById('dialStage').classList.contains('full') && !document.getElementById('dialStage').classList.contains('loading')`, 'next watch loaded');
        await page.frames(3, 60);
        const onNext = await readArm();
        same('stepping to next watch in one visit keeps the same random arm', armSig(onNext), armSig(a));
        // New random arm draws another immediately without storing
        await openSettings();
        await pressBtn('New random arm');
        const rerolled = await readArm();
        check(armSig(rerolled) !== armSig(a), 'New random arm draws a different arm immediately');
        same('New random arm writes nothing to localStorage', await armStorage(), {});
        same('New random arm keeps address at wrist=1', await urlArmParams(), { wrist: '1' });
      }
      seen.add(armSig(a));
    }
    check(seen.size >= 2, `no storage gives different arms across reloads (${seen.size} distinct in 4 loads)`);

    // 2. Configure an arm, verify unsaved before Save, then Save and reload on same & different watch
    await open(WATCH, 'wrist=1');
    await openSettings();
    await pressBtn('Arm: Feminine');
    await pressBtn('Larger wrist');
    await pressBtn('Sleeve: Dress shirt');
    await pressBtn('Color: Light blue');
    await pressBtn('Cuff: Half over it');
    await pressBtn('Skin tone: Tan');
    await pressBtn('Wedding band: Rose gold');
    await pressBtn('Wedding band: Worn');
    await ev(`(() => { const s = document.querySelector('.w3-wrist input[type=range]'); s.value = '15'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await page.frames(3, 60);
    const configured = await readArm();
    same('before pressing Save, localStorage still has no arm keys', await armStorage(), {});
    same('before pressing Save, address still has no arm params', await urlArmParams(), { wrist: '1' });
    await pressBtn('Save this arm');
    const afterSave = await readArm();
    same('after Save: state says Your saved arm', afterSave.stateNow, 'Your saved arm');
    check(afterSave.buttons.some(([t]) => t === 'Forget saved arm'), 'after Save: Forget saved arm control is shown', JSON.stringify(afterSave.buttons));
    same('after Save: address still stays wrist=1', await urlArmParams(), { wrist: '1' });

    await open(WATCH, 'wrist=1');
    await openSettings();
    const afterReload = await readArm();
    same('Save then reload gives the exact saved arm', armSig(afterReload), armSig(configured));
    same('after reload: state says Your saved arm', afterReload.stateNow, 'Your saved arm');

    await open(OTHER, 'wrist=1');
    await openSettings();
    const onOther = await readArm();
    same('saved arm loads on another watch too', [onOther.arm, onOther.size, onOther.sleeve, onOther.color, onOther.skin, onOther.hair, onOther.ring, onOther.wear], [configured.arm, configured.size, configured.sleeve, configured.color, configured.skin, configured.hair, configured.ring, configured.wear]);

    // 3. Change without Save applies for the visit, offers Save changes, and is gone after reload
    await open(WATCH, 'wrist=1');
    await openSettings();
    await pressBtn('Skin tone: Deep brown');
    await pressBtn('Sleeve: Fleece');
    const edited = await readArm();
    same('unsaved change applies for the visit', [edited.skin, edited.sleeve], ['Deep brown', 'Fleece']);
    same('unsaved change shows Unsaved state', edited.stateNow, 'Unsaved');
    check(edited.buttons.some(([t]) => t === 'Save changes'), 'unsaved change offers Save changes', JSON.stringify(edited.buttons));
    same('unsaved change does not write arm params to address', await urlArmParams(), { wrist: '1' });
    await open(WATCH, 'wrist=1');
    await openSettings();
    const afterUnsavedReload = await readArm();
    same('a change without Save is gone after reload', armSig(afterUnsavedReload), armSig(configured));

    // 4. Save changes persists
    await pressBtn('Skin tone: Brown');
    await pressBtn('Save changes to your arm');
    await open(WATCH, 'wrist=1');
    await openSettings();
    const afterSaveChanges = await readArm();
    same('Save changes persists after reload', afterSaveChanges.skin, 'Brown');
    const savedBeforeLink = await armStorage();

    // 5. An address with arm settings wins and saves nothing (and preserves visitor's saved arm)
    await open(OTHER, 'wrist=180&skin=2&ring=black&wear=worn&shirt=suit&cloth=pinstripe&cuff=back&hair=60');
    await openSettings();
    const fromLink = await readArm();
    same('address with arm settings wins', [fromLink.arm, fromLink.size, fromLink.skin, fromLink.ring, fromLink.wear, fromLink.sleeve, fromLink.color, fromLink.cuff, fromLink.hair], ['Masculine', '7.1 in · 18.0 cm', 'Fair', 'Black', 'Worn', 'Suit jacket', 'Navy pinstripe', 'Pushed back', 60]);
    same('address with arm settings says From link / Not saved', [fromLink.stateTop, fromLink.stateNow], ['From link', 'Not saved']);
    same('address with arm settings leaves saved arm in storage untouched', await armStorage(), savedBeforeLink);
    await open(WATCH, 'wrist=1');
    await openSettings();
    same('after visiting a link, visitor still gets their saved arm on ?wrist=1', (await readArm()).skin, 'Brown');

    // 6. Seeded addresses stay steady and save nothing
    await open(WATCH, 'wrist=1&seed=usual'); await openSettings();
    const u1 = await readArm();
    await open(WATCH, 'wrist=1&seed=usual'); await openSettings();
    const u2 = await readArm();
    same('&seed=usual is steady across loads', armSig(u1), armSig(u2));
    same('&seed=usual gives default masculine arm', [u1.arm, u1.size, u1.sleeve, u1.color, u1.hair], ['Masculine', '7.6 in · 19.3 cm', 'Short sleeve', 'Heather gray', 30]);
    await open(WATCH, 'wrist=1&seed=17'); await openSettings();
    const s1 = await readArm();
    await open(WATCH, 'wrist=1&seed=17'); await openSettings();
    const s2 = await readArm();
    same('&seed=17 is steady across loads', armSig(s1), armSig(s2));
    same('seeded visits leave saved arm untouched', await armStorage(), savedBeforeLink);

    // 7. Forget saved arm clears arm keys (keeping scene) and gives random again
    await ev(`localStorage.setItem('wbm-wrist-scene', 'beach')`);
    await open(WATCH, 'wrist=1');
    await openSettings();
    await pressBtn('Forget saved arm');
    same('after Forget: state says Random arm', (await readArm()).stateNow, 'Random arm');
    same('after Forget: arm keys removed from localStorage', await armStorage(), {});
    same('after Forget: remembered scene is kept', await ev(`localStorage.getItem('wbm-wrist-scene')`), 'beach');
    const afterForget = new Set();
    for (let i = 0; i < 4; i++) {
      await open(WATCH, 'wrist=1'); await openSettings();
      afterForget.add(armSig(await readArm()));
    }
    check(afterForget.size >= 2, `Forget returns to random arms on reload (${afterForget.size} distinct in 4 loads)`);

    // 8. Legacy stored keys carried over as saved arm
    await clearStorage();
    await ev(`(() => {
      localStorage.setItem('wbm-wrist-mm', '175');
      localStorage.setItem('wbm-wrist-skin', '3');
      localStorage.setItem('wbm-wrist-shirt', 'polo');
      localStorage.setItem('wbm-wrist-sleeve', 'long');
      localStorage.setItem('wbm-wrist-ring', 'white');
      localStorage.setItem('wbm-wrist-hair', '50');
    })()`);
    await open(WATCH, 'wrist=1');
    await openSettings();
    const legacy1 = await readArm();
    same('legacy stored keys carried over as saved arm', [legacy1.stateNow, legacy1.arm, legacy1.size, legacy1.skin, legacy1.sleeve, legacy1.color, legacy1.cuff, legacy1.ring, legacy1.wear, legacy1.hair], ['Your saved arm', 'Masculine', '6.9 in · 17.5 cm', 'Medium', 'Long sleeve', 'Bottle green polo', 'Pushed back', 'White gold', 'New', 50]);

    await clearStorage();
    await ev(`localStorage.setItem('wbm-wrist-mm-f', '145')`);
    await open(WATCH, 'wrist=1');
    await openSettings();
    const legacy2 = await readArm();
    same('legacy wbm-wrist-mm-f alone carried over as saved feminine arm', [legacy2.stateNow, legacy2.arm, legacy2.size], ['Your saved arm', 'Feminine', '5.7 in · 14.5 cm']);

    // 8b. light=real in the address survives Save, Save changes, New random, Forget, unpinning a link, Copy link and Back to watch
    await clearStorage();
    const urlLight = () => ev(`new URLSearchParams(location.search).get('light')`);
    await open(WATCH, 'wrist=1&light=real');
    await openSettings();
    same('light=real survives opening wrist view', await urlLight(), 'real');
    same('light=real is carried into Copy link', new URL(await copyLink()).searchParams.get('light'), 'real');
    await pressBtn('Save this arm');
    same('light=real survives Save this arm', await urlLight(), 'real');
    const diffTone = await ev(`document.querySelector('.w3-wrist [aria-label="Skin tone"] button[aria-pressed="false"]').getAttribute('aria-label')`);
    await pressBtn(diffTone);
    await pressBtn('Save changes to your arm');
    same('light=real survives Save changes', await urlLight(), 'real');
    await pressBtn('New random arm');
    same('light=real survives New random arm', await urlLight(), 'real');
    await pressBtn('Forget saved arm');
    same('light=real survives Forget saved arm', await urlLight(), 'real');
    await open(WATCH, 'wrist=180&skin=2&light=real');
    await openSettings();
    await pressBtn('New random arm');
    same('light=real survives unpinning a linked arm via New random', [await urlLight(), await urlArmParams()], ['real', { wrist: '1' }]);
    // Leave wrist view -> watch-only keeps light=real and marks Real room in Scene > Light
    await ev(`[...document.querySelectorAll('.r-low button')].find(b => b.offsetWidth && b.textContent.trim().startsWith('Back to watch')).click()`);
    await until(`document.documentElement.dataset.worn === 'no'`, 'back to watch-only');
    await page.frames(3, 60);
    same('light=real survives Back to watch', await urlLight(), 'real');
    await ev(`document.querySelector('.r-low [data-id="scene"]').click()`);
    await until(`!document.getElementById('roomScene').hidden`, 'Scene menu open');
    const realMarked = await ev(`[...document.querySelectorAll('#roomScene [aria-pressed="true"]')].some(b => /Real room/i.test(b.textContent))`);
    check(realMarked, 'watch-only Scene > Light still marks Real room after returning from wrist');

    // 12. The limits of the draw. In the page, so that it is the site's own module; the published site is bundled and has
    // no such file, and there the repository's copy is asked here instead.
    let limits;
    if ((await fetch(`${base}watch3d/kit/wrist-look.js`)).ok) {
      await open(WATCH, 'wrist=1&seed=usual');
      limits = await ev(`(async () => (${drawLimits})(await import('${base}watch3d/kit/wrist-look.js')))()`);
    } else {
      console.log("note: the site serves no wrist-look.js, so the draws are checked on the repository's copy");
      limits = drawLimits(await import(new URL('../site/watch3d/kit/wrist-look.js', import.meta.url).href));
    }
    check(limits.bad.length === 0, '1500 seeded draws stay inside the table', JSON.stringify(limits.bad.slice(0, 5)));
    for (const k of ['m', 'f']) {
      const a = limits.arms[k];
      check(a.inSliders, `${k}: the table lies within what the controls offer`, JSON.stringify(a.table));
      check(a.middle > 0.45, `${k}: wrist sizes are weighted to the middle third`, String(a.middle));
      check(a.mm[0] <= a.table.mm[0] + 2 && a.mm[1] >= a.table.mm[1] - 2, `${k}: draws reach both ends of the wrist range`, JSON.stringify(a.mm));
    }
    check(limits.arms.f.hair < limits.usualHair && ['Very light', 'Light'].includes(limits.arms.f.said), 'the feminine draw never has more than light hair, under the usual amount', JSON.stringify(limits.arms.f));

    // 13. Hand-set values outside the draw's limits
    const setHair = async (n) => { await ev(`(() => { const s = document.querySelector('.w3-wrist input[type=range]'); s.value = '${n}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`); await page.frames(3, 60); };
    await clearStorage();
    await open(WATCH, 'wrist=200&arm=f&hair=90');
    await openSettings();
    const far = await readArm();
    same('an address outside the limits applies as written', [far.arm, far.size, far.hair], ['Feminine', '7.9 in · 20.0 cm', 90]);
    await pressBtn('Save this arm');
    await open(WATCH, 'wrist=1');
    await openSettings();
    const kept = await readArm();
    same('and saves as written', [kept.stateNow, kept.arm, kept.size, kept.hair], ['Your saved arm', 'Feminine', '7.9 in · 20.0 cm', 90]);
    await clearStorage();
    await open(WATCH, 'wrist=1');
    await openSettings();
    await pressBtn('Arm: Feminine');
    await setHair(90);
    await pressBtn('Arm: Masculine');
    await pressBtn('Arm: Feminine');
    same('hair set by hand goes with the visitor to the other arm', (await readArm()).hair, 90);
    await pressBtn('Save this arm');
    await open(WATCH, 'wrist=1');
    await openSettings();
    same('hair set by hand outside the limits saves', [(await readArm()).arm, (await readArm()).hair], ['Feminine', 90]);

    // 14. Switching a random arm
    await clearStorage();
    let hairy = null;
    for (let i = 0; i < 20 && !hairy; i++) {
      await open(WATCH, 'wrist=1');
      await openSettings();
      const a = await readArm();
      if (a.arm === 'Masculine' && a.hair > limits.arms.f.table.hair[1]) hairy = a;
    }
    check(!!hairy, 'drew a masculine arm with more hair than the feminine limit');
    if (hairy) {
      await pressBtn('Arm: Feminine');
      same('switched to the feminine arm, the drawn hair comes down to its limit', (await readArm()).hair, limits.arms.f.table.hair[1]);
      await pressBtn('Arm: Masculine');
      same('and back again, it is as drawn', (await readArm()).hair, hairy.hair);
    }

    // 9. Phone layout audit across all states (390x844 and 360x640)
    await clearStorage();
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
      await open(WATCH, 'wrist=1&seed=usual&shirt=fleece');
      await openSettings();
      const auditBox = () => ev(`(() => {
        const p = document.querySelector('.w3-wrist'), b = p.getBoundingClientRect();
        const btns = [...p.querySelectorAll('.w3-choice button, .w3-choice input')].filter(e => !e.hidden && e.offsetWidth);
        const low = btns.filter(e => e.getBoundingClientRect().height < 44).map(e => e.getAttribute('aria-label'));
        const cut = btns.filter(e => e.tagName === 'BUTTON' && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2)).map(e => e.textContent.trim());
        return { high: Math.round(b.height), all: p.scrollHeight <= p.clientHeight + 1, inside: b.left >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1, low, cut };
      })()`);
      // From link
      const bLink = await auditBox();
      same(`${w}x${h} layout (from link)`, { ...bLink, high: bLink.high <= MOST }, { high: true, all: true, inside: true, low: [], cut: [] });
      // Saved
      await pressBtn('Save this arm');
      const bSaved = await auditBox();
      same(`${w}x${h} layout (saved)`, { ...bSaved, high: bSaved.high <= MOST }, { high: true, all: true, inside: true, low: [], cut: [] });
      // Unsaved changes (3 buttons!)
      await pressBtn('Skin tone: Medium');
      const bEdited = await auditBox();
      same(`${w}x${h} layout (unsaved changes)`, { ...bEdited, high: bEdited.high <= MOST }, { high: true, all: true, inside: true, low: [], cut: [] });
      // Random (after Forget)
      await pressBtn('Forget saved arm');
      const bRand = await auditBox();
      same(`${w}x${h} layout (random)`, { ...bRand, high: bRand.high <= MOST }, { high: true, all: true, inside: true, low: [], cut: [] });
    }

    for (const m of page.messages) if (m.kind !== 'warning') check(false, 'no page errors (normal storage)', m.text.slice(0, 200));
  });

  // 10. Blocked storage: separate browser page where localStorage throws SecurityError
  await lib.withPage({ width: 1440, height: 900 }, async (page) => {
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `(() => {
        const deny = () => { throw new DOMException('Storage blocked', 'SecurityError'); };
        Object.defineProperty(window, 'localStorage', { configurable: true, get: deny });
      })();`,
    });
    const ev = (x) => page.evaluate(x);
    await page.goto(`${base}watch/${WATCH}/?wrist=1&tour=0&${TIME}`);   // the tour's seen mark can't be kept either
    const s = await page.waitForWatch();
    check(s.ready, 'blocked storage: watch on wrist still loads cleanly', s.why || '');
    for (const t = Date.now(); Date.now() - t < 30000; await lib.sleep(60)) if (await ev(`!!document.querySelector('.w3-wrist .w3-save')`)) break;
    await page.frames(3, 60);
    // Open Wrist settings and press Save this arm
    await ev(`(() => { const b = [...document.querySelectorAll('.r-low button')].find(x => x.offsetWidth && x.textContent.trim().startsWith('Wrist settings')); if (b) b.click(); })()`);
    await page.frames(2, 60);
    const before = await ev(`document.querySelector('.w3-wrist .w3-save .w3-now').textContent.trim()`);
    same('blocked storage: starts with Random arm', before, 'Random arm');
    await ev(`document.querySelector('.w3-wrist .w3-save-main').click()`);
    await page.frames(2, 60);
    const after = await ev(`({ now: document.querySelector('.w3-wrist .w3-save .w3-now').textContent.trim(), btn: document.querySelector('.w3-wrist .w3-save-main').textContent.trim() })`);
    same('blocked storage: Save control says Could not save', after, { now: 'Could not save', btn: 'Could not save' });
    const errs = page.messages.filter((m) => m.kind !== 'warning');
    check(errs.length === 0, 'blocked storage: no console or uncaught errors', errs.map((m) => m.text).join('; '));
  });

  console.log(`${checked} checks run`);
  return lib.finish(reasons);
});
