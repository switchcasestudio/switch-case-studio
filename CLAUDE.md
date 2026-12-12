# Switch Case Studio (SCS) — Working Instructions

Living instructions for AI work on this project. **Every fix from a review goes back into this file** — that's how it improves as it goes (Rule 5).

## Thumb rules (always on)

1. **Write sharp, not more.** AI made words cheap; substance is the scarce thing. Attention is the currency — pack the most information into the fewest words. Applies to site copy *and* to anything I write here.
2. **Build instructions that learn.** When a review surfaces a fix, the fix lands in the code *and* the rule lands here, so the same mistake isn't repeated. Add to "Review fixes → rules" below.

(Full set of general working rules: `~/Downloads/ai-rules-of-thumb.md`.)

## Status

Current state: `STATUS.md` (read first; rewrite it at the end of meaningful work). Running audit + work log: `.audit/summary.md` (dated entries at the bottom; entries before 2026-10-09 are in `.audit/history/`) — keep it current with git, not behind it.

## Blog (`/blog`, `/blog/:slug`) — data contract, do not break

The blog is data-driven from `src/data/posts.json` and pre-rendered per post via `getStaticPaths`
in `routes.js`. It's the publish target for the **Studio Journal Factory** (Beau writes weekly,
commits `posts.json`, pushes → Netlify deploys). Since 2026-09-11 both pages render ONE split reader,
`src/components/blog/JournalReader.js` (styles `journal.scss`): the left third is the post list (title
+ date, the open post in lavender) with the open post's details under it; the right two-thirds is
the article. `/blog` opens the newest post (journal title = h1, article title = h2); `/blog/:slug`
opens that post (article title = h1). The body-block renderer and date formatter live in
`src/components/blog/blogBlocks.js` (block styles still in `blogPostPage.scss`). `BlogPage.js` and
`BlogPostPage.js` now own only their `<Seo>` and route handling.
The list paginates at `PAGE_SIZE = 11` in JournalReader.js and opens on the page holding the open post
(derived from the route, so static HTML and hydration agree). The article spans its full two-thirds
by owner request (no ~70ch cap): at 1440 a line runs ~110 characters.
Grid pass (2026-09-11, `feat/blog-grid`): list rows are one line (title ellipsis, dates in a fixed
6.5rem column); the pager sits under the list and a short last page is padded with `aria-hidden`
rows so nothing below it moves; details lead with Title. The article is cover (16:9; a lavender
category-word plate while no post has `coverImage`) → title + lede → body cut into sections at each
heading, each set in 1 or 2 CSS columns by `sectionize()`: intro always 2; media or < 110 words → 1;
> 200 words → 2; in between a stable slug hash; never 3 in a row. Motion lives in
`useJournalMotion.js` (scroll reveals with `armSafetyNet`, progress bar, cover drift/light, list
cascade) plus a CSS `journal-enter` keyframe for title/lede/intro — see the rule below.

- **A post is a flat object** with a `body` array of blocks; block `type` ∈ `paragraph` |
  `heading` | `list` (items[]) | `quote` (text, cite?) | `video` (url, caption?/title?) |
  `download` (url, label, note?) | `link` (url, label, note?; added 2026-09-25, a button link to a root-absolute path or an https URL, no `download` attribute).
  `video` embeds a YouTube URL (watch/share/shorts/embed all accepted) as a lazy, responsive
  16:9 `youtube-nocookie` iframe — embedding only, no video files hosted. `download` (added
  2026-08-05 for the n8n giveaway) renders an anchor with a root-absolute `url` into `public/`
  and **the `download` attribute, which is load-bearing**: `ga.js`'s delegated click listener
  matches on that attribute to fire `file_download`, so a download link written any other way
  (plain `<a>`, no attribute) silently stops being measured. Unknown types render nothing (safe).
  Required: `slug` (unique kebab), `title`, `excerpt`, `category`, `body`. The rest have defaults.
  `excerpt` stays ≤ 160 characters (it is the lede AND the meta description); a `title` over 60
  characters gets an optional `seoTitle` for the title tag (2026-10-09, see the fix-8 rule).
  `category` is one of `src/components/blog/categories.js` (Web Design, Web Development, Brand Identity,
  SEO & Growth, AI & Automation, Studio News); `updated` (YYYY-MM-DD) marks a substantial rewrite (fix 14).
- **Paragraph text and list items may carry inline links, `[label](url)`** (2026-10-09, `src/components/blog/inlineLinks.js`): url is root-absolute (same site) or https (new tab); anything else stays literal text and `add-post.mjs` rejects the post. A statistic or a quoted fact links its source in the sentence this way, never only in a `link` button after it.
- **Never hand-edit `posts.json` from an automation** — insert via `node scripts/add-post.mjs
  <post.json>` (validates schema + unique slug, fills date/readingTime/author, inserts newest-first,
  rejects malformed posts). Adding a block type means updating BOTH `add-post.mjs`'s `BLOCK_TYPES`
  and `blogBlocks.js`'s `Block` switch, or posts using it silently render blank.
- `coverImage` + `imageAlt` are required (2026-10-25): a 1600x900 WebP (or JPG/PNG) under
  `public/images/journal/<slug>`, committed before `add-post.mjs` runs. It is the reader's 16:9
  cover, the `og:image` and the BlogPosting image; `add-post.mjs` refuses a post without one and
  `check:media` fails the build.
- The sitemap generator (`generate-sitemap.mjs`) already emits `/blog` + every post; it derives
  from `posts.json`, so new posts appear automatically. Both pages render `<Seo>` (Blog /
  BlogPosting + breadcrumb JSON-LD) — keep that.

## Review fixes → rules

Full text, evidence and verification steps: **`.audit/rules.md`**. Read the matching entry there before touching that area. A new fix: full rule in `.audit/rules.md`, one line here (Rule 2).

