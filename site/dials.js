// Masthead dial. Dials drawn after well-known watch and clock designs (as many as D below lists); each shows the
// reader's local time. Only the faces of the watches built in full 3D (watches.js) are offered, under the real
// watches' names; the other designs stay in D but are not shown. Each page load shows a random one of those the
// visitor has not seen yet, unless they have chosen one for the session or pinned one. Randomize picks another unseen
// one and removes the pin.
//
// A design is built once into a scene: a display list of drawing operations in dial units (a box of 400 by
// 400, origin at the centre, y down), each tagged with the part of the watch it draws. The flat Canvas 2D
// renderer in this file replays the list. The lit renderer in dial3d.js is handed the same scene and makes
// its colour, height and material maps by asking the scene to paint chosen parts.
(function () {
  'use strict';
  const el = document.getElementById('dial'), cap = document.getElementById('dialName');
  if (!el) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SANS = "Jost,Futura,'Century Gothic',sans-serif", SERIF = "Georgia,'Times New Roman',serif";
  const ROM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const rad = d => d * Math.PI / 180, f1 = n => +n.toFixed(1);

  // Page parameters. ?dial= names the face to show for this load: a slug of its name (?dial=two-tone-gmt) or of its
  // watch's (?dial=rolex-gmt-master-ii), or N for the Nth in the list as it stands. A face that is not offered (an old
  // link) gives a random one of those that are. The address is kept up to date as the reader changes face (with replaceState, so
  // the history does not grow); a bare address is left bare until they do. ?time=HH:MM or HH:MM:SS freezes the clock
  // at that local time, on today's date unless ?date=YYYY-MM-DD names another (a real date; it counts only with a
  // good time=). Both are local to the machine's time zone, as the reader's clock is.
  // ?light=x,y or x,y,z fixes the lamp and ?gl=0 keeps the dial flat (both are for the lit renderer).
  // ?debug exposes a few counters as window.__wbmDial for the test tools.
  let query = location.search; try { query = decodeURIComponent(query); } catch (e) {}
  const tm = /[?&]time=(\d\d?):(\d\d)(?::(\d\d))?(?:&|$)/.exec(query), lt = /[?&]light=(-?[\d.]+),(-?[\d.]+)(?:,(-?[\d.]+))?(?:&|$)/.exec(query);
  const frozen = tm && +tm[1] < 24 && +tm[2] < 60 && +(tm[3] || 0) < 60 ? [+tm[1], +tm[2], +(tm[3] || 0)] : null;
  const dm = frozen && /[?&]date=(\d{4})-(\d\d)-(\d\d)(?:&|$)/.exec(query), dd = dm && new Date(+dm[1], dm[2] - 1, +dm[3]);
  const day = dd && dd.getFullYear() === +dm[1] && dd.getMonth() === dm[2] - 1 && dd.getDate() === +dm[3] ? [+dm[1], dm[2] - 1, +dm[3]] : null;
  const lamp = lt && lt.slice(1).filter(v => v != null).map(Number), light = lamp && lamp.every(isFinite) ? lamp : null;
  const flatOnly = /[?&]gl=0(?:&|$)/.test(query);
  const dbg = /[?&]debug(?:[=&]|$)/.test(query) ? (window.__wbmDial = { mode: null, frames: 0, light: null, texSize: 0, buildMs: 0 }) : null;
  const clock = () => { const d = new Date(); if (day) d.setFullYear(day[0], day[1], day[2]); if (frozen) d.setHours(frozen[0], frozen[1], frozen[2], 0); return d; };

  // Colours
  const STEEL = '#c9ccd1', GOLD = '#c8a04a', ROSE = '#cf9a78', INK = '#17181b', LUME = '#ece8d0', WHITE = '#f7f6f1',
    BLUED = '#1f3f9c', CREAM = '#f1ead8', RED = '#d3311f', NAVY = '#17305f', OLD = '#e3c98e';

  // ---- the display list ----
  // op = { k: 'circle' | 'rect' | 'line' | 'poly' | 'path' | 'text' | 'tex', part, m: [a, b, c, d, e, f], geometry,
  //        fill or stroke and sw, alpha, and for the lit renderer sometimes prof (a hand's shape) and fin (the design's
  //        finish data for the part) }
  // m is the whole transform from the op's own coordinates to the box (or, in a hand, to the hand's own space).
  // An op has a fill or a stroke, never both: a shape drawn with both becomes two ops, because the two are often
  // different parts (lume in its metal surround, a dial and its ink outline). A few ops have neither: an unfilled
  // sub-dial still has a 'sub' op, so the lit renderer can find its shape. 'tex' is a procedural fill inside a clip
  // shape: grid, ribs, snow, sun, or the concentric rings of engine turning.
  //
  // part says what the op is, and the lit renderer picks height, profile and material from it:
  //   outline      ink lines that only make the flat drawing read; left out when lit
  //   case         the case body         bezel       the bezel ring or insert     bezelMark   its numerals, ticks, triangle
  //   bezelPip     the lume pip          screw       a bezel screw                screwSlot   its slot
  //   dial         the dial base         dialTex     a dial texture               print       printed flat: tracks, ticks, numerals, rings
  //   applied      raised metal: markers, or the surround of a lume plot          appliedLume lume set in an applied marker
  //   lume         luminous paint on the dial: plots, numerals, triangles (design 24 cuts them into the dial instead)
  //   window       a date aperture       windowText  the date                     frame       a metal frame round a window
  //   sub          a sub-dial base       subPrint    its ticks and numerals
  //   handBody     a hand                handLume    lume set in a hand           handShade   the flat drawing's dark half of a dauphine hand
  //   cap          the centre cap or a small pinion
  // Which of these a design's markers are is a fact about the watch it is after, set in D: mk.ap for applied metal,
  // mk.lu for luminous, neither for printed. D[i].fin says how each part is finished and shaped when lit (see D).
  const ID = [1, 0, 0, 1, 0, 0];
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const mv = (x, y) => [1, 0, 0, 1, x, y], zoom = k => [k, 0, 0, k, 0, 0];
  const turn = (d, x, y) => { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); x = x || 0; y = y || 0; return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]; };
  let ops, mat, fin, hands, over, hprof;   // the list being filled, the transform in force, the design's hints, its hands
  const within = (m, fn) => { const s = mat; mat = mul(mat, m); fn(); mat = s; };
  const put = (part, o) => { ops.push(Object.assign({ k: o.k, part, m: mat }, o, part === 'handBody' && hprof ? { prof: hprof } : null, fin[part] ? { fin: fin[part] } : null)); };
  const both = (g, fill, part, stroke, sw, spart) => { put(part, fill ? Object.assign({ fill }, g) : g); if (stroke) put(spart, Object.assign({ stroke, sw }, g)); };
  // A hand's ops point up from the origin in its own units. A renderer scales them, turns them by the clock angle
  // (h, H, m, s or g) or by the fixed one, and moves them to the pivot. Pivot and scale come from the transform in force.
  // at is for the flat drawing alone, which keeps the paint order it always had instead of the hands' real stacking:
  // a hand is painted just before base op number at, or after the whole base when at is the base's length or more.
  const hand = (key, fn, angle, list, last) => {
    const o = ops, m = mat, h = { key, angle: angle || 0, pivot: [m[4], m[5]], scale: m[0], ops: ops = [], hideWhenStill: key === 's', at: o.length + (last ? 1 : 0) };
    mat = ID; fn(); ops = o; mat = m; h.box = bounds(h.ops); (list || hands).push(h);
  };

  // ---- geometry helpers (origin at the dial centre, 12 o'clock is up) ----
  function pos(r, d, c) {
    const s = Math.sin(rad(d)), k = -Math.cos(rad(d));
    if (c.sq) { const t = Math.min(r * c.mx / Math.abs(s || 1e-9), r * c.my / Math.abs(k || 1e-9)); return [f1(s * t), f1(k * t)]; }
    return [f1(r * s), f1(r * k)];
  }
  const ln = (r1, r2, d, w, col, c, part) => { const a = pos(r1, d, c), b = pos(r2, d, c); put(part, { k: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: col, sw: w }); };
  const num = (t, r, d, size, c, o, part) => { const [x, y] = pos(r, d, c), go = () => put(part, { k: 'text', t: '' + t, x, y, size, wt: o.wt || 500, serif: o.serif ? 1 : 0, fill: o.col }); if (o.radial) within(turn(d, x, y), go); else go(); };
  const dot = (r, d, rr, col, c, part, st, spart) => { const [x, y] = pos(r, d, c); both({ k: 'circle', cx: x, cy: y, r: rr }, col, part, st, 1.5, spart); };
  const tri = (r, s, col, part, st, spart) => both({ k: 'poly', pts: [-s, -(r + s * .8), s, -(r + s * .8), 0, -(r - s * .9)] }, col, part, st, 1.5, spart);
  const bar = (r, d, len, w, col, part, st, spart) => within(turn(d), () => both({ k: 'rect', x: -w / 2, y: -(r + len / 2), w, h: len }, col, part, st, 1.5, spart));

  function shape(sh, inset) {
    const R = 198 - inset;
    if (sh === 'oct') { const pts = []; for (let i = 0; i < 8; i++) pts.push(f1(R * Math.sin(rad(22.5 + i * 45))), f1(-R * Math.cos(rad(22.5 + i * 45)))); return { k: 'poly', pts }; }
    if (sh === 'drop') {   // a snake's head: narrow at 12, blunt at 6; its middle a little above the hands
      const pts = [], a = [15.187, -.984, 2.538, .691, -.101, .253, -.038], s = R / 19.08;
      for (let i = 0; i < 90; i++) { const f = rad(i * 4), r = a.reduce((t, q, k) => t + q * Math.cos(k * f), 0); pts.push(f1(s * r * Math.sin(f)), f1(-s * (1.5 + r * Math.cos(f)))); }
      return { k: 'poly', pts };
    }
    if (sh === 'cushion') return { k: 'rect', x: -R, y: -R, w: 2 * R, h: 2 * R, rx: R * .46 };
    if (sh === 'softoct') return { k: 'rect', x: -R, y: -R * .92, w: 2 * R, h: 2 * R * .92, rx: R * .5 };
    if (sh === 'beaded') {   // a round case with a toothed edge: 56 rounded teeth with sharp valleys between them
      const pts = [], n = 56;
      for (let i = 0; i < n * 8; i++) { const a = i * 45 / n, r = R - 4.5 * (1 - Math.pow(Math.abs(Math.cos(rad(a * n / 2))), .7)); pts.push(f1(r * Math.sin(rad(a))), f1(-r * Math.cos(rad(a)))); }
      return { k: 'poly', pts };
    }
    if (sh === 'rect') return { k: 'rect', x: -138 + inset, y: -194 + inset, w: 276 - 2 * inset, h: 388 - 2 * inset, rx: Math.max(4, 22 - inset) };
    return { k: 'circle', cx: 0, cy: 0, r: R };
  }

  // ---- minute tracks ----
  function track(c) {
    const t = c.tk, col = c.tc || c.mc;
    if (t === 'ticks') for (let i = 0; i < 60; i++) { if (i % 5 || c.tkAll) ln(176, 187, i * 6, i % 5 ? 1.2 : 2.4, col, c, 'print'); }
    if (t === 'dots') for (let i = 0; i < 60; i++) dot(182, i * 6, i % 5 ? 1.6 : 3.2, col, c, 'print');
    if (t === 'rail') {
      const out = r => put('print', Object.assign(c.sq ? { k: 'rect', x: -r * c.mx, y: -r * c.my, w: 2 * r * c.mx, h: 2 * r * c.my } : { k: 'circle', cx: 0, cy: 0, r }, { stroke: col, sw: 1.3 }));
      const a = c.ra || 174, b = c.rb || 187; out(a); out(b);
      for (let i = 0; i < 60; i++) ln(a, b, i * 6, i % 5 ? 1.2 : 3.4, col, c, 'print');
    }
  }

  // ---- hour markers ----
  function marks(c) {
    const m = c.mk, col = c.mc, lu = c.lume || col, st = c.mst;
    // What the markers are: applied metal (a stroke is then only an outline), lume set in applied metal (the stroke
    // is the metal surround), luminous paint, or plain print.
    const P = m.ap ? (m.lu ? 'appliedLume' : 'applied') : (m.lu ? 'lume' : 'print'), SP = m.ap && m.lu ? 'applied' : 'outline';
    const each = fn => { for (let h = 0; h < 12; h++) fn(h, h * 30); };
    const B = (r, d, len, w, f, s) => bar(r, d, len, w, f, P, s, SP), T = (r, s, f, e) => tri(r, s, f, P, e, SP), O = (r, d, rr, f, s) => dot(r, d, rr, f, c, P, s, SP);
    const N = (t, r, d, size, o) => num(t, r, d, size, c, o, P), L = (r1, r2, d, w, part) => ln(r1, r2, d, w, col, c, part || P);
    const ring = (r, f, w) => put('print', { k: 'circle', cx: 0, cy: 0, r, stroke: f, sw: w });
    if (m.minutes) return each((h, d) => N(h ? h * 5 : 60, m.r, d, m.s, { col, wt: 500 }));   // regulator: minute numerals instead of hours
    switch (m.t) {
      case 'baton': each((h, d) => { if (m.dbl && !h) [-.75, .75].forEach(k => within(mv(m.w * k, 0), () => B(m.r || 166, 0, m.len || 34, m.w * .8, col, st))); else if (m.stub && m.stub.includes(h)) B(m.sr, d, m.w * .8, m.w * .8, col, st); else if (c.date !== h) B(m.r || 166, d, m.len || 34, m.w, col, st); }); break;
      case 'block': each((h, d) => L(140, 187, d, 12)); for (let i = 0; i < 60; i++) if (i % 5) L(174, 187, i * 6, 4); break;
      case 'line': each((h, d) => L(146, 187, d, 2.2)); for (let i = 0; i < 60; i++) if (i % 5) L(170, 187, i * 6, 1); break;
      case 'dots': each((h, d) => { if (!h) T(158, 15, lu, st); else if (h % 3) O(158, d, 11.5, lu, st); else if (c.date !== h) B(158, d, 30, 13, lu, st); }); break;
      case 'squares': each((h, d) => { if (!h) T(158, 15, lu, st); else if (h % 3) B(158, d, 21, 21, lu, st); else if (c.date !== h) B(156, d, 32, 15, lu, st); }); break;
      case 'arabic': each((h, d) => { if (!m.only || m.only.includes(h)) N(h || 12, m.r || 150, d, m.s || 34, { col, wt: m.wt, serif: m.serif }); else if (c.sq) L((m.r || 150) - (m.len || 30) / 2, (m.r || 150) + (m.len || 30) / 2, d, m.w || 4); else B(166, d, m.len || 30, m.w || 4, col); }); break;
      // Luminous numerals with a slightly smaller printed numeral laid over each, so the lume shows as a pale rim by day.
      case 'stack': each((h, d) => { num(h || 12, m.r || 146, d, m.s || 40, c, { col: lu, wt: 900 }, 'lume'); num(h || 12, m.r || 146, d, (m.s || 40) * (m.k || .9), c, { col, wt: m.wt || 500 }, 'overPrint'); }); break;
      case 'roman': each((h, d) => { if (!m.only || m.only.includes(h)) N(ROM[h], m.r || 146, d, m.s || 30, { col, serif: 1, radial: 1, wt: 400 }); else B(160, d, m.len || 26, m.w || 4, col); }); break;
      case 'cali': each((h, d) => { if (!h) T(152, 15, lu); else if (h % 3 === 0) B(152, d, 34, 12, lu); else if (h > 3 && h < 9) N(h, 148, d, 36, { col: lu, wt: 500 }); else N(ROM[h], 148, d, 32, { col: lu, serif: 1, radial: 1 }); }); break;
      case 'explorer': each((h, d) => { if (!h) T(156, 16, lu, st); else if (h % 3 === 0) N(h, 150, d, 42, { col: lu, wt: 500 }); else B(158, d, 34, 9, lu, st); }); break;
      case 'fliegerA': each((h, d) => { if (h) return N(h, 140, d, 34, { col: lu, wt: 500 }); T(150, 17, lu); O(160, -9, 4, lu); O(160, 9, 4, lu); }); break;
      case 'fliegerB':
        each((h, d) => { if (!h) T(152, 15, lu); else N(String(h * 5).padStart(2, '0'), 150, d, 27, { col: lu, wt: 500 }); });
        ring(98, lu, 2);
        each((h, d) => N(h || 12, 76, d, 17, { col: lu, wt: 500 })); break;
      case 'sector':
        [187, 152, 92].forEach(r => ring(r, col, 1.4));
        for (let i = 0; i < 60; i++) L(i % 5 ? 170 : 152, 187, i * 6, i % 5 ? 1.2 : 2.4, 'print');
        each((h, d) => { if (h % 2) L(92, 152, d, 1.2, 'print'); else N(h || 12, 122, d, 30, { col, wt: 400 }); }); break;
      case 'drop': {   // batons that follow a drop-shaped dial, and tall Roman numerals at 12 and 6; in tenths of a millimetre of the watch
        const q = 1.3, line = (x1, y1, x2, y2, w) => put(P, { k: 'line', x1: x1 * q, y1: -y1 * q, x2: x2 * q, y2: -y2 * q, stroke: col, sw: w * q });
        [[34, 55, 55, 97], [44, 22, 75, 43], [47, -2, 83, -2], [48, -28, 84, -52], [32, -57, 62, -112]].forEach(([a, b, c_, d]) => { line(a, b, c_, d, 7); line(-a, b, -c_, d, 7); });
        line(-24, 82, -5, 153, 7); line(-5, 98, -22, 153, 4); line(5, 98, 5, 153, 7); line(16, 82, 16, 153, 7);
        line(-17, -61, -8, -122, 7); line(0, -61, -8, -122, 4); line(11, -61, 11, -122, 7); break;
      }
      case 'museum': put(P, { k: 'circle', cx: 0, cy: -140, r: 19, fill: col }); break;
      case 'field': each((h, d) => { N(h || 12, 142, d, 30, { col: lu, wt: 500 }); N(h ? h + 12 : 24, 100, d, 15, { col: lu, wt: 400 }); within(turn(d), () => T(180, 5, lu)); }); break;
      case 'sandwich': each((h, d) => { if (m.only.includes(h)) N(h || 12, 138, d, 52, { col: lu, wt: 400 }); else if (h % 3) B(150, d, 44, 8, lu); }); break;
    }
  }

  // ---- hands (drawn pointing up from the pivot) ----
  // How a hand's metal is shaped, for the lit renderer: dauphine hands are two facets, leaf and Breguet hands are domed.
  const PROF = { dauphine: 'roof', leaf: 'pillow', breguet: 'pillow' };
  function H(st, L, w, f, o) {
    o = o || {}; const t = o.tail == null ? 18 : o.tail, lu = o.lume, P = lu ? 'handLume' : 'handBody';
    const body = g => both(g, f, 'handBody', o.st, 1.3, 'outline'), solid = g => put('handBody', Object.assign({ fill: f }, g));
    hprof = PROF[st];
    switch (st) {
      case 'baton': body({ k: 'rect', x: -w / 2, y: -L, w, h: L + t }); break;
      case 'block': solid({ k: 'poly', pts: [-w / 2, t + 14, -w * .36, -L, w * .36, -L, w / 2, t + 14] }); break;
      case 'pencil': body({ k: 'poly', pts: [-w / 2, t, -w / 2, -L + w * 1.5, 0, -L, w / 2, -L + w * 1.5, w / 2, t] }); break;
      case 'sword': body({ k: 'poly', pts: [-w * .28, t, -w / 2, -L * .7, 0, -L, w / 2, -L * .7, w * .28, t] }); break;
      case 'dauphine': body({ k: 'poly', pts: [0, t, -w / 2, 0, 0, -L, w / 2, 0] }); put('handShade', { k: 'poly', pts: [0, t, w / 2, 0, 0, -L], fill: '#000', alpha: .2 }); break;
      case 'leaf': body({ k: 'path', d: `M0,${t} C${-w},${-L * .25} ${-w * .55},${-L * .7} 0,${-L} C${w * .55},${-L * .7} ${w},${-L * .25} 0,${t}Z` }); break;
      case 'breguet': { const cy = -L * .7, r = w * 1.5; put('handBody', { k: 'line', x1: 0, y1: t, x2: 0, y2: cy + r, stroke: f, sw: w * .62 }); put('handBody', { k: 'circle', cx: 0, cy, r, stroke: f, sw: w * .6 }); solid({ k: 'poly', pts: [-w * .34, cy - r, 0, -L, w * .34, cy - r] }); break; }
      case 'mercedes': { const cy = -L * .66, r = w * 1.2; solid({ k: 'rect', x: -w * .3, y: cy + r, w: w * .6, h: t - cy - r }); both({ k: 'circle', cx: 0, cy, r }, lu || f, P, f, w * .32, 'handBody'); both({ k: 'poly', pts: [-w * .5, cy - r, 0, -L, w * .5, cy - r] }, lu || f, P, f, 2, 'handBody'); break; }
      case 'snow': { const cy = -L * .7, r = w * 1.25; solid({ k: 'rect', x: -w * .34, y: cy, w: w * .68, h: t - cy }); within(turn(45, 0, cy), () => both({ k: 'rect', x: -r, y: cy - r, w: 2 * r, h: 2 * r }, lu || f, P, f, 2.5, 'handBody')); break; }
      case 'syringe': body({ k: 'rect', x: -w / 2, y: -L * .78, w, h: L * .78 + t }); solid({ k: 'rect', x: -w * .12, y: -L, w: w * .24, h: L * .24 }); break;
      case 'arrow': solid({ k: 'rect', x: -w * .24, y: -L * .7, w: w * .48, h: L * .7 + t }); solid({ k: 'poly', pts: [-w, -L * .68, 0, -L, w, -L * .68] }); break;
    }
    if (lu && /baton|pencil|sword|syringe|block/.test(st)) put('handLume', { k: 'rect', x: -w * .22, y: -L * .88, w: w * .44, h: L * .62, fill: lu });
    hprof = null;
  }
  function S(st, L, f, o) {
    o = o || {};
    const stem = (y1, y2, sw) => put('handBody', { k: 'line', x1: 0, y1, x2: 0, y2, stroke: f, sw }), disc = (cy, r) => put('handBody', { k: 'circle', cx: 0, cy, r, fill: f });
    if (st === 'disc') { stem(46, -L * .76, 3.4); return disc(-L * .76, 13.5); }
    if (st === 'needle') { if (o.tail) put('handBody', { k: 'line', x1: 0, y1: L * .22, x2: 0, y2: 0, stroke: o.tail, sw: o.w || 2 }); stem(o.tail ? 0 : L * .22, -L, o.w || 2); return disc(0, o.pin || 3); }   // tail: a counterweight in another colour
    stem(42, -L, 1.8);
    if (st === 'lolli') both({ k: 'circle', cx: 0, cy: -L * .68, r: 7.5 }, o.lume || f, o.lume ? 'handLume' : 'handBody', f, 2, 'handBody');
    if (st === 'counter') disc(30, 7);
    disc(0, 4.2);
  }

  // ---- extras: date windows, registers, bezel furniture ----
  function sub(x, y, r, o) {
    within(mv(x, y), () => {
      both({ k: 'circle', cx: 0, cy: 0, r }, o.f, 'sub', o.st, 1.3, 'subPrint');
      const n = o.n || 12, c = {};
      for (let i = 0; i < n; i++) ln(r * (i % (o.maj || 3) ? .84 : o.tl || .72), r * .96, i * 360 / n, i % (o.maj || 3) ? 1 : 1.8, o.tc, c, 'subPrint');
      (o.nums || []).forEach(([t, d]) => num(t, r * (o.nr || .52), d, r * (o.ns || .3), c, { col: o.tc, wt: 500, serif: o.serif }, 'subPrint'));
      if (o.hand != null) hand(null, () => S('needle', r * .8, o.hc || o.tc), o.hand);
    });
  }
  function extras(c, now) {
    (c.x || []).forEach(e => {
      const k = e[0];
      if (k === 'date') { const [x, y] = pos(e[2] || 132, e[1] * 30, c), [w, h, size] = e[6] || [38, 28, 22]; both({ k: 'rect', x: x - w / 2, y: y - h / 2, w, h }, e[3] || WHITE, 'window', e[5], 1.5, 'frame'); put('windowText', { k: 'text', t: '' + now.getDate(), x, y, size, wt: 600, serif: 0, fill: e[4] || INK }); }
      if (k === 'rule') {   // the fixed scale of a slide rule round the edge of the dial, and inside it the minute track: colour, red
        logScale(189.5, -1, [3, 4.5, 6.5], 172, 13, [2.6, 6.5], e[1], e[2], 'print', v => v === 60 ? null : v <= 25 || (v < 60 && v % 5 === 0) ? v : v % 10 ? null : v / 10, [10, 33, 36, 33 * 1.15078, 33 * 1.852]);   // 10, nautical miles, the seconds in an hour, miles and kilometres
        put('print', { k: 'poly', pts: [-5.5, -159.5, -1.7, -168, 0, -189.5, 1.7, -168, 5.5, -159.5], fill: e[1] });   // the speed arrow at 60
        put('print', { k: 'circle', cx: 0, cy: 0, r: 159, stroke: e[1], sw: 1 });
        for (let i = 0; i < 60; i++) ln(i % 5 ? 154 : 152, 159, i * 6, i % 5 ? 1 : 1.8, e[1], c, 'print');
      }
      if (k === 'sub') sub(e[1], e[2], e[3], e[4]);
      if (k === 'bigdate') { const d = String(now.getDate()).padStart(2, '0'); [0, 1].forEach(i => { both({ k: 'rect', x: e[1] + i * 32, y: e[2], w: 30, h: 40 }, WHITE, 'window', e[3], 2.2, 'frame'); put('windowText', { k: 'text', t: d[i], x: e[1] + i * 32 + 15, y: e[2] + 21, size: 30, wt: 400, serif: 1, fill: INK }); }); }
      if (k === 'pr') { // power-reserve arc: x, y, r, from, to, colour, hand angle
        const a = pos(e[3], e[4], {}), b = pos(e[3], e[5], {});
        within(mv(e[1], e[2]), () => {
          put('print', { k: 'path', d: `M${a[0]},${a[1]} A${e[3]},${e[3]} 0 0 1 ${b[0]},${b[1]}`, stroke: e[6], sw: 2 });
          for (let d = e[4]; d <= e[5]; d += (e[5] - e[4]) / 4) ln(e[3] - 7, e[3], d, 1.6, e[6], {}, 'print');
          hand(null, () => S('needle', e[3] - 4, e[8] || e[6], { w: 2.4 }), e[7]);
        });
      }
      if (k === 'needle') hand(null, () => S('needle', e[2] || 176, e[1], { w: 1.8, pin: 5, tail: e[3] }), 0, over);   // a stopped chronograph hand: above the other hands
      if (k === 'ring') put('print', { k: 'circle', cx: 0, cy: 0, r: e[1], stroke: e[2], sw: e[3] || 1.3 });
      if (k === 'guilloche') put('dialTex', { k: 'tex', tex: 'rings', from: 8, to: e[1], pitch: 6, stroke: e[2], sw: 1, alpha: .5, clip: { k: 'circle', cx: 0, cy: 0, r: e[1] } });
    });
  }
  // A slide rule's scale: one turn for each factor of ten, with 60 at 12 o'clock, as lab.js draws it. Half units up to 20
  // and whole units after that. Ticks run from r, outward if out is 1 and inward if it is -1; len is the length of a
  // half-unit tick, a whole one and a numbered one. label(v) gives the numeral at v, if it has one. The numbers in
  // reds are red, with an arrow in place of the tick; one with no numeral is an arrow alone. tri is an arrow's half
  // width and length.
  const logAt = v => 360 * (Math.log10(v) - Math.log10(60));
  function logScale(r, out, len, numR, size, tri, fg, red, part, label, reds) {
    const arrow = (v, col) => within(turn(logAt(v)), () => put(part, { k: 'poly', pts: [-tri[0], -(r + out * tri[1]), tri[0], -(r + out * tri[1]), 0, -r], fill: col }));
    for (let i = 20; i < 200; i++) {
      const v = i / 2; if (v >= 20 && i % 2) continue;
      const whole = !(i % 2), t = whole ? label(v) : null, d = logAt(v), hot = reds.includes(v);
      if (!hot) ln(r, r + out * len[t != null || (whole && v % 5 === 0) ? 2 : whole ? 1 : 0], d, t != null ? 1.3 : 1, fg, {}, part);
      if (t != null) num(t, numR, d, size, {}, { col: hot ? red : fg, radial: 1, wt: 600 }, part);
    }
    reds.forEach(v => arrow(v, red));
  }
  // Words round a circle, centred on d, letter by letter with their tops outwards. EM: how wide Jost's capitals are at
  // weight 600, in ems, for the words set so far. gap is the space between letters, in ems.
  const EM = { A: .711, D: .716, E: .586, I: .296, M: .866, N: .788, O: .811, P: .599, R: .62, S: .601, T: .531, ' ': .3 };
  function arcText(t, r, d, size, gap, o, part) {
    const w = [...t].map(ch => EM[ch] + gap), k = size / r * 180 / Math.PI;
    let x = -(w.reduce((a, b) => a + b) - gap) / 2;
    [...t].forEach((ch, i) => { if (ch !== ' ') num(ch, r, d + (x + EM[ch] / 2) * k, size, {}, o, part); x += w[i]; });
  }
  function bezel(c) {
    const b = c.bz; if (!b) return;
    const Ro = b.ro || 195, Ri = c.Rd + 1, R = (Ro + Ri) / 2, w = Ro - Ri, cc = {}, M = 'bezelMark';
    if (b.t === 'gmt') {
      put('bezel', { k: 'path', d: `M${-R},0 A${R},${R} 0 0 1 ${R},0`, stroke: b.a, sw: w }); put('bezel', { k: 'path', d: `M${R},0 A${R},${R} 0 0 1 ${-R},0`, stroke: b.b, sw: w });
      for (let i = 0; i < 24; i++) { if (!i) tri(R, 9, b.fg, M); else if (i % 2) dot(R, i * 15, 2.6, b.fg, cc, M); else num(i, R, i * 15, 19, cc, { col: b.fg, radial: 1, wt: 600 }, M); }
      return;
    }
    if (b.t === 'ampm') {   // two twelve-hour halves, a from b.arc[0] clockwise to b.arc[1] and b the rest, each printed in its own ink
      const [p, q] = b.arc, at = d => pos(R, d, cc).join(), ink = d => d > p || d < q ? b.fga : b.fgb;
      const half = (d, e, col) => put('bezel', { k: 'path', d: `M${at(d)} A${R},${R} 0 ${(e - d + 360) % 360 > 180 ? 1 : 0} 1 ${at(e)}`, stroke: col, sw: w });
      half(p, q, b.a); half(q, p, b.b);
      for (let i = 0; i < 24; i++) {
        const d = i * 15, col = ink(d), k = i % 12;
        if (!k) dot(Ri + 12.5, d, 4.1, col, cc, M);
        else if (i % 2) { const end = k === 1 || k === 11; ln(Ri + (end ? 7 : 10), Ri + (end ? 18.5 : 33), d, 2, col, cc, M); }   // short beside the words
        else num(k, R, d, 30, cc, { col, radial: 1, wt: 600 }, M);
      }
      b.words.forEach((t, i) => arcText(t, Ro - 13, i * 180, 12.5, .15, { col: ink(i * 180), radial: 1, wt: 600 }, M));
      return;
    }
    put('bezel', { k: 'circle', cx: 0, cy: 0, r: R, stroke: b.f, sw: w });
    if (b.t === 'rule') {   // the turning ring of a slide rule, set with its 10 against the 10 of the fixed scale on the dial
      put('outline', { k: 'circle', cx: 0, cy: 0, r: Ro, stroke: INK, sw: 1.2 });
      logScale(Ri, 1, [2.5, 3.5, 5], R + 2.5, 13, [2.2, 5], b.fg, b.red, M, v => v <= 25 || v % 5 === 0 ? v : null, [10, 60, 36]);   // 36: the seconds in an hour
    }
    if (b.t === 'dive') {
      for (let i = 0; i < 60; i++) { if (!i) { tri(R, 11, b.fg, M); dot(R + 2, 0, 3.5, b.lume || b.fg, cc, 'bezelPip'); } else if (i % 10 === 0) num(i, R, i * 6, 21, cc, { col: b.fg, radial: 1, wt: 600 }, M); else if (i % 5 === 0) ln(R - 9, R + 9, i * 6, 4, b.fg, cc, M); else if (i < 15) ln(R - 5, R + 5, i * 6, 1.6, b.fg, cc, M); }
    }
    if (b.t === 'tachy') {
      for (let d = 6; d < 360; d += 6) ln(Ri + 2, Ri + (d % 30 ? 7 : 11), d, 1.3, b.fg, cc, M);
      [[400, 54], [300, 72], [240, 90], [180, 120], [150, 144], [120, 180], [100, 216], [90, 240], [80, 270], [70, 308.6], [60, 360]].forEach(([n, d]) => num(n, R + 4, d, 13, cc, { col: b.fg, radial: 1, wt: 600 }, M));
    }
    if (b.screws) for (let i = 0; i < 8; i++) { const [x, y] = pos(R, 22.5 + i * 45, cc); both({ k: 'circle', cx: x, cy: y, r: 8.5 }, b.sf || '#e6e8ea', 'screw', INK, 1, 'outline'); within(turn(i * 45 + 20, x, y), () => put('screwSlot', { k: 'line', x1: x - 6, y1: y, x2: x + 6, y2: y, stroke: INK, sw: 1.6 })); }
  }
  // Dial textures. Each is one 'tex' op holding its numbers, so the lit renderer can make the same thing in relief.
  function pattern(c, clip) {
    const p = c.pat; if (!p) return;
    const t = { k: 'tex', tex: p[0], clip };
    if (p[0] === 'sun') Object.assign(t, { a: p[1], b: p[2], cx: -60, cy: -80, r: 340 });                     // a sunray dial, drawn as a soft highlight
    if (p[0] === 'grid') Object.assign(t, { a: p[1], b: p[2], pitch: 15, off: 1.5, size: 11 });                  // raised squares
    if (p[0] === 'ribs') Object.assign(t, { a: p[1], b: p[2], pitch: 22, off: 19, size: 3, shade: .28 });       // horizontal grooves on a graded dial
    if (p[0] === 'snow') Object.assign(t, { rgb: [196, 200, 209], alpha: .55, f: [.035, .09], oct: 3, seed: 7 }); // drifted snow: fractal noise
    put('dialTex', t);
  }

  // ---- the dials, newest first: a new design goes at the top of D ----
  // (A visitor's pinned and seen dials are remembered by name, so adding one at the top disturbs nothing.)
  // case: cs shape, cf fill. Rd dial radius. face, mc marker colour, lume. tk track. mk markers.
  // bz bezel: t 'dive', 'gmt' (24 hours), 'ampm' (two times 12), 'tachy' or 'rule' (a slide rule's turning ring; the fixed scale is the 'rule' entry in x).
  // hd hands [style, fill, hourLen, minLen, hourW, minW, opts]. sc seconds [style, colour, len] or sub-seconds {at,r,..}.
  // mk.ap: the markers are applied metal. mk.lu: they are luminous (with ap, lume set in a metal surround). Neither: printed.
  // fin: how the parts are finished and shaped when lit, { part: finish } or { part: { mat, edge, ew, prof, h, w, z, on, col, c } }.
  //   A finish is 'polish', 'brush', 'satin', 'blast', 'metallic', 'sunray', 'ceramic', 'gloss', 'lacquer', 'matte',
  //   'grained' or 'lume', and a brushed one may name its direction: 'brush 0' runs 12 to 6, 'brush 90' runs 9 to 3
  //   (degrees clockwise), 'brush circular' runs round the centre, 'brush radial' runs out from it.
  //   mat is the finish; edge is a second finish for the zone within ew dial units of the part's edge (a polished
  //   chamfer on a brushed top). prof, h, w shape the part: 'flat', 'chamfer', 'roof', 'pillow' or 'soft', rising h
  //   over w units from its edge. z is its height, col a colour used only when lit. Anything left out, a whole
  //   part or one field of it, keeps the default for the part's tag, which dial3d.js lists with the finishes.
  const D = [
    { n: 'Silver cushion dial, outlined numerals', fin: { case: 'polish', bezel: 'polish', dial: 'sunray', handBody: 'lacquer' }, a: 'after the Hamilton American Classic Cushion 34 mm', cs: 'cushion', ds: 'cushion', cf: '#c9cbce', Rd: 160, bz: { f: '#c3c5c8' }, face: '#d6d1ca', mc: '#17171a', lume: '#f6f4ea', tk: 'rail', tc: '#17171a', ra: 178, rb: 188, mk: { t: 'arabic', s: 40, r: 142, wt: 600, rot: 1 }, hd: ['syringe', '#141416', 104, 158, 16, 13, { lume: '#f6f4ea' }], sc: { at: [0, 78], r: 46, col: '#141416', tc: '#17171a', n: 12, maj: 3 }, pin: '#3a3b3e' },
    { n: 'Beige cushion dial, green numerals', fin: { case: 'polish', bezel: 'polish', dial: 'matte', handBody: 'lacquer' }, a: 'after the Hamilton American Classic Cushion 30 mm', cs: 'cushion', ds: 'cushion', cf: '#c9cbce', Rd: 160, bz: { f: '#c3c5c8' }, face: '#e6e1d3', mc: '#17171a', lume: '#e3eeb0', tk: 'rail', tc: '#17171a', ra: 178, rb: 188, mk: { t: 'arabic', s: 40, r: 142, wt: 600 }, hd: ['syringe', '#141416', 104, 158, 16, 13, { lume: '#e3eeb0' }], sc: { at: [0, 88], r: 46, col: '#141416', tc: '#17171a', n: 12, maj: 3 }, pin: '#3a3b3e' },
    { n: 'Denim blue, second time zone disc at 9', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'satin circular', dial: 'brush 0', applied: 'polish', handBody: 'polish', cap: 'matte' }, a: 'after the Horage Supersede Dual Time', Rd: 148, bz: { f: '#b4b7ba' }, face: '#0f559b', mc: '#eef1f4', lume: '#dfe8e4', mst: '#e2e4e6', tk: 'ticks', tc: '#eef1f4', tkAll: 1, date: 3, mk: { t: 'baton', w: 14, len: 42, r: 142, ap: 1, lu: 1 }, hd: ['pencil', '#e2e4e6', 92, 140, 15, 14, { lume: '#dfe8e4', tail: 0 }], sc: ['needle', '#cf1a16', 146], x: [['sub', -62, 0, 19, { f: '#e6e6e6', tc: '#1a1c20', n: 12, maj: 2 }], ['date', 3, 118, '#e4e6e8', '#15181c', '#e2e4e6']], pin: '#cf1a16' },
    { n: 'White honeycomb, open 6 and 9', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 2 }, bezel: 'polish', dial: 'gloss', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Rolex Land-Dweller 40', face: '#f1f0ef', mc: '#d9dbdd', lume: '#fdfdfb', mst: '#c3c7cb', tk: 'ticks', tc: '#141414', date: 3, mk: { t: 'baton', w: 13, len: 40, r: 142, only: [1, 2, 4, 5, 7, 8, 10, 11], ap: 1, lu: 1 }, hd: ['baton', '#a9aeb3', 100, 160, 13, 12, { lume: '#fdfdfb' }], sc: ['thin', '#a9aeb3', 170], x: [['date', 3, 122, '#fdfdfb', '#141414', '#d3d6d9']], pin: '#c3c7cb' },
    { n: 'White honeycomb, open 6 and 9, small', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 2 }, bezel: 'polish', dial: 'gloss', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Rolex Land-Dweller 36', face: '#f1f0ef', mc: '#d9dbdd', lume: '#fdfdfb', mst: '#c3c7cb', tk: 'ticks', tc: '#141414', date: 3, mk: { t: 'baton', w: 13, len: 40, r: 142, only: [1, 2, 4, 5, 7, 8, 10, 11], ap: 1, lu: 1 }, hd: ['baton', '#a9aeb3', 100, 160, 13, 12, { lume: '#fdfdfb' }], sc: ['thin', '#a9aeb3', 170], x: [['date', 3, 122, '#fdfdfb', '#141414', '#d3d6d9']], pin: '#c3c7cb' },
    { n: 'Black wave chronograph, bronze counter', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'ceramic', dial: 'gloss', handBody: 'polish' }, a: 'after the Omega Seamaster Diver 300M 007 First Light', cf: '#b4b5b7', Rd: 152, bz: { t: 'dive', f: '#0c0d0f', fg: '#f2f2ee', lume: '#f3f3ee' }, face: '#0e0f11', mc: '#f4f4f0', lume: '#f3f3ee', mst: '#d8d9da', tk: 'ticks', tc: '#f4f4f0', date: 6, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['sword', '#d8d9da', 100, 160, 18, 14, { lume: '#f3f3ee' }], sc: { at: [-84, 0], r: 42, col: '#d8d9da', tc: '#f4f4f0', f: '#0b0c0d', n: 12 }, x: [['sub', 84, 0, 42, { f: '#c89c80', tc: '#111111', n: 12, maj: 2, hand: 0 }], ['date', 6, 138, WHITE, INK], ['needle', '#c89c80', 172]], pin: '#d8d9da' },
    { n: 'Silvered rectangle, Roman numerals, blue sword hands', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'grained', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Must, large', cs: 'rect', cf: '#c9cbce', sq: 1, mx: .7, my: .92, face: '#ece8e2', mc: '#1a1817', tk: 'rail', tc: '#1a1817', ra: 94, rb: 108, mk: { t: 'roman', r: 148, s: 32 }, hd: ['sword', '#1f5f9a', 74, 104, 11, 9, { tail: 6 }], sc: null, pin: '#1f5f9a' },
    { n: 'Silvered rectangle, Roman numerals, small', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'grained', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Must, small', cs: 'rect', cf: '#c9cbce', sq: 1, mx: .7, my: .92, face: '#ece8e2', mc: '#1a1817', tk: 'rail', tc: '#1a1817', ra: 94, rb: 108, mk: { t: 'roman', r: 148, s: 32 }, hd: ['sword', '#1f5f9a', 74, 104, 11, 9, { tail: 6 }], sc: null, pin: '#1f5f9a' },
    { n: 'Silver square, raised Roman numerals', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, dial: 'brush 0', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Française, medium', cs: 'rect', cf: '#c4c5c7', sq: 1, mx: .88, my: .92, face: '#dfdfde', mc: '#6d6e72', tk: 'dots', tc: '#1a1817', ra: 98, mk: { t: 'roman', r: 148, s: 32 }, hd: ['sword', '#1f5f9a', 74, 104, 11, 9, { tail: 6 }], sc: null, pin: '#1f5f9a' },
    { n: 'Silver square, raised Roman numerals, small', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Française, small', cs: 'rect', cf: '#c4c5c7', sq: 1, mx: .88, my: .92, face: '#e3e2e0', pat: ['sun', '#f2f2f1', '#cbcac8'], mc: '#6d6e72', tk: 'dots', tc: '#1a1817', ra: 98, mk: { t: 'roman', r: 148, s: 32 }, hd: ['sword', '#1f5f9a', 74, 104, 11, 9, { tail: 6 }], sc: null, pin: '#1f5f9a' },
    { n: 'Silver square, raised Roman numerals, date at 3', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, dial: 'brush 0', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Française, large', cs: 'rect', cf: '#c4c5c7', sq: 1, mx: .88, my: .92, face: '#dfdfde', mc: '#6d6e72', tk: 'dots', tc: '#1a1817', ra: 98, mk: { t: 'roman', r: 148, s: 32 }, hd: ['sword', '#1f5f9a', 74, 104, 11, 9, { tail: 6 }], sc: ['thin', '#1f5f9a', 104], x: [['date', 3, 122, '#f0f0f0', '#17181a']], pin: '#1f5f9a' },
    { n: 'Long silver rectangle, Roman numerals', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'brush 0', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Américaine, large', cs: 'rect', cf: '#c9cbce', sq: 1, mx: .52, my: .98, face: '#e6e6e5', mc: '#1a1817', tk: 'rail', tc: '#1a1817', ra: 94, rb: 108, mk: { t: 'roman', r: 148, s: 26 }, hd: ['sword', '#1f5f9a', 60, 86, 10, 8, { tail: 6 }], sc: null, pin: '#1f5f9a' },
    { n: 'Long silver rectangle, Roman numerals, small', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'brush 0', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Américaine, small', cs: 'rect', cf: '#c9cbce', sq: 1, mx: .52, my: .98, face: '#e6e6e5', mc: '#1a1817', tk: 'rail', tc: '#1a1817', ra: 94, rb: 108, mk: { t: 'roman', r: 148, s: 26 }, hd: ['sword', '#1f5f9a', 60, 86, 10, 8, { tail: 6 }], sc: null, pin: '#1f5f9a' },
    { n: 'Long silver rectangle, Roman numerals, mini', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'sunray', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Américaine, mini', cs: 'rect', cf: '#c9cbce', sq: 1, mx: .52, my: .98, face: '#dcdcdc', pat: ['sun', '#f2f2f2', '#b4b4b4'], mc: '#1a1817', tk: 'rail', tc: '#1a1817', ra: 94, rb: 108, mk: { t: 'roman', r: 148, s: 26 }, hd: ['sword', '#1f5f9a', 60, 86, 10, 8, { tail: 6 }], sc: null, pin: '#1f5f9a' },
    { n: 'Silver rectangle, Roman numerals, date at 6', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'sunray', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Must, extra-large', cs: 'rect', cf: '#c9cbce', sq: 1, mx: .7, my: .92, face: '#e2e2e2', pat: ['sun', '#f2f2f2', '#c4c4c4'], mc: '#1a1817', tk: 'rail', tc: '#1a1817', ra: 94, rb: 108, mk: { t: 'roman', r: 148, s: 32 }, hd: ['sword', '#1f5f9a', 74, 104, 11, 9, { tail: 6 }], sc: ['thin', '#1f5f9a', 104], x: [['date', 6, 122, '#e6e6e6', '#17181a']], pin: '#1f5f9a' },
    { n: 'Cream rectangle with rays, Roman numerals', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'grained', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Louis Cartier, large', cs: 'rect', cf: '#d9a47b', sq: 1, mx: .7, my: .92, face: '#e6e0d3', mc: '#1a1817', tk: 'rail', tc: '#1a1817', ra: 94, rb: 108, mk: { t: 'roman', r: 148, s: 32 }, hd: ['sword', '#1f5f9a', 74, 104, 11, 9, { tail: 6 }], sc: null, pin: '#1f5f9a' },
    { n: 'Tiny gold rectangle, Roman numerals', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'grained', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Tank Louis Cartier, mini', cs: 'rect', cf: '#dfc07f', sq: 1, mx: .7, my: .92, face: '#ede4d9', mc: '#1a1817', tk: 'none', mk: { t: 'roman', r: 148, s: 32 }, hd: ['sword', '#1f5f9a', 74, 104, 11, 9, { tail: 6 }], sc: null, pin: '#1f5f9a' },
    { n: 'White square dial in a letter H', fin: { case: 'polish', dial: 'matte', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Hermès Heure H Small', cs: 'rect', cf: '#d3d5d8', sq: 1, mx: .64, my: .64, face: '#f1f0ee', mc: '#b9bcc0', mst: '#7f8388', mk: { t: 'arabic', r: 158, s: 25, wt: 400, ap: 1 }, hd: ['dauphine', '#d9dbde', 50, 84, 9, 7, { st: '#7f8388', tail: 6 }], sc: null, pin: '#d9dbde' },
    { n: 'White square dial in a letter H, 21 mm', fin: { case: 'polish', dial: 'matte', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Hermès Heure H Mini', cs: 'rect', cf: '#d3d5d8', sq: 1, mx: .64, my: .64, face: '#f1f0ee', mc: '#b9bcc0', mst: '#7f8388', mk: { t: 'arabic', r: 158, s: 25, wt: 400, ap: 1 }, hd: ['dauphine', '#d9dbde', 50, 84, 9, 7, { st: '#7f8388', tail: 6 }], sc: null, pin: '#d9dbde' },
    { n: 'White square dial in a letter H, 30 mm', fin: { case: 'polish', dial: 'matte', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Hermès Heure H Medium', cs: 'rect', cf: '#d3d5d8', sq: 1, mx: .64, my: .64, face: '#f1f0ee', mc: '#b9bcc0', mst: '#7f8388', mk: { t: 'arabic', r: 158, s: 25, wt: 400, ap: 1 }, hd: ['dauphine', '#d9dbde', 50, 84, 9, 7, { st: '#7f8388', tail: 6 }], sc: null, pin: '#d9dbde' },
    { n: 'White square dial in a letter H, 34 mm', fin: { case: 'polish', dial: 'matte', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Hermès Heure H Large', cs: 'rect', cf: '#d3d5d8', sq: 1, mx: .64, my: .64, face: '#f1f0ee', mc: '#b9bcc0', mst: '#7f8388', mk: { t: 'arabic', r: 158, s: 25, wt: 400, ap: 1 }, hd: ['dauphine', '#d9dbde', 50, 84, 9, 7, { st: '#7f8388', tail: 6 }], sc: ['needle', '#d9dbde', 92, { w: 1.6 }], pin: '#d9dbde' },
    { n: 'Birch bark white, faceted batons', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'satin circular', dial: 'grained', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Grand Seiko White Birch', Rd: 160, face: '#e4e6e8', pat: ['snow'], mc: '#d9dce0', mst: '#70767e', date: 3, mk: { t: 'baton', w: 12, len: 38, dbl: 1, r: 150, ap: 1 }, tk: 'ticks', tc: '#3a3e44', hd: ['dauphine', '#d9dce1', 92, 150, 22, 15, { st: '#5d646d' }], sc: ['counter', BLUED, 156], x: [['date', 3, 124, WHITE, INK, '#a8adb3']], pin: '#e6e8ea' },
    { n: 'Silver square dial, square minute track', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'matte', handBody: 'polish', cap: 'polish' }, a: 'after the Hermès Cape Cod 41 mm', cs: 'rect', cf: '#d9dbdd', sq: 1, mx: .68, my: .68, face: '#f1efeb', mc: '#8f9194', tk: 'rail', ra: 90, rb: 99, tc: '#4c4f53', mk: { t: 'arabic', r: 153, s: 47, wt: 500, only: [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], len: .01, w: .01 }, hd: ['baton', '#d9dbdd', 65, 100, 7, 7, { tail: 0 }], sc: ['thin', '#c6c8ca', 97], pin: '#d9dbdd', x: [['date', 3, 151, '#f7f6f3', '#17181a', '#b9bcbf', [27, 24, 18]]] },
    { n: 'Silver square dial, outlined numerals and date', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'matte', handBody: 'polish', cap: 'polish' }, a: 'after the Hermès Cape Cod 37 mm', cs: 'rect', cf: '#d9dbdd', sq: 1, mx: .68, my: .68, face: '#f1efeb', mc: '#8f9194', mk: { t: 'arabic', r: 151, s: 48, wt: 500, only: [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], len: .01, w: .01 }, hd: ['baton', '#d9dbdd', 78, 117, 8, 8, { tail: 0 }], sc: ['thin', '#c6c8ca', 99], pin: '#d9dbdd', x: [['ring', 78, '#6d7074', 1.6], ['date', 3, 127, '#f7f6f3', '#17181a', '#8f9194', [27, 21, 18]]] },
    { n: 'Sunburst silver, four numerals', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'sunray', handBody: 'polish', cap: 'polish' }, a: 'after the Hermès Cape Cod 27 mm', cs: 'rect', cf: '#d9dbdd', sq: 1, mx: .68, my: .68, face: '#c6c7c8', pat: ['sun', '#e6e7e8', '#a4a6a9'], mc: '#f0f1f2', mk: { t: 'arabic', r: 130, s: 49, wt: 500, only: [0, 3, 6, 9], len: .01, w: .01 }, hd: ['baton', '#eceded', 74, 106, 7, 7, { tail: 0 }], sc: null, pin: '#eceded' },
    { n: 'Silver square dial, outlined numerals', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, dial: 'matte', handBody: 'polish', cap: 'polish' }, a: 'after the Hermès Cape Cod 31 mm', cs: 'rect', cf: '#d9dbdd', sq: 1, mx: .68, my: .68, face: '#f1efeb', mc: '#8f9194', mk: { t: 'arabic', r: 146, s: 49, wt: 500 }, hd: ['baton', '#d9dbdd', 71, 108, 9, 9, { tail: 0 }], sc: null, pin: '#d9dbdd' },
    { n: 'Black cushion dial, numerals facing out', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 2 }, bezel: { mat: 'brush radial', edge: 'polish', ew: 3 }, dial: 'grained', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Hermès H08', cs: 'cushion', cf: '#aaa6a1', Rd: 166, bz: { f: '#a19d98' }, face: '#2b2c2d', mc: '#f1f1ee', lume: '#f1f1ee', mst: '#dcdcda', tk: 'none', mk: { t: 'arabic', s: 36, r: 131, wt: 500, ap: 1, lu: 1 }, hd: ['baton', '#dcdcda', 84, 122, 13.5, 11.5, { lume: '#f4f4f2', tail: 0 }], sc: ['thin', '#cfcfcd', 78],
      x: [['ring', 90.5, '#111213', 23.5], ['date', 4.5, 100, '#141516', '#f1f1ee', '#2b2c2d', [21, 21, 15]]], pin: '#d2d2d0' },
    { n: 'Silver guilloché center, loose diamonds', fin: { case: 'polish', bezel: 'polish', dial: 'silk', applied: 'satin', handBody: 'polish', cap: 'polish' }, a: 'after the Chopard Happy Sport 33', Rd: 172, bz: { f: '#d9dbdd' }, face: '#e5e5e5', mc: '#c9cbcd', mst: '#9b9ea2', tk: 'rail', ra: 157, rb: 166, tc: '#16204e', mk: { t: 'roman', s: 44, r: 128, only: [0, 3, 6, 9], w: 9, len: 30, ap: 1 }, hd: ['leaf', '#c9cbcd', 96, 150, 13, 12, { st: '#8f9296', tail: 6 }], sc: ['thin', '#c0c2c4', 154], x: [['guilloche', 104, '#b4b6b9'], ['sub', 75, 130, 15, { f: '#f4f6f8', tc: '#b9bec4', n: 8 }], ['sub', 39, 145, 15, { f: '#f4f6f8', tc: '#b9bec4', n: 8 }], ['sub', 0, 150, 15, { f: '#f4f6f8', tc: '#b9bec4', n: 8 }], ['sub', -39, 145, 15, { f: '#f4f6f8', tc: '#b9bec4', n: 8 }], ['sub', -75, 130, 15, { f: '#f4f6f8', tc: '#b9bec4', n: 8 }]], pin: '#c9cbcd' },
    { n: 'Mother-of-pearl, claws and a star', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'satin circular', dial: 'lacquer', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Omega Constellation 28 mm', Rd: 150, bz: { f: '#c6c6c6' }, face: '#f1f3f5', mc: '#cfd0d2', mst: '#8f9094', tc: '#4b4a4e', mk: { t: 'baton', w: 10, len: 38, r: 123, ap: 1 }, hd: ['dauphine', '#d4d5d7', 92, 136, 11, 9, {}], pin: '#d4d5d7' },
    { n: 'Frosted silver, gold claws, a star and a round date', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'satin circular', dial: 'grained', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Omega Constellation 29 mm', Rd: 148, bz: { f: '#e8bd80' }, face: '#f1ece6', mc: '#e2b56f', mst: '#a97c3b', tk: 'ticks', tc: '#4a4a4c', mk: { t: 'baton', w: 10, len: 38, r: 121, ap: 1, only: [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11] }, hd: ['dauphine', '#e2b56f', 90, 134, 11, 9, {}], sc: ['thin', '#e2b56f', 142], x: [['date', 6, 114, '#fbfbfa', '#17181a', '#e2b56f']], pin: '#e2b56f' },
    { n: 'Silver sunray, rose gold batons and a star', fin: { case: 'polish', bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Omega Constellation 25 mm', Rd: 149, bz: { f: '#e2e2e2' }, face: '#d7d7d7', mc: '#e3a98d', mst: '#a86f55', tc: '#2f2f31', mk: { t: 'baton', w: 10, len: 38, r: 121, ap: 1 }, hd: ['dauphine', '#e3a98d', 91, 135, 11, 9, {}], pin: '#e3a98d' },
    { n: 'Sea-textured blue diver, arrow minute hand', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'ceramic', dial: 'grained', applied: 'polish', handBody: 'satin', cap: 'satin' }, a: 'after the Grand Seiko Ushio 300 Diver', cf: '#a8a49d', Rd: 150, bz: { t: 'dive', f: '#10203c', fg: '#e9eae8' }, face: '#1a2a4c', mc: '#e9ebe6', lume: '#e9ebe6', mst: '#d3d4d4', tk: 'ticks', tc: '#d9dade', mk: { t: 'baton', w: 14, len: 30, dbl: 1, r: 143, ap: 1, lu: 1 }, hd: ['arrow', '#cfd0d0', 92, 142, 18, 15, { lume: '#e9ebe6', tail: 26 }], sc: ['lolli', '#c9caca', 152, { lume: '#e9ebe6' }], x: [['pr', -37, 65, 44, 180, 280, '#c9caca', 272, '#c9caca']], pin: '#c3c4c3' },
    { n: 'Silver drop, fine rays', fin: { case: 'polish', bezel: { mat: 'polish', prof: 'dome', h: 3, w: 16 }, dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Bulgari Serpenti Tubogas', cs: 'drop', ds: 'drop', cf: '#d3d5d8', Rd: 152, face: '#cfd0d1', pat: ['sun', '#e6e7e8', '#b2b4b6'], mc: '#84888d', tk: null, mk: { t: 'drop', ap: 1 }, hd: ['sword', '#8b8f94', 67, 101, 12, 10, { tail: 0 }], sc: null, pin: '#e2e4e6' },
    { n: 'Rectangular dial, railway track', fin: { case: 'polish', dial: 'grained' }, a: 'after the Jaeger-LeCoultre Reverso Classic Small', cs: 'rect', cf: '#d3d5d8', sq: 1, mx: .6, my: .8, face: '#e6e6e6', mc: '#050505', tk: 'rail', tc: '#050505', ra: 92, rb: 106, mk: { t: 'arabic', r: 150, s: 30, w: 0, len: 0, wt: 400 }, hd: ['baton', '#1b5fa8', 62, 92, 9, 8, { tail: 0 }], sc: null, pin: '#1b5fa8' },
    { n: 'Pink sunray, lumed batons, 28 mm', fin: { case: { mat: 'polish' }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Rolex Lady-Datejust 28', face: '#e6c9cb', mc: '#d9dbdd', lume: '#fdfdfb', mst: '#c3c7cb', tk: 'ticks', tc: '#1a1516', date: 3, mk: { t: 'baton', w: 16, len: 50, r: 145, only: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11], ap: 1, lu: 1 }, hd: ['baton', '#a9aeb3', 104, 162, 15, 14, { lume: '#fdfdfb', tail: 32 }], sc: ['thin', '#8d9297', 170], x: [['date', 3, 130, '#fdfdfb', '#141414', '#d3d6d9']], pin: '#c3c7cb' },
    { n: 'Silver grained dial, hobnail bezel', fin: { case: 'polish', bezel: { mat: 'polish', prof: 'chamfer', h: 2.4, w: 12 }, dial: 'grained', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Patek Philippe Calatrava 6119R', cf: '#d9a47b', Rd: 172, bz: { f: '#e0ad85' }, face: '#e9e2d9', mc: '#dca67c', mst: '#a86f49', tk: 'rail', ra: 152.5, rb: 159, tc: '#15110f', mk: { t: 'baton', w: 9.8, len: 45, r: 123, dbl: 1, only: [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11], ap: 1 }, hd: ['dauphine', '#dca67c', 100, 155, 15, 15, { st: '#a86f49', tail: 30 }], sc: { at: [0, 76.6], r: 51, col: '#c98f64', tc: '#15110f', f: '#e9e2d9', n: 12 }, pin: '#dca67c' },
    { n: 'Blue varnish chronograph, two low sub-dials', fin: { case: { mat: 'polish', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'gloss', sub: 'matte', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Patek Philippe 5172G', face: '#22355c', mc: '#cfd6c0', lume: '#cfd6c0', mst: '#d9d5cf', tk: 'rail', tc: '#eef0f4', mk: { t: 'arabic', s: 30, r: 122, ap: 1, lu: 1, only: [0, 1, 2, 5, 6, 7, 10, 11] }, hd: ['syringe', '#d9d5cf', 98, 150, 13, 11, { lume: '#c9cdb9' }], sc: { at: [-84, 19], r: 52, f: '#1f3157', col: '#eeeff0', tc: '#eef0f4', n: 12, nums: [['60', 0], ['10', 60], ['20', 120], ['30', 180], ['40', 240], ['50', 300]] }, x: [['sub', 84, 19, 52, { f: '#1f3157', tc: '#eef0f4', hc: '#eeeff0', n: 30, maj: 5, nums: [['30', 0], ['5', 60], ['10', 120], ['15', 180], ['20', 240], ['25', 300]], hand: 0 }], ['needle', '#c3c3c3', 160]], pin: '#d9d5cf' },
    { n: 'Black lacquer, paired batons', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'gloss', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Rolex Oyster Perpetual 36', face: '#1a1a1c', mc: '#f4f5f1', lume: '#f4f5f1', mst: '#e4e6e8', tk: 'ticks', tc: '#f4f5f1', mk: { t: 'baton', w: 15, len: 48, dbl: 1, r: 144, ap: 1, lu: 1 }, hd: ['baton', '#e4e6e8', 112, 172, 14, 13, { lume: '#f4f5f1', tail: 33 }], sc: ['thin', '#e4e6e8', 181], pin: '#e4e6e8' },
    { n: 'Black cushion chronograph, teal ring', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, dial: 'matte', sub: { mat: 'satin circular' }, applied: 'polish', handBody: 'matte', cap: 'polish' }, a: 'after the Brew Metric Retro Dial', cs: 'cushion', cf: '#c3c5c8', Rd: 163, face: '#1d1e1e', date: 10 /* no marker at 10: the counter is there */, mc: '#e9ead2', lume: '#e9ead2', mst: '#d8dadc', tk: 'ticks', tc: '#141416', tkAll: 1, mk: { t: 'baton', w: 19, len: 36, r: 142, ap: 1, lu: 1, stub: [6, 9], sr: 153 }, hd: ['baton', '#dcea3a', 111, 162, 14.8, 14.8, { lume: '#e9ead2', tail: 30 }], sc: { at: [0, 96], r: 47.5, col: '#141416', tc: '#141416', n: 60, maj: 5, f: '#cfd0d2' }, pin: '#d8dadc',
      x: [['ring', 183, '#3fb7b0', 13], ['sub', -88, -37, 60, { f: '#cfd0d2', tc: '#141416', n: 60, maj: 5, nums: [['60', 0], ['15', 90], ['30', 180], ['45', 270]], nr: .5, ns: .34, hand: 0 }], ['date', 4.533, 151, '#17171a', '#f0f0ee', '#8d9094', [40, 30, 23]], ['needle', '#f77a10', 168]] },
    { n: 'Dark blue sunray, slim lit batons', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 2 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Tissot PRX 40 mm quartz', Rd: 160, bz: { f: '#c9ccd0' }, face: '#0e2b3e', pat: ['sun', '#21445f', '#000407'], mc: '#eef0f1', lume: '#e3e6e4', mst: '#e2e4e6', tk: 'ticks', tc: '#eef0f1', mk: { t: 'baton', w: 7, len: 42, r: 134, ap: 1, lu: 1 }, hd: ['baton', '#e2e4e6', 98, 144, 15, 14, { lume: '#e3e6e4', tail: 22 }], sc: ['thin', '#e2e4e6', 155], x: [['date', 3, 104, '#f2f3f2', '#17181a']], pin: '#e2e4e6' },
    { n: 'All gold, grooved dial, four bolts', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: { mat: 'brush circular', edge: 'polish', ew: 5, prof: 'chamfer', h: 2.2, w: 5 }, dial: 'satin', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Q Timex Marbella 34 mm in gold-tone', cf: '#d6bd8c', Rd: 152, bz: { f: '#dcc394' }, face: '#dcc48f', pat: ['ribs', '#c3a870', '#e6d3a4'], mc: '#efe7c0', lume: '#efe7c0', mst: '#a5864a', tk: 'ticks', tc: '#1c1a16', tkAll: 1, mk: { t: 'baton', w: 13, len: 40, dbl: 1, r: 138, ap: 1, lu: 1 }, hd: ['baton', '#d8bb7d', 88, 131, 9, 9, { lume: '#efe7c0', tail: 0 }], sc: ['needle', '#d8bb7d', 128], pin: '#d8bb7d' },
    { n: 'Black octagon, day pointer and display', fin: { case: 'matte', bezel: { mat: 'matte', prof: 'chamfer', h: 2.2, w: 5 }, dial: 'matte', applied: 'matte', sub: 'matte', handBody: 'polish', cap: 'satin', window: 'matte' }, a: 'after the Casio G-Shock GA-2100-1A1', cs: 'oct', cf: '#2a2b30', Rd: 146, bz: { f: '#2c2d33' }, face: '#3b3c44', mc: '#23252d', lume: '#b4c0b6', mst: '#0a0b0d', tk: 'ticks', tc: '#6d6f77', tkAll: 1, mk: { t: 'baton', w: 15, len: 30, r: 128, only: [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11], ap: 1 }, hd: ['sword', '#0a0b0d', 80, 118, 20, 14, { lume: '#b4c0b6', tail: 44 }], sc: null, x: [['sub', -80, 0, 38, { f: '#2c2c32', tc: '#8b8e9a', hc: '#7f8d94', n: 14, maj: 2, hand: 114 }], ['date', 4.35, 84, '#17171c', '#c3cbc6', '#2a2b30', [58, 40, 28]]], pin: '#c4c6c8' },
    { n: 'Watermelon chronograph', fin: { case: { mat: 'polish', h: 3, w: 6 }, bezel: 'polish', dial: 'grained', sub: { mat: 'satin circular' }, handBody: 'matte', cap: 'matte' }, a: 'after the Studio Underd0g 01Series Watermel0n', Rd: 178, bz: { f: '#d0d3d6' }, face: '#d85a60', mc: '#0d0e0e', lume: '#f1efe9', mst: '#8ec46a', tk: 'rail', ra: 155, rb: 162, tc: '#0d0e0e', mk: { t: 'dots' }, hd: ['pencil', '#0d0e0e', 100, 151, 9, 8, { lume: '#f1efe9', tail: 0 }], sc: { at: [-79, 0], r: 44, col: '#0d0e0e', tc: '#0d0e0e', f: '#de7376', n: 60, maj: 5, nums: [['60', 0], ['10', 60], ['20', 120], ['30', 180], ['40', 240], ['50', 300]] }, x: [['sub', 79, 0, 56, { f: '#a2d476', tc: '#0d0e0e', hc: '#e3e2e9', n: 30, maj: 5, nums: [['30', 0], ['10', 120], ['20', 240]], hand: 0 }], ['needle', '#0d0e0e', 153]], pin: '#0d0e0e' },
    { n: 'Blue sunray, big round plots', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'satin', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'matte' }, a: 'after the Seiko 5 Sports SRPD51', Rd: 150, bz: { t: 'dive', f: '#0b2145', fg: '#dfe2e4', lume: '#dfe2e4' }, face: '#1b2a63', pat: ['sun', '#2b3f94', '#10173a'], mc: '#f1f1e8', lume: '#f1f1e8', mst: '#dfe1e4', tk: 'ticks', tc: '#dfe2e4', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['sword', '#dfe1e4', 90, 124, 18, 16, { lume: '#f1f1e8', tail: 18 }], sc: ['needle', '#f2f3f2', 131], x: [['date', 3, 86, '#f0f1f0', '#15171a', '#1b2a63', [70, 30, 24]]], pin: '#0b0c0f' },
    { n: 'Turquoise sunray, date under a lens', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'satin', cap: 'polish' }, a: 'after the Citizen Tsuyosa Automatic', Rd: 160, bz: { f: '#cdd0d3' }, face: '#97c4ca', mc: '#e6e9ea', lume: '#f4f5f1', mst: '#dfe2e4', tk: 'ticks', tc: '#101214', date: 3, mk: { t: 'baton', w: 12, len: 40, r: 126, dbl: 1, only: [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], ap: 1, lu: 1 }, hd: ['baton', '#dfe2e4', 98, 140, 11, 11, { lume: '#efeae2', tail: 26 }], sc: ['thin', '#dfe2e4', 141], x: [['date', 3, 102, '#fbfbfa', '#16171a', '#dfe2e4']], pin: '#dfe2e4' },
    { n: 'Silver sunray, tall 1960s numerals', fin: { case: 'polish', bezel: { mat: 'polish', prof: 'chamfer', h: 2.4, w: 8 }, dial: 'sunray', applied: 'gloss', handBody: 'gloss', cap: 'gloss' }, a: 'after the Timex Marlin Hand-Wound 1965 Reissue', Rd: 164, bz: { f: '#d2d4d6' }, face: '#c3beb4', pat: ['sun', '#e2ded6', '#9d978d'], mc: '#17171a', tk: 'ticks', tc: '#17171a', tkAll: 1, mk: { t: 'arabic', s: 44, r: 129, wt: 500, only: [0, 2, 4, 6, 8, 10], len: 40, w: 5 }, hd: ['pencil', '#1b1c20', 94, 143, 9.4, 10, { tail: 0 }], sc: ['needle', '#1b1c20', 144], pin: '#1b1c20' },
    { n: 'Blue grooved dial, four-bolt bezel', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'brush circular', dial: 'sunray' }, a: 'after the Q Timex Marbella', Rd: 152, bz: { f: '#cfd2d6', screws: 1 }, face: '#223c74', pat: ['ribs', '#182b56', '#223c74'], mc: '#e4e2bd', lume: '#e4e2bd', mst: '#c9ccd1', tk: 'ticks', tc: '#d9d7d0', tkAll: 1, mk: { t: 'baton', w: 11, len: 38, dbl: 1, r: 158, ap: 1, lu: 1 }, hd: ['baton', '#d5d8dc', 98, 150, 14, 12, { lume: '#e4e2bd', st: '#6d727a' }], sc: ['lolli', '#d5d8dc', 150, { lume: '#e4e2bd' }] },
    { n: 'White marine dial, small seconds', fin: { case: { mat: 'polish', h: 3, w: 8 }, bezel: 'polish', dial: 'gloss', sub: { mat: 'gloss' }, handBody: 'polish', cap: 'polish' }, a: 'after the Stowa Marine Original 41', Rd: 172, bz: { f: '#d4d7da' }, face: '#f4f4f3', mc: '#222222', mst: '#1b4a86', tk: 'rail', ra: 157, rb: 166, tc: '#222222', mk: { t: 'arabic', s: 35, r: 128, wt: 600, only: [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11] }, hd: ['leaf', '#1b4a86', 113, 162, 9, 6], sc: { at: [0, 98], r: 54, col: '#1b4a86', tc: '#222222', n: 60, maj: 5, f: '#f1f1f0', nums: [['60', 0], ['10', 60], ['20', 120], ['30', 180], ['40', 240], ['50', 300]] }, pin: '#d3d5d8' },
    { n: 'Blue sunray, lightning seconds hand', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 2 }, bezel: 'brush circular', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'matte' }, a: 'after the Horage DecaFlux PR', Rd: 158, bz: { f: '#b4b6b8' }, face: '#06283a', pat: ['sun', '#0f8ea8', '#020d16'], mc: '#eef1f0', lume: '#eef0ec', mst: '#e2e4e6', tk: 'ticks', tc: '#eef1f0', tkAll: 1, mk: { t: 'baton', w: 14, len: 46, r: 144, ap: 1, lu: 1 }, hd: ['pencil', '#e2e4e6', 90, 146, 15, 13, { lume: '#eef0ec', tail: 0 }], sc: ['needle', '#6fbed4', 146], pin: '#24282c' },
    { n: 'Openworked grey dial, ten-day reserve', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'brush circular', dial: 'blast', sub: { mat: 'satin circular' }, handBody: 'satin', cap: 'polish' }, a: 'after the Oris Big Crown ProPilot X Calibre 115', cf: '#b3b0ab', Rd: 163, bz: { f: '#a9a6a1' }, face: '#515153', mc: '#eef0ec', lume: '#eef0ec', mst: '#b9b8b4', tk: 'ticks', tc: '#e9ebea', tkAll: 1, mk: { t: 'baton', w: 5, len: 14, dbl: 1, r: 178, lu: 1 }, hd: ['pencil', '#c4c3bf', 117, 177, 17, 13, { lume: '#eef0ec', tail: 12 }], sc: { at: [-70, 64], r: 51, col: '#e4e5e3', tc: '#e9ebea', f: '#3b3b3d', n: 12 }, pin: '#dcdddb',
      x: [['sub', 86, 0, 78, { f: '#3b3b3d', tc: '#e9ebea', n: 1, nums: [['10', 330], ['8', 15], ['6', 60], ['4', 105], ['2', 155], ['0', 215]], hand: 0 }]] },
    { n: 'Navy octagon, small digital display', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: { mat: 'brush circular', edge: 'polish', ew: 5, prof: 'chamfer', h: 2.2, w: 5 }, dial: 'sunray', applied: 'brush 0', sub: 'matte', handBody: 'satin', cap: 'satin', window: 'matte' }, a: 'after the Casio G-Shock GM-2110D', cs: 'oct', Rd: 150, bz: { f: '#c4c8ca' }, face: '#233c57', mc: '#aab1b3', lume: '#afc3c3', mst: '#d6d9da', tk: 'ticks', tc: '#15263a', tkAll: 1, mk: { t: 'baton', w: 13, len: 26, r: 134, only: [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11], ap: 1 }, hd: ['sword', '#c6c9ca', 86, 128, 19, 15, { lume: '#aebfc3', tail: 34 }], sc: null, x: [['sub', -84, 0, 40, { f: '#17171b', tc: '#aab1b3', hc: '#e4e6e6', n: 14, maj: 2, hand: 116 }], ['date', 4.35, 86, '#a4a89a', '#23242c', '#15263a', [58, 40, 28]]], pin: '#d6d9da' },
    { n: 'White enamel, Roman numerals and lines', fin: { case: 'polish', bezel: 'polish', dial: 'gloss', handBody: 'polish', cap: 'polish' }, a: 'after the Nomos Ludwig 38 enamel white', Rd: 186, bz: { f: '#d4d6d8' }, face: '#f7f7f7', mc: '#1d1d1f', tk: 'rail', ra: 174, rb: 183, tc: '#1d1d1f', mk: { t: 'roman', s: 46, r: 146, only: [0, 2, 4, 8, 10], len: 26, w: 2.2 }, hd: ['baton', '#0f4a7e', 111, 169, 4.4, 4.4, { tail: 0 }], sc: { at: [0, 71], r: 55, col: '#0f4a7e', tc: '#1d1d1f', f: '#f3f3f3', n: 12 }, pin: '#0f4a7e' },
    { n: 'Matte black eight-sided dial', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 4 }, bezel: 'brush radial', dial: 'matte', sub: 'matte', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Bulgari Octo Finissimo', cs: 'oct', ds: 'oct', Rd: 150, bz: { f: '#c9cbce' }, face: '#141516', mc: '#e2e3e5', mst: '#e2e3e5', tc: '#e9eaeb', mk: { t: 'arabic', s: 50, r: 104, wt: 400, only: [0, 6], len: 44, w: 4.5, ap: 1 }, hd: ['dauphine', '#e2e3e5', 82, 122, 9, 7], sc: { at: [-57, 57], r: 43, col: '#e2e3e5', tc: '#e9eaeb', f: '#141516', n: 12, maj: 3 }, pin: '#e2e3e5' },
    { n: 'Black dial, raised 3-6-9, day and date', fin: { case: 'satin', bezel: 'satin', dial: 'matte', handBody: 'polish', cap: 'polish' }, a: 'after the Damasko DK36/2', cf: '#c4c4c6', Rd: 160, bz: { f: '#b4b4b6' }, face: '#161617', mc: '#eff2f0', lume: '#eff2f0', tk: 'ticks', tc: '#e9ebec', tkAll: 1, mk: { t: 'arabic', s: 40, r: 128, wt: 700, only: [3, 6, 9], len: 26, w: 9 }, hd: ['baton', '#dcdde0', 98, 148, 14, 12, { lume: '#eff2f0', tail: 0 }], sc: ['thin', '#dcdde0', 158], x: [['date', 3, 92, '#1a1a1b', '#e9ebec']], pin: '#dcdde0' },
    { n: 'Blue gilt diver', fin: { case: 'brush circular', bezel: 'gloss', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Baltic Aquascaphe Classic Blue Gilt', Rd: 152, bz: { t: 'dive', f: '#04203d', fg: '#d2a466', lume: '#e9d8bb' }, face: '#0b2c4a', mc: '#d6bd93', lume: '#d6bd93', mst: '#d2a466', tk: 'ticks', tc: '#d2a466', mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['pencil', '#e6e8ea', 88, 134, 13, 12, { lume: '#d6bd93' }], sc: ['lolli', '#e6e8ea', 142, { lume: '#d6bd93' }], pin: '#e6e8ea' },
    { n: 'Silver Portugieser, seven days', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, dial: 'grained', sub: { mat: 'satin circular' }, applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the IWC Portugieser Automatic 42', face: '#eceded', mc: '#1d4079', tk: 'rail', tc: INK, mk: { t: 'arabic', s: 32, r: 146, ap: 1, only: [0, 1, 2, 4, 5, 7, 8, 10, 11], w: 8, len: 12 }, hd: ['leaf', '#1d4079', 122, 172, 9, 7], sc: { at: [-104, 0], r: 58, f: '#e2e3e3', st: INK, col: '#1d4079', tc: INK, n: 12, tl: .84, nr: .68, ns: .2, nums: [['60', 0], ['10', 60], ['20', 120], ['30', 180], ['40', 240], ['50', 300]] }, x: [['sub', 104, 0, 58, { f: '#e2e3e3', st: INK, tc: INK, hc: '#1d4079', n: 7, maj: 1, tl: .8, nr: .68, ns: .2, nums: [['1', 316], ['2', 270], ['3', 225], ['4', 180], ['5', 135], ['6', 90], ['7', 44]], hand: 29 }], ['date', 6, 144, '#f6f6f4', INK, 0, [28, 34, 21]]], pin: '#1d4079' },
    { n: 'Lagoon blue pointer date', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 2 }, bezel: 'polish', dial: 'matte', applied: 'matte', handBody: 'satin', cap: 'satin' }, a: 'after the Oris Big Crown Pointer Date', Rd: 160, bz: { f: '#d5d8db' }, face: '#6f9db0', mc: '#f3f4ea', lume: '#eff0dc', mst: '#e2e4e6', tk: 'rail', tc: '#eef2f1', mk: { t: 'arabic', s: 40, r: 112, wt: 700, only: [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11], len: 0, w: 0 }, hd: ['sword', '#e2e4e6', 92, 136, 14, 12, { lume: '#eff0dc' }], sc: { at: [0, 86], r: 36, col: '#e2e4e6', tc: '#eef2f1', n: 12 }, x: [['needle', '#b3171b', 138]], pin: '#e2e4e6' },
    { n: 'Bright green dial, toothed bezel', fin: { case: 'satin', bezel: 'satin', dial: 'matte', handBody: 'satin', cap: 'satin' }, a: 'after the Oris ProPilot X Kermit Edition', cf: '#b9b6b1', Rd: 158, bz: { f: '#c4c1bc' }, face: '#a8ba4a', mc: '#f2f3ee', lume: '#f2f3ee', mst: '#c9c9c6', tk: 'ticks', tc: '#f2f3ee', date: 6, mk: { t: 'baton', w: 5, len: 46, r: 140, only: [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11] }, hd: ['sword', '#c9c9c6', 94, 146, 18, 14, { lume: '#f2f3ee' }], sc: ['needle', '#d3d3d0', 150], x: [['date', 6, 134, '#7f9a32', '#f2f3ee', '#a8ba4a', [26, 32, 22]]], pin: '#c9c9c6' },
    { n: 'White opaline, yellow 24-hour hand', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'brush radial', dial: 'grained', handBody: 'matte', cap: 'matte' }, a: 'after the Tudor Black Bay Pro', Rd: 150, bz: { t: 'gmt', a: '#c3c6c9', b: '#c3c6c9', fg: '#141518' }, face: '#ececea', mc: '#eff2ea', lume: '#eff2ea', mst: '#1b1e23', tk: 'ticks', tc: '#16181c', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['snow', '#1b1e23', 104, 162, 17, 13, { lume: '#eff2ea' }], sc: ['lolli', '#1b1e23', 170, { lume: '#eff2ea' }], gmt: '#e9b413', x: [['date', 3, 142, '#f1f1ef', '#101114']] },
    { n: 'Rippled deep blue, faceted batons', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'satin circular', dial: 'grained' }, a: 'after the Grand Seiko Lake Suwa', Rd: 160, face: '#22315a', mc: '#e3e6ea', mst: '#7d858f', date: 3, mk: { t: 'baton', w: 11, len: 36, dbl: 1, r: 148, ap: 1 }, tk: 'ticks', tc: '#d9dade', hd: ['dauphine', '#e1e4e8', 90, 148, 20, 14, { st: '#5d646d' }], sc: ['counter', '#d5d8dc', 154], x: [['date', 3, 122, WHITE, INK, '#c9ccd1']], pin: '#c9ccd1' },
    { n: 'Gold digital, cut corners', a: 'after the Casio Vintage ABL-100WEG-9A', cs: 'oct', ds: 'oct', Rd: 148, bz: { f: '#d9b46c' }, cf: '#d3ae6b', face: '#bd9d6a', mc: '#17100a', tk: null, mk: { t: 'none' }, hd: ['none', 'transparent', 0, 0, 0, 0], sc: null, pin: 'transparent',
      x: [['date', 12, .1, '#a4a89a', '#a4a89a', '#8d7347', [204, 138, 10]], ['date', 2.1, 104, '#a4a89a', '#0a0c0f', null, [52, 40, 38]]] },   // the display, with only the date: the drawing has no digits that tell the time
    { n: 'Mother-of-pearl digital, cut corners', a: 'after the Casio Vintage A1000D-7', cs: 'oct', ds: 'oct', Rd: 148, bz: { f: '#c9ccd0' }, face: '#d3dbdc', mc: INK, tk: null, mk: { t: 'none' }, hd: ['none', 'transparent', 0, 0, 0, 0], sc: null, pin: 'transparent',
      x: [['date', 12, .1, '#a7a898', '#a7a898', '#7d8186', [276, 138, 10]], ['date', 2.1, 104, '#a7a898', '#14161b', null, [52, 40, 38]]],   // the display, with only the date: the drawing has no digits that tell the time
      fin: { case: 'polish', bezel: 'brush 0', dial: 'lacquer' } },
    { n: 'Blue sunray, toothed bezel, big date', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'matte' }, a: 'after the Horage Supersede Date', Rd: 148, bz: { t: 'dive', f: '#a6a8aa', fg: '#f4f5f6' }, face: '#1d4f8f', pat: ['sun', '#3a7cc4', '#0f2c4c'], mc: '#eef1f4', lume: '#dfe8e4', mst: '#e2e4e6', tk: 'ticks', tc: '#eef1f4', tkAll: 1, date: 3, mk: { t: 'baton', w: 14, len: 42, r: 142, ap: 1, lu: 1 }, hd: ['pencil', '#e2e4e6', 92, 140, 15, 14, { lume: '#dfe8e4', tail: 0 }], sc: ['lolli', '#f0641e', 146, { lume: '#dfe8e4' }], x: [['date', 3, 118, '#e4e6e8', '#15181c', '#e2e4e6']], pin: '#f0641e' },
    { n: 'Blue sunray, snowflake hand', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Tudor Black Bay One 41', Rd: 156, bz: { f: '#c9ccd0' }, face: '#2c4173', mc: '#eeefee', lume: '#eeefee', mst: '#d9dbde', tk: 'ticks', tc: '#eef0f4', mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['snow', '#d9dbde', 98, 150, 17, 13, { lume: '#eeefee' }], sc: ['lolli', '#d9dbde', 150, { lume: '#eeefee' }], pin: '#d9dbde' },
    { n: 'Silver moon chronograph calendar', a: 'after the Jaeger-LeCoultre Master Control Chronograph Calendar', Rd: 180, face: '#e4e5e5', mc: '#cfd1d3', mst: '#8d9094', tk: 'ticks', tc: '#17181a', tkAll: 1, mk: { t: 'baton', w: 8, len: 34, r: 151, ap: 1 }, hd: ['dauphine', '#dfe1e3', 106, 149, 18, 14], sc: { at: [-77, 0], r: 54, col: '#2f5b99', tc: '#17181a', f: '#e0e1e1', n: 12, nums: [['60', 0], ['15', 90], ['30', 180], ['45', 270]] }, pin: '#2f5b99',
      x: [['ring', 164, '#17181a', 2], ['sub', 77, 0, 54, { f: '#e0e1e1', tc: '#17181a', hc: '#2f5b99', n: 30, maj: 5, nums: [['30', 0], ['10', 120], ['20', 240]], hand: 0 }], ['sub', 0, 86, 55, { f: '#dcdddd', tc: '#17181a', n: 31, maj: 31 }], ['sub', 0, 86, 41, { f: '#20375e', tc: '#20375e', n: 1, st: '#17181a' }], ['sub', 0, 74, 14, { f: '#e1e2e1', tc: '#e1e2e1', n: 1 }], ['needle', '#2f5b99', 154]],
      fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', sub: { mat: 'satin circular' }, applied: 'polish', handBody: 'polish', cap: 'polish' } },
    { n: 'Gloss black, cream lume numerals', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'brush 0', dial: 'gloss', handBody: 'polish', cap: 'polish' }, a: 'after the Serica 6190 Commando', Rd: 155, bz: { f: '#c4c5c7' }, face: '#040405', mc: '#e4dfcf', lume: '#e4dfcf', mst: '#d6d8da', tk: 'none', tc: '#cdd3d7', mk: { t: 'baton', w: 11, len: 32, r: 129, only: [0, 3, 6, 9], lu: 1 }, hd: ['arrow', '#d6d8da', 71, 130, 20, 9, { lume: '#e6d5bc', tail: 14 }], sc: ['needle', '#dcdee0', 131], x: [['sub', 0, 0, 133, { tc: '#cdd3d7', n: 60, maj: 5, tl: .93, nr: .69, ns: .23, nums: [['1', 30], ['2', 60], ['3', 90], ['4', 120], ['5', 150], ['6', 180], ['7', 210], ['8', 240], ['9', 270], ['10', 300], ['11', 330], ['12', 0]] }]], pin: '#d6d8da', capR: 10 },
    { n: 'Plum fumé enamel, gold numerals', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', handBody: 'polish', cap: 'polish' }, a: 'after the anOrdain Model 1 Plum Fumé', Rd: 171, bz: { f: '#d9dbdd' }, face: '#2a0a12', pat: ['sun', '#6b1534', '#14060a'], mc: '#dcb878', mst: '#c89b5c', tk: 'ticks', tc: '#dcb878', mk: { t: 'arabic', s: 36, r: 122, only: [0, 2, 4, 6, 8, 10], len: 40, w: 1.8, serif: 1 }, hd: ['dauphine', '#c9a06a', 98, 142, 9, 10], sc: ['needle', '#c9a06a', 155], pin: '#e0b85c' },
    { n: 'White porcelain, cobalt calligraphy numerals', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'gloss', handBody: 'polish', cap: 'polish' }, a: 'after the anOrdain Model 1 Porcelain', Rd: 170, bz: { f: '#d9dbdd' }, face: '#f7f7f4', mc: '#22409a', mst: '#1d3f7d', tk: 'rail', ra: 156, rb: 164, tc: '#22409a', mk: { t: 'arabic', s: 36, r: 124, only: [0, 2, 4, 6, 8, 10], len: 24, w: 1.8, serif: 1 }, hd: ['breguet', '#1d3f7d', 102, 146, 7, 8], sc: ['needle', '#1d3f7d', 157], pin: '#c9ccd0' },
    { n: 'Blue crosshair, ribbed steel ring', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Universal Genève Polerouter', face: '#123f7c', mc: '#dfe1e4', lume: '#f1f4f2', mst: '#dfe1e4', tk: 'ticks', tc: '#eef1f4', date: 3, mk: { t: 'baton', w: 11, len: 36, r: 158, only: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11], ap: 1 }, hd: ['dauphine', '#e3e5e8', 92, 140, 16, 13, { lume: '#f1f4f2' }], sc: ['counter', '#e3e5e8', 136], x: [['date', 3, 140, '#f4f5f5', '#15181d', '#dfe1e4']], pin: '#dfe1e4' },
    { n: 'Tropical brown diver', fin: { case: 'satin', bezel: 'matte', dial: 'matte', handBody: 'satin' }, a: 'after the Omega Seamaster Diver 300M 007 Edition', cf: '#a5a29d', Rd: 150, bz: { t: 'dive', f: '#3b302e', fg: '#dcb492', lume: '#dcb492' }, face: '#40352f', mc: '#dcb492', lume: '#dcb492', mst: '#8f8b86', tk: 'ticks', tc: '#dcb492', mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['sword', '#8f8b86', 100, 160, 18, 14, { lume: '#dcb492' }], sc: ['lolli', '#b9b5af', 170, { lume: '#dcb492' }], pin: '#8f8b86' },
    { n: 'Silver teak dial, orange seconds', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'lacquer', applied: 'polish', handBody: 'polish', cap: 'matte' }, a: 'after the Omega Seamaster Aqua Terra', Rd: 156, bz: { f: '#d3d6d9' }, face: '#e8e7e7', pat: ['ribs', '#cfd0d1', '#f6f6f6'], mc: '#4a4a4e', lume: '#f6f7f5', mst: '#4a4a4e', tk: 'ticks', tc: '#17171a', date: 6,
      mk: { t: 'baton', w: 14, len: 44, r: 150, ap: 1, lu: 1 }, hd: ['sword', '#4a4a4e', 100, 152, 18, 14, { lume: '#f6f7f5', tail: 20 }], sc: ['thin', '#e4651d', 168], x: [['date', 6, 126, WHITE, INK]], pin: '#e4651d' },
    { n: 'White pilot, countdown bezel', fin: { case: 'polish', bezel: 'satin', dial: 'gloss', handBody: 'matte', cap: 'matte' }, a: 'after the Sinn 104', Rd: 150, bz: { t: 'dive', f: '#14110f', fg: '#c6c9ce', lume: '#dfe6d3' }, face: '#f4f3f5', mc: '#17161a', lume: '#e6ebdf', tk: 'ticks', tc: '#17161a', tkAll: 1, date: 3, mk: { t: 'baton', w: 11, len: 34, r: 150, lu: 1 }, hd: ['syringe', '#131214', 116, 164, 17, 14, { lume: '#e6ebdf', tail: 6 }], sc: ['lolli', '#131214', 166, { lume: '#e6ebdf' }], x: [['date', 3, 128, '#fbfbfb', '#17161a', '#17161a', [32, 28, 21]]] },
    { n: 'Blue sunburst, notched bezel', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Vacheron Constantin Overseas', Rd: 156, bz: { f: '#d3d6da' }, face: '#00469a', mc: '#eef2f6', lume: '#f4f6f6', mst: '#dfe2e6', tk: 'ticks', tc: '#e9eef4', date: 3, mk: { t: 'baton', w: 9, len: 40, r: 128, only: [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], ap: 1, lu: 1 }, hd: ['baton', '#dfe2e6', 92, 126, 12, 11, { lume: '#f4f6f6', tail: 0 }], sc: ['counter', '#dfe2e6', 146], x: [['date', 3, 118, '#f1f1ee', '#16171a', '#dfe2e6']], pin: '#dfe2e6' },
    { n: 'Navy lacquer diver', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'ceramic', dial: 'lacquer', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Longines HydroConquest', Rd: 150, bz: { t: 'dive', f: '#0b2742', fg: '#e9ebea', lume: '#eceee9' }, face: '#0b2742', mc: '#eceee9', lume: '#eceee9', mst: '#dfe1e4', tk: 'ticks', tc: '#e9ebea', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['arrow', '#dfe1e4', 98, 160, 15, 12, { lume: '#eceee9' }], sc: ['lolli', '#dfe1e4', 170, { lume: '#eceee9' }], x: [['date', 3, 118, WHITE, INK]], pin: '#dfe1e4' },
    { n: 'Brown enamel, sand and brown bezel', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'ceramic', dial: 'gloss', handBody: 'lacquer', cap: 'lacquer' }, a: 'after the Serica Travel Chronometer', Rd: 150, bz: { t: 'ampm', a: '#4a2817', b: '#dad7d3', fga: '#f1efe9', fgb: '#4a2817', arc: [277.4, 83.3], words: ['ANTE MERIDIEM', 'POST MERIDIEM'] }, face: '#2c180d', mc: '#e6dac2', lume: '#e6dac2', mst: '#cf9f5e', tk: 'ticks', tc: '#f1efe9', tkAll: 1, mk: { t: 'baton', w: 16, len: 50, r: 131, stub: [1, 2, 4, 5, 7, 8, 10, 11], sr: 110, ap: 1, lu: 1 }, hd: ['arrow', '#f0efeb', 96, 163, 24, 13, { tail: 16 }], sc: ['thin', '#f0efeb', 172], gmt: '#9a5a2a', pin: '#f0efeb' },
    { n: 'Turquoise diver, broad minute hand', fin: { case: 'brush circular', bezel: 'polish', dial: 'matte', handBody: 'matte', cap: 'matte' }, a: 'after the Doxa Sub 300 Aquamarine', cs: 'cushion', Rd: 142, bz: { t: 'dive', f: '#d5d7da', fg: INK }, face: '#12cbd0', mc: INK, tk: 'ticks', tc: INK, tkAll: 1, date: 3, mk: { t: 'baton', w: 14, len: 24, r: 150 }, hd: ['block', INK, 92, 140, 12, 24, { lume: WHITE }], sc: ['lolli', INK, 150, { lume: WHITE }], x: [['date', 3, 122, WHITE, INK]], pin: INK },
    { n: 'Octagon, smoked gold tapisserie', a: 'after the Audemars Piguet Royal Oak in yellow gold', cs: 'oct', Rd: 146, bz: { f: '#dcbb72', screws: 1 }, face: '#b88f42', pat: ['grid', '#7d5c22', '#d2aa58'], mc: '#f4f1e6', mst: '#d9b566', tk: 'ticks', tc: '#17120a', date: 3, mk: { t: 'baton', w: 9, len: 38, dbl: 1, r: 158, ap: 1, lu: 1 }, hd: ['baton', '#f1e3bc', 100, 156, 12, 10, { st: '#a8823a', tail: 12 }], sc: null, pin: '#e2c072', x: [['date', 3, 150, '#a5844a', '#14100a']],
      fin: { case: { mat: 'brush 0', edge: 'polish', ew: 2 }, bezel: { mat: 'brush 0', edge: 'polish', ew: 5, prof: 'chamfer', h: 2.2, w: 5 }, screw: 'polish', dial: 'metallic', print: 'matte', applied: 'polish', handBody: 'polish', cap: 'polish' } },
    { n: 'Blue eagle-iris dial, eight-screw bezel', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'brush 0', dial: 'sunray', applied: 'satin', handBody: 'polish', cap: 'polish' }, a: 'after the Chopard Alpine Eagle 41', Rd: 146, bz: { f: '#d3d6d9', screws: 1 }, face: '#2f4569', mc: '#dfe0e8', lume: '#dfe0e8', mst: '#e2e4e6', tk: 'ticks', tc: '#e6e8ea', mk: { t: 'roman', s: 40, r: 110, only: [0, 3, 6, 9], w: 9, len: 34, ap: 1 }, hd: ['baton', '#e2e4e6', 84, 124, 11, 9, { lume: '#dfe0e8', tail: 24 }], sc: ['thin', '#e2e4e6', 140], x: [['date', 4.5, 122, '#1b2638', '#e6e8ea']], pin: '#e2e4e6' },
    { n: 'Gloss black, plain white batons', fin: { case: 'brush circular', bezel: 'brush circular', dial: 'gloss', handBody: 'matte', cap: 'matte' }, a: 'after the Sinn 556 I', Rd: 158, bz: { f: '#b9b5b0' }, face: '#060607', mc: '#f0f4f2', lume: '#f0f4f2', tk: 'ticks', tc: '#eef1f1', tkAll: 1, date: 3, mk: { t: 'baton', w: 10, len: 42, r: 154, lu: 1 }, hd: ['pencil', '#f0f4f2', 86, 134, 15, 12, { lume: '#f0f4f2' }], sc: ['thin', '#e9ecec', 138], x: [['date', 3, 106, '#0b0b0d', '#eef1f1']], pin: '#0c0c0d' },
    { n: 'Pleated slate dial, copper batons', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'brush 0', dial: 'sunray' }, a: 'after the Formex Aria', Rd: 163, bz: { f: '#a9a6a1' }, face: '#474c52', mc: '#ecb795', mst: '#ecb795', tk: 'ticks', tc: '#d9a180', lume: '#d0693f', mk: { t: 'baton', w: 14, len: 40, r: 157, ap: 1, lu: 1 }, hd: ['baton', '#ecb795', 116, 145, 13, 10, { lume: '#d0693f', tail: 0 }], x: [['sub', 0, 65, 45, { f: '#3e4349', tc: '#d9a180', n: 12, maj: 1 }]] },
    { n: 'Blue sunburst slide rule, silver sub-dials', a: 'after the Sinn 903 Ti II Jubiläum', cs: 'beaded', Rd: 161, bz: { t: 'rule', ro: 187, f: '#b2aea6', fg: '#17181a', red: '#c3162a' }, face: '#2f4d80', pat: ['sun', '#4a78b0', '#26406c'], mc: '#eef0f2', mst: '#d3d0ca', mk: { t: 'baton', w: 7, len: 32, r: 125, ap: 1, lu: 1, only: [1, 2, 4, 5, 7, 8, 10, 11] }, hd: ['pencil', '#e4e2de', 80, 121, 12, 11, { lume: '#eceeec', tail: 6 }], sc: { at: [-83, 0], r: 43, col: '#101113', tc: '#17181a', f: '#d6d3cc', n: 12, maj: 4, nums: [['60', 0], ['20', 120], ['40', 240]], ns: .26, nr: .58, tl: .8 },
      x: [['rule', '#eef0f2', '#c3162a'], ['sub', 83, 0, 43, { f: '#d6d3cc', tc: '#17181a', hc: '#101113', n: 30, maj: 5, nums: [['30', 0], ['10', 120], ['20', 240]], ns: .26, nr: .58, tl: .8, hand: 0 }], ['sub', 0, 81, 43, { f: '#d6d3cc', tc: '#17181a', hc: '#101113', n: 12, nums: [['12', 0], ['3', 90], ['6', 180], ['9', 270]], ns: .26, nr: .58, tl: .8, hand: 0 }], ['needle', '#d9dbde', 126]], pin: '#d9dbde', capR: 9,
      fin: { case: { mat: 'polish', h: 3, w: 8 }, bezel: { mat: 'satin circular', z: 1.2, prof: 'flat', glass: 1 }, bezelMark: { z: 0 }, dial: 'sunray', sub: { mat: 'satin circular' }, applied: 'polish', handBody: 'polish', cap: 'polish' } },
    { n: 'Champagne sunray day and date', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Tudor Royal', face: '#d3ad68', mc: '#d9b45c', lume: '#f3ead2', tk: 'ticks', tc: '#17130c', date: 3, mk: { t: 'baton', s: 34, r: 140, only: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11], len: 46, w: 12, ap: 1 }, hd: ['baton', '#e0bb72', 100, 168, 14, 11, { lume: '#f3ead2', tail: 30 }], sc: ['thin', '#e0bb72', 166], x: [['date', 3, 128, '#17130c', '#f4f1ea', '#e0bb72']], pin: '#dfe0e2' },
    { n: 'Silver sunray, gold Roman numerals', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Tudor Royal 36 mm', bz: { f: '#d5d7da' }, face: '#d2d1cf', mc: '#d9b45c', lume: '#f3ead2', tk: 'rail', ra: 163, rb: 170, tc: '#141414', date: 3, mk: { t: 'roman', s: 34, r: 143, only: [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11] }, hd: ['baton', '#e0bb72', 100, 166, 14, 11, { lume: '#f3ead2', tail: 32 }], sc: ['thin', '#e0bb72', 168], x: [['date', 3, 129, '#f4f1ea', '#17130c', '#cfcfce']], pin: '#e0bb72' },
    { n: 'Silver sunray, gold batons, no date', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Tudor Royal 30 mm', bz: { f: '#d5d7da' }, face: '#d2d1cf', mc: '#d9b45c', lume: '#f3ead2', tk: 'ticks', tc: '#141414', mk: { t: 'baton', r: 140, len: 46, w: 13, ap: 1 }, hd: ['baton', '#e0bb72', 98, 164, 14, 11, { lume: '#f3ead2', tail: 32 }], sc: ['thin', '#e0bb72', 166], pin: '#e0bb72' },
    { n: 'Polar white, orange 24-hour hand', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'brush radial', dial: 'gloss', handBody: 'matte' }, a: 'after the Rolex Explorer II', Rd: 150, bz: { t: 'gmt', a: '#c6c9cc', b: '#c6c9cc', fg: '#17171a' }, face: '#fbfbfb', mc: '#f4f4f3', lume: '#f4f4f3', mst: '#17171a', tk: 'ticks', tc: '#17171a', date: 3, mk: { t: 'dots', lu: 1 }, hd: ['mercedes', '#17171a', 100, 162, 17, 13, { lume: '#f4f4f3' }], sc: ['lolli', '#17171a', 170, { lume: '#f4f4f3' }], gmt: '#eb5f01', x: [['date', 3, 142, WHITE, INK]] },
    { n: 'White lacquer, lumed batons', fin: { case: { mat: 'polish' }, bezel: 'polish', dial: 'gloss', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Rolex Datejust 41', face: '#f8f8f6', mc: '#d9dbdd', lume: '#fdfdfb', mst: '#c3c7cb', tk: 'ticks', tc: '#141414', date: 3, mk: { t: 'baton', w: 13, len: 42, r: 142, only: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11], ap: 1, lu: 1 }, hd: ['baton', '#a9aeb3', 102, 162, 13, 12, { lume: '#fdfdfb', tail: 30 }], sc: ['thin', '#8d9297', 172], x: [['date', 3, 122, '#fdfdfb', '#141414', '#d3d6d9']], pin: '#c3c7cb' },
    { n: 'Blue sunray diver', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'ceramic', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Glashütte Original SeaQ', Rd: 150, bz: { t: 'dive', f: '#14294c', fg: '#eef1f4', lume: '#f3f4ef' }, face: '#143659', mc: '#f3f4ef', lume: '#f3f4ef', mst: '#dfe1e4', tk: 'ticks', tc: '#eef1f4', date: 3, mk: { t: 'baton', w: 11, len: 38, r: 131, stub: [0, 2, 4, 6, 8, 10], sr: 172, ap: 1, lu: 1 }, hd: ['pencil', '#dfe1e4', 80, 136, 14, 13, { lume: '#f3f4ef', tail: 10 }], sc: ['lolli', '#dfe1e4', 146, { lume: '#f3f4ef' }], x: [['date', 3, 122, '#10294a', '#eef1f4', '#eef1f4', [38, 33, 25]], ['sub', 0, 0, 4, { tc: '#f3f4ef', n: 1, maj: 1, tl: .96, nr: 27.2, ns: 13.2, nums: [['12', 0], ['2', 60], ['4', 120], ['6', 180], ['8', 240], ['10', 300]] }]], pin: '#dfe1e4' },
    { n: 'Black and burgundy GMT, gilt', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'matte', dial: 'satin', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Tudor Black Bay 58 GMT', Rd: 150, bz: { t: 'gmt', a: '#111215', b: '#670f1f', fg: '#cfa87c' }, face: '#121418', mc: '#efedd0', lume: '#efedd0', mst: '#d8b48c', tk: 'ticks', tc: '#f2d1a0', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['snow', '#d8b48c', 104, 162, 17, 13, { lume: '#efedd0' }], sc: ['lolli', '#d8b48c', 170, { lume: '#efedd0' }], gmt: '#d8b48c', x: [['date', 3, 142, '#f1f0cc', '#121316']] },
    { n: 'Dune white expedition dial', fin: { case: 'brush circular', bezel: 'brush circular', dial: 'matte', handBody: 'matte', cap: 'matte' }, a: 'after the Tudor Ranger 39', Rd: 154, bz: { f: '#c9ccd0' }, face: '#f1e0c9', mc: '#151314', lume: '#f7e7d0', tk: 'ticks', tc: '#151314', tkAll: 1, mk: { t: 'arabic', s: 42, r: 128, wt: 700, only: [0, 3, 6, 9], len: 30, w: 9 }, hd: ['arrow', '#151314', 98, 152, 17, 9, { lume: '#f7e7d0', tail: 6 }], sc: ['thin', '#e80008', 158] },
    { n: 'Black expedition dial', fin: { case: 'brush circular', bezel: 'brush circular', dial: 'matte', handBody: 'satin', cap: 'satin', handLume: { col: '#f1e8c6' } }, a: 'after the Tudor Ranger 36', Rd: 154, bz: { f: '#c9ccd0' }, face: '#212122', mc: '#f1e8c6', lume: '#f1e8c6', tk: 'ticks', tc: '#e6dcb4', tkAll: 1, mk: { t: 'arabic', s: 42, r: 128, wt: 700, only: [0, 3, 6, 9], len: 30, w: 9, lu: 1 }, hd: ['arrow', '#dcdcd9', 98, 152, 17, 9, { lume: '#f1e8c6', tail: 6 }], sc: ['thin', '#c0202a', 158], pin: '#dcdcd9' },
    { n: 'Titanium snowflake diver', fin: { case: { mat: 'brush circular', edge: 'satin', ew: 2 }, bezel: 'satin circular', bezelMark: { col: '#efeee4' }, bezelPip: { col: '#efeee4' }, dial: 'sunray', appliedLume: { col: '#efeee4' }, handLume: { col: '#efeee4' } }, a: 'after the Tudor Pelagos 39', Rd: 150, bz: { t: 'dive', f: '#1d1d1e', fg: '#efeee4', lume: '#efeee4' }, face: '#131314', mc: '#efeee4', lume: '#efeee4', mst: '#efeee4', tk: 'ticks', tc: '#e6e6e3', mk: { t: 'squares', ap: 1, lu: 1 }, hd: ['snow', '#e4e3dd', 104, 166, 17, 13, { lume: '#efeee4' }], sc: ['lolli', '#e4e3dd', 170, { lume: '#efeee4' }], pin: '#17181b' },
    { n: 'Champagne sunray, ten diamonds', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Rolex Datejust 36', face: '#e6c78a', mc: '#d9b45c', tk: 'ticks', tc: '#1a130a', date: 3, mk: { t: 'dots', s: 11, r: 138, only: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11], ap: 1 }, hd: ['baton', '#d9b45c', 98, 152, 11, 8, { tail: 28 }], sc: ['thin', '#d9b45c', 160], x: [['date', 3, 122, '#fbfaf5', '#14100a', '#d9b45c']], pin: '#d9b45c' },
    { n: 'Green lacquer, paired batons, Opus 5.6', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'gloss', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Rolex Oyster Perpetual 41', face: '#00683b', mc: '#f4f5f1', lume: '#f4f5f1', mst: '#e4e6e8', tk: 'ticks', tc: '#f4f5f1', mk: { t: 'baton', w: 15, len: 48, dbl: 1, r: 144, ap: 1, lu: 1 }, hd: ['baton', '#e4e6e8', 112, 172, 14, 13, { lume: '#f4f5f1', tail: 33 }], sc: ['thin', '#e4e6e8', 181], pin: '#e4e6e8' },
    { n: 'Meadow lacquer baton', fin: { dial: 'gloss' }, a: 'after the Rolex Oyster Perpetual 41', face: '#0e6a3e', mc: '#eef0f1', lume: LUME, mst: '#d8d9da', tk: 'ticks', tc: '#f1f3ef', mk: { t: 'baton', ap: 1, lu: 1, r: 160, len: 40, w: 9 }, hd: ['baton', '#dfe0e2', 100, 164, 13, 9, { lume: LUME }], sc: ['needle', '#dfe0e2', 172] },
    { n: 'Green lacquer baton dial, Sonnet', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'lacquer', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Rolex Oyster Perpetual 41', face: '#0f6a3e', mc: '#f1f2ee', lume: '#f1f2ee', mst: '#dfe0e2', tk: 'ticks', tc: '#f1f2ee', mk: { t: 'baton', w: 10, len: 36, r: 160, only: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], ap: 1, lu: 1 }, hd: ['baton', '#dfe0e2', 100, 156, 12, 10, { lume: '#f1f2ee', tail: 12 }], sc: ['thin', '#dfe0e2', 168] },
    { n: 'Green lacquer double-baton', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'lacquer', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Rolex Oyster Perpetual 41', face: '#0c633a', mc: '#f4f3ee', lume: '#f3f2eb', mst: '#dfe1e4', tk: 'ticks', tc: '#f4f3ee', mk: { t: 'baton', w: 10, len: 38, dbl: 1, r: 158, ap: 1, lu: 1 }, hd: ['baton', '#dfe1e4', 100, 158, 12, 10, { lume: '#f3f2eb', tail: 16 }], sc: ['thin', '#dfe1e4', 172], pin: '#dfe1e4' },
    { n: 'Champagne diamond dial', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Rolex Datejust 36', face: '#e8c98a', mc: '#d9b45c', tk: 'ticks', tc: '#3a2c14', date: 3, mk: { t: 'baton', s: 34, r: 140, only: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11], len: 40, w: 4, ap: 1 }, hd: ['dauphine', '#d9b45c', 100, 156, 16, 13], sc: ['counter', '#d9b45c', 172], x: [['date', 3, 128, '#191e27', '#f2f3f4', '#d9b45c']], pin: '#d9b45c' },
    { n: 'Blue-grey sunray date', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, bezel: 'polish', dial: 'sunray', applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the Jaeger-LeCoultre Master Control Chronometre Date', face: '#3a4b5e', mc: '#e3e5e8', tk: 'ticks', tc: '#dfe3e8', date: 3, mk: { t: 'arabic', s: 34, r: 140, only: [0, 6, 9], len: 40, w: 4, ap: 1 }, hd: ['dauphine', '#e3e5e8', 100, 156, 16, 13], sc: ['counter', '#e3e5e8', 172], x: [['date', 3, 128, '#191e27', '#f2f3f4', '#e3e5e8']], pin: '#e3e5e8' },
    { n: 'Left-handed green-black GMT', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'ceramic', dial: 'gloss' }, a: 'after the Rolex GMT-Master II 126720VTNR', Rd: 150, bz: { t: 'gmt', a: '#111214', b: '#005a28', fg: '#e6e8ea' }, face: '#111214', mc: '#f3f3ee', lume: '#f3f3ee', mst: '#d8d9da', tk: 'ticks', tc: '#e8e8e4', date: 9, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['mercedes', '#dfe0e2', 100, 162, 17, 13, { lume: '#f3f3ee' }], sc: ['lolli', '#dfe0e2', 170, { lume: '#f3f3ee' }], gmt: '#006734', x: [['date', 9, 142, WHITE, INK]] },
    { n: 'Ivory pointer date', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'brush circular', dial: 'matte', handBody: 'matte', cap: 'matte' }, a: 'after the Farer Pembroke III', face: '#e6d6c1', mc: '#002842', lume: '#efe3cf', tk: 'rail', tc: '#002842', mk: { t: 'arabic', s: 40, r: 128, wt: 600, only: [1, 2, 4, 5, 7, 8, 10, 11], len: 14, w: 6 }, hd: ['sword', '#002842', 100, 160, 17, 14, { lume: '#efe3cf' }], sc: ['lolli', '#002842', 160, { lume: '#f3f1e8' }], x: [['needle', '#ce0207', 150]], pin: '#002842' },
    { n: 'Slate dial, platinum bezel', fin: { case: 'polish', bezel: 'blast', dial: 'sunray', handBody: 'polish' }, a: 'after the Rolex Yacht-Master', Rd: 150, bz: { t: 'dive', f: '#b4b7bb', fg: '#eceded' }, face: '#474a50', mc: '#f3f3ee', lume: '#f3f3ee', mst: '#d8d9da', tk: 'ticks', tc: '#e8e8e4', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['mercedes', '#dfe0e2', 100, 162, 17, 13, { lume: '#f3f3ee' }], sc: ['lolli', '#45aee0', 170, { lume: '#f3f3ee' }], x: [['date', 3, 142, WHITE, INK]] },
    { n: 'Slate dial, platinum bezel, 37 mm', fin: { case: 'polish', bezel: 'blast', dial: 'sunray', handBody: 'polish' }, a: 'after the Rolex Yacht-Master 37', Rd: 150, bz: { t: 'dive', f: '#b4b7bb', fg: '#eceded' }, face: '#474a50', mc: '#f3f3ee', lume: '#f3f3ee', mst: '#d8d9da', tk: 'ticks', tc: '#e8e8e4', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['mercedes', '#dfe0e2', 100, 162, 17, 13, { lume: '#f3f3ee' }], sc: ['lolli', '#45aee0', 170, { lume: '#f3f3ee' }], x: [['date', 3, 142, WHITE, INK]] },
    { n: 'Matte black, raised ceramic scale', fin: { case: 'brush', bezel: 'blast', dial: 'matte', handBody: 'polish' }, a: 'after the Rolex Yacht-Master 42', Rd: 150, bz: { t: 'dive', f: '#161617', fg: '#3a3a3c' }, face: '#121213', mc: '#f3f3ee', lume: '#f3f3ee', mst: '#d8d9da', tk: 'ticks', tc: '#e8e8e4', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['mercedes', '#dfe0e2', 100, 162, 17, 13, { lume: '#f3f3ee' }], sc: ['lolli', '#dfe0e2', 170, { lume: '#f3f3ee' }], x: [['date', 3, 142, WHITE, INK]] },
    { n: 'Silver Portugieser', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, dial: 'grained', sub: { mat: 'satin circular' }, applied: 'polish', handBody: 'polish', cap: 'polish' }, a: 'after the IWC Portugieser Chronograph', face: '#eef0f1', mc: BLUED, tk: 'rail', tc: INK, mk: { t: 'arabic', s: 32, r: 144, ap: 1 }, hd: ['leaf', BLUED, 118, 163, 12, 9], sc: { at: [0, 81], r: 56, col: BLUED, tc: INK, n: 12, nums: [['60', 0], ['15', 90], ['30', 180], ['45', 270]] }, x: [['sub', 0, -81, 56, { tc: INK, hc: BLUED, n: 30, maj: 5, nums: [['30', 0], ['10', 120], ['20', 240]], hand: 0 }], ['needle', BLUED, 172]], pin: BLUED },
    { n: 'Stacked lume numerals', fin: { case: 'brush circular', dial: 'lacquer', handBody: 'matte', cap: 'matte' }, a: 'after the Farer Resolute', cf: '#c4c7cb', face: '#f6f7f6', mc: '#101114', lume: '#8fd3ee', tk: 'ticks', tc: '#101114', tkAll: 1, mk: { t: 'stack', s: 44, r: 144, k: .86 }, hd: ['pencil', '#101114', 100, 160, 13, 10, { lume: '#8fd3ee', tail: 12 }], sc: ['counter', '#f26a1b', 170] },
    { n: 'Opaline GMT', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'matte', dial: 'grained', handBody: 'matte' }, a: 'after the Tudor Black Bay GMT', Rd: 150, bz: { t: 'gmt', a: '#1d3466', b: '#8e1f2c', fg: '#f1f1ec' }, face: '#ecebe5', mc: '#f6f6f0', lume: '#f6f6f0', mst: '#17181b', tk: 'ticks', tc: '#17181b', date: 3, mk: { t: 'dots', lu: 1 }, hd: ['snow', '#17181b', 104, 162, 17, 13, { lume: '#f6f6f0' }], sc: ['lolli', '#17181b', 170, { lume: '#f6f6f0' }], gmt: RED, x: [['date', 3, 142, WHITE, INK]] },
    { n: 'Turquoise chronograph', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'matte', dial: 'matte', handBody: 'polish' }, a: 'after the Tudor Black Bay Chrono', Rd: 158, bz: { t: 'tachy', f: '#101113', fg: '#e8e8e4' }, face: '#63cfd3', mc: '#f6f6f0', lume: '#f6f6f0', mst: '#d8d9da', tk: 'ticks', tc: '#17181b', tkAll: 1, date: 6, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['snow', '#e4e6e8', 100, 154, 16, 12, { lume: '#f6f6f0' }], sc: { at: [-84, 0], r: 40, col: '#f3f1ea', tc: '#f3f1ea', f: '#141517', n: 12 }, x: [['sub', 84, 0, 40, { f: '#141517', tc: '#f3f1ea', n: 30, maj: 5, hand: 0 }], ['date', 6, 138, WHITE, INK], ['needle', '#e4e6e8', 172]], pin: '#e4e6e8' },
    { n: 'Green square', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, dial: 'sunray', handBody: 'polish' }, a: 'after the Trafford Crossroads', cs: 'cushion', ds: 'cushion', cf: '#c6c9cd', Rd: 168, face: '#1f5a3c', mc: '#f3f2ea', tk: 'ticks', tc: '#f3f2ea', tkAll: 1, mk: { t: 'arabic', s: 40, r: 140, wt: 600 }, hd: ['pencil', ROSE, 96, 150, 12, 9, { lume: '#f3f2ea', tail: 10 }], sc: ['thin', '#d8dadc', 166], pin: ROSE },
    { n: 'Ribbed white dial, blue batons', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'brush circular', dial: 'lacquer' }, a: 'after the Formex Essence', Rd: 156, bz: { f: '#cdd0d4', screws: 1 }, face: '#f2f3f3', pat: ['ribs', '#dfe2e4', '#ffffff'], mc: '#2b50c4', mst: '#2b50c4', tk: 'ticks', tc: '#3a3c40', date: 6, mk: { t: 'baton', w: 10, len: 36, dbl: 1, r: 160, ap: 1 }, hd: ['baton', '#2b50c4', 100, 156, 11, 9, { tail: 12 }], sc: ['thin', '#2b50c4', 168], x: [['date', 6, 140, WHITE, '#2b50c4']] },
    { n: 'Ivory flight numerals', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, dial: 'grained' }, a: 'after the Longines Spirit', face: '#ebe7d8', mc: '#3a3b3e', tk: 'rail', tc: '#3a3b3e', mk: { t: 'arabic', s: 36, r: 138, wt: 500, only: [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], len: 8, w: 4 }, hd: ['sword', '#b9bcc1', 98, 158, 18, 14, { lume: '#f1efe2', st: '#4a4c50' }], sc: ['thin', RED, 170], x: [['date', 3, 132, WHITE, INK]], pin: '#d9dbde' },
    { n: 'Ice-blue sunray', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, dial: 'sunray' }, a: 'after the Tissot Gentleman', face: '#9fd6da', mc: '#c9ccd1', mst: '#5d646b', tk: 'ticks', tc: '#2c3a40', date: 3, mk: { t: 'baton', w: 8, len: 38, dbl: 1, r: 160, ap: 1 }, hd: ['baton', '#c9ccd1', 100, 158, 11, 8, { st: '#5d646b', tail: 12 }], sc: ['thin', '#5d646b', 170], x: [['date', 3, 146, WHITE, INK]] },
    { n: 'Blue dial, screwed bezel', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, bezel: 'brush circular', dial: 'sunray' }, a: 'after the Baume & Mercier Riviera', Rd: 150, bz: { f: '#cfd2d6', screws: 1 }, face: '#1b3a8c', mc: '#eef0f4', mst: '#c9ccd1', tk: 'ticks', tc: '#dfe3ea', date: 3, mk: { t: 'roman', s: 44, r: 140, only: [0], w: 7, len: 36 }, hd: ['sword', '#eceef0', 98, 158, 14, 11, { lume: '#f4f4ee', st: '#9aa0a8' }], sc: ['thin', '#eceef0', 168], x: [['date', 3, 146, '#f4f4ee', INK]] },
    { n: 'Pastel blue diver', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 3 }, dial: 'matte', handBody: 'matte', cap: 'matte' }, a: 'after the Halios Seaforth', cf: '#b9bcc0', face: '#a3d7e8', mc: '#f6f6f0', lume: '#f6f6f0', mst: '#17181b', tk: 'ticks', tc: '#17181b', tkAll: 1, mk: { t: 'baton', w: 11, len: 34, dbl: 1, r: 156, lu: 1 }, hd: ['pencil', '#17181b', 98, 158, 13, 10, { lume: '#f6f6f0', tail: 12 }], sc: ['lolli', '#17181b', 170, { lume: '#f6f6f0' }] },
    { n: 'Champagne diver', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'ceramic', dial: 'sunray' }, a: 'after the Mido Ocean Star', Rd: 150, bz: { t: 'dive', f: '#131314', fg: '#d9b869', lume: LUME }, face: '#e2cd97', mc: LUME, lume: LUME, mst: '#c8a04a', tk: 'ticks', tc: '#4a3d1c', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['pencil', '#c8a04a', 100, 160, 15, 12, { lume: LUME, tail: 12 }], sc: ['lolli', '#c8a04a', 170, { lume: LUME }], x: [['date', 3, 142, WHITE, INK]] },
    { n: 'White expedition dial', fin: { case: 'brush circular', bezel: 'brush circular', dial: 'matte', handBody: 'matte', cap: 'matte' }, a: 'after the Hamilton Khaki Field Expedition', Rd: 152, bz: { f: '#cdd0d4' }, face: '#f5f5f1', mc: '#131416', lume: '#d9c08c', tk: 'ticks', tc: '#131416', tkAll: 1, mk: { t: 'arabic', s: 42, r: 138, wt: 700 }, hd: ['syringe', '#131416', 96, 156, 14, 11, { lume: '#d9c08c', tail: 10 }], sc: ['thin', '#131416', 168] },
    { n: 'Titanium diver, turquoise lume', fin: { case: 'blast', bezel: 'matte', dial: 'matte', handBody: 'satin' }, a: 'after the Certina DS Action Diver', cf: '#8f918e', Rd: 150, bz: { t: 'dive', f: '#2b2d2e', fg: '#e3e4e0', lume: '#7fe3da' }, face: '#121315', mc: '#7fe3da', lume: '#7fe3da', mst: '#aeb0ad', tk: 'ticks', tc: '#e3e4e0', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['sword', '#c5c7c4', 100, 160, 20, 15, { lume: '#7fe3da' }], sc: ['lolli', '#c5c7c4', 170, { lume: '#7fe3da' }], x: [['date', 3, 142, WHITE, INK]] },
    { n: 'Slide-rule chronograph', a: 'after the Breitling Navitimer', cs: 'beaded', Rd: 154, bz: { t: 'rule', ro: 181, f: '#141517', fg: '#f1f1ec', red: RED }, face: '#234a68', pat: ['sun', '#3f6d8f', '#234a68'], mc: '#f0f0ec', mst: '#d3d6da', mk: { t: 'baton', w: 9.5, len: 30, r: 137, dbl: 1, ap: 1, lu: 1, stub: [3, 6, 9], sr: 158 }, hd: ['pencil', '#e4e6e8', 105, 150, 13, 11, { lume: '#f0f0ec', tail: 19 }], sc: { at: [-95, 0], r: 56, col: '#dfe0e2', tc: '#f1f1ec', f: '#141517', n: 12, maj: 4, nums: [['60', 0], ['20', 120], ['40', 240]], ns: .26, nr: .58, tl: .8 },
      x: [['rule', '#f1f1ec', RED], ['sub', 95, 0, 56, { f: '#141517', tc: '#f1f1ec', hc: '#dfe0e2', n: 30, maj: 5, nums: [['30', 0], ['10', 120], ['20', 240]], ns: .26, nr: .58, tl: .8, hand: 0 }], ['sub', 0, 95, 56, { f: '#141517', tc: '#f1f1ec', hc: '#dfe0e2', n: 12, nums: [['12', 0], ['3', 90], ['9', 270]], ns: .26, nr: .58, tl: .8, hand: 0 }], ['date', 6, 131, '#1f2022', '#f1f1ec', null, [28, 30, 18]], ['needle', RED, 176, '#dfe0e2']], pin: '#d9dbde', capR: 9,
      fin: { case: { mat: 'polish', h: 3, w: 8 }, bezel: { mat: 'matte', z: 1.2, prof: 'flat', glass: 1 }, bezelMark: { z: 0 }, dial: 'sunray', sub: { mat: 'matte' }, applied: 'polish', handBody: 'polish', cap: 'polish' } },
    { n: 'Blued hands, gold indices', a: 'the house dial', face: '#f8f6ef', mc: GOLD, tk: 'ticks', mk: { t: 'baton', w: 6, len: 36, dbl: 1, ap: 1 }, hd: ['leaf', BLUED, 108, 160, 13, 10], sc: ['counter', BLUED, 172],
      fin: { case: 'polish', dial: 'grained', print: { mat: 'matte', col: '#a88a47' }, applied: { mat: 'polish', prof: 'roof', h: 1.5 }, handBody: 'polish', cap: 'polish' } },
    { n: 'Railway station clock', fin: { case: 'brush circular', dial: 'matte', handBody: 'matte', cap: 'matte' }, a: 'after Hans Hilfiker’s Swiss railway clock', cf: '#d9dadc', face: WHITE, mc: INK, mk: { t: 'block' }, hd: ['block', INK, 112, 168, 15, 12], sc: ['disc', RED, 172], pin: INK },
    { n: 'Bauhaus line dial', fin: { dial: 'grained' }, a: 'after Max Bill’s 1961 wristwatch', face: '#f4f3ee', mc: INK, mk: { t: 'line' }, hd: ['baton', INK, 104, 162, 4.5, 3.2, { tail: 0 }], sc: ['thin', INK, 176], x: [['date', 3, 128, '#f4f3ee', INK]] },
    { n: 'Glashütte numerals', fin: { dial: 'grained' }, a: 'after the Nomos Tangente', face: '#f6f5f0', mc: INK, tk: 'ticks', tc: INK, mk: { t: 'arabic', only: [0, 2, 4, 8, 10], s: 30, r: 148, wt: 400, w: 2.4, len: 34 }, hd: ['baton', BLUED, 100, 156, 5, 4, { tail: 0 }], sc: { at: [0, 88], r: 38, col: BLUED, tc: INK, n: 12 }, pin: BLUED },
    { n: 'Museum dial', fin: { dial: 'gloss' }, a: 'after Nathan George Horwitt', cf: GOLD, face: '#121214', mc: GOLD, mk: { t: 'museum', ap: 1 }, hd: ['dauphine', GOLD, 104, 154, 15, 12], sc: null, pin: GOLD },
    { n: 'Pilot’s watch, type A', fin: { case: 'blast', dial: 'matte' }, a: 'after the 1940s German observation watches', cf: '#9da1a6', face: '#16171a', mc: LUME, lume: LUME, tk: 'ticks', tkAll: 1, mk: { t: 'fliegerA', lu: 1 }, hd: ['sword', '#2a4a8a', 100, 164, 20, 15, { lume: LUME }], sc: ['thin', LUME, 172] },
    { n: 'Pilot’s watch, type B', fin: { case: 'blast', dial: 'matte' }, a: 'after the 1941 navigator’s dial', cf: '#9da1a6', face: '#16171a', mc: LUME, lume: LUME, tk: 'ticks', tkAll: 1, mk: { t: 'fliegerB', lu: 1 }, hd: ['sword', '#2a4a8a', 84, 164, 20, 15, { lume: LUME }], sc: ['thin', LUME, 172] },
    { n: 'Black dive watch', a: 'after the Rolex Submariner', Rd: 150, bz: { t: 'dive', f: '#111214', fg: '#e8e8e4', lume: LUME }, face: '#111214', mc: LUME, lume: LUME, mst: '#d8d9da', tk: 'ticks', tc: '#e8e8e4', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['mercedes', '#dfe0e2', 100, 162, 17, 13, { lume: LUME }], sc: ['lolli', '#dfe0e2', 170, { lume: LUME }], x: [['date', 3, 142, WHITE, INK]],
      fin: { case: 'polish', bezel: { mat: 'ceramic', prof: 'chamfer', h: .8, w: 2 }, bezelMark: { mat: 'blast', z: -.5, col: '#b9bbbd' }, bezelPip: { col: '#f3f3ee' }, dial: 'gloss', print: 'matte', applied: 'polish', appliedLume: { col: '#f3f3ee' }, handBody: 'polish', handLume: { col: '#f3f3ee' }, cap: 'polish' } },
    { n: 'Snowflake diver', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'satin circular', dial: 'matte' }, a: 'after the Tudor Submariner of 1969', Rd: 150, bz: { t: 'dive', f: NAVY, fg: '#e8e8e4', lume: LUME }, face: NAVY, mc: LUME, lume: LUME, mst: '#d8d9da', tk: 'ticks', tc: '#e8e8e4', mk: { t: 'squares', ap: 1, lu: 1 }, hd: ['snow', '#dfe0e2', 104, 162, 17, 13, { lume: LUME }], sc: ['lolli', '#dfe0e2', 170, { lume: LUME }] },
    { n: 'Expedition 3-6-9', fin: { dial: 'gloss' }, a: 'after the Rolex Explorer', face: '#131416', mc: LUME, lume: LUME, mst: '#d8d9da', tk: 'ticks', tc: '#e8e8e4', mk: { t: 'explorer', ap: 1, lu: 1 }, hd: ['mercedes', '#dfe0e2', 100, 164, 17, 13, { lume: LUME }], sc: ['lolli', '#dfe0e2', 172, { lume: LUME }] },
    { n: 'Expedition 3-6-9, broad hour marks', fin: { dial: 'gloss' }, a: 'after the Rolex Explorer 40', face: '#131416', mc: LUME, lume: LUME, mst: '#d8d9da', tk: 'ticks', tc: '#e8e8e4', mk: { t: 'explorer', ap: 1, lu: 1 }, hd: ['mercedes', '#dfe0e2', 100, 164, 17, 13, { lume: LUME }], sc: ['lolli', '#dfe0e2', 172, { lume: LUME }] },
    { n: 'California dial', fin: { dial: 'gloss' }, a: 'after the 1940s half-Roman, half-Arabic dials', cs: 'cushion', Rd: 164, face: '#1a1a1a', mc: OLD, lume: OLD, tk: 'rail', tc: OLD, ra: 178, rb: 188, mk: { t: 'cali', lu: 1 }, hd: ['pencil', GOLD, 96, 156, 16, 13, { lume: OLD }], sc: null, pin: GOLD },
    { n: 'Sector dial', fin: { dial: 'grained' }, a: 'after the scientific dials of the 1930s', face: '#e9e4d6', mc: '#2a2a2c', mk: { t: 'sector' }, hd: ['leaf', BLUED, 100, 162, 12, 9], sc: ['counter', BLUED, 176] },
    { n: 'Square Roman, screwed bezel', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 2 }, bezel: 'polish', dial: 'grained', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Santos', cs: 'rect', cf: '#d3d5d8', sq: 1, mx: .86, my: .86, face: '#f2f2f1', mc: INK, tk: 'rail', tc: INK, ra: 96, rb: 104, mk: { t: 'roman', r: 146, s: 30 }, hd: ['sword', BLUED, 86, 124, 12, 10, { tail: 6 }], sc: ['thin', BLUED, 126], x: [['date', 6, 134, '#cfcfce', INK, INK]], pin: '#d3d5d8' },
    { n: 'Square Roman, two hands', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 1 }, bezel: 'polish', dial: 'sunray', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Santos-Dumont', cs: 'rect', cf: '#d3d5d8', sq: 1, mx: .86, my: .86, face: '#e6e6e5', mc: INK, tk: 'rail', tc: INK, ra: 98, rb: 104, mk: { t: 'roman', r: 148, s: 32 }, hd: ['sword', BLUED, 78, 118, 9, 7], pin: '#d3d5d8' },
    { n: 'Square Roman, no date', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 2 }, bezel: 'polish', dial: 'grained', handBody: 'polish', cap: 'polish' }, a: 'after the Cartier Santos medium', cs: 'rect', cf: '#d3d5d8', sq: 1, mx: .86, my: .86, face: '#f2f2f1', mc: INK, tk: 'rail', tc: INK, ra: 96, rb: 104, mk: { t: 'roman', r: 146, s: 30 }, hd: ['sword', BLUED, 86, 124, 12, 10, { tail: 6 }], sc: ['thin', BLUED, 126], pin: '#d3d5d8' },
    { n: 'Rectangular Roman', fin: { dial: 'grained' }, a: 'after the Cartier Tank', cs: 'rect', cf: GOLD, sq: 1, mx: .64, my: .93, face: '#f6f4ec', mc: INK, tk: 'rail', tc: INK, ra: 96, rb: 112, mk: { t: 'roman', r: 150, s: 30 }, hd: ['sword', BLUED, 62, 92, 12, 10, { tail: 6 }], sc: null, pin: BLUED },
    { n: 'Moon chronograph', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'satin circular', dial: 'matte', handBody: 'matte', cap: 'matte' }, a: 'after the Omega Speedmaster', Rd: 158, bz: { t: 'tachy', f: '#101113', fg: '#e8e8e4' }, face: '#141517', mc: '#efefe8', tk: 'ticks', tc: '#efefe8', tkAll: 1, mk: { t: 'baton', w: 5, len: 26, r: 158, lu: 1 }, hd: ['baton', '#f2f2ec', 100, 156, 8, 6, { tail: 10 }], sc: { at: [-84, 0], r: 38, col: '#f2f2ec', tc: '#efefe8', n: 12 }, x: [['sub', 84, 0, 38, { tc: '#efefe8', n: 30, maj: 5, hand: 0 }], ['sub', 0, 84, 38, { tc: '#efefe8', n: 12, hand: 0 }], ['needle', '#f2f2ec', 172]], pin: '#f2f2ec' },
    { n: 'Panda chronograph', fin: { bezel: 'satin circular', dial: 'matte', handBody: 'matte', cap: 'matte' }, a: 'after the 1960s racing chronographs', Rd: 158, bz: { t: 'tachy', f: '#101113', fg: '#e8e8e4' }, face: '#f3f1ea', mc: INK, tk: 'ticks', tc: INK, tkAll: 1, mk: { t: 'baton', w: 6, len: 22, r: 160 }, hd: ['baton', INK, 100, 154, 8, 6, { tail: 10 }], sc: { at: [-84, 0], r: 40, col: '#f3f1ea', tc: '#f3f1ea', f: '#141517', n: 12 }, x: [['sub', 84, 0, 40, { f: '#141517', tc: '#f3f1ea', n: 30, maj: 5, hand: 0 }], ['sub', 0, 84, 40, { f: '#141517', tc: '#f3f1ea', n: 12, hand: 0 }], ['needle', RED, 172]], pin: INK },
    { n: 'Octagon and tapisserie', a: 'after Gérald Genta’s Royal Oak', cs: 'oct', Rd: 146, bz: { f: '#d3d6da', screws: 1 }, face: '#1d3b6e', pat: ['grid', '#16305c', '#274a85'], mc: '#f0f0ec', mst: '#c9ccd1', tk: 'ticks', tc: '#dfe3ea', date: 3, mk: { t: 'baton', w: 9, len: 38, dbl: 1, r: 158, ap: 1, lu: 1 }, hd: ['baton', '#eceef0', 100, 156, 12, 10, { st: '#9aa0a8', tail: 12 }], sc: null, pin: '#eceef0', x: [['date', 3, 150, '#16305c', '#f0f0ec']],
      fin: { case: { mat: 'brush 0', edge: 'polish', ew: 2 }, bezel: { mat: 'brush 0', edge: 'polish', ew: 5, prof: 'chamfer', h: 2.2, w: 5 }, screw: 'polish', dial: 'metallic', print: 'matte', applied: 'polish', handBody: 'polish', cap: 'polish' } },
    { n: 'Porthole', fin: { case: { mat: 'brush 0', edge: 'polish', ew: 3 }, dial: 'sunray' }, a: 'after Gérald Genta’s Nautilus', cs: 'softoct', Rd: 160, ds: 'softoct', face: '#1f3f66', pat: ['ribs', '#2d5d8e', '#0f2238'], mc: '#f0f0ec', mst: '#c9ccd1', date: 3, mk: { t: 'baton', w: 10, len: 36, r: 150, ap: 1, lu: 1 }, hd: ['baton', '#eceef0', 96, 150, 13, 11, { st: '#9aa0a8', tail: 10 }], sc: ['thin', '#eceef0', 160], x: [['date', 3, 142, WHITE, INK]] },
    { n: 'Field watch', fin: { dial: 'matte', handBody: 'matte' }, a: 'after the US A-11 of the 1940s', cf: '#8f9296', face: '#17181a', mc: LUME, lume: LUME, tk: 'ticks', tkAll: 1, mk: { t: 'field', lu: 1 }, hd: ['syringe', '#f0efe6', 96, 160, 11, 9, { tail: 10 }], sc: ['thin', '#f0efe6', 172] },
    { n: 'Military small seconds', fin: { case: 'blast', dial: 'matte', sub: { mat: 'satin circular', c: [0, 82] } }, a: 'after the British “Dirty Dozen” of 1945', cf: '#8f9296', face: '#151618', mc: LUME, lume: LUME, tk: 'rail', tc: LUME, mk: { t: 'arabic', s: 36, r: 142, only: [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11], w: 0, len: 0, lu: 1 }, hd: ['pencil', '#f0efe6', 92, 150, 14, 11, { lume: LUME }], sc: { at: [0, 84], r: 42, col: '#f0efe6', tc: LUME, n: 12, rail: 1 }, pin: '#f0efe6' },
    { n: 'Marine chronometer', fin: { dial: 'grained' }, a: 'after 19th-century ship’s chronometers', cf: '#c9a85a', face: '#f3f0e6', mc: INK, tk: 'rail', tc: INK, mk: { t: 'roman', r: 146, s: 30, only: [1, 2, 3, 4, 5, 7, 8, 9, 10, 11] }, hd: ['breguet', BLUED, 92, 150, 9, 8, { tail: 14 }], sc: { at: [0, 90], r: 44, col: BLUED, tc: INK, n: 12, nums: [['60', 0], ['30', 180]] }, x: [['pr', 0, -62, 46, -60, 60, INK, 25, BLUED]], pin: BLUED },
    { n: 'Engine-turned Roman', fin: { dial: 'grained' }, a: 'after Abraham-Louis Breguet', cf: '#d9d9d6', face: '#e9e8e3', mc: '#26262a', tk: 'dots', x: [['guilloche', 122, '#b9b8b2'], ['ring', 124, '#8d8d88', 1.5], ['ring', 170, '#8d8d88', 1.5]], mk: { t: 'roman', r: 147, s: 27 }, hd: ['breguet', BLUED, 96, 160, 8, 7, { tail: 14 }], sc: null, pin: BLUED },
    { n: 'Round dress watch', fin: { dial: 'grained' }, a: 'after the Patek Philippe Calatrava', cf: GOLD, face: CREAM, mc: GOLD, mst: '#8c6d2a', tk: 'dots', tc: '#8c6d2a', mk: { t: 'baton', w: 7, len: 30, r: 158, ap: 1 }, hd: ['dauphine', GOLD, 100, 156, 17, 14, { st: '#8c6d2a' }], sc: { at: [0, 88], r: 38, col: '#8c6d2a', tc: '#8c6d2a', n: 12 }, pin: GOLD },
    { n: 'Snow-textured dial', fin: { dial: 'grained' }, a: 'after the Grand Seiko Snowflake', face: '#f4f5f7', pat: ['snow'], mc: '#dfe2e6', mst: '#70767e', date: 3, mk: { t: 'baton', w: 9, len: 34, dbl: 1, r: 160, ap: 1 }, tk: 'ticks', tc: '#70767e', hd: ['dauphine', '#d9dce1', 104, 160, 18, 14, { st: '#5d646d' }], sc: ['counter', BLUED, 174], x: [['date', 3, 142, WHITE, INK, '#70767e'], ['pr', -52, 62, 44, 200, 290, '#70767e', 262, '#3c4148']], pin: '#aab0b8' },
    { n: 'Sandwich dial', a: 'after the Panerai Luminor', cs: 'cushion', Rd: 162, face: '#141414', mc: OLD, lume: OLD, mk: { t: 'sandwich', only: [0, 3, 6], lu: 1 }, fin: { dial: 'matte', lume: { prof: 'soft', h: -1.6, w: 1.2 } }, hd: ['pencil', GOLD, 88, 150, 16, 13, { lume: OLD }], sc: { at: [-92, 0], r: 34, col: GOLD, tc: OLD, n: 4, maj: 1 }, pin: GOLD },
    { n: 'Orange diver', fin: { case: 'brush circular', bezel: 'polish', dial: 'matte', handBody: 'matte', cap: 'matte' }, a: 'after the DOXA Sub 300 of 1967', cs: 'cushion', Rd: 142, bz: { t: 'dive', f: '#d5d7da', fg: INK }, face: '#f47a1f', mc: INK, tk: 'ticks', tc: INK, tkAll: 1, date: 3, mk: { t: 'baton', w: 10, len: 26, r: 150 }, hd: ['block', INK, 62, 158, 12, 22, { lume: WHITE }], sc: ['lolli', INK, 168, { lume: WHITE }], x: [['date', 3, 126, WHITE, INK]], pin: INK },
    { n: 'Two-tone GMT', fin: { case: { mat: 'brush circular', edge: 'polish', ew: 2 }, bezel: 'gloss', dial: 'gloss' }, a: 'after the Rolex GMT-Master of 1954', Rd: 150, bz: { t: 'gmt', a: '#1c3f8f', b: '#b3262b', fg: '#f1f1ec' }, face: '#111214', mc: LUME, lume: LUME, mst: '#d8d9da', tk: 'ticks', tc: '#e8e8e4', date: 3, mk: { t: 'dots', ap: 1, lu: 1 }, hd: ['mercedes', '#dfe0e2', 100, 162, 17, 13, { lume: LUME }], sc: ['lolli', '#dfe0e2', 170, { lume: LUME }], gmt: RED, x: [['date', 3, 142, WHITE, INK]] },
    { n: 'Art Deco rectangle', fin: { case: { mat: 'blast', edge: 'polish', ew: 2 }, dial: 'matte' }, a: 'after the Jaeger-LeCoultre Reverso', cs: 'rect', cf: '#cfd2d6', sq: 1, mx: .62, my: .8, face: '#16171a', mc: '#eeeee8', tk: 'rail', tc: '#eeeee8', ra: 92, rb: 106, mk: { t: 'arabic', r: 150, s: 30, only: [0, 2, 4, 6, 8, 10], w: 4, len: 24, wt: 400 }, hd: ['dauphine', '#e4e6e8', 58, 86, 13, 11, { tail: 8 }], sc: null, pin: '#e4e6e8' },
    { n: 'German functionalism', fin: { case: 'matte', dial: 'matte', handBody: 'matte', cap: 'matte' }, a: 'after Dietrich Lubs’s Braun AW 10', cf: '#2a2b2e', face: '#18191b', mc: '#f2f2ee', tk: 'ticks', tc: '#f2f2ee', tkAll: 1, mk: { t: 'arabic', s: 26, r: 150, wt: 500 }, hd: ['baton', '#f2f2ee', 92, 150, 9, 6, { tail: 14 }], sc: ['thin', '#f2c21a', 170], x: [['date', 3, 110, '#f2f2ee', INK]], pin: '#f2c21a' },
    { n: 'Off-centre dial', fin: { dial: 'grained' }, a: 'after the A. Lange & Söhne Lange 1', cf: ROSE, face: '#e7e5df', mc: '#2a2a2c', hm: [-52, 6, .62], x: [['bigdate', 44, -122, ROSE], ['pr', 150, 0, 60, 215, 325, '#2a2a2c', 250, ROSE]], tk: 'rail', tc: '#2a2a2c', ra: 172, rb: 187, mk: { t: 'roman', r: 138, s: 40, only: [0, 3, 6, 9], len: 34, w: 7 }, hd: ['sword', ROSE, 104, 160, 22, 18, { st: '#8a5d42' }], sc: { at: [96, 92], r: 46, col: ROSE, tc: '#2a2a2c', n: 12, nums: [['60', 0], ['30', 180]] }, pin: ROSE },
    { n: 'Regulator', fin: { case: 'brush circular', dial: 'grained' }, a: 'after watchmakers’ master clocks', cf: '#d3d5d8', face: '#f2f0e8', mc: INK, tk: 'rail', tc: INK, mk: { t: 'arabic', s: 20, r: 152, wt: 500, minutes: 1 }, hAt: [0, -84, 44], hd: ['pencil', BLUED, 92, 162, 12, 8], sc: { at: [0, 84], r: 44, col: BLUED, tc: INK, n: 12, nums: [['60', 0], ['30', 180]] }, x: [['sub', 0, -84, 44, { st: INK, tc: INK, n: 12, maj: 1, nums: [['XII', 0], ['III', 90], ['VI', 180], ['IX', 270]], ns: .26, serif: 1 }]], pin: BLUED },
  ];

  // ---- building a scene ----
  // scene = { index, name, caption, box, base: [op], hands: [hand], fonts, paint }. base is everything that does not
  // move, in paint order. hands run from the lowest to the highest, as on a watch: register and power-reserve needles
  // and a small seconds hand, then GMT, hour, minute and centre seconds, a stopped chronograph hand, and the centre cap.
  // (The flat drawing paints them in its own old order, by each hand's at.)
  function build(i) {
    const c = Object.assign({ cs: 'round', cf: STEEL, Rd: 186, lume: null }, D[i]), now = clock(), oblong = c.cs === 'rect';
    const kk = oblong ? 1 : f1(c.Rd / 190 * 100) / 100;
    if (oblong) c.Rd = 190;
    ops = []; hands = []; over = []; mat = ID; fin = {};
    for (const k in c.fin || {}) fin[k] = typeof c.fin[k] === 'string' ? { mat: c.fin[k] } : c.fin[k];
    both(shape(c.cs, 0), c.cf, 'case', INK, 2, 'outline');
    bezel(c);
    within(zoom(kk), () => {
      const round = { k: 'circle', cx: 0, cy: 0, r: 190 }, sq = c.sq && { k: 'rect', x: -190 * c.mx, y: -190 * c.my, w: 380 * c.mx, h: 380 * c.my };
      both(sq ? Object.assign({ rx: 5 }, sq) : c.ds ? shape(c.ds, 8) : round, c.face, 'dial', INK, 1.5, 'outline');
      pattern(c, sq || (c.ds ? shape(c.ds, 8) : round));
      extras(c, now);
      const hm = c.hm || [0, 0, 1], HM = mul(mv(hm[0], hm[1]), zoom(hm[2])), hd = c.hd, ho = hd[6] || {}, q = c.sc, centre = Array.isArray(q);
      within(HM, () => { track(c); marks(c); });
      if (q && !centre) within(mv(q.at[0], q.at[1]), () => {   // a small seconds dial
        if (q.rail) { put('sub', { k: 'circle', cx: 0, cy: 0, r: q.r }); [1, .8].forEach(k => put('subPrint', { k: 'circle', cx: 0, cy: 0, r: q.r * k, stroke: q.tc, sw: 1.2 })); for (let j = 0; j < 12; j++) ln(q.r * .8, q.r, j * 30, 1.4, q.tc, {}, 'subPrint'); }
        else sub(0, 0, q.r, { f: q.f, tc: q.tc, n: q.n, maj: q.maj, nums: q.nums, ns: q.ns, nr: q.nr, tl: q.tl });
        hand('s', () => S('needle', q.r * .82, q.col, { w: 2 }), 0, null, 1);   // flat: painted last, over the centre cap
      });
      within(HM, () => {
        if (c.gmt) hand('g', () => { put('handBody', { k: 'line', x1: 0, y1: 0, x2: 0, y2: -150, stroke: c.gmt, sw: 3 }); put('handBody', { k: 'poly', pts: [-11, -146, 0, -170, 11, -146], fill: c.gmt }); });
        if (c.hAt) within(mv(c.hAt[0], c.hAt[1]), () => hand('h', () => { H('pencil', c.hAt[2] * .7, 7, hd[1], { tail: 6 }); put('cap', { k: 'circle', cx: 0, cy: 0, r: 3.5, fill: hd[1] }); }));
        else hand(c.h24 ? 'H' : 'h', () => H(hd[0], hd[2], hd[4], hd[1], ho));
        hand('m', () => H(/mercedes|snow|arrow/.test(hd[0]) ? 'pencil' : hd[0], hd[3], hd[5], hd[1], ho));
        if (centre) hand('s', () => S(q[0], q[2], q[1], q[3]));
        hands.push(...over);
        hand(null, () => put('cap', { k: 'circle', cx: 0, cy: 0, r: c.capR || (centre ? 3 : 6), fill: c.pin || (q && q[1]) || hd[1] }));
      });
    });
    const fonts = [...new Set(ops.filter(o => o.k === 'text' && !o.serif).map(o => o.wt + ' 30px Jost'))];
    return { index: i, name: D[i].n, caption: captionOf(i), box: { w: 400, h: 400 }, base: ops, hands, fonts, paint };
  }

  // ---- painting ----
  // A loose box round some ops in their own units, strokes included: [x0, y0, x1, y1]. It sizes a hand.
  function bounds(list) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    list.forEach(o => {
      const m = o.m || ID, pad = (o.stroke ? (o.k === 'line' || o.k === 'circle' ? o.sw / 2 : o.sw * 2) : 0) + (o.k === 'circle' ? o.r : 0), e = pad * Math.hypot(m[0], m[1]);
      const p = o.k === 'circle' ? [o.cx, o.cy] : o.k === 'line' ? [o.x1, o.y1, o.x2, o.y2] : o.k === 'rect' ? [o.x, o.y, o.x + o.w, o.y, o.x, o.y + o.h, o.x + o.w, o.y + o.h] : o.pts || o.d.match(/-?\d*\.?\d+(?:e-?\d+)?/g).map(Number);
      for (let i = 0; i < p.length; i += 2) { const x = m[0] * p[i] + m[2] * p[i + 1] + m[4], y = m[1] * p[i] + m[3] * p[i + 1] + m[5]; x0 = Math.min(x0, x - e); y0 = Math.min(y0, y - e); x1 = Math.max(x1, x + e); y1 = Math.max(y1, y + e); }
    });
    return [x0, y0, x1, y1];
  }
  const PATHS = {}, path = d => PATHS[d] || (PATHS[d] = new Path2D(d));
  function trace(ctx, o) {
    ctx.beginPath();
    if (o.k === 'circle') ctx.arc(o.cx, o.cy, o.r, 0, 2 * Math.PI);
    else if (o.k === 'line') { ctx.moveTo(o.x1, o.y1); ctx.lineTo(o.x2, o.y2); }
    else if (o.k === 'poly') { ctx.moveTo(o.pts[0], o.pts[1]); for (let i = 2; i < o.pts.length; i += 2) ctx.lineTo(o.pts[i], o.pts[i + 1]); ctx.closePath(); }
    else if (o.rx) { const r = Math.min(o.rx, o.w / 2, o.h / 2), x = o.x, y = o.y, X = x + o.w, Y = y + o.h; ctx.moveTo(x + r, y); ctx.arcTo(X, y, X, Y, r); ctx.arcTo(X, Y, x, Y, r); ctx.arcTo(x, Y, x, y, r); ctx.arcTo(x, y, X, y, r); ctx.closePath(); }
    else ctx.rect(o.x, o.y, o.w, o.h);
  }

  // The snow dial is fractal noise exactly as SVG's feTurbulence defines it (it used to be an SVG filter): the
  // reference algorithm, alpha channel only. Returns w * h sums; pixel (i, j) samples the point ((x0 + i) / sx, (y0 + j) / sy).
  const LATTICE = {};
  function noise(w, h, x0, y0, sx, sy, o) {
    let t = LATTICE[o.seed], i, j, k;
    if (!t) {
      const lat = new Uint16Array(514), g = new Float32Array(1028); let r = o.seed;
      const rnd = () => { r = 16807 * (r % 127773) - 2836 * Math.floor(r / 127773); if (r <= 0) r += 2147483647; return r; };
      for (k = 0; k < 4; k++) for (i = 0; i < 256; i++) { const x = (rnd() % 512 - 256) / 256, y = (rnd() % 512 - 256) / 256, s = Math.hypot(x, y) || 1; if (k === 3) { g[2 * i] = x / s; g[2 * i + 1] = y / s; } }
      for (i = 0; i < 256; i++) lat[i] = i;
      for (i = 255; i > 0; i--) { k = lat[i]; j = rnd() % 256; lat[i] = lat[j]; lat[j] = k; }
      for (i = 0; i < 258; i++) { lat[256 + i] = lat[i]; g[512 + 2 * i] = g[2 * i]; g[513 + 2 * i] = g[2 * i + 1]; }
      t = LATTICE[o.seed] = { lat, g };
    }
    const lat = t.lat, g = t.g, out = new Float32Array(w * h), P = new Uint16Array(w), Q = new Uint16Array(w), RX = new Float32Array(w), EX = new Float32Array(w);
    for (let n = 0, f = 1; n < o.oct; n++, f *= 2) {
      for (i = 0; i < w; i++) { const v = (x0 + i) / sx * o.f[0] * f + 4096, b = Math.floor(v), r = v - b; P[i] = lat[b & 255]; Q[i] = lat[(b + 1) & 255]; RX[i] = r; EX[i] = r * r * (3 - 2 * r); }
      for (j = 0, k = 0; j < h; j++) {
        const v = (y0 + j) / sy * o.f[1] * f + 4096, b = Math.floor(v), ry = v - b, ey = ry * ry * (3 - 2 * ry), b0 = b & 255, b1 = (b + 1) & 255;
        for (i = 0; i < w; i++, k++) {
          const rx = RX[i], ex = EX[i], a = 2 * lat[P[i] + b0], b2 = 2 * lat[Q[i] + b0], c = 2 * lat[P[i] + b1], d = 2 * lat[Q[i] + b1];
          const u = rx * g[a] + ry * g[a + 1], v2 = rx * g[c] + (ry - 1) * g[c + 1];
          const top = u + ex * ((rx - 1) * g[b2] + ry * g[b2 + 1] - u), low = v2 + ex * ((rx - 1) * g[d] + (ry - 1) * g[d + 1] - v2);
          out[k] += (top + ey * (low - top)) / f;
        }
      }
    }
    return out;
  }
  let scratch;
  function texture(ctx, o) {
    const a = ctx.globalAlpha;
    ctx.save(); trace(ctx, o.clip); ctx.clip();
    if (o.tex === 'sun') { const g = ctx.createRadialGradient(o.cx, o.cy, 0, o.cx, o.cy, o.r); g.addColorStop(0, o.a); g.addColorStop(1, o.b); ctx.fillStyle = g; ctx.fillRect(-200, -200, 400, 400); }
    if (o.tex === 'grid') {
      ctx.fillStyle = o.a; ctx.fillRect(-200, -200, 400, 400); ctx.fillStyle = o.b; ctx.beginPath();
      for (let x = -14 * o.pitch; x < 200; x += o.pitch) for (let y = -14 * o.pitch; y < 200; y += o.pitch) ctx.rect(x + o.off, y + o.off, o.size, o.size);
      ctx.fill();
    }
    if (o.tex === 'ribs') {
      const g = ctx.createLinearGradient(0, -200, 0, 200); g.addColorStop(0, o.a); g.addColorStop(1, o.b); ctx.fillStyle = g; ctx.fillRect(-200, -200, 400, 400);
      ctx.fillStyle = '#000'; ctx.globalAlpha = a * o.shade;
      for (let y = -10 * o.pitch + o.off; y < 200; y += o.pitch) ctx.fillRect(-200, y, 400, o.size);
    }
    if (o.tex === 'rings') { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.sw; ctx.beginPath(); for (let r = o.from; r < o.to; r += o.pitch) { ctx.moveTo(r, 0); ctx.arc(0, 0, r, 0, 2 * Math.PI); } ctx.stroke(); }
    if (o.tex === 'snow') {   // worked out per device pixel, on the pixel grid the SVG filter used
      const t = ctx.getTransform(), sx = Math.hypot(t.a, t.b), sy = Math.hypot(t.c, t.d), b = bounds([o.clip]), cv = ctx.canvas;
      const X = Math.max(0, Math.floor(t.e + b[0] * sx)), Y = Math.max(0, Math.floor(t.f + b[1] * sy)), w = Math.min(cv.width, Math.ceil(t.e + b[2] * sx)) - X, h = Math.min(cv.height, Math.ceil(t.f + b[3] * sy)) - Y;
      if (w > 0 && h > 0) {
        const v = noise(w, h, Math.floor(X + .5 - t.e) + 1, Math.floor(Y + .5 - t.f) + 1, sx, sy, o), img = ctx.createImageData(w, h), d = img.data;
        for (let i = 0, k = 0; i < v.length; i++, k += 4) { d[k] = o.rgb[0]; d[k + 1] = o.rgb[1]; d[k + 2] = o.rgb[2]; d[k + 3] = 127.5 * (v[i] + 1); }
        scratch = scratch || document.createElement('canvas'); scratch.width = w; scratch.height = h; scratch.getContext('2d').putImageData(img, 0, 0);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(scratch, X, Y);
      }
    }
    ctx.restore();
  }

  // Replays ops on any Canvas 2D context whose transform already maps the ops' units to pixels. style(op), if given,
  // may return false to leave an op out, a colour to paint whatever the op paints in that one flat colour (a mask),
  // or { fill, stroke, alpha } to override some of it (this can also give paint to an op that has none). A 'tex' op
  // given a flat colour fills its clip shape with it. res is for a canvas shown on screen: how many of its pixels
  // make one pixel of the browser's layout, when that is not one (text is set out in layout pixels, as the browser
  // set the old SVG text out).
  function paint(ctx, list, style, res) {
    const T = ctx.getTransform(), R = res || 1, lines = {}, cut = v => Math.trunc(v * 64) / 64;
    let lm = null;
    ctx.save(); ctx.miterLimit = 4; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';   // miter limit as in SVG, so sharp tips are cut the same way
    for (const o of list) {
      let f = o.fill, s = o.stroke, a = o.alpha == null ? 1 : o.alpha, wash;
      if (style) {
        const v = style(o);
        if (v === false || v === null) continue;
        if (typeof v === 'string') { wash = v; a = 1; if (f) f = v; if (s) s = v; }
        else if (v && v !== true) { if ('fill' in v) wash = f = v.fill || null; if ('stroke' in v) s = v.stroke; if ('alpha' in v) a = v.alpha; }
      }
      if (o.k === 'tex' ? wash === null : !f && !s) continue;
      if (o.m !== lm) { lm = o.m; ctx.setTransform(T.a, T.b, T.c, T.d, T.e, T.f); if (lm !== ID) ctx.transform(lm[0], lm[1], lm[2], lm[3], lm[4], lm[5]); }
      ctx.globalAlpha = a;
      if (o.k === 'tex') {
        if (wash) { trace(ctx, o.clip); ctx.fillStyle = wash; ctx.fill(); } else { texture(ctx, o); lm = null; }
      } else if (o.k === 'text') {
        if (!f) continue;
        // Text is set the way SVG set it: laid out at its real pixel size and centred on the point both ways. Up and
        // down, that is the middle of the font's ascent and descent (SVG's "central" baseline; the canvas "middle"
        // baseline sits elsewhere), with the ascent and descent taken as whole layout pixels. The box is placed in
        // 64ths of a layout pixel, as the browser placed it (width rounded, corner cut toward zero). Each numeral
        // then lands on the pixels it always did.
        const t = ctx.getTransform(), k = Math.sqrt((t.a * t.a + t.b * t.b + t.c * t.c + t.d * t.d) / 2), px = o.size * k, c = k / R, font = z => `${o.wt} ${z}px ${o.serif ? SERIF : SANS}`, key = font(px);
        ctx.transform(1 / k, 0, 0, 1 / k, 0, 0); lm = null;
        let v = lines[key];
        if (!v) { ctx.font = font(px / R); const q = ctx.measureText('0'), old = q.fontBoundingBoxAscent == null; v = lines[key] = old ? [px / R * .85, px / R * .15] : [q.fontBoundingBoxAscent, q.fontBoundingBoxDescent]; }
        ctx.font = key; ctx.fillStyle = f;
        ctx.fillText(o.t, cut(o.x * c - Math.round(ctx.measureText(o.t).width / R * 64) / 128) * R, (cut(o.y * c - (v[0] + v[1]) / 2) + v[0]) * R);
      } else {
        const p = o.k === 'path' ? path(o.d) : (trace(ctx, o), null);
        if (f) { ctx.fillStyle = f; if (p) ctx.fill(p); else ctx.fill(); }
        if (s) { ctx.strokeStyle = s; ctx.lineWidth = o.sw || 1; if (p) ctx.stroke(p); else ctx.stroke(); }
      }
    }
    ctx.restore();
  }

  // ---- the flat renderer ----
  // Canvas 2D: what the visitor sees when WebGL is not there, and at once while the lit renderer gets ready.
  // The parts that do not move are painted once into a second canvas; each frame copies that and adds the hands.
  // A renderer is { mode, canvas, show(scene), draw(angles, force) -> true if it drew, resize(px) -> true if the size
  // changed (px is the box in device pixels, [w, h], when the browser reports it), destroy() }.
  // model(face) hands it a 3D watch's own dial (watch3d/flat.js) to show in place of the scene's drawing, at the same
  // size and sharpness, until the next show(); model(null) goes back to the drawing.
  function flat() {
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), back = document.createElement('canvas'), bx = back.getContext('2d');
    cv.setAttribute('aria-hidden', 'true');
    let sc, nw = 0, nh = 0, u = 1, res = 1, last, under = [], above = [], dev, art = null, rebake = 0, stepping = false, driftFrom = 0;
    // A watch's own dial has its lamps drift slowly back and forth (a cycle of DRIFT ms), once the lights it fades
    // between are baked: one at a time, when the page is idle. Not with reduced motion, nor with ?light= (a fixed lamp).
    const DRIFT = 80000;
    const step = () => { stepping = false; if (!art || !art.pending) return; art.more(); if (art.pending) baking(); };
    const baking = () => { if (stepping) return; stepping = true; if (window.requestIdleCallback) requestIdleCallback(step, { timeout: 3000 }); else setTimeout(step, 300); };
    const drift = () => {
      if (still || light || !art || !art.more) return 0;
      if (art.pending) { baking(); driftFrom = 0; return 0; }
      const t = performance.now();
      if (!driftFrom) driftFrom = t;
      return Math.sin(2 * Math.PI * (t - driftFrom) / DRIFT);   // from the middle, where the lamps were baked first
    };
    // The canvas has as many pixels as its box has device pixels (up to three a CSS pixel). When the browser says
    // exactly how many that is (px, from the ResizeObserver) the picture is never resampled, even in a box whose CSS
    // size is not a whole number. The dial is then drawn as the browser drew the SVG: from the box's corner, at the
    // box's true size, which can leave part of a pixel spare. Until the browser says, and in browsers that never
    // do, the canvas is the CSS size times the ratio, rounded.
    // The report also shows how the page is being laid out. With a real pixel ratio the browser works in device
    // pixels and reports the box in them. With a simulated one (developer tools, test browsers) it works in CSS
    // pixels, reports those and magnifies the result; res then has paint set text out in the same pixels.
    const fit = px => {
      const cw = el.getBoundingClientRect().width, r = window.devicePixelRatio || 1;
      if (px) dev = [px[0], px[1], cw, r];
      const told = dev && dev[2] === cw && dev[3] === r, real = !told || Math.abs(dev[0] - cw * r) <= Math.abs(dev[0] - cw);
      const exact = told && real && r <= 3 && Math.abs(dev[0] - cw * r) < 1 && Math.abs(dev[1] - cw * r) < 1;
      const w = Math.max(1, exact ? dev[0] : Math.round(cw * Math.min(r, 3))), h = Math.max(1, exact ? dev[1] : w);
      const to = exact ? cw * r / 400 : w / 400, lay = exact ? 1 : (cw ? w / cw : 1) / (real ? r : 1), same = w === nw && h === nh && to === u && lay === res;
      u = to; res = lay;   // canvas pixels to a dial unit, and to a pixel of the browser's layout
      if (same) return false;
      if (w !== nw) nw = cv.width = back.width = w;
      if (h !== nh) nh = cv.height = back.height = h;
      return true;
    };
    const unit = x => x.setTransform(u, 0, 0, u, 200 * u, 200 * u);
    const turned = (x, h, deg) => { const k = u * h.scale, a = rad(h.key ? deg[h.key] : h.angle), c = Math.cos(a) * k, s = Math.sin(a) * k; x.setTransform(c, s, -s, c, (200 + h.pivot[0]) * u, (200 + h.pivot[1]) * u); paint(x, h.ops); };
    const inOrder = list => list.map((h, i) => [h, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(v => v[0]);
    // The still layer: the base, with the needles that never move painted where the drawing has always had them
    // (a stopped chronograph hand lies under the hour markers there, though on a watch it is the topmost hand).
    const base = () => {
      let i = 0; last = null; bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, nw, nh);
      for (const h of under) { unit(bx); paint(bx, sc.base.slice(i, h.at), null, res); i = h.at; turned(bx, h); }
      unit(bx); paint(bx, sc.base.slice(i), null, res);
    };
    return {
      mode: '2d', canvas: cv,
      show(s) { if (s !== sc) { art = null; clearTimeout(rebake); } sc = s; const fixed = h => !h.key && h.at < s.base.length; under = inOrder(s.hands.filter(fixed)); above = inOrder(s.hands.filter(h => !fixed(h))); fit(); base(); },
      resize(px) {
        if (!fit(px)) return false;
        // The watch's dial is baked again once the size settles (a bake takes a moment); until then the last bake is
        // shown scaled. If it cannot be baked, the scene's drawing comes back.
        if (art) { clearTimeout(rebake); rebake = setTimeout(() => { if (!art) return; last = null; if (art.size !== 400 * u && !art.bake(400 * u, clock())) { art = null; if (sc) base(); } }, 200); }
        else if (sc) base();
        return true;
      },
      model(face) { last = null; clearTimeout(rebake); art = face && (face.size === 400 * u || face.bake(400 * u, clock())) ? face : null; return !!art; },
      draw(deg, force) {
        if (art) {
          const d = deg.d || clock(), dr = drift(), now = art.key(d, still, dr);
          if (now === last && !force) return false;
          last = now; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, nw, nh);
          if (art.draw(ctx, d, still, nw / art.size, dr)) return true;
          art = null; last = null; if (sc) base();   // its pictures are gone (a bake failed): the drawing comes back
          force = true;
        }
        // Angles are compared to a hundredth of a degree, so a clock that has not moved is not painted again.
        const now = above.map(h => h.key && !(h.hideWhenStill && still) ? Math.round(deg[h.key] * 100) : 0).join();
        if (now === last && !force) return false;
        last = now; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, nw, nh); ctx.drawImage(back, 0, 0);
        for (const h of above) if (!(h.hideWhenStill && still)) turned(ctx, h, deg);
        return true;
      },
      destroy() { cv.remove(); }
    };
  }

  // ---- the clock, and which renderer draws it ----
  const angles = () => {
    const d = clock(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = d.getHours() + m / 60;
    return { h: (h % 12) * 30, H: h * 15, m: m * 6, s: s * 6, g: (d.getUTCHours() + d.getUTCMinutes() / 60) * 15, d };
  };
  // dial3d.js, if it loaded, offers window.WBMDial3D.create(button, options): a renderer like the flat one with mode
  // 'gl', whose show(scene, done) calls done() once it can draw that scene, or done(false) if it never can. It returns
  // null (or throws) when WebGL is not there; the flat renderer then does everything. The options also give it three
  // ways back: redraw (the lamp moved while nothing else was drawing), lost (the graphics context went away, so the
  // flat picture takes over) and restored (it came back, so the scene is lit again).
  const plain = flat();
  let lit = null, R = plain, scene, token = 0, inView = true, raf = 0, paused = false;   // paused: another picture has the stage (watch3d.js)
  const mount = r => { R = r; if (r.canvas.parentNode !== el) { el.textContent = ''; el.appendChild(r.canvas); } if (dbg) dbg.mode = r.mode; };
  const frame = force => { if (scene && !(held3d === token && pictured !== token) && R.draw(angles(), force) && dbg) dbg.frames++; };
  // Hands the scene to the lit renderer; the dial is marked as drawn (data-r3d) when it takes over, or at once if it cannot.
  const relight = () => {
    const my = token;
    if (model && model.token === my && model.ok) return;   // the watch's own dial is showing
    // Its still is showing or on its way: lighting a drawing that would never be seen takes a fifth of a second on a fast
    // computer, just as the 3D watch is loading. still3d() comes back here if the picture cannot be loaded.
    if (pictured === my || (window.WBMStillData && window.WBMStillData[scene.name] && stillLost !== scene.name)) { el.dataset.r3d = R.mode; return; }
    if (!lit) makeLit();
    const taken = lit && lit.show(scene, ok => { if (my !== token) return; if (ok === false) lit = null; else if (pictured !== my) { mount(lit); frame(true); } el.dataset.r3d = R.mode; });
    if (!taken) el.dataset.r3d = R.mode;
  };
  const toFlat = () => { if (R === plain || !scene) return; mount(plain); plain.resize(); frame(true); el.dataset.r3d = R.mode; };
  // Made when a drawing is first lit: it holds a WebGL context of its own, which a page showing only stills has no use for.
  let litTried = false;
  const makeLit = () => { if (litTried) return; litTried = true; try {
    if (!flatOnly && window.WBMDial3D) lit = window.WBMDial3D.create(el, { light, still, debug: dbg, redraw: () => { if (inView && !paused) frame(); }, lost: toFlat, restored: () => { if (scene) relight(); } }) || null;
  } catch (e) { lit = null; } };
  // Smooth sweep; with reduced motion the seconds hand is hidden and the hands step every 15 seconds. Nothing is
  // drawn while the dial is scrolled out of view, or while it is paused. wake() is the return to view.
  const loop = () => { raf = 0; if (!inView || paused) return; frame(); raf = requestAnimationFrame(loop); };
  const wake = () => { if (!inView || paused) return; if (still) frame(); else if (!raf) loop(); };
  function render(i) {
    const my = ++token, t0 = performance.now(), F = document.fonts;
    scene = build(i);
    el.removeAttribute('data-r3d');   // not drawn yet; the test tools wait for this to come back
    mount(plain); plain.show(scene); still3d(my);
    // A face with a still whose picture is not loaded yet: the dial is left empty for a moment (HOLD ms) rather than
    // drawn the old way and then swapped, as the picture is usually there within a frame or two.
    if (pictured !== my && window.WBMStillData && window.WBMStillData[scene.name]) {
      held3d = my;
      const c = plain.canvas.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, plain.canvas.width, plain.canvas.height);
      setTimeout(() => { if (held3d !== my) return; held3d = 0; if (my === token && pictured !== my) frame(true); }, HOLD);
    } else frame(true);
    if (cap) cap.textContent = scene.caption;
    if (dbg) dbg.buildMs = performance.now() - t0;
    // The flat picture is up. The lit renderer, if there is one, takes over when it says it can draw this scene.
    const handOver = () => { if (my === token) settle(); };
    // Numerals are set in Jost. If it has not arrived, the paint above used a fallback font: paint again when Jost is
    // there (or after a short wait, and then once more when it does arrive), so a fallback never gets stuck in the picture.
    const missing = () => F && F.check ? scene.fonts.filter(f => !F.check(f)) : [];
    let late = missing();
    if (!late.length) return handOver();
    const again = () => { if (my !== token || !late.length) return; late = missing(); plain.show(scene); if (R === plain) frame(true); handOver(); };
    Promise.race([Promise.all(late.map(f => F.load(f))), new Promise(r => setTimeout(r, 1500))]).then(again, again);
    F.ready.then(again);
  }
  // A face with a 3D watch shows a still of that watch's dial (watch3d/stills) as soon as its picture is there, in
  // place of the drawing and of the lit drawing, until its own baked model below replaces it with the same picture.
  let stillLost = '';   // the face whose still could not be loaded
  let pictured = 0, held3d = 0;   // the token of the scene a still is showing for; of the scene waiting for its still
  const HOLD = 400;
  function still3d(my) {
    const f = window.WBMStill && window.WBMStill(scene.name, ok => { if (my !== token) return; if (ok) still3d(my); else { stillLost = scene.name; frame(true); relight(); } });
    if (!f || my !== token || (model && model.token === my && model.ok)) return;
    if (plain.model(f)) { pictured = my; mount(plain); frame(true); }
  }
  // A face with a 3D watch shows that watch's own dial, rendered from its model (watch3d/flat.js), in place of the
  // drawing: the flat renderer shows it (model()), at the same size and sharpness. watch3d.js says which faces have a
  // watch (window.WBMWatchIds, face name to watch id); it runs after this file, so it is asked once the page's scripts
  // have all run. Nothing is fetched or built while the 3D watch has the stage or is loading into it (the drawing is
  // shown, lit, as before, and the model's dial comes when the stage gives the dial back), nor with ?gl=0. One watch's
  // dial is held at a time. If it cannot be built, the drawing stays, lit as before; ?debug records why.
  let model = null, held = null, waiting = false, parsed = false;   // model: { token, id, ok } for the scene showing
  document.addEventListener('DOMContentLoaded', () => { parsed = true; });
  const stageEl = document.getElementById('dialStage');
  const covered = () => paused || !!stageEl && (stageEl.classList.contains('full') || stageEl.classList.contains('loading'));
  // Decided a moment later: watch3d.js changes the face (choose/arrive) just before it starts the 3D watch over it.
  const settle = () => { const my = token; queueMicrotask(() => { if (my === token) decide(); }); };
  function decide() {
    if (!window.WBMWatchIds && !parsed) return void document.addEventListener('DOMContentLoaded', () => settle(), { once: true });
    const id = !flatOnly && scene && window.WBMWatchIds && window.WBMWatchIds[scene.name];
    if (!id) return relight();
    const my = token;
    if (model && model.token === my) return;   // already under way for this scene
    if (covered()) { waiting = true; return relight(); }
    model = { token: my, id, ok: false };
    if (!held || held.id !== id) {
      if (held) held.face.then(f => f.dispose(), () => {});
      const base = window.WBM_BASE || new URL((document.documentElement.dataset.root || '') || './', location.href).pathname;
      held = { id, face: import(base + 'watch3d/kit/load.js').then(l => l.fresh(['../flat.js', `../watches/${id}/index.js`])).then(m => m.open(id)) };
    }
    held.face.then(face => {
      if (my !== token) return;
      if (!plain.model(face)) throw new Error('could not draw the dial');
      model.ok = true; mount(plain); frame(true); el.dataset.r3d = 'model'; if (dbg) dbg.model = face;
    }).catch(e => {
      if (dbg) dbg.modelError = String(e && e.message || e);
      if (held && held.id === id) held = null;
      if (my === token) relight();
    });
  }
  const retry = () => { if (waiting && !covered()) { waiting = false; if (scene) settle(); } };
  if (stageEl && window.MutationObserver) new MutationObserver(retry).observe(stageEl, { attributes: true, attributeFilter: ['class'] });

  // The box is watched in device pixels where the browser offers that (it also notices a change of zoom); elsewhere in
  // CSS pixels, with the window's resize event to catch a change of zoom.
  let sharp = false;
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(es => { const d = es[es.length - 1].devicePixelContentBoxSize, px = d && d[0] ? [d[0].inlineSize, d[0].blockSize] : null; sharp = !!px; if (R.resize(px)) frame(true); });
    try { ro.observe(el, { box: 'device-pixel-content-box' }); } catch (e) { ro.observe(el); }
  }
  addEventListener('resize', () => { if (!sharp && R.resize()) frame(true); });
  if (window.IntersectionObserver) new IntersectionObserver(es => { inView = es[es.length - 1].isIntersecting; wake(); }).observe(el);

  // The faces that can be shown: those with a full 3D watch (watches.js), in its order, under the real watches' names.
  // Without watches.js, every design is, under its own name. OFFERED is the part of them the list has and a click steps
  // through; the rest, builds kept for the Benchmarks page, are shown only when an address or that page names them.
  const LISTED = (window.WBMWatches || []).map(w => ({ i: D.findIndex(d => d.n === w.face), id: w.id, name: w.name, listName: w.listName || w.name, line: D.findIndex(d => d.n === (window.WBMWatches.find(x => x.id === w.line) || w).face), note: w.note || '', random: w.random !== false, listed: w.listed !== false, written: w.written || w.name })).filter(x => x.i >= 0);
  const SHOWN = LISTED.length ? LISTED.map(x => x.i) : D.map((_, i) => i);
  const OFFERED = LISTED.some(x => x.listed) ? LISTED.filter(x => x.listed).map(x => x.i) : SHOWN;
  // What Randomize and the first visit may pick: not the lower-quality renders, which are chosen by name only.
  const RANDOM = LISTED.length && LISTED.some(x => x.random) ? LISTED.filter(x => x.random).map(x => x.i) : SHOWN;
  const nameOf = i => { const x = LISTED.find(x => x.i === i); return x ? x.name : D[i].n; };
  const lineOf = i => { const x = LISTED.find(x => x.i === i); return x ? x.line : i; };   // the face whose line in the list stands for it: another size's, in a family
  // The name with a lower-quality render's marker and, once they are here, the price and the choices (js/watch-prices.js).
  const listNameOf = i => { const x = LISTED.find(x => x.i === i); return !x ? D[i].n : window.WBMPrices ? window.WBMPrices.listName(LISTED.filter(y => y.line === x.line).map(y => y.id), x.listName) : x.listName; };
  // The caption under a face: the real watch it is, or what the drawing is after.
  function captionOf(i) {
    const x = LISTED.find(x => x.i === i);
    return x ? 'After the ' + x.name + (x.note ? '. ' + x.note : '') : D[i].a.charAt(0).toUpperCase() + D[i].a.slice(1);
  }
  // Which dial to show: a choice made this session wins, then a pinned dial, otherwise a random unseen one.
  const pick = document.getElementById('dialPick'), pinBtn = document.getElementById('dialPin'), rnd = document.getElementById('dialRandom');
  const store = (st, k, v) => { try { if (v === undefined) return st.getItem(k); if (v === null) st.removeItem(k); else st.setItem(k, v); } catch (e) {} return null; };
  const LS = () => localStorage, SS = () => sessionStorage;
  // A dial is remembered by its name, because new designs go at the top of D and move every position. A number is a
  // record from before that, when there were thirty-one in the order they were made: the last of them, the slide
  // rule, now comes second and the other thirty close the list. A face no longer offered counts as nothing.
  const at = v => { const i = /^\d+$/.test('' + v) ? (+v === 30 ? D.findIndex(d => d.n === 'Slide-rule chronograph') : +v < 30 ? D.length - 30 + +v : -1) : D.findIndex(d => d.n === v); return SHOWN.includes(i) ? i : null; };
  const get = (st, k) => { try { const v = store(st(), k); return v == null ? null : at(v); } catch (e) { return null; } };
  const set = (st, k, v) => { try { store(st(), k, v === null ? null : D[v].n); } catch (e) {} };
  // Dials this visitor has already been shown. A random pick always comes from the ones not yet
  // seen; once all have been seen the record starts again.
  let seen = [];
  try { seen = [...new Set((JSON.parse(localStorage.getItem('wbm-dial-seen')) || []).map(at).filter(n => n !== null))]; } catch (e) { seen = []; }
  const mark = i => { if (!seen.includes(i)) seen.push(i); try { localStorage.setItem('wbm-dial-seen', JSON.stringify(seen.map(n => D[n].n))); } catch (e) {} };
  function fresh(not) {
    let left = RANDOM.filter(i => !seen.includes(i) && i !== not);
    if (!left.length) { const last = seen[seen.length - 1]; seen = []; left = RANDOM.filter(i => i !== last && i !== not); }
    return left[Math.floor(Math.random() * left.length)];
  }
  // A face is named in the address by a slug of its name: lower case, no accents or apostrophes, hyphens between words.
  const slug = s => ('' + s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  // Bring the address up to date without adding to the back button's history. null removes a parameter.
  const basePath = window.WBM_BASE || new URL((document.documentElement.dataset.root || '') || './', location.href).pathname;
  const relHere = () => location.pathname.startsWith(basePath) ? location.pathname.slice(basePath.length) : '';
  const pathWatch = (() => { const m = /^watch\/([a-z0-9-]+)\/?$/.exec(relHere()); return m ? m[1] : null; })();
  const onSharePath = () => /^(?:map|(?:watch|brand)\/[a-z0-9-]+)\/?$/.test(relHere());
  const address = changes => { try { const u = new URL(location.href); for (const k in changes) { if (changes[k] == null) u.searchParams.delete(k); else u.searchParams.set(k, changes[k]); } history.replaceState(history.state, '', u); } catch (e) {} };
  let asked = null; try { asked = new URLSearchParams(location.search).get('dial'); } catch (e) {}
  if (asked === null && pathWatch) asked = pathWatch;
  // ?dial= is a slug (of the face's name, its watch's name, or its watch id), or a number: the position in the list as it stands.
  const idOf = i => { const w = (window.WBMWatches || []).find(x => x.face === D[i].n); return w ? w.id : ''; };
  const named = asked === null ? null : /^\d+$/.test(asked) ? (+asked >= 1 && +asked <= OFFERED.length ? OFFERED[+asked - 1] : null)
    : SHOWN.find(i => [D[i].n, nameOf(i), idOf(i)].some(n => slug(n) === slug(asked)))
      ?? SHOWN.find(i => slug((LISTED.find(x => x.i === i) || {}).written) === slug(asked))   // a build's name from an older link
      ?? OFFERED.find(i => slug(listNameOf(i)) === slug(asked)) ?? null;   // a family's name: its first size
  let idx, pinned = get(LS, 'wbm-dial-pin');
  // A build kept for the Benchmarks page is opened by its own address and is not the reader's choice for the visit: the home
  // page would otherwise show it, flat, whenever the 3D watch does not open.
  let chosen = get(SS, 'wbm-dial-session');
  if (chosen !== null && !OFFERED.includes(chosen)) chosen = null;
  if (named !== null) idx = named;
  else if (asked !== null) idx = fresh();   // the address named a face not offered: a random one that is, still flat
  else if (chosen !== null) idx = chosen;
  else if (pinned !== null) idx = pinned;
  else idx = fresh();

  // The list has the offered faces, and any other only while it is the one showing.
  const fill = () => {
    const extra = OFFERED.includes(lineOf(idx)) ? [] : [idx];
    pick.innerHTML = [...OFFERED, ...extra].map(i => `<option value="${i}">${listNameOf(i)}</option>`).join('');
  };
  // The list proper (js/watch-list.js), which stands in for the menu once it has loaded: brands A to Z, with a rail of letters.
  let face = { sync() {} };
  if (pick) import('./js/watch-list.js').then(m => {
    face = m.dressSelect(pick, { row: i => (window.WBMRow && idOf(i) ? window.WBMRow(idOf(i)) : { brand: '', name: D[i].n }), count: () => (window.WBMPrices ? window.WBMPrices.count(window.WBMWatches || []) : '') });
  }).catch(err => console.warn('The watch list stays a plain menu.', err));
  // first: the face shown on arrival, which writes the address only if the address named a face (a bare one stays bare).
  function show(i, first) {
    idx = i; render(i); mark(i);
    document.dispatchEvent(new Event('wbm-dial'));
    if (pick) { fill(); pick.value = lineOf(i); face.sync(); }
    if (pinBtn) { const on = pinned === i; pinBtn.setAttribute('aria-pressed', on); pinBtn.textContent = on ? 'Pinned' : 'Pin'; pinBtn.title = on ? 'Unpin this dial' : 'Keep this dial on every visit'; }
    if ((!first || asked !== null) && !onSharePath()) address({ dial: slug(D[i].n) });
  }
  const choose = i => { if (OFFERED.includes(i)) set(SS, 'wbm-dial-session', i); show(i); };
  // For other scripts (watch3d.js): choose a dial by its name, as the menu does for this visit, and ask which is showing.
  // pause(true) stops the dial drawing while something else covers it (its own loop, the 15-second step and the redraws
  // the lamp asks for); pause(false) draws it and starts again, as coming back into view does. address(changes) sets
  // (or, with null, removes) parameters of the page address, as this file does for dial, without adding to the history.
  // arrive(name) shows a face as the page's own first choice: not remembered for the visit and not written to the
  // address, so the next load chooses afresh. slug() is the showing face's name as the address writes it; pinned() the
  // name of the face pinned for every visit, or null; asked() whether the address named a face (?dial=), even one no
  // longer offered, so the page stays on the flat face it shows instead.
  window.WBMDials = {
    choose(name) { const i = D.findIndex(d => d.n === name); if (!SHOWN.includes(i)) return false; choose(i); return true; },
    arrive(name) { const i = D.findIndex(d => d.n === name); if (!SHOWN.includes(i)) return false; if (i !== idx) show(i, true); return true; },
    current() { return D[idx].n; },
    slug() { return slug(D[idx].n); },
    pinned() { return pinned === null ? null : D[pinned].n; },
    asked() { return asked !== null; },
    pause(on) { on = !!on; if (on === paused) return; paused = on; if (raf && on) { cancelAnimationFrame(raf); raf = 0; } wake(); retry(); },
    address
  };
  show(idx, true);
  if (still) setInterval(() => { if (inView && !paused) frame(); }, 15000); else loop();
  el.addEventListener('click', () => choose(OFFERED[(OFFERED.indexOf(lineOf(idx)) + 1) % OFFERED.length]));
  if (pick) pick.addEventListener('change', () => choose(+pick.value));
  if (pick) document.addEventListener('wbm-prices', () => { fill(); pick.value = lineOf(idx); face.sync(); });
  if (pinBtn) pinBtn.addEventListener('click', () => {
    if (pinned === idx) { pinned = null; set(LS, 'wbm-dial-pin', null); }
    else { pinned = idx; set(LS, 'wbm-dial-pin', idx); set(SS, 'wbm-dial-session', idx); }
    show(idx);
  });
  if (rnd) rnd.addEventListener('click', () => {
    const i = fresh(idx);
    pinned = null; set(LS, 'wbm-dial-pin', null); set(SS, 'wbm-dial-session', null);
    show(i);
  });
})();
