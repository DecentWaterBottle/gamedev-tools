// Puts every built app into one folder, laid out as the website: the hub at the root and each tool
// at its own path. Run it after `pnpm run build`.
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const site = join(root, 'dist');
const apps = readdirSync(join(root, 'apps'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

rmSync(site, { recursive: true, force: true });
for (const app of apps) {
  const built = join(root, 'apps', app, 'dist');
  if (!existsSync(join(built, 'index.html'))) throw new Error(`apps/${app} has not been built`);
  cpSync(built, app === 'hub' ? site : join(site, app), { recursive: true });
}

// The licences of everything that is bundled have to be published with it.
const fontLicence = join(root, 'packages/ui/node_modules/@fontsource-variable/archivo/LICENSE');
writeFileSync(
  join(site, 'licences.txt'),
  [
    readFileSync(join(root, 'LICENSE'), 'utf8'),
    `Archivo font\n\n${readFileSync(fontLicence, 'utf8')}`,
    ...apps
      .map((app) => join(site, app, 'licences.md'))
      .filter((file) => existsSync(file))
      .map((file) => readFileSync(file, 'utf8')),
  ].join('\n\n---\n\n'),
);

console.log(`Assembled ${apps.join(', ')} into dist/`);
