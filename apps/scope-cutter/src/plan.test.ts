import { describe, expect, it } from 'vitest';
import {
  addFeature,
  changeFeature,
  checkTarget,
  dayOf,
  deleteFeature,
  finishDate,
  finishDates,
  moveRow,
  parseDay,
  rowsOf,
  SAMPLE,
  setTarget,
  type Plan,
} from './plan.ts';

const plan = (names: string, kept: number): Plan => ({
  name: 'Test',
  hoursPerWeek: 10,
  features: Array.from(names).map((name) => ({ id: name, name, hours: 10, importance: 'must' })),
  kept,
});
/** Such as "ab|c", with the cut line as "|". */
const text = (p: Plan) =>
  rowsOf(p)
    .map((row) => row?.name ?? '|')
    .join('');

describe('moving rows', () => {
  it.each([
    [0, 1, 'ba|cd'],
    [0, 2, 'b|acd'],
    [4, 0, 'dab|c'],
    [2, 0, '|abcd'],
    [2, 4, 'abcd|'],
    [0, 9, 'ab|cd'],
    [-1, 0, 'ab|cd'],
  ])('moves row %i to %i', (from, to, expected) => {
    expect(text(moveRow(plan('abcd', 2), from, to))).toBe(expected);
  });
});

it('adds above the line, and keeps the line in place when deleting', () => {
  const start = plan('abc', 2);
  const added = addFeature(start, { id: 'x', name: 'x', hours: 1, importance: 'could' });
  expect(text(added)).toBe('abx|c');
  expect(text(deleteFeature(start, 'a'))).toBe('b|c');
  expect(text(deleteFeature(start, 'c'))).toBe('ab|');
  expect(deleteFeature(start, 'nope')).toBe(start);
});

describe('dates', () => {
  const today = new Date(2027, 0, 1);
  const iso = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');

  it('counts whole days, across months', () => {
    expect(iso(finishDate(0, 10, today))).toBe('2027-1-1');
    expect(iso(finishDate(10, 10, today))).toBe('2027-1-8');
    expect(iso(finishDate(11, 10, today))).toBe('2027-1-9');
    expect(iso(finishDate(60, 10, today))).toBe('2027-2-12');
  });

  it('adds up the features before each one', () => {
    expect(finishDates(plan('abc', 1), today).map(iso)).toEqual([
      '2027-1-8',
      '2027-1-15',
      '2027-1-22',
    ]);
  });
});

it('has a sample with its own IDs', () => {
  expect(new Set(SAMPLE.features.map(({ id }) => id)).size).toBe(SAMPLE.features.length);
});

describe('target date', () => {
  const today = new Date(2027, 0, 1);
  const check = (kept: number, targetDate: string, changes: Partial<Plan> = {}) =>
    checkTarget({ ...plan('abcd', kept), targetDate, ...changes }, today);

  it('says how early the plan is, and what else would fit', () => {
    expect(check(1, '2027-01-22')).toEqual({ spareDays: 14, hoursOver: 0, paceNeeded: 4, fits: 3 });
    expect(check(3, '2027-01-22')).toMatchObject({ spareDays: 0, hoursOver: 0, fits: 3 });
  });

  it('says how late the plan is, and what would fix it', () => {
    expect(check(4, '2027-01-15')).toEqual({
      spareDays: -14,
      hoursOver: 20,
      paceNeeded: 20,
      fits: 2,
    });
    expect(check(4, '2027-01-02')).toMatchObject({ paceNeeded: null, fits: 0 });
  });

  it('is on time after its own fixes', () => {
    for (let day = 2; day <= 31; day++) {
      const targetDate = dayOf(new Date(2027, 0, day));
      const late = check(4, targetDate);
      if (!late) throw new Error('Expected a check');
      expect(check(late.fits, targetDate)?.spareDays).toBeGreaterThanOrEqual(0);
      if (late.paceNeeded === null) continue;
      const faster = check(4, targetDate, { hoursPerWeek: late.paceNeeded });
      expect(faster?.spareDays).toBeGreaterThanOrEqual(0);
    }
  });

  it('never fits in a feature marked Won’t', () => {
    const start = changeFeature(plan('abcd', 1), 'c', { importance: 'wont' });
    expect(checkTarget({ ...start, targetDate: '2028-01-01' }, today)?.fits).toBe(2);
  });

  it('has nothing to say without a date, or about one that has passed', () => {
    expect(checkTarget(plan('ab', 1), today)).toBeNull();
    expect(check(1, '2027-01-01')).toBeNull();
    expect(check(1, '0027-01-01')).toBeNull();
  });

  it('sets and removes the date', () => {
    const start = plan('ab', 1);
    expect(setTarget(start, '2027-06-01').targetDate).toBe('2027-06-01');
    expect(setTarget(setTarget(start, '2027-06-01'), '')).toEqual(start);
  });

  it.each(['2027-06-01', '2028-02-29', '0027-12-31'])('reads and writes %s', (day) => {
    expect(dayOf(parseDay(day))).toBe(day);
  });
});

describe('finished features', () => {
  const today = new Date(2027, 0, 1);
  const started = changeFeature(plan('abcd', 3), 'a', { done: true });

  it('stay in the plan, but take no more time', () => {
    expect(text(started)).toBe('abc|d');
    expect(finishDates(started, today).map(dayOf)).toEqual([
      '2027-01-01',
      '2027-01-08',
      '2027-01-15',
      '2027-01-22',
    ]);
  });

  it('leave more room before the target', () => {
    const check = (p: Plan) => checkTarget({ ...p, targetDate: '2027-01-15' }, today);
    expect(check(plan('abcd', 3))).toMatchObject({ spareDays: -7, hoursOver: 10, fits: 2 });
    expect(check(started)).toMatchObject({ spareDays: 0, hoursOver: 0, fits: 3 });
  });

  it('always fit, even when marked Won’t', () => {
    const odd = changeFeature(started, 'a', { importance: 'wont' });
    expect(checkTarget({ ...odd, targetDate: '2027-01-15' }, today)?.fits).toBe(3);
  });
});
