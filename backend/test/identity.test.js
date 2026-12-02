const test = require('node:test');
const assert = require('node:assert/strict');
const openapi = require('../openapi.v1.json');

test('OpenAPI spec exposes creator info.contact and x-source-code', () => {
  assert.equal(openapi.info.contact?.name, 'Shrinivas Nemagoudar');
  assert.equal(openapi.info.contact?.email, 'contact@shrinivasn.com');
  assert.equal(openapi.info.contact?.url, 'https://india-lgd-index-api.vercel.app/about#contact');
});
