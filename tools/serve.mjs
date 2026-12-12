// Serves a folder over HTTP the way GitHub Pages does, closely enough to measure the page: text files (HTML, CSS, JS,
// JSON, SVG, web manifests) are gzipped when the browser asks for it, and pictures, fonts and models are sent as they
// are. No packages, only node's own modules.
//
//   node tools/serve.mjs [folder] [port]      e.g. node tools/serve.mjs site 8780
//
// The folder defaults to site/ and the port to 8780. An address ending in / serves that folder's index.html.
// Everything is sent with "Cache-Control: no-cache", so a reload always asks again (Pages sends max-age=600).

import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(process.argv[2] || path.join(import.meta.dirname, '..', 'site'));
const port = Number(process.argv[3] || 8780);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2', '.hdr': 'application/octet-stream',
  '.bin': 'application/octet-stream', '.wasm': 'application/wasm',
};
const TEXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg', '.txt']);

createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  let file = path.join(root, rel);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  let st;
  try { st = statSync(file); if (st.isDirectory()) { file = path.join(file, 'index.html'); st = statSync(file); } }
  catch { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404 not found'); return; }
  const ext = path.extname(file).toLowerCase();
  const headers = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Last-Modified': st.mtime.toUTCString() };
  const zip = TEXT.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (zip) { headers['Content-Encoding'] = 'gzip'; headers.Vary = 'Accept-Encoding'; } else headers['Content-Length'] = st.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  const body = createReadStream(file);
  (zip ? body.pipe(zlib.createGzip({ level: 6 })) : body).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`serving ${root} at http://127.0.0.1:${port}/`));
