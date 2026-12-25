// The flat dials' stills: a picture of each 3D watch's own dial (made by tools/flat-stills.mjs from what
// watch3d/flat.js bakes; the data is in stills/data.js), shown by dials.js the moment a face with a watch comes up,
// so the reader sees the watch's dial at once, and then the baked model, the same pictures sharp to the device, with
// hardly a change. No WebGL, no three.js: one WebP a watch, and its hands turned on a Canvas 2D for the time.
//
// window.WBMStill(face name, ready) -> a face for dials.js's flat renderer (its model()), or null: null when the face
// has no still, or while its picture is still loading (ready(true) is called, once, when it has loaded, or ready(false)
// when it could not be).
// A face is { size, bake(px), draw(ctx, date, still, scale), key(date, still) }, as watch3d/flat.js's faces are.
(function () {
  'use strict';
  const all = window.WBMStillData || {}, loaded = {};
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const inv = m => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };

  // A display's segment has a rule for when it shows: show: [field, a '1' or '0' for each value of it] (flat.js, showing()).
  const FIELD = { second: d => d.getSeconds(), minute: d => d.getMinutes(), hour: d => d.getHours(), day: d => d.getDay(), date: d => d.getDate(), month: d => d.getMonth(), year: d => d.getFullYear() % 100 };
  const hidden = (h, d, still) => (still && h.seconds) || (h.show && h.show[1][FIELD[h.show[0]](d)] !== '1');

  function face(s, img) {
    const S = s.size, P = [s.k, 0, 0, -s.k, S / 2, S / 2], PI = inv(P);
    // seconds since the epoch, by the reader's own clock (local) or UTC, as the watch reads the time
    const T = (d, utc) => (d.getTime() - (utc ? 0 : d.getTimezoneOffset() * 60000)) / 1000;
    const T0 = { 0: (s.t0 - s.tz0 * 60000) / 1000, 1: s.t0 / 1000 };
    const hands = s.sprites.map(h => ({ ...h, m0i: inv(h.m0) }));
    const turn = (h, d) => h.rate * (T(d, h.utc) - T0[h.utc]);
    return {
      size: S,
      bake() { return true; },   // a picture: it is drawn scaled to any size
      key(d, still) { return hands.map(h => (hidden(h, d, still) ? '' : (turn(h, d) % (2 * Math.PI)).toFixed(4))).join(); },
      draw(ctx, d, still, scale = 1) {
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, S, S, 0, 0, S, S);
        const sp = mul([scale, 0, 0, scale, 0, 0], P);
        for (const h of hands) {
          if (hidden(h, d, still)) continue;
          const a = turn(h, d), c = Math.cos(a), n = Math.sin(a);
          // canvas pixels -> mm -> the hand's frame as baked -> turned about its pivot -> mm -> canvas pixels
          const m = mul(sp, mul(h.m0, mul([c, n, -n, c, 0, 0], mul(h.m0i, PI))));
          ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
          ctx.drawImage(img, h.at[0], h.at[1], h.w, h.h, h.x, h.y, h.w, h.h);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        return true;
      }
    };
  }

  window.WBMStill = function (name, ready) {
    const s = all[name];
    if (!s) return null;
    let l = loaded[name];
    if (!l) {
      l = loaded[name] = { img: new Image(), face: null, waiting: [] };
      l.img.decoding = 'async';
      l.img.onload = () => { l.face = face(s, l.img); const w = l.waiting; l.waiting = []; w.forEach(f => f(true)); };
      l.img.onerror = () => { const w = l.waiting; l.waiting = []; delete loaded[name]; w.forEach(f => f(false)); };
      l.img.src = (window.WBM_BASE || new URL((document.documentElement.dataset.root || '') || './', location.href).pathname) + s.src;
    }
    if (l.face) return l.face;
    if (ready) l.waiting.push(ready);
    return null;
  };
})();
