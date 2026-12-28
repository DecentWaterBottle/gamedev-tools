import { NumberInput } from '@gamedev-tools/ui';
import { useState } from 'react';

interface RangeInputProps {
  /** What the numbers count, such as "picks". */
  of: string;
  min: number;
  max: number;
  lowest: number;
  highest: number;
  onChange: (min: number, max: number) => void;
}

/** Two whole numbers. Changing one past the other moves both. */
export function RangeInput({ of, min, max, lowest, highest, onChange }: RangeInputProps) {
  // While someone types 30, it is 3 for a moment. Going from the values they started with means
  // that doesn't change the other number for good.
  const [before, setBefore] = useState({ min, max });
  const limits = { integer: true, min: lowest, max: highest };
  return (
    <span
      className="range"
      onFocus={() => {
        setBefore({ min, max });
      }}
    >
      <NumberInput
        label={`Fewest ${of}`}
        {...limits}
        value={min}
        onChange={(n) => {
          onChange(n, Math.max(n, before.max));
        }}
      />
      to
      <NumberInput
        label={`Most ${of}`}
        {...limits}
        value={max}
        onChange={(n) => {
          onChange(Math.min(n, before.min), n);
        }}
      />
    </span>
  );
}