**Standing checks on every build** (details in `.audit/rules.md`):
- `grep -l 'id="S:' build/**/*.html` matches nothing; `<h1` sits inside `<main>` on every page.
- `grep -l '__SCS_LANDING_PATHNAME__' build/assets/app-*.js` matches (entry chunk only).
- `grep -o '—' build/**/*.html build/assets/*` returns only `clampAtWord`'s regex.
- `find build -name '*.html' | wc -l` = route baseline (71 as of 2026-11-28: `/unhurried/`, `/unhurried/guide/` and `/unhurried-pro/` are redirects to unhurried.skin); re-baseline in `.audit/rules.md` when routes change. `find build -name '*.md' | wc -l` = 69 (every page but the two noindex ones) and `npm test` passes.
- `npm run check:us` (postbuild) is clean: US English only in built pages (text, alt/title/aria/meta, JSON-LD), in `src/`, `public/`, `content/` (comments too) and in `public/` file names (`scripts/check-us-english.mjs`, words in `scripts/british-words.mjs`). After adding an image or video with text: `npm run check:us:images` (OCR, local).
- Every `<title>` ≤ 60, every meta description ≤ 160; `grep -c "SCS Display" build/assets/*.css` hits only the app bundle.
- Before blog work: fetch + rebase (scheduler pushes to main daily). A post with no cover can no longer ship: `add-post.mjs` refuses it and `check:media` (prebuild) fails.
- Never write VPS specifics (paths, hosts, IPs, ports) into this file or `.audit/`: both are public.

