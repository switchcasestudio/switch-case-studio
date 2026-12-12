import { useEffect, useRef, useState, useMemo } from 'react';
import useIsomorphicLayoutEffect from '../../hooks/useIsomorphicLayoutEffect';
import { Link, Navigate, useParams } from 'react-router-dom';
import Seo from '../util/Seo';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { REVEAL_Y, DUR_SLOW, EASE_OUT_SOFT, REVEAL_SAFETY_DELAY } from '../../animation/motionTokens';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowUpRightFromSquare,
  faArrowLeft,
} from '@fortawesome/free-solid-svg-icons';
import { faGithub } from '@fortawesome/free-brands-svg-icons';

import projectsData from '../../data/projects.json';
import servicesData from '../../data/services.json';
import testimonialsData from '../../data/testimonials.json';
import { servicePath } from '../../data/navigation';
import { metricGloss } from '../../data/metricGloss';
import BookCallCta from '../ui/BookCallCta';
import useReducedMotion from '../../hooks/useReducedMotion';

import ScrollingShot from '../ui/ScrollingShot';
import ZoomLightbox from '../ui/ZoomLightbox';
import MagneticButton from '../ui/MagneticButton';
import MotionReel from '../ui/MotionReel';

import '../../styles/components/projectPage.scss';

// Meta-description clamp and brand-aware title, shared with the blog and
// scripts/add-post.mjs (src/utils/seoText.js).
import { brandTitle, clampAtWord } from '../../utils/seoText';
import { ORG_REF } from '../../utils/schemaIds';

/* ── Image preload (returns true when image loads, false on error) ── */
/* ── Media gate: render first, remove on failure ──
   Media tiles are in the static HTML from the first byte. They used to wait
   for a client-side preload (`useImagePreload`), which meant the live band
   mounted AFTER hydration, between the hero and the summary, and pushed the
   whole page down: the Zahav page measured CLS 0.19 desktop / 0.13 phone with
   the summary section as the shifted element (2026-10-09 SEO audit; the band
   has a fixed height, so once it is in the HTML nothing moves). The gate now
   only REMOVES a tile whose file fails to load, so a dead path in
   projects.json renders nothing rather than a broken image. */
const useImageFailed = (src) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    if (!src) return undefined;
    const img = new Image();
    img.onerror = () => setFailed(true);
    img.src = src;
    return () => {
      img.onerror = null;
    };
  }, [src]);
  return failed;
};

/* ── Sideways scroller with a cue ──
   A wide figure scrolls at a legible min-width, but on a phone the frame
   shows only its left part and iOS hides the scrollbar, so the "after" of a
   before/after was invisible (iPhone pass, 2026-10-26). A "Swipe" line shows
   by media query wherever the min-width overflows (no layout shift), and a
   right-edge fade stays until the frame is scrolled to its end. */
const ScrollFrame = ({ hint, label, onZoom, children }) => {
  const ref = useRef(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const check = () => setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 2);
    check();
    el.addEventListener('scroll', check, { passive: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(check);
    ro?.observe(el);
    return () => {
      el.removeEventListener('scroll', check);
      ro?.disconnect();
    };
  }, []);
  return (
    <div>
      <div className={`project-page__scroll${more ? ' has-more' : ''}`}>
        <button ref={ref} type="button" className="project-page__diagram-frame" data-cursor="Zoom" onClick={onZoom} aria-label={label}>
          {children}
        </button>
      </div>
      <p className="project-page__swipe" aria-hidden="true">
        {hint}
      </p>
    </div>
  );
};


