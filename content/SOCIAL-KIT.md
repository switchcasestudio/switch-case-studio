# Launch posts: brief for Beau (2026-09-25)

Moses asked for four blog posts about new studio products, published on a schedule, with social promotion through the SCS Social Engine to X, Instagram, Threads, Bluesky and the Facebook Page.

**The blog side is automatic.** A GitHub Action (`.github/workflows/scheduled-posts.yml`) publishes each file in `content/scheduled/` at **07:00 Pacific** on its date, through `scripts/add-post.mjs`, and pushes `main`. Netlify deploys a few minutes later. You do not write or publish these posts.

**Your part is the social promotion**, through the same route as Step 4b of your JOURNAL-QUEST: one promo packet per post, POSTed to the engine on the publish day. Nothing auto-posts; every packet lands in Moses's `/approve` flow.

## Schedule

| Publish date (PT) | Post URL | Promo packet |
|---|---|---|
| Tue 2026-09-29 | https://switchcasestudio.com/blog/unhurried-free-wordpress-theme | `content/promo/2026-09-29-unhurried-free-wordpress-theme.json` |
| Fri 2026-10-02 | https://switchcasestudio.com/blog/office-hours-and-free-student-hours | `content/promo/2026-10-02-office-hours-and-free-student-hours.json` |
| Tue 2026-10-06 | https://switchcasestudio.com/blog/selling-a-wordpress-theme-with-a-stripe-payment-link | `content/promo/2026-10-06-selling-a-wordpress-theme-with-a-stripe-payment-link.json` |
| When WordPress.org approves Unhurried | https://switchcasestudio.com/blog/unhurried-is-in-the-wordpress-theme-directory | `content/promo/held-unhurried-is-in-the-wordpress-theme-directory.json` |
| Sat 2026-10-24 | https://switchcasestudio.com/blog/directcut-open-source-ai-video | `content/promo/2026-10-24-directcut-open-source-ai-video.json` |

## What to do

1. `git pull` the site repo so you have `content/`.
2. **Log the topics now** in `journal-topics-log.md` so your Thursday articles do not overlap them (cooldown = date + 6 months):
   - `2026-09-29 | T-20260929 | unhurried-free-wordpress-theme | Unhurried: A Free WordPress Theme for Businesses That Sell Care | 2027-03-29`
   - `2026-10-02 | T-20261002 | office-hours-and-free-student-hours | Office Hours With the Studio, and Free Hours for Students | 2027-04-02`
   - `2026-10-06 | T-20261006 | selling-a-wordpress-theme-with-a-stripe-payment-link | How We Sell a WordPress Theme With a Stripe Payment Link | 2027-04-06`
3. **On each publish date, at or after 09:00 PT:** confirm the post URL returns 200, then inject its packet:
   `curl -sS -X POST https://n8n.switchcasestudio.com/webhook/scs-generate -H 'Content-Type: application/json' -d @content/promo/<file>.json`
   Set up one-off crons for the three dates if that is easier. If the URL is not live yet, wait and retry; do not inject before the post exists.
4. If `pillar` "Studio News" is not one of the engine's pillars, change it to the closest valid one before injecting. You may sharpen the wording; keep every fact exactly as in "Facts you can use" below.
5. **The held post:** done on the studio side 2026-10-30: `content/scheduled/2026-10-31-unhurried-is-in-the-wordpress-theme-directory.json` publishes on the 2026-10-31 run. Inject the held packet (`content/promo/held-unhurried-is-in-the-wordpress-theme-directory.json`) after its URL is live.
6. **Facebook:** added to the engine on 2026-09-25. Every packet (weekly and promo injects) now includes a Facebook Page post automatically: the IG caption body plus a clickable link to the article. Nothing extra to do.
7. Report each injection in the SCS Telegram group, and log it in the SCS WORKLOG.
8. **Git:** the scheduler pushes to `main` at 07:00 PT on those dates. Always `git pull --rebase` before your own Thursday push.

## Facts you can use (verified 2026-09-25)

