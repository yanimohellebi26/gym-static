import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import recognizeMachineHandler from '../api/recognize-machine.js';

const root = path.resolve('build');
// Mêmes en-têtes qu'en ligne, pour voir ici ce que la politique de sécurité bloquerait là-bas.
const headers = JSON.parse(fs.readFileSync('vercel.json', 'utf8')).headers[0].headers;
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.wasm':'application/wasm','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const server = http.createServer(async (req,res) => {
  for (const {key, value} of headers) res.setHeader(key, value);
  let name;
  try { name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch {res.writeHead(400).end();return;}
  if (name === '/api/recognize-machine') {
    await recognizeMachineHandler(req, res);
    return;
  }
  const file = path.resolve(root, '.' + (name === '/' ? '/index.html' : name));
  if (!file.startsWith(root + path.sep)) {res.writeHead(403).end();return;}
  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) {res.writeHead(404).end('Not found');return;}
    res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-cache'});
    fs.createReadStream(file).pipe(res);
  });
});
server.listen(Number(process.env.PORT || 4173), '0.0.0.0', () => console.log('Local: http://localhost:' + server.address().port));
