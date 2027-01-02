// The Headquarters page: a world map with a pin on every brand's head office, a list of the same brands by country, and a
// search for a brand or a town. The list and the search hold everything the map does, for a keyboard and a screen reader.
//
// The map is two layers. Underneath is the detailed map (hq-map.js): streets, buildings, water and names, fetched once the pins
// are up. On top is a canvas with the pins, their names and the lines of an opened dot. Until the detailed map has come, and when
// it can't be had, the canvas also draws a small outline of the world that comes with the site (site/world/), in the same place
// and at the same scale, so every pin is on the page either way. The sums are in hq-geo.js.
//
// A dot for several brands opens when it is pressed: the map goes to where they stand apart, or, when they share one address,
// they fan out round it. Pressed again it closes, as it does with Escape, a press on the empty map or the list's own cross.
// The address says what is open: ?brand=tudor, ?town=le-locle, ?country=Japan.
import { FIND } from './find.js';
import { $, still, brandSlug, quietFocus, SITE_BASE } from './util.js';
import { pathOf } from './pages.js';
import { setAddress } from './sections.js';
import { data } from './data.js';
import { usdNodes } from './usd.js';
import { keyboard, watchKeyboard } from './keyboard.js';
import { WORLD, TURN, NEAREST, scaleAt, metres, unflat, radius, frame, readMap, pinsOf, clusterer, fan } from './hq-geo.js';

// How near the map goes for a town, for a country with one office, for an office whose street is known, and for one known by its town.
const TOWN = scaleAt(11), LAND = scaleAt(8), STREET = scaleAt(15), PLACE = scaleAt(12.5);
// On the detailed map the page names a dot by its town up to here (NAMED in hq-map.js); nearer, the map names the towns itself.
const OWN = scaleAt(10);
// The outline of the world is a few kilometres off: past this it would put towns in the sea, and there is only plain ground.
const ROUGH = scaleAt(7.5);
const NAMES = {USA: 'United States of America', UK: 'United Kingdom', 'Czech Republic': 'Czechia'};
const plural = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const button = (cls, text, act) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', act); return b; };
const by = (list, key) => { const m = new Map(); for (const p of list) { const k = p[key], o = m.get(k); if (o) o.push(p); else m.set(k, [p]); } return [...m].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])); };

