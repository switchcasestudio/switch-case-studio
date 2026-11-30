/**
 * Admit One ticket links (2026-11-30).
 *
 * A paper ticket prints a short address on this domain: three characters after
 * the slash. The deck behind it is a separate, private app on its own Netlify
 * site, locked by the business name and the ticket number. This repo is public
 * and holds none of that app's data and none of its link endings, so the rule
 * here is by shape, not by list: a three-character path that is not a page of
 * this site is answered by that app. Its lock screen is the same for an ending
 * that exists and for one that does not.
 *
 * - A real page of this site always wins: the 404 check comes first, so a
 *   future /faq or /seo is safe.
 * - If the app cannot be reached, the visitor gets this site's own 404.
 * - The app's other paths (/for/*, /api/admit-one/*, /admit-one-assets/*) are
 *   plain proxy rewrites in netlify.toml.
 */
export const ADMIT_ONE_ORIGIN = 'https://scs-admit-one.netlify.app';

// The app sets these itself; they travel with its page.
const PASS = ['content-type', 'referrer-policy', 'x-content-type-options', 'x-frame-options'];

export default async function admitOne(request, context) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return;

  const site = await context.next();
  if (site.status !== 404) return site;

  const url = new URL(request.url);
  let app;
  try {
    app = await fetch(new URL(url.pathname + url.search, ADMIT_ONE_ORIGIN), {
      method: request.method,
      headers: { accept: 'text/html' },
    });
  } catch {
    return site;
  }
  const isHtml = (app.headers.get('content-type') || '').includes('text/html');
  if (!app.ok || !isHtml) return site;

  const headers = new Headers({
    'cache-control': 'public, max-age=0, must-revalidate',
    // A ticket page is for one shop owner: never in search, whatever the app sends.
    'x-robots-tag': 'noindex, nofollow, noarchive',
  });
  for (const name of PASS) {
    const value = app.headers.get(name);
    if (value) headers.set(name, value);
  }
  // The 404 page was fetched and is not used: let its stream go.
  try { await site.body?.cancel(); } catch { /* already closed */ }
  return new Response(request.method === 'HEAD' ? null : app.body, { status: 200, headers });
}

export const config = {
  // Exactly three letters or digits, with or without a closing slash.
  pattern: '^/[A-Za-z0-9]{3}/?$',
};
