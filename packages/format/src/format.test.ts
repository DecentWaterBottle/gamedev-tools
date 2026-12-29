import { describe, expect, it } from 'vitest';
import example from '../examples/example-shooter.json';
import {
  checkProject,
  createProject,
  FORMAT_VERSION,
  loadProject,
  MIN_READER_VERSION,
  parseProject,
  projectJsonSchema,
  savedProject,
  withoutItem,
  type Project,
} from './index.ts';
import { migrate, migrations, type Migration } from './version.ts';

type Example = typeof example;

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** The example project with changes made to a copy. */
function edited(change: (file: Example & Record<string, unknown>) => void): unknown {
  const file = copy(example);
  change(file);
  return file;
}

function load(raw: unknown): Project {
  const result = loadProject(raw);
  if (!result.ok) throw new Error(`${result.message} ${JSON.stringify(result.issues)}`);
  return result.project;
}

function first<T>(list: readonly T[]): T {
  const [value] = list;
  if (value === undefined) throw new Error('Expected at least one entry');
  return value;
}

function weaponOf(file: Example) {
  const { weapon } = first(file.items);
  if (!weapon) throw new Error('Expected a weapon');
  return weapon;
}

describe('loading', () => {
  it('returns the example unchanged', () => {
    const result = parseProject(JSON.stringify(example));
    expect(result).toEqual({ ok: true, project: example });
  });

  it('keeps fields it does not know, at every level', () => {
    const file = edited((f) => {
      f.recipes = [{ id: 'crate', entries: [] }];
      Object.assign(first(f.items), { icon: 'carbine.png' });
      Object.assign(weaponOf(f), { recoil: 3 });
      Object.assign(first(weaponOf(f).falloff.points), { note: 'x' });
      Object.assign(first(f.damageModel.armourClasses), { durability: 50 });
    });
    expect(load(file)).toEqual(file);
  });

  it('opens a new project', () => {
    const project = createProject('My game');
    expect(load(project)).toEqual(project);
    expect(checkProject(project)).toEqual([]);
  });

  it.each([
    ['text that is not JSON', '{ oops', 'not-json'],
    ['another JSON file', '{"name":"package"}', 'not-a-project'],
    ['null', 'null', 'not-a-project'],
    ['a list', '[]', 'not-a-project'],
  ])('rejects %s', (_, text, reason) => {
    expect(parseProject(text)).toMatchObject({ ok: false, reason });
  });

  it('says where an invalid value is', () => {
    const result = loadProject(edited((f) => (weaponOf(f).fireRateRpm = 0)));
    expect(result).toMatchObject({
      ok: false,
      reason: 'invalid',
      issues: [{ path: ['items', 0, 'weapon', 'fireRateRpm'] }],
    });
  });

  it.each<[string, (file: Example) => void]>([
    ['curve points out of order', (f) => weaponOf(f).falloff.points.reverse()],
    [
      'two curve points at the same x',
      (f) =>
        (weaponOf(f).falloff.points = [
          { x: 5, y: 1 },
          { x: 5, y: 0 },
        ]),
    ],
    ['an empty curve', (f) => (weaponOf(f).falloff.points = [])],
    ['a negative range', (f) => (first(weaponOf(f).falloff.points).x = -1)],
    ['penetration over 100%', (f) => (f.damageModel.penetrationCurve.points = [{ x: 0, y: 1.1 }])],
    ['reduction over 100%', (f) => (first(f.damageModel.armourClasses).damageReduction = 1.5)],
    ['no health', (f) => (f.damageModel.targetHealth = 0)],
    ['no body parts', (f) => (f.damageModel.bodyParts = [])],
    ['half a round in the magazine', (f) => (weaponOf(f).magazineSize = 2.5)],
    ['an empty name', (f) => (first(f.items).name = '')],
    ['an ID with spaces', (f) => (first(f.items).id = 'my gun')],
    ['a negative multiplier', (f) => (first(f.damageModel.bodyParts).multiplier = -1)],
  ])('rejects %s', (_, change) => {
    expect(loadProject(edited(change))).toMatchObject({ ok: false, reason: 'invalid' });
  });

  it('accepts a negative penetration margin', () => {
    expect(load(example).damageModel?.penetrationCurve.points[0]?.x).toBe(-20);
  });
});

it('finds the project a tool saved in the browser', () => {
  expect(savedProject(JSON.stringify({ project: example, view: {} }))).toEqual(example);
  for (const text of [null, '{', '{"project":1}']) expect(savedProject(text)).toBeNull();
});

