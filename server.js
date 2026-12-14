// Controle de Envios — servidor local (Node.js, sem dependências)
// Serve a página, guarda os envios em data/envios.json e as fotos em data/fotos/.
// Atualiza todas as telas abertas ao vivo (Server-Sent Events).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const PUB = path.join(ROOT, 'public');
const DATA = process.env.DATA_DIR || path.join(ROOT, 'data');
const FOTOS = path.join(DATA, 'fotos');
const DB_FILE = path.join(DATA, 'envios.json');
const LOG_FILE = path.join(DATA, 'servidor.log');
const MAX_JSON = 1 << 20;        // 1 MiB por envio
const MAX_FOTO = 20 << 20;       // 20 MiB por foto

fs.mkdirSync(FOTOS, { recursive: true });

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  try { fs.appendFileSync(LOG_FILE, line); } catch (e) { /* sem log não para o servidor */ }
  process.stdout.write(line);
}

// ---------- banco em arquivo ----------
let envios = {};
try { envios = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch (e) {
  if (e.code !== 'ENOENT') { log('ERRO lendo envios.json: ' + e.message); process.exit(1); }
}
let saving = Promise.resolve();
function persist() {
  // grava num arquivo temporário e troca, para nunca deixar o JSON pela metade
  const snapshot = JSON.stringify(envios, null, 1);
  saving = saving.then(() => new Promise((res) => {
    const tmp = DB_FILE + '.tmp';
    fs.writeFile(tmp, snapshot, (err) => {
      if (err) { log('ERRO salvando: ' + err.message); return res(); }
      fs.rename(tmp, DB_FILE, (err2) => { if (err2) log('ERRO salvando: ' + err2.message); res(); });
    });
  }));
  return saving;
}

// ---------- ao vivo ----------
const clients = new Set();
function payload() { return JSON.stringify(Object.entries(envios).map(([id, data]) => ({ id, data }))); }
function broadcast() { const msg = `data: ${payload()}\n\n`; for (const res of clients) res.write(msg); }
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 25000);

// ---------- utilidades ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(Object.assign(new Error('grande demais'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
function serveFile(res, file, cache) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, { erro: 'não encontrado' });
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size,
      'Cache-Control': cache || 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    fs.createReadStream(file).pipe(res);
  });
}

// ---------- rotas ----------
const server = http.createServer(async (req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { return send(res, 400, { erro: 'endereço inválido' }); }
  try {
    if (p === '/api/envios' && req.method === 'GET') return send(res, 200, payload());

    if (p === '/api/eventos' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(`retry: 3000\ndata: ${payload()}\n\n`);
      clients.add(res); req.on('close', () => clients.delete(res));
      return;
    }

    const m = /^\/api\/envios\/([^/]+)$/.exec(p);
    if (m) {
      const id = m[1];
      if (!SAFE_ID.test(id)) return send(res, 400, { erro: 'id inválido' });
      if (req.method === 'PUT') {
        const data = JSON.parse((await readBody(req, MAX_JSON)).toString('utf8'));
        if (!data || typeof data !== 'object' || Array.isArray(data)) return send(res, 400, { erro: 'envio inválido' });
        envios[id] = data; await persist(); broadcast(); return send(res, 200, { ok: true });
      }
      if (req.method === 'DELETE') { delete envios[id]; await persist(); broadcast(); return send(res, 200, { ok: true }); }
    }

    if (p === '/api/fotos' && req.method === 'POST') {
      const buf = await readBody(req, MAX_FOTO);
      if (buf.length < 4 || buf[0] !== 0xFF || buf[1] !== 0xD8) return send(res, 415, { erro: 'envie uma foto JPEG' });
      const id = crypto.randomBytes(16).toString('hex');
      await fs.promises.writeFile(path.join(FOTOS, id + '.jpg'), buf);
      log(`foto salva ${id} (${Math.round(buf.length / 1024)} KB)`);
      return send(res, 201, { id, url: `/fotos/${id}.jpg` });
    }

    if (p.startsWith('/fotos/') && req.method === 'GET') {
      const name = p.slice(7);
      if (!/^[a-f0-9]{32}\.jpg$/.test(name)) return send(res, 404, { erro: 'não encontrado' });
      return serveFile(res, path.join(FOTOS, name), 'private, max-age=31536000, immutable');
    }

    if (p === '/etiquetas' && req.method === 'GET') { res.writeHead(301, { Location: '/etiquetas/' }); return res.end(); }

    if (req.method === 'GET') {
      const rel = (p === '/' ? 'index.html' : p.replace(/^\/+/, '')).replace(/(^|\/)$/, '$1index.html');
      const file = path.join(PUB, rel);
      if (!file.startsWith(PUB + path.sep)) return send(res, 404, { erro: 'não encontrado' });
      return serveFile(res, file);
    }
    send(res, 405, { erro: 'método não permitido' });
  } catch (e) {
    log(`ERRO ${req.method} ${p}: ${e.message}`);
    if (!res.headersSent) send(res, e.status || (e instanceof SyntaxError ? 400 : 500), { erro: e.status === 413 ? 'arquivo grande demais' : 'falha no servidor' });
  }
});

server.on('error', (e) => { log('ERRO ao iniciar: ' + e.message + (e.code === 'EADDRINUSE' ? ` (a porta ${PORT} já está em uso)` : '')); process.exit(1); });
server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => `http://${i.address}:${PORT}`);
  log(`Controle de Envios no ar: http://localhost:${PORT}  |  na rede: ${ips.join('  ')}`);
});
