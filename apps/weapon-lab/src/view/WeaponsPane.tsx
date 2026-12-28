import { gunFor } from '@gamedev-tools/pixel';
import { Button, EntityRow, Pane, seriesColor } from '@gamedev-tools/ui';
import { useState } from 'react';
import { addWeapon, changeView, deleteWeapon } from '../state/changes.ts';
import { selectedWeapon, weaponsOf, type Lab, type Update } from '../state/lab.ts';
import { PRESETS } from '../state/presets.ts';
import { GunIcon } from './GunIcon.tsx';
import { hide, MAX_SHOWN, show } from '../state/view.ts';

/** Grey when all the chart colours are taken. */
export function weaponColor({ view }: Lab, id: string): string {
  const slot = view.slots[id];
  return slot === undefined ? 'var(--control-border)' : seriesColor(slot);
}

export function WeaponsPane({ lab, update }: { lab: Lab; update: Update }) {
  const [adding, setAdding] = useState(false);
  const { view } = lab;
  const weapons = weaponsOf(lab.project);
  const full = view.shown.length >= MAX_SHOWN;

  return (
    <div className="side">
      <Pane title="Weapons" note="Tick to compare">
        <div className="stack">
          <p className="ui-note">Click a name to edit.</p>
          <div>
            {weapons.map(({ id, name, weapon }) => {
              const shown = view.shown.includes(id);
              return (
                <EntityRow
                  key={id}
                  name={name}
                  {...(weapon.archetype === undefined ? {} : { type: weapon.archetype })}
                  icon={
                    <GunIcon gun={gunFor(weapon.archetype, name)} color={weaponColor(lab, id)} />
                  }
                  shown={shown}
                  showDisabled={full && !shown}
                  onShownChange={(on) => {
                    update((l) => ({ ...l, view: on ? show(l.view, id) : hide(l.view, id) }));
                  }}
                  selected={view.selected === id}
                  onSelect={() => {
                    update((l) => changeView(l, { selected: id }));
                  }}
                />
              );
            })}
          </div>
          {full && weapons.length > MAX_SHOWN && (
            <p className="ui-note">The chart holds {MAX_SHOWN} weapons.</p>
          )}
          <div className="row">
            <Button
              aria-expanded={adding}
              onClick={() => {
                setAdding(!adding);
              }}
            >
              Add weapon
            </Button>
            <Button
              onClick={() => {
                update((l) => {
                  const weapon = selectedWeapon(l);
                  return addWeapon(l, weapon, `${weapon.name.slice(0, 95)} copy`);
                });
              }}
            >
              Duplicate
            </Button>
            <Button
              disabled={weapons.length < 2}
              onClick={() => {
                update(deleteWeapon);
              }}
            >
              Delete
            </Button>
          </div>
          {adding && (
            <div className="presets" role="group" aria-label="Presets">
              <span className="ui-note">Presets</span>
              {PRESETS.map(({ label, weapon }) => (
                <Button
                  key={label}
                  onClick={() => {
                    setAdding(false);
                    update((l) => addWeapon(l, weapon, weapon.name));
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </Pane>
    </div>
  );
}