export async function init(){
  const stage = $('hqMap'), canvas = stage.querySelector('.hq-pins'), panel = $('hqList'), live = $('hqLive'), card = $('hqCard'), tip = $('hqTip');
  let pins;
  try { pins = pinsOf(await data('brands')); }
  catch (e) { panel.replaceChildren(el('p', 'hq-none', "The list didn't load. Check your connection and reload the page.")); throw e; }
  const countries = by(pins, 'country'), towns = by(pins, 'place'), marksAt = clusterer(pins);
  const townSlug = p => brandSlug(p.city);

  // ---------- What is chosen ----------
  // shown: the list under the map, {kind: 'all' | 'country' | 'town' | 'dot', key, title, pins, from}. A town and a dot are what is
  // opened on the map; from is the list that was there before, which closing one brings back. open: the brand whose card is up.
  let shown = {kind: 'all', pins}, open = null, came = null, opened = -1e9;
  const small = matchMedia('(max-width:599.98px),(max-height:500px)');      // the card takes the list's place, not the map's
  const address = () => setAddress('hq', open ? {brand: brandSlug(open.name)} : shown.kind === 'town' ? {town: townSlug(shown.pins[0])} : shown.kind === 'country' ? {country: shown.key} : {});
  const say = text => { live.textContent = text; };
  const dot = () => shown.kind === 'town' || shown.kind === 'dot', oneTown = list => list.every(p => p.place === list[0].place);
  const holds = (list, all) => all.every(p => list.includes(p));

  function show(next, focus){
    shown.top = panel.scrollTop; shown = next; open = null; list(); showCard(); address(); redraw();
    if (next.kind !== 'all') say(`${next.title}: ${plural(next.pins.length, 'brand')}`);
    if (focus) quietFocus(panel.querySelector('h2'));
  }
  // Opens a town or a dot. What was open before it is let go, unless the new one is a part of the same town.
  const openOn = (next, focus) => show({...next, from: !dot() ? shown : oneTown(shown.pins) && next.pins.length < shown.pins.length && holds(shown.pins, next.pins) ? shown : shown.from}, focus);
  /** Closes what is opened and brings back the list that was there. The map stays where it is. */
  function close(){
    if (shown.kind === 'all') return;
    const was = shown, had = panel.contains(document.activeElement), to = shown.from || {kind: 'all', pins};
    show(to); panel.scrollTop = to.top || 0; say(`${was.title} closed`);
    if (had) { const b = [...panel.querySelectorAll('button[data-to]')].find(b => b.dataset.to === (was.place || was.key)); if (b) b.focus({preventScroll: true}); else quietFocus(panel.querySelector('h2')); }
  }
  function showCountry(name, focus){
    const c = countries.find(c => c[0] === name); if (!c) return;
    show({kind: 'country', key: name, title: name, pins: c[1]}, focus);
    fit(c[1], LAND);
  }
  const townOf = ([place, of]) => ({kind: 'town', key: of[0].country, place, title: of[0].city, pins: of});
  function showTown(place, focus){
    const t = towns.find(t => t[0] === place); if (!t) return;
    openOn(townOf(t), focus); if (W) fly(apart(t[1]));
  }
  function showDot(k){
    const lands = by(k.list, 'country'), of = pins.filter(p => k.list.includes(p)), town = k.towns === 1 && towns.find(t => t[0] === k.place);
    const title = k.towns === 1 ? k.town : lands.length === 1 ? `${k.town} and nearby`
      : lands.length === 2 ? `${lands[0][0]} and ${lands[1][0]}` : `${lands[0][0]}, ${lands[1][0]} and ${lands.length - 2} more`;
    opened = performance.now();
    openOn(town && town[1].length === of.length ? townOf(town) : {kind: 'dot', key: lands[0][0], title, pins: of}); fly(apart(of));
  }
  // from: 'map' when its own pin was pressed: the map stays as it is. Else the map goes to it.
  function openBrand(p, from){
    came = document.activeElement; open = p; side = null; showCard(); address(); redraw();
    const where = `${p.name}: ${p.where}`;
    if (from === 'map') say(where); else { goTo(p); quietFocus(card.querySelector('h2')); }
  }
  function closeBrand(){
    if (!open) return;
    const had = card.contains(document.activeElement); open = null; showCard(); address(); redraw();
    if (had) (came && came.isConnected && came !== document.body ? came : stage).focus({preventScroll: true});
  }
  /** One step back: the card first, then the opened dot or town. Says whether there was anything to close. */
  const back = () => { if (open) closeBrand(); else if (dot()) close(); else return false; return true; };

  // ---------- The list ----------
  const brandButton = p => button('hq-b', p.name, () => openBrand(p));
  // The list's heads and rows name what they open, so that closing it can put the keyboard back on it.
  const opener = (cls, text, to, act) => { const b = button(cls, text, act); b.dataset.to = to; return b; };
  function townRows(list, linked){
    const box = el('div', 'hq-towns');
    for (const [place, of] of by(list, 'place')) {
      const row = el('section', 'hq-town'), h = el('h3');
      if (linked) h.append(opener('', of[0].city, place, () => showTown(place, true))); else h.textContent = of[0].city;
      h.append(' ', el('span', '', of.length));
      const ul = el('ul'); for (const p of of) { const li = el('li'); li.append(brandButton(p)); ul.append(li); }
      row.append(h, ul); box.append(row);
    }
    return box;
  }
  function list(){
    const head = el('div', 'hq-head'), h = el('h2'), body = el('div', 'hq-body');
    h.tabIndex = -1;
    if (shown.kind === 'all') {
      h.textContent = pins.length ? 'Brands by country' : 'Head offices are on their way';
      if (pins.length) head.append(h, el('p', '', `${plural(pins.length, 'brand')} in ${plural(countries.length, 'country', 'countries')}`)); else head.append(h);
      const ul = el('ul', 'hq-lands');
      for (const [name, of] of countries) {
        const li = el('li'), b = opener('', '', name, () => showCountry(name, true));
        b.append(el('span', '', name), ' ', el('b', '', of.length)); b.setAttribute('aria-label', `${name}, ${plural(of.length, 'brand')}`);
        li.append(b); ul.append(li);
      }
      body.append(ul);
    } else {
      h.textContent = shown.title;
      const n = shown.pins.length, one = n > 1 && marksAt.whole(shown.pins), x = button('hq-x', '\u00d7', close);
      head.append(h, el('p', '', !one ? plural(n, 'brand') : shown.pins.every(p => p.exact) ? `${n} brands at one address` : `${n} brands, one pin for the town`));
      const acts = el('div', 'hq-acts'); x.setAttribute('aria-label', `Close ${shown.title}`);
      if (dot() && oneTown(shown.pins) && countries.find(c => c[0] === shown.key)[1].length > n) acts.append(button('', `All of ${shown.key}`, () => showCountry(shown.key, true)));
      acts.append(button('', 'All countries', () => { show({kind: 'all', pins}, true); whole(); }));
      head.append(acts, x);
      if (dot() && oneTown(shown.pins)) { const ul = el('ul', 'hq-one'); for (const p of shown.pins) { const li = el('li'); li.append(brandButton(p)); ul.append(li); } body.append(ul); }
      else {
        const lands = by(shown.pins, 'country');
        for (const [name, of] of lands) { if (lands.length > 1) body.append(el('h3', 'hq-land', name)); body.append(townRows(of, true)); }
      }
    }
    panel.replaceChildren(head, body); panel.scrollTop = 0;
  }

  // ---------- A brand's card ----------
  function showCard(){
    panel.classList.toggle('carded', !!open && small.matches);
    card.hidden = !open;
    if (!open) return;
    (small.matches ? panel.parentNode : stage).append(card);
    const p = open, h = el('h2', '', p.name), x = button('hq-x', '\u00d7', closeBrand), links = el('p', 'hq-links');
    h.tabIndex = -1; x.setAttribute('aria-label', 'Close');
    const link = (to, text) => { const a = el('a', '', text); a.href = SITE_BASE + to; links.append(a); };
    link(`brand/${brandSlug(p.row)}/`, 'Brand page'); if (p.rated) link(`${pathOf('map')}?brand=${brandSlug(p.row)}`, 'Brand map');
    card.replaceChildren(h, x, el('p', 'hq-where', p.region && p.city !== p.country && !p.region.startsWith(p.city) ? `${p.city}, ${p.region}, ${p.country}` : p.where));
    if (p.note) { const n = el('p', 'hq-note'); n.append(...usdNodes(p.note)); card.append(n); }
    if (p.status && p.status.note) { const n = el('p', 'hq-note'); n.append(...usdNodes(p.status.note)); card.append(n); }
    if (p.price) { const pr = el('p', 'hq-price'); pr.append(...usdNodes(!p.price.startsWith('$') ? p.price : p.status && p.status.state !== 'closing' ? `Was typically ${p.price} new` : `Typically ${p.price} new`)); card.append(pr); }
    card.append(links);
    if (p.status) { const m = el('p', 'hq-status'); m.append(el('span', 'tag gone', p.status.label)); h.after(m); }
    card.setAttribute('aria-label', p.name);
  }
  small.addEventListener('change', () => { showCard(); redraw(); });
  // Escape goes one step back from anywhere on the page but the search boxes, which use it themselves.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]') || /^(input|select|textarea)$/i.test(e.target.tagName)) return;
    if (e.target !== document.body && !$('hq').contains(e.target)) return;
    if (back() || shown.kind === 'country' && (close(), true)) e.preventDefault();
  });

  // ---------- The map: where it is ----------
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, ratio = 1, view = {x: 0, y: 0, s: 80}, flight = 0, queued = 0, coarse = null, marks = [], ink = {}, near = null, far = 1;
  // Never far past the edges of the world, and never further out than shows every pin.
  function keep(v){
    const s = Math.max(far, Math.min(NEAREST, v.s)), hw = W / 2 / s, hh = H / 2 / s;
    const side = (c, a, b, half, more) => Math.max(Math.min(a + half, b - half) - more, Math.min(Math.max(a + half, b - half) + more, c));
    return {x: side(v.x, WORLD.x0, WORLD.x1, hw, 0), y: side(v.y, WORLD.y0, WORLD.y1, hh, hh * .24), s};
  }
  function look(v){ view = keep(v); redraw(); }
  const spot = p => [W / 2 + (p.x - view.x) * view.s, H / 2 + (p.y - view.y) * view.s];
  const place = ([px, py]) => [view.x + (px - W / 2) / view.s, view.y + (py - H / 2) / view.s];
  /** The view zoomed by a factor, with the place under p where it was; to: or moved there. */
  function zoomed(by, p = [W / 2, H / 2], to = p, from = view){
    const s = Math.max(far, Math.min(NEAREST, from.s * by)), x = from.x + (p[0] - W / 2) / from.s, y = from.y + (p[1] - H / 2) / from.s;
    return {x: x - (to[0] - W / 2) / s, y: y - (to[1] - H / 2) / s, s};
  }
  const zoomAt = (by, p, to) => look(zoomed(by, p, to));
  let flying = false;
  const halt = () => { cancelAnimationFrame(flight); goal = null; if (flying) { flying = false; side = null; redraw(); } };
  // A flight out, across and in again, as van Wijk and Nuij (2003) worked out looks smoothest.
  function fly(to){
    cancelAnimationFrame(flight); goal = null; flying = false; to = keep(to);
    if (still() || !W || document.hidden) return look(to);
    flying = true;
    const a = view, w0 = W / a.s, w1 = W / to.s, dx = to.x - a.x, dy = to.y - a.y, d = Math.hypot(dx, dy), R = 1.42;
    let at, S;
    if (d < 1e-6) { S = Math.log(w1 / w0) / R; at = t => ({...to, s: W / (w0 * Math.exp(R * t * S))}); }
    else {
      const b0 = (w1 * w1 - w0 * w0 + R ** 4 * d * d) / (2 * w0 * R * R * d), b1 = (w1 * w1 - w0 * w0 - R ** 4 * d * d) / (2 * w1 * R * R * d);
      const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
      S = (r1 - r0) / R;
      at = t => { const q = R * t * S + r0, u = w0 / (R * R * d) * (Math.cosh(r0) * Math.tanh(q) - Math.sinh(r0)); return {x: a.x + u * dx, y: a.y + u * dy, s: W * Math.cosh(q) / (w0 * Math.cosh(r0))}; };
    }
    const ms = Math.max(260, Math.min(1500, Math.abs(S) * 300)), from = performance.now();
    const step = now => { const t = Math.min(1, (now - from) / ms), e = t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2; if (t >= 1) { flying = false; side = null; } look(t < 1 ? at(e) : to); if (t < 1) flight = requestAnimationFrame(step); };
    flight = requestAnimationFrame(step);
  }
  const edge = () => Math.min(64, W * .12, H * .18);
  // All of a list's pins in sight. On a narrow map they are kept off the buttons along its foot.
  const around = (list, most, e = edge()) => {
    const low = W < 700 ? Math.max(e, 90) : e, v = frame(list.map(p => [p.x, p.y]), W - 2 * edge(), H - e - low, far, most);
    return {...v, y: v.y + (low - e) / 2 / v.s};
  };
  /** Where a list's brands stand as far apart as they can. Brands that share one address stay under one dot: then as near as gives
   * their fan room, and never further out than now. */
  function apart(of){
    if (!marksAt.whole(of)) return around(of, Math.min(NEAREST, marksAt.split(of) * 1.25));
    if (of.length === 1 || !ringFits(of.length)) return around(of, of[0].exact ? STREET : TOWN);
    const c = {x: of[0].x, y: of[0].y, s: Math.max(view.s, TOWN)};
    while (c.s < NEAREST && !roomy(marksAt(c.s).find(m => m.list.includes(of[0])), of.length, c, 200)) c.s = Math.min(NEAREST, c.s * 1.15);
    return c;
  }
  // Whether a dot has room to fan out: it holds nothing else, and no other mark is inside the ring, or beside it where the names go.
  const ring = n => fan(n, coarseTouch() ? 34 : 27), coarseTouch = () => matchMedia('(pointer:coarse)').matches;
  // A ring too large for the map isn't opened out: the dot stays one dot, and the list beside the map has its brands.
  const ringFits = n => { const {r} = ring(n); return 2 * r + 24 <= H && 2 * r + 180 <= W; };
  function roomy(k, n, v, beside = 0){
    if (k.list.length > n || !ringFits(n)) return false;
    const r = ring(n).r + 10;
    return marksAt(v.s).every(o => { const x = (o.x - k.x) * v.s, y = (o.y - k.y) * v.s; return o === k || Math.hypot(x, y) > r + o.r && (Math.abs(x) > r + beside || Math.abs(y) > r); });
  }
  const fit = (list, most) => { if (W && list.length) fly(around(list, most)); };
  const home = () => (pins.length ? around(pins, scaleAt(4), Math.min(edge(), 30)) : {x: 0, y: 0, s: far});
  const whole = () => fly(home());
  // A brand chosen from the list or the search: near enough to see its street, or its town when only that is known, and for its pin
  // to stand alone. Brands at one address fan out there.
  function goTo(p, go = fly){
    if (!W) return;
    let s = Math.max(p.exact ? STREET : PLACE, view.s); const mark = s => marksAt(s).find(m => m.list.includes(p));
    while (s < NEAREST && !marksAt.whole(mark(s).list)) s = Math.min(NEAREST, s * 1.15);
    const n = mark(s).list.length, fans = marksAt.whole(mark(s).list) && n > 1 && ringFits(n);
    if (fans) s = Math.max(s, apart(mark(s).list).s);
    // On a wide map the card is likely over the pin: the pin sits a little under the middle, to give it room.
    go({x: p.x, y: p.y - (small.matches ? 0 : fans ? Math.max(0, Math.min(H * .16, H / 2 - ring(n).r - 14)) : H * .16) / s, s});
  }

  // ---------- The map: drawing ----------
  // ground: what the pins stand on. 'outline' until the detailed map is there, 'map' with it, 'failed' when it can't be had.
  let ground = 'outline', real = null, veil = 1, shownAt = null, unveiled = 0, tried = 0;
  const TONES = ['land', 'sea', 'deep', 'ice', 'town', 'wood', 'park', 'building', 'wall', 'minor', 'major', 'motorway', 'rail', 'region', 'border', 'name', 'quiet'];
  function colours(){
    const css = getComputedStyle(stage), v = n => css.getPropertyValue('--hq-' + n).trim();
    for (const n of [...TONES, 'coast', 'mark', 'num', 'lit', 'litnum', 'ink', 'muted']) ink[n] = v(n);
    ink.font = css.fontFamily;
  }
  const note = $('hqFail');
  const notice = () => { note.hidden = ground !== 'failed' && ground !== 'slow'; note.textContent = note.hidden ? '' : ground === 'slow' ? 'The detailed map is slow to load. Every pin is here meanwhile.' : coarse ? "The detailed map didn't load, so this is a plain outline with every pin." : "The map didn't load, so the pins stand alone."; };
  /** Fetches the detailed map and puts it under the pins. */
  async function lay(){
    if (real || !W) return;
    tried = performance.now(); const box = $('hqGround');
    const failed = () => { real = null; ground = 'failed'; veil = 1; notice(); redraw(); };
    try {
      const {mapUnder} = await import('./hq-map.js');
      real = await mapUnder(box, view, ink, [...new Set(pins.map(p => p.city))], what => {
        if (what === 'failed') return failed();
        if (what === 'slow') { ground = 'slow'; return notice(); }
        ground = 'map'; unveiled = performance.now(); kept = ''; notice(); redraw();
      });
      if (ground === 'failed') real = null; else { shownAt = null; real.size(); redraw(); }
    } catch (e) { console.warn(e); failed(); }
  }
  // Tried again when the connection is back, and when the reader goes on using the map, but not more than twice a minute.
  const again = wait => { if (ground === 'failed' && performance.now() - tried > wait) { ground = 'outline'; lay(); } };
  addEventListener('online', () => again(1000));
  const cost = [];      // how long the last frames took to draw, for tools/hq-check.mjs
  const redraw = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; const from = performance.now(); if (ground === 'failed') again(30000); paint(); if (cost.push(performance.now() - from) > 240) cost.shift(); }); };

  function paint(){
    if (!W) return;
    // The ground first, drawn at once: the pins must never be a frame ahead of the streets they stand in.
    if (real && shownAt !== view) { real.show(view); shownAt = view; }
    veil = ground === 'map' ? still() ? 0 : Math.max(0, 1 - (performance.now() - unveiled) / 260) : 1;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.lineJoin = 'round'; ctx.clearRect(0, 0, W, H);
    if (veil) { ctx.globalAlpha = veil; outline(); ctx.globalAlpha = 1; if (veil < 1) redraw(); }

    // Each place under a mark that stands for several has a small dot of its own, so the map always shows where they all are.
    marks = marksAt(view.s);
    const put = marks.map(k => { const [x, y] = spot(k); return {k, x, y, r: k.r}; }).filter(o => o.x > -30 && o.x < W + 30 && o.y > -30 && o.y < H + 30);
    ctx.fillStyle = ink.mark; ctx.beginPath();
    for (const k of marks) if (k.spots.length > 1) for (const o of k.spots) { const [x, y] = spot(o); if (x > -3 && x < W + 3 && y > -3 && y < H + 3) { ctx.moveTo(x + 1.9, y); ctx.arc(x, y, 1.9, 0, 7); } }
    ctx.fill();

    const one = dot() && oneTown(shown.pins), lit = k => (open ? k.list.includes(open) : dot() && (holds(k.list, shown.pins) || one && holds(shown.pins, k.list)));
    for (const o of put) o.lit = lit(o.k);
    // An opened dot that no zoom can split fans out: its pins on a ring round it, each on a line to where it really is.
    const out = put.find(o => o.k.list.length > 1 && marksAt.whole(o.k.list) && (open ? o.lit : dot() && holds(o.k.list, shown.pins)) && (view.s > NEAREST * .98 && ringFits(o.k.list.length) || roomy(o.k, o.k.list.length, view)));
    if (!out || !fanned || fanned.list !== out.k.list) fanned = out ? {list: out.k.list, from: performance.now()} : null;
    let moving = flying;      // the card waits until the map and the fan have come to rest
    if (out) {
      const {at} = ring(out.k.list.length), t = still() ? 1 : Math.min(1, (performance.now() - fanned.from) / 180), e = 1 - (1 - t) ** 3;
      out.hub = true; ctx.beginPath();
      out.k.list.map((p, i) => ({p, i})).sort((p, q) => p.p.name.localeCompare(q.p.name)).forEach(({p}, i) => {
        const [dx, dy, side] = at[i], x = out.x + dx * e, y = out.y + dy * e;
        ctx.moveTo(out.x, out.y); ctx.lineTo(x, y);
        put.push({k: {list: [p], towns: 1, land: p.country, label: p.name}, x, y, r: radius(1), lit: p === open, side});
      });
      ctx.strokeStyle = ink.muted; ctx.lineWidth = 1; ctx.stroke();
      if (t < 1) { moving = true; redraw(); }
    }
    put.sort((p, q) => p.lit - q.lit || p.k.list.length - q.k.list.length);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const o of put) {
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fillStyle = o.lit ? ink.lit : ink.mark; ctx.fill();
      ctx.strokeStyle = ink.land; ctx.lineWidth = 1.5; ctx.stroke();
      if (same(o, near)) { ctx.beginPath(); ctx.arc(o.x, o.y, o.r + 3, 0, 7); ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.5; ctx.stroke(); }
      const n = o.k.list.length;
      if (n > 1) { ctx.font = `500 ${n < 10 ? 13.5 : n < 100 ? 13.5 : 14}px ${ink.font}`; ctx.fillStyle = o.lit ? ink.litnum : ink.num; ctx.fillText(n, o.x, o.y + .8); }
    }
    drawn = put;
    // The card stays by its pin, on the side where it hides least; it keeps to that side while the map moves.
    let hidden = null;
    if (open && !small.matches) {
      const o = put.find(o => o.lit && !o.hub) || put.find(o => o.lit), [x, y] = o ? [o.x, o.y] : spot(open), r = o ? o.r : 6, w = card.offsetWidth, h = card.offsetHeight;
      const at = beside(x, y, r, w, h, put, o, () => texts(put));
      card.style.transform = `translate(${Math.round(at[0])}px,${Math.round(at[1])}px)`;
      card.style.visibility = x < -20 || x > W + 20 || y < -20 || y > H + 20 ? 'hidden' : '';
      card.style.opacity = moving ? 0 : ''; if (moving) side = null;      // it settles once the map has
      hidden = moving ? null : [at[0] - 4, at[1] - 4, at[0] + w + 4, at[1] + h + 4];
    } else { card.style.transform = card.style.visibility = card.style.opacity = ''; }
    const said = texts(put, hidden);
    for (const t of said) {
      ctx.font = t.font; ctx.textAlign = 'left';
      ctx.strokeStyle = ink.land; ctx.lineWidth = 3.5; ctx.strokeText(t.text, t.x, t.y); ctx.fillStyle = t.colour; ctx.fillText(t.text, t.x, t.y);
    }
    scaleBar(); keepOff(put, said);
  }
  const same = (o, p) => !!o && !!p && o.k.list[0] === p.k.list[0] && o.k.list.length === p.k.list.length;
  let drawn = [], fanned = null, side = null;

  /** The small outline of the world: land, lakes, coasts and borders. */
  function outline(){
    ctx.fillStyle = coarse && view.s < ROUGH ? ink.sea : ink.land; ctx.fillRect(0, 0, W, H);
    if (!coarse || view.s >= ROUGH) return;
    const s = view.s, ox = W / 2 - s * view.x, oy = H / 2 - s * view.y, x0 = (-8 - ox) / s, x1 = (W + 8 - ox) / s, y0 = (-8 - oy) / s, y1 = (H + 8 - oy) / s;
    const seen = o => o.box[0] < x1 && o.box[2] > x0 && o.box[1] < y1 && o.box[3] > y0;
    const trace = (l, close) => {
      let px = s * l[0] + ox, py = s * l[1] + oy; ctx.moveTo(px, py);
      for (let i = 2, n = l.length; i < n; i += 2) {
        const x = s * l[i] + ox, y = s * l[i + 1] + oy;
        if (i < n - 2 && Math.abs(x - px) + Math.abs(y - py) < .7) continue;    // closer than a pixel can show
        ctx.lineTo(x, y); px = x; py = y;
      }
      if (close) ctx.closePath();
    };
    const lines = (list, colour, width) => { ctx.beginPath(); for (const o of list) if (seen(o)) for (const r of o.rings) trace(r); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); };
    ctx.beginPath(); for (const c of coarse.land) if (seen(c)) for (const r of c.rings) trace(r, true);
    ctx.fillStyle = ink.land; ctx.fill('evenodd');
    lines(coarse.border, ink.border, .9);
    ctx.beginPath(); for (const l of coarse.lakes) if (seen(l)) for (const r of l.rings) trace(r, true);
    ctx.fillStyle = ink.sea; ctx.fill('evenodd');
    lines(coarse.coast, ink.coast, .7);
    if (shown.kind === 'country' && ground !== 'map') { const c = coarse.land.find(c => c.name === (NAMES[shown.key] || shown.key)); if (c) lines([c], ink.ink, 1.6); }
  }

  // Tells the map under the pins what they cover, so that it writes its own names elsewhere. While the map moves this would change
  // with every frame, and each change makes it place its names again: it is told a few times a second at most.
  let kept = '', due = 0;
  function keepOff(put, said){
    if (ground !== 'map' || due) return;
    due = setTimeout(() => {
      due = 0; if (!real) return;
      const list = [], box = (o, x, y, w, h) => { const at = o.side && hub || o, [lon, lat] = unflat(at.k.x, at.k.y); list.push([lon, lat, Math.round((x - at.x) / 2) * 2, Math.round((y - at.y) / 2) * 2, Math.round(w), Math.round(h)]); };
      const put = drawn, hub = put.find(o => o.hub), named = new Set(spoken.map(t => t.own));
      for (const o of put) {
        // Beside a dot with its town's name the map must not write the name again: a little more room, until the streets show.
        const more = named.has(o) && o.k.list.length > 1 && view.s < OWN ? 26 : 2;
        box(o, o.x, o.y, 2 * (o.r + more), 2 * (o.r + more));
      }
      if (hub) { const {r} = ring(hub.k.list.length); box(hub, hub.x, hub.y, 2 * r, 2 * r); }      // no name between the lines of an opened dot
      for (const t of spoken) if (t.own) box(t.own, (t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2, t.box[2] - t.box[0] + 4, t.box[3] - t.box[1] + 2);
      const now = list.join(';'); if (now !== kept) { kept = now; real.keepOff(list); }
    }, 160);
    spoken = said;
  }
  let spoken = [];

  /** Where the card goes, [left, top]: over, beside or under its pin, whichever covers the fewest marks and names, the nearest
   * counting most. Never over its own pin, and off the zoom buttons where it can be. side: the place it has now. */
  function beside(x, y, r, w, h, put, own, names){
    const g = r + 11, mid = x - w / 2, half = y - h / 2, inX = v => Math.max(8, Math.min(W - w - 8, v)), inY = v => Math.max(8, Math.min(H - h - 8, v));
    const spots = [[inX(mid), y - g - h], [inX(x - 26), y - g - h], [inX(x + 26 - w), y - g - h], [x + g, inY(half)], [x - g - w, inY(half)], [x + g, inY(y - 26)], [x - g - w, inY(y - 26)], [x + g, inY(y + 26 - h)], [x - g - w, inY(y + 26 - h)], [inX(mid), y + g], [inX(x - 26), y + g], [inX(x + 26 - w), y + g]];
    if (own && own.side) {      // or past the whole fan its pin is in, names and all
      const f = names().filter(t => t.own && t.own.side).map(t => t.box).concat(put.filter(o => o.side).map(o => [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r]));
      const l = Math.min(...f.map(b => b[0])) - 8 - w, t = Math.min(...f.map(b => b[1])) - 8 - h, e = Math.max(...f.map(b => b[2])) + 8, b = Math.max(...f.map(b => b[3])) + 8;
      spots.push([inX(mid), t], [e, inY(half)], [l, inY(half)], [inX(mid), b]);
    }
    const fits = ([l, t]) => l >= 4 && t >= 4 && l + w <= W - 4 && t + h <= H - 4;
    if (side !== null && fits(spots[side])) return spots[side];
    const zoom = $('hqIn').parentNode, z = [zoom.offsetLeft, zoom.offsetTop, zoom.offsetLeft + zoom.offsetWidth, zoom.offsetTop + zoom.offsetHeight];
    const said = names(), over = ([l, t], q) => l < q[2] && l + w > q[0] && t < q[3] && t + h > q[1];
    let best = null, least = 1e9;
    spots.forEach((at, i) => {
      if (!fits(at)) return;
      let cost = i * .02 + (over(at, z) ? 5 : 0);
      for (const o of put) if (o !== own && over(at, [o.x - o.r - 3, o.y - o.r - 3, o.x + o.r + 3, o.y + o.r + 3])) cost += o.side || o.hub ? 9 : 1 + 3 / (1 + Math.hypot(o.x - x, o.y - y) / 60);
      for (const t of said) if (t.own && over(at, t.box)) cost += (t.own.side ? 6 : .5 + 1.5 / (1 + Math.hypot(t.own.x - x, t.own.y - y) / 60));
      if (cost < least) { least = cost; best = i; }
    });
    if (best === null) return [inX(mid), y - g - h > 8 ? y - g - h : y + g];
    side = best; return spots[best];
  }

  const wide = new Map();      // how wide each name is: measuring them again for every frame would cost more than drawing them
  const width = (font, text) => { const k = font + text; let w = wide.get(k); if (w === undefined) { ctx.font = font; wide.set(k, w = ctx.measureText(text).width); } return w; };
  // The map's own buttons, credit and scale bar: no name goes under them.
  const controls = () => [$('hqIn').parentNode, stage.parentNode.querySelector('.hq-credit'), measureBar].filter(e => e && !e.hidden && e.offsetWidth).map(e => [e.offsetLeft - 4, e.offsetTop - 4, e.offsetLeft + e.offsetWidth + 4, e.offsetTop + e.offsetHeight + 4]);
  const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split('/')[0];
  /** The names the page writes itself, in the order they claim their room: the marks' own and, on the outline, countries and towns.
   * None overlaps another, a mark or the card. The detailed map has its own names, and keeps them off these. */
  function texts(put, hidden){
    const all = [], taken = put.map(o => [o.x - o.r - 1, o.y - o.r - 1, o.x + o.r + 1, o.y + o.r + 1]), said = new Set(), alone = ground !== 'map';
    if (hidden) taken.push(hidden);
    taken.push(...controls());
    if (view.s > 2400) for (const k of marks) if (k.spots.length > 1) for (const p of k.spots) { const [x, y] = spot(p); if (x > 0 && x < W && y > 0 && y < H) taken.push([x - 2, y - 2, x + 2, y + 2]); }
    const free = q => q[0] > 3 && q[1] > 3 && q[2] < W - 3 && q[3] < H - 3 && !taken.some(t => t[0] < q[2] && t[2] > q[0] && t[1] < q[3] && t[3] > q[1]);
    const say = (text, font, colour, x, y, box, more) => { taken.push(box); all.push({text, font, colour, x, y, box, ...more}); };
    if (view.s >= 620) for (const o of [...put].sort((p, q) => !!q.side - !!p.side || q.lit - p.lit || q.k.list.length - p.k.list.length)) {
      const one = o.k.list.length === 1, names = o.k.list.map(p => p.name);
      const most = one || o.k.towns > 1 || o.k.list.length * 2 > towns.find(t => t[0] === o.k.place)[1].length;      // a town's name goes to the dot with most of it
      // The detailed map names the countries, and near by the towns too.
      const own = alone ? o.k.label : view.s < OWN ? o.k.town : '';
      if (!one && !alone && o.k.label !== o.k.town) continue;
      const text = one ? names[0] : most && own && !said.has(plain(own)) ? own : names.length === 2 ? names.join(', ') : `${names[0]} and ${names.length - 1} more`;
      if (o.hub || o.lit && open && !small.matches && !o.side) { said.add(plain(o.k.town || '')); continue; }      // its card or its fan says it
      if (one && view.s < 1500 && !o.side) continue;
      const font = `${one ? 400 : 500} 14px ${ink.font}`, w = width(font, text), g = o.r + 4, R = [o.x + g, o.y], L = [o.x - g - w, o.y];
      for (const [x, y] of o.side ? [o.side > 0 ? R : L] : [R, L, [o.x - w / 2, o.y - g - 7], [o.x - w / 2, o.y + g + 7]]) {
        const q = [x - 2, y - 8, x + w + 2, y + 8]; if (!free(q)) continue;
        say(text, font, ink.ink, x, y + .8, q, {own: o}); if (!one && text === own) said.add(plain(text)); if (text === o.k.land) said.add(plain(NAMES[text] || text)); break;
      }
    }
    if (!alone || !coarse) return all;
    if (view.s >= 620 && view.s < ROUGH) for (const c of coarse.land) {
      if (said.has(plain(c.name))) continue;
      const font = `400 15px ${ink.font}`, [x, y] = spot({x: c.at[0], y: c.at[1]}); if (x < 0 || x > W || y < 0 || y > H) continue;
      const w = width(font, c.name), q = [x - w / 2 - 3, y - 9, x + w / 2 + 3, y + 9];
      if ((c.box[2] - c.box[0]) * view.s < w * 1.05 || !free(q)) continue;
      say(c.name, font, ink.muted, x - w / 2, y, q);
    }
    // A town of offices, once its own dot has split and no longer names it.
    const quiet = `400 12.5px ${ink.font}`;
    if (view.s >= 12000) for (const [, of] of towns) {
      if (of.length < 2 || said.has(plain(of[0].city))) continue;
      const [x, y] = spot({x: of.reduce((n, p) => n + p.x, 0) / of.length, y: of.reduce((n, p) => n + p.y, 0) / of.length}); if (x < 0 || x > W || y < 0 || y > H) continue;
      const w = width(quiet, of[0].city);
      for (const t of [0, -22, 22, -44, 44, -66, 66]) { const q = [x - w / 2 - 2, y + t - 7, x + w / 2 + 2, y + t + 7]; if (free(q)) { say(of[0].city, quiet, ink.muted, x - w / 2, y + t + .6, q); break; } }
    }
    return all;
  }
  // How long a round distance is on the map, once it is near enough for one to mean something.
  const measureBar = $('hqBar'); let barred = '';
  function scaleBar(){
    if (view.s < 6000) { if (barred) { barred = ''; measureBar.hidden = true; } return; }
    const each = metres(view.s, view.y), max = each * 110, ten = 10 ** Math.floor(Math.log10(max)), n = [5, 2, 1].find(k => k * ten <= max) * ten, text = n >= 1000 ? `${n / 1000} km` : `${n} m`, now = text + Math.round(n / each);
    if (now === barred) return;
    barred = now; measureBar.hidden = false; measureBar.textContent = text; measureBar.style.width = `${Math.round(n / each)}px`;
  }

  // ---------- The map: the pointer, the wheel and the keyboard ----------
  const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const under = ([x, y], room) => { let best = null, far = 1e9; for (const o of drawn) { const d = Math.hypot(o.x - x, o.y - y) - o.r; if (d < room && d < far) { best = o; far = d; } } return best; };
  function press(o){
    tip.hidden = true;
    const k = o && o.k;
    if (!k) back();
    else if (k.list.length === 1) { if (k.list[0] === open) closeBrand(); else openBrand(k.list[0], 'map'); }
    else if (dot() && holds(k.list, shown.pins)) close();
    else if (open && k.list.includes(open)) closeBrand();
    else showDot(k);
  }
  function hover(o, x){
    if (same(o, near) || !o && !near) return;
    near = o; canvas.style.cursor = o ? 'pointer' : ''; redraw();
    tip.hidden = !o || o.hub || !!o.side || o.k.list.length === 1 && o.k.list[0] === open;
    if (tip.hidden) return;
    const n = o.k.list.length, some = o.k.list.slice(0, n > 6 ? 5 : 6).map(p => p.name).join(', ');
    tip.replaceChildren(el('b', '', n === 1 ? o.k.list[0].name : o.k.towns === 1 ? o.k.town : `${plural(n, 'brand')} in ${o.k.towns} towns`), el('span', '', n === 1 ? o.k.list[0].where : n > 6 ? `${some} and ${n - 5} more` : some));
    const w = tip.offsetWidth, h = tip.offsetHeight, top = o.y - o.r - 10 - h;
    tip.style.transform = `translate(${Math.round(Math.max(6, Math.min(W - w - 6, o.x - w / 2)))}px,${Math.round(top > 6 ? top : o.y + o.r + 10)}px)`;
  }
  const down = new Map(); let moved = 0, speed = null, last = 0;
  canvas.addEventListener('pointerdown', e => {
    if (e.button || performance.now() - opened < 350) return;      // the second press of a double one, on a dot that has just opened
    halt(); canvas.setPointerCapture(e.pointerId); down.set(e.pointerId, at(e)); hover(null);
    if (down.size === 1) moved = 0; else moved = 99;
    speed = [0, 0]; last = performance.now();
  });
  canvas.addEventListener('pointermove', e => {
    const p = at(e);
    if (!down.has(e.pointerId)) { if (e.pointerType === 'mouse' && !e.buttons) hover(under(p, 3)); return; }
    const was = down.get(e.pointerId), other = [...down].find(([id]) => id !== e.pointerId);
    down.set(e.pointerId, p);
    if (other) {
      const o = other[1], mid = q => [(q[0] + o[0]) / 2, (q[1] + o[1]) / 2], gap = q => Math.max(12, Math.hypot(q[0] - o[0], q[1] - o[1]));
      zoomAt(gap(p) / gap(was), mid(was), mid(p)); return;
    }
    moved += Math.hypot(p[0] - was[0], p[1] - was[1]);
    if (moved < (e.pointerType === 'mouse' ? 4 : 9)) return;
    canvas.style.cursor = 'grabbing'; zoomAt(1, was, p);
    const now = performance.now(), dt = Math.max(4, now - last); last = now;
    speed = [.7 * speed[0] + .3 * (p[0] - was[0]) / dt, .7 * speed[1] + .3 * (p[1] - was[1]) / dt];
  });
  const up = e => {
    if (!down.delete(e.pointerId)) return;
    canvas.style.cursor = '';
    if (e.type === 'pointercancel' || down.size) return;
    if (moved < (e.pointerType === 'mouse' ? 4 : 9)) { press(under(at(e), e.pointerType === 'mouse' ? 3 : 14)); return; }
    // Let go while moving, it runs on a little.
    if (moved === 99 || still() || performance.now() - last > 60 || Math.hypot(...speed) < .15) return;
    let t0 = performance.now(), [vx, vy] = speed;
    const glide = now => { const dt = Math.min(40, now - t0); t0 = now; const f = Math.exp(-dt / 190); vx *= f; vy *= f; zoomAt(1, undefined, [W / 2 + vx * dt, H / 2 + vy * dt]); if (Math.hypot(vx, vy) > .02) flight = requestAnimationFrame(glide); };
    flight = requestAnimationFrame(glide);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (!down.size) hover(null); });
  // The wheel turns in steps; the map follows them smoothly, with the place under the pointer where it was.
  let goal = null;
  const follow = () => {
    if (!goal) return; const left = Math.log(goal.s / view.s);
    if (Math.abs(left) < .004 || still()) { zoomAt(goal.s / view.s, goal.at); goal = null; return; }
    zoomAt(Math.exp(left * .26), goal.at); flight = requestAnimationFrame(follow);
  };
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); const from = goal ? goal.s : view.s; halt(); hover(null);
    const step = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1);
    goal = {s: Math.max(far, Math.min(NEAREST, from * Math.exp(-Math.max(-240, Math.min(240, step)) * (e.ctrlKey ? .01 : .0032)))), at: at(e)};
    follow();
  }, {passive: false});
  canvas.addEventListener('dblclick', e => { const p = at(e); if (!under(p, 4) && performance.now() - opened > 700) fly(zoomed(2.2, p)); });
  // A pinch on a trackpad in Safari comes as its own kind of event, and with fingers on the glass as well as the pointers.
  let pinch = 1;
  canvas.addEventListener('gesturestart', e => { e.preventDefault(); pinch = 1; });
  canvas.addEventListener('gesturechange', e => { e.preventDefault(); if (!down.size) zoomAt(e.scale / pinch, at(e)); pinch = e.scale; });
  stage.addEventListener('keydown', e => {
    if (e.target !== stage || e.ctrlKey || e.metaKey || e.altKey) return;
    const by = {ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key];
    if (by) zoomAt(1, undefined, [W / 2 + by[0] * 90, H / 2 + by[1] * 90]);
    else if (e.key === '+' || e.key === '=') fly(zoomed(1.7)); else if (e.key === '-') fly(zoomed(1 / 1.7)); else if (e.key === '0') whole(); else return;
    e.preventDefault();
  });
  $('hqIn').addEventListener('click', () => fly(zoomed(2))); $('hqOut').addEventListener('click', () => fly(zoomed(.5)));
  $('hqWhole').addEventListener('click', () => { closeBrand(); if (shown.kind !== 'all') show({kind: 'all', pins}); whole(); });

  // ---------- The search ----------
  const q = $('hqQ'), found = $('hqFound');
  const entries = [
    ...towns.map(([place, of]) => ({name: FIND.prep(of[0].city), sub: FIND.prep(of[0].country), side: `${of[0].country}, ${plural(of.length, 'brand')}`, go: () => showTown(place, true)})),
    ...countries.map(([name, of]) => ({name: FIND.prep(name), sub: null, side: plural(of.length, 'brand'), go: () => showCountry(name, true)})),
    ...pins.map(p => ({name: FIND.prep(p.name), sub: FIND.prep(p.was ? `${p.was} ${p.city}` : p.city), side: p.status ? `${p.status.label}, ${p.where}` : p.where, go: () => openBrand(p)})),
  ];
  let hits = [], on = -1;
  const shut = () => { found.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); on = -1; };
  const point = i => { on = i; [...found.children].forEach((n, k) => { n.classList.toggle('on', k === i); n.setAttribute('aria-selected', String(k === i)); }); if (i < 0) q.removeAttribute('aria-activedescendant'); else { q.setAttribute('aria-activedescendant', 'hqHit' + i); found.children[i].scrollIntoView({block: 'nearest'}); } };
  function search(){
    const words = FIND.words(q.value);
    if (!q.value.trim()) return shut();
    hits = words.length ? FIND.all(words, entries).sort((a, b) => b.s - a.s).filter((h, i, all) => h.s >= all[0].s * .6).slice(0, 12).map(h => h.e) : [];
    found.replaceChildren(...hits.map((e, i) => {
      const o = el('div', 'hq-hit'), n = el('b'), set = FIND.marks(words, e.name, e.sub)[0], text = e.name.text;
      o.id = 'hqHit' + i; o.setAttribute('role', 'option');
      for (let k = 0; k < text.length;) { const on = set.has(k); let j = k; while (j < text.length && set.has(j) === on) j++; n.append(on ? el('mark', '', text.slice(k, j)) : text.slice(k, j)); k = j; }
      o.append(n, ' ', el('span', '', e.side));
      o.addEventListener('pointerdown', ev => ev.preventDefault()); o.addEventListener('click', () => take(i));
      return o;
    }));
    if (!hits.length) found.append(el('p', 'hq-none', 'No brand or town by that name.'));
    say(hits.length ? plural(hits.length, 'match', 'matches') : 'No brand or town by that name.');
    found.hidden = false; q.setAttribute('aria-expanded', 'true'); found.scrollTop = 0; point(hits.length ? 0 : -1);
  }
  const take = i => { const e = hits[i]; if (!e) return; q.value = ''; shut(); q.blur(); e.go(); };
  q.addEventListener('input', search); q.addEventListener('focus', () => { if (q.value) search(); });
  // With a phone's keyboard up and the box or its matches too low for it, the box goes to the top of what is left and the
  // matches take the rest (.hq-find.kb in hq.css).
  const finder = q.parentElement;
  function raise(){
    const room = document.activeElement === q && keyboard();
    const low = !!room && (finder.classList.contains('kb') || room.top > 0 || q.getBoundingClientRect().bottom + 150 > room.height);
    finder.classList.toggle('kb', low);
    finder.style.top = low ? `${room.top}px` : '';
    found.style.maxHeight = low ? `${room.height - q.offsetHeight}px` : '';
  }
  let unwatch = null;
  q.addEventListener('focus', () => { unwatch = unwatch || watchKeyboard(raise); raise(); });
  q.addEventListener('blur', () => setTimeout(() => { if (document.activeElement === q) return; if (unwatch) unwatch(); unwatch = null; raise(); shut(); }, 80));
  q.addEventListener('keydown', e => {
    const n = hits.length;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !found.hidden && n) { e.preventDefault(); point((on + (e.key === 'ArrowDown' ? 1 : n - 1)) % n); }
    else if (e.key === 'Enter' && !found.hidden) { e.preventDefault(); take(on); }
    else if (e.key === 'Escape' && (q.value || !found.hidden)) { e.preventDefault(); q.value = ''; shut(); }
  });

  // ---------- Start ----------
  // What the address asks for. Without a map yet (no size), the first measure goes there.
  const ask = new URLSearchParams(location.search), first = {brand: pins.find(p => brandSlug(p.name) === ask.get('brand')) || pins.find(p => p.was && brandSlug(p.was) === ask.get('brand')), town: towns.find(t => townSlug(t[1][0]) === ask.get('town')), country: countries.find(c => c[0] === ask.get('country'))};
  list(); q.disabled = false;
  let begun = false;
  function measure(){
    const w = stage.clientWidth, h = stage.clientHeight, r = Math.min(2, devicePixelRatio || 1);
    if (!w || !h || w === W && h === H && r === ratio) return;
    const whole0 = begun && view.s <= far * 1.02;
    W = w; H = h; ratio = r; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
    far = 1; far = pins.length ? home().s : W / TURN;
    if (!begun) {
      begun = true; view = keep(home());
      if (first.brand) { open = first.brand; showCard(); goTo(open, look); }
      else if (first.town) { shown = {...townOf(first.town), from: shown}; list(); view = keep(apart(first.town[1])); }
      else if (first.country) { shown = {kind: 'country', key: first.country[0], title: first.country[0], pins: first.country[1], from: shown}; list(); view = keep(around(first.country[1], LAND)); }
      address(); look(view);
    } else view = keep(whole0 ? home() : view);
    if (real) { real.size(); shownAt = null; }
    paint();      // at once: a canvas that changes size is blank
  }
  colours(); new ResizeObserver(measure).observe(stage); measure();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { colours(); if (real) { real.colour(ink); kept = ''; } redraw(); });      // new rules forget what the pins cover
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
  // For tools/hq-check.mjs: where a place is drawn, and the marks on the screen.
  stage.hq = {pins, cost, get view(){ return view; }, look, spot: p => spot(p), place, marks: () => drawn.map(o => ({x: o.x, y: o.y, r: o.r, lit: o.lit, hub: !!o.hub, leg: !!o.side, names: o.k.list.map(p => p.name)})), texts: () => texts(drawn).map(t => ({text: t.text, box: t.box, of: t.own ? 'pin' : 'place'})), get ground(){ return ground; }, get map(){ return real && real.map; }, get still(){ return !queued && !flying && !goal; }};
  // The detailed map comes once the pins are on the screen, so that it never holds them up, and only when the map is in sight.
  const seen = new IntersectionObserver(all => { if (all.some(e => e.isIntersecting)) { seen.disconnect(); requestAnimationFrame(() => setTimeout(lay)); } });
  try {
    const r = await fetch(SITE_BASE + 'world/world.json'); if (!r.ok) throw new Error(`world.json: ${r.status}`);
    coarse = readMap(await r.json()); redraw();
  } catch (e) { console.warn(e); }
  seen.observe(stage);
}
