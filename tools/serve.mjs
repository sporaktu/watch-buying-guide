// Serves a folder over HTTP the way GitHub Pages does, closely enough to measure the page: text files (HTML, CSS, JS,
// JSON, SVG, web manifests) are gzipped when the browser asks for it, and pictures, fonts and models are sent as they
// are. No packages, only node's own modules.
//
//   node tools/serve.mjs [--max-age N] [--base /path/] [folder] [port]      e.g. node tools/serve.mjs site 8780
//
// The folder defaults to site/, the port to 8780, and --base to / (e.g. --base /grays-watch-box/ to match a GitHub Pages
// project site). An address ending in / serves that folder's index.html; a directory without a trailing / redirects with
// 301 (keeping the query string), and a missing file serves 404.html with status 404 when the folder has one.
// Everything is sent with "Cache-Control: no-cache", so a reload always asks again (a file the browser already holds is
// answered "not modified", as on Pages); --max-age 600 sends what Pages sends instead, so the browser keeps files for
// ten minutes without asking (tools/app-check.mjs uses it).

import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const args = process.argv.slice(2);
let maxAge = null, base = '/';
while (args[0] && args[0].startsWith('--')) {
  if (args[0] === '--max-age') { maxAge = Number(args[1]); args.splice(0, 2); }
  else if (args[0] === '--base') { base = args[1]; args.splice(0, 2); }
  else { console.error(`unknown option ${args[0]}`); process.exit(2); }
}
if (!base.startsWith('/')) base = '/' + base;
if (!base.endsWith('/')) base += '/';
const baseNoSlash = base.length > 1 ? base.slice(0, -1) : '';
const root = path.resolve(args[0] || path.join(import.meta.dirname, '..', 'site'));
const port = Number(args[1] || 8780);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2', '.hdr': 'application/octet-stream',
  '.bin': 'application/octet-stream', '.wasm': 'application/wasm',
};
const TEXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg', '.txt']);

function send404(req, res) {
  const custom = path.join(root, '404.html');
  if (existsSync(custom)) {
    const st = statSync(custom);
    const headers = { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-cache' };
    const zip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (zip) { headers['Content-Encoding'] = 'gzip'; headers.Vary = 'Accept-Encoding'; } else headers['Content-Length'] = st.size;
    res.writeHead(404, headers);
    if (req.method === 'HEAD') { res.end(); return; }
    const body = createReadStream(custom);
    (zip ? body.pipe(zlib.createGzip({ level: 6 })) : body).pipe(res);
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404 not found');
}

createServer((req, res) => {
  let u, rawPath, cleanPath;
  try {
    u = new URL(req.url.replace(/^\/+/, '/'), 'http://x');
    rawPath = decodeURIComponent(u.pathname);
    cleanPath = rawPath.replace(/\/+/g, '/');   // repeated slashes are the same file, as on GitHub Pages
  } catch { res.writeHead(400).end(); return; }
  if (baseNoSlash && cleanPath === baseNoSlash) {
    res.writeHead(301, { Location: base + u.search }).end();
    return;
  }
  if (!cleanPath.startsWith(base)) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404 not found'); return; }
  const rel = cleanPath.slice(base.length);
  let file = path.join(root, rel);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  let st;
  try {
    st = statSync(file);
    if (st.isDirectory()) {
      if (!cleanPath.endsWith('/')) { res.writeHead(301, { Location: cleanPath + '/' + u.search }).end(); return; }
      file = path.join(file, 'index.html');
      st = statSync(file);
    }
  } catch { send404(req, res); return; }
  const ext = path.extname(file).toLowerCase();
  const headers = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': maxAge == null ? 'no-cache' : `max-age=${maxAge}`, 'Last-Modified': st.mtime.toUTCString(), ETag: `"${st.size.toString(16)}-${Math.round(st.mtimeMs * 1000).toString(16)}"` };
  // A file the browser already holds is answered "not modified", as Pages does: by its ETag when the browser sends one
  // (a file changed within the same second as the copy it holds still differs), else by its date.
  const tags = req.headers['if-none-match'], since = Date.parse(req.headers['if-modified-since'] || '');
  const same = tags ? tags.split(',').some(t => t.trim().replace(/^W\//, '') === headers.ETag) : since && Math.floor(st.mtimeMs / 1000) * 1000 <= since;
  if (same) { res.writeHead(304, { 'Cache-Control': headers['Cache-Control'], 'Last-Modified': headers['Last-Modified'], ETag: headers.ETag }).end(); return; }
  const zip = TEXT.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (zip) { headers['Content-Encoding'] = 'gzip'; headers.Vary = 'Accept-Encoding'; } else headers['Content-Length'] = st.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  const body = createReadStream(file);
  (zip ? body.pipe(zlib.createGzip({ level: 6 })) : body).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`serving ${root} at http://127.0.0.1:${port}${base}`));
