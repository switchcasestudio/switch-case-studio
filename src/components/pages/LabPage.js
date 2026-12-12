import { Link } from 'react-router-dom';
import Seo from '../util/Seo';
import BookCallCta from '../ui/BookCallCta';
import { LAB_PROJECTS } from '../../data/lab';
import { BOOK_CALL_LENGTH } from '../../data/cta';
import '../../styles/components/lab.scss';

/**
 * /lab: the studio's own projects (owner, 2026-12-11). The Shop sells and
 * books; the Lab shows what we made for ourselves. Cards read
 * src/data/lab.js, which reads projects.json. A card opens its case study
 * as a whole (the title is the stretched link and carries the cursor word);
 * the links that leave the site sit above it.
 */
const pad = (n) => String(n).padStart(2, '0');

const LabPage = () => (
  <div className="lab">
    <Seo
      title="Lab | Switch Case Studio"
      description="The studio's own projects: the Jelly Belly Wiki API, the Unhurried themes, Directcut for AI video, an interactive Birth of Venus and Scout, a lease board."
      path="/lab"
    />
    <header className="lab__head">
      <p className="lab__kicker">Lab</p>
      <h1>Things we built for ourselves.</h1>
    </header>

    <ul className="lab__grid">
      {LAB_PROJECTS.map((project, index) => (
        <li className="lab-card" key={project.slug}>
          {project.preview && (
            <img
              className="lab-card__image"
              src={project.preview}
              srcSet={`${project.previewSmall} 600w, ${project.preview} 1200w`}
              sizes="(max-width: 760px) 100vw, 600px"
              alt=""
              width="1200"
              height="750"
              loading={index < 2 ? 'eager' : 'lazy'}
              decoding="async"
            />
          )}
          <div className="lab-card__body">
            <p className="lab-card__meta">
              <span className="lab-card__no">{pad(index + 1)}</span>
              {project.type} · {project.year}
            </p>
            <h2>
              <Link className="lab-card__link" data-cursor="View" to={project.to}>
                {project.title}
              </Link>
            </h2>
            <p className="lab-card__line">{project.line}</p>
            {project.figure && (
              <p className="lab-card__figure">
                <strong>{project.figure.value}</strong> {project.figure.label}
              </p>
            )}
            {project.links.length > 0 && (
              <ul className="lab-card__actions">
                {project.links.map((link) => (
                  <li key={link.url}>
                    {link.url.startsWith('/') ? (
                      <Link className="lab-card__out" data-cursor="Open" to={link.url}>
                        {link.label}
                      </Link>
                    ) : (
                      <a className="lab-card__out" data-cursor="Visit" href={link.url} target="_blank" rel="noopener noreferrer">
                        {link.label}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ul>

    <p className="lab__more">
      Themes to install and hours to book are in the{' '}
      <Link className="lab__more-link" to="/shop">
        Shop
      </Link>
      . Hiring us for a project? That call is free and takes {BOOK_CALL_LENGTH}.{' '}
      <BookCallCta className="lab__more-link" />
    </p>
  </div>
);

export default LabPage;