describe('versions', () => {
  it('opens a newer file that allows it, and keeps its version numbers', () => {
    const file = edited((f) => {
      f.formatVersion = FORMAT_VERSION + 3;
      f.recipes = [];
    });
    expect(loadProject(file)).toEqual({ ok: true, project: file });
  });

  it('refuses a newer file that needs a newer tool', () => {
    const file = edited((f) => {
      f.formatVersion = FORMAT_VERSION + 3;
      f.minReaderVersion = FORMAT_VERSION + 1;
    });
    expect(loadProject(file)).toMatchObject({ ok: false, reason: 'too-new' });
  });

  it.each([0, 1, 2, 3])('opens a version %i file', (version) => {
    const file = edited((f) => (f.formatVersion = version));
    expect(loadProject(file)).toEqual({ ok: true, project: example, migratedFrom: version });
  });

  it('has a migration for every past version', () => {
    expect(migrations).toHaveLength(FORMAT_VERSION);
    expect(MIN_READER_VERSION).toBeLessThanOrEqual(FORMAT_VERSION);
  });

  describe('migrate', () => {
    const steps: Migration[] = [
      (file) => ({ ...file, log: ['0 to 1'] }),
      (file) => ({ ...file, log: [...(file.log as string[]), '1 to 2'] }),
    ];

    it('runs every step in order and updates the version numbers', () => {
      const file = { formatVersion: 0, minReaderVersion: 0 };
      expect(migrate(file, 0, steps, 1)).toEqual({
        formatVersion: 2,
        minReaderVersion: 1,
        log: ['0 to 1', '1 to 2'],
      });
      expect(file).toEqual({ formatVersion: 0, minReaderVersion: 0 });
    });

    it('starts from the version of the file', () => {
      const file = { formatVersion: 1, minReaderVersion: 1, log: [] };
      expect(migrate(file, 1, steps, 1)).toMatchObject({ formatVersion: 2, log: ['1 to 2'] });
    });

    it('leaves current and newer files alone', () => {
      const file = { formatVersion: 5, minReaderVersion: 0 };
      expect(migrate(file, 5, steps, 1)).toBe(file);
    });
  });
});

