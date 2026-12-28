import type { Item, ItemId, LootEntry, LootTable, LootTableId } from '@gamedev-tools/format';

// Only types come from the format package, so the landing page can use this without loading it.

const item = (id: string, name: string, rarity: string): Item => ({
  id: id as ItemId,
  name,
  icon: id,
  rarity,
});

const drop = (id: string, weight: number, min = 1, max = min): LootEntry => ({
  id,
  itemId: id as ItemId,
  always: false,
  weight,
  min,
  max,
});

export const SAMPLE_ITEMS: Item[] = [
  item('ammo', 'Rifle ammo', 'common'),
  item('scrap', 'Scrap metal', 'common'),
  item('bandage', 'Bandage', 'common'),
  item('pills', 'Painkillers', 'common'),
  item('cash', 'Cash', 'common'),
  item('pistol', 'Pistol', 'uncommon'),
  item('scope', 'Red dot sight', 'uncommon'),
  item('papers', 'Documents', 'uncommon'),
  item('medkit', 'Medkit', 'rare'),
  item('vest', 'Armour vest', 'rare'),
  item('rifle', 'Assault rifle', 'rare'),
  item('sniper', 'Sniper rifle', 'epic'),
  item('syringe', 'Adrenaline', 'epic'),
  item('watch', 'Gold watch', 'epic'),
  item('keycard', 'Vault keycard', 'legendary'),
];

export const SAMPLE_TABLES: LootTable[] = [
  {
    id: 'weapon-crate' as LootTableId,
    name: 'Weapon crate',
    icon: 'army',
    picksMin: 2,
    picksMax: 3,
    nothingWeight: 20,
    entries: [
      { ...drop('ammo', 10, 12, 30), always: true },
      drop('scrap', 50, 2, 5),
      drop('bandage', 34, 1, 2),
      drop('pistol', 18),
      drop('scope', 12),
      drop('rifle', 5),
      drop('vest', 4),
      drop('sniper', 2),
      {
        id: 'medical-bag',
        tableId: 'medical-bag' as LootTableId,
        always: false,
        weight: 15,
        min: 1,
        max: 1,
      },
    ],
  },
  {
    id: 'medical-bag' as LootTableId,
    name: 'Medical bag',
    icon: 'medical',
    picksMin: 1,
    picksMax: 2,
    nothingWeight: 0,
    entries: [drop('bandage', 50, 1, 3), drop('pills', 32), drop('medkit', 14), drop('syringe', 4)],
  },
  {
    id: 'safe' as LootTableId,
    name: 'Safe',
    icon: 'safe',
    picksMin: 1,
    picksMax: 2,
    nothingWeight: 30,
    entries: [
      { ...drop('cash', 10, 50, 400), always: true },
      drop('papers', 45, 1, 3),
      drop('ammo', 15, 10, 20),
      drop('watch', 9),
      drop('keycard', 1),
    ],
  },
];