**Index:**
- A re-measured figure is changed in its prose too (2026-12-11: Zahav's tile and review said "1 in 9" for October while the description still said "one visit in thirteen"): search the old value as digits and as words; a monthly roll is for the same instrument a month later, a figure the owner confirmed with a client or one tied to an `evidence` picture waits for his word; review photos are black-and-white files, not a CSS filter (Scott's was the one color file).
- Adding a piece to a case study means opening the live site beside it first (Sha Design Studio, 2026-12-11: the brand book boards were the ask, and the text still called the animated site calm, the long shot showed a placeholder review the client had removed, and Lighthouse SEO had gone 100 to 92 on a `robots.txt` line Cloudflare adds): stale pictures, text and scores are redone in the same pass and published as measured; boards come from the book's PDF by `pdftoppm -r 120`, without pages carrying other people's photos, logos, a portrait or a personal email; a parallax grid is shot in one tall frame, never stitched from slices.
- The cursor has ONE look over anything clickable, solid lavender with dark words, and it locks onto its target (owner, 2026-12-11, four rounds: "make it consistent. I love the bolder cursor ... across the entire app", then "when hovering a link with another link nearby, its unclear what are we markering"): `describe(el)` in `CursorComponent.js` gives rest (25px white, stretches along its travel), hover (a lavender highlight the exact size of a link or control with no word, one line of a wrapped link, blended so its text reads dark), label (`data-cursor="View"`: a lavender word disc held inside its card, row or media), text (caret bar), away; a cursor that floats on the pointer is tested over the tightest link list on the site; no border wrap, hollow ring, chip or component-drawn cursor comes back without the owner; a new hover idea is a word on the disc; a `quickTo` setter after a `gsap.set` takes the start as its second value; headless checks end states after scrolling the page through, a person judges the motion.
- A component with its own class names imports its own stylesheet (2026-12-11): `ZoomLightbox` lost its styles to the June dead-file sweep and for six months a click on a case-study image locked the scroll and showed nothing; styles are `zoomLightbox.scss`, imported by the component, which renders into `<body>`; a control that opens something is clicked in the check.
- A case study is two halves from 1024px (owner, 2026-12-11, from odama.io's work page): a sticky left panel (head plus Overview, Scope, Results, Outcome as tabs; the open pane scrolls, the head never does) and the media stack on the right, each piece `data-shot` for the "03 / 18" counter; under 1024px both wrappers are `display: contents` and the order is head, live site, text, media, every pane shown; panes are hidden by CSS, never the `hidden` attribute; nothing that must be read is cropped (hero still 1150 / 1000, a `longVideo` tile 2:1); never declare a component inside a render (it rebuilt every tile on each tab click and froze the counter).
- A case study's head is the back link, title block, a hashtag list and its live links (owner, 2026-12-09): no service link in the top bar (it closes the page under the call, fix 7 kept), `services` as plain `#Label` text with no pill or "+N more", no "Next:" button in the hero (the closing band has it), demo buttons say "live demo", a WordPress.org theme links its listing.
- Unhurried's home is `https://unhurried.skin` (owner, 2026-11-27: the studio pages and the theme's site sent him round in a loop): `/unhurried/` 301s to it and `/unhurried-pro/` to `/pro/`, `/unhurried/guide/` to `unhurried.skin/wordpress/guide/` (2026-11-28); exact paths only in `netlify.toml`, never a splat, because `/unhurried-pro/thanks/`, `/unhurried-pro/download` and `/unhurried-pro/update.json` must keep answering here; the studio keeps the case study (its own work); nothing on this site links the redirected addresses (`tests/links.test.mjs`).
- A card that opens through a stretched link carries its cursor word on that link (`data-cursor="View"`; `WRAP_BOX` is gone since 2026-12-11), and a second link inside it sits above the stretched one (`position: relative; z-index: 1`) (owner, 2026-11-27: the hover "is not applying" on `/shop`; the wrap measured the small button, let go because the pointer was outside it, and never came back); a `/shop` theme card carries `demo: { label, url }`, a link to the theme running on a real site.
- A case study names its version and ships; the pages that sell or install wait for the release (owner, 2026-11-27: "your job is to update my agency website", after the whole Unhurried pass was parked on a branch): the case study on `main` labels its figures "version 1.2" and links only what answers that day (the demos, not `unhurried.skin`); `/shop`, the theme pages, the sales page and the launch post waited in the local tag `held-unhurried-1.2.1-pages` (not a branch: `main` is the only branch, owner 2026-11-27) until `.audit/open-tickets.md` UNHURRIED-1.2 held, and were merged by hand on 2026-11-28 because `main` had moved past the tag in `/shop` and the post links; boards that are not a brand identity take `brandKitLabel` ("Inside the theme"), a dated count is re-read the day it ships, and a metric value over about five characters wraps in its tile ("20 of 20" did; "100%" fits).
- A product fact on the site (a theme's pattern count, looks, minimum WordPress, refund terms) is read from the version the public gets that day and changed in every place that states it (2026-11-25: `/shop` said five style variations, the case study 3 and "27 patterns" beside its own 36, and "Submitted to WordPress.org" six weeks after approval; the live 1.1.1 has 36 patterns and 20 looks); a static page under `public/` carries the beacon, a title of 60 and a description of 160, guarded by `tests/static-pages.test.mjs`; an agent's drafted patch is checked against this file's rules before it is applied.
- A border never crowds text (owner, 2026-11-18): a focus ring stands `$ring-gap` (6px) off a row, a standalone text link or an underline field, `$ring-gap-inline` (3px) off a link in a sentence (baseline and list in `app.scss`); a ring inside a clipping card or scroller is drawn inside or given padded room; check with `node scripts/ring-audit.mjs <url> [WxH|phone]`, which presses Tab for real (a scripted `focus()` shows no `:focus-visible` in headless Chrome).
- The Case Studies menu (header dropdown and phone accordion) is five picked projects in the owner's order, then "See all N case studies" (2026-11-18): `MENU_PROJECT_SLUGS` / `MENU_PROJECT_LINKS` in `navigation.js`; a slug missing from `projects.json` throws at build; the footer still reads `PROJECT_LINKS`.
- A page head is an eyebrow and an ALL-CAPS h1, nothing under it (owner, 2026-11-18, picked from a rendered pair): `page-title` in `_page-head.scss` (Inter 800, uppercase, no ch cap, line-height 1) on every page h1 but the blog and home; service heroes and case studies keep the line under theirs and take the caps; About's section h2s use `section-title`; a link that lived in a head moves down the page, it does not vanish (`/services` to prices, a pricing page to its service page); a `@use` stylesheet takes the partial as `@use '../page-head' as ph`.
- The home wordmark over the case studies is sized against the preview beside it (`clamp(320px, calc(71vw - 200px), 1100px)`, 1.5x since 2026-11-18, owner: "very mild and small"); its two letter sizes are the word break, one size read "C A S ES T U D I E S"; the index intro is the "All case studies" link alone (owner: no "Selected work, 14 projects"); the walker has equal air over and under it; shoot the wordmark at rest by dispatching `mousemove` at a far corner first.
- A new service is ten places, not one (fifth service, Content & Social Media, 2026-11-18): `services.json`, `pricingData.json`, `servicePages.json`, a static route record, a sitemap line, a poster in `ServicePoster.js`, a board in `PackageBoard.js`, a thumb in `Services.js` `DECK`, `servicePages` on the projects the owner names as its proof, and the page itself from the `worlds/` kit; a count that does not fill the grid becomes the pattern: `/services` and `/pricing` are a brick, two wide cards over three (owner picked it from four rendered layouts after three over two "lost its charm" and five in a row looked "like a mistake"; shapes come from `svi-card--wide` / `--lead` in `ServiceIndexPage.js`, flat cards from 1360px); a second "looks off" on a layout gets rendered options, not a third guess; read a screenshot's scale from a known element; mock against a served build, not a second dev server beside the owner's; prices the owner has not confirmed stay on a branch; judge an entrance from one headless Chrome at a time.
- A client's line on a service page has the client's face (owner, 2026-11-15): `Bubbles.js` `face()` reads `/images/faces/<name>-112.webp`, a grayscale square cut by `scripts/cut-review-faces.py` from the review's `image`, the head 66% of the circle and centered so no circle cuts a head (`check:media` requires the file), shown as a 56px circle outside the card at its tail, like a message thread (`li` = row, `.bw-bubble__card` = bubble, colors via `--bw-bubble` / `--bw-bubble-ink`); the bubble scatter runs only from 1180px up (it overlapped below that on the live site), a two-column grid under it.
- A pinned stage never shows an empty frame (owner, 2026-11-15: the reference "is 10 times more powerful"): `ProcessStage` fades nothing on all four worlds; the next plate grows out of the last by clip-path (`fromTo` with both strings), the field is a `tl.set` cut, cards leave by their edge, stickers drift; scroll runs each demo (`scrub` in `tryHint.js`: resting values read when a sweep starts, snapping handles and action buttons left alone, a touch owns a frame only if it lifts without scrolling); every track reads its rest as the frame leaves rest and a one-on button list is a pick (Safari, 2026-11-16); stacked demos keep their height while scrubbed; each stage has a lead (`StageLead`) and each page a row of real case studies (`ClientRow`); check with `scripts/probe-stage.mjs`.
- A page's URL is the word its link uses and no internal link goes through a redirect: Reviews lives at `/reviews` (`/testimonials` 301s there), and `tests/links.test.mjs` fails on any built link to a redirect source or a slash URL (2026-11-13).
- Agents read every page as Markdown from the same URL (`Accept: text/markdown`, edge function `markdown.js`, .md files from `generate-markdown.mjs` at postbuild), a missing page answers 404 in Markdown, `llms.txt` opens with "When to use", the first heading on every page is the `h1` (is-agentic scan, 2026-11-13).
- A client report on a service page is rebuilt as live text, names the client and never redraws Google's logos; a clip-path wipe on wrapping text needs `inline-block` or it clips to the first line (`seoWorld/ReportProof.js`, 2026-11-12; the case study carries the screenshot itself as `evidence`).
- A figure shown away from its case study names the build and date it measured (owner, 2026-11-11: Prodani's review keeps −74%, labeled "after the first rebuild", measured August 2026, and names the case study's −68% for the October relaunch); re-measuring a case study means checking `testimonials.json` `metric` the same day.
- The call's label and length live once in `src/data/cta.js` (owner, 2026-11-11: "Book a free discovery call", 30 minutes; sentences read `BOOK_CALL_LENGTH` / `BOOK_CALL_KIND`, the footer band uses the label too); the header's right column is `minmax(max-content, 1fr)` with a `nowrap` button so the bar stays 78px (it was 125px at 1024), and a label change is measured on every calendar link at six widths against live.
- A flex row with a fixed-width group stacks before it squeezes its neighbor (home reviews stack under 1200px: the progress marks crushed the name to zero width from 769px), and a board's example label carries soft hyphens (`\u00AD`) in any word wider than a phone column, since `hyphens: auto` skipped capitalized client names (2026-11-10).
- A tap-size rule is gated by `(hover: none) and (pointer: coarse)`, never only by width (simulator re-run, 2026-11-10: an iPad got 21px hero links, 33px banner buttons, 30px blog rows); a link in a sentence grows by inline `padding-block`, a fixed-size control by an invisible `::after`; the simulator's tree reports text rectangles, so measure real boxes in headless Chrome and check `elementFromPoint` at each target's center.
- Prices are starting points (owner, 2026-11-10): every package head prints "from $X", nothing on the site says "fixed price", and no quote term is promised that the owner has not stated; a board section's `note` says what comes after (year two on a care plan from the data's lowest Care price, at-cost domain range, store and server fees checked at their source that day); the brand page shows three real client marks from `clientLogo`, worded from each project's `services` (`brandWorld/ClientMarks.js`).
- The cookie banner publishes `--consent-h` on `<html>` and the hero's proof line and the footer's legal row step clear of it (UX audit round 2, 2026-11-10); GSAP writes `translate: none` inline on what it transforms, so move such an element by a layout property; the home hero entrance is translate only, never `autoAlpha`.
- A long package board keeps a sticky strip of package names (`.pb__stick`, `aria-hidden`, header offsets 77px / 65px), phones get each package's "for" line above the board and the four "from" prices as one list on `/pricing`; the pricing outro says the call is free and opens a new tab (UX audit round 2, 2026-11-10).
- Service pages (UX audit round 2, 2026-11-10): `tryHint` sets a frame's live regions to `aria-live="off"` for a run and runs each frame once; `Bubbles` takes `service` and links each voice to its case study; the closing pill is `<BookCallCta>`, the price link a button; the stage prints "01 / 05".
- The journal keeps topic and list page in the URL (`?topic=&page=`, applied after mount) and `ScrollToTop` restores the saved position on Back instead of scrolling to 0; an article shows a byline under the lede and ends with its category's service and up to three same-category posts (UX audit round 2, 2026-11-10).
- Measuring terms get a plain-word gloss from `src/data/metricGloss.js` (a definition, never a new claim) on case studies, `/projects` cards and `/about`; a case study's kicker is its `type`, its `indexMetric` sits under the lede, its "Services" links use `servicePath()`, and it closes with the client's line, the call and the next case study (UX audit round 2, 2026-11-10).
- `/shop` cards open as a whole and an item alone on its row fills it (a lone item, or the last of an odd count: three themes since 2026-11-27, the third a "Coming soon" card for Shopify); `/testimonials` on phones shows pull quote first with "Read the full review" and an ask after the third; `/contact` leads with "Prefer to talk? The call is free." and a 44px booking button (UX audit round 2, 2026-11-10).
- UX audit small fixes (2026-11-10): `BookCallCta` carries an `sr-only` new-tab note; blog lists are `list-style: disc`; a `link` block's arrow points right; phones get an "All N articles" jump (scroll with `behavior: 'instant'`), two-line list titles and 44px pager buttons; the consent control is `role="checkbox"`.
- A "from" price prints its period and never mixes one-time with monthly (`src/data/fromPrice.js`; SEO read "from $3,000", its monthly retainer); home cards and `/services` lead to a price; each package head has a "Start" link, `/contact?service=&package=`, which the form resolves against `pricingData.json` and posts as `project_type` (UX audit, 2026-11-10).
- Anything that advances on its own ships with the shared `.carousel-pause` button, a hover-and-focus hold and a reduced-motion stop; carousel dots are 24px buttons with the mark drawn inside (UX audit, 2026-11-10: home reviews, `RotatingProof`, `/testimonials`; names there switch on click, not hover).
- Phone navigation (UX audit, 2026-11-10): hero links are 44px boxes in one row of four (Pricing in, Shop `wideOnly`); the open menu takes focus, makes `<main>` and `<footer>` inert, hands focus back to the Menu button, keeps closed submenus `inert` and marks the current page with `aria-current`; an accordion row is a link plus a chevron button, never a link inside a button; "Skip to content" is the first Tab stop.
- A list entrance is a CSS keyframe on visible HTML, never motion/react variants (UX audit P0, 2026-11-10): `initial="hidden"` server-rendered `opacity:0` on the `/services` and `/pricing` cards, and with Reduce Motion on nothing brought them back; `grep -c 'opacity:0' build/services.html build/pricing.html` stays 0.
- The contact form names every problem on one submit, keeps its sent or failed message on screen (no timeout) and its spam trap is `hp_ref`, never a name autofill knows (UX audit, 2026-11-10): `company` could silently drop a real lead; a filled trap that reads as a person is delivered flagged.
- A closed off-canvas panel is `inert`, not only `aria-hidden` (design test, 2026-11-05): Tab reached 32 hidden mobile-menu links and slid the panel half on screen.
- A rebrand refresh measures against a before that has rotted, and records the scroll as a person scrolls (Prodani Macro Bold, 2026-11-20): the note says what the before side lost (Prodani's hero video file, 7.01MB on 14 Oct); a five-run night timing median is not a claim, weight/requests/DOM/layout shift are; `record-scroll.mjs` pauses `HOLD` ms when a one-panel-per-gesture section stops the page; a pinned page's still is shot at the real viewport; a silent reel sets `motion.silent` (no sound button).
- A client redesign reshoots every image the project record names (hero, long band + 700w, preview + 600w), not only the comparison pairs (Prodani, 2026-11-03).
- Every service-page frame shows itself (owner, 2026-11-01: "an initial movement should happen in front of the user's eyes"; a pulse read as nothing moving): `worlds/tryHint.js` works a frame's real controls through React, capped at 5 s (WCAG 2.2.2), then resets; a real press, key or focus stops that frame for good. A new control type gets a step in `stepsFor`. Pinned states are driven by `ProcessStage` scroll progress.
- Every public page carries the visit beacon, static ones included (2026-10-30): `/unhurried-pro/` had no script tag for five weeks, so its traffic was unknowable; a static page under `public/` loads `/unhurried-pro/visit.js` (the app's `visitLog.js` as plain JS, `utm_*` keys only) before `</body>`. A ticket that waits on a third party names a URL to poll: WordPress.org approved Unhurried on 10-09 and the launch checklist sat three weeks.
- A hero's largest text never fades in from `opacity: 0` (SEO audit, 2026-10-27): Chrome skips invisible paints, so the fade held the service worlds' mobile LCP back 1-3s; `__title` and `__lede` rise with `wh-rise-solid` (translate only). Real Google data (Search Console, GA4, PageSpeed) runs through the `claude-seo` plugin; report in `.audit/seo-audit-2026-10-27.md`.
- Each outline hero has its own composition on the shared engine (owner, 2026-10-27: "all three services, hero, looking pretty much the same"): Web keeps the devices, AI is a flow canvas, SEO a magnifying glass over a results page; strokes are `--kh-frm` / `--kh-line` (4 / 3 viewBox units wide, 6 / 4 on phones), and a switch fades the old kind's words before the new ones draw.
- The SEO world teaches search (owner, 2026-10-27: "lets do the SEO & AI search service page"): the hero runs five ways to be found (web result, map, rich result, AI answer, ad) on the shared kinds engine, the stage is five lessons in the same order (`seoWorld/lessons.js`: Crawl, Local, Rich results, Quoted, Cost per lead) built on Google's published rules or arithmetic; shared retrieval and lesson controls live in `worlds/retrieve.js` and `worlds/lessonUi.js`; a source the fetch cannot read stays off the page.
- The AI world teaches automation (owner, 2026-10-27: "match the content ... the same way"): the hero runs five kinds (workflow, follow-ups, AI step, assistant, agent) on the Web hero's shared engine (`worlds/useKindsHero.js`, `worlds/kindsParts.js`, `@include kinds-hero` in `_kindsHero.scss`; never copy a world's hero, lift it), the stage is five lessons (`aiWorld/lessons.js`: Payback, Grounding, Handoff, Retries, Privacy) whose every figure is arithmetic or measured live (a seeded PRNG keeps server and client equal); probe hydration one page at a time.
- A one-screen hero runs under iPhone Safari's glass bar (owner, 2026-10-27: "I can see the next session on the bottom"): `100svh` stops at the bar's top edge and the page shows through the glass, so a first-screen hero adds `var(--bar-tail)` (app.scss: `100lvh - 100svh`, at least 7rem on iOS) to its height and bottom padding; its content stays inside `100svh`. Headless Chrome never shows it (`lvh` = `svh`).
- The Web world teaches the build (owner, 2026-10-26: "full focus on 'web development'"): the hero runs the five kinds of build (landing page, website, store, web app, mobile app) on four screens and draws each in line by line (`KindsHero.js`, paths with `pathLength`, never `rect`); the stage is five lessons with live, measured demos (`webWorld/lessons.js`: Speed on Lighthouse's profiles, Layout, Stability scored like Chrome, Response timed on the device, Access); `scheduler.yield()` starves the paint, so yield to work with `setTimeout(0)` after one paint; a CLS demo frame is phone-shaped. Its hero is one screen at every size (owner, 2026-10-27: "100VG in both mobile and desktop"): `100svh` minus the header's measured height, no floor; on short screens the log lines, kicker and lede step out before the drawing does.
- A full iPhone test runs every route through a probe served over the tailnet (errors, failed requests, overflow, broken media, h1, fonts; `?y=N` scrolls), then scroll-through screenshots of one page per template (2026-10-26). WebKit traps found: `height: 100%` inside an `aspect-ratio` flex item is zero (use `height: auto`); per-letter inline-block spans break words mid-word (wrap each word in a no-wrap span); `env(safe-area-inset-top)` is 0 in a Safari tab and the blurred copy under the clock is Safari's own, not ours. Phones: fields at 16px on coarse pointers, a sideways scroller gets a swipe cue, a `min-width` floor must not push a %-placed piece off-screen, a three.js canvas mounts only after `hasWebGL()`.
- Phone passes run in the iOS Simulator on the owner's M3 MacBook over SSH (2026-10-25): Xcode 27 has no Simulator.app, so `xcrun simctl` boots, opens URLs (text fragments to navigate; no taps), screenshots; a dashed box that must show on iPhone is painted with gradients, since iOS Safari dropped the sides of a dashed border/outline Chrome drew.
- The brand world teaches, it does not show made-up clients (owner, 2026-10-25: "We are authority ... talk about logo in general, fonts in general"): the hero runs the five kinds of logo for "Your brand" (`BrandHero.js`, marks in `marks.js`), the stage is five lessons with demos (`lessons.js`: Logo, Type = `TypeTester.js` as a `full` state, Color with live WCAG contrast, Rhythm, Composition; `tool` states step away from their card); the Portland concepts, their videos and `public/brand-world/` are deleted; the collage and its code are deleted, `.bw-cta` is the heroes' button. A rAF loop that drives a React-controlled input must feed its values back into the render (React re-asserts `value` on every render) and edit label text through `firstChild.nodeValue`, never `textContent`. `cqw` on an element resolves against the container ABOVE it, so size a container's children, never the container; captures that need WebGL run headless with `--use-angle=swiftshader`.
- US spelling ONLY, pixels included (owner, 2026-10-25): the 10-22 check read only visible page text, so "licence" shipped on three share images, "colour" on four brand boards and an alt, "normalise" in a case study and a diagram; `check:us` now also reads attributes, JSON-LD, source comments and file names, and `check:us:images` OCRs every image and video. A client's own screenshot is reported, not edited.
- Every blog post ships a cover (2026-10-25): Beau's instructions said "Leave `coverImage` empty", so its 10-15 and 10-22 posts wore the category plate; `add-post.mjs` now refuses a post without a cover file and `imageAlt`, `check:media` fails the build on one, and every cover is a 1600x900 WebP (all 23 JPGs converted the same day, 4.6 MB to 2.5 MB; Beau pulls them already cropped from the Unsplash CDN: `?w=1600&h=900&fit=crop&fm=webp&q=80`).
- A service slug is its title, kebab-cased, and the same string is its pricing id (owner, 2026-10-25): `graphic-design-brand-identity`, `web-development-mobile-apps`, `ai-automation`, `seo-ai-search`; no slug→id tables (one drifted and hid the brand package board for three days); a rename 301s both sides, no chains.
- A control demo in a 4:3 deliverables tile grows, never clips (2026-10-25): `.bw-grid__demo--tool` is `overflow: visible` and its child `min-height: 100%` (a 100% height pins it to the ratio); at 1024 every HTML demo on the outline worlds had cut off its own controls.
- All four services have a world (2026-10-24): brand (flat plates), AI, Web and SEO (outline worlds); since 2026-10-25 all four run hero, pinned process, deliverables, bubbles, close, and every hero uses the `world-hero` frame. An outline world's root is `bw bw--outline bw--<world>`; `_worldOutline.scss` holds the shared language and demo controls, `_worldHero.scss` the hero frame as `@include world-hero`; a world file keeps only its first stage field, its bubbles field, its hero parts and its own demos. Create a new Sass partial before the `@import` that names it: Vite's Sass compiler caches the miss until `touch vite.config.js` restarts it.
- Text never sits where a drawing can run under it (AI world, 2026-10-24: "some elements hovering text, impossible to read"): hero captions live in line-free zones of the viewBox with a halo, process cards are filled and the art steps 6% away; outlines are 2px, strokes hero 8/5 (the kinds heroes 4/3 since 2026-10-27) and tiles 4.5/4 viewBox units, no glow; the AI world wears the full studio palette (orange, mint, blue, pink, lavender), the hero's workbench uses orange as its only accent on cream and black (owner picked it from four rendered palettes; show options as images when color feedback repeats).
- The AI world's hero is the workbench (`WorkbenchHero.js`, 2026-10-23): 100svh minus the 78px header on 1024+, live (auto-runs jobs while on screen, Pause stops it) and reacting (pointer, hover, clicks); the scroll collage is gone from the site (2026-10-25). Entrances use `animation-fill-mode: backwards` so hover dimming still applies; CSS owns colors, GSAP only transforms.
- Every deploy broke every open tab (2026-10-23): vite-react-ssg's loader manifest is named by a random per-build hash baked into the HTML, so the first in-app click from a pre-deploy tab fetched a missing JSON and died; `scripts/pin-ssg-hash.mjs` (postbuild) pins the hash to `latest`, and `RouteError.js` is the router `errorElement` that reloads a stale tab once.
- A service world is built from the shared kit in `src/components/worlds/` (four worlds: brand, AI, Web, SEO), each world is its own static route record ahead of the `services/:serviceSlug` redirect, and a service card lands on its world via `servicePath()`; card titles sit on a reserved notebook row; `/services` is the services index (the only dropdown) and `/pricing` the pricing index (a plain link), and a world and its pricing page link each other (owner, 2026-10-22).
- No highlighter plates on headings (a phrase on a coloured rounded box): it is a client's style, not the studio's (owner, 2026-10-22).
- Read a reference site's own data (widget JSON, `__NEXT_DATA__`) before its pixels: the recording shows the result, the data shows the mechanism; and serve a static build with clean URLs when probing, or the `.html` becomes a route param (baseline 59 HTML files, 2026-10-22).
- GA4 counts only visitors who accept the banner, so the site keeps its own cookie-free visit log: `src/analytics/visitLog.js` beacons every route view to `/api/visit` (`netlify/functions/visit.mjs`), Blobs store `site-visits`, read with `npm run visits --…
- A site whose design is scroll motion gets a recorded scroll (`longVideo`), because a full-page screenshot of a pinned section is a blank stretch.
- A case-study refresh re-measures BOTH sides on the same day, and a full-page capture scrolls the page through first.
- One topic, one post; one label, one category; a rewrite carries an `updated` date.
- An image ships at the size it is shown: team photos are 144px squares for a 72px box, and the case-study band has a 700w sibling (`long-700.webp`) in a `srcset`; `scripts/check-media.mjs` (prebuild) fails the build when any referenced or derived media file…
- Each service has a cost guide on the journal, and its pricing page links it (`costGuide: { slug, label }` per service in `pricingData.json`, rendered in `PricingGuide`'s outro).
- `public/sitemap.xml` and `public/llms.txt` are both generated on prebuild from the data files, and the sitemap's `lastmod` is per page.
- Phones read at 16px and tap at 44px: `body` keeps the browser's 16px at every width, reading paragraphs carry a 1rem phone floor, menu/footer/consent targets are 44px on touch, and a pricing board's cells never drop under 12px (micro-labels 10px).
- Titles stay at or under 60 characters and descriptions at or under 160, on every built page; the rules live once in `src/utils/seoText.js` (`brandTitle`, `clampAtWord`, `TITLE_MAX`, `DESC_MAX`), shared by the pages and `scripts/add-post.mjs`.
- Every page-level JSON-LD node points at the site's entities by `@id` (`src/utils/schemaIds.js`): `publisher`, `provider` and `creator` are `{"@id": "…/#org"}`, a blog author on the team is a Person with `@id` `…/#<name-slug>` and `url` `/about`, and…
- Every blog post carries one service link and one case-study link in its text, and every case study links the service pages it was sold under: `servicePages` in `projects.json` (slugs from `services.json`), rendered in the case page's top bar beside "All…
- Unsourced claims, second sweep (fix 6, 2026-10-09): a Lighthouse number is labelled Lighthouse, never "Google score", and a source you cannot read in the fetched HTML is not a source you can cite.
- Under React 19 a Suspense boundary around the route Outlet turns every SSG page into a hidden-body page: `<main>` ships the fallback, the content sits in `<div hidden id="S:0">` after the footer, and an inline `$RC` script moves it into place.
- Blog paragraphs and list items carry inline links as `[label](url)` (`src/components/blog/inlineLinks.js`); the url is root-absolute or https, anything else is left as literal text and `add-post.mjs` rejects it.
- Case-study media tiles render in the static HTML and only drop out on image error (`useImageFailed` in `CaseStudyPage.js`); they never wait for a client-side preload.
- Hashed `/assets/*` are cached for a year (`netlify.toml`, `immutable`); everything else keeps Netlify's `max-age=0, must-revalidate`.
- Contact forms post to `/api/contact` (`netlify/functions/contact.mjs`), never to EmailJS from the browser: only a server sees the sender's real IP.
- A "build unchanged" gate must normalise what the build randomises, and a dead-code sweep must follow the orphans one hop out.
- Vite 8 + React 19 (2026-10-07): three traps, none of which fails loudly.
- Serve local builds for Chrome probes on a port Chrome allows: 5060/5061 (SIP), 6000, 6665-6669 and others are on its unsafe-port list.
- The blog has a second committer: `.github/workflows/scheduled-posts.yml` pushes straight to `main` as `scs-scheduler` every day at 14:00 UTC, so fetch and rebase before touching `posts.json`, and a scheduled post with an empty `coverImage` ships the…
- On an iPhone the page's html/body background IS the phone's chrome, and three mobile-only defects hid behind desktop testing.
- zsh does not word-split an unquoted `$VAR`, so ffmpeg flags kept in a string variable arrive as ONE argument.
- A container that is `aria-hidden` hides every real link a caller later puts inside it.
- Capturing a live client site for a preview: phones need a real phone user agent, late widgets need injected CSS, and a full-page screenshot lies about the footer.
- Every number on /about is read from projects.json, never typed.
- A stock component with a per-frame loop gets the house changes before it ships: iso layout effect, visibility gate, local SCSS.
- No component draws its own cursor (2026-12-11): it sets `data-cursor` and the site cursor shows the word (the reviews carousel's `Prev` / `Next`).
- In a Perl `s///` replacement, `$1{...}` is a HASH lookup, not "group 1 then a brace" — write `${1}{" "}`.
- To animate an element whose `transform` another system already writes, use the CSS individual properties (`scale`, `translate`, `rotate`) plus `opacity` — they compose with `transform` instead of replacing it.
- When GSAP claims a CSS-centred transform, claim the centring too: `xPercent: -50`, not 0.
- An entrance for first-screen content on an SSG route is a CSS keyframe from first paint, not a JS reveal — and "the animations don't run" usually means everything was already in view.
- Blog posts carry the same sourcing law as case-study metrics: an industry statistic with no source gets deleted, not softened.
- `python3 scripts/ai-writing-scan.py` after a build is a standing check for new copy
- Titled cards rendered under a page `<h1>` must not skip heading levels.
- No em dashes in anything that renders — owner rule, 2026-09-02, swept to zero.
- [historical] A remainder-1 home grid promoted the OLDEST project to a double-size finale — the spotlight slot is whatever sits LAST in `projects.json`.
- A client logo for the marquee is cut by `scripts/cut-client-logos.py`, not hand-exported — a hand-made one shipped as the only opaque asset in the set.
- Lighthouse splits `--chrome-flags` on whitespace, so a flag whose VALUE contains a space silently never reaches Chrome.
- A case study's capture viewport is an editorial choice and must not flatter the rebuild.
- No page h1 uses the display face since 2026-09-26 (owner: "I love this header, let's normalise the rest"); every page hero is the `_page-head.scss` pattern. Since 2026-10-23 that title is Inter 800 (owner: "not bold enough, the hierarchy is not there"); the worlds' collage title matches it.
- Dead-code sweeps: prove death, then prove the removal changed nothing.
- A `! grep -q` sweep that flags ~100% positives is a broken sweep, not a dead codebase.
- A licensed component does NOT license the assets it references — verify font/asset provenance separately.
- A third-party/non-critical resource loaded in the LCP window can gate LCP even when the LCP element itself isn't blocked — defer it past LCP.
- `React.lazy` code-splits but does NOT defer — rendering the lazy component fires the import at hydration.
- Animation loops: batch reads-then-writes, gate by visibility+input, stop on convergence.
- Headless verification: `scrollIntoView` is a silent no-op under `scroll-behavior: smooth`
- Fonts: self-host, latin-subset woff2, `font-display: swap`, preload ONLY the hero face.
- [historical] typed.js / cycling-text slots need a reserved width (ch units for monospace) or they shift layout once content paints early enough to be measured.
- `netlify deploy` BUILDS by default (CLI v17+) and injects the site's env vars — drafts are faithful to prod, and your local `build/` gets overwritten by that env-injected build.
- Verify a library's integration story in `node_modules`, not from training data.
- vite-react-ssg injects jsdom globals before rendering — a build that doesn't crash is NOT proof of SSR-safety.
- CJS deps imported with named ESM imports must be in `ssr.noExternal`.
- Never render CSS as a JSX text child of `<style>` — use `dangerouslySetInnerHTML`.
- No browser globals at module scope or in first-paint render paths — SSG renders in Node.
- Route-variable head tags live ONLY in `src/components/util/Seo.js` — never in `index.html`.
- `public/sitemap.xml` is generated — never hand-edit.
- One `h1` per page; reusable sections take a `headingTag` prop.
- [historical] When a breakpoint changes a component's layout mode, re-place its absolutely-positioned decorations.
- Every text section caps at `$max-width` (1200px, `_variables.scss`), centered.
- ScrollTrigger `once:true` + already-past start: do NOT assume whether `onEnter` fires at creation — instrument and count.
- [historical] A scroll reveal must never be able to leave content invisible.
- `repos` on a project is a PUBLIC-visibility claim — a private repo renders a 404 to visitors while looking perfect to you.
- Before making any repo public, audit it for CLIENT-CONFIDENTIAL data, not just credentials — and audit the full history, since going public exposes every commit, not HEAD.
- Data-driven tiles render conditionally — never ship an empty placeholder box.
- Vite does NOT rewrite `url()` asset refs pulled in through a Sass `@import`.
- Verify UI rendering with real pixels, not computed styles.
- Two live GSAP tweens on the same property of the same target: the one created LAST wins every frame, silently.
- A bare `1fr` grid track is `minmax(auto, 1fr)` — its floor is the column's min-content, so a multi-column grid of text overflows its container the moment one cell's longest word or label is wider than its share.
- A CSS percentage transform poisons GSAP `xPercent` tweens — `gsap.set({x: 0, xPercent: …})` when taking over a CSS-positioned element.
- On a mixed light/dark SPA, a page that fades in must sit on a backdrop matching its own theme.
- Overlapping/colliding letters that CSS can't fix = bad glyph ADVANCES in the font, not a CSS bug.
- `security.txt` (`public/.well-known/security.txt`, RFC 9116) has an `Expires` date that MUST be bumped before it passes — a past `Expires` invalidates the whole file (scanners reject it).
- SCSS `$variables` don't cross `@use` module scope — export shared tokens as `:root` custom properties.
- The CSS-percentage-transform poison strikes on the FIRST new-axis tween, even years after the original code shipped.
- motion/react's `initial="hidden"` is SERVER-RENDERED — whileInView entrances bake `opacity:0` into SSG HTML.
- [historical] typed.js is PINNED to 2.x (MIT) — v3.0 relicensed to GPL-3.0 with paid commercial tiers.
- An occluded automation window freezes CSS transitions AND the GSAP ticker — only END states are verifiable agent-side.
- motion/react `whileInView` with a `viewport.amount` threshold STRANDS tall sections that can't clear the threshold on load — the taller the section, the more absolute scroll must be in view.
- Every package imported at runtime must be declared in `dependencies` — transitive hoisting is not a declaration.
- Chunk placement is a per-build property — verify it on the FINAL artifact, never the instrumented one, and treat entry-chunk pinning as load-bearing.
- Enumerate affected surfaces by COMPONENT, then map to paths — a path census undercounts when one component serves several routes.
- CLS culprit rows are attributions, not independent components.
- Asset-hash comparison is a SAME-ENVIRONMENT method — scope it or it silently loses its meaning.
- Adding a project to `projects.json` has three unwritten constraints — check all three, because none of them fails loudly.
- Case-study prose has a house density — measure the new page against the existing ones before shipping it, don't eyeball it.
- Route-count verification: count emitted files (`find build -name '*.html' | wc -l`), never grep the build log
- A new project `type` must be added to `src/data/projectGroups.js` `GROUPS` (one definition for the home index AND `/projects`, since the 2026-09-27 redesign), or both grow a lone fourth "More work" column.
- A case-study `metric` is a published claim about a client's business — every one needs a source you can point at, and "it was already on the site" is not one.
- CSS transitions must not cover properties GSAP writes per-frame — the transform-owner rule extends to width/height/any prop.
- `usePageHeaderReveal` may be called ONCE per page — its first-load detection lives in MODULE-level latches, so a second call on the same page silently inverts the behaviour it exists to provide.
- Web video for the site is encoded LIMITED-range BT.709 yuv420p, and playback is verified in a real browser by frame count, never by ffmpeg.
- Chrome will not lay out a window narrower than ~500px, so a 390px `--window-size` screenshot (headless) or MCP `resize_window` is a 500px layout cropped to 390, and every paragraph "overflows" by 110px.
- On the home route the header is `display:none` while `#hero` intersects the viewport and comes back `position: fixed` once the hero has scrolled past; the hero is a plain `100svh`.
- Third trigger for the CSS-percentage-transform poison: a `gsap.set` that runs while the element is `display:none`.
- Headless Chrome verifies END STATES and scroll-position scrubs; it cannot verify tween TIMING, and neither can the visible automation tab.
- A safety net timed from MOUNT pre-empts every scroll reveal below a hero that holds the visitor; nets are viewport-aware now (`src/animation/armSafetyNet.js`).
- Services are 5 since 2026-11-18 (owner added Content & Social Media): Design, Code, AI, Growth, Content. A merged service keeps ONE slug and the retired slugs 301 to it in `netlify.toml`.
- `Squares` (the interactive grid canvas) runs its drift loop only while on screen, and each instance is a full-canvas stroke per frame.
- A transform that moves content toward a clipping edge needs padding equal to its travel.
- The services block is a pinned horizontal pan on desktop only, and the pin, the row layout and the end card share ONE gate: `(min-width: 1024px) and (prefers-reduced-motion: no-preference)`, in both Services.js (`gsap.matchMedia`) and services.scss.
- Live service posters (`src/components/servicePoster/`, 2026-09-11): the SSR SVG IS the poster, and runtime only ever animates away from it.
- A pricing page with tile art compares its packages on ONE board (`src/components/pricing/PackageBoard.js`): rows are deliverables (thumbnail + name), columns are packages, terra dots form a staircase.
- `/projects` is the home index grown into a page (2026-09-27, owner: "re-design and update"): typed groups from `projectGroups.js`, numbered rows with ONE measured figure each, a sticky stage with the real site preview on the right, thumbnails per row on…
- `/testimonials` is one voice at a time (2026-09-27): a stage (pull-quote large, the person, the full review at reading size, the client's site shot and a sourced figure where the review has a case study) and a name list that switches it.
- THIS FILE AND `.audit/
- A repo whose application source is 100% clean can still be unpublishable — `git log -p` includes commit MESSAGES, and docs are where the attack surface actually lives.
- `rsync`/`scp` do NOT honour `.gitignore` — pulling a source tree off a server drags the live `.env` with it.
- Studio social profiles live ONLY in `src/data/social.js`; the `sameAs` mirror in `index.html` is guarded by `npm run check:sameas` on prebuild.
- Nav/service link lists live ONLY in `src/data/navigation.js` — a component-local copy WILL drift.
- The "mobile feels more static than desktop" complaint is usually NOT a perf downgrade — it's that the reactive layer is pointer-only.
- A CSP wildcard host (`https://*.domain.com`) does NOT match the apex (`https://domain.com`) — and a "clean" Report-Only run only proves the flows you exercised.
- Consent Mode v2 + a manual `page_view` loses the ENTRY page of every visitor who accepts — re-send the view on the deny→grant transition.
- Meta Pixel (2026-08-29) is LOAD-ON-CONSENT — a different consent model from GA's, on purpose, and the wiring has three traps.
- Bento media tiles are `aspect-ratio: 4/3` + `object-fit: cover` — anything that must be READ (architecture diagrams, screenshots of text, tables) cannot live in one.
- A meta description built by slicing prose (`description.slice(0, N)`) severs mid-word, and that severed string is what ships to Google and social cards.
- Case-study numbers get pulled from the running artifact at write time, never from the repo README or memory.
- `src/data/projects.json` is hand-formatted (compact single-line objects) and the repo has NO Prettier — `json.dump(...)` reformats all 8 projects into a 346-line diff.
- A `flex` shorthand set for one layout mode governs a DIFFERENT axis after a breakpoint flips `flex-direction` — and `flex-basis` beats a declared `height`/`width` silently.
- Unlinking a repo is not remediation — changing its visibility is.
- A Dependabot bump can sit INSIDE the advisory's own vulnerable range — check the proposed version against the fixed-version boundary before believing the PR fixes anything.
- A Dependabot `ignore` written with `update-types` does NOT stop security updates — use `versions`.
- `npm audit fix --only=prod` PRUNES devDependencies out of `node_modules` — the next build dies on a missing build-time plugin.
- A "this page doesn't match the rest of the site" complaint needs `git log -1` on the suspect file before touching CSS — a shared convention (same color/font on two OTHER recently-touched pages) is not staleness, even if it looks dated next to the newest…
- Copying a card layout from another component means copying its CONTAINER WIDTH, not just the card's own CSS — a `flex: 1 1 auto` child can silently collapse to 0px when a narrower column wraps its siblings onto extra lines.
- A per-section "static vs. animated" complaint is a scope decision, not a bug — settle it with the owner via a scope + priority choice before touching code, then reuse the house pattern that already matches, don't invent a new one.
- A metric value with a heterogeneous, sourced string format (`−94%`, `61 → 100`, `1 in 13`) does not get a digit count-up animation — reformatting it for an animation risks shipping a mid-count value that doesn't match the sourced string, and the…
- `pointer-events: none` INHERITS — anything interactive placed inside `#about .work-wrapper` is dead until it claims `pointer-events: auto` itself.
