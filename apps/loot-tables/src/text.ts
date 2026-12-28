export function amountText(n: number): string {
  if (n >= 100) return Math.round(n).toLocaleString('en-GB');
  return n >= 10 ? n.toFixed(0) : n >= 0.1 ? n.toFixed(1) : n.toFixed(2);
}
export function percentText(chance: number): string {
  const n = chance * 100;
  if (n >= 99.95) return chance >= 1 ? '100%' : '99.9%';
  return `${n >= 10 ? n.toFixed(0) : n >= 1 ? n.toFixed(1) : n.toFixed(2)}%`;
}

export const countText = (opens: number): string =>
  `${opens.toLocaleString('en-GB')} ${opens === 1 ? 'open' : 'opens'}`;
