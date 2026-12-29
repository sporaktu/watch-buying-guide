// The garage page: puts the truck on its stage and wires up the buttons.
import { mount } from './stage.js';
import { buildTruck } from './bronco-raptor/truck.js';
import { COLOURS } from './bronco-raptor/colours.js';

const $ = (id) => document.getElementById(id), box = $('stage'), q = new URLSearchParams(location.search);
// the baked light, a file for each cut of the truck: the build gives them names of their own (data-light); else the page's version keeps an old copy from being used
const own = JSON.parse(document.documentElement.dataset.light || 'null'), lightUrl = (cut) => new URL(own ? own[cut] : `bronco-raptor/light-${cut}.bin?v=` + document.querySelector('meta[name=version]').content, document.baseURI).href;
const still = q.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches, extras = { graphic: () => import('./bronco-raptor/graphic.js') };
const H = window.__garage = { ready: false, errors: [] };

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
  mark(now); return take;
}
function pickers(h) {
  const named = (id) => { h.setColour(id); $('name').textContent = COLOURS.find(c => c.id === id).name; };
  group('colours', COLOURS.map(c => [c.id, c.name, c.chip]), h.colour, named); named(h.colour);
  group('wheels', [['forged', 'Beadlock-capable'], ['standard', 'Standard']], h.wheels || 'forged', (v) => h.setWheels(v));
  group('flares', [['body', 'Body color'], ['black', 'Black']], q.get('flares') === 'black' ? 'black' : 'body', (v) => h.setFlares(v === 'black')); if (q.get('flares') === 'black') h.setFlares(true);
  group('graphic', [['off', 'Off'], ['on', 'On']], q.get('graphic') === 'on' ? 'on' : 'off', (v) => h.setGraphic(v === 'on'));
  group('lamps', [['on', 'On'], ['off', 'Off']], q.get('lamps') === 'off' ? 'off' : 'on', (v) => h.setLamps(v === 'on')); if (q.get('lamps') === 'off') h.setLamps(false);
  group('look', [['light', 'White'], ['dark', 'Dark']], h.look, (v) => h.setLook(v));
  const open = (on) => { $('panel').hidden = !on; $('configure').setAttribute('aria-expanded', String(on)); };
  $('configure').addEventListener('click', () => open($('panel').hidden));
  $('close').addEventListener('click', () => { open(false); $('configure').focus(); });
  $('panel').addEventListener('keydown', (e) => { if (e.key === 'Escape') { open(false); $('configure').focus(); } });
  const full = $('full'), root = document.documentElement;
  if (!root.requestFullscreen) full.hidden = true;
  full.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(() => {}); });
  document.addEventListener('fullscreenchange', () => { full.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
}
box.addEventListener('garage-lost', () => { $('status').textContent = 'The graphics stopped. Reload the page to start again.'; $('status').hidden = false; });
mount(box, { build: buildTruck, colours: COLOURS, lightUrl, look: q.get('look') === 'dark' ? 'dark' : 'light', colour: q.get('colour'), wheels: q.get('wheels') || 'forged', still, extras }).then(async (h) => { if (q.get('graphic') === 'on') await h.setGraphic(true); window.__garage = h; $('status').hidden = true; document.body.classList.add('shown'); pickers(h); })
  .catch((e) => { H.errors.push(String(e.stack || e)); $('status').textContent = 'This truck needs 3D graphics, which this browser could not start.'; console.error(e); });
