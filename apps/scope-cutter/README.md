# Scope Cutter

List a game's features, cut the ones it can live without, and see when it can ship.

```sh
pnpm --filter @gamedev-tools/scope-cutter dev
```

- `src/plan.ts` has the plan, every change that can be made to it, and the dates.
- `src/files.ts` has the file format, and saving in the browser.

The ship date is today plus the unfinished hours above the line divided by the hours a week, rounded up to a
whole day. Holidays, bugs and low estimates are not included.
