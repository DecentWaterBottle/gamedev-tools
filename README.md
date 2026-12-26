# gamedev-tools

Free, open-source browser tools for game developers. They will run at
[tools.jackcarter.dev](https://tools.jackcarter.dev), with nothing to install and no account.

**Status:** early development. The first tool, Weapon Lab, compares how weapons perform across range
and armour. Nothing is released yet.

## Development

You need Node 24 or newer and [pnpm](https://pnpm.io/installation).

```sh
pnpm install
pnpm run check   # everything CI runs: formatting, lint, types, tests, build
pnpm run format  # fix formatting
```

| Folder      | Contents                                                  |
| ----------- | --------------------------------------------------------- |
| `packages/` | Code shared between tools: data format, UI, platform code |
| `apps/`     | One folder per tool, plus the landing page                |

Both folders are added with their first package.

## Licence

[MIT](LICENSE)
