# Weapon Lab

Compare weapons by time to kill, shots to kill and damage, across range and armour.

Only the calculations exist so far, in `src/model`. The screens come next.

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
