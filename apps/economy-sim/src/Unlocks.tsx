import { useMemo, useState } from 'react';
import { Button, NumberInput, TextInput } from '@gamedev-tools/ui';
import {
  MOST_MONEY,
  newFlow,
  savedBy,
  unlockedAt,
  type Economy,
  type Flow,
  type PlayerType,
  type Run,
} from './economy.ts';
import { FlowDetails } from './FlowDetails.tsx';
import { IconButton } from './Icon.tsx';
import { MoreButton, RemoveButton } from './More.tsx';
import { place, ticksFor } from './Shop.tsx';
import { useUnit, type Unit } from './unit.ts';

interface UnlocksProps {
  economy: Economy;
  type: PlayerType;
  run: Run;
  unlocks: readonly Flow[];
  axis: number;
  now: number;
  onHold: (held: boolean) => void;
  onMove: (id: string, hour: number) => void;
  onIcon: (id: string) => void;
  onChange: (income: readonly Flow[]) => void;
}

function effect(saved: number | null, unit: Unit) {
  if (saved === null) return 'Needed to buy everything';
  if (Math.round(saved / unit.size) === 0) return 'Makes no difference';
  return `Everything ${unit.text(Math.abs(saved))} ${saved > 0 ? 'sooner' : 'later'}`;
}

/** Ways to earn that players only find later in the game. */
export function Unlocks({
  economy,
  type,
  run,
  unlocks,
  axis,
  now,
  onHold,
  onMove,
  onIcon,
  onChange,
}: UnlocksProps) {
  const { income } = economy;
  const unit = useUnit();
  const [open, setOpen] = useState<string | null>(null);
  const edit = (id: string, part: Partial<Flow>) => {
    onChange(income.map((one) => (one.id === id ? { ...one, ...part } : one)));
  };
  /** The page redraws while the player walks, and this doesn't change then. */
  const effects = useMemo(
    () => new Map(unlocks.map((one) => [one.id, effect(savedBy(economy, type, run, one), unit)])),
    [economy, type, run, unlocks, unit],
  );
  const part = (hour: number) => Math.min(1, hour / axis);
  const release = () => {
    onHold(false);
  };
  return (
    <div className="unlocks">
      <h3>Unlocks</h3>
      <p>
        New ways to earn that players don’t have at the start, like a new area or something better
        to sell. The green bar is when they have it.
      </p>
      {unlocks.length > 0 && (
        <div className="row goal head" aria-hidden="true">
          <span />
          <span />
          <span>Name</span>
          <span>Amount</span>
          <span />
          <span>Unlocked</span>
        </div>
      )}
      {unlocks.map((one) => {
        const { id, name, after } = one;
        const from = unlockedAt(economy, run, one);
        const item = economy.goals.find((goal) => goal.id === after);
        return (
          <div className="item" key={id}>
            <div className="row goal">
              <span className="handle" />
              <IconButton
                icon={one.icon}
                name={name}
                onClick={() => {
                  onIcon(id);
                }}
              />
              <div className="named">
                <TextInput
                  className="ui-input name"
                  label="Name"
                  value={name}
                  onChange={(next) => {
                    edit(id, { name: next });
                  }}
                />
                <span className="extras">
                  {[item ? `After buying ${item.name}` : '', unit.often(one.times)]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </div>
              <label className="small">
                <span>Amount</span>
                <NumberInput
                  label={`${name}, amount`}
                  value={one.amount}
                  max={MOST_MONEY}
                  step={10}
                  onChange={(amount) => {
                    edit(id, { amount });
                  }}
                />
              </label>
              <div className="track">
                {ticksFor(axis, unit).map((tick) => (
                  <i key={tick} className="rule" style={place({ from: part(tick) })} />
                ))}
                <i
                  className="saving"
                  style={{
                    ...place({ from: part(from ?? axis), to: 1 }),
                    background: 'var(--series-3)',
                  }}
                />
                <i className="now" style={place({ from: part(now) })} />
                <input
                  type="range"
                  aria-label={`${name}, when it’s unlocked`}
                  aria-valuetext={unit.text(from ?? axis)}
                  min={0}
                  max={axis}
                  step={unit.size}
                  value={from ?? axis}
                  disabled={after !== null}
                  onPointerDown={() => {
                    onHold(true);
                  }}
                  onPointerUp={release}
                  onPointerCancel={release}
                  onChange={(event) => {
                    onMove(id, event.target.valueAsNumber);
                  }}
                />
              </div>
              <div className="when">
                <b>{from === null ? 'Never' : `After ${unit.text(from)}`}</b>
                {from !== null && <span>{effects.get(id)}</span>}
              </div>
              <MoreButton
                name={name}
                open={open === id}
                onClick={() => {
                  setOpen(open === id ? null : id);
                }}
              />
              <RemoveButton
                name={name}
                onClick={() => {
                  onChange(income.filter((other) => other !== one));
                }}
              />
            </div>
            {open === id && (
              <FlowDetails
                economy={economy}
                flow={one}
                times
                onChange={(next) => {
                  edit(id, next);
                }}
              />
            )}
          </div>
        );
      })}
      <div className="add">
        <Button
          onClick={() => {
            onChange([
              ...income,
              newFlow({
                name: 'New unlock',
                icon: 'wood',
                amount: income[0]?.amount ?? 100,
                times: unit.times(1),
                from: unit.hours(Math.max(1, Math.round(axis / 2 / unit.size))),
              }),
            ]);
          }}
        >
          Add an unlock
        </Button>
      </div>
    </div>
  );
}
