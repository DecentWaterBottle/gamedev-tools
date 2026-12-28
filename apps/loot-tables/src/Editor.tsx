import type { LootTable } from '@gamedev-tools/format';
import { Button, InfoTip, NumberInput, Pane, SegmentedControl, TextField } from '@gamedev-tools/ui';
import type { ReactNode } from 'react';
import { ContainerIcon } from './Icon.tsx';
import { ItemFields, rarityStyle } from './ItemFields.tsx';
import { chanceOf } from './loot.ts';
import {
  addItem,
  addTable,
  canAdd,
  changeTable,
  copyOf,
  dropItem,
  dropTable,
  newItem,
  newTable,
  setEntry,
  setItem,
  type Change,
  type LootProject,
} from './project.ts';
import { RangeInput } from './RangeInput.tsx';
import { percentText } from './text.ts';

const MOST = 100_000;
const MOST_PICKS = 100;

export type Picking = { item: string } | { table: string };

interface EditorProps {
  project: LootProject;
  table: LootTable;
  /** The item whose odds are shown below. */
  selected: string | undefined;
  onChange: (change: Change) => void;
  onSelectItem: (id: string) => void;
  onSelectTable: (id: string) => void;
  onDeleteEntry: (id: string, name: string) => void;
  onDeleteTable: () => void;
  onPick: (picking: Picking) => void;
}

