import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.js';
let server, base;
before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-thirty-two-characters';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';
  server = createApp().listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => { await new Promise(resolve => server.close(resolve)); });
async function post(path, body) {
  return fetch(base + path, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) });
}
test('health reports database state without claiming connectivity', async () => {
  const response = await fetch(base + '/api/health');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status:'ok', database:'disconnected' });
});
test('protected resources reject requests without a JWT', async () => {
  const response = await fetch(base + '/api/me');
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error, 'Authentication required');
});
test('login validates input before database access', async () => {
  const response = await post('/api/auth/login', { email:'invalid', password:'x' });
  assert.equal(response.status, 400);
});
test('registration rejects malformed student data', async () => {
  const response = await post('/api/auth/register', { name:'A', email:'bad', password:'x', role:'student' });
  assert.equal(response.status, 400);
});
test('staff registration requires an invitation before database access', async () => {
  const response = await post('/api/auth/register', { name:'Faculty User', email:'faculty@example.test', password:'a-long-test-password', role:'teacher' });
  assert.equal(response.status, 403);
});
test('CORS permits the local Vite origin', async () => {
  const response = await fetch(base + '/api/health', {
    method: 'OPTIONS',
    headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'GET' }
  });
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5173');
});
