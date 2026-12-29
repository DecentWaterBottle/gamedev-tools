export const number = (value: number) => Math.round(value).toLocaleString('en-GB');
export const signed = (percent: number) =>
  `${percent > 0 ? '+' : '−'}${String(Math.abs(percent))}%`;
/** How often something happens, an hour or in a game with a name. */
export function timesText(times: number, game: string | null) {
  const count = times.toLocaleString('en-GB', { maximumFractionDigits: 2 });
  if (times === 0) return 'Never happens';
  if (game !== null) {
    if (times < 1) return `${String(Number((times * 100).toFixed(1)))}% chance per ${game}`;
    return times === 1 ? `Once per ${game}` : `${count} times per ${game}`;
  }
  if (times === 1) return 'Once an hour';
  const every = 1 / times;
  return every > 1 && Math.abs(every - Math.round(every)) < 0.01
    ? `Once every ${number(every)} hours`
    : `${count} times an hour`;
}