export function Editor({ project, table, selected, onChange, onPick, ...props }: EditorProps) {
  const { onSelectItem, onSelectTable, onDeleteEntry, onDeleteTable } = props;
  const { items, lootTables } = project;
  const addable = canAdd(project, table);
  const set = (changes: Partial<LootTable>) => {
    onChange(changeTable(table.id, (now) => ({ ...now, ...changes })));
  };
  const create = (added: LootTable) => {
    onChange(addTable(added));
    onSelectTable(added.id);
  };
  const add = (id: string) => {
    if (id === 'new') {
      const item = newItem();
      onChange((now) => dropItem(table.id, item.id)(addItem(item)(now)));
      onPick({ item: item.id });
    }
    const item = addable.items.find((one) => one.id === id);
    if (item) onChange(dropItem(table.id, item.id));
    const inside = addable.tables.find((one) => one.id === id);
    if (inside) onChange(dropTable(table.id, inside.id));
  };

  return (
    <Pane title="Loot table" note="Change a weight and the chances update">
      <div className="tables">
        <SegmentedControl
          label="Table"
          options={lootTables.map(({ id, name }) => ({ value: id, label: name }))}
          value={table.id}
          onChange={onSelectTable}
        />
        <Button
          onClick={() => {
            create(newTable());
          }}
        >
          New table
        </Button>
      </div>

      <div className="settings">
        <div>
          <div className="ui-label">Container</div>
          <div className="container-now">
            <i className="chip">
              <ContainerIcon id={table.icon} />
            </i>
            <Button
              aria-label="Change container"
              onClick={() => {
                onPick({ table: table.id });
              }}
            >
              Change
            </Button>
          </div>
        </div>
        <TextField
          label="Name"
          value={table.name}
          onChange={(name) => {
            set({ name });
          }}
        />
        <div className="ui-field picks">
          <div className="ui-label">
            Picks each time
            <InfoTip about="picks">
              How many things are drawn when it opens. The more weight something has, the more often
              it is drawn.
            </InfoTip>
          </div>
          <RangeInput
            key={table.id}
            of="picks"
            min={table.picksMin}
            max={table.picksMax}
            lowest={0}
            highest={MOST_PICKS}
            onChange={(picksMin, picksMax) => {
              set({ picksMin, picksMax });
            }}
          />
        </div>
        <div className="table-buttons">
          <Button
            onClick={() => {
              create(copyOf(table));
            }}
          >
            Duplicate
          </Button>
          {lootTables.length > 1 && <Button onClick={onDeleteTable}>Delete table</Button>}
        </div>
      </div>

      <div className="rows">
        <div className="row head" aria-hidden="true">
          <span />
          <span>Item</span>
          <span>Rarity</span>
          <span>Always</span>
          <span>Weight</span>
          <span>Chance</span>
          <span>Amount</span>
        </div>
        {table.entries.map((entry) => {
          const item = items.find(({ id }) => id === entry.itemId);
          const inside = lootTables.find(({ id }) => id === entry.tableId);
          const name = item?.name ?? inside?.name ?? '';
          const chance = chanceOf(lootTables, table.id, entry.itemId ?? entry.tableId ?? '');
          const change = (changes: Partial<typeof entry>) => {
            onChange(setEntry(table.id, entry.id, changes));
          };
          const odds: ReactNode = (
            <>
              <b>{percentText(chance)}</b>
              <i>
                <i style={{ width: `${String(chance * 100)}%` }} />
              </i>
            </>
          );
          return (
            <div
              key={entry.id}
              role="group"
              aria-label={name}
              className={item && item.id === selected ? 'row on' : 'row'}
              style={rarityStyle(item)}
            >
              {item && (
                <ItemFields
                  item={item}
                  onChange={(changes) => {
                    onChange(setItem(item.id, changes));
                  }}
                  onIcon={() => {
                    onPick({ item: item.id });
                  }}
                />
              )}
              {inside && (
                <>
                  <button
                    type="button"
                    className="chip"
                    title="Change container"
                    aria-label={`Change the container of ${name}`}
                    onClick={() => {
                      onPick({ table: inside.id });
                    }}
                  >
                    <ContainerIcon id={inside.icon} />
                  </button>
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      onSelectTable(inside.id);
                    }}
                  >
                    {name}
                  </button>
                  <span className="kind">Another table</span>
                </>
              )}
              <label className="tick">
                <input
                  type="checkbox"
                  aria-label={`${name} always drops`}
                  checked={entry.always}
                  onChange={(event) => {
                    change({ always: event.target.checked });
                  }}
                />
                <span>Always</span>
              </label>
              {entry.always ? (
                <span className="weight dash">–</span>
              ) : (
                <span className="weight" data-label="Weight">
                  <NumberInput
                    label={`Weight of ${name}`}
                    max={MOST}
                    value={entry.weight}
                    onChange={(weight) => {
                      change({ weight });
                    }}
                  />
                </span>
              )}
              {item ? (
                <button
                  type="button"
                  className="chance"
                  title="Show how long it takes to find"
                  aria-label={`${name}, ${percentText(chance)} chance. Show how long it takes to find`}
                  aria-pressed={item.id === selected}
                  onClick={() => {
                    onSelectItem(item.id);
                  }}
                >
                  {odds}
                </button>
              ) : (
                <span className="chance">{odds}</span>
              )}
              <span className="amount" data-label="Amount">
                <RangeInput
                  of={name}
                  min={entry.min}
                  max={entry.max}
                  lowest={1}
                  highest={MOST}
                  onChange={(min, max) => {
                    change({ min, max });
                  }}
                />
              </span>
              <button
                type="button"
                className="remove"
                aria-label={`Remove ${name}`}
                onClick={() => {
                  onDeleteEntry(entry.id, name);
                }}
              >
                ×
              </button>
            </div>
          );
        })}
        <div className="row nothing" role="group" aria-label="Nothing">
          <span className="chip empty" aria-hidden="true" />
          <span className="kind strong">Nothing</span>
          <span />
          <span />
          <span className="weight" data-label="Weight">
            <NumberInput
              label="Weight of nothing"
              max={MOST}
              value={table.nothingWeight}
              onChange={(nothingWeight) => {
                set({ nothingWeight });
              }}
            />
          </span>
        </div>
      </div>

      <select
        className="ui-input add"
        aria-label="Add to this table"
        value=""
        onChange={(event) => {
          add(event.target.value);
        }}
      >
        <option value="" disabled>
          Add…
        </option>
        <option value="new">New item</option>
        {addable.items.length > 0 && (
          <optgroup label="Items">
            {addable.items.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </optgroup>
        )}
        {addable.tables.length > 0 && (
          <optgroup label="Other tables">
            {addable.tables.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </Pane>
  );
}
