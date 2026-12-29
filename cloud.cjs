const http = require('node:http');
const { lookup } = require('./server.cjs');
const mapsURL = require('./maps-url');
const origin = 'https://luongnhatinh.github.io';
function createService(resolve = lookup) {
  let busy = false;
  const starts = [];
  return http.createServer({ requestTimeout: 10000 }, async (req, res) => {
    function send(code, body = {}) {
      if (res.destroyed) return;
      res.writeHead(code, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(JSON.stringify(body));
    }
    if (req.url === '/health' && req.method === 'GET')
      return send(200, { ok: true });
    if (req.url !== '/place') return send(404);
    if (req.headers.origin !== origin) return send(403);
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return send(204);
    if (req.method !== 'POST') return send(405);
    if (req.headers['content-type'] !== 'application/json') return send(415);
    let url;
    try {
      let raw = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 8192) return send(413);
      }
      const input = JSON.parse(raw).url;
      if (typeof input === 'string') url = mapsURL(input);
    } catch {
      return send(400);
    }
    if (!url) return send(400);
    const now = Date.now();
    while (starts.length && starts[0] < now - 60000) starts.shift();
    if (busy || starts.length >= 10) return send(429);
    starts.push(now);
    busy = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    res.on('close', () => controller.abort());
    try {
      send(200, await resolve(url.href, controller.signal));
    } catch {
      send(controller.signal.aborted ? 504 : 422);
    } finally {
      clearTimeout(timer);
      busy = false;
    }
  });
}
if (require.main === module)
  createService().listen(Number(process.env.PORT || 8080), '0.0.0.0');
module.exports = createService;
