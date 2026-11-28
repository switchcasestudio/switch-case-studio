// Static pages under public/ skip the app's Seo component and visit log, so
// nothing checked them (2026-11-25): the Unhurried guide shipped without the
// visit beacon for 19 days and a drafted /unhurried/ page had a 66-character
// title and a 181-character description. Every hand-written page gets the
// same three checks the built app pages get.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const pub = join(root, 'public');

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)],
  );

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const pages = walk(pub).filter((f) => f.endsWith('.html'));

test('public/ has static pages to check', () => {
  // Two since 2026-11-27: the setup guide and the thank-you page. The theme's
  // home and the Pro sales page moved to unhurried.skin.
  assert.ok(pages.length >= 2, `found ${pages.length}`);
});

for (const file of pages) {
  const name = relative(root, file);
  const html = readFileSync(file, 'utf8');

  test(`${name} loads the visit beacon`, () => {
    assert.match(html, /<script src="\/unhurried-pro\/visit\.js" defer><\/script>\s*<\/body>/);
  });

  test(`${name} keeps its title to 60 characters and its description to 160`, () => {
    const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
    assert.ok(title.length > 0 && title.length <= 60, `title is ${title.length}: ${title}`);
    const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
    if (desc !== undefined) assert.ok(decode(desc).length <= 160, `description is ${decode(desc).length}`);
  });
}
