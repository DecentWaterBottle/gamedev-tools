import { describe, expect, it } from 'vitest';
import { SITE_URL } from './brand.ts';
import { withSearchTags } from './searchTags.ts';

const page = `<html><head>
<title>Loot Tables: drop rate calculator</title>
<meta
  name="description"
  content="Weigh &amp; open."
/>
</head><body></body></html>`;

describe('withSearchTags', () => {
  it('describes a tool, with its own address and picture', () => {
    const html = withSearchTags(page, 'loot-tables');
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/loot-tables/" />`);
    expect(html).toContain(
      '<meta property="og:title" content="Loot Tables: drop rate calculator" />',
    );
    expect(html).toContain('<meta property="og:description" content="Weigh &amp; open." />');
    expect(html).toContain(`content="${SITE_URL}/preview-loot-tables.png"`);
    const data: unknown = JSON.parse(/ld\+json">(.*)<\/script>/.exec(html)?.[1] ?? '');
    expect(data).toMatchObject({ '@type': 'WebApplication', name: 'Loot Tables' });
  });

  it('describes the landing page', () => {
    const html = withSearchTags(page);
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/" />`);
    expect(html).toContain('"@type":"WebSite"');
  });

  it('needs a title and a description', () => {
    expect(() => withSearchTags('<head></head>')).toThrow('title');
  });
});
