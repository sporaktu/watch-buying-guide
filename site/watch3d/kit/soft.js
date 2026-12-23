// Blurred drawing on a 2D canvas, without the wait.
//
// With ctx.filter = 'blur(…)' set, a canvas drawn by the processor (willReadFrequently) blurs its whole surface once for
// every fill, stroke and letter: forty letters on a 2048 canvas took 6.5 s on a fast PC. The browser does that work after
// the script's turn has ended, so no timer in the script shows it. Here each mark is clipped to where it and its blur
// can reach, so only that much is blurred.

const BLUR = /blur\(\s*([\d.]+)px\s*\)/;

/**
 * Makes a canvas's context x blur only where it draws; call it once, right after getContext, and draw as usual. The
 * picture is the same but for the smoothing of some curved edges, by a pixel's worth. Path points are followed through whatever
 * transform is set. A path made with a method not listed here (arcTo, roundRect), a fill of a Path2D, and a shadow are
 * drawn the slow way. Browsers without ctx.filter draw as they did.
 */
export function soft(x) {
  const P = Object.getPrototypeOf(x), W = x.canvas.width, H = x.canvas.height;
  let box = null, whole = false;   // what the current path covers, in the canvas's own pixels; whole: not known
  const grow = (b, px, py, r = 0) => {
    const m = x.getTransform(), k = r * (Math.hypot(m.a, m.b) + Math.hypot(m.c, m.d));   // no less than the longest way r can turn
    const X = m.a * px + m.c * py + m.e, Y = m.b * px + m.d * py + m.f;
    if (!b) return [X - k, Y - k, X + k, Y + k];
    b[0] = Math.min(b[0], X - k); b[1] = Math.min(b[1], Y - k); b[2] = Math.max(b[2], X + k); b[3] = Math.max(b[3], Y + k);
    return b;
  };
  const rect = (a, b, w, h) => [[a, b], [a + w, b], [a, b + h], [a + w, b + h]].reduce((q, p) => grow(q, p[0], p[1]), null);
  // Draws by go() with the canvas clipped to q and the blur's reach round it.
  const within = (q, line, go) => {
    const blur = BLUR.exec(x.filter || '');
    if (!blur || !q || x.shadowBlur || x.shadowOffsetX || x.shadowOffsetY) return go();
    const m = x.getTransform(), wide = line ? x.lineWidth * (Math.hypot(m.a, m.b) + Math.hypot(m.c, m.d)) * (x.lineJoin === 'miter' ? x.miterLimit / 2 : 1) : 0;
    const pad = 3 * blur[1] + wide + 4, l = Math.max(0, Math.floor(q[0] - pad)), t = Math.max(0, Math.floor(q[1] - pad));
    const r = Math.min(W, Math.ceil(q[2] + pad)), b = Math.min(H, Math.ceil(q[3] + pad));
    if (![l, t, r, b].every(Number.isFinite)) return go();
    if (r <= l || b <= t) return;   // off the canvas
    const p = new Path2D(); p.rect(l, t, r - l, b - t);
    P.save.call(x);
    x.setTransform(1, 0, 0, 1, 0, 0); P.clip.call(x, p); x.setTransform(m);
    try { go(); } finally { P.restore.call(x); }
  };
  const path = (name, points) => { if (P[name]) x[name] = (...a) => { points(a); return P[name].apply(x, a); }; };
  const each = a => { for (let i = 0; i < a.length; i += 2) box = grow(box, a[i], a[i + 1]); };
  path('beginPath', () => { box = null; whole = false; });
  for (const n of ['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo']) path(n, each);   // a curve stays inside its control points
  path('arc', a => { box = grow(box, a[0], a[1], a[2]); });
  path('ellipse', a => { box = grow(box, a[0], a[1], Math.max(a[2], a[3])); });
  path('rect', a => { box = grow(box, a[0], a[1]); box = grow(box, a[0] + a[2], a[1]); box = grow(box, a[0], a[1] + a[3]); box = grow(box, a[0] + a[2], a[1] + a[3]); });
  for (const n of ['arcTo', 'roundRect']) path(n, () => { whole = true; });
  for (const n of ['fill', 'stroke']) x[n] = (...a) => within(whole || typeof a[0] === 'object' ? null : box, n === 'stroke', () => P[n].apply(x, a));
  x.fillRect = (...a) => within(rect(...a), false, () => P.fillRect.apply(x, a));
  for (const n of ['fillText', 'strokeText']) x[n] = (...a) => {
    // In a font of about 1 px (a canvas scaled to millimetres) the browser rounds the letters' box to whole pixels and can put
    // it beside them; only the width it gives is right. So: that width on the side the alignment puts it, and the height of any
    // baseline, joined with the box, and a third of the letters' size more all round.
    const m = x.measureText(a[0]), size = parseFloat((/([\d.]+)px/.exec(x.font) || [0, 0])[1]), more = 0.35 * size, half = x.textAlign === 'center' ? m.width / 2 : m.width;
    const l = Math.max(half, m.actualBoundingBoxLeft) + more, r = Math.max(half, m.actualBoundingBoxRight) + more;
    const t = Math.max(size, m.actualBoundingBoxAscent) + more, d = Math.max(size, m.actualBoundingBoxDescent) + more;
    within(rect(a[1] - l, a[2] - t, l + r, t + d), n === 'strokeText', () => P[n].apply(x, a));
  };
  return x;
}
