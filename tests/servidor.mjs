// Servidor da pasta web/ para os testes. O "python -m http.server" recusava conexão com testes em paralelo e a tela vinha vazia.
// Manda os mesmos cabeçalhos do firebase.json, então a CSP vale em todos os testes.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const WEB = join(import.meta.dirname, '..', 'web');
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const CAB = JSON.parse(readFileSync(join(WEB, '..', 'firebase.json'))).hosting.headers.filter(h => h.regex || h.source === '**').map(h => [new RegExp(h.regex || ''), h.headers]);
http.createServer(async (req, res) => {
  let p = new URL(req.url, 'http://x').pathname, f = join(WEB, normalize(p === '/' ? '/index.html' : p));
  for (const [re, hs] of CAB) if (re.test(p)) for (const h of hs) res.setHeader(h.key, h.value);
  // cleanUrls do firebase.json: /privacidade abre o privacidade.html
  try { const b = await readFile(extname(f) ? f : f += '.html'); res.writeHead(200, { 'Content-Type': TIPO[extname(f)] || 'application/octet-stream' }).end(b); }
  catch { res.writeHead(404).end(); }
}).listen(+process.argv[2] || 5173);
