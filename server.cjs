const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { chromium } = require('playwright-core');
const mapsURL = require('./maps-url');
function getArea(address) {
  const parts = address
    .split(',')
    .map((v) => v.trim().replace(/\s+\d{5,6}$/, ''))
    .filter(Boolean);
  if (/^(việt nam|vietnam)$/i.test(parts.at(-1))) parts.pop();
  const district = parts.find((v) =>
    /^(quận |huyện |thị xã |q\.|h\.|tp\.?\s*thủ đức|thành phố thủ đức)/i.test(
      v,
    ),
  );
  if (district) return district;
  return parts.length >= 3
    ? parts.at(-2)
    : parts.length === 2
      ? parts.at(-1)
      : '';
}
async function lookup(url, signal) {
  let browser;
  try {
    browser =
      process.env.MAPS_CHROMIUM === 'bundled'
        ? await chromium.launch({ timeout: 10000 })
        : await chromium
            .launch({ channel: 'chrome', timeout: 7000 })
            .catch(() => chromium.launch({ channel: 'msedge', timeout: 7000 }));
    if (signal.aborted) throw Error();
    const page = await browser.newPage({
      locale: 'vi-VN',
      serviceWorkers: 'block',
    });
    signal.addEventListener('abort', () => browser.close().catch(() => {}), {
      once: true,
    });
    await page.route('**/*', (route) => {
      const req = route.request();
      const target = new URL(req.url());
      if (
        target.protocol !== 'https:' ||
        target.port ||
        !/(^|\.)(google\.com|google\.com\.vn|google\.vn|googleapis\.com|gstatic\.com|googleusercontent\.com|maps\.app\.goo\.gl|goo\.gl)$/.test(
          target.hostname,
        )
      )
        return route.abort();
      if (req.isNavigationRequest() && !mapsURL(req.url()))
        return route.abort();
      return route.continue();
    });
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForSelector(
      'button[data-item-id="address"], [role="main"] h1',
      { timeout: 8500 },
    );
    await page
      .waitForFunction(
        () =>
          document.querySelector('button[data-item-id="address"]') &&
          [...document.images].some(
            (i) => i.width > 200 && i.src.includes('googleusercontent.com/'),
          ),
        null,
        { timeout: 3500 },
      )
      .catch(() => {});
    const place = await page.evaluate(() => {
      const addr = document.querySelector('button[data-item-id="address"]');
      const main =
        addr?.closest('[role="main"]') ||
        document.querySelector('[role="main"]');
      const name = main?.querySelector('h1')?.innerText.trim() || '';
      const address = (addr?.innerText || '')
        .replace(/[\ue000-\uf8ff]/g, '')
        .trim();
      const photo = [...(main?.querySelectorAll('img') || [])].find(
        (i) =>
          i.width >= 200 &&
          /^https:\/\/lh\d+\.googleusercontent\.com\//.test(i.src),
      );
      return { name, address, img: photo?.src || '' };
    });
    if (!place.name || (!place.address && !place.img)) throw Error();
    return { ...place, area: getArea(place.address) };
  } finally {
    await browser?.close().catch(() => {});
  }
}
const online = process.argv.includes('--online');
const origin = online ? 'https://luongnhatinh.github.io' : 'null';
const token = randomUUID();
let current;
const server = http.createServer(async (req, res) => {
  const reply = (status, data) => {
    res.writeHead(status, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify(data));
  };
  if (
    req.headers.host !== '127.0.0.1:' + server.address().port ||
    req.headers.origin !== origin ||
    req.url !== '/place'
  )
    return reply(403, {});
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'X-Session');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') return reply(204, {});
  if (req.method !== 'POST' || req.headers['x-session'] !== token)
    return reply(403, {});
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 8192) return reply(413, {});
  }
  const u = mapsURL(body);
  if (!u) return reply(400, {});
  if (current && !current.signal.aborted) return reply(429, {});
  const controller = (current = new AbortController());
  res.on('close', () => controller.abort());
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    reply(200, await lookup(u.href, controller.signal));
  } catch {
    reply(422, {});
  } finally {
    if (current === controller) current = null;
    clearTimeout(timer);
  }
});
if (require.main === module)
  server.listen(0, '127.0.0.1', () => {
    const config = { port: server.address().port, token };
    if (!online)
      fs.writeFileSync(
        path.join(__dirname, 'map-session.js'),
        'window.mapSession=' + JSON.stringify(config),
      );
    console.log(
      'Di Dau dang chay. Giu cua so nay mo de tu dien tu Google Maps. Nhan Ctrl+C de dung.',
    );
    if (process.argv.includes('--open'))
      execFile(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          online
            ? "Start-Process -FilePath 'https://luongnhatinh.github.io/di-dau/#maps=" +
              config.port +
              ':' +
              token +
              "'"
            : 'Start-Process -FilePath (Join-Path (Get-Location) "index.html")',
        ],
        { windowsHide: true, cwd: __dirname },
      );
  });
module.exports = { getArea, lookup };
