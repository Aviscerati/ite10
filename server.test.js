import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, getCacheControl, PUBLIC_ASSETS, validateFeedback } from './server.js';

test('validateFeedback accepts valid trimmed submissions and rejects empty or invalid email', () => {
  assert.equal(
    validateFeedback({ fullname: 'Jane Doe', email: 'jane@example.com', feedback: 'Great site!' }),
    true
  );
  assert.equal(
    validateFeedback({ fullname: '   ', email: 'jane@example.com', feedback: 'Great site!' }),
    false
  );
  assert.equal(
    validateFeedback({ fullname: 'Jane Doe', email: 'not-an-email', feedback: 'Great site!' }),
    false
  );
  assert.equal(
    validateFeedback({ fullname: 'Jane Doe', email: 'jane@example.com', feedback: '' }),
    false
  );
});

test('getCacheControl returns appropriate caching policies by asset type', () => {
  assert.equal(getCacheControl('/app/fonts/anton-latin.woff2'), 'public, max-age=31536000, immutable');
  assert.equal(getCacheControl('/app/VISMANOS.jpg'), 'public, max-age=86400');
  assert.equal(getCacheControl('/app/styles.css'), 'public, max-age=3600');
  assert.equal(getCacheControl('/app/index.html'), 'no-cache');
});

test('PUBLIC_ASSETS excludes server and project metadata files', () => {
  assert.equal(PUBLIC_ASSETS.has('/server.js'), false);
  assert.equal(PUBLIC_ASSETS.has('/package.json'), false);
  assert.equal(PUBLIC_ASSETS.has('/README.md'), false);
  assert.equal(PUBLIC_ASSETS.has('/styles.css'), true);
});

test('HTTP routes enforce allowlist, 404, cache headers, and form redirects', async () => {
  const app = createApp();
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);
    assert.equal(home.headers.get('cache-control'), 'no-cache');

    const css = await fetch(`${baseUrl}/styles.css`);
    assert.equal(css.status, 200);
    assert.equal(css.headers.get('cache-control'), 'public, max-age=3600');

    const leakedServer = await fetch(`${baseUrl}/server.js`);
    assert.equal(leakedServer.status, 404);

    const leakedPkg = await fetch(`${baseUrl}/package.json`);
    assert.equal(leakedPkg.status, 404);

    const missing = await fetch(`${baseUrl}/does-not-exist`);
    assert.equal(missing.status, 404);

    const validPost = await fetch(`${baseUrl}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        fullname: 'April Vismanos',
        email: 'april@example.com',
        feedback: 'Nice schedule layout!',
      }),
      redirect: 'manual',
    });
    assert.equal(validPost.status, 303);
    assert.equal(validPost.headers.get('location'), '/#feedback-sent');

    const invalidPost = await fetch(`${baseUrl}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ fullname: 'April', email: 'bad', feedback: '' }),
      redirect: 'manual',
    });
    assert.equal(invalidPost.status, 303);
    assert.equal(invalidPost.headers.get('location'), '/#feedback-error');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
