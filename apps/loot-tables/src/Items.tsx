import type { Item } from '@gamedev-tools/format';
import { loadText } from '@gamedev-tools/platform';
import { Button, Pane } from '@gamedev-tools/ui';
import { useMemo, useState, useSyncExternalStore } from 'react';
import type { Picking } from './Editor.tsx';
import { WEAPON_LAB_KEY, weaponLabProject } from './files.ts';
import { ItemFields, rarityStyle } from './ItemFields.tsx';
import { chanceOf } from './loot.ts';
import {
  addItem,
  addWeapons,
  missingWeapons,
  newItem,
  setItem,
  type Change,
  type LootProject,
} from './project.ts';
import { percentText } from './text.ts';

/** Changes made in another tab arrive as storage events. */
function watchStorage(onChange: () => void) {
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener('storage', onChange);
  };
}

interface ItemsProps {
  project: LootProject;
  onChange: (change: Change) => void;
  /** Shows an item's odds in a table. */
  onShow: (tableId: string, itemId: string) => void;
  onDelete: (item: Item) => void;
  onPick: (picking: Picking) => void;
}

/** Every item in the project, and where each one drops. */
export function Items({ project, onChange, onShow, onDelete, onPick }: ItemsProps) {
  const { items, lootTables } = project;
  const [search, setSearch] = useState('');
  const saved = useSyncExternalStore(watchStorage, () => loadText(WEAPON_LAB_KEY));
  const weaponLab = useMemo(() => weaponLabProject(saved), [saved]);
  const weapons = weaponLab ? missingWeapons(project, weaponLab).length : 0;
  const shown = items.filter(({ name }) =>
    name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <Pane title="Items" note="Shared by all your tables">
      <div className="item-bar">
        <input
          type="search"
          className="ui-input search"
          placeholder="Search items"
          aria-label="Search items"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
          }}
        />
        <Button
          onClick={() => {
            const item = newItem();
            setSearch('');
            onChange(addItem(item));
            onPick({ item: item.id });
          }}
        >
          New item
        </Button>
        {weaponLab && weapons > 0 && (
          <Button
            onClick={() => {
              onChange(addWeapons(weaponLab));
            }}
          >
            Add {weapons} from Weapon Lab
          </Button>
        )}
      </div>
      <div className="rows items">
        <div className="row head" aria-hidden="true">
          <span />
          <span>Item</span>
          <span>Rarity</span>
          <span>Drops from</span>
        </div>
        {shown.map((item) => {
          const from = lootTables
            .map(({ id, name }) => ({ id, name, chance: chanceOf(lootTables, id, item.id) }))
            .filter(({ chance }) => chance > 0);
          return (
            <div
              key={item.id}
              role="group"
              aria-label={item.name}
              className="row"
              style={rarityStyle(item)}
            >
              <ItemFields
                item={item}
                onChange={(changes) => {
                  onChange(setItem(item.id, changes));
                }}
                onIcon={() => {
                  onPick({ item: item.id });
                }}
              />
              <span className="from">
                {from.map(({ id, name, chance }) => (
                  <button
                    key={id}
                    type="button"
                    className="link"
                    onClick={() => {
                      onShow(id, item.id);
                    }}
                  >
                    {name} {percentText(chance)}
                  </button>
                ))}
                {from.length === 0 && <span className="kind">Nothing yet</span>}
              </span>
              <button
                type="button"
                className="remove"
                aria-label={`Delete ${item.name}`}
                onClick={() => {
                  onDelete(item);
                }}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
      {shown.length === 0 && (
        <p className="none">{items.length === 0 ? 'No items yet.' : 'No item matches that.'}</p>
      )}
    </Pane>
  );
}
