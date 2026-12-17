import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'vite';

test('production build emits static response headers and retains the HTML resource policy', async () => {
  const { output } = await build({ logLevel: 'error', build: { write: false } });
  const headers = output.find(file => file.fileName === '_headers').source.trim().split('\n');
  assert.equal(headers.shift(), '/*');
  assert.deepEqual(headers.sort(), [
    "  Content-Security-Policy: frame-ancestors 'none'",
    '  Permissions-Policy: camera=(self), microphone=(), geolocation=()',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  X-Content-Type-Options: nosniff',
    '  X-Frame-Options: DENY',
  ]);
  const html = output.find(file => file.fileName === 'index.html').source;
  assert.match(html, /http-equiv="Content-Security-Policy"/);
  assert.match(html, /connect-src [^;]*wss:\/\/api\.study-with-someone\.com/);
  assert.doesNotMatch(html, /localhost:8080/);
});
