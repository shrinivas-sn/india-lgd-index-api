import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer, loadEnv } from 'vite';
import {
  buildAboutPageGraph,
  buildBreadcrumbListJsonLd,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildTechArticleJsonLd,
  buildWebApiGraph,
  jsonLdScript,
  stripHtml,
} from './geo.mjs';

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(projectDir, 'dist');
const manifest = JSON.parse(await fs.readFile(path.join(projectDir, '..', 'api.json'), 'utf8'));
const identity = JSON.parse(await fs.readFile(path.join(projectDir, 'src', 'content', 'identity.json'), 'utf8'));
const about = JSON.parse(await fs.readFile(path.join(projectDir, 'src', 'content', 'about.json'), 'utf8'));
const buildDate = '2026-12-01';
const fileEnv = loadEnv('production', projectDir, '');
const productionHost = process.env.SITE_URL || fileEnv.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) || 'https://india-lgd-index-api.vercel.app';
if (!productionHost) throw new Error('Set SITE_URL or VERCEL_PROJECT_PRODUCTION_URL before building.');
const siteUrl = new URL(productionHost);
if (siteUrl.protocol !== 'https:' || siteUrl.pathname !== '/' || siteUrl.search || siteUrl.hash) {
  throw new Error('SITE_URL must be an HTTPS origin without a path, query, or fragment.');
}
const apiBaseUrl = process.env.VITE_API_BASE_URL || fileEnv.VITE_API_BASE_URL || siteUrl.origin;
if (!apiBaseUrl || !/^https:\/\/[^/]+\/?$/.test(apiBaseUrl)) {
  throw new Error('Set VITE_API_BASE_URL to an HTTPS API origin before building.');
}
process.env.VITE_API_BASE_URL = apiBaseUrl;

const preview = process.env.VERCEL_ENV === 'preview';
const escapeXml = (value) => value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const template = await fs.readFile(path.join(distDir, 'index.html'), 'utf8');
const vite = await createServer({ root: projectDir, server: { middlewareMode: true }, appType: 'custom', mode: 'production' });

