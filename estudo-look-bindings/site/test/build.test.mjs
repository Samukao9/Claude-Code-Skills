import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHtml } from '../build.mjs';

const html = await buildHtml();

test('build makes one self-contained HTML page under 2 MB', () => {
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.match(html, /<title>Rental Attendant<\/title>\s*<meta name="claude:search" content="[^"]{80,600}">/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.ok(Buffer.byteLength(html) < 2 * 1024 * 1024, `${Buffer.byteLength(html)} bytes`);
  assert.doesNotMatch(html, /<script[^>]+src=/);
  assert.doesNotMatch(html, /<link[^>]+href="(?!https:\/\/fonts\.(googleapis|gstatic)\.com)/);
  assert.equal((html.match(/<\/script>/g) || []).length, (html.match(/<script[\s>]/g) || []).length);
  assert.ok(!html.includes('<!--CSS-->') && !html.includes('<!--JS-->'));
});

test('the app script is last in body and wrapped in a block', () => {
  assert.match(html, /<script>\{[\s\S]*\}<\/script>\s*<\/body>\s*<\/html>\s*$/);
});

test('routes use plain #name hashes only', () => {
  assert.doesNotMatch(html, /#\/(home|learn|calc|practice|glossary)/);
});