- **Unhurried** is a free WordPress block theme by Switch Case Studio, in the WordPress.org theme directory since 2026-10-09: https://wordpress.org/themes/unhurried/ (inside WordPress: Appearance, Themes, Add New, search Unhurried). Its own site is https://unhurried.skin/ and the live demo is https://wp.unhurried.skin/ . Version 1.2.1: 48 patterns (11 whole pages, 37 sections), 20 looks (six dark), a setup checklist that makes 10 pages, one button each. Needs WordPress 7.0 or newer and PHP 7.4. Every text color pair in all 20 looks passes WCAG AA contrast; never say it has the accessibility-ready tag. The GitHub zip still works: https://github.com/switchcasestudio/unhurried/releases/latest/download/unhurried.zip .
- **Unhurried Pro** costs **$49, one payment, for one site**: https://unhurried.skin/pro/ (demo https://pro.unhurried.skin/ ). **Unhurried Pro, Unlimited** is the same files for any number of sites, **$129, one payment**. Version 1.4.1 adds WooCommerce shop, product, cart, checkout, order confirmation and account pages, a mega menu, gift cards, treatment packages, memberships, a buy bar on phones, a Coming soon page, a Shop shelf pattern and a Stories layout. Installs on top of the free theme (1.2.1 or newer); needs WooCommerce 11.3 or newer for the shop. All sales are final, except where the law requires a refund; never say "money-back" or "14 days". Use the two tier names exactly as written here.
- **Unhurried for Shopify** is in development, with no date and no price. Say no more than that.
- The three Unhurried lines above were rewritten 2026-11-27 for Unhurried 1.2.1 and Unhurried Pro 1.4.1, both public since 2026-11-28.
- **Office hour**: **$95**, one hour, one to one, over Google Meet, on SEO, design, code or WordPress. Pay first, then book. A recap follows by email.
- **Student hour**: **free**, Wednesday and Friday, 18:00 to 19:00 Pacific time. Students give their school or course and their question when booking.
- Everything is listed at https://switchcasestudio.com/shop .
- Byline and name: **Moses Atia Poston**, Founder.
- **Directcut** (added 2026-10-23) is a free, open-source (MIT) app by Switch Case Studio that runs AI video and image models on your own computer through OpenRouter with your own key: https://github.com/switchcasestudio/directcut . 8 video models (Seedance 2.5 and 2 Fast, Kling 3.0 Pro and Standard, Veo 3.1 and 3.1 Fast, Wan 3.0, Hailuo 3) and 6 image models (Seedream 5 Pro and Lite, Nano Banana Pro and 2, GPT Image 2, Flux 3). Prices are Directcut's own estimates (5s Seedance 2 Fast 480p about $0.23). Daily spend cap $10 by default. Only Seedance and Seedream were tested with real generations; never say every model is tested. Do not name competitor platforms. Case study: https://switchcasestudio.com/projects/directcut . LinkedIn copy is in `linkedin-posts/2026-10-directcut/post.md` (Moses posts that one himself).
- Do not invent numbers (downloads, sales, bookings, reviews). There are none to report yet.

## Images (all public)

- Unhurried: https://switchcasestudio.com/unhurried-pro/img/hero.webp (landscape), https://switchcasestudio.com/social/unhurried-portrait.jpg (4:5)
- Office hours: https://switchcasestudio.com/social/office-hours-og.jpg (landscape), https://switchcasestudio.com/social/office-hours-portrait.jpg (4:5)
- Selling a theme: https://switchcasestudio.com/social/selling-a-theme-og.jpg , https://switchcasestudio.com/social/selling-a-theme-portrait.jpg
- Search Console post: https://switchcasestudio.com/images/journal/how-to-read-google-search-console-without-chasing-noise.webp (landscape), https://switchcasestudio.com/social/search-console-portrait.jpg (4:5)
- WordPress.org post: https://switchcasestudio.com/unhurried-pro/img/og.jpg
- Directcut: https://switchcasestudio.com/images/journal/directcut-open-source-ai-video.webp (landscape), https://switchcasestudio.com/social/directcut-portrait.jpg (4:5), video https://switchcasestudio.com/projects/directcut/demo.mp4 (16:9, 87s, silent)
