# Economy Simulator

Set what players earn and spend, and see when they can afford things. Drag an item to another time
to get the price for it.

```sh
pnpm --filter @gamedev-tools/economy-sim dev
```

- `src/economy.ts` plays the game and works out prices. The answers are for average luck. `playMany`
  plays it with random luck, and gives the same answer every time.
- `src/priceList.ts` searches the price list, reads pasted ones, and works out how long things take to
  earn. The list is every item in the project that isn't something players save up for.
- `src/examples.ts` has the example games.
- `src/unit.ts` shows everything in hours, or in games of a set length. It's always kept in hours.
- `src/road.ts` draws the road. The landing page uses it too.
- `src/Timeline.tsx` keeps the road and the chart below it in step, and scrolls them together.
  `src/ticks.ts` works out how much fits on the screen.
- `src/project.ts` turns the economy into the shared project file and back.
- `src/files.ts` opens files and saves in the browser.

Items, their prices and the economy are part of the shared [project file](../../packages/format).
Items can be brought in from Loot Tables and Weapon Lab.
