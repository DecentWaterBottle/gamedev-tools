# gamedev-tools

Free, open-source browser tools for game developers. They run at
[tools.jackcarter.dev](https://tools.jackcarter.dev), with nothing to install and no account.

- [Weapon Lab](https://tools.jackcarter.dev/weapon-lab/): compare weapons by time to kill and damage,
  across range and armour.

**Status:** early development. The project file format can still change.

## Development

You need Node 24 or newer and [pnpm](https://pnpm.io/installation).

```sh
pnpm install
pnpm run check   # everything CI runs: formatting, lint, types, tests, build
pnpm run format  # fix formatting

pnpm --filter @gamedev-tools/weapon-lab dev  # work on one tool
```

Every push to `main` that passes the checks is published to the site.

| Folder      | Contents                                                  |
| ----------- | --------------------------------------------------------- |
| `packages/` | Code shared between tools: data format, UI, platform code |
| `apps/`     | One folder per tool, plus the landing page                |

## Licence

[MIT](LICENSE)
