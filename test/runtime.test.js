import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from '../server/runtime.js';

const hosted = {
  RENDER: 'true', RENDER_EXTERNAL_URL: 'https://practice.onrender.com',
  DATABASE_URL: 'postgresql://db.example.test/practice'
};

test('Render uses the assigned port on all IPv4 interfaces even with a loopback HOST', () => {
  const settings = runtime({...hosted, HOST:'127.0.0.1', PORT:'17007'});
  assert.equal(settings.host,'0.0.0.0');
  assert.equal(settings.port,17007);
  assert.equal(settings.origin,hosted.RENDER_EXTERNAL_URL);
  assert.equal(runtime(hosted).host,'0.0.0.0');
  assert.equal(runtime(hosted).port,10000);
});

test('Render never silently falls back to local storage or an insecure origin', () => {
  assert.throws(()=>runtime({...hosted,DATABASE_URL:''}),/DATABASE_URL/);
  assert.throws(()=>runtime({...hosted,APP_ORIGIN:'http://localhost'}),/HTTPS/);
});

test('local development remains on loopback by default', () => {
  assert.equal(runtime({}).host,'127.0.0.1');
  assert.equal(runtime({}).port,4400);
  assert.throws(()=>runtime({PORT:'0'}),/PORT/);
});
