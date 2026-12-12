import { Link } from 'react-router-dom';
import Seo from '../util/Seo';
import shop from '../../data/shop.json';
import BookCallCta from '../ui/BookCallCta';
import { BOOK_CALL_LENGTH } from '../../data/cta';
import '../../styles/components/shop.scss';

/**
 * /shop: things you can take home (themes) and time you can book (office
 * hours). The studio's own projects, the open-source ones included, moved
 * to /lab on 2026-12-11 (owner: "separate the shop into shop and a new page
 * 'lab'"). Items live in src/data/shop.json. Static items (the Unhurried Pro
 * sales page is a plain HTML file in public/) use <a>, not <Link>, so the
 * router does a full page load instead of looking for a React route.
 */
const ItemLink = ({ item }) => {
  if (item.external) {
    return (
      <a className="shop-card__cta" data-cursor="View" href={item.url} target="_blank" rel="noopener noreferrer">
        {item.cta}
      </a>
    );
  }
  if (item.static) {
    return (
      <a className="shop-card__cta" data-cursor="View" href={item.url}>
        {item.cta}
      </a>
    );
  }
  return (
    <Link className="shop-card__cta" data-cursor="View" to={item.url}>
      {item.cta}
    </Link>
  );
};

const GROUPS = [
  { title: 'Themes', kind: 'WordPress theme', also: ['Shopify theme'], note: 'Built by the studio, released for everyone.' },
  {
    title: 'Office hours',
    kind: 'Office hours',
    note: 'You bring the questions. We teach, you do the work.',
    // The paid hour sat beside the free call with nothing to tell them
    // apart (UX audit, 2026-11-10): one teaches, the other starts a project.
    project: true,
  },
];

const ShopPage = () => (
  <div className="shop">
    <Seo
      title="Shop | Switch Case Studio"
      description="WordPress themes by Switch Case Studio, and one-to-one office hours on SEO, design and code. Free student hours every month."
      path="/shop"
    />
    <header className="shop__head">
      <p className="shop__kicker">Shop</p>
      <h1>Things we made, and time we share.</h1>
    </header>

    {GROUPS.map((group) => (
      <section className="shop__group" key={group.title} aria-labelledby={`shop-${group.kind}`}>
        <div className="shop__group-head">
          <h2 id={`shop-${group.kind}`}>{group.title}</h2>
          <p>{group.note}</p>
        </div>
        <ul className="shop__grid">
          {shop.items
            .filter((item) => item.kind === group.kind || (group.also || []).includes(item.kind))
            .map((item) => (
              <li className={`shop-card ${item.image ? 'has-image' : ''}`} key={item.slug}>
                {item.image && (
                  <img
                    className="shop-card__image"
                    src={item.image}
                    alt=""
                    width="1600"
                    height="1080"
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <div className="shop-card__body">
                  <div className="shop-card__top">
                    <h3>{item.name}</h3>
                    <span className="shop-card__price">
                      {item.price}
                      {item.priceNote && <span className="shop-card__price-note">{item.priceNote}</span>}
                    </span>
                  </div>
                  <p>{item.blurb}</p>
                  <div className="shop-card__actions">
                    <ItemLink item={item} />
                    {/* The theme running on a real site, so a buyer sees what
                        they get before the button (owner, 2026-11-27). */}
                    {item.demo && (
                      <a className="shop-card__demo" data-cursor="Visit" href={item.demo.url} target="_blank" rel="noopener noreferrer">
                        {item.demo.label}
                      </a>
                    )}
                  </div>
                </div>
              </li>
            ))}
        </ul>
        {group.project && (
          <p className="shop__project">
            Hiring us for a project? That call is free and takes {BOOK_CALL_LENGTH}.{' '}
            <BookCallCta className="shop__project-link" />
          </p>
        )}
      </section>
    ))}

    <p className="shop__project">
      The projects we built for ourselves, the open-source ones included, are in the{' '}
      <Link className="shop__project-link" to="/lab">
        Lab
      </Link>
      .
    </p>
  </div>
);

export default ShopPage;