describe('checkProject', () => {
  const check = (change: (file: Example & Record<string, unknown>) => void) =>
    checkProject(load(edited(change))).map(({ code, path }) => [code, path.join('.')]);

  it('finds nothing wrong with the example', () => {
    expect(checkProject(load(example))).toEqual([]);
  });

  it('finds repeated IDs', () => {
    expect(
      check((f) => {
        f.items.push(copy(first(f.items)));
        f.damageModel.bodyParts.push(copy(first(f.damageModel.bodyParts)));
        f.damageModel.armourClasses.push(copy(first(f.damageModel.armourClasses)));
      }),
    ).toEqual([
      ['duplicate-id', 'items.6.id'],
      ['duplicate-id', 'damageModel.bodyParts.3.id'],
      ['duplicate-id', 'damageModel.armourClasses.2.id'],
    ]);
  });

  it('allows the same ID for different kinds of thing', () => {
    expect(check((f) => (first(f.items).id = 'head'))).toEqual([]);
  });

  it('finds references to body parts that do not exist', () => {
    expect(
      check((f) => {
        first(f.damageModel.armourClasses).protects = ['torso', 'tail'];
        weaponOf(f).bodyPartOverrides = [{ bodyPartId: 'wing', multiplier: 1 }];
      }),
    ).toEqual([
      ['missing-reference', 'damageModel.armourClasses.0.protects.1'],
      ['missing-reference', 'items.0.weapon.bodyPartOverrides.0.bodyPartId'],
    ]);
  });

  it('finds a body part listed twice', () => {
    expect(
      check((f) => (first(f.damageModel.armourClasses).protects = ['torso', 'torso'])),
    ).toEqual([['duplicate-id', 'damageModel.armourClasses.0.protects.1']]);
  });

  describe('loot tables', () => {
    const entry = (id: string, drops: object) => ({
      id,
      ...drops,
      always: false,
      weight: 1,
      min: 1,
      max: 1,
    });
    const table = (id: string, ...entries: object[]) => ({
      id,
      name: id,
      picksMin: 1,
      picksMax: 1,
      nothingWeight: 0,
      entries,
    });
    const problems = (...lootTables: object[]) => check((f) => (f.lootTables = lootTables));

    it('accepts tables inside tables', () => {
      expect(
        problems(
          table('a', entry('1', { tableId: 'b' }), entry('2', { tableId: 'c' })),
          table('b', entry('1', { tableId: 'c' })),
          table('c'),
        ),
      ).toEqual([]);
    });

    it('finds missing items and tables, and repeated IDs', () => {
      expect(
        problems(
          table('a', entry('1', { itemId: 'no' }), entry('1', { tableId: 'no' })),
          table('a'),
        ),
      ).toEqual([
        ['duplicate-id', 'lootTables.1.id'],
        ['duplicate-id', 'lootTables.0.entries.1.id'],
        ['missing-reference', 'lootTables.0.entries.0.itemId'],
        ['missing-reference', 'lootTables.0.entries.1.tableId'],
      ]);
    });

    it('finds tables that open themselves', () => {
      expect(
        problems(
          table('a', entry('1', { tableId: 'b' })),
          table('b', entry('1', { tableId: 'a' })),
          table('c', entry('1', { tableId: 'a' })),
        ),
      ).toEqual([
        ['endless-loop', 'lootTables.0'],
        ['endless-loop', 'lootTables.1'],
      ]);
    });
  });

  describe('economy', () => {
    const flow = { name: 'x', amount: 1, share: false, times: 1, from: 0, varies: 0, growth: 0 };
    const goal = { from: 0, earns: 0, costs: 0 };
    const economy = {
      moneyName: 'gold',
      startingMoney: 0,
      session: { name: 'raid', minutes: 30, show: false },
      income: [
        { ...flow, id: 'a' },
        { ...flow, id: 'b', afterItemId: 'medkit' },
      ],
      costs: [{ ...flow, id: 'c' }],
      goals: [
        { ...goal, itemId: 'medkit' },
        { ...goal, itemId: 'carbine' },
      ],
      playerTypes: [{ id: 'p', name: 'Player', earns: 100, spends: 100 }],
    };

    it('accepts items that exist', () => {
      expect(check((f) => (f.economy = economy))).toEqual([]);
    });

    it('finds missing items and repeated IDs', () => {
      expect(
        check((f) => {
          f.economy = {
            ...economy,
            costs: [{ ...flow, id: 'a', afterItemId: 'marksman' }],
            goals: [...economy.goals, { ...goal, itemId: 'no' }, { ...goal, itemId: 'medkit' }],
          };
        }),
      ).toEqual([
        ['duplicate-id', 'economy.costs.0.id'],
        ['duplicate-id', 'economy.goals.3.itemId'],
        ['missing-reference', 'economy.goals.2.itemId'],
        ['missing-reference', 'economy.costs.0.afterItemId'],
      ]);
    });

    it('stays correct when an item is deleted', () => {
      const entry = { id: '1', itemId: 'medkit', always: false, weight: 1, min: 1, max: 1 };
      const table = { id: 't', name: 't', picksMin: 1, picksMax: 1, nothingWeight: 0 };
      const project = load(
        edited((f) => {
          f.economy = economy;
          f.lootTables = [{ ...table, entries: [entry] }];
        }),
      );
      const next = withoutItem(project, 'medkit');
      expect(checkProject(next)).toEqual([]);
      expect(next.items).toHaveLength(project.items.length - 1);
      expect(next.lootTables?.[0]?.entries).toEqual([]);
      expect(next.economy?.goals.map(({ itemId }) => itemId)).toEqual(['carbine']);
      expect(next.economy?.income[1]).not.toHaveProperty('afterItemId');
    });
  });

  it('warns about likely typos', () => {
    expect(
      check((f) => {
        f.itmes = [];
        Object.assign(weaponOf(f), { fireRate: 700 });
        Object.assign(first(weaponOf(f).falloff.points), { z: 1 });
      }).sort(),
    ).toEqual([
      ['unknown-field', 'items.0.weapon.falloff.points.0.z'],
      ['unknown-field', 'items.0.weapon.fireRate'],
      ['unknown-field', 'itmes'],
    ]);
  });

  it('does not warn about unknown fields in newer files', () => {
    expect(
      check((f) => {
        f.formatVersion = FORMAT_VERSION + 1;
        f.recipes = [];
      }),
    ).toEqual([]);
  });
});

describe('JSON Schema', () => {
  // Run `pnpm test -u` after changing the schema.
  it('matches the published file', async () => {
    const schema = JSON.stringify(projectJsonSchema(), null, 2) + '\n';
    await expect(schema).toMatchFileSnapshot('../schema/project.schema.json');
  });

  it('allows fields it does not know', () => {
    expect(projectJsonSchema().additionalProperties).not.toBe(false);
  });
});
