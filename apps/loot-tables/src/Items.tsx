import { savedProject, type Item } from '@gamedev-tools/format';
import { loadText, watchStorage } from '@gamedev-tools/platform';
import { Button, Pane } from '@gamedev-tools/ui';
import { useMemo, useState, useSyncExternalStore } from 'react';
import type { Picking } from './Editor.tsx';
import { OTHER_TOOLS } from './files.ts';
import { ItemFields, rarityStyle } from './ItemFields.tsx';
import { chanceOf } from './loot.ts';
import {
  addItem,
  addItems,
  missingItems,
  newItem,
  setItem,
  type Change,
  type LootProject,
} from './project.ts';
import { percentText } from './text.ts';

/** Adds every item another tool saved in this browser. Hidden when there's nothing to add. */
function AddFrom({
  name,
  storageKey,
  project,
  onChange,
}: { name: string; storageKey: string } & Pick<ItemsProps, 'project' | 'onChange'>) {
  const saved = useSyncExternalStore(watchStorage, () => loadText(storageKey));
  const other = useMemo(() => savedProject(saved), [saved]);
  const count = other ? missingItems(project, other).length : 0;
  if (!other || count === 0) return null;
  return (
    <Button
      onClick={() => {
        onChange(addItems(other));
      }}
    >
      Add {count} from {name}
    </Button>
  );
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
        {OTHER_TOOLS.map(({ name, key }) => (
          <AddFrom key={key} name={name} storageKey={key} {...{ project, onChange }} />
        ))}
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
