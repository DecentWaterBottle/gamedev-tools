import {
  Button,
  ColorKey,
  nextSeriesSlot,
  seriesColor,
  NumberInput,
  TextInput,
} from '@gamedev-tools/ui';
import { RemoveButton } from './More.tsx';
import { MOST_TYPES, type Economy, type PlayerType } from './economy.ts';

interface TypesProps {
  economy: Economy;
  onChange: (types: readonly PlayerType[]) => void;
}

export function Types({ economy, onChange }: TypesProps) {
  const edit = (id: string, part: Partial<PlayerType>) => {
    onChange(economy.types.map((type) => (type.id === id ? { ...type, ...part } : type)));
  };
  return (
    <>
      <div className="row type head" aria-hidden="true">
        <span />
        <span>Name</span>
        <span>Earns %</span>
        <span>Spends %</span>
      </div>
      {economy.types.map((type) => {
        return (
          <div className="item" key={type.id}>
            <div className="row type">
              <ColorKey color={seriesColor(type.color)} />
              <TextInput
                className="ui-input name"
                label="Name"
                value={type.name}
                onChange={(name) => {
                  edit(type.id, { name });
                }}
              />
              <label className="small">
                <span>Earns %</span>
                <NumberInput
                  label={`${type.name}, percent earned`}
                  value={type.earns}
                  max={500}
                  step={5}
                  onChange={(earns) => {
                    edit(type.id, { earns });
                  }}
                />
              </label>
              <label className="small">
                <span>Spends %</span>
                <NumberInput
                  label={`${type.name}, percent spent`}
                  value={type.spends}
                  max={500}
                  step={5}
                  onChange={(spends) => {
                    edit(type.id, { spends });
                  }}
                />
              </label>
              {economy.types.length > 1 && (
                <RemoveButton
                  name={type.name}
                  onClick={() => {
                    onChange(economy.types.filter((other) => other !== type));
                  }}
                />
              )}
            </div>
          </div>
        );
      })}
      <div className="add">
        <Button
          disabled={economy.types.length >= MOST_TYPES}
          onClick={() => {
            onChange([
              ...economy.types,
              {
                id: crypto.randomUUID(),
                name: 'New player',
                color: nextSeriesSlot(economy.types.map(({ color }) => color)),
                earns: 100,
                spends: 100,
              },
            ]);
          }}
        >
          Add a type of player
        </Button>
      </div>
    </>
  );
}
