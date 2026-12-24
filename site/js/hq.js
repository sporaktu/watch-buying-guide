// The Headquarters page: a world map with a pin on every brand's head office, a list of the same brands by country, and a
// search for a brand or a town. The list and the search hold everything the map does, for a keyboard and a screen reader.
//
// The map is drawn on a canvas from outlines that come with the site (site/world/): nothing is asked of any map service. The
// coarse outlines come with the page and the fine ones the first time the reader zooms in. The sums are in hq-geo.js.
// The address says what is open: ?brand=tudor, ?town=le-locle, ?country=Japan.
import { FIND } from './find.js';
import { $, still, brandSlug, quietFocus, SITE_BASE } from './util.js';
import { pathOf } from './pages.js';
import { setAddress } from './sections.js';
import { data } from './data.js';
import { WORLD, matrix, hold, frame, readMap, pinsOf, clusterer } from './hq-geo.js';

const FINE = 900, NEAREST = 42000, TOWN = 9000;    // pixels for each Earth radius: fine outlines from here; no closer than 150 m a pixel; a town
const NAMES = {USA: 'United States of America', UK: 'United Kingdom', 'Czech Republic': 'Czechia'};
const plural = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const button = (cls, text, act) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', act); return b; };
const by = (list, key) => { const m = new Map(); for (const p of list) { const k = p[key], o = m.get(k); if (o) o.push(p); else m.set(k, [p]); } return [...m].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])); };

