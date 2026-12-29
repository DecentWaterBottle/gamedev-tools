# gamedev-tools

Free, open-source browser tools for game developers. They run at
[tools.jackcarter.dev](https://tools.jackcarter.dev), with nothing to install and no account.

- [Weapon Lab](https://tools.jackcarter.dev/weapon-lab/): compare weapons by time to kill and damage,
  across range and armour.
- [Scope Cutter](https://tools.jackcarter.dev/scope-cutter/): cut features and see when your game can
  ship.
- [Loot Tables](https://tools.jackcarter.dev/loot-tables/): set what crates and enemies drop, and see
  how long rare items take to find.
- [Economy Simulator](https://tools.jackcarter.dev/economy-sim/): set prices by when players can
  afford things.

**Status:** early development. The project file format can still change.

## Development

You need Node 24 or newer and [pnpm](https://pnpm.io/installation).

```sh
pnpm install
pnpm dev         # the whole site at http://localhost:5173, updating as you edit

pnpm run check   # everything CI runs: formatting, lint, types, tests, build
pnpm run format  # fix formatting
```

Every push to `main` that passes the checks is published to the site.

| Folder      | Contents                                                  |
| ----------- | --------------------------------------------------------- |
| `packages/` | Code shared between tools: data format, UI, platform code |
| `apps/`     | One folder per tool, plus the landing page                |

## Licence

[MIT](LICENSE)
