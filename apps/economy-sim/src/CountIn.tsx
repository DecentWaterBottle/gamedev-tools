import { NumberField, SegmentedControl, TextField } from '@gamedev-tools/ui';
import { GAME_MINUTES, withLength, type Economy } from './economy.ts';
import { unitOf } from './unit.ts';

/** Chooses what the whole page is counted in. */
export function CountIn({
  economy,
  onChange,
}: {
  economy: Economy;
  onChange: (next: Economy) => void;
}) {
  const { game } = economy;
  const { many } = unitOf({ ...economy, game: { ...game, on: true } });
  const set = (part: Partial<Economy['game']>) => {
    onChange({ ...economy, game: { ...game, ...part } });
  };
  return (
    <div className="count-in">
      <SegmentedControl
        label="Count time in"
        options={[
          { value: 'hours', label: 'Hours' },
          { value: 'games', label: many.charAt(0).toUpperCase() + many.slice(1) },
        ]}
        value={game.on ? 'games' : 'hours'}
        onChange={(value) => {
          if ((value === 'games') !== game.on) set({ on: value === 'games' });
        }}
      />
      {game.on && (
        <>
          <TextField
            label="What’s one called?"
            value={game.name}
            onChange={(name) => {
              set({ name });
            }}
          />
          <NumberField
            label="How many minutes?"
            value={game.minutes}
            min={GAME_MINUTES.min}
            max={GAME_MINUTES.max}
            step={5}
            onChange={(minutes) => {
              onChange(withLength(economy, minutes));
            }}
          />
        </>
      )}
    </div>
  );
}
