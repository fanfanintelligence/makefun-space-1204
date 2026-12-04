// Tiny dev static server for game/ — no dependencies, restart-safe.
// Run: PORT=8123 node --experimental-strip-types serve.ts
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.PORT ?? 8123);
const root = resolve(fileURLToPath(new URL('.', import.meta.url)), 'game');

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`);
  const cleanPath = decodeURIComponent(url.pathname);
  if (cleanPath.includes('..')) {
    res.writeHead(403).end('forbidden');
    return;
  }
  const rel = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
  const abs = join(root, normalize(rel));
  if (!abs.startsWith(root)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  try {
    const body = await readFile(abs);
    res.writeHead(200, {
      'content-type': mime[extname(abs)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    }).end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});

server.listen(port, () => console.log(`Cartograph dev server: http://localhost:${port}/`));
