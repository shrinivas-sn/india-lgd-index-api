import React, { useState } from 'react';
import about from '../content/about.json';
import identity from '../content/identity.json';

export default function AboutPage() {
  const { person, contact, project, portfolio = [] } = identity;
  const [selectedId, setSelectedId] = useState(contact.categories[0]?.id || 'bug');
  const selected = contact.categories.find((c) => c.id === selectedId) || contact.categories[0];

  const subject = encodeURIComponent(`[${project.slug}] ${selected.label}`);
  const body = encodeURIComponent(selected.fields.map((f) => `${f}:\n\n`).join(''));
  const mailHref = `mailto:${contact.primaryEmail}?subject=${subject}&body=${body}`;

  return (
    <div className="page about-page">
      <article className="panel about-article">
        <header className="about-header">
          <h1 className="about-h1">{`About ${project.name}`}</h1>
          <p className="lede">{about.summary}</p>
        </header>

        <section>
          <h2>Why this API exists</h2>
          <p>{about.problem}</p>
          <p>{about.whyBuilt}</p>
        </section>

        <section>
          <h2>Who it is for</h2>
          <ul className="about-list">
            {about.audiences.map((audience) => (
              <li key={audience}>{audience}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2>How the data is made</h2>
          <p>{about.howMade}</p>
          <p>
            {'Source: '}
            {project.sourceUrl ? (
              <a href={project.sourceUrl} target="_blank" rel="noopener noreferrer">
                {project.sourceName}
              </a>
            ) : (
              project.sourceName
            )}
            {project.sourceLicense ? ` — ${project.sourceLicense}` : ''}
          </p>
        </section>

        {Array.isArray(project.notProvided) && project.notProvided.length > 0 ? (
          <section>
            <h2>What it does not cover</h2>
            <ul className="about-list">
              {project.notProvided.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <section>
          <h2>Creator &amp; source code</h2>
          <dl className="about-dl">
            <div>
              <dt>Built by</dt>
              <dd>{person.name}</dd>
            </div>
            <div>
              <dt>Website</dt>
              <dd>
                <a href={person.url} target="_blank" rel="noopener noreferrer">
                  {person.url}
                </a>
              </dd>
            </div>
            <div>
              <dt>Source code</dt>
              <dd>
                <a href={project.repo} target="_blank" rel="noopener noreferrer">
                  {project.repo}
                </a>
              </dd>
            </div>
          </dl>
        </section>

        <section id="contact">
          <h2>Contact</h2>
          <p>Pick what fits your message to pre-fill an email with the fields I need to act on it.</p>

          <div className="about-tabs" role="tablist" aria-label="Contact topic">
            {contact.categories.map((cat) => {
              const isSelected = cat.id === selected.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedId(cat.id)}
                  className={isSelected ? 'btn btn-primary' : 'btn'}
                  style={{ minHeight: '44px' }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="about-panel">
            <h3 style={{ marginTop: 0 }}>{selected.label}</h3>
            <p style={{ color: 'var(--ink-soft)' }}>{selected.when}</p>

            <p className="field-label" style={{ marginTop: '14px' }}>What to include</p>
            <ul className="about-list">
              {selected.fields.map((field) => (
                <li key={field}>{field}</li>
              ))}
            </ul>

            <div className="btn-row">
              <a href={mailHref} className="btn btn-primary" style={{ minHeight: '44px' }}>
                {`Compose email — ${contact.primaryEmail}`}
              </a>
              {project.repo ? (
                <a
                  href={`${project.repo}/issues/new`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  style={{ minHeight: '44px' }}
                >
                  Open GitHub issue
                </a>
              ) : null}
            </div>

            <p style={{ marginTop: '14px', marginBottom: 0, fontSize: '0.9rem', color: 'var(--ink-soft)' }}>
              {'Backup email if the primary address bounces: '}
              <a href={`mailto:${contact.secondaryEmail}`}>{contact.secondaryEmail}</a>
            </p>
          </div>
        </section>

        {portfolio.length > 0 ? (
          <section id="more-apis" aria-labelledby="more-apis-title">
            <h2 id="more-apis-title">{`More free India data APIs by ${person.name}`}</h2>
            <ul className="about-list">
              {portfolio.map((p) => (
                <li key={p.portal}>
                  <a href={p.portal}>{p.name}</a>
                  {` — ${p.oneLiner}${p.category ? ` (${p.category})` : ''}`}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="about-updated">{`Last updated: ${about.updated}`}</p>
      </article>
    </div>
  );
}
