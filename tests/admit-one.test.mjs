// The Admit One ticket links: a three-character path that is not a page of this
// site is answered by the separate deck app. Run: npm test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import admitOne, { ADMIT_ONE_ORIGIN, config } from '../netlify/edge-functions/admit-one.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const toml = readFileSync(join(root, 'netlify.toml'), 'utf8');

const page = (status, body = '<!doctype html><title>site</title>') =>
  new Response(body, { status, headers: { 'content-type': 'text/html; charset=UTF-8' } });

async function call(path, { site = page(404), app, method = 'GET' } = {}) {
  const realFetch = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (u, init) => {
    asked.push({ url: String(u), method: init?.method });
    if (app instanceof Error) throw app;
    return app;
  };
  try {
    const req = new Request(`https://switchcasestudio.com${path}`, { method });
    const res = await admitOne(req, { next: async () => site });
    return { res, asked };
  } finally {
    globalThis.fetch = realFetch;
  }
}

const deck = () =>
  new Response('<!doctype html><title>Admit One</title>', {
    status: 200,
    headers: { 'content-type': 'text/html; charset=UTF-8', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY' },
  });

test('the pattern takes three letters or digits and nothing else', () => {
  const re = new RegExp(config.pattern);
  for (const yes of ['/abc', '/ab1', '/ABC', '/abc/']) assert.ok(re.test(yes), yes);
  for (const no of ['/', '/ab', '/abcd', '/about', '/blog', '/ab-', '/abc/def', '/abc.md', '/for/abc']) assert.ok(!re.test(no), no);
});

test('a real page of this site wins, and the app is never asked', async () => {
  const { res, asked } = await call('/abc', { site: page(200), app: deck() });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /site/);
  assert.equal(asked.length, 0);
});

test('a three-character path with no page here is answered by the app, never indexed', async () => {
  const { res, asked } = await call('/abc?src=tap', { app: deck() });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Admit One/);
  assert.equal(asked[0].url, `${ADMIT_ONE_ORIGIN}/abc?src=tap`);
  assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive');
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
});

test('the app is down or answers something odd: this site\'s own 404', async () => {
  for (const app of [new Error('offline'), new Response('nope', { status: 502 }), new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } })]) {
    const { res } = await call('/abc', { app });
    assert.equal(res.status, 404);
    assert.match(await res.text(), /site/);
  }
});

test('HEAD gets headers and no body; other methods are left alone', async () => {
  const head = await call('/abc', { app: deck(), method: 'HEAD' });
  assert.equal(head.res.status, 200);
  assert.equal(await head.res.text(), '');
  const post = await call('/abc', { app: deck(), method: 'POST' });
  assert.equal(post.res, undefined);
});

test('netlify.toml proxies the app\'s own paths, and this repo lists no link ending', () => {
  for (const from of ['/for/*', '/api/admit-one/*', '/admit-one-assets/*']) {
    assert.ok(toml.includes(`from = "${from}"`), from);
  }
  // By shape, never by list: no three-character path is written out as a rule.
  assert.ok(!/from = "\/[A-Za-z0-9]{3}"/.test(toml));
});
