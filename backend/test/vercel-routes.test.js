const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../../vercel.json');

test('Vercel sends every public backend route to the API function', () => {
  const sources = config.rewrites
    // The function, or its Cloudflare copy while the API is switched to it.
    .filter((rewrite) => rewrite.destination === '/api/index.js' || /^https:\/\/[a-z0-9-]+\.shrinu\.workers\.dev\//.test(rewrite.destination))
    .map((rewrite) => rewrite.source);

  for (const source of ['/v1/(.*)', '/healthz', '/freshness', '/openapi.json']) {
    assert.ok(sources.includes(source), `${source} must reach the API function`);
  }
});
