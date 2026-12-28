import { gunFor, gunOf, GUNS } from '@gamedev-tools/pixel';
import { Button, Dialog, SERIES_NAMES, SERIES_SLOTS, seriesColor } from '@gamedev-tools/ui';
import { useState } from 'react';
import { setIcon } from '../state/changes.ts';
import { selectedWeapon, weaponsOf, type Lab, type Update } from '../state/lab.ts';
import { canTake, ownerOf, recolor } from '../state/view.ts';
import { GunIcon } from './GunIcon.tsx';
import { weaponColor } from './WeaponsPane.tsx';

/** Shows the selected weapon's icon, with a button to change its drawing and colour. */
export function IconPicker({ lab, update }: { lab: Lab; update: Update }) {
  const [open, setOpen] = useState(false);
  const item = selectedWeapon(lab);
  const { id, name, weapon } = item;
  const color = weaponColor(lab, id);
  const chosen = GUNS.find((gun) => gun.id === weapon.icon)?.id ?? null;
  const slotsFull = SERIES_SLOTS.every((slot) => !canTake(lab.view, id, slot));
  const options = [{ id: null, label: 'Automatic' }, ...GUNS];

  return (
    <div>
      <div className="ui-label">Icon</div>
      <div className="icon-now">
        <GunIcon gun={gunOf(item)} color={color} />
        <Button
          aria-label="Change icon"
          onClick={() => {
            setOpen(true);
          }}
        >
          Change
        </Button>
      </div>
      <Dialog
        title={`Icon for ${name}`}
        open={open}
        onClose={() => {
          setOpen(false);
        }}
      >
        <div role="group" aria-label="Colour">
          <h3 className="ui-section">Colour</h3>
          <div className="swatches">
            {SERIES_SLOTS.map((slot) => {
              const ownerId = ownerOf(lab.view, slot);
              const owner = weaponsOf(lab.project).find((w) => w.id === ownerId && w.id !== id);
              const label = SERIES_NAMES[slot] + (owner ? `, used by ${owner.name}` : '');
              return (
                <Button
                  key={slot}
                  aria-label={label}
                  title={label}
                  pressed={lab.view.slots[id] === slot}
                  disabled={!canTake(lab.view, id, slot)}
                  onClick={() => {
                    update((l) => ({ ...l, view: recolor(l.view, id, slot) }));
                  }}
                >
                  <i style={{ background: seriesColor(slot) }} />
                </Button>
              );
            })}
          </div>
          <p className="ui-note">
            {slotsFull
              ? 'All eight colours are on the chart. Untick a weapon to free one.'
              : 'The chart uses it too. If another weapon has the colour, they swap.'}
          </p>
        </div>
        <div role="group" aria-label="Drawing">
          <h3 className="ui-section">Drawing</h3>
          <div className="icons">
            {options.map((option) => (
              <Button
                key={option.label}
                pressed={option.id === chosen}
                onClick={() => {
                  update((l) => setIcon(l, option.id));
                }}
              >
                <GunIcon gun={option.id ?? gunFor(weapon.archetype, name)} color={color} />
                {option.label}
              </Button>
            ))}
          </div>
          <p className="ui-note">Automatic goes by the weapon&apos;s type, then its name.</p>
        </div>
      </Dialog>
    </div>
  );
}
