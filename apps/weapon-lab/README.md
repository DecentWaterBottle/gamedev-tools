# Weapon Lab

Compare weapons by time to kill, shots to kill and damage, across range and armour.

```sh
pnpm --filter @gamedev-tools/weapon-lab dev
```

- `src/model` has the calculations.
- `src/state` has the project, what is on screen, and every change that can be made to them.
- `src/view` has the screens.

`pnpm run build` makes two versions: `dist/` for the website, and `dist-artifact/`, a single HTML
file to publish as a Claude artifact.

## How it is worked out

```
shot damage = damage × falloff × body part × armour × projectiles
armour      = 1 − reduction × (1 − share that gets through)
```

- The share that gets through is read from the penetration curve, at the weapon's penetration minus
  the armour's rating.
- Armour only counts on the body parts it protects.
- Shots to kill is health divided by shot damage, rounded up.
- Time to kill starts at the first shot, so a one-shot kill takes 0 ms. Reloads are included.
- Damage per second is the average over a full magazine and its reload.

Every shot and every pellet is assumed to hit. Spread, recoil and bullet travel time are not
included.