export async function init(){
  const stage = $('hqMap'), canvas = stage.querySelector('canvas'), panel = $('hqList'), live = $('hqLive'), card = $('hqCard'), tip = $('hqTip');
  let pins;
  try { pins = pinsOf(await data('brands')); }
  catch (e) { panel.replaceChildren(el('p', 'hq-none', "The list didn't load. Check your connection and reload the page.")); throw e; }
  const countries = by(pins, 'country'), towns = by(pins, 'place'), marksAt = clusterer(pins);
  const townSlug = p => brandSlug(p.city);

  // ---------- What is chosen ----------
  // shown: the list under the map, {kind: 'all' | 'country' | 'town' | 'near', key, title, pins}. open: the brand whose card is up.
  let shown = {kind: 'all', pins}, open = null, came = null;
  const small = matchMedia('(max-width:599.98px),(max-height:500px)');      // the card takes the list's place, not the map's
  const address = () => setAddress('hq', open ? {brand: brandSlug(open.name)} : shown.kind === 'town' ? {town: townSlug(shown.pins[0])} : shown.kind === 'country' ? {country: shown.key} : {});
  const say = text => { live.textContent = text; };

  function show(next, focus){
    shown = next; open = null; list(); showCard(); address(); redraw();
    if (next.kind !== 'all') say(`${next.title}: ${plural(next.pins.length, 'brand')}`);
    if (focus) quietFocus(panel.querySelector('h2'));
  }
  const showAll = focus => {
    const was = shown.key; show({kind: 'all', pins});
    if (focus) { const b = [...panel.querySelectorAll('.hq-lands button')].find(b => b.dataset.land === was); (b || panel.querySelector('h2')).focus({preventScroll: false}); }
  };
  function showCountry(name, focus){
    const c = countries.find(c => c[0] === name); if (!c) return;
    show({kind: 'country', key: name, title: name, pins: c[1]}, focus);
    fit(c[1], 16000);
  }
  function showTown(place, focus){
    const t = towns.find(t => t[0] === place); if (!t) return;
    show({kind: 'town', key: t[1][0].country, place, title: t[1][0].city, pins: t[1]}, focus);
    if (W) fly(townView(t));
  }
  function showNear(mark){
    const lands = by(mark.list, 'country'), title = lands.length === 1 ? `${mark.town} and nearby`
      : lands.length === 2 ? `${lands[0][0]} and ${lands[1][0]}` : `${lands[0][0]}, ${lands[1][0]} and ${lands.length - 2} more`;
    show({kind: 'near', title, pins: pins.filter(p => mark.list.includes(p))});
    fit(mark.list, NEAREST);
  }
  // from: 'map' when its own pin was pressed: the map stays as it is. Else the map goes to it.
  function openBrand(p, from){
    came = document.activeElement; open = p; showCard(); address(); redraw();
    const where = `${p.name}: ${p.where}`;
    if (from === 'map') say(where); else { goTo(p); quietFocus(card.querySelector('h2')); }
  }
  function closeBrand(){
    if (!open) return;
    const had = card.contains(document.activeElement); open = null; showCard(); address(); redraw();
    if (had) (came && came.isConnected && came !== document.body ? came : stage).focus({preventScroll: true});
  }

  // ---------- The list ----------
  const brandButton = p => { const b = button('hq-b', p.name, () => openBrand(p)); return b; };
  function townRows(list, linked){
    const box = el('div', 'hq-towns');
    for (const [place, of] of by(list, 'place')) {
      const row = el('section', 'hq-town'), h = el('h3');
      if (linked) h.append(button('', of[0].city, () => showTown(place, true))); else h.textContent = of[0].city;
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
        const li = el('li'), b = button('', '', () => showCountry(name, true));
        b.dataset.land = name; b.append(el('span', '', name), ' ', el('b', '', of.length)); b.setAttribute('aria-label', `${name}, ${plural(of.length, 'brand')}`);
        li.append(b); ul.append(li);
      }
      body.append(ul);
    } else {
      h.textContent = shown.title;
      head.append(h, el('p', '', plural(shown.pins.length, 'brand')));
      const acts = el('div', 'hq-acts');
      if (shown.kind === 'town') acts.append(button('', `All of ${shown.key}`, () => showCountry(shown.key, true)));
      acts.append(button('', 'All countries', () => { showAll(true); whole(); }));
      head.append(acts);
      if (shown.kind === 'town') { const ul = el('ul', 'hq-one'); for (const p of shown.pins) { const li = el('li'); li.append(brandButton(p)); ul.append(li); } body.append(ul); }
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
    if (p.note) card.append(el('p', 'hq-note', p.note));
    if (p.status && p.status.note) card.append(el('p', 'hq-note', p.status.note));
    if (p.price) card.append(el('p', 'hq-price', !p.price.startsWith('$') ? p.price : p.status && p.status.state !== 'closing' ? `Was typically ${p.price} new` : `Typically ${p.price} new`));
    card.append(links);
    if (p.status) { const m = el('p', 'hq-status'); m.append(el('span', 'tag gone', p.status.label)); h.after(m); }
    card.setAttribute('aria-label', p.name);
  }
  small.addEventListener('change', () => { showCard(); redraw(); });
  card.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeBrand(); } });

  // ---------- The map: where it is ----------
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, ratio = 1, view = {x: 0, y: 0, s: 200}, flight = 0, queued = 0, coarse = null, fine = null, asked = null, marks = [], ink = {}, near = null;
  const least = () => Math.min(W / (WORLD.x1 - WORLD.x0), H / (WORLD.y1 - WORLD.y0));
  // Never far past the edges of the world, and never closer or further than the map has something to show.
  function keep(v){
    const s = Math.max(least(), Math.min(NEAREST, v.s)), hw = W / 2 / s, hh = H / 2 / s;
    const side = (c, a, b, half) => Math.max(Math.min(a + half, b - half) - half * .24, Math.min(Math.max(a + half, b - half) + half * .24, c));
    return {x: side(v.x, WORLD.x0, WORLD.x1, hw), y: side(v.y, WORLD.y0, WORLD.y1, hh), s};
  }
  function look(v){ view = keep(v); if (view.s > FINE * .7) getFine(); redraw(); }
  const spot = (p, m = matrix(view.x, view.y, view.s)) => { const y = p.y - view.y; return [W / 2 + m[0] * (p.x - view.x) + m[1] * y, H / 2 + m[2] * y]; };
  const place = ([px, py]) => { const [a, b, d] = matrix(view.x, view.y, view.s), y = (py - H / 2) / d; return [view.x + (px - W / 2 - b * y) / a, view.y + y]; };
  /** The view zoomed by a factor, with the place under p where it was; to: or moved there. */
  function zoomed(by, p = [W / 2, H / 2], to = p){
    const s = Math.max(least(), Math.min(NEAREST, view.s * by)), c = hold(place(p), to[0] - W / 2, to[1] - H / 2, s, [view.x, view.y]);
    return {x: c[0], y: c[1], s};
  }
  const zoomAt = (by, p, to) => look(zoomed(by, p, to));
  // A flight out, across and in again, as van Wijk and Nuij (2003) worked out looks smoothest.
  function fly(to){
    cancelAnimationFrame(flight); to = keep(to);
    if (still() || !W || document.hidden) return look(to);
    const a = view, w0 = W / a.s, w1 = W / to.s, dx = to.x - a.x, dy = to.y - a.y, d = Math.hypot(dx, dy), R = 1.42;
    let at, S;
    if (d < 1e-6) { S = Math.log(w1 / w0) / R; at = t => ({...to, s: W / (w0 * Math.exp(R * t * S))}); }
    else {
      const b0 = (w1 * w1 - w0 * w0 + R ** 4 * d * d) / (2 * w0 * R * R * d), b1 = (w1 * w1 - w0 * w0 - R ** 4 * d * d) / (2 * w1 * R * R * d);
      const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
      S = (r1 - r0) / R;
      at = t => { const q = R * t * S + r0, u = w0 / (R * R * d) * (Math.cosh(r0) * Math.tanh(q) - Math.sinh(r0)); return {x: a.x + u * dx, y: a.y + u * dy, s: W * Math.cosh(q) / (w0 * Math.cosh(r0))}; };
    }
    const ms = Math.max(260, Math.min(1100, Math.abs(S) * 330)), from = performance.now();
    const step = now => { const t = Math.min(1, (now - from) / ms), e = t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2; look(t < 1 ? at(e) : to); if (t < 1) flight = requestAnimationFrame(step); };
    flight = requestAnimationFrame(step);
  }
  const edge = () => Math.min(64, W * .12, H * .18);
  // All of a list's pins in sight. On a narrow map they are kept off the buttons along its foot.
  const around = (list, most) => {
    const e = edge(), low = W < 700 ? Math.max(e, 90) : e, v = frame(list.map(p => [p.x, p.y]), W - 2 * e, H - e - low, least(), most);
    return {...v, y: v.y + (low - e) / 2 / matrix(v.x, v.y, v.s)[2]};
  };
  /** A town with all its pins in sight, and close enough for its mark to stand clear of the next town's. An outlying brand or two
   * may stay in it: Geneva is not worth leaving Switzerland's outline for. */
  function townView([place, of]){
    let v = around(of, TOWN); const mixed = k => { const own = k.list.filter(p => p.place === place).length; return own && k.list.length - own > k.list.length * .15; };
    while (v.s < NEAREST && marksAt(v.s).some(mixed)) v = {...v, s: Math.min(NEAREST, v.s * 1.15)};
    return v;
  }
  const fit = (list, most) => { if (W && list.length) fly(around(list, most)); };
  const home = () => (pins.length ? around(pins, FINE) : {x: 0, y: 0, s: least()});
  const whole = () => fly(home());
  // A brand chosen from the list or the search: close enough for its town to have a mark of its own.
  function goTo(p){
    if (!W) return;
    let s = Math.max(2400, Math.min(view.s, NEAREST));
    while (s < TOWN * 1.6 && marksAt(s).find(m => m.list.includes(p)).towns > 1) s *= 1.15;
    // On a wide map the card is over the pin: the pin sits a little under the middle, to give it room.
    const c = hold([p.x, p.y], 0, small.matches ? 0 : H * .16, s, [p.x, p.y]);
    fly({x: c[0], y: c[1], s});
  }

  // ---------- The map: drawing ----------
  function getFine(){
    return asked || (asked = fetch(SITE_BASE + 'world/near.json').then(r => { if (!r.ok) throw new Error(`near.json: ${r.status}`); return r.json(); })
      .then(f => { fine = readMap(f); redraw(); }, e => { asked = null; console.warn(e); }));
  }
  function colours(){
    const css = getComputedStyle(stage), v = n => css.getPropertyValue('--hq-' + n).trim();
    for (const n of ['sea', 'land', 'coast', 'border', 'mark', 'num', 'lit', 'litnum', 'ink', 'muted']) ink[n] = v(n);
    ink.font = css.fontFamily;
  }
  const cost = [];      // how long the last frames took to draw, for tools/hq-check.mjs
  const redraw = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; const from = performance.now(); paint(); if (cost.push(performance.now() - from) > 240) cost.shift(); }); };

  function paint(){
    if (!W) return;
    const m = matrix(view.x, view.y, view.s), [a, b, d] = m, ox = W / 2 - a * view.x - b * view.y, oy = H / 2 - d * view.y;
    // The part of the flat map in the window, for leaving out what is not.
    const y0 = (-8 - oy) / d, y1 = (H + 8 - oy) / d, xs = [(-8 - ox - b * y0) / a, (-8 - ox - b * y1) / a, (W + 8 - ox - b * y0) / a, (W + 8 - ox - b * y1) / a], x0 = Math.min(...xs), x1 = Math.max(...xs);
    const seen = o => o.box[0] < x1 && o.box[2] > x0 && o.box[1] < y1 && o.box[3] > y0;
    const trace = (l, close) => {
      let px = a * l[0] + b * l[1] + ox, py = d * l[1] + oy; ctx.moveTo(px, py);
      for (let i = 2, n = l.length; i < n; i += 2) {
        const y = d * l[i + 1] + oy, x = a * l[i] + b * l[i + 1] + ox;
        if (i < n - 2 && Math.abs(x - px) + Math.abs(y - py) < .7) continue;    // closer than a pixel can show
        ctx.lineTo(x, y); px = x; py = y;
      }
      if (close) ctx.closePath();
    };
    const lines = (list, colour, width) => { ctx.beginPath(); for (const o of list) if (seen(o)) for (const r of o.rings) trace(r); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); };

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.lineJoin = 'round';
    ctx.fillStyle = ink.sea; ctx.fillRect(0, 0, W, H);
    const map = view.s >= FINE && fine || coarse;
    if (map) {
      ctx.beginPath(); for (const c of map.land) if (seen(c)) for (const r of c.rings) trace(r, true);
      ctx.fillStyle = ink.land; ctx.fill('evenodd');
      if (view.s >= 1800) lines(map.inner, ink.border, .6);
      lines(map.border, ink.border, view.s >= FINE ? 1.4 : .8);
      ctx.beginPath(); for (const l of map.lakes) if (seen(l)) for (const r of l.rings) trace(r, true);
      ctx.fillStyle = ink.sea; ctx.fill('evenodd'); ctx.strokeStyle = ink.coast; ctx.lineWidth = .7; ctx.stroke();
      lines(map.coast, ink.coast, view.s >= FINE ? 1 : .7);
      if (shown.kind === 'country') { const c = map.land.find(c => c.name === (NAMES[shown.key] || shown.key)); if (c) lines([c], ink.ink, 2); }
    }

    // Each place under a mark that stands for several has a small dot of its own, so the map always shows where they all are.
    marks = marksAt(view.s);
    const put = marks.map(k => { const [x, y] = spot(k, m); return {k, x, y, r: k.r}; }).filter(o => o.x > -30 && o.x < W + 30 && o.y > -30 && o.y < H + 30);
    ctx.fillStyle = ink.mark; ctx.beginPath();
    for (const k of marks) if (k.spots.length > 1) for (const o of k.spots) { const [x, y] = spot(o, m); if (x > -3 && x < W + 3 && y > -3 && y < H + 3) { ctx.moveTo(x + 1.9, y); ctx.arc(x, y, 1.9, 0, 7); } }
    ctx.fill();

    const lit = k => (open ? k.list.includes(open) : shown.kind === 'town' && k.list.some(p => p.place === shown.place));
    for (const o of put) o.lit = lit(o.k);
    put.sort((p, q) => p.lit - q.lit || p.k.list.length - q.k.list.length);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const o of put) {
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fillStyle = o.lit ? ink.lit : ink.mark; ctx.fill();
      ctx.strokeStyle = ink.land; ctx.lineWidth = 1.5; ctx.stroke();
      if (o === near) { ctx.beginPath(); ctx.arc(o.x, o.y, o.r + 3, 0, 7); ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.5; ctx.stroke(); }
      const n = o.k.list.length;
      if (n > 1) { ctx.font = `500 ${n < 10 ? 13.5 : n < 100 ? 13.5 : 14}px ${ink.font}`; ctx.fillStyle = o.lit ? ink.litnum : ink.num; ctx.fillText(n, o.x, o.y + .8); }
    }
    names(put, map, m);
    drawn = put;
    // The card stays by its pin.
    if (open && !small.matches) {
      const o = put.find(o => o.lit), [x, y] = o ? [o.x, o.y] : spot(open, m), r = o ? o.r : 6, w = card.offsetWidth, h = card.offsetHeight;
      const up = y - r - 10 - h > 8, left = Math.max(8, Math.min(W - w - 8, x - w / 2)), top = up ? y - r - 10 - h : y + r + 10;
      card.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
      card.style.visibility = x < -20 || x > W + 20 || y < -20 || y > H + 20 || top + h > H + 60 ? 'hidden' : '';
    } else { card.style.transform = card.style.visibility = ''; }
  }
  let drawn = [];
  // Names beside the marks once there is room, largest first, and the countries' names behind them. None overlaps another or a mark.
  function names(put, map, m){
    if (view.s < 620) return;
    const taken = put.map(o => [o.x - o.r - 1, o.y - o.r - 1, o.x + o.r + 1, o.y + o.r + 1]);
    const free = q => q[0] > 3 && q[1] > 3 && q[2] < W - 3 && q[3] < H - 3 && !taken.some(t => t[0] < q[2] && t[2] > q[0] && t[1] < q[3] && t[3] > q[1]);
    const write = (text, x, y, colour) => { ctx.strokeStyle = ink.land; ctx.lineWidth = 3.5; ctx.strokeText(text, x, y); ctx.fillStyle = colour; ctx.fillText(text, x, y); };
    ctx.textAlign = 'left'; const said = new Set();
    for (const o of [...put].sort((p, q) => q.lit - p.lit || q.k.list.length - p.k.list.length)) {
      if (o.lit && open && !small.matches) continue;      // its card says it
      const one = o.k.list.length === 1, text = one ? o.k.list[0].name : o.k.label;
      if (one && view.s < 1500) continue;
      if (text === o.k.land) said.add(NAMES[text] || text);
      ctx.font = `${one ? 400 : 500} 14px ${ink.font}`;
      const w = ctx.measureText(text).width, g = o.r + 4;
      for (const [x, y] of [[o.x + g, o.y], [o.x - g - w, o.y], [o.x - w / 2, o.y - g - 7], [o.x - w / 2, o.y + g + 7]]) {
        const q = [x - 2, y - 8, x + w + 2, y + 8]; if (!free(q)) continue;
        taken.push(q); write(text, x, y + .8, ink.ink); break;
      }
    }
    if (!map || view.s > 14000) return;
    ctx.textAlign = 'center'; ctx.font = `400 15px ${ink.font}`;
    for (const c of map.land) {
      if (said.has(c.name)) continue;
      const [x, y] = spot({x: c.at[0], y: c.at[1]}, m), w = ctx.measureText(c.name).width;
      if ((c.box[2] - c.box[0]) * view.s < w * 1.05 || !free([x - w / 2 - 3, y - 9, x + w / 2 + 3, y + 9])) continue;
      taken.push([x - w / 2, y - 9, x + w / 2, y + 9]); write(c.name, x, y, ink.muted);
    }
  }

  // ---------- The map: the pointer, the wheel and the keyboard ----------
  const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const under = ([x, y], room) => { let best = null, far = 1e9; for (const o of drawn) { const d = Math.hypot(o.x - x, o.y - y) - o.r; if (d < room && d < far) { best = o; far = d; } } return best; };
  function press(o){
    tip.hidden = true;
    if (!o) { closeBrand(); return; }
    if (o.k.list.length === 1) openBrand(o.k.list[0], 'map');
    else if (o.k.towns === 1) showTown(o.k.place); else showNear(o.k);
  }
  function hover(o, x){
    if (o === near || o && near && o.k === near.k) return;
    near = o; canvas.style.cursor = o ? 'pointer' : ''; redraw();
    tip.hidden = !o || o.k.list.length === 1 && o.k.list[0] === open;
    if (tip.hidden) return;
    const n = o.k.list.length, some = o.k.list.slice(0, n > 6 ? 5 : 6).map(p => p.name).join(', ');
    tip.replaceChildren(el('b', '', n === 1 ? o.k.list[0].name : o.k.towns === 1 ? o.k.town : `${plural(n, 'brand')} in ${o.k.towns} towns`), el('span', '', n === 1 ? o.k.list[0].where : n > 6 ? `${some} and ${n - 5} more` : some));
    const w = tip.offsetWidth, h = tip.offsetHeight, top = o.y - o.r - 10 - h;
    tip.style.transform = `translate(${Math.round(Math.max(6, Math.min(W - w - 6, o.x - w / 2)))}px,${Math.round(top > 6 ? top : o.y + o.r + 10)}px)`;
  }
  const down = new Map(); let moved = 0, speed = null, last = 0;
  canvas.addEventListener('pointerdown', e => {
    if (e.button) return;
    cancelAnimationFrame(flight); canvas.setPointerCapture(e.pointerId); down.set(e.pointerId, at(e)); hover(null);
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
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); cancelAnimationFrame(flight); hover(null);
    const step = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1);
    zoomAt(Math.exp(-Math.max(-240, Math.min(240, step)) * (e.ctrlKey ? .01 : .0022)), at(e));
  }, {passive: false});
  canvas.addEventListener('dblclick', e => { const p = at(e); if (!under(p, 4)) fly(zoomed(2.2, p)); });
  // A pinch on a trackpad in Safari comes as its own kind of event, and with fingers on the glass as well as the pointers.
  let pinch = 1;
  canvas.addEventListener('gesturestart', e => { e.preventDefault(); pinch = 1; });
  canvas.addEventListener('gesturechange', e => { e.preventDefault(); if (!down.size) zoomAt(e.scale / pinch, at(e)); pinch = e.scale; });
  stage.addEventListener('keydown', e => {
    if (e.target !== stage || e.ctrlKey || e.metaKey || e.altKey) return;
    const by = {ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key];
    if (by) zoomAt(1, undefined, [W / 2 + by[0] * 90, H / 2 + by[1] * 90]);
    else if (e.key === '+' || e.key === '=') fly(zoomed(1.7)); else if (e.key === '-') fly(zoomed(1 / 1.7)); else if (e.key === '0') whole(); else if (e.key === 'Escape') closeBrand(); else return;
    e.preventDefault();
  });
  $('hqIn').addEventListener('click', () => fly(zoomed(2))); $('hqOut').addEventListener('click', () => fly(zoomed(.5)));
  $('hqWhole').addEventListener('click', () => { closeBrand(); if (shown.kind !== 'all') showAll(); whole(); });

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
  q.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== q) shut(); }, 80));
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
    const least0 = W ? least() : 0, whole0 = begun && view.s <= least0 * 1.02;
    W = w; H = h; ratio = r; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
    if (!begun) {
      begun = true; view = keep(home());
      if (first.brand) { open = first.brand; const v = {s: 2400}; while (v.s < TOWN * 1.6 && marksAt(v.s).find(m => m.list.includes(open)).towns > 1) v.s *= 1.15; const c = hold([open.x, open.y], 0, small.matches ? 0 : H * .16, v.s, [open.x, open.y]); view = keep({x: c[0], y: c[1], s: v.s}); showCard(); }
      else if (first.town) { const t = first.town[1]; shown = {kind: 'town', key: t[0].country, place: first.town[0], title: t[0].city, pins: t}; list(); view = keep(townView(first.town)); }
      else if (first.country) { shown = {kind: 'country', key: first.country[0], title: first.country[0], pins: first.country[1]}; list(); view = keep(around(first.country[1], 16000)); }
      address(); if (view.s > FINE * .7) getFine();
    } else view = keep(whole0 ? home() : view);
    paint();      // at once: a canvas that changes size is blank
  }
  colours(); new ResizeObserver(measure).observe(stage); measure();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { colours(); redraw(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
  // For tools/hq-check.mjs: where a place is drawn, and the marks on the screen.
  stage.hq = {pins, cost, get view(){ return view; }, look, spot: p => spot(p), place, marks: () => drawn.map(o => ({x: o.x, y: o.y, r: o.r, lit: o.lit, names: o.k.list.map(p => p.name)})), get fine(){ return !!fine; }, get still(){ return !queued; }};
  try {
    const r = await fetch(SITE_BASE + 'world/world.json'); if (!r.ok) throw new Error(`world.json: ${r.status}`);
    coarse = readMap(await r.json()); redraw();
  } catch (e) { console.error(e); $('hqFail').hidden = false; }
}
