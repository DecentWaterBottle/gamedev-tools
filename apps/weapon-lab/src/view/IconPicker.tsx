import { gunFor, gunOf, GUNS } from '@gamedev-tools/pixel';
import { Button, Dialog, SERIES_NAMES, SERIES_SLOTS, seriesColor } from '@gamedev-tools/ui';
import { useState } from 'react';
import { setColour, setIcon } from '../state/changes.ts';
import { slotOf } from '../state/colours.ts';
import { selectedWeapon, type Lab, type Update } from '../state/lab.ts';
import { GunIcon } from './GunIcon.tsx';
import { weaponColor } from './WeaponsPane.tsx';

/** Shows the selected weapon's icon, with a button to change its drawing and colour. */
export function IconPicker({ lab, update }: { lab: Lab; update: Update }) {
  const [open, setOpen] = useState(false);
  const item = selectedWeapon(lab);
  const { id, name, weapon } = item;
  const color = weaponColor(lab, id);
  const chosen = GUNS.find((gun) => gun.id === weapon.icon)?.id ?? null;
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
            {SERIES_SLOTS.map((slot) => (
              <Button
                key={slot}
                aria-label={SERIES_NAMES[slot]}
                title={SERIES_NAMES[slot]}
                pressed={slotOf(weapon) === slot}
                onClick={() => {
                  update((l) => setColour(l, slot));
                }}
              >
                <i style={{ background: seriesColor(slot) }} />
              </Button>
            ))}
          </div>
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
