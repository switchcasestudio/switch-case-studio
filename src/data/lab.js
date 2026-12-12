import projects from './projects.json';

/**
 * /lab: the studio's own projects, the things nobody hired us to make
 * (owner, 2026-12-11: "separate the shop into shop and a new page 'lab'").
 * The Shop keeps what has a price or a booking; the Lab shows what we built
 * for ourselves. Order is the owner's. Everything a card prints comes from
 * the project's record in projects.json; this file adds only the order and
 * the links that leave the site. A slug that is not in projects.json stops
 * the build here, where a filter would drop the card quietly.
 *
 * A new lab project: its case study in projects.json first, then one entry
 * here. `line` replaces the project's subtitle when that is too thin to
 * stand alone on a card.
 */
const LAB = [
  {
    slug: 'jelly-belly-wiki',
    links: [
      { label: 'Open the app', url: 'https://jelly-belly-wiki.netlify.app/' },
      { label: 'API docs', url: 'https://jellybellywikiapi.onrender.com/' },
    ],
  },
  {
    slug: 'unhurried',
    links: [
      { label: 'Visit unhurried.skin', url: 'https://unhurried.skin/' },
      { label: 'Get it in the Shop', url: '/shop' },
    ],
  },
  {
    slug: 'directcut',
    links: [{ label: 'Download free on GitHub', url: 'https://github.com/switchcasestudio/directcut' }],
  },
  {
    slug: 'birth-of-venus',
    line: "An interactive website built around Botticelli's painting, started from old art history notes.",
    links: [
      { label: 'Open the site', url: 'https://birth-of-venus.netlify.app/' },
      { label: 'Source', url: 'https://github.com/switchcasestudio/birth-of-venus' },
    ],
  },
  // Owner, 2026-12-11: "scout is in the lab". No public site or repo to
  // link, so the card opens its case study and nothing else.
  { slug: 'scout' },
];

export const LAB_PROJECTS = LAB.map((entry) => {
  const project = projects.find((p) => p.slug === entry.slug);
  if (!project) throw new Error(`lab.js: no project "${entry.slug}" in projects.json`);
  return {
    slug: project.slug,
    title: project.title,
    type: project.type,
    year: project.year,
    line: entry.line || project.subtitle,
    figure: project.indexMetric || null,
    preview: project.preview,
    previewSmall: project.preview ? project.preview.replace(/\.webp$/, '-600.webp') : null,
    to: `/projects/${project.slug}`,
    links: entry.links || [],
  };
});