try {
  const { AppContent } = await vite.ssrLoadModule('/src/App.jsx');
  const { LGD_GUIDES } = await vite.ssrLoadModule('/src/content/guidesData.js');
  const mainPages = [
    { route: '/', file: path.join(distDir, 'index.html'), title: 'LGD Code API — Free India State, District, Block Codes', description: 'Free, keyless LGD code API: look up official Local Government Directory codes for Indian states, districts, sub-districts and blocks as JSON.' },
    { route: '/docs', file: path.join(distDir, 'docs', 'index.html'), title: 'API documentation — India LGD Index', description: 'Developer reference for five keyless India LGD endpoints, filters, errors, rate limits and data attribution.' },
    { route: '/lgd-code-list', file: path.join(distDir, 'lgd-code-list', 'index.html'), title: 'LGD Code List — District Wise, All Indian States (Free)', description: 'District-wise LGD code list for every Indian state from the Local Government Directory, with sub-district and block codes. Free JSON API too.' },
    { route: '/guides', file: path.join(distDir, 'guides', 'index.html'), title: 'Technical Guides & SEO Reference — India LGD Index', description: 'Authoritative developer guides for India Local Government Directory, Census mappings, and KYC address verification.' },
    { route: '/about', file: path.join(distDir, 'about', 'index.html'), title: `About — ${manifest.name}`, description: about.summary },
  ];
  const guideSeo = {
    'why-india-needs-free-lgd-api': {
      title: 'Why India Needs an Open LGD API — India LGD Index',
      description: 'Structure of India’s Local Government Directory (LGD) and how to query states, districts, sub-districts, and blocks keylessly via REST.'
    },
    'census-2011-vs-lgd-codes-mapping': {
      title: 'Census 2011 vs LGD Codes Mapping — India LGD Index'
    },
    'address-normalization-cascading-dropdowns-react': {
      title: 'Cascading LGD Dropdowns in React — India LGD Index'
    }
  };
  const guidePages = LGD_GUIDES.map((g) => ({
    route: `/guides/${g.id}`,
    file: path.join(distDir, 'guides', g.id, 'index.html'),
    title: guideSeo[g.id]?.title || `${g.title} — India LGD Index`,
    description: guideSeo[g.id]?.description || g.summary,
    guide: g,
    breadcrumbLabel: g.title,
    article: buildTechArticleJsonLd({
      guide: g,
      siteName: manifest.name,
      siteUrl: preview ? '' : siteUrl.origin,
      buildDate,
      identity,
    }),
  }));
  const breadcrumbLabels = {
    '/docs': 'API Documentation',
    '/lgd-code-list': 'LGD Code List',
    '/guides': 'Guides',
    '/about': 'About',
  };
  const pages = [...mainPages, ...guidePages];
  let docsBody = '';
  const guideBodies = [];
  for (const page of pages) {
    const body = renderToString(React.createElement(MemoryRouter, { initialEntries: [page.route] }, React.createElement(AppContent)));
    if (!body.includes('<h1')) throw new Error(`No rendered heading for ${page.route}`);
    if (page.route === '/docs') docsBody = stripHtml(body);
    if (page.guide) guideBodies.push({ id: page.guide.id, title: page.guide.title, text: stripHtml(body) });

    const canonical = new URL(page.route, siteUrl).href;
    const includeWebApi = page.route === '/' || page.route === '/docs';
    const extraLd = [];
    if (page.article) extraLd.push(page.article);
    const crumbLabel = page.breadcrumbLabel || breadcrumbLabels[page.route];
    if (crumbLabel && !preview) {
      extraLd.push(buildBreadcrumbListJsonLd({ route: page.route, label: crumbLabel, siteUrl: siteUrl.origin }));
    }

    let html = template
      .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
      .replace(/<title>[^<]*<\/title>/, `<title>${escapeXml(page.title)}</title>`)
      .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeXml(page.description)}" />`)
      .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, preview ? '' : `<link rel="canonical" href="${escapeXml(canonical)}" />`)
      .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${escapeXml(canonical)}" />`)
      .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeXml(page.title)}" />`)
      .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapeXml(page.description)}" />`)
      .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapeXml(page.title)}" />`)
      .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapeXml(page.description)}" />`);
    if (!includeWebApi) {
      html = html.replace(/[ \t]*<!--WEBAPI-LD-START-->[\s\S]*?<!--WEBAPI-LD-END-->\n?/, '');
    } else {
      html = html.replace(
        /[ \t]*<!--WEBAPI-LD-START-->[\s\S]*?<!--WEBAPI-LD-END-->/,
        `    ${jsonLdScript(buildWebApiGraph({ identity, manifest }))}`,
      );
    }
    if (page.route === '/about') {
      extraLd.push(buildAboutPageGraph({ identity, about }));
    }
    if (extraLd.length) {
      const ldScripts = extraLd
        .map((obj) => `    ${jsonLdScript(obj)}`)
        .join('\n');
      html = html.replace('</head>', `${ldScripts}\n</head>`);
    }
    if (preview) {
      html = html.replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n</head>');
    }
    await fs.mkdir(path.dirname(page.file), { recursive: true });
    await fs.writeFile(page.file, html);
  }
  const spa = template
    .replace(/[ \t]*<!--WEBAPI-LD-START-->[\s\S]*?<!--WEBAPI-LD-END-->\n?/, '')
    .replace(/<title>[^<]*<\/title>/, '<title>India LGD Index — interactive tools</title>')
    .replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n</head>');
  await fs.writeFile(path.join(distDir, 'spa.html'), spa);
  const notFoundBody = renderToString(React.createElement(MemoryRouter, { initialEntries: ['/__not-found__'] }, React.createElement(AppContent)));
  const notFound = template
    .replace('<div id="root"></div>', `<div id="root">${notFoundBody}</div>`)
    .replace(/[ \t]*<!--WEBAPI-LD-START-->[\s\S]*?<!--WEBAPI-LD-END-->\n?/, '')
    .replace(/<title>[^<]*<\/title>/, '<title>Page not found — India LGD Index</title>')
    .replace(/<meta name="description" content="[^"]*"\s*\/>/, '<meta name="description" content="This page does not exist." />')
    .replace(/\s*<link rel="canonical" href="[^"]*"\s*\/?>/, '')
    .replace(/\s*<meta property="og:url" content="[^"]*"\s*\/?>/, '')
    .replace('</head>', '    <meta name="robots" content="noindex" />\n</head>');
  await fs.writeFile(path.join(distDir, '404.html'), notFound);
  await fs.writeFile(path.join(distDir, 'robots.txt'), preview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl.href}sitemap.xml\n`);
  await fs.writeFile(
    path.join(distDir, 'llms.txt'),
    buildLlmsTxt({ manifest, guides: LGD_GUIDES, portalUrl: siteUrl.origin, identity })
  );
  await fs.writeFile(
    path.join(distDir, 'llms-full.txt'),
    buildLlmsFullTxt({ manifest, guides: LGD_GUIDES, portalUrl: siteUrl.origin, docsBody, guideBodies, identity })
  );
  if (preview) {
    // Vite copies public/sitemap.xml into dist before prerendering.
    await fs.rm(path.join(distDir, 'sitemap.xml'), { force: true });
  } else {
    const sitemapEntries = pages.map((page) => {
      const loc = new URL(page.route, siteUrl).href;
      const priority = page.route === '/' ? '1.0' : page.route.startsWith('/guides/') ? '0.8' : '0.9';
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${buildDate}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
    }).join('\n');
    await fs.writeFile(path.join(distDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`);
  }
  console.log(`Prerendered /, /docs, and /guides; generated SPA fallback, robots, llms.txt, llms-full.txt${preview ? '' : ', and sitemap'}.`);
} finally {
  await vite.close();
}
