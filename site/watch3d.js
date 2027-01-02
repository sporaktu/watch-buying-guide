// The 3D watches: the masthead opens on one, chosen at random on each load from the faces that have one (WATCHES), in
// place of the flat dial; the reader can turn it. The models are in site/watch3d/ (three.js, the shared kit, and one
// folder per watch); only the chosen watch's folder is fetched. This file owns the mode's controls (the watch list, the
// view list, the quiet Flat dials button that leaves for the flat faces, and the 3D watch button that comes back), which
// watch belongs to which face, and when the model's frame loop runs. The page stays on a flat face when the address
// names one (?dial= without ?full=1), when the reader has pinned a face with no watch, with ?gl=0, and when the browser
// has no WebGL 2; a pinned face with a watch opens that watch. Opening by itself on arrival writes nothing to the
// address or the visit's storage, so each load chooses again; after a failure the flat face stays, with the reason.
// Pressing 3D watch on a face with a watch opens its watch; on any other face, the last watch shown (or one at random).
// Choosing another face with a watch while the mode is on shows that watch instead; choosing a face without one leaves
// the mode. One watch is held at a time: the built one is kept, so going back to the same face is instant, and another
// watch replaces it. Once the reader has done something, the mode is in the page address (?full=1 with ?dial=, and
// ?view= for any view but the three-quarter one), kept up to date as the reader goes in and out and changes view, so a
// link can open that watch.
// When a watch cannot be shown, the caption says why in plain words with a short code (WHY, below), a button under it
// tries again, and the console and the stage's data-watch3d-fail attribute have the detail. That is so on arrival too.
// Each time a watch is shown, its report (see the stage's comment: triangles, draw calls, warnings and the watch's own
// entries) is written as JSON into the stage's data-watch3d-report attribute, for tools/watch3d-shots.sh and anyone
// checking a watch without a console. Always, not only under ?debug, so a check loads exactly the address a reader
// would; it is a few hundred bytes. It is removed when the stage is thrown away after a failure.
(() => {
  'use strict';
  // Face name (as dials.js has it) to its watch: id, its folder under site/watch3d/watches/; name, the real watch's, and
  // fullName, the same with what a lower-quality render is marked with; listName, what its line in the lists says; and
  // line, the id of the watch that line belongs to: another one for a size of a family, which the lists have once. The
  // list itself is in watches.js, which dials.js reads too.
  const WATCHES = Object.fromEntries((window.WBMWatches || []).map(w => [w.face, { id: w.id, name: w.name, fullName: w.fullName || w.name, listName: w.listName || w.name, line: w.line || w.id, family: w.family || null, note: w.note || '', lowQuality: !!w.lowQuality, random: w.random !== false, listed: w.listed !== false }]));
  const FAMILIES = window.WBMFamilies || [];
  const idOf = face => WATCHES[face] ? WATCHES[face].id : undefined;
  const faceOf = id => Object.keys(WATCHES).find(f => WATCHES[f].id === id);
  const nameOf = id => { const f = faceOf(id); return f ? WATCHES[f].name : '3D watch'; };
  const FACES = Object.keys(WATCHES);
  const IDS = FACES.map(f => WATCHES[f].id);
  // The faces the watch lists have. The rest are builds kept for the Benchmarks page (watches.js): they open from their own
  // addresses, and a list has one only while it is the watch showing.
  const LISTED = FACES.some(f => WATCHES[f].listed) ? FACES.filter(f => WATCHES[f].listed) : FACES;
  const lineOf = face => WATCHES[face] && faceOf(WATCHES[face].line) || face;   // the face whose line in the lists stands for it
  const listedWith = face => WATCHES[face] && !LISTED.includes(lineOf(face)) ? [...LISTED, face] : LISTED;
  const sizesOf = face => (FAMILIES.find(f => f.id === WATCHES[face].family) || { sizes: [] }).sizes;
  // For dials.js, which shows these faces' flat dials from the watches' own models (watch3d/flat.js).
  window.WBMWatchIds = Object.fromEntries(FACES.map(f => [f, WATCHES[f].id]));
  // The random choice leaves out lower-quality renders (random: false in watches.js); they open only when chosen by name.
  const RANDOM = FACES.filter(f => WATCHES[f].random).length ? FACES.filter(f => WATCHES[f].random) : FACES;
  // not: the face showing, which is never chosen again, nor another size of the same watch.
  const anyFace = not => { const from = RANDOM.filter(f => not === undefined || lineOf(f) !== lineOf(not)), all = from.length ? from : RANDOM; return all[Math.floor(Math.random() * all.length)]; };
  window.WBMRandomFace = anyFace;   // for tools/random-pick-check.mjs
  // Why a 3D watch could not be shown: the words after "could not be shown on this device:", by the code the reader can read
  // back. The stage puts the code on the errors it can tell apart (err.code3d); reasonOf() works out the rest.
  const FAILED = 'The 3D watch could not be shown on this device';
  const WHY = {
    W1: 'the browser wouldn’t start 3D graphics',
    W2: 'the device shut down the 3D graphics while the watch was loading, most likely because it ran out of memory',
    W3: 'graphics memory ran out',
    W4: 'the device shut down the 3D graphics while the watch was showing, most likely because it ran out of memory',
    W5: 'part of the watch didn’t download',
    W6: 'something went wrong while the watch was loading',
    W7: 'something went wrong while the watch was showing',
    W8: 'the site was updated while this page was open',
  };
  const $ = id => document.getElementById(id);
  const stage = $('dialStage'), btn = $('dialFull'), view = $('dialView');
  const cap = $('dialName'), wait = $('dialWait'), sayEl = $('dialSay'), dials = window.WBMDials;
  const picker = $('dialWatch'), flat = $('dialFlat'), copyBtn = $('dialCopy'), flatCtl = [$('dialPick'), $('dialPin'), $('dialRandom')];
  if (!stage || !btn || !view || !cap || !wait || !sayEl || !dials || !picker || !flat
    || flatCtl.some(el => !el) || !FACES.length) return;   // the button stays hidden
  // What a screen reader is told. #dialWait is only the visible label: it is not in the accessibility tree while it is
  // empty, so it cannot be the live region; #dialSay is, always, and is not shown.
  const say = text => { if (comparing && comparing.say) comparing.say(text); else sayEl.textContent = text; };
  // The strap list, for a watch that offers more than one strap (its about.straps); hidden for the others.
  const strapSel = $('dialStrap');
  // The Configure button, for a watch sold in many versions (its about.options), and the picker it opens beside the watch
  // (watch3d/kit/picker.js; under the watch on a phone). Made here, not in the page, as only such a watch needs them.
  const optBtn = document.createElement('button');
  optBtn.type = 'button'; optBtn.id = 'dialOpts'; optBtn.textContent = 'Configure watch'; optBtn.hidden = true;
  optBtn.setAttribute('aria-expanded', 'false');
  // Each list of the 3D watch has its name over the value it shows (.w3-field in style.css, which hides it with its list).
  const named = (name, list) => {
    const f = document.createElement('label'), n = document.createElement('span');
    f.className = 'w3-field'; n.textContent = name;
    list.replaceWith(f); f.append(n, list);
    return f;
  };
  // How many watches and versions there are, at the other end of the Watch list's name; empty until the prices are here.
  const tally = document.createElement('span'); tally.id = 'dialCount'; tally.className = 'w3-count';
  const countWords = () => (prices() ? prices().count(window.WBMWatches || []) : '');
  named('Watch', picker).append(tally);
  // The list proper (js/watch-list.js), which stands in for the menu once it has loaded, here and in full screen.
  let listFace = { sync() {}, close() {} };
  let coolFilterAsked = false, steelFilterAsked = false;
  const readListFilters = q => {
    coolFilterAsked = !!(q && q.get('cool') === '1');
    steelFilterAsked = !!(q && q.get('steel') === '904l');
  };
  const listFilters = {
    get: () => ({ cool: coolFilterAsked, steel: steelFilterAsked }),
    set: ({ cool, steel }) => {
      coolFilterAsked = !!cool; steelFilterAsked = !!steel;
      act();
      if (on) mark(false);
      else dials.address({ cool: coolFilterAsked ? '1' : null, steel: steelFilterAsked ? '904l' : null });
    },
  };
  const listKit = import('./js/watch-list.js'), rowOf = id => window.WBMRow(id);
  listKit.then(m => { listFace = m.dressSelect(picker, { row: f => rowOf(WATCHES[f].id), count: countWords, beside: () => stage, filters: listFilters }); })
    .catch(err => console.warn('The watch list stays a plain menu.', err));
  // On a wide window the page is one dark room (js/room.js, room.css), which draws the name, the prices and the controls from what
  // is known here. Made at the end of this file; null until its file is here, and off on a smaller window.
  let room = null;
  const inRoom = () => !!room && room.on, tellRoom = () => { if (room) room.sync(); };
  if (strapSel) named('Strap', strapSel);
  named('View', view).after(optBtn);
  // The prices (js/watch-prices.js, which main.js starts once the page has loaded): none until the wbm-prices event.
  const prices = () => window.WBMPrices || null;
  const allOf = id => { const f = faceOf(id), ids = f ? sizesOf(f).map(s => s.watch) : []; return ids.length ? ids : [id]; };   // the watches a line stands for: a family's sizes
  const listNameOf = id => { const f = faceOf(id), name = f ? WATCHES[f].listName : id; return prices() ? prices().listName(allOf(id), name) : name; };
  // What the watch costs, under its caption: the list price of what it wears, then what it trades for. Made here, not in
  // the page, like the Configure button. Links are to where each figure was read.
  const cost = document.createElement('div');
  cost.id = 'dialPrice'; cost.className = 'dial-price'; cost.hidden = true;
  const steelLine = document.createElement('p');
  steelLine.id = 'dialSteel'; steelLine.className = 'dial-steel'; steelLine.hidden = true;
  cap.after(steelLine, cost);
  const bit = (tag, ...kids) => { const e = document.createElement(tag); e.append(...kids.filter(Boolean)); return e; };
  const from = (source, url) => {
    if (!url) return source;
    const a = bit('a', source); a.href = url; a.target = '_blank'; a.rel = 'noopener';
    return a;
  };
  let wanted = null;   // { id, ref } or { id, strap }: the model or strap on its way to the watch, from the stage's onWant
  /** What the watch showing wears, or is about to, as the prices name it; another watch, or a flat dial, is as it comes, and a made-up version is that from the start, so that no price shows while it loads. */
  const wornBy = id => (on && handle && !pending && handle.about && handle.about.id === id ? { ref: handle.options && handle.model, strap: handle.about.straps && handle.strap, ...(wanted && wanted.id === id ? wanted : null) } : refAsked && refAsked.id === id && madeUp(refAsked.ref) ? { ref: refAsked.ref } : {});
  // Called whenever the watch, its model or its strap changes, and when the prices arrive.
  function priced() {
    tellRoom();
    const id = idOf(dials.current()), P = prices(), worn = id ? wornBy(id) : {}, d = P && id && P.details(id, worn, allOf(id));
    const st = steelNow();
    steelLine.hidden = !st;
    if (st) steelLine.replaceChildren(bit('span', st.word), ' ', st.detail), steelLine.firstChild.className = 'tag st';
    cost.hidden = !d;
    if (!d) return;
    const U = window.WBMUsd;
    const dec = (text) => (U ? U.decorateNodes(text) : [text]);
    const main = bit('p', bit('b', ...dec(d.price)), ' ' + d.about, d.source && ', ', d.source && from(d.source, d.url), '.', ...(d.note ? [' ', ...(U ? U.nodes(d.note) : [d.note])] : []), ...(d.more ? [' ', ...dec(d.more)] : []));
    const m = P.market(id, worn), sum = window.WBMPay && window.WBMPay.payNode(d.entry);
    cost.replaceChildren(main, ...(sum ? [sum] : []), ...(m ? [
      ...m.lines.map(l => bit('p', bit('span', l.name), ' ', ...dec(l.text), l.source && ', ', l.source && from(l.source, l.url), l.end)),
      bit('p', bit('small', m.lines.length ? `Market prices are ${m.for ? `for ${m.for}. They’re ` : ''}approximate, and they move.` : `Grey market and used: ${m.for}.`)),
    ] : []), ...(d.rateNote ? [bit('p', bit('small', d.rateNote))] : []));
  }
  document.addEventListener('wbm-prices', () => {
    fillPicker(); priced(); tally.textContent = countWords();
    if (optPicker) optPicker.priced();
  });
  let kit = null, optPicker = null;   // the stage's module, once it has loaded, and the picker, once it was needed

  let on = false;         // what the reader last asked for
  let want = null;        // the id of the watch the reader last asked for
  let handle = null;      // the stage, kept once it has been made, and the watch it holds
  let building = null;    // the promise of the stage, while the files load and the first watch builds
  let pending = null;     // the id of the watch the stage is switching to, while it builds
  let ticket = 0;         // the latest switch, so an overtaken one is ignored
  let inView = true;      // the stage is on screen
  let base = '';          // the dial's own caption, to put back
  let camAsked = null;    // the address's ?cam= on arrival, for the first watch built; used once
  let strapAsked = null;  // the address's ?strap= on arrival, for the first watch built, until another watch is asked for
  let strapFor = null;    // watch id that strapAsked (or default strap on popstate) applies to
  let refAsked = null;    // { id, ref }: the address's ?ref= on arrival, Back or Forward, and its watch, until that shows
  // The comparison this wrist view was opened from, or null. Carries the return address (?back=), cell index, and snapshot.
  let fromCmp = null;
  const CMP_STORE = 'wbm-cmp-back';
  const cmpStore = () => { try { return JSON.parse(sessionStorage.getItem(CMP_STORE) || '{}') || {}; } catch (e) { return {}; } };
  function saveCmp(id, patch) {
    if (!id) return;
    try {
      const all = cmpStore();
      all[id] = { ...(all[id] || {}), ...patch, t: Date.now() };
      const keys = Object.keys(all);
      if (keys.length > 10) for (const k of keys.sort((a, b) => (all[a].t || 0) - (all[b].t || 0)).slice(0, keys.length - 10)) delete all[k];
      sessionStorage.setItem(CMP_STORE, JSON.stringify(all));
    } catch (e) {}
  }
  const loadCmp = id => (id ? cmpStore()[id] || null : null);
  const CMP_VIEWS = { hero: { up: 'y', az: 24.6, el: 24.2 }, front: { up: 'y', az: 0, el: 0 }, side9: { up: 'z', az: -90, el: 0 }, side3: { up: 'z', az: 90, el: 0 }, from12: { up: 'z', az: 180, el: 0 }, from6: { up: 'z', az: 0, el: 0 }, back: { up: 'y', az: 180, el: 0 } };
  const numStr = (n, d) => String(+Number(n).toFixed(d));
  function encodePoses(snap, bands) {
    if (!snap || !Array.isArray(snap.seats) || !snap.seats.length) return '';
    const homeZ = bands === false ? 4 : -17;
    const list = snap.linked || snap.mode === 'overlay' ? snap.seats.slice(0, 1) : snap.seats;
    const isDefault = (st) => {
      const p = st.pose, v = CMP_VIEWS[st.view || 'hero'];
      if (!p || !v) return false;
      const az = ((p.az - v.az + 540) % 360) - 180;
      return p.up === v.up && Math.abs(az) < 0.2 && Math.abs(p.el - v.el) < 0.2 && Math.abs(p.zoom - 1) < 0.01
        && Math.abs(p.at[0]) < 0.05 && Math.abs(p.at[1]) < 0.05 && Math.abs(p.at[2] - homeZ) < 0.05;
    };
    if (list.every(isDefault)) return '';
    return list.map((st) => {
      const p = st.pose, at = p.at || [0, 0, homeZ];
      const panned = Math.abs(at[0]) >= 0.05 || Math.abs(at[1]) >= 0.05 || Math.abs(at[2] - homeZ) >= 0.05;
      const parts = [p.up, numStr(p.az, 1), numStr(p.el, 1), numStr(p.zoom, 2)];
      if (panned) parts.push(numStr(at[0], 1), numStr(at[1], 1), numStr(at[2], 1));
      return parts.join(',');
    }).join(';');
  }
  function buildBackQuery(query, index, snap, bands) {
    const parts = [query];
    if (index >= 0) parts.push(`at=${index}`);
    const pose = encodePoses(snap, bands);
    if (pose) parts.push(`pose=${pose}`);
    return parts.join('&');
  }
  function patchCompareQuery(query, index, id, choice) {
    if (!query || index < 0) return query;
    const q = new URLSearchParams(query), raw = q.get('compare');
    if (!raw) return query;
    const items = raw.split(',').map(t => t.trim()).filter(Boolean);
    if (index >= items.length) return query;
    items[index] = id + (choice ? `~${encodeURIComponent(choice)}` : '');
    const rest = [];
    for (const [k, v] of q) if (k !== 'compare') rest.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
    return `compare=${items.join(',')}${rest.length ? '&' + rest.join('&') : ''}`;
  }
  function readFromCmp(q, state, watchId) {
    if (!wristAsked) { fromCmp = null; return; }
    const raw = q && q.get('back');
    if (!raw) { fromCmp = null; return; }
    const bq = new URLSearchParams(raw), cmp = bq.get('compare');
    const kept = (cmp || '').split(',').map(t => t.trim()).filter(t => IDS.includes(t.split('~')[0]));
    if (!kept.length) { fromCmp = null; return; }
    const itemIds = kept.map(t => t.split('~')[0]);
    const atRaw = bq.get('at');
    const index = atRaw != null && /^\d+$/.test(atRaw) && +atRaw < itemIds.length ? +atRaw : itemIds.indexOf(watchId);
    const cleanParts = [`compare=${kept.join(',')}`];
    for (const [k, v] of bq) if (k !== 'compare' && k !== 'at') cleanParts.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
    const st = state && state.wbmFromCmp;
    const id = st && st.id ? st.id : null;
    const held = loadCmp(id);
    fromCmp = {
      id, index, pushed: !!(st && st.pushed), query: cleanParts.join('&'), back: raw,
      snap: (st && st.snap) || (held && held.snap) || null,
    };
  }
  /** Keeps the comparison cell in step when the reader changes reference, size or strap on the wrist. */
  function syncFromCmpCell(id) {
    if (!fromCmp || fromCmp.index < 0 || !id) return;
    const choice = refOf(id) || strapOf() || null;
    const nextQuery = patchCompareQuery(fromCmp.query, fromCmp.index, id, choice);
    if (nextQuery === fromCmp.query) return;
    fromCmp.query = nextQuery;
    fromCmp.back = patchCompareQuery(fromCmp.back, fromCmp.index, id, choice);
    if (fromCmp.id) saveCmp(fromCmp.id, { edit: { index: fromCmp.index, id, choice } });
  }
  // A made-up version (kit/options.js, reimagined) has an address of its own, watch/<id>/<its ref>/, so that a link to it has a preview that says so.
  const madeUp = ref => /^reimagined-/i.test(ref || '');
  const readRef = q => q && (q.get('ref') || q.get('model') || q.get('strap') || pathRef());   // model: a second name for it, read but never written; strap: a version named by the strap it had before the watch had options
  // Night (the stage's night view): ?night=1 on arrival, and kept in the address while the 3D watch shows. A number
  // from 2 to 99 is a level part way (per cent), for screenshots of the fade; it is not written back.
  let nightAsked = false;
  // On the wrist (the stage's wrist view): ?wrist=0 is the watch by itself, ?wrist=1 opens it worn, and a number of millimetres also sets the size of the
  // wrist (130 to 230); ?from=far, above, side, cuff, hand or handback is the camera stop. Kept in the address while the watch is worn.
  // ?arm=, ?skin=, ?hair=, ?ring=, ?wear= (worn), ?shirt=, ?cloth= and ?cuff= are which arm, its skin tone and hair, wedding band, sleeve, its cloth and how far
  // its cuff is pulled (kit/wrist-look.js); the stage says what they came to. Older addresses have a garment in ?shirt= and ?sleeve=.
  // (Not band=, which older addresses carry for the flat dial's bracelet, now gone.)
  const ARM_URL_KEYS = ['arm', 'skin', 'hair', 'ring', 'wear', 'shirt', 'sleeve', 'cloth', 'cuff'];
  // The rotor of an automatic movement: ?rotor=clear parks it out of the way of the balance, ?rotor=hidden takes it off (kit/stage.js, The rotor), and a
  // number of degrees is where it was turned to by hand. The first two hold for every watch of the visit that has one. Left out, it hangs free.
  let rotorAsked = null;
  const readRotor = q => { const r = q && q.get('rotor'); rotorAsked = r === 'clear' || r === 'hidden' ? r : /^\d{1,3}$/.test(r || '') && +r < 360 ? +r : null; };
  /** As the watch showing has it: without one it goes unsaid, and where it cannot be taken off it is parked. Before it is up, as asked. */
  function rotorOf(id) {
    if (!handle || pending || !handle.about || handle.about.id !== id) return rotorAsked;
    return handle.rotor && handle.rotor.way !== 'free' ? handle.rotor.way : null;
  }
  let wristAsked = false, wristStop = null, wristLook = {}, wristSeed = null, wristPinned = false, wristPinnedArm = {};
  let aloneSaid = false;   // the address said ?wrist=0, and goes on saying so
  const nonArmLook = w => ({ scene: w.scene, ...w.words });
  const lookOfWrist = w => ({ ...(w.arm === 'm' ? {} : { arm: w.arm }), skin: w.skin, ring: w.ring, ...(w.wear === 'worn' ? { wear: w.wear } : {}), scene: w.scene, shirt: w.shirt, ...(w.shirt === 'none' ? {} : { cloth: w.cloth }), ...(w.cuffed ? { cuff: w.cuff } : {}), ...w.words, ...(w.plainHair ? {} : { hair: w.hair }) });   // the first arm goes unsaid, and hair as it was before there was a choice
  const readWrist = q => {
    const n = q && Number(q.get('wrist')), from = q && q.get('from');
    wristAsked = n === 1 ? true : n > 1 ? n : false;
    aloneSaid = !!q && q.get('wrist') === '0';
    wristStop = wristAsked && ['far', 'above', 'side', 'cuff', 'hand', 'handback'].includes(from) ? from : null;
    wristSeed = q && q.get('seed') ? q.get('seed') : null;
    wristLook = {}; wristPinnedArm = {};
    if (wristAsked) for (const k of ['scene', 'lit', 'sun', 'bright', 'warm', ...ARM_URL_KEYS]) if (q.get(k)) wristLook[k] = q.get(k);
    if (wristSeed) wristLook.seed = wristSeed;
    if (wristAsked) for (const k of ARM_URL_KEYS) if (q.get(k)) wristPinnedArm[k] = q.get(k);
    wristPinned = !!(wristAsked && (wristAsked > 1 || wristSeed || Object.keys(wristPinnedArm).length));
    if (wristAsked && wristLook.lit === 'moon') { nightAsked = true; delete wristLook.lit; }   // on the wrist night is the full moon (NIGHT in kit/wrist-light.js), by either word
    if (wristAsked && nightAsked === true) wristLook.night = '1';
    if (wristAsked) for (const k of ['lit', 'sun', 'bright', 'warm']) wristLook[k] ||= 'usual';   // an address that says nothing of the light means the room's own
    if (wristAsked && wristLook.ring) wristLook.wear ||= 'new';   // and a band with no word of its wear is a new one
    if (wristAsked > 1 && !wristLook.arm) wristLook.arm = 'm';   // an address with a size and no arm was copied from the first one,
    if (wristAsked > 1 && !wristLook.shirt) wristLook.shirt = 'tee';   // and one with no shirt before there were any
    if (wristLook.shirt) { wristLook.usual = 'usual'; if (!wristLook.cuff) wristLook.cuff = 'back'; }   // a cuff was always pushed back before it could be moved
    if (wristAsked > 1 && !wristLook.hair) wristLook.hair = 'usual';
  };
  // The light by day is the stage's display case. ?light=classic asks for the studio's broad light instead, for the whole
  // visit to this page: there is no control for it, and the addresses written here keep it. (dials.js reads two or three
  // numbers from the same parameter, for the flat dial's lamp.) ?light=real is the real room, the Scene menu's other light. ?display=low leaves out the case's glare, for a weak
  // machine; any other ?display=, from links made while the case was a choice, does nothing.
  const lightAsked = (() => { try {
    const q = new URLSearchParams(location.search);
    return { classic: q.get('light') === 'classic', real: q.get('light') === 'real', low: q.get('display') === 'low' };
  } catch (e) { return { classic: false, real: false, low: false }; } })();
  const lightWord = () => lightAsked.classic ? 'classic' : lightAsked.real ? 'real' : null;   // what the address says of it: nothing for the jewel box
  const sharpAsked = (() => { try { return new URLSearchParams(location.search).get('look') === 'sharp'; } catch (e) { return false; } })();   // the sharper look (watch3d/kit/sharp.js)
  // The watch taken apart (watch3d/kit/apart.js), by itself only: ?parts=exploded, movement or table with wrist=0. It is the watch's it was asked for.
  let partsAsked = null, partsTurn = 0, partsOn = false;   // partsOn: the stage is at it
  const readParts = q => { const p = q && q.get('parts'); partsAsked = q && q.get('wrist') === '0' && ['exploded', 'movement', 'table'].includes(p) ? p : null; };
  try { readParts(new URLSearchParams(location.search)); } catch (e) { /* an old browser */ }
  const PARTS_LATE = 12000;   // ms until the page says that the parts are slow, if it is their files it waits for
  let partsClock = 0, partsNote = null, partsTries = 0;
  /** Brings the watch showing to what was asked. Until its parts are here the watch stays, with the loading dial small beside it. */
  async function sendParts() {
    const h = handle, mine = ++partsTurn;
    partsQuiet();
    if (!h.apart) partsAsked = null;
    const way = partsAsked;
    if (!partsOn && (h.parts ? h.parts.way : null) === way) return;
    partsOn = true; let done = false;
    if (way && !h.parts) { waiting('Loading the parts', 'page', true); stage.dataset.parts = 'coming'; partsClock = setTimeout(partsLate, PARTS_LATE, mine); }
    try { done = await h.setParts(way); } catch (err) { console.warn('The watch could not be taken apart.', err); }
    if (mine !== partsTurn) return;
    partsOn = false; partsQuiet();
    if (handle !== h || pending) return;   // another watch has the page's words now
    waiting('');
    if (done) partsTries = 0;
    else if (way && partsAsked === way) { partsAsked = null; partsSay('The parts did not load.', way); }
    writeReport(); mark();
  }
  /** Nothing is said of the parts any more. */
  function partsQuiet() { clearTimeout(partsClock); delete stage.dataset.parts; if (partsNote) partsNote.remove(); partsNote = null; }
  /** The reader has gone on to something else while the parts were on their way: they are not waited for. */
  function partsLeft() { partsAsked = null; partsTries = 0; partsQuiet(); if (!partsOn) return; partsTurn++; partsOn = false; if (waitFor && waitFor.by === 'page' && !pending) waiting(''); }
  /** They are slow. While they are being made, and not fetched, asking again would do nothing: it only says that it goes on. */
  function partsLate(mine) {
    if (mine !== partsTurn || !partsOn) return;
    waiting('Still loading the parts', 'page', true);
    if (handle && handle.files && handle.files.waiting) partsSay('The parts are slow to arrive.', partsAsked); else partsClock = setTimeout(partsLate, 1000, mine);
  }
  /** Said over the watch, with a button that asks again. A second time it loads the page again: a browser can keep a file's failure for as long as the page is open. */
  function partsSay(words, way) {
    if (partsNote) partsNote.remove();
    const note = partsNote = document.createElement('div'), line = document.createElement('p'), again = document.createElement('button'), whole = partsTries > 0;
    note.className = 'parts-note'; line.textContent = words; again.type = 'button'; again.textContent = whole ? 'Reload the page' : 'Try again'; note.append(line, again); stage.append(note); say(words);
    again.addEventListener('click', () => {
      act(); partsTries++; const coming = partsOn; partsAsked = way;
      if (whole) { mark(); location.reload(); return; }
      if (!coming) { mark(); sendParts(); return; }
      partsQuiet(); waiting('Loading the parts', 'page', true); stage.dataset.parts = 'coming'; partsClock = setTimeout(partsLate, PARTS_LATE, partsTurn); handle.files.hurry();
    });
  }
  /** Take apart, in the dark room's line. From the wrist the watch comes off it first. */
  function setParts(way) {
    if (!handle || pending || !handle.apart) return;
    act(); partsAsked = way; partsTries = 0; mark(); sendParts();   // the address follows the choice at once; from the wrist, once the watch is off it
    say({ exploded: 'The watch is drawn apart along its axis. A slider puts it together.', movement: 'The movement by itself.', table: 'The parts on a table.' }[way] || 'The whole watch.');
  }
  if (lightAsked.classic) stage.classList.add('classic');   // for style.css: the page's own ground shows behind the watch
  // Shooting mode (?shot=1, for tools/watch3d-shots.sh and tools/watch3d-closeup.mjs): keeps the pre-room layout
  // (style.css) with the page's chrome hidden, so the watch stands alone and centred on the plain backdrop at the same
  // framing and size as before the dark room. Visitors never see this flag.
  const shotAsked = (() => { try { return new URLSearchParams(location.search).get('shot') === '1'; } catch (e) { return false; } })();
  if (shotAsked) {
    document.documentElement.dataset.shot = 'yes';
    const look = document.querySelector('link[href*="room.css"]');
    if (look) look.disabled = true;
  }
  let quiet = false;      // opened by the page on arrival, not by the reader: see the top of this file
  let lastFace = null;    // the face of the watch last asked for, for the 3D watch button on a face with none
  let acted = false;
  const act = () => { quiet = false; acted = true; };   // the reader did something: from now on the address follows the mode

  const full = () => stage.classList.contains('full');
  // The loading dial (js/loading-dial.js), in the middle of the watch's place, or small in a corner of it while the watch there can
  // still be turned. Until its file is here the words stand alone (#dialWait), as they do in shooting mode, which never has it.
  let dial = null, waitFor = null;   // waitFor: what is being waited for, { words, by, small }; by: 'page', or 'stage' for a change it tells of
  /** Shows what is being waited for, or with no words that it is over. A wait of the stage's gives way to the page's own. */
  function waiting(words, by = 'page', small = false) {
    if (by === 'stage' && waitFor && waitFor.by === 'page') return;
    waitFor = words ? { words, by, small } : null;
    wait.textContent = words && by === 'page' ? words : '';
    if (dial) { if (words) dial.start(words, { small }); else dial.stop(); }
  }
  const DIAL = shotAsked ? null : import('./js/loading-dial.js');
  if (DIAL) DIAL.then(m => { dial = m.loadingDial(stage); if (waitFor) dial.start(waitFor.words, { small: waitFor.small }); }).catch(err => console.warn('The loading dial did not arrive.', err));
  const step = (...what) => { if (dial) dial.at(...what); };
  // What the stage says it is about to change, and whether the watch goes on being there to look at.
  const CHANGES = { wrist: ['Putting it on the wrist'], hand: ['Putting it in the hand'], look: ['Changing the view'], strap: ['Changing the strap', true], model: ['Changing the watch', true] };
  let toWrist = false;   // it was going on the wrist
  function changing(what) {
    if (!what) {
      if (waitFor && waitFor.by === 'stage') waiting('');
      if (toWrist && handle && handle.wrist) say('3D watch shown on the wrist.');
      toWrist = false;
      return null;
    }
    if (what === 'wrist') { toWrist = true; say('Loading the 3D watch'); }
    waiting(CHANGES[what][0], 'stage', CHANGES[what][1]);
    return DIAL && DIAL.then(m => m.painted(), () => {});
  }
  // Whether the browser can make a WebGL 2 context at all (the kit needs one), asked before any of the kit is fetched.
  // The trial context is let go at once. refused is what the browser said when it would not.
  let refused = '';
  function webgl2() {
    try {
      const c = document.createElement('canvas');
      c.addEventListener('webglcontextcreationerror', e => { refused = e.statusMessage || ''; });
      const gl = c.getContext('webgl2');
      if (!gl) return false;
      const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      return true;
    } catch (e) { return false; }
  }
  // The loop runs only while the watch is showing, the stage is on screen and the tab is visible.
  function run() {
    if (!handle) return;
    if (on && full() && !pending && inView && !document.hidden && !comparing) handle.start(); else handle.stop();
  }
  // In the mode the caption names the watch that is modelled, when its about says so, and adds its hint.
  const caption = () => { base = cap.textContent; describe(); };
  // A watch with options is named with the reference it wears and what that is.
  const describe = () => {
    const about = handle.about;
    if (!about) return;   // another size is being built: onModel follows
    const sold = handle.options, model = sold && sold.model(wornBy(about.id).ref || handle.model);
    const w = WATCHES[faceOf(about.id)], note = w && w.note ? ' ' + w.note : '';   // who built it, for a lower-quality render or a benchmark build
    const named = model ? `${nameOf(about.id)}. ${kit.modelLine(sold, model, 'size')}` : about.caption || base;
    cap.classList.toggle('model', !!model);   // room for three lines, whichever model it wears (style.css)
    cap.textContent = named.replace(/[.\s]*$/, '') + '.' + note + ' ' + about.hint;
    priced();
  };
  // The address says the 3D watch is showing and which view, so the link can be copied. The three-quarter view is the
  // default and is left out, and so is a watch turned by hand (the list's empty value): no view names where it is.
  // ?cam= is read on arrival only and is never written: any change this file makes to the address drops it.
  // While the watch turns by itself the list's empty entry is relabelled with the view it set out from, so the list
  // still names that view and choosing it again is a change that puts the camera back; turnedFrom keeps it in the address.
  let turnedFrom = '';
  let wasListed = null;   // the list as it was on entering full screen (see onFullscreen)
  const blank = view.querySelector('option[value=""]'), byHand = blank.textContent;
  const unturn = () => { turnedFrom = ''; blank.textContent = wristAsked ? 'On the wrist' : byHand; };
  const BASE = window.WBM_BASE || new URL((document.documentElement.dataset.root || '') || './', location.href).pathname;
  const relHere = () => location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length) : '';
  const pathWatchId = () => { const m = /^watch\/([a-z0-9-]+)(?:\/reimagined-[a-z0-9-]+)?\/?$/.exec(relHere()); return m && faceOf(m[1]) ? m[1] : null; };
  const pathRef = () => (/^watch\/[a-z0-9-]+\/(reimagined-[a-z0-9-]+)\/?$/.exec(relHere()) || [])[1] || null;
  const watchUrl = (id, q, made) => BASE + 'watch/' + encodeURIComponent(id) + '/' + (made ? encodeURIComponent(made.toLowerCase()) + '/' : '') + (q ? '?' + q : '');
  const urlOf = (id, fullArm) => {
    const u = new URLSearchParams();
    const v = view.value || turnedFrom;
    if (v && v !== 'hero') u.set('view', v);
    const st = strapOf(id); if (st) u.set('strap', st);
    const rf = refOf(id); if (rf && rf !== st && !madeUp(rf)) u.set('ref', rf);
    if (wristAsked) {
      const live = fullArm && handle && handle.wrist;
      if (live) {
        u.set('wrist', live.mm);
        if (live.stop && live.stop !== 'wearer') u.set('from', live.stop);
        const all = lookOfWrist(live);
        for (const k in all) if (all[k] !== undefined && all[k] !== null && all[k] !== 'usual' && k !== 'usual') u.set(k, all[k]);
      } else {
        u.set('wrist', wristPinned && typeof wristAsked === 'number' && wristAsked > 1 ? wristAsked : 1);
        if (wristStop) u.set('from', wristStop);
        if (wristPinned && wristSeed) u.set('seed', wristSeed);
        if (wristPinned) for (const k in wristPinnedArm) u.set(k, wristPinnedArm[k]);
        for (const k in wristLook) if (wristLook[k] !== undefined && wristLook[k] !== null && wristLook[k] !== 'usual' && k !== 'usual' && k !== 'seed') u.set(k, wristLook[k]);
      }
    } else {
      if (fullArm || aloneSaid || partsAsked) u.set('wrist', 0);   // a copied link says which view it is of, whichever opens by itself
      if (!fullArm && wristSeed) u.set('seed', wristSeed);
    }
    const ro = rotorOf(id); if (ro !== null) u.set('rotor', ro);
    const ng = nightOf(); if (ng) u.set('night', ng);
    if (wristAsked && fromCmp) u.set('back', fromCmp.back);
    if (lightWord()) u.set('light', lightWord());
    if (lightAsked.low) u.set('display', 'low');
    if (sharpAsked) u.set('look', 'sharp');
    if (partsAsked && !wristAsked) u.set('parts', partsAsked);
    if (shotAsked) u.set('shot', '1');
    if (steelFilterAsked) u.set('steel', '904l');
    if (coolFilterAsked) u.set('cool', '1');
    // Preserve frozen screenshot clock params when present.
    try {
      const cur = new URLSearchParams(location.search);
      const t = cur.get('time'), d = cur.get('date');
      if (t) { u.set('time', t); if (d) u.set('date', d); }
      if (!fullArm && cur.get('tour') === '0') u.set('tour', '0');   // no first-visit tour (js/tour.js), on a reload too; never in a link that is shared
    } catch (e) {}
    return watchUrl(id, u.toString(), madeUp(rf) && rf);
  };
  const addressUrlOf = id => urlOf(id, false);
  const shareUrlOf = id => urlOf(id, true);
  let inPop = false;
  const mark = (push) => {
    tellRoom();
    if (quiet || inPop || comparing) return;
    const id = idOf(dials.current()) || want;
    if (!id) return;
    const target = addressUrlOf(id);
    const curPath = location.pathname + location.search;
    if (target === curPath) return;
    const sameWatch = pathWatchId() === id;
    try {
      if (push && !sameWatch) history.pushState({ wbmWatch: id }, '', target);
      else {
        const nextState = { ...(history.state || {}) };
        if (fromCmp) nextState.wbmFromCmp = fromCmp; else delete nextState.wbmFromCmp;
        history.replaceState(nextState, '', target);
      }
    } catch (e) {}
    window.WBMTitle();
  };
  /** The jewel box or the real room: kept for every watch of the visit, and in the address. */
  function setLight(to) { lightAsked.real = to === 'real'; if (handle) handle.setLight(to); act(); mark(); }
  function nightOf() { return nightAsked === true ? '1' : null; }
  // The address names a strap only when it is not the watch's own (the first of its straps).
  function strapOf(id) {
    if (handle && !pending && handle.about && (!id || handle.about.id === id)) {
      if (strapFor === handle.about.id) return strapAsked;
      if (!handle.about.straps) return handle.options ? null : strapAsked;   // with options the strap is part of the reference
      return handle.strap && handle.strap !== handle.about.straps[0].id ? handle.strap : null;
    }
    return !id || strapFor === id ? strapAsked : null;
  }
  // The address names a model only when it is not the watch's first. While the watch is not up yet, it is the one asked for.
  function refOf(id) {
    if (refAsked && refAsked.id === id) return refAsked.ref;
    if (handle && !pending && handle.about && handle.about.id === id) {
      return handle.options && handle.model !== handle.first ? handle.model : null;
    }
    return null;
  }
  // The strap list follows the watch showing and the strap it wears.
  function straps() {
    tellRoom();
    if (!strapSel) return;
    const offered = on && handle && !pending && handle.about && handle.about.straps || [];
    const id = offered.length ? handle.about.id : '';
    if (strapSel.dataset.watch !== id) {
      strapSel.dataset.watch = id;
      strapSel.replaceChildren(...offered.map(t => { const o = document.createElement('option'); o.value = t.id; o.textContent = t.name; return o; }));
    }
    if (offered.length) strapSel.value = handle.strap;
    strapSel.hidden = offered.length < 2;
  }
  // The Configure button and its picker follow the watch showing and the model it wears.
  function opts() {
    const sold = on && handle && !pending && handle.options || null;
    optBtn.hidden = !sold;
    if (!sold) { openOpts(false); optsByHand = false; return; }
    if (!optPicker) {
      optPicker = kit.makePicker({
        onPick: (ref, words) => toModel(ref, words),
        worn: () => handle && handle.model,
        onClose: () => { wantOpts(false); if (inRoom()) room.home(); else optBtn.focus({ preventScroll: true }); },
        priceOf: ref => {   // of the size the reference is one of
          const m = handle && handle.options && handle.options.model(ref);
          return m && prices() ? [prices().short(m.watch || idOf(dials.current()), { ref }), prices().total(m.watch || idOf(dials.current()), { ref })].filter(Boolean).join(' · ') : '';
        },
      });
      optPicker.el.id = 'dialOptsPanel';
      optBtn.setAttribute('aria-controls', 'dialOptsPanel');
      view.closest('.dial-ctl').after(optPicker.el);
    }
    optPicker.show(sold, handle.model);
    openOpts(!shotAsked && !optsAside && (optsByHand || (optsOpen() && (beside.matches || inRoom()))));
  }
  // Configure is open to begin with where it stands beside the watch (style.css), under the lists; where it would push the watch
  // or itself off the first screen, only once its button is pressed. The dark room (js/room.js) has a place for it at every size.
  // Closed, it stays closed for the visit.
  const SHUT = 'wbm-configure-closed', beside = matchMedia('(min-width:860px) and (min-height:440.02px)');
  let optsByHand = false, optsShut = false;
  let optsAside = false;   // another menu of the dark room has taken its turn: closed, but not by the reader, so nothing is kept of it
  try { optsShut = sessionStorage.getItem(SHUT) === '1'; } catch (e) { /* no storage */ }
  const optsOpen = () => !optsShut;
  function keepOpts(open) {
    optsShut = !open;
    try { if (open) sessionStorage.removeItem(SHUT); else sessionStorage.setItem(SHUT, '1'); } catch (e) { /* no storage */ }
  }
  /** The reader opens or closes it. */
  function wantOpts(open) {
    keepOpts(open); optsByHand = open; optsAside = false; openOpts(open);
    if (!open) return;
    optPicker.focus();
    optPicker.el.scrollIntoView({ block: 'nearest' });
  }
  beside.addEventListener('change', () => { optsByHand = false; opts(); });
  function openOpts(open) {
    tellRoom();
    if (!optPicker || optPicker.el.hidden === !open) return;
    optPicker.el.hidden = !open;
    optBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  optBtn.addEventListener('click', () => wantOpts(optBtn.getAttribute('aria-expanded') !== 'true'));
  // Puts a model on the watch showing. A model that fails to build stops the watch through the stage's onError.
  function toModel(ref, words) {
    if (!handle || pending) return Promise.resolve(false);
    return handle.setModel(ref).then(done => { if (done) modelled(ref, words); return done; }, () => false);
  }
  // A model chosen here, in full screen's own picker or by Back and Forward: the stage has put it on and drawn a frame.
  function modelled(ref, words) {
    if (!on || pending) return;   // the reader has left meanwhile, or gone to another watch: show() catches up
    act();
    sized(want);
    syncFromCmpCell(want);
    opts(); writeReport(); describe(); mark(); run();
    if (words) say(`${words} ${sayPrice()}`.trim());
  }
  // The stage may hold another size than the one asked for (asked, its id), as the reader chose it or the address had a
  // reference of that size: the page's face, its lists and its address go with it. A later wish for another watch stands.
  function sized(asked) {
    const id = handle && handle.about && handle.about.id;
    if (!id || id === want || want !== asked) return;
    want = id; lastFace = faceOf(id); refAsked = null;
    if (quiet) dials.arrive(lastFace); else dials.choose(lastFace);
  }
  /** The price of what the watch showing wears, as a sentence for a screen reader, or ''. */
  const sayPrice = () => { const id = handle && handle.about && handle.about.id, w = id && prices() ? [prices().label(id, wornBy(id)), prices().total(id, wornBy(id))].filter(Boolean).join(', ') : ''; return w && w + '.'; };
  // The controls under the stage: the watch list, the view list and Flat dials in the mode; the flat faces' list, Pin,
  // Randomize and 3D watch out of it.
  const canShareData = data => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
    if (typeof navigator.canShare === 'function') {
      try { return !!navigator.canShare(data); } catch (e) { return false; }
    }
    return true;
  };
  const shareDataOf = id => {
    const f = faceOf(id), w = f ? WATCHES[f] : null;
    const rf = refOf(id), m = madeUp(rf) && handle && handle.options ? handle.options.model(rf) : null;
    const title = w ? (madeUp(rf) ? 'Reimagined: ' : '') + w.fullName : '3D watch';
    const text = m ? `${m.idea}. Not made by ${m.brand}.` : w
      ? (w.lowQuality
        ? 'The ' + w.name + ' in 3D. ' + w.note
        : 'The ' + w.name + ' in 3D. Turn it over, get close to the dial, case, crown, bezel and bracelet, or see the lume at night.')
      : "A 3D watch on Gray's watch box.";
    return { title, text, url: location.origin + shareUrlOf(id) };
  };
  let openPop = null;
  const closePop = () => {
    if (!openPop) return;
    const { el, cleanup } = openPop;
    openPop = null; cleanup(); el.remove();
  };
  const showCopyFallback = (anchor, url, host) => {
    closePop();
    const el = document.createElement('div');
    el.className = 'share-pop';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Copy this link');
    el.innerHTML = '<div class="share-pop-bar"><span class="share-pop-lbl">Copy this link</span><button type="button" class="share-pop-x" aria-label="Close">×</button></div>'
      + '<input type="text" class="share-pop-in" readonly aria-label="Shareable link">';
    const inp = el.querySelector('.share-pop-in');
    inp.value = url;
    const close = el.querySelector('.share-pop-x');
    if (host) { el.classList.add('in-stage'); host.append(el); }
    else {
      document.body.append(el);
      const r = anchor.getBoundingClientRect(), w = Math.min(360, innerWidth - 24);
      el.style.width = w + 'px';
      const left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2));
      const h = el.offsetHeight || 78;
      const top = innerHeight - r.bottom - 12 >= h ? r.bottom + 8 : Math.max(12, r.top - h - 8);
      el.style.left = Math.round(left) + 'px';
      el.style.top = Math.round(top) + 'px';
    }
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); closePop(); if (anchor && anchor.focus) anchor.focus({ preventScroll: true }); } };
    const onDown = e => { if (!el.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) closePop(); };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown, true);
    close.addEventListener('click', () => { closePop(); if (anchor && anchor.focus) anchor.focus({ preventScroll: true }); });
    openPop = { el, cleanup: () => { document.removeEventListener('keydown', onKey, true); document.removeEventListener('pointerdown', onDown, true); } };
    inp.focus({ preventScroll: true }); inp.select();
    try { inp.setSelectionRange(0, url.length); } catch (e) {}
  };
  const flashCopied = (targetBtn, host) => {
    const slot = targetBtn.querySelector('.share-lbl');
    if (slot) {
      if (!targetBtn.dataset.label) targetBtn.dataset.label = slot.textContent;
      slot.textContent = 'Link copied';
      targetBtn.classList.add('copied');
      clearTimeout(targetBtn._copyTimer);
      targetBtn._copyTimer = setTimeout(() => { slot.textContent = targetBtn.dataset.label; targetBtn.classList.remove('copied'); }, 1800);
      return;
    }
    if (!host) return;
    let toast = host.querySelector('.watch3d-share-toast');
    if (!toast) { toast = document.createElement('span'); toast.className = 'watch3d-share-toast'; toast.setAttribute('aria-hidden', 'true'); host.append(toast); }
    toast.textContent = 'Link copied';
    targetBtn.classList.add('copied');
    clearTimeout(targetBtn._copyTimer);
    targetBtn._copyTimer = setTimeout(() => { toast.remove(); targetBtn.classList.remove('copied'); }, 1800);
  };
  const copyShare = async (targetBtn, url, host) => {
    let ok = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(url); ok = true; } } catch (e) {}
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = url; ta.style.cssText = 'position:fixed;top:-9999px;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove();
    }
    if (ok) { closePop(); flashCopied(targetBtn, host); say('Link copied.'); }
    else { showCopyFallback(targetBtn, url, host); say('Your browser blocked the copy. The link is selected, so you can copy it yourself.'); }
  };
  const shareAction = (targetBtn, id, host) => {
    if (!id) return;
    const data = shareDataOf(id);
    if (canShareData(data)) {
      let p;
      try { p = navigator.share(data); } catch (err) {
        if (err && err.name === 'AbortError') return;
        copyShare(targetBtn, data.url, host); return;
      }
      Promise.resolve(p).then(() => {}, err => {
        if (err && err.name === 'AbortError') return;
        copyShare(targetBtn, data.url, host);
      });
      return;
    }
    copyShare(targetBtn, data.url, host);
  };
  const syncCopyBtn = () => {
    if (!copyBtn) return;
    const id = idOf(dials.current()) || (on && want);
    copyBtn.hidden = !id;
    if (!id) return;
    const native = canShareData(shareDataOf(id));
    const slot = copyBtn.querySelector('.share-lbl');
    const txt = native ? 'Share' : 'Copy link';
    const name = native ? 'Share this watch' : 'Copy link to this watch';
    if (slot && !copyBtn.classList.contains('copied')) slot.textContent = txt;
    copyBtn.dataset.label = txt;
    copyBtn.setAttribute('aria-label', name);
    copyBtn.title = name;
  };
  if (copyBtn) copyBtn.addEventListener('click', () => shareAction(copyBtn, idOf(dials.current()) || want));
  function controls(mode) {
    for (const el of flatCtl) el.hidden = mode;
    picker.hidden = !mode; view.hidden = !mode; flat.hidden = !mode;
    straps(); opts();
    btn.hidden = mode; tellRoom();
    if (mode) fillPicker();
    syncCopyBtn();
  }

  function show() {
    waiting('');
    const was = full();   // already in the mode: one watch is taking the place of another
    stage.classList.remove('loading'); stage.classList.add('full');
    handle.canvas.hidden = false;
    dials.pause(true);   // the flat dial is hidden under the watch: stop drawing it
    caption();
    straps(); opts();
    writeReport();
    if (!wristAsked) sendParts();
    if (!quiet) say(was ? nameOf(handle.about.id) + ' shown.' : '3D watch shown. Drag to rotate it, or choose a view.');
    run();
    // Back or Forward asked for another model while this one was being built.
    const late = refAsked && refAsked.id === handle.about.id && handle.options ? (handle.options.model(refAsked.ref) || { ref: handle.first }).ref : null;
    refAsked = null;
    if (late && late !== handle.model) toModel(late);
  }

  // A report that cannot be written as JSON is replaced by one that says so, never dropped: a missing report would
  // hide the watch's warnings from the tools.
  function writeReport() {
    let report, why = 'there is none';
    try { report = JSON.stringify(handle.report); } catch (e) { report = null; why = e && e.message; }
    if (typeof report !== 'string' || report === 'null') {
      report = JSON.stringify({ watch: handle.about ? handle.about.id : null, warnings: ['report is not plain data: ' + why] });
    }
    stage.dataset.watch3dReport = report; stage.dataset.watch3dQuality = handle.quality;
  }
  // A strap chosen here or in full screen's own list: the stage has put it on and drawn a frame.
  function strapped(id) {
    act();
    syncFromCmpCell(want);
    straps(); writeReport(); priced(); mark();
    const t = handle && handle.about && handle.about.straps && handle.about.straps.find(x => x.id === id);
    if (t) say(`${t.name} strap shown. ${sayPrice()}`.trim());
  }

  // byDial: the masthead has just changed to another dial, so its caption is already the new dial's.
  function leave(byDial) {
    const was = full(), asked = on;
    on = false; fromCmp = null;
    if (asked && !quiet) say('Flat watch face shown.');
    waiting('');
    stage.classList.remove('loading', 'full');
    // On a phone or a tablet the watch is let go, for its memory, and built again when it is asked for.
    if (handle && handle.quality !== 'full') letGo(); else if (handle) { handle.stop(); handle.canvas.hidden = true; }
    dials.pause(false);
    controls(false);
    if (!quiet && !inPop && pathWatchId()) {
      try { history.replaceState(history.state, '', BASE); } catch (e) {}
      window.WBMTitle();
    } else if (!quiet && !inPop) {
      dials.address({ full: null, view: null, cam: null, strap: null, ref: null, night: null, light: null, display: null, wrist: null, from: null, seed: null, scene: null, lit: null, sun: null, bright: null, warm: null, arm: null, skin: null, ring: null, wear: null, shirt: null, sleeve: null, cloth: null, cuff: null, hair: null, back: null, steel: null, cool: null });
    }
    if (!was) return;
    if (!byDial) cap.textContent = base;
    priced();
  }

  // Under the caption after a failure: a button that tries again. Gone when another dial is shown or a watch is asked for.
  const failRow = document.createElement('div'), againBtn = document.createElement('button');
  failRow.className = 'dial-ctl dial-fail'; failRow.hidden = true;
  const lightBtn = document.createElement('button');
  againBtn.type = lightBtn.type = 'button'; againBtn.textContent = 'Try again'; lightBtn.textContent = 'Try a lighter version';
  failRow.append(againBtn, lightBtn); cap.after(failRow);
  let failedCode = '';
  const MINE = (document.querySelector('meta[name="version"]') || {}).content;   // the deploy this page is of
  lightBtn.addEventListener('click', () => { act(); kit.goLightest(); enter(undefined, true); });
  againBtn.addEventListener('click', () => {
    act();
    // A browser keeps the files a page has loaded for as long as it is open, faulty or not, so a second try is a new page.
    const files = failedCode === 'W5' || failedCode === 'W6';
    if (failedCode === 'W8' || files && againBtn.dataset.tried) { location.reload(); return; }
    if (files) againBtn.dataset.tried = '1';
    enter(undefined, true);
  });
  /** The code for an error with none of the stage's: a file that did not arrive, or the code itself. */
  function reasonOf(err) {
    if (err && WHY[err.code3d]) return err.code3d;
    // A name one file wants and another does not have (a SyntaxError) speaks of importing too, in Safari.
    return !(err instanceof SyntaxError) && /import|fetch|load failed|network/i.test(err && err.message || '') ? 'W5' : 'W6';
  }
  /** kit/load.js, which brings in the rest and asks again for what does not arrive. For itself that is done here. */
  let other;   // the deploy the 3D files are taken from, when the page cannot be brought up to it (see renew)
  async function loader() {
    const v = MINE && MINE !== 'dev' ? `?v=${encodeURIComponent(MINE)}` : '';
    try { return await import(BASE + 'watch3d/kit/load.js'); } catch (err) { console.warn('kit/load.js did not arrive. Asking for it again.', err); }
    const waits = [1000, 3000, 8000];
    for (let n = 0; n < waits.length; n++) {
      await new Promise(done => setTimeout(done, waits[n]));
      const q = v ? `${v}&r=${n + 1}` : `?r=${n + 1}`;
      try { return await import(`${location.origin}${BASE}${'/'.repeat(n + 1)}watch3d/kit/load.js${q}`); } catch (err) { if (n === waits.length - 1) throw err; }
    }
  }
  document.addEventListener('wbm-3d-again', () => { if (stage.classList.contains('loading')) waiting('Still downloading the watch'); });
  /** The site has moved on to another version: load the page again, once. The address holds what is being shown. False when that
   *  was done a moment ago, or the reader is typing. */
  function renew() {
    const now = Date.now();
    try {
      if (now - +(sessionStorage.getItem('wbm-3d-reload') || 0) < 120000 || /^(?:INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) return false;
      sessionStorage.setItem('wbm-3d-reload', now);
    } catch (e) { return false; }   // with no way to tell it was done, it could go on for ever
    stage.classList.add('loading'); waiting('Loading the new version');
    location.reload();
    return true;
  }
  function explain(code, err) {
    failedCode = code; tellRoom();
    const words = `${FAILED}: ${WHY[code]} (${code}).`;
    cap.textContent = words; failRow.hidden = false;   // both stay until the dial next changes
    lightBtn.hidden = !(kit && ['W2', 'W3', 'W4'].includes(code) && kit.pickQuality().id !== 'lightest');
    againBtn.textContent = code === 'W8' ? 'Reload the page' : 'Try again';
    const detail = {
      code, watch: want, quality: kit ? kit.pickQuality().id : null, error: err ? String(err.message || err) : '', refused, version: (document.querySelector('meta[name="version"]') || {}).content,
      window: `${innerWidth}x${innerHeight} at ${devicePixelRatio}`, stage: `${stage.clientWidth}x${stage.clientHeight}`,
      memory: navigator.deviceMemory || null, worker: !!(navigator.serviceWorker && navigator.serviceWorker.controller), agent: navigator.userAgent, ...(err && err.detail3d),
    };
    stage.dataset.watch3dFail = JSON.stringify(detail);
    console.warn(words, err || '', JSON.stringify(detail));
    return words;
  }
  // Files of two deploys do not always fit together. When a file or the code failed, ask the server which version it has now.
  function checkVersion(err) {
    if (!MINE || MINE === 'dev') return;
    loader().then(l => l.served()).then(now => {
      if (now && now !== MINE && !on && !failRow.hidden && !renew()) say(explain('W8', err));
    }).catch(() => {});
  }
  /** Frees the watch, keeping how it was worn: built again, it is the same. */
  let freed = null;   // the watch that strapAsked is of
  function letGo() {
    if (!handle) return;
    if (handle.about && !pending) {
      freed = handle.about.id;
      if (handle.options) refAsked = { id: freed, ref: handle.model };
      strapAsked = strapOf();
    }
    handle.dispose(); handle = null;
    delete stage.dataset.watch3dReport;
  }
  // The graphics taken away (a phone short of memory, or one that had the page in the background) are asked for again, at
  // most twice in a minute, and a step lighter unless the page was out of sight; only then is the reader told.
  let restarts = [], seenAt = 0;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) seenAt = performance.now(); });
  function restart(code, err) {
    const now = performance.now(), away = document.hidden || seenAt && now - seenAt < 3000;
    restarts = restarts.filter(t => now - t < 60000);
    if (!on || comparing || !kit || !['W1', 'W2', 'W3', 'W4'].includes(code) || restarts.length >= 2) return false;
    restarts.push(now);
    const level = kit.pickQuality().id;
    if (!away && code !== 'W1') kit.stepDown(level);
    console.warn(`The 3D graphics stopped (${code}) at ${level} quality; starting again at ${kit.pickQuality().id}.`, err);
    letGo();
    stage.classList.remove('full'); stage.classList.add('loading'); waiting('Starting the 3D graphics again');
    const again = () => { if (on && !handle && !building && !comparing) open(); };
    if (document.hidden) document.addEventListener('visibilitychange', again, { once: true }); else setTimeout(again, 500);
    return true;
  }
  // A bad answer while another watch was being fetched for the stage that is up: a new stage gets it under another spelling.
  // The site has moved on: the page is loaded again, once. If that brought the same old page (the cache in front of the
  // site can hold one for ten minutes), the 3D files of the new deploy are used with it.
  let refetched = 0;
  function refetch(code, err) {
    const now = err && err.detail3d && err.detail3d.now, stage3d = !!handle;
    if (now && renew()) { console.warn(`The site is now ${now}: loading the page again.`, err); return true; }
    if (!(now ? other !== now : err && err.stale && stage3d) || performance.now() - refetched < 30000 && refetched) return false;
    refetched = performance.now();
    if (now) other = now;
    console.warn('Starting the 3D watch again for a file that did not arrive.', err);
    letGo();
    open();
    return true;
  }
  function fail(err) {
    const code = reasonOf(err);
    ticket++; pending = null;   // a switch still building is forgotten
    if (restart(code, err)) return;
    if (on && !comparing && refetch(code, err)) return;
    letGo();
    if (comparing) { console.warn('The 3D watch could not be shown.', err); return; }   // behind the compare view: it is built again on leaving that
    const was = on, unasked = quiet;
    leave(false);
    if (!was) { console.warn('The 3D watch could not be shown.', err); return; }   // the reader had left already
    const words = explain(code, err);
    if (!unasked) say(words);
    if (code === 'W5' || code === 'W6') checkVersion(err);
  }

  // Bring the stage to the watch the reader asked for: show it if it is built, or build it, or switch to it.
  function open() {
    if (!on) return;
    if (handle) handle.setLight(lightAsked.real ? 'real' : 'case');      // chosen in the comparison, or by Back and Forward
    if (handle && !pending && handle.about && handle.about.id === want) {
      const targetRef = refAsked && refAsked.id === want && handle.options ? (handle.options.model(refAsked.ref) || { ref: handle.first }).ref : null;
      const needRef = !!(targetRef && targetRef !== handle.model);
      const targetStrap = strapFor === want && handle.about.straps ? (handle.about.straps.some(t => t.id === strapAsked) ? strapAsked : handle.about.straps[0].id) : null;
      const needStrap = !!(targetStrap && targetStrap !== handle.strap);
      const needNight = !!nightAsked !== handle.night;
      const needWrist = !!wristAsked !== !!handle.wrist || (!!wristAsked && ((wristStop || 'wearer') !== handle.wrist.stop || (typeof wristAsked === 'number' && handle.wrist.mm !== wristAsked)));
      if (needRef || needStrap || needNight || needWrist) {
        const mine = ++ticket;
        refAsked = null; strapAsked = null; strapFor = null;
        pending = want;
        handle.stop(); if (!handle.fullscreen) handle.canvas.hidden = true;
        stage.classList.add('loading'); waiting(wristAsked ? 'Putting it on the wrist' : 'Loading the watch');
        (async () => {
          if (needNight) handle.setNight(!!nightAsked, true);
          if (targetRef && needRef) await handle.setModel(targetRef);
          if (mine !== ticket) return;
          if (targetStrap && needStrap) await handle.setStrap(targetStrap);
          if (mine !== ticket) return;
          if (wristAsked) {
            if (Object.keys(wristLook).length) handle.setWristLook(wristLook);
            if (needWrist) await handle.setWrist(wristAsked, wristStop || 'wearer', true);
          } else if (handle.wrist) {
            await handle.setWrist(false, undefined, true);
          }
          if (mine !== ticket) return;
          pending = null;
          sized(want);
          if (handle.wrist) { unturn(); view.value = ''; }
          if (handle.syncControls) handle.syncControls();
          if (!comparing) open();
        })().catch(err => { if (mine === ticket) fail(err); });
        return;
      }
      if (wristAsked && Object.keys(wristLook).length) handle.setWristLook(wristLook);
      if (handle.syncControls) handle.syncControls();
      show();
      if (wantFull || (document.fullscreenElement === document.documentElement && inRoom() && !handle.fullscreen)) { wantFull = false; handle.setFullscreen(true); }
      if (coolAsked) { const id = coolAsked; coolAsked = null; if (id === want) showCool(); }
      return;
    }
    // In full screen the canvas stays (hiding it would leave full screen) with the last watch's picture under the label.
    if (handle) { handle.stop(); if (!handle.fullscreen) handle.canvas.hidden = true; }
    failRow.hidden = true; delete stage.dataset.watch3dFail;
    stage.classList.add('loading'); waiting('Loading the watch');
    if (!quiet) say('Loading the 3D watch');
    if (building) return;   // the stage is being made: open() runs again when it is
    if (!handle) { make(); return; }
    if (pending === want) return;
    // Another watch: the stage frees the one it holds and builds this one, which starts on the three-quarter view.
    const id = want, mine = ++ticket;
    pending = id;
    const strap = strapFor === id ? strapAsked : null;
    strapAsked = null; strapFor = null;
    straps(); opts();
    if (!wristAsked) view.value = 'hero';
    if (!inPop && typeof rotorAsked === 'number') rotorAsked = null;   // turned by hand: that watch's own
    if (!inPop) partsLeft(); else partsQuiet();
    mark(true);
    handle.show(id, { model: refOf(id), strap }).then(async () => {
      if (mine !== ticket) return;   // overtaken by a later switch, or a failure
      if (handle.night !== !!nightAsked) handle.setNight(!!nightAsked, true);
      if (handle.rotor && handle.rotor.way !== (rotorAsked === null ? 'free' : rotorAsked)) handle.setRotor(rotorAsked);
      if (wristAsked) {
        if (Object.keys(wristLook).length) handle.setWristLook(wristLook);
        if (!handle.wrist || (wristStop || 'wearer') !== handle.wrist.stop || (typeof wristAsked === 'number' && handle.wrist.mm !== wristAsked)) {
          await handle.setWrist(wristAsked, wristStop || 'wearer', true);
        }
      } else if (handle.wrist) {
        await handle.setWrist(false, undefined, true);
      }
      if (mine !== ticket) return;
      pending = null;
      sized(id);
      // Switched in full screen: leaving it goes to this watch's three-quarter view (the stage's doing), so the list
      // and the address go there too, not back to the view the last watch had.
      if (wasListed) wasListed = { value: 'hero', turnedFrom: '', label: byHand };
      if (!handle.wrist && view.value && view.value !== 'hero') handle.setView(view.value, true);   // a view chosen while it was building
      if (handle.wrist) { unturn(); view.value = ''; }
      if (handle.syncControls) handle.syncControls();
      if (!comparing) open();   // shows it, or switches again if the reader has asked for another since, or nothing if they left
    }, err => { if (mine === ticket) fail(err); });
  }

  /** The time and date the address freezes the clock at, for mount(); empty when it does not. */
  function clockAsked() {
    const options = {};
    // The page's ?time= (and ?date=) freezes the flat dial's clock; the 3D watch follows it, so screenshots can be compared.
    // The same checks as dials.js: a time out of range is ignored there, and the 3D watch then keeps the live time too.
    let time = null; try { time = new URLSearchParams(location.search).get('time'); } catch (e) {}
    const tm = time && /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(time);
    if (tm && +tm[1] < 24 && +tm[2] < 60 && +(tm[3] || 0) < 60) options.time = time;
    // ?date=YYYY-MM-DD goes with it, as in dials.js: a real date, and only with a good time=.
    let date = null; try { date = new URLSearchParams(location.search).get('date'); } catch (e) {}
    const dm = options.time && date && /^(\d{4})-(\d\d)-(\d\d)$/.exec(date), dd = dm && new Date(+dm[1], dm[2] - 1, +dm[3]);
    if (dd && dd.getFullYear() === +dm[1] && dd.getMonth() === dm[2] - 1 && dd.getDate() === +dm[3]) options.date = date;
    return options;
  }

  function make() {
    const first = want;
    const options = {
      watch: want,
      families: FAMILIES,
      onSizing: on => waiting(on ? 'Loading the watch' : ''),
      onStep: step,
      ...(DIAL && { onWait: changing, painted: () => DIAL.then(m => m.painted(), () => {}) }),
      strap: strapAsked,
      onStrap: strapped,   // chosen in full screen's strap list
      onWant: what => { wanted = what; if (on && handle && !pending) describe(); },   // the caption and the price follow the choice at once
      model: refOf(want),
      onModel: modelled,   // chosen in full screen's picker
      night: nightAsked,
      light: lightWord(),
      glare: !lightAsked.low,
      look: sharpAsked ? 'sharp' : null,
      onLook: () => { if (handle) writeReport(); },   // it comes in after the watch has shown, and the report names its parts
      wrist: wristAsked,
      wristStop,
      wristLook,
      onWrist: w => {
        const was = !!wristAsked;
        if (w.unpin) { wristPinned = false; wristPinnedArm = {}; wristSeed = null; }
        if (!w.on) {
          wristAsked = false; wristStop = null; wristPinned = false; wristPinnedArm = {}; wristLook = wristSeed ? { seed: wristSeed } : {};
        } else {
          if (!wristPinned && wristSeed) wristPinned = true;
          wristAsked = wristPinned && typeof wristAsked === 'number' && wristAsked > 1 ? wristAsked : true;
          wristStop = w.stop !== 'wearer' ? w.stop : null;
          partsLeft();   // on the wrist it is whole
          wristLook = nonArmLook(w);
        }
        if (w.on !== was) { wasListed = null; unturn(); if (w.on) view.value = ''; else if (!view.value) view.value = 'hero'; }
        if (inPop) return;
        act(); if (on) mark();
      },
      configure: { open: optsOpen, told: open => { keepOpts(open); optsByHand = false; opts(); } },
      backCompare: { shown: () => !!(on && wristAsked && fromCmp), act: backToCompare },
      onCompare: () => compare(),
      fullPage: () => (inRoom() ? document.documentElement : null),   // full screen is the room with the site's own line away
      frame: () => (room ? room.frame() : null),   // the part of the window the watch has, in the dark room
      onControls: tellRoom,
      onNear: yes => { if (room) room.near(yes); },
      opens: camAsked || view.value,
      rotor: rotorAsked, onRotor: way => { rotorAsked = way === 'free' ? null : way; act(); if (on) mark(); },
      onNight: (lit) => { nightAsked = lit; act(); if (on) mark(); },   // and a stage made again (a lost context) keeps it
      shadowSize: matchMedia('(max-width: 720px)').matches ? 2048 : 4096,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      onLost: () => fail(Object.assign(new Error('The WebGL context was lost.'), { code3d: 'W4' })),
      onError: err => fail((e => Object.assign(e, { code3d: e.code3d || 'W7' }))(err instanceof Error ? err : new Error(String(err)))),   // the watch's own code threw while it was showing
      onInteract: () => { act(); unturn(); view.value = ''; if (on) mark(); },   // the list reads Custom angle, so any named view can be chosen again
      onView: name => { act(); unturn(); view.value = name; if (on) mark(); },   // the reader reset the camera to this view
      onTurn: () => {   // the slow turn began: the list keeps naming the view it left, and choosing that view goes back to it
        if (!view.value) return;
        turnedFrom = view.value; blank.textContent = view.selectedOptions[0].textContent; view.value = '';
      },
      // The stage's own view list, shown in full screen, uses the names this one does.
      viewLabels: Object.fromEntries([...view.options].filter(o => o.value).map(o => [o.value, o.textContent])),
      // Full screen has its own watch list and arrows (and the arrow keys): choosing there is choosing in the page's list.
      watchList: {
        items: listedWith(faceOf(want)).map(f => ({ id: WATCHES[f].id, name: WATCHES[f].listName, also: sizesOf(f).map(s => s.watch) })), onPick: id => pickFace(faceOf(id)),
        words: listNameOf, label: (id, worn) => (prices() ? [prices().label(id, worn, true), prices().total(id, worn)].filter(Boolean).join(' · ') : ''),
        dress: (select, o) => listKit.then(m => m.dressSelect(select, { row: rowOf, count: countWords, filters: listFilters, ...o })),
      },
      priceOf: (id, worn) => (prices() ? prices().short(id, worn) : ''),
      // Full screen has its own Share / Copy link button on the watch row.
      share: {
        canShare: () => canShareData(shareDataOf(idOf(dials.current()) || want)),
        act: (targetBtn, host) => shareAction(targetBtn, idOf(dials.current()) || want, host),
      },
      // Full screen: leaving puts the camera back where it was on entering, so the list and the address go back too.
      onFullscreen: entering => {
        act();
        if (entering) { wasListed = { value: view.value, turnedFrom, label: blank.textContent }; return; }
        if (!wasListed) return;
        view.value = wasListed.value; turnedFrom = wasListed.turnedFrom; blank.textContent = wasListed.label;
        wasListed = null;
        if (on) mark();
      }
    };
    Object.assign(options, clockAsked());
    // catch() after then(), so an error in showing the built watch is handled like one in building it.
    building = loader().then(l => l.fresh(['./stage.js', `../watches/${want}/index.js`], other, (n, of) => step('files', n, of))).then(m => { kit = m; return m.mount(stage, options); }).then(h => {
      building = null; handle = h;
      h.canvas.classList.add('watch3d'); h.canvas.hidden = true;
      if (!view.value) view.value = 'hero';   // a new model starts on the three-quarter view, not where an old one was turned to
      // A camera from the address, if it is well formed, takes the place of the view; the list then reads Custom angle.
      if (camAsked && h.setCamera(camAsked, true)) view.value = ''; else if (!h.wrist) h.setView(view.value, true);
      if (h.wrist) { if (!wristPinned) wristAsked = true; wristLook = nonArmLook(h.wrist); unturn(); view.value = ''; } else wristAsked = false;
      camAsked = null;
      sized(first);
      if (h.syncControls) h.syncControls();
      if (on) mark();
      if (!comparing) open();   // otherwise the reader left while it was loading: keep it for the next press
    }).catch(err => { building = null; camAsked = null; fail(err); });   // the address's cam= was for that first build only
  }

  // The compare view (watch3d/kit/compare.js): up to four watches on one screen, over the whole page. The single watch stays
  // built behind it, stopped, and is there again on leaving; on a phone it is let go meanwhile, for its memory, and built again.
  // The address is /watch/<the first watch>/?compare=..., so that a link to it has that watch's preview.
  let returning = false;  // left by its own button: the popstate to come only brings the single watch back
  let comparing = null;   // { close() } while it is open, and from the moment it is asked for
  const comparePath = search => /[?&]compare=/.test(search);
  /** Returns from a wrist view opened out of a comparison back to that comparison. */
  function backToCompare() {
    if (!fromCmp || comparing) return;
    const fc = fromCmp;
    if (fc.pushed && history.length > 1) { history.back(); return; }
    fromCmp = null;
    compare('?' + fc.query, { push: true, fromPastedWrist: true, snap: fc.snap });
  }
  /** Opens a comparison cell's watch directly in the wrist view, pushing a history entry so Back returns to the comparison. */
  let wantFull = false;
  function openWristFromCompare(cell, cmpId, cmpPushed) {
    try {
      history.replaceState({ ...(history.state || {}), wbmCompare: 1, wbmCmpId: cmpId, wbmCmpPushed: cmpPushed, wbmCmpSnap: cell.snap }, '', location.pathname + location.search);
    } catch (e) {}
    saveCmp(cmpId, { snap: cell.snap, edit: null });
    const backStr = buildBackQuery(cell.query, cell.index, cell.snap, cell.bands);
    fromCmp = { id: cmpId, index: cell.index, pushed: true, query: cell.query, back: backStr, snap: cell.snap };
    wantFull = !!cell.full;
    if (wantFull && inRoom() && document.fullscreenElement !== document.documentElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    on = true; quiet = false; acted = true;
    want = cell.id;
    const face = faceOf(cell.id);
    if (face) lastFace = face;
    wristAsked = true; wristStop = null; wristPinned = !!wristSeed; wristPinnedArm = {}; wristLook = wristSeed ? { seed: wristSeed } : {};
    refAsked = { id: cell.id, ref: cell.ref || null };
    strapAsked = cell.strap || null; strapFor = cell.id;
    nightAsked = !!cell.night;
    view.value = ''; unturn();
    const target = addressUrlOf(cell.id);
    try { history.pushState({ wbmWatch: cell.id, wbmFromCmp: fromCmp }, '', target); } catch (e) {}
    window.WBMTitle();
    if (face) dials.choose(face);
    controls(true);
    open();
  }
  // asked: what the address holds (Back, Forward or arrival); without it, the reader pressed Compare on the watch showing.
  async function compare(asked, opts) {
    if (comparing) return;
    const mine = comparing = { close() { comparing = null; } };
    run(); waiting('Opening Compare');
    try {
      const l = await loader(), kitOf = await l.fresh(['./compare.js'], other).catch(err => {
        const now = (err.detail3d || {}).now;   // the site has moved on: this view stands by itself, so it can be of the new deploy
        if (!now) throw err;
        return l.fresh(['./compare.js'], now);
      });
      const isPush = !!(opts && opts.push);
      let entered = !!asked && !isPush, last = '';
      const st = entered && history.state ? history.state : null;
      const cmpId = (st && st.wbmCmpId) || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
      const cmpPushed = !asked ? true : isPush ? !opts.fromPastedWrist : !!(st && st.wbmCmpPushed);
      const held = entered ? loadCmp(cmpId) : null;
      let askedNow = asked;
      if (askedNow && held && held.edit) {
        askedNow = '?' + patchCompareQuery(askedNow.replace(/^\?/, ''), held.edit.index, held.edit.id, held.edit.choice);
        saveCmp(cmpId, { edit: null });
      }
      const snap = (opts && opts.snap) || (held && held.snap) || (st && st.wbmCmpSnap) || null;
      const ask = askedNow ? kitOf.readCompare(askedNow, IDS) : { items: [handle && handle.about ? { id: handle.about.id, choice: refOf(handle.about.id) || strapOf() } : { id: want }], mode: 'side', linked: true, align: 'back', bands: true, night: !!handle && handle.night, view: null };
      if (comparing !== mine) return;
      if (!ask) { comparing = null; back(); return; }
      act();
      dials.pause(true);
      const { time, date } = clockAsked(), wasFull = handle && handle.fullscreen;
      if (handle && (kitOf.mostWatches() < 4 || handle.quality !== 'full')) {   // no room for a second canvas
        if (handle.options) refAsked = { id: handle.about.id, ref: handle.model };
        strapAsked = strapOf(); strapFor = handle.about ? handle.about.id : null; nightAsked = handle.night;
        if (wasFull) handle.setFullscreen(false);
        handle.dispose(); handle = null; delete stage.dataset.watch3dReport;
      }
      if (wasFull && handle && !document.fullscreenElement) handle.setFullscreen(false);   // only maximized: out of it first
      const view = await kitOf.openCompare({
        watches: LISTED.map(f => ({ id: WATCHES[f].id, name: WATCHES[f].listName, sizes: sizesOf(f) })), families: FAMILIES, row: rowOf, count: countWords,
        nameOf, prices, ask, snap, adding: !askedNow || ask.items.length < 2,
        classic: lightAsked.classic, real: lightAsked.real, onLight: (to) => { lightAsked.real = to === 'real'; }, glare: !lightAsked.low, time, date, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        onAddress: (first, query) => {
          if (comparing !== mine) return;
          const keep = ['light', 'display', 'look', 'time', 'date', 'seed'].map(k => { const v = k === 'light' ? lightWord() : new URLSearchParams(location.search).get(k); return v ? `&${k}=${encodeURIComponent(v)}` : ''; }).join('');
          const target = watchUrl(first, (query + keep).replace(/^&/, ''));
          if (target === last) return;
          last = target;
          try {
            const nextState = { ...(history.state || {}), wbmCompare: 1, wbmCmpId: cmpId, wbmCmpPushed: cmpPushed };
            if (entered) history.replaceState(nextState, '', target); else history.pushState({ wbmCompare: 1, wbmCmpId: cmpId, wbmCmpPushed: cmpPushed }, '', target);
          } catch (e) {}
          window.WBMTitle();
          entered = true;
        },
        onWrist: (cell) => {
          comparing = null;
          openWristFromCompare(cell, cmpId, cmpPushed);
        },
        onLeave: (first) => {
          comparing = null;
          if (cmpPushed) { returning = true; history.back(); } else back(first);   // back over the entry it made: see popstate
        },
        share: (targetBtn, host) => copyShare(targetBtn, location.href, host),
      });
      if (comparing !== mine) { view.close(); return; }
      waiting('');
      mine.close = () => {
        const s = view.snapshot();
        if (s) saveCmp(cmpId, { snap: s });
        comparing = null;
        view.close();
      };
      view.el.report = view.report;   // for the tools: document.querySelector('.cmp').report()
      mine.say = view.say;
      if (wasFull && handle && document.fullscreenElement && document.fullscreenElement !== document.documentElement) view.el.requestFullscreen().catch(() => {}).then(() => { if (handle && handle.fullscreen) handle.setFullscreen(false); });
    } catch (err) {
      console.warn('The compare view could not be opened.', err);
      if (comparing === mine) { comparing = null; waiting(''); back(); }
      say('Compare couldn’t open on this device.');
    }
  }
  // Left the compare view: the single watch as it was, or, for a reader who came by a link, the first watch of the link.
  // first: { id, ref, strap } of that watch as it was worn.
  function back(first) {
    if (!on && first) { refAsked = { id: first.id, ref: first.ref }; strapAsked = first.strap; strapFor = first.id; }
    if (on && want) { controls(true); mark(false); open(); if (handle) handle.canvas.focus({ preventScroll: true }); } else enter(faceOf(pathWatchId()) || undefined, false);
  }

  // face: the face whose watch to open; by default the one showing if it has a watch, else the last one asked for, else
  // any. Quietly (on arrival, unasked) the face is shown as the page's own choice, not the reader's.
  function enter(face, push) {
    if (!face) face = WATCHES[dials.current()] ? dials.current() : lastFace || anyFace();
    on = true; want = idOf(face); lastFace = face;
    if (freed && freed !== want) strapAsked = null;   // that strap was another watch's
    freed = null;
    if (push) mark(true);
    if (!(quiet ? dials.arrive(face) : dials.choose(face))) { if (!quiet && !inPop) dials.address({ full: null, view: null, cam: null, strap: null, ref: null, night: null, light: null, display: null, wrist: null, from: null, seed: null, scene: null, lit: null, sun: null, bright: null, warm: null, arm: null, skin: null, ring: null, wear: null, shirt: null, sleeve: null, cloth: null, cuff: null, hair: null }); return; }
    controls(true);
    mark(false);
    open();
  }

  // The list: the listed faces, and the one showing if it is not one of them.
  function fillPicker() {
    const now = dials.current(), faces = listedWith(now);
    if (picker.options.length !== faces.length || faces.some((f, i) => picker.options[i].value !== f)) {
      picker.replaceChildren(...faces.map(f => { const o = document.createElement('option'); o.value = f; return o; }));
    }
    faces.forEach((f, i) => { const words = listNameOf(WATCHES[f].id), o = picker.options[i]; if (o.textContent !== words) o.textContent = words; });
    if (WATCHES[now]) picker.value = lineOf(now);
    listFace.sync();
  }
  fillPicker();
  btn.addEventListener('click', () => { act(); if (on) leave(false); else { enter(undefined, true); flat.focus(); } });
  // Flat dials: the face of the watch showing stays, now as the reader's choice for the visit; address returns to home.
  flat.addEventListener('click', () => { act(); leave(false); dials.choose(dials.current()); try { history.replaceState(history.state, '', BASE); } catch (e) {} window.WBMTitle(); btn.focus(); });
  function pickFace(face) { act(); if (WATCHES[face]) { fromCmp = null; if (handle && handle.syncControls) handle.syncControls(); if (dials.choose(face)) mark(false); } }
  picker.addEventListener('change', () => pickFace(picker.value));
  if (strapSel) {
    strapSel.addEventListener('change', () => {
      const id = strapSel.value;
      if (!handle || pending) return;
      // a strap that fails to build stops the watch through the stage's onError, as an error in its tick does
      handle.setStrap(id).then(done => { if (done) strapped(id); }, () => {});
    });
  }
  view.addEventListener('change', () => { if (!view.value) return; act(); unturn(); if (handle) handle.setView(view.value); if (on) mark(); });
  document.addEventListener('wbm-dial', () => {
    failRow.hidden = true;
    syncCopyBtn(); priced();
    if (!on) return;
    const id = idOf(dials.current());
    if (id) { lastFace = dials.current(); picker.value = lineOf(lastFace); listFace.sync(); }
    if (!id) leave(true);   // a face with no 3D watch ends the mode, even while one is building
    else if (id !== want) { want = id; refAsked = null; open(); }   // a face with another watch: show that one
    else if (full() && !pending && handle && handle.about && handle.about.id === id) caption();   // the same dial was shown again (Pin), which wrote its plain caption
  });
  // What the dark room shows, and what is pressed there.
  function roomInfo() {
    const face = dials.current(), id = idOf(face), up = on && handle && !pending && handle.about ? handle : null, about = up && up.about, P = prices();
    const w = id && (window.WBMWatches || []).find(x => x.id === id), worn = id ? wornBy(id) : {}, d = P && id && P.details(id, worn, allOf(id)), m = d && P.market(id, worn);
    const model = up && up.options && up.options.model(worn.ref || up.model), made = model ? kit.fullName(up.options, model, 'size') : '', ref = model ? kit.refName(model) : '', note = about && w && w.note ? ` ${w.note}` : '';
    const desc = made ? made.charAt(0).toUpperCase() + made.slice(1) : '';
    const text = (model ? (ref ? `${ref}. ${desc}` : desc) : about && about.caption || cap.textContent).replace(/[.\s]*$/, '');
    return {
      handle: up, waiting: on && !up && failRow.hidden, flat: !on, worn: on && !!wristAsked, backCompare: !!(on && wristAsked && fromCmp), brand: w ? w.brand : '', name: w ? w.name : face,
      cool: coolNow(), steel: steelNow(), said: text ? text + '.' + note : '', hint: about ? about.hint : '', ref, made,
      price: d ? { kind: d.kind, price: d.price, pay: d.entry } : null, market: m ? m.lines : [], sources: () => [...cost.childNodes].map(n => n.cloneNode(true)),
      fail: failRow.hidden ? null : { words: cap.textContent, buttons: [againBtn, lightBtn].filter(b => !b.hidden).map(b => ({ label: b.textContent, act: () => b.click() })) },
      configure: optBtn.hidden ? null : !!optPicker && !optPicker.el.hidden, soon: !!id && optsOpen() && !optsAside && / versions$/.test(rowOf(id).choices),
      straps: up && about.straps || [], strap: up && up.strap, apart: up && up.apart ? partsAsked || '' : null, pinned: dials.pinned() === face, share: copyBtn && copyBtn.dataset.label || 'Copy link',
    };
  }
  // The mark of a cool movement (js/cool.js): what it says of the watch showing, and whether the watch is turned to it now.
  function coolNow() {
    const id = on && idOf(dials.current()), C = window.WBMCool, up = handle && !pending && handle.about && handle.about.id === id;
    const c = C && id ? C.of(id, up ? handle.options && (wornBy(id).ref || handle.model) : refOf(id)) : null;
    return c && { ...c, id, seen: c.here && !wristAsked && (view.value || turnedFrom) === c.view };
  }
  // 904L steel (js/steel.js): follows the watch and version showing under Configure.
  function steelNow() {
    const id = on && idOf(dials.current()), S = window.WBMSteel, up = handle && !pending && handle.about && handle.about.id === id;
    const ref = up ? (handle.options ? (wornBy(id).ref || handle.model) : null) : refOf(id);
    return S && id ? S.of(id, ref) : null;
  }
  const look = name => { view.value = name; view.dispatchEvent(new Event('change', { bubbles: true })); };
  let coolAsked = null;   // the watch whose button was pressed while it was loading, and has to change its version first: open() does it then
  /** Its button: turns the watch to its movement, first putting on the version that has it, and pressed again, back. */
  async function showCool() {
    const c = coolNow();
    if (!c) return;
    if (c.seen) { look('hero'); say('Three-quarter view.'); return; }
    if (!c.here && (!handle || pending)) { coolAsked = c.id; say('Loading the 3D watch, then turning it to its movement.'); return; }
    if (!c.here && (!await toModel(c.ref, '') || want !== c.id || !on)) return;
    look(c.view);
    say(`${view.selectedOptions[0].textContent}. ${c.why}. ${c.here ? '' : sayPrice()}`.trim());
  }
  /** The rotor, from the Camera menu. It is on the back, so unless that is what shows, the watch is turned to it. */
  function setRotor(way) {
    if (!handle || !handle.rotor) return;
    rotorAsked = way === 'free' ? null : way; act();
    handle.setRotor(way);
    if (way !== 'free' && !handle.rotor.seen) look('back'); else if (on) mark();
    say({ free: 'The rotor hangs free.', clear: 'The rotor is out of the way of the balance.', hidden: 'The rotor is hidden.' }[way]);
  }
  const roomPick = face => { if (on) pickFace(face); else { act(); dials.choose(face); } };
  if (!shotAsked) import('./js/room.js').then(m => {
    room = m.makeRoom({
      stage, view, info: roomInfo, count: countWords, current: () => idOf(lineOf(dials.current())) || '', filters: listFilters,
      rows: () => [...picker.options].map(o => ({ ...rowOf(idOf(o.value)), value: idOf(o.value) })),
      act: {
        pick: id => roomPick(faceOf(id)),
        step: by => { const all = [...picker.options].map(o => o.value), n = all.indexOf(lineOf(dials.current())); roomPick(all[(n + by + all.length) % all.length]); },
        flat: () => flat.click(), solid: () => btn.click(), share: b => shareAction(b, idOf(dials.current()) || want),
        view: look, light: setLight, rotor: setRotor, cool: showCool, backCompare: backToCompare,
        strap: id => { strapSel.value = id; strapSel.dispatchEvent(new Event('change', { bubbles: true })); },
        apart: setParts, configure: wantOpts, aside: yes => { if (optsAside !== yes) { optsAside = yes; opts(); } }, pin: () => $('dialPin').click(), random: () => { if (on) pickFace(anyFace(dials.current())); else $('dialRandom').click(); },
      },
    });
    opts();   // on a phone, open to begin with now that it has a place
    if (handle) handle.reframe();
  }).catch(err => {   // without it the room's look would hide the plain controls and put nothing in their place
    console.warn('The page keeps its plain layout.', err);
    const look = document.querySelector('link[href*="room.css"]');
    if (look) look.disabled = true;
    if (handle) handle.reframe();
  });
  document.addEventListener('visibilitychange', run);
  if (window.IntersectionObserver) new IntersectionObserver(es => { inView = es[es.length - 1].isIntersecting; run(); }).observe(stage);
  btn.hidden = false;
  syncCopyBtn();
  // Back and Forward across /watch/<id>/ URLs (and query parameters like ?view=, ?strap=, ?night=).
  addEventListener('popstate', () => {
    const left = !!comparing || returning;
    returning = false;
    window.WBMTitle();
    if (comparing) comparing.close();
    if (comparePath(location.search)) { compare(location.search); return; }
    const pw = pathWatchId();
    // Out of the compare view, back to the bare home page (/) where a random watch was shown quietly.
    if (!left && !lightAsked.classic) lightAsked.real = new URLSearchParams(location.search).get('light') === 'real';      // out of a comparison its light stays
    if (left && on && want && !pw) {
      fromCmp = null; wristAsked = false; wristStop = null; wristPinned = false; wristPinnedArm = {}; wristLook = wristSeed ? { seed: wristSeed } : {};
      inPop = true; back(); inPop = false; return;
    }
    const qs = new URLSearchParams(location.search);
    readListFilters(qs);
    if (room) room.refreshList();
    listFace.sync();
    if (pw) {
      inPop = true; quiet = false;
      const v = qs.get('view');
      const targetView = v && [...view.options].some(o => o.value === v) ? v : 'hero';
      view.value = targetView; unturn();
      strapAsked = qs.get('strap'); strapFor = pw;
      refAsked = { id: pw, ref: readRef(qs) };
      const n = qs.get('night');
      nightAsked = n === '1' ? true : /^[2-9]$|^[1-9][0-9]$/.test(n || '') ? +n / 100 : false;
      readParts(qs); readRotor(qs); if (handle && want === pw) handle.setRotor(rotorAsked);   // another watch has it when it is up: open()
      readWrist(qs);
      readFromCmp(qs, history.state, pw);
      const f = faceOf(pw);
      if (f && (!on || want !== pw || (!handle && !building))) enter(f, false);
      else if (handle && !pending) {
        controls(true);
        dials.pause(true);
        if (!wristAsked && handle.setView) handle.setView(targetView, true);
        open();
      }
      inPop = false;
    }
  });
  // Arrival: /watch/<id>/ opens that watch directly and keeps the share URL.
  // Legacy ?full=1&dial=<slug> opens that watch and upgrades the address bar to /watch/<id>/.
  // Bare home page (/) opens a random watch quietly without changing the address bar.
  let asked = null; try { asked = new URLSearchParams(location.search); } catch (e) {}
  readListFilters(asked);
  wristSeed = asked && asked.get('seed') ? asked.get('seed') : null;
  if (wristSeed) wristLook = { seed: wristSeed };
  const initialWatchId = pathWatchId();
  if (comparePath(location.search)) compare(location.search);
  else if (initialWatchId || (asked && asked.get('full') === '1')) {
    const v = asked && asked.get('view');
    if (v && [...view.options].some(o => o.value === v)) view.value = v;
    camAsked = asked && asked.get('cam');
    strapAsked = asked && asked.get('strap');
    const firstId = initialWatchId || idOf(dials.current());
    strapFor = strapAsked ? firstId : null;
    refAsked = { id: firstId, ref: readRef(asked) };
    const n = asked && asked.get('night');
    nightAsked = n === '1' ? true : /^[2-9]$|^[1-9][0-9]$/.test(n || '') ? +n / 100 : false;
    readRotor(asked);
    readWrist(asked);
    readFromCmp(asked, history.state, firstId);
    enter(initialWatchId ? faceOf(initialWatchId) : undefined, false);
  } else if (!dials.asked() && !(asked && asked.get('gl') === '0')) {
    readWrist(asked);
    const pin = dials.pinned();
    if (pin !== null && !WATCHES[pin]) { /* a pinned face with no watch stays */ }
    else {
      const arrive = () => { quiet = true; enter(pin || anyFace(), false); };
      // Refused, it is asked for once more: a phone whose graphics have just been restarted says no for a moment.
      if (webgl2()) arrive(); else setTimeout(() => { if (on || acted || comparing) return; if (webgl2()) arrive(); else explain('W1'); }, 1200);
    }
  }
})();
