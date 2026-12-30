// The garage page: puts the truck on its stage and wires up the buttons.
import { mount } from './stage.js';
import { buildTruck } from './bronco-raptor/truck.js';
import { COLOURS } from './bronco-raptor/colours.js';
import { SLOTS, ADDONS, EXTRAS, makePart } from './bronco-raptor/parts.js';

const $ = (id) => document.getElementById(id), box = $('stage'), q = new URLSearchParams(location.search);
// the baked light, a file for each cut of the truck: the build gives them names of their own (data-light); else the page's version keeps an old copy from being used
const own = JSON.parse(document.documentElement.dataset.light || 'null'), lightUrl = (cut, part) => new URL(own ? own[part ? `${part}-${cut}` : cut] : `bronco-raptor/${part ? `parts/${part}` : 'light'}-${cut}.bin?v=` + document.querySelector('meta[name=version]').content, document.baseURI).href;
const still = q.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches, extras = { graphic: () => import('./bronco-raptor/graphic.js') };
const H = window.__garage = { ready: false, errors: [] };

const marks = new Map();                       // each row's way of showing a choice that was made elsewhere
/** The rows of parts: each with the maker's name and price of the part that is on, and what is not certain about its fit. */
function partRows(h) {
  const first = $('h-flares');
  for (const s of SLOTS) {
    const t = document.createElement('h2'), row = document.createElement('div'), about = document.createElement('p'); t.id = 'h-' + s.id; t.textContent = s.name; row.id = s.id; row.className = 'pair'; row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-labelledby', t.id); about.className = 'about'; about.setAttribute('aria-live', 'polite'); first.before(t, row, about);
    const tell = (id) => { const i = s.items.find(x => x.id === id); about.textContent = [i.about, i.note].filter(Boolean).join(' '); }, now = h.worn[s.id];
    const take = group(s.id, s.items.map(i => [i.id, i.name]), now, (v) => { tell(v); about.setAttribute('aria-busy', 'true'); h.setPart(s.id, v).then(settle).catch((e) => { h.errors.push(String(e.stack || e)); about.textContent = 'This part could not be loaded. Check the connection and pick it again.'; }).finally(() => about.removeAttribute('aria-busy')); }); tell(now); marks.set(s.id, (v) => { take.mark(v); tell(v); });
  }
  // the add-ons: each a switch, with its maker, price and fit under it while it is on
  const t = document.createElement('h2'), list = document.createElement('div'), said = document.createElement('p'); t.textContent = 'Add-ons'; t.id = 'h-addons'; list.id = 'addons'; list.setAttribute('role', 'group'); list.setAttribute('aria-labelledby', t.id); said.className = 'about'; said.id = 'swapped'; said.setAttribute('role', 'status'); first.before(t, list, said);
  for (const a of ADDONS) {
    const b = document.createElement('button'), about = document.createElement('p'), price = document.createElement('span'); b.type = 'button'; b.dataset.id = a.id; b.setAttribute('role', 'switch'); b.append(document.createElement('i'), a.name, price); price.textContent = a.price; about.className = 'about'; about.id = 'about-' + a.id; list.append(b, about);
    const show = (on) => { b.setAttribute('aria-checked', String(on)); about.hidden = !on; about.textContent = on ? `${a.about} ${a.note}` : ''; if (on) b.setAttribute('aria-describedby', about.id); else b.removeAttribute('aria-describedby'); }; marks.set(a.id, show); show(h.bolted.includes(a.id));
    b.addEventListener('click', () => { const on = b.getAttribute('aria-checked') !== 'true'; show(on); h.setAddon(a.id, on).then(settle).catch((e) => { h.errors.push(String(e.stack || e)); show(false); about.hidden = false; about.textContent = 'This part could not be loaded. Check the connection and pick it again.'; }); });
  }
  /** Shows what else changed: two parts that need the same place are never on together. */
  function settle(changed) {
    if (!changed) return; const gone = [], back = []; for (const id of changed) { const s = SLOTS.find(q => q.id === id); if (s) { marks.get(id)(h.worn[id]); back.push(s.name.toLowerCase()); } else { marks.get(id)(false); gone.push(ADDONS.find(a => a.id === id).name); } }
    said.textContent = [gone.length ? `${gone.join(' and ')} came off: both do not fit at once.` : '', back.length ? `Ford’s ${back.join(' and ')} is back on, which this part needs.` : ''].filter(Boolean).join(' ');
  }
}
/** One row of choices, of which one is on. Arrow keys go through them, as in any group of radio buttons. */
function group(id, items, now, choose) {
  const list = $(id), mark = (v) => { for (const b of list.children) { const on = b.dataset.id === String(v); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; } };
  const take = (v) => { mark(v); choose(v); };
  for (const [v, name, tone] of items) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = v; b.setAttribute('role', 'radio');
    if (tone) { const s = document.createElement('i'); s.style.setProperty('--c', tone); b.append(s); }
    b.append(name); b.addEventListener('click', () => take(v)); list.append(b);
  }
  list.addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const L = [...list.children], b = L[(L.indexOf(document.activeElement) + d + L.length) % L.length]; b.focus(); b.click();
  });
  mark(now); take.mark = mark; return take;
}
function pickers(h) {
  const named = (id) => { h.setColour(id); $('name').textContent = COLOURS.find(c => c.id === id).name; };
  group('colours', COLOURS.map(c => [c.id, c.name, c.chip]), h.colour, named); named(h.colour);
  partRows(h);
  group('views', [['truck', 'Truck'], ['front', 'Front suspension'], ['rear', 'Rear suspension'], ['driver', 'Driver’s seat'], ['back', 'Rear seat']], ['front', 'rear', 'driver', 'back'].includes(q.get('view')) ? q.get('view') : 'truck', (v) => h.goTo(v)); if (q.has('view')) h.goTo(q.get('view'));
  group('flares', [['body', 'Body color'], ['black', 'Black']], q.get('flares') === 'black' ? 'black' : 'body', (v) => h.setFlares(v === 'black')); if (q.get('flares') === 'black') h.setFlares(true);
  group('graphic', [['off', 'Off'], ['on', 'On']], q.get('graphic') === 'on' ? 'on' : 'off', (v) => h.setGraphic(v === 'on'));
  group('lamps', [['on', 'On'], ['off', 'Off']], q.get('lamps') === 'off' ? 'off' : 'on', (v) => h.setLamps(v === 'on')); if (q.get('lamps') === 'off') h.setLamps(false);
  group('look', [['light', 'White'], ['dark', 'Dark']], h.look, (v) => h.setLook(v));
  const open = (on) => { $('panel').hidden = !on; document.body.classList.toggle('docked', on); $('configure').setAttribute('aria-expanded', String(on)); };
  $('configure').addEventListener('click', () => open($('panel').hidden));
  $('close').addEventListener('click', () => { open(false); $('configure').focus(); });
  $('panel').addEventListener('keydown', (e) => { if (e.key === 'Escape') { open(false); $('configure').focus(); } });
  const full = $('full'), root = document.documentElement;
  if (!root.requestFullscreen) full.hidden = true;
  full.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(() => {}); });
  document.addEventListener('fullscreenchange', () => { full.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
}
box.addEventListener('garage-lost', () => { $('status').textContent = 'The graphics stopped. Reload the page to start again.'; $('status').hidden = false; });
mount(box, { build: buildTruck, colours: COLOURS, lightUrl, look: q.get('look') === 'dark' ? 'dark' : 'light', colour: q.get('colour'), slots: SLOTS, addons: ADDONS, extrasOf: EXTRAS, makePart, still, extras }).then(async (h) => { for (const s of SLOTS) if (q.has(s.id)) await h.setPart(s.id, q.get(s.id)); for (const a of (q.get('add') || '').split(',')) if (a) await h.setAddon(a, true); if (q.get('graphic') === 'on') await h.setGraphic(true); window.__garage = h; $('status').hidden = true; document.body.classList.add('shown'); pickers(h); })
  .catch((e) => { H.errors.push(String(e.stack || e)); $('status').textContent = 'This truck needs 3D graphics, which this browser could not start.'; console.error(e); });
