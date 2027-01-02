import { Button, NumberInput, TextInput } from '@gamedev-tools/ui';
import { useState } from 'react';
import { MOST_MONEY, newFlow, type Economy, type Flow } from './economy.ts';
import { FlowDetails } from './FlowDetails.tsx';
import { IconButton } from './Icon.tsx';
import { MoreButton, RemoveButton } from './More.tsx';
import { number, signed } from './text.ts';
import { useUnit, type Unit } from './unit.ts';

interface RowsProps {
  economy: Economy;
  onIcon: (id: string) => void;
  title: string;
  note: string;
  flows: readonly Flow[];
  /** What a flow comes to in an hour, on average. */
  hourly: (flow: Flow) => number;
  color: string;
  /** What the longest bar stands for. */
  most: number;
  /** Costs can be a share of what was earned. */
  shares?: boolean;
  onChange: (flows: readonly Flow[]) => void;
}

const extras = ({ from, after, varies, growth }: Flow, economy: Economy, unit: Unit) =>
  [
    from > 0 && `After ${unit.text(from)}`,
    after !== null &&
      `After buying ${economy.goals.find(({ id }) => id === after)?.name ?? 'something'}`,
    varies !== 0 && `±${String(varies)}%`,
    growth !== 0 && `${signed(growth)} every ${unit.text(10)}`,
  ]
    .filter(Boolean)
    .join(', ');

export function Rows({
  economy,
  onIcon,
  title,
  note,
  flows,
  hourly,
  color,
  most,
  shares,
  onChange,
}: RowsProps) {
  const unit = useUnit();
  const [open, setOpen] = useState<string | null>(null);
  const edit = (id: string, change: Partial<Flow>) => {
    onChange(flows.map((flow) => (flow.id === id ? { ...flow, ...change } : flow)));
  };
  return (
    <section className="flows">
      <h3>
        {title} <span>{note}</span>
      </h3>
      <div className="row head" aria-hidden="true">
        <span />
        <span>Name</span>
        <span>Amount</span>
        <span>Times {unit.per}</span>
        <span>Total</span>
      </div>
      {flows.map((flow) => {
        const { id, name } = flow;
        const value = hourly(flow);
        return (
          <div className="item" key={id}>
            <div className="row">
              <IconButton
                icon={flow.icon}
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
                {extras(flow, economy, unit) && (
                  <span className="extras">{extras(flow, economy, unit)}</span>
                )}
              </div>
              <label className="small">
                <span>{flow.share ? 'Percent' : 'Amount'}</span>
                <span className={flow.share ? 'amount percent' : 'amount'}>
                  <NumberInput
                    label={`${name}, ${flow.share ? 'percent of money in' : 'amount'}`}
                    value={flow.amount}
                    max={flow.share ? 100 : MOST_MONEY}
                    step={flow.share ? 1 : 10}
                    onChange={(amount) => {
                      edit(id, { amount });
                    }}
                  />
                </span>
              </label>
              {flow.share ? (
                <span className="small all">of everything</span>
              ) : (
                <label className="small">
                  <span>Times {unit.per}</span>
                  <NumberInput
                    label={`${name}, times ${unit.per}`}
                    value={unit.showTimes(flow.times)}
                    max={10_000}
                    step={0.1}
                    onChange={(times) => {
                      edit(id, { times: unit.times(times) });
                    }}
                  />
                </label>
              )}
              <div className="hourly">
                <span>
                  {number(value * unit.size)}
                  <span className="unit"> {unit.per}</span>
                </span>
                <i>
                  <i style={{ width: `${String((value / most) * 100)}%`, background: color }} />
                </i>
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
                  onChange(flows.filter((other) => other.id !== id));
                }}
              />
            </div>
            {open === id && (
              <FlowDetails
                economy={economy}
                flow={flow}
                cost={shares ?? false}
                onChange={(part) => {
                  edit(id, part);
                }}
              />
            )}
          </div>
        );
      })}
      <div className="add">
        <Button
          onClick={() => {
            onChange([...flows, newFlow({ name: 'New', icon: 'coins', amount: 100, times: 1 })]);
          }}
        >
          {shares ? 'Add something they spend on' : 'Add a way to earn'}
        </Button>
      </div>
    </section>
  );
}
