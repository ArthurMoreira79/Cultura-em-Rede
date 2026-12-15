import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';

async function withServer(fn) {
  const app = createApp();
  const server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('GET /api/health returns service status', async () => {
  await withServer(async baseUrl => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.service, 'cultura-em-rede-api');
    assert.equal(typeof body.supabaseConfigured, 'boolean');
  });
});

test('POST /api/posts requires Authorization header', async () => {
  await withServer(async baseUrl => {
    const res = await fetch(`${baseUrl}/api/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo: 'Teste', tecnica: 'Cerâmica', descricao: 'Desc' })
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.ok(body.error);
  });
});

test('GET / serves the frontend index.html', async () => {
  await withServer(async baseUrl => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Cultura em Rede/);
  });
});
