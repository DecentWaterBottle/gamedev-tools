import { BRAND_NAME, SITE_URL } from './brand.ts';

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

const AUTHOR = { '@type': 'Person', name: 'Jack Carter', url: 'https://jackcarter.dev' };

/**
 * Adds what search engines and link previews need to a page, from its own title and description.
 * `tool` is the tool's folder on the site. Leave it out for the landing page.
 */
export function withSearchTags(html: string, tool?: string): string {
  const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
  const description = /name="description"\s+content="([^"]+)"/.exec(html)?.[1];
  if (title === undefined || description === undefined) {
    throw new Error('The page needs a title and a description');
  }
  const url = tool === undefined ? `${SITE_URL}/` : `${SITE_URL}/${tool}/`;
  const image = `${SITE_URL}/preview${tool === undefined ? '' : `-${tool}`}.png`;
  const about =
    tool === undefined
      ? { '@type': 'WebSite', name: BRAND_NAME }
      : {
          '@type': 'WebApplication',
          name: title.split(':')[0],
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Any',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
          image,
        };
  const data = { '@context': 'https://schema.org', ...about, url, description, author: AUTHOR };
  const properties = {
    'og:type': 'website',
    'og:site_name': escape(BRAND_NAME),
    'og:title': title,
    'og:description': description,
    'og:url': url,
    'og:image': image,
    'og:image:width': '1200',
    'og:image:height': '630',
  };
  const tags = [
    `<link rel="canonical" href="${url}" />`,
    ...Object.entries(properties).map(
      ([property, content]) => `<meta property="${property}" content="${content}" />`,
    ),
    '<meta name="twitter:card" content="summary_large_image" />',
    `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`,
  ];
  return html.replace('</head>', () => `  ${tags.join('\n    ')}\n  </head>`);
}

/** The Vite plugin for it. */
export const searchTags = (tool?: string) => ({
  name: 'search-tags',
  transformIndexHtml: {
    // After the landing page's own changes, such as filling in the name
    order: 'post' as const,
    handler: (html: string, { path }: { path: string }) =>
      path.endsWith('404.html') ? html : withSearchTags(html, tool),
  },
});
