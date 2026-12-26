// What a watch's files need of a page, for building one in plain node: canvases that can be drawn on and give nothing back, and a
// renderer that can be asked what it is able to do. The shapes come out as in the browser, corner for corner; the pictures on them
// do not exist. Import it before anything of site/watch3d/.
const nothing = () => {};
/** Answers to any name: what was set, or a function that does nothing. */
const loose = (own = {}) => new Proxy(own, { get: (t, k) => (k in t ? t[k] : k === Symbol.toPrimitive || k === 'then' ? undefined : nothing), set: (t, k, v) => Reflect.defineProperty(t, k, { value: v, writable: true, configurable: true, enumerable: true }), has: () => true });
const picture = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(4 * Math.max(1, w | 0) * Math.max(1, h | 0)), colorSpace: 'srgb' });
const PEN = loose();      // the methods, where kit/soft.js looks for the canvas's own
const pen = (canvas) => loose(Object.assign(Object.create(PEN), {
  canvas, lineWidth: 1, font: '10px sans-serif', globalAlpha: 1,
  getImageData: (x, y, w, h) => picture(w, h), createImageData: (w, h) => (typeof w === 'object' ? picture(w.width, w.height) : picture(w, h)),
  // letters about as wide as they are; no shape is made from this
  measureText: (s) => { const px = Number((/([\d.]+)px/.exec(String(canvas.font_ || '')) || [])[1]) || 10, width = String(s).length * px * 0.55; return { width, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width, actualBoundingBoxAscent: px * 0.7, actualBoundingBoxDescent: 0, fontBoundingBoxAscent: px, fontBoundingBoxDescent: px * 0.2 }; },
  createLinearGradient: () => loose(), createRadialGradient: () => loose(), createConicGradient: () => loose(), createPattern: () => loose(),
  getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), isPointInPath: () => false, isPointInStroke: () => false, getLineDash: () => [],
}));
class Canvas {
  constructor(w = 300, h = 150) { this.width = w; this.height = h; this.style = {}; this.nodeName = 'CANVAS'; this.tagName = 'CANVAS'; }
  getContext(kind) { return kind === '2d' ? (this.pen_ || (this.pen_ = pen(this))) : null; }
  addEventListener() {} removeEventListener() {} setAttribute() {} getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; }
  transferToImageBitmap() { return { width: this.width, height: this.height, close: nothing }; }
  convertToBlob() { return Promise.resolve(new Blob([])); } toDataURL() { return 'data:,'; } toBlob(fn) { fn(new Blob([])); }
}
const element = (name) => (String(name).toLowerCase() === 'canvas' ? new Canvas() : loose({ style: {}, tagName: String(name).toUpperCase(), children: [] }));
const put = (name, value) => { try { globalThis[name] = value; } catch { Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); } };
put('OffscreenCanvas', Canvas); put('HTMLCanvasElement', Canvas); put('Path2D', class { constructor() { return loose(); } });
put('DOMMatrix', class { constructor(m = [1, 0, 0, 1, 0, 0]) { [this.a, this.b, this.c, this.d, this.e, this.f] = m; }
  translate() { return this; } scale() { return this; } rotate() { return this; } multiply() { return this; } inverse() { return this; }
  translateSelf() { return this; } scaleSelf() { return this; } rotateSelf() { return this; } multiplySelf() { return this; } invertSelf() { return this; } });
put('getComputedStyle', () => loose({ getPropertyValue: () => '' })); put('devicePixelRatio', 1);
put('ImageData', class { constructor(a, b, c) { if (typeof a === 'number') Object.assign(this, picture(a, b)); else { this.data = a; this.width = b; this.height = c ?? a.length / 4 / b; } } });
put('Image', class { constructor() { return loose({ style: {}, decode: () => Promise.resolve() }); } });
put('createImageBitmap', (c) => Promise.resolve({ width: c.width || 1, height: c.height || 1, close: nothing }));
put('document', loose({ createElement: element, createElementNS: (_, n) => element(n), fonts: { load: () => Promise.resolve([]), check: () => true, ready: Promise.resolve() }, visibilityState: 'visible', documentElement: loose({ style: {} }), body: loose({ style: {} }), querySelector: () => null, getElementById: () => null }));
put('window', globalThis); put('self', globalThis);
put('addEventListener', nothing); put('removeEventListener', nothing);
put('matchMedia', () => ({ matches: false, addEventListener: nothing, removeEventListener: nothing }));
put('location', new URL('http://127.0.0.1/')); put('screen', { width: 1440, height: 900 });
put('requestAnimationFrame', (fn) => setTimeout(() => fn(performance.now()), 0)); put('cancelAnimationFrame', clearTimeout);

/** Stands in for three's renderer: what the watches ask of it is only what the card can do. */
export const makeRenderer = () => loose({ coordinateSystem: 2000, reversedDepthBuffer: false, xr: { enabled: false, isPresenting: false }, domElement: new Canvas(1440, 900), shadowMap: loose({ enabled: true, type: 1 }), info: { render: {}, memory: {}, programs: [] }, properties: { get: () => ({}) },
  capabilities: { isWebGL2: true, maxTextureSize: 16384, maxAnisotropy: 16, precision: 'highp', getMaxAnisotropy: () => 16 }, getPixelRatio: () => 1, getRenderTarget: () => null, getContext: () => null,
  getSize: (v) => v.set(1440, 900), getDrawingBufferSize: (v) => v.set(1440, 900), toneMapping: 7, toneMappingExposure: 1, outputColorSpace: 'srgb', extensions: { has: () => true, get: () => ({}) } });
