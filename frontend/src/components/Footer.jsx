import React from 'react';
import { Link } from 'react-router-dom';
import identity from '../content/identity.json';

export default function Footer() {
  const { person, project } = identity;
  return (
    <footer className="footer">
      <div className="footer-inner footer-grid">
        <div>
          <p className="footer-byline">
            {`${project.name} · Built and maintained by `}
            <a href={person.url} target="_blank" rel="noopener noreferrer">
              {person.name}
            </a>
          </p>
          <p className="footer-source">
            Data © Ministry of Panchayati Raj, Government of India —{' '}
            <a href="https://lgdirectory.gov.in/" target="_blank" rel="noreferrer">
              Local Government Directory
            </a>
            . Mirrored from{' '}
            <a href="https://github.com/ramSeraph/opendata" target="_blank" rel="noreferrer">
              ramSeraph/opendata
            </a>
            . Licensed under the{' '}
            <a
              href="https://data.gov.in/government-open-data-license-india"
              target="_blank"
              rel="noreferrer"
            >
              Government Open Data License – India (GODL)
            </a>
            .
          </p>
        </div>

        <nav aria-label="Footer navigation" className="footer-nav">
          <Link to="/about">About &amp; contact</Link>
          <a href={project.repo} target="_blank" rel="noopener noreferrer">
            Source on GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
