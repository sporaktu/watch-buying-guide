// The garage page: puts the truck on its stage and wires up the buttons.
import { mount } from './stage.js';
import { buildTruck } from './bronco-raptor/truck.js';
import { COLOURS } from './bronco-raptor/colours.js';

const $ = (id) => document.getElementById(id), box = $('stage'), q = new URLSearchParams(location.search);
const shadeUrl = new URL(document.documentElement.dataset.shade || 'bronco-raptor/shade.bin', document.baseURI).href;
const still = q.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const H = window.__garage = { ready: false, errors: [] };

function pickers(h) {
  const list = $('colours');
  for (const c of COLOURS) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = c.id; b.setAttribute('role', 'radio');
    const s = document.createElement('i'); s.style.setProperty('--c', c.chip || c.color); b.append(s, c.name);
    b.addEventListener('click', () => choose(c.id)); list.append(b);
  }
  const choose = (id) => { h.setColour(id); for (const b of list.children) b.setAttribute('aria-checked', String(b.dataset.id === id)); $('name').textContent = COLOURS.find(c => c.id === id).name; };
  choose(h.colour);
  $('configure').addEventListener('click', () => { const open = $('panel').hidden; $('panel').hidden = !open; $('configure').setAttribute('aria-expanded', String(open)); });
  $('close').addEventListener('click', () => { $('panel').hidden = true; $('configure').setAttribute('aria-expanded', 'false'); $('configure').focus(); });
  const full = $('full'), root = document.documentElement;
  if (!root.requestFullscreen) full.hidden = true;
  full.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(() => {}); });
  document.addEventListener('fullscreenchange', () => { full.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
}
box.addEventListener('garage-lost', () => { $('status').textContent = 'The graphics stopped. Reload the page to start again.'; $('status').hidden = false; });
mount(box, { build: buildTruck, colours: COLOURS, shadeUrl, look: q.get('look') || 'light', colour: q.get('colour'), still }).then((h) => { window.__garage = h; $('status').hidden = true; document.body.classList.add('shown'); pickers(h); })
  .catch((e) => { H.errors.push(String(e.stack || e)); $('status').textContent = 'This truck needs 3D graphics, which this browser could not start.'; console.error(e); });
