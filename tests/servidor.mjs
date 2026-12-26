// Servidor da pasta web/ para os testes. O "python -m http.server" recusava conexão com testes em paralelo e a tela vinha vazia.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const WEB = join(import.meta.dirname, '..', 'web');
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
http.createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname, f = join(WEB, normalize(p === '/' ? '/index.html' : p));
  try { const b = await readFile(f); res.writeHead(200, { 'Content-Type': TIPO[extname(f)] || 'application/octet-stream' }).end(b); }
  catch { res.writeHead(404).end(); }
}).listen(+process.argv[2] || 5173);
