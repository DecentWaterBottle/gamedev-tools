import type { Item } from '@gamedev-tools/format';
import { TextInput } from '@gamedev-tools/ui';
import type { CSSProperties } from 'react';
import { ItemIcon } from './Icon.tsx';
import { iconOf, RARITIES, rarityOf } from './loot.ts';

/** Gives an element the colour of an item's rarity, as `--rarity`. */
export const rarityStyle = (item?: Item) =>
  ({ '--rarity': item ? `var(${rarityOf(item).color})` : 'var(--ink)' }) as CSSProperties;

interface ItemFieldsProps {
  item: Item;
  onChange: (changes: Partial<Item>) => void;
  onIcon: () => void;
}

/** An item's drawing, name and rarity. The same in a loot table and in the list of items. */
export const ItemFields = ({ item, onChange, onIcon }: ItemFieldsProps) => (
  <>
    <button
      type="button"
      className="chip"
      title="Change icon"
      aria-label={`Change the icon of ${item.name}`}
      onClick={onIcon}
    >
      <ItemIcon icon={iconOf(item)} />
    </button>
    <TextInput
      className="ui-input name"
      label="Name"
      value={item.name}
      onChange={(name) => {
        onChange({ name });
      }}
    />
    <select
      className="ui-input rarity"
      aria-label={`Rarity of ${item.name}`}
      value={rarityOf(item).id}
      onChange={(event) => {
        onChange({ rarity: event.target.value });
      }}
    >
      {RARITIES.map(({ id, label }) => (
        <option key={id} value={id}>
          {label}
        </option>
      ))}
    </select>
  </>
);
