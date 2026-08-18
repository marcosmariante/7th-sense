/** Servidor estático mínimo para desenvolvimento (módulos ES não carregam por file://). */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize } from 'node:path';

// fileURLToPath (e não .pathname) — em Windows, .pathname devolve "/C:/..." e o join parte.
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = process.env.PORT || 5173;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
                '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const file = join(ROOT, normalize(p).replace(/^(\.\.[/\\])+/, ''));
    const body = await readFile(file);
    const type = TYPES[extname(file)] || 'application/octet-stream';
    res.writeHead(200, {
      'content-type': type.startsWith('text/') || type.endsWith('javascript') || type.endsWith('json')
        ? type + '; charset=utf-8' : type,
      'cache-control': 'no-store'
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('não encontrado: ' + req.url);
  }
}).listen(PORT, () => {
  console.log(`7th Sense em http://localhost:${PORT}`);
  console.log(`a servir a partir de ${ROOT}`);
});
