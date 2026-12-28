# Loot Tables

Set what crates and enemies drop, open them, and see how long rare items take to find.

```sh
pnpm --filter @gamedev-tools/loot-tables dev
```

- `src/loot.ts` has the odds. They are exact. Only opening a table uses random numbers.
- `src/project.ts` has every change that can be made to a project.
- `src/files.ts` opens files and saves in the browser.

Items and loot tables are part of the shared [project file](../../packages/format). Weapons can be
brought in from Weapon Lab, and Weapon Lab keeps the loot tables of a file it opens.

The drawings of items and containers are in `packages/pixel`.
