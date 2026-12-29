const assert = require('node:assert/strict');
const { test } = require('node:test');
const createService = require('./cloud.cjs');
const origin = 'https://luongnhatinh.github.io';
test('health, origin, link validation, rate limit', async (t) => {
  const server = createService(async () => ({ name: 'Cafe' })).listen(
    0,
    '127.0.0.1',
  );
  await require('node:events').once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = (url, site = origin) =>
    fetch(base + '/place', {
      method: 'POST',
      headers: { origin: site, 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  const link = 'https://maps.app.goo.gl/example';
  assert.equal((await fetch(base + '/health')).status, 200);
  assert.equal((await request(link, 'https://example.com')).status, 403);
  assert.equal((await request('https://example.com/')).status, 400);
  assert.equal(
    (await request('https://maps.app.goo.gl.example.com')).status,
    400,
  );
  for (let i = 0; i < 10; i++) assert.equal((await request(link)).status, 200);
  assert.equal((await request(link)).status, 429);
});
