import { createContext, useContext } from 'react';
import type { Economy } from './economy.ts';
import { number, timesText } from './text.ts';

const plural = (word: string) =>
  /(s|x|z|ch|sh)$/i.test(word)
    ? `${word}es`
    : /[^aeiou]y$/i.test(word)
      ? `${word.slice(0, -1)}ies`
      : `${word}s`;
const tidy = (value: number) => Number(value.toFixed(3));

/** Everything is kept in hours. This shows it in hours, or in games of a set length. */
export function unitOf({ game }: Economy) {
  const { on, name, minutes } = game;
  const size = on ? minutes / 60 : 1;
  const one = on ? name : 'hour';
  const many = plural(one);
  const text = (hours: number) => {
    const count = Math.round(hours / size);
    return `${number(count)} ${count === 1 ? one : many}`;
  };
  return {
    /** Hours in one. */
    size,
    many,
    /** Such as "an hour" or "per raid". */
    per: on ? `per ${name}` : 'an hour',
    text,
    /** For when there's hardly any room. */
    short: (hours: number) =>
      !on ? `${number(hours)}h` : many.length > 5 ? number(hours / size) : text(hours),
    /** A wait that can be short, such as "20 minutes" or "0.5 raids". */
    wait: (hours: number) => {
      const minutes = Math.max(1, Math.round(hours * 60));
      if (!on && minutes < 60) return `${String(minutes)} ${minutes === 1 ? 'minute' : 'minutes'}`;
      const count = Math.round((hours / size) * 10) / 10;
      if (count === 0) return `Under 0.1 ${many}`;
      return `${count.toLocaleString('en-GB')} ${count === 1 ? one : many}`;
    },
    /** What short waits are typed in, and how many hours are in one. */
    waits: on ? { size, many } : { size: 1 / 60, many: 'minutes' },
    /** How many hours are in it, and back. */
    show: (hours: number) => tidy(hours / size),
    hours: (count: number) => count * size,
    /** Something that happens a number of times an hour. */
    showTimes: (times: number) => tidy(times * size),
    times: (count: number) => count / size,
    often: (times: number) => timesText(tidy(times * size), on ? name : null),
    /** The wait between two times, from the numbers on screen, so they always add up. */
    between: (from: number, to: number) =>
      text((Math.round(to / size) - Math.round(from / size)) * size),
  };
}
export type Unit = ReturnType<typeof unitOf>;

const UnitContext = createContext<Unit | null>(null);
export const UnitProvider = UnitContext.Provider;
export function useUnit(): Unit {
  const unit = useContext(UnitContext);
  if (!unit) throw new Error('No UnitProvider');
  return unit;
}
