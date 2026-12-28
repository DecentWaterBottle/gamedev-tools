// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { openText, restore, save, toText } from './files.ts';
import { SAMPLE, type Plan } from './plan.ts';

const plan: Plan = { ...SAMPLE, name: 'My game', targetDate: '2027-06-01', kept: 3 };

/** The file with some values changed. */
const edited = (changes: Record<string, unknown>) =>
  JSON.stringify({ ...(JSON.parse(toText(plan)) as object), ...changes });

describe('files', () => {
  it.each([SAMPLE, plan, { ...SAMPLE, features: [], kept: 0 }])('opens what it saves', (value) => {
    expect(openText(toText(value))).toEqual({ ok: true, plan: value });
  });

  it('keeps what is done, and opens files from before that', () => {
    const [first, ...rest] = SAMPLE.features;
    const started = { ...SAMPLE, features: first ? [{ ...first, done: true }, ...rest] : [] };
    expect(openText(toText(started))).toEqual({ ok: true, plan: started });
    expect(openText(edited({ formatVersion: 1 }))).toEqual({ ok: true, plan });
  });

  it.each([
    ['{ oops', 'This file is not valid JSON.'],
    ['{"format":"gamedev-project"}', 'This is not a Scope Cutter file.'],
    [edited({ formatVersion: 3 }), 'newer version'],
    [edited({ hoursPerWeek: 0 }), 'hoursPerWeek'],
    [edited({ kept: 11 }), 'kept: The line is below the last feature'],
    [edited({ targetDate: '2027-02-30' }), 'targetDate'],
    [edited({ features: [SAMPLE.features[0], SAMPLE.features[0]], kept: 0 }), 'same ID'],
    [edited({ features: [{ id: 'a', name: '', hours: -1, importance: 'x' }], kept: 0 }), 'hours'],
  ])('explains what is wrong with %s', (text, message) => {
    const result = openText(text);
    expect(result.ok ? '' : result.message).toContain(message);
  });
});

describe('saving in the browser', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts with the sample, then restores what was saved', () => {
    expect(restore()).toBe(SAMPLE);
    expect(save(plan)).toBe(true);
    expect(restore()).toEqual(plan);
  });

  it('keeps a copy of work it cannot open', () => {
    localStorage.setItem('scope-cutter', 'oops');
    expect(restore()).toBe(SAMPLE);
    expect(localStorage.getItem('scope-cutter.unreadable')).toBe('oops');
  });
});