const CaseStudyPage = () => {
  const { slug } = useParams();
  const reducedMotion = useReducedMotion();
  const rootRef = useRef(null);

  // null = closed. Holds the src of the image being zoomed (any media tile).
  const [zoomSrc, setZoomSrc] = useState(null);

  // The open pane of the left panel (null = the first one), and which piece
  // of media sits at the middle of the screen. Both reset with the route:
  // the next case study reuses this component.
  const [tab, setTab] = useState(null);
  const [shotAt, setShotAt] = useState(1);
  const [shotTotal, setShotTotal] = useState(0);
  useEffect(() => {
    setTab(null);
    setShotAt(1);
  }, [slug]);

  const project = useMemo(
    () => projectsData.find((p) => p.slug === slug) || null,
    [slug]
  );

  const publicLongWeb = project?.longWeb ? project.longWeb : null;
  // A 700px-wide sibling (`long-700.webp`) for phones (SEO audit fix 12): the
  // band is 348px wide on a 390 phone, and the full 1150–1318px shot was the
  // page's LCP (Zahav: 764KB, LCP 8.4s). Every longWeb needs the sibling on
  // disk and tracked in git: srcset has no fallback, so a missing sibling is
  // a broken image on phones, and the error gate below removes the band.
  // The original is labeled 1150w, the narrowest original width, so DPR-3
  // phones and every desktop still pick it.
  const longWebSrcSet = publicLongWeb?.endsWith('/long.webp')
    ? `${publicLongWeb.replace(/long\.webp$/, 'long-700.webp')} 700w, ${publicLongWeb} 1150w`
    : undefined;
  const publicImageSrc = project?.imageSrc ? project.imageSrc : null;

  // The band reports its own failure (ScrollingShot onFail): probing the
  // original with `new Image()` downloaded all 764KB of Zahav's shot on
  // phones that display the 124KB 700w sibling (fix 12).
  const [bandFailed, setBandFailed] = useState(false);
  useEffect(() => setBandFailed(false), [publicLongWeb]);
  const mockupOK = !bandFailed;
  const detailImageOK = !useImageFailed(publicImageSrc);

  /* ── Entrance animation. GSAP owns start + end state of `.reveal`.
     The first screen (the left panel and the live tile) is not a `.reveal`:
     it rises by CSS keyframe from first paint, translate only (the SSG
     first-screen rule). Every media group below reveals when it scrolls into
     view (house pattern: gsap.set hidden, ScrollTrigger.create onEnter once,
     in-view fallback, safety net). ── */
  useIsomorphicLayoutEffect(() => {
    if (!project) return;

    const ctx = gsap.context(() => {
      const root = rootRef.current;
      const reveals = gsap.utils.toArray('.reveal', root);

      if (reducedMotion) {
        gsap.set(reveals, { autoAlpha: 1, y: 0 });
        return;
      }

      const sections = reveals;

      gsap.set(reveals, { autoAlpha: 0, y: REVEAL_Y });

      const revealed = new WeakSet();
      const reveal = (el) => {
        if (revealed.has(el)) return; // idempotent: trigger + fallback + net may all call it
        revealed.add(el);
        gsap.to(el, { autoAlpha: 1, y: 0, duration: DUR_SLOW, ease: EASE_OUT_SOFT, overwrite: 'auto' });
      };
      const inView = (el) => el.getBoundingClientRect().top < window.innerHeight * 0.88;

      const triggers = sections.map((el) =>
        ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => reveal(el) }),
      );
      // Already in view at mount (short viewport, deep link)? onEnter may not fire.
      sections.forEach((el) => inView(el) && reveal(el));

      // Lazy media shifts layout after 'start' is measured.
      root.querySelectorAll('img').forEach((img) => {
        if (!img.complete) img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
      });

      // Safety nets: nothing that has entered the viewport may stay hidden.
      // (Below-fold sections stay hidden until scrolled to — that's the feature.)
      const sweep = () => sections.forEach((el) => inView(el) && reveal(el));
      ScrollTrigger.addEventListener('scrollEnd', sweep);
      const safety = gsap.delayedCall(REVEAL_SAFETY_DELAY, sweep);

      return () => {
        triggers.forEach((t) => t.kill());
        ScrollTrigger.removeEventListener('scrollEnd', sweep);
        safety.kill();
      };
    }, rootRef);

    return () => ctx.revert();
  }, [project, reducedMotion]);

  /* ── Media counter: the `data-shot` crossing the middle of the screen ── */
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;
    const shots = [...root.querySelectorAll('[data-shot]')];
    setShotTotal(shots.length);
    if (shots.length < 2) return undefined;
    const io = new IntersectionObserver(
      () => {
        // The observer is only the trigger (a shot met or left the middle
        // line); the answer is read from the page, so a jump to the bottom
        // lands on the last shot instead of keeping the first.
        const mid = window.innerHeight / 2;
        const at = shots.findLastIndex((el) => el.getBoundingClientRect().top <= mid);
        setShotAt(Math.max(at, 0) + 1);
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    shots.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [slug, mockupOK, detailImageOK]);

  /* ── 404 fallback ── */
  if (!project) {
    return <Navigate to="/" replace />;
  }

  const {
    title,
    subtitle,
    outcome,
    year,
    description,
    services = [],
    // Slugs of the service pages (services.json) this work was sold under.
    // Rendered as links in the top bar so every case study points at the
    // offer it proves (SEO audit 2026-10-09, fix 7). Absent → no links.
    servicePages = [],
    highlights = [],
    metrics = [],
    result,
    kicker,
    // The project's kind ("Rebuild + SEO") and its one headline figure, both
    // already shown on /projects.
    type,
    indexMetric,
    // True for self-initiated work (no paying client). Optional; absent on
    // every client project, so nothing renders there.
    studioProject,
    ctaLabel,
    ctaUrl,
    // Public source repos for this build. Optional, and optional per project:
    // two case studies are client work with no public repo, so they render no
    // code button at all rather than a dead link. Same conditional-tile law as
    // the bento media below — absent data means the element doesn't exist.
    repos = [],
    // Non-code live links that aren't the primary CTA — e.g. hosted API docs.
    // Same conditional law as `repos`: absent means the button doesn't exist.
    links = [],
    // Optional architecture diagram. Gets its own full-width band rather than a
    // gallery tile, because gallery tiles are 4/3 + object-fit:cover and would
    // crop a wide diagram into uselessness.
    diagram,
    diagramAlt,
    // Optional before/after comparison band. Same law as `diagram` and for the
    // same reason: a labeled side-by-side has to be READ, so it gets a
    // contain-fit scroll frame, never a 4/3 cover tile that would crop the
    // labels off. Absent → the whole section doesn't exist.
    comparisons = [],
    comparisonsLabel,
    comparisonsNote,
    // Optional brand kit: a stack of full-width boards, Behance style, each
    // shown whole at its own ratio (never a cropped tile). Absent → no section.
    brandKit = [],
    brandKitNote,
    // The band's heading when the boards are not a brand identity (Unhurried's
    // are the theme's looks, patterns and shop pages). Absent → "Brand kit".
    brandKitLabel,
    // Optional motion piece: { mp4, webm?, poster, alt, caption?, note? }.
    motion,
    // Optional source behind the Results (a client's analytics report):
    // { src, srcSmall?, width, height, alt, caption?, label? }. Absent → no band.
    evidence,
    imageAlt,
    // ── Optional bento media. Each tile renders ONLY if its field exists. ──
    mediaMobile,
    mediaMobileAlt,
    mediaCopy,
    mediaCopyAlt,
    mediaCta,
    mediaCtaAlt,
  } = project;

  const metaDescription =
    outcome ||
    clampAtWord(description, 155) ||
    `${title}, a case study by Switch Case Studio.`;

  /* ── Media tiles, declared once, rendered conditionally ──
     Missing data → tile is filtered out, so no empty placeholder boxes.
     `longWeb`/`imageSrc` fill two slots today; the rest are optional
     fields you can add to projects.json later and they light up. */

  // The live desktop preview leads the right half (see below).
  const liveOK = !!(publicLongWeb && mockupOK);

  // The stills under it. The hero shot is shown whole at its own ratio; the
  // supporting shots are 4/3 cover tiles, two to a row.
  const shotTiles = [
    publicImageSrc &&
      detailImageOK && {
        key: 'hero-detail',
        src: publicImageSrc,
        caption: 'Hero detail',
        alt: imageAlt || `${title}: hero detail`,
        zoom: true,
        whole: true,
      },
    mediaMobile && {
      key: 'mobile',
      src: mediaMobile,
      caption: 'Mobile view',
      alt: mediaMobileAlt || `${title}: mobile view`,
      zoom: true,
    },
    mediaCopy && {
      key: 'copy',
      src: mediaCopy,
      caption: 'Copy / offer block',
      alt: mediaCopyAlt || `${title}: copy and offer block`,
      zoom: true,
    },
    mediaCta && {
      key: 'cta',
      src: mediaCta,
      caption: 'CTA / form',
      alt: mediaCtaAlt || `${title}: CTA and form`,
      zoom: true,
    },
  ].filter(Boolean);
  // A supporting shot left alone on the last row fills it.
  const lastShot = shotTiles[shotTiles.length - 1];
  if (lastShot && !lastShot.whole && shotTiles.filter((t) => !t.whole).length % 2 === 1) {
    lastShot.wide = true;
  }

  // The left panel's panes; a pane with no data does not exist.
  const tabs = [
    description && { id: 'overview', label: 'Overview' },
    highlights.length > 0 && { id: 'scope', label: 'Scope' },
    metrics.length > 0 && { id: 'results', label: 'Results' },
    result && { id: 'outcome', label: 'Outcome' },
  ].filter(Boolean);
  const activeTab = tabs.some((t) => t.id === tab) ? tab : tabs[0]?.id;
  // Arrow keys move between tabs (the WAI-ARIA tabs pattern).
  const onTabKey = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const at = tabs.findIndex((t) => t.id === activeTab);
    let to = -1;
    if (step) to = (at + step + tabs.length) % tabs.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = tabs.length - 1;
    if (to < 0) return;
    e.preventDefault();
    setTab(tabs[to].id);
    e.currentTarget.querySelector(`#pp-tab-${tabs[to].id}`)?.focus();
  };

  // Service pages this case study links to, resolved against services.json so
  // a renamed service updates every case study; an unknown slug renders nothing.
  const servicePageLinks = servicePages
    .map((s) => servicesData.find((x) => x.slug === s))
    .filter(Boolean);

  // The closing band (UX audit, 2026-11-10): the page ended on a caption,
  // with no ask. The client's own line where a review exists for this
  // project, then the call and the next case study in the data's order.
  const review = testimonialsData.find((t) => t.project === project.slug);
  const at = projectsData.findIndex((p) => p.slug === project.slug);
  const nextCase = projectsData[(at + 1) % projectsData.length];

  /* ── Reusable image tile (optionally click-to-zoom) ──
     A function that returns elements, not a component: a component declared
     inside this render is a new type on every render, so React threw the
     tiles away and built them again each time a tab or the counter changed
     state (and the counter was then watching detached nodes). */
  const imageTile = (tile, className = '') => {
    const body = (
      <>
        <img
          src={tile.src}
          alt={tile.alt}
          className="project-page__tile-img"
          loading="lazy"
        />
        {tile.caption && (
          <span className="project-page__tile-caption">{tile.caption}</span>
        )}
      </>
    );

    if (tile.zoom) {
      return (
        <button
          key={tile.key}
          type="button"
          className={`project-page__tile project-page__tile--media project-page__tile--zoom ${className}`}
          data-shot
          data-cursor="Zoom"
          onClick={() => setZoomSrc(tile.src)}
          aria-label={`Zoom into ${tile.alt}`}
        >
          {body}
        </button>
      );
    }
    return (
      <figure
        key={tile.key}
        className={`project-page__tile project-page__tile--media ${className}`}
        data-shot
      >
        {body}
      </figure>
    );
  };

  return (
    <>
      <Seo
        title={brandTitle(title)}
        description={metaDescription}
        path={`/projects/${slug}`}
        ogType="article"
        image={publicImageSrc || undefined}
        imageAlt={imageAlt || title}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'CreativeWork',
            name: title,
            url: `https://switchcasestudio.com/projects/${slug}`,
            description: metaDescription,
            creator: ORG_REF,
            ...(year ? { dateCreated: String(year) } : {}),
            ...(publicImageSrc
              ? { image: `https://switchcasestudio.com${publicImageSrc}` }
              : {}),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Case Studies',
                item: 'https://switchcasestudio.com/projects',
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: title,
                item: `https://switchcasestudio.com/projects/${slug}`,
              },
            ],
          },
        ]}
      />

      <article
        className="project-page project-page--split"
        ref={rootRef}
        aria-labelledby="project-title"
      >
        {/* ── Split (owner's reference, 2026-12-11): the project's facts hold
            still in the left half while the media scrolls in the right half.
            Under 1024px both wrappers are `display: contents` and the four
            blocks run in one column: head, live site, text, media. ── */}
        <div className="project-page__split">
          <div className="project-page__panel">
            <div className="project-page__head">
              {/* ── Top bar ── */}
              <nav className="project-page__topbar" aria-label="Project navigation">
                <Link
                  to="/projects"
                  className="project-page__back"
                  aria-label="Back to all case studies"
                >
                  <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
                  <span>All case studies</span>
                </Link>
                {/* Which piece of media is at the middle of the screen, the way
                    the service stages print "01 / 05". Decoration: desktop only. */}
                {shotTotal > 1 && (
                  <p className="project-page__count" aria-hidden="true">
                    <span className="project-page__count-now">{String(shotAt).padStart(2, '0')}</span>
                    {' / '}
                    {String(shotTotal).padStart(2, '0')}
                  </p>
                )}
              </nav>

              {/* ── Hero ── */}
              <header className="project-page__hero">
                {/* `studioProject` is the self-initiated disclosure — it rides the
                    kicker line so it can't be missed and can't shift layout. */}
                {/* The kicker is the project's kind: every page read "In depth on",
                    a phrase that led nowhere (UX audit, 2026-11-10). */}
                {(type || kicker || year || studioProject) && (
                  <p className="project-page__kicker">
                    {[type || kicker, year, studioProject && 'Studio project']
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

                <h1 id="project-title" className="project-page__title">
                  {title}
                </h1>

                {(outcome || subtitle) && (
                  <p className="project-page__lede">{outcome || subtitle}</p>
                )}

                {/* What changed, on the first screen: the project's headline
                    figure, the same one its /projects card carries. */}
                {indexMetric && (
                  <p className="project-page__lead-figure">
                    <span className="project-page__lead-value">{indexMetric.value}</span>{' '}
                    <span className="project-page__lead-label">{indexMetric.label}</span>
                  </p>
                )}

                {/* A hashtag list, not pills (owner, 2026-12-09). */}
                {services.length > 0 && (
                  <ul className="project-page__tags" aria-label="Services delivered">
                    {services.map((s) => (
                      <li key={s.label} className="project-page__tag">
                        #{s.label.replace(/^#/, '')}
                      </li>
                    ))}
                  </ul>
                )}

                {(ctaUrl ||
                  repos.length > 0 ||
                  links.length > 0) && (
                  <div className="project-page__hero-actions">
                    {ctaUrl && (
                      <MagneticButton>
                        <a
                          href={ctaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="project-page__cta-button project-page__cta-button--primary"
                          data-cursor="Visit"
                        >
                          {ctaLabel || 'View Live'}{' '}
                          <FontAwesomeIcon
                            icon={faArrowUpRightFromSquare}
                            aria-hidden="true"
                          />
                        </a>
                      </MagneticButton>
                    )}

                    {/* Live things that aren't the primary CTA and aren't source —
                        hosted API docs, a spec, a status page. */}
                    {links.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-page__cta-button project-page__cta-button--secondary"
                        data-cursor="Visit"
                      >
                        {link.label}{' '}
                        <FontAwesomeIcon
                          icon={faArrowUpRightFromSquare}
                          aria-hidden="true"
                        />
                      </a>
                    ))}

                    {/* One button per public repo. A single repo reads "View the
                        code"; several are labeled by their role in the build so the
                        row tells the pipeline story (scraper → API → front end). */}
                    {repos.map((repo) => (
                      <a
                        key={repo.url}
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-page__cta-button project-page__cta-button--code"
                      >
                        <FontAwesomeIcon icon={faGithub} aria-hidden="true" />
                        {repos.length === 1
                          ? 'View the code'
                          : `Code: ${repo.label}`}
                      </a>
                    ))}
                  </div>
                )}
              </header>
            </div>

            {/* ── Overview · Scope · Results · Outcome ──
                Tabs from 1024px (one pane shows, so the panel fits a screen);
                under that the tab row is hidden and every pane shows under its
                own heading. The panes are all in the HTML either way. */}
            {tabs.length > 0 && (
              <div className="project-page__info">
                {tabs.length > 1 && (
                  <div
                    className="project-page__tabs"
                    role="tablist"
                    aria-label="Case study sections"
                    onKeyDown={onTabKey}
                  >
                    {tabs.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        id={`pp-tab-${t.id}`}
                        aria-selected={t.id === activeTab}
                        aria-controls={`pp-pane-${t.id}`}
                        tabIndex={t.id === activeTab ? 0 : -1}
                        className={`project-page__tab${t.id === activeTab ? ' is-active' : ''}`}
                        onClick={() => setTab(t.id)}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}

                {tabs.map((t) => (
                  <section
                    key={t.id}
                    id={`pp-pane-${t.id}`}
                    role="tabpanel"
                    aria-labelledby={tabs.length > 1 ? `pp-tab-${t.id}` : undefined}
                    aria-label={tabs.length > 1 ? undefined : t.label}
                    className={`project-page__pane${t.id === activeTab ? ' is-active' : ''}`}
                    // The open pane scrolls on a short screen and holds only
                    // text, so the keyboard reaches it here.
                    tabIndex={t.id === activeTab ? 0 : undefined}
                  >
                    <h2 className="project-page__section-label project-page__pane-label">{t.label}</h2>

                    {t.id === 'overview' && (
                      <p className="project-page__desc">{description}</p>
                    )}

                    {t.id === 'scope' && (
                      <dl className="project-page__scope-list">
                        {highlights.map((item) => (
                          <div key={item.title} className="project-page__scope-item">
                            <dt className="project-page__scope-title">{item.title}</dt>
                            <dd className="project-page__scope-summary">{item.summary}</dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    {t.id === 'results' && (
                      <div className="project-page__results-grid">
                        {metrics.map((m) => (
                          <div key={m.label} className="project-page__metric">
                            <span className="project-page__metric-value">{m.value}</span>
                            <span className="project-page__metric-label">{m.label}</span>
                            {metricGloss(m.label) && (
                              <span className="project-page__metric-gloss">
                                {metricGloss(m.label)}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {t.id === 'outcome' && (
                      <p className="project-page__result-text">{result}</p>
                    )}
                  </section>
                ))}
              </div>
            )}

          </div>

          <div className="project-page__media">
            {/* ── Live site — the real, working proof, first ── */}
            {liveOK && (
              <section className="project-page__live" aria-label="Live site preview">
                <div
                  className={`project-page__live-tile${project.longVideo ? ' project-page__live-tile--video' : ''}`}
                  data-shot
                >
                  <span className="project-page__live-badge">
                    <span className="project-page__live-dot" aria-hidden="true" />
                    Live
                  </span>
                  <ScrollingShot
                    key={slug}
                    src={publicLongWeb}
                    srcSet={longWebSrcSet}
                    sizes="(max-width: 1023px) calc(100vw - 42px), 50vw"
                    video={project.longVideo}
                    priority
                    onFail={() => setBandFailed(true)}
                    alt={imageAlt || `${title}: landing page`}
                  />
                </div>
              </section>
            )}

            <div className="project-page__stack">
              {/* ── Architecture — the build's shape ──
                  object-fit:contain (never cover), so a wide diagram is never
                  cropped. In one column the figure scrolls sideways at a
                  legible min-width; in the split it fits the column and a
                  click opens it full size. */}
              {diagram && (
                <section className="project-page__diagram reveal" aria-label="Architecture">
                  <h2 className="project-page__section-label">Architecture</h2>
                  <div data-shot>
                    <ScrollFrame
                      hint="Swipe for the whole diagram →"
                      label="Zoom into the architecture diagram"
                      onZoom={() => setZoomSrc(diagram)}
                    >
                      <img
                        src={diagram}
                        alt={diagramAlt || `${title}: architecture diagram`}
                        className="project-page__diagram-img"
                        loading="lazy"
                      />
                    </ScrollFrame>
                  </div>
                </section>
              )}

              {/* ── Screens: the hero whole, then the supporting shots ── */}
              {shotTiles.length > 0 && (
                <section className="project-page__shots reveal" aria-label="Project visuals">
                  {shotTiles.map((tile) =>
                    imageTile(
                      tile,
                      tile.whole ? 'project-page__tile--whole' : tile.wide ? 'project-page__tile--wide' : '',
                    ),
                  )}
                </section>
              )}

              {/* ── Evidence: the source behind the Results, shown whole ──
                  A client's own report (screenshot, unedited apart from the crop),
                  so a reader can check the figures against it. Contain-fit at
                  its own ratio, never a 4/3 cover tile: it has to be read. */}
              {evidence?.src && (
                <section className="project-page__evidence reveal" aria-label={evidence.label || 'Source'}>
                  <h2 className="project-page__section-label">{evidence.label || 'Source'}</h2>
                  <figure className="project-page__evidence-item" data-shot>
                    <button
                      type="button"
                      className="project-page__evidence-frame"
                      data-cursor="Zoom"
                      onClick={() => setZoomSrc(evidence.src)}
                      aria-label={`Zoom into ${evidence.alt}`}
                    >
                      <img
                        src={evidence.src}
                        srcSet={evidence.srcSmall ? `${evidence.srcSmall} ${evidence.width / 2}w, ${evidence.src} ${evidence.width}w` : undefined}
                        sizes="(max-width: 840px) 100vw, 760px"
                        width={evidence.width}
                        height={evidence.height}
                        alt={evidence.alt}
                        className="project-page__evidence-img"
                        loading="lazy"
                      />
                    </button>
                    {evidence.caption && (
                      <figcaption className="project-page__compare-caption">
                        <span>{evidence.caption}</span>
                      </figcaption>
                    )}
                  </figure>
                </section>
              )}

              {/* ── Brand kit — the identity, board by board ── */}
              {brandKit.length > 0 && (
                <section
                  className="project-page__kit reveal"
                  aria-label={brandKitLabel || 'Brand kit'}
                >
                  <h2 className="project-page__section-label">{brandKitLabel || 'Brand kit'}</h2>
                  {brandKitNote && (
                    <p className="project-page__compare-note">{brandKitNote}</p>
                  )}
                  <div className="project-page__kit-stack">
                    {brandKit.map((board) => (
                      <button
                        key={board.src}
                        type="button"
                        className="project-page__kit-board"
                        data-shot
                        data-cursor="Zoom"
                        onClick={() => setZoomSrc(board.src)}
                        aria-label={`Zoom into ${board.alt}`}
                      >
                        {/* `srcSmall` (1200w) is optional and explicit, never a
                            derived filename: a guessed sibling that 404s inside a
                            srcSet fails silently (CLAUDE.md, "Adding a project" rule). */}
                        <img
                          src={board.src}
                          srcSet={
                            board.srcSmall
                              ? `${board.srcSmall} 1200w, ${board.src} ${board.width || 2000}w`
                              : undefined
                          }
                          sizes="(max-width: 1023px) calc(100vw - 2.5rem), 50vw"
                          alt={board.alt}
                          width={board.width || 2000}
                          height={board.height || 1250}
                          loading="lazy"
                          decoding="async"
                        />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* ── Motion — a video piece made for the brand ── */}
              {motion?.mp4 && (
                <section className="project-page__motion reveal" aria-label="Motion">
                  <div className="project-page__motion-text">
                    <h2 className="project-page__section-label">Motion</h2>
                    {motion.caption && (
                      <p className="project-page__motion-caption">{motion.caption}</p>
                    )}
                    {motion.note && (
                      <p className="project-page__compare-note">{motion.note}</p>
                    )}
                  </div>
                  <div className="project-page__motion-reel" data-shot>
                    <MotionReel
                      mp4={motion.mp4}
                      webm={motion.webm}
                      poster={motion.poster}
                      label={motion.alt || `${title}: motion piece`}
                      silent={!!motion.silent}
                    />
                  </div>
                </section>
              )}

              {/* ── Before/after — last, after the reader has the context ──
                  One contain-fit frame per comparison. In one column each frame
                  scrolls sideways at a legible min-width rather than shrinking a
                  side-by-side into two unreadable thumbnails; in the split it
                  fits the column and a click opens it full size. */}
              {comparisons.length > 0 && (
                <section
                  className="project-page__compare reveal"
                  aria-label={comparisonsLabel || 'Before and after'}
                >
                  <h2 className="project-page__section-label">
                    {comparisonsLabel || 'Before and after'}
                  </h2>
                  {comparisonsNote && (
                    <p className="project-page__compare-note">{comparisonsNote}</p>
                  )}
                  {comparisons.map((cmp) => (
                    <figure className="project-page__compare-item" key={cmp.src} data-shot>
                      <ScrollFrame
                        hint="Before on the left. Swipe for the after →"
                        label={`Zoom into ${cmp.alt || cmp.caption}`}
                        onZoom={() => setZoomSrc(cmp.src)}
                      >
                        <img
                          src={cmp.src}
                          alt={cmp.alt || `${title}: ${cmp.caption}, before and after`}
                          className="project-page__compare-img"
                          loading="lazy"
                        />
                      </ScrollFrame>
                      {(cmp.caption || cmp.note) && (
                        <figcaption className="project-page__compare-caption">
                          {cmp.caption && <strong>{cmp.caption}</strong>}
                          {cmp.note && <span>{cmp.note}</span>}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </section>
              )}
            </div>
          </div>
        </div>

        {/* ── Closing band: the client's line, the ask, the next case ── */}
        <section
          className={`project-page__close reveal${review ? '' : ' project-page__close--solo'}`}
          aria-label="Next step"
        >
          {review && (
            <figure className="project-page__close-quote">
              <blockquote className="project-page__result-text">{review.highlight}</blockquote>
              <figcaption>
                {review.name}, {review.title}.{' '}
                <Link to="/reviews">Read the full review</Link>
              </figcaption>
            </figure>
          )}
          <div className="project-page__close-actions">
            <BookCallCta className="project-page__cta-button project-page__cta-button--primary" />
            {nextCase && nextCase.slug !== project.slug && (
              <Link to={`/projects/${nextCase.slug}`} className="project-page__close-next" data-cursor="Next">
                <span className="project-page__close-next-label">Next case study</span>
                <span className="project-page__close-next-title">
                  {nextCase.title} <span aria-hidden="true">→</span>
                </span>
              </Link>
            )}
          </div>
          {/* The service this work was sold under (SEO fix 7). It left the
              top bar (owner, 2026-12-09) and closes the page instead. */}
          {servicePageLinks.length > 0 && (
            <p className="project-page__services">
              <span className="project-page__services-label">
                {servicePageLinks.length > 1 ? 'Services' : 'Service'}
              </span>
              {servicePageLinks.map((s) => (
                <Link
                  key={s.slug}
                  to={servicePath(s.slug)}
                  className="project-page__service-link"
                >
                  {s.title}
                </Link>
              ))}
            </p>
          )}
        </section>

        {/* ── Lightbox (any zoomable tile) ── */}
        {zoomSrc && (
          <ZoomLightbox
            src={zoomSrc}
            alt={
              zoomSrc === diagram
                ? diagramAlt || `${title}: architecture diagram`
                : comparisons.find((c) => c.src === zoomSrc)?.alt ||
                  brandKit.find((b) => b.src === zoomSrc)?.alt ||
                  imageAlt ||
                  title
            }
            open={!!zoomSrc}
            onClose={() => setZoomSrc(null)}
          />
        )}
      </article>
    </>
  );
};

export default CaseStudyPage;
