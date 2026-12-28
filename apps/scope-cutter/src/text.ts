const LONG = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const SHORT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const longDate = (date: Date): string => LONG.format(date);
export const shortDate = (date: Date): string => SHORT.format(date);

const count = (n: number, one: string) =>
  `${n.toLocaleString('en-GB', { maximumFractionDigits: 1 })} ${one}${n === 1 ? '' : 's'}`;
export const hoursText = (n: number): string => count(n, 'hour');
export const daysText = (n: number): string => count(n, 'day');
export const featuresText = (n: number): string => count(n, 'feature');
export const weeksText = (n: number): string =>
  n > 0 && n < 1 ? 'less than a week' : count(Math.round(n), 'week');
