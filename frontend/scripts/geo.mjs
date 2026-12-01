const MONTHS = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

export function toIsoDate(value, fallback = '2026-09-15') {
  const s = String(value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const match = s.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (match) {
    const mon = MONTHS[match[1].slice(0, 3).toLowerCase()];
    if (mon) return `${match[2]}-${mon}-01`;
  }
  return fallback;
}

export function stripHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|li|tr|h[1-6]|pre|blockquote|section|article)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildLlmsTxt({ manifest, guides = [], portalUrl }) {
  const portal = (portalUrl || manifest?.deploy?.portal_url || '').replace(/\/+$/, '');
  const apiBase = (manifest?.deploy?.api_base_url || portal).replace(/\/+$/, '');
  const apiRoutes = (manifest?.routes || []).filter((r) => r.kind === 'api');

  const lines = [
    `# ${manifest.name}`,
    '',
    `> ${manifest.one_liner}`,
    '',
    '## Docs',
    '',
    `- [API Documentation](${portal}/docs): Endpoints, query parameters, response schemas, and examples`,
    ...guides.map((g) => `- [${g.title}](${portal}/guides/${g.id}): ${g.summary}`),
    `- [OpenAPI 3.1 Specification](${portal}/openapi.json): Machine-readable API specification`,
    '',
    '## Endpoints',
    '',
    ...apiRoutes.map((r) => `- \`GET ${apiBase}${r.path}\``),
    '',
    '## Data',
    '',
    `- Source: ${manifest.source?.name || ''} (${manifest.source?.url || ''})`,
    `- Licence: ${manifest.source?.license || 'MIT'}`,
  ];

  if (Array.isArray(manifest.not_provided) && manifest.not_provided.length > 0) {
    lines.push('- Not provided:');
    for (const item of manifest.not_provided) {
      lines.push(`  - ${item}`);
    }
  }

  return `${lines.join('\n')}\n`;
}

export function buildLlmsFullTxt({ manifest, guides = [], portalUrl, docsBody = '', guideBodies = [] }) {
  const header = buildLlmsTxt({ manifest, guides, portalUrl }).trimEnd();
  const sections = [header, '', '---', '', '## Documentation Page (/docs)', '', docsBody.trim()];
  for (const g of guideBodies) {
    sections.push('', '---', '', `## Guide: ${g.title} (/guides/${g.id})`, '', g.text.trim());
  }
  return `${sections.join('\n')}\n`;
}

export function buildTechArticleJsonLd({ guide, siteName, siteUrl, buildDate }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: guide.title,
    description: guide.summary,
    datePublished: toIsoDate(guide.date),
    dateModified: buildDate,
    inLanguage: 'en-IN',
    author: { '@type': 'Organization', name: siteName },
    publisher: { '@type': 'Organization', name: siteName },
    ...(siteUrl ? { mainEntityOfPage: `${siteUrl}/guides/${guide.id}`, image: `${siteUrl}/og-image.png` } : {}),
  };
}

export function buildBreadcrumbListJsonLd({ route, label, siteUrl }) {
  const base = (siteUrl || '').replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', ...(base ? { item: `${base}/` } : {}) },
      { '@type': 'ListItem', position: 2, name: label, ...(base ? { item: `${base}${route}` } : {}) },
    ],
  };
}
