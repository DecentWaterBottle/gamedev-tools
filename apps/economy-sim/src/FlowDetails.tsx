import { NumberField, SegmentedControl } from '@gamedev-tools/ui';
import { MOST_HOURS, type Economy, type Flow } from './economy.ts';
import { useUnit } from './unit.ts';

interface FlowDetailsProps {
  economy: Economy;
  flow: Flow;
  /** Costs can be a share of what was earned. */
  cost?: boolean;
  /** How often it happens, when that isn't in the row above. */
  times?: boolean;
  onChange: (part: Partial<Flow>) => void;
}

/** Everything about a way to earn or spend that doesn't fit in its row. */
export function FlowDetails({ economy, flow, cost, times, onChange }: FlowDetailsProps) {
  const { goals } = economy;
  const unit = useUnit();
  const kind = flow.after !== null ? 'item' : flow.from > 0 ? 'hours' : 'start';
  const first = goals[0];
  return (
    <div className="details">
      <SegmentedControl
        label={cost ? 'When do they start paying this?' : 'When can they start doing this?'}
        options={[
          { value: 'start', label: 'From the start' },
          { value: 'hours', label: `After some ${unit.many}` },
          ...(first ? [{ value: 'item' as const, label: 'After buying something' }] : []),
        ]}
        value={kind}
        onChange={(next) => {
          if (next === kind) return;
          if (next === 'item') onChange({ after: first?.id ?? null, from: 0 });
          else onChange({ after: null, from: next === 'hours' ? unit.hours(10) : 0 });
        }}
      />
      {kind === 'hours' && (
        <NumberField
          label={unit.many.charAt(0).toUpperCase() + unit.many.slice(1)}
          value={unit.show(flow.from)}
          min={1}
          max={unit.show(MOST_HOURS)}
          onChange={(from) => {
            onChange({ from: unit.hours(from) });
          }}
        />
      )}
      {kind === 'item' && (
        <label className="ui-field">
          <span className="ui-label">Item</span>
          <select
            className="ui-input"
            value={flow.after ?? ''}
            onChange={(event) => {
              onChange({ after: event.target.value });
            }}
          >
            {goals.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      {cost && (
        <SegmentedControl
          label="How is it worked out?"
          options={[
            { value: 'fixed', label: 'A set amount' },
            { value: 'share', label: 'A % of what they earn' },
          ]}
          value={flow.share ? 'share' : 'fixed'}
          onChange={(next) => {
            if ((next === 'share') === flow.share) return;
            onChange(next === 'share' ? { share: true, amount: 5 } : { share: false, amount: 100 });
          }}
        />
      )}
      {times && (
        <NumberField
          label={`Times ${unit.per}`}
          value={unit.showTimes(flow.times)}
          max={10_000}
          step={0.1}
          onChange={(times) => {
            onChange({ times: unit.times(times) });
          }}
        />
      )}
      <NumberField
        label="How much it varies (± %)"
        value={flow.varies}
        max={100}
        step={5}
        onChange={(varies) => {
          onChange({ varies });
        }}
      />
      <NumberField
        label={`How much it grows every ${unit.text(10)} (%)`}
        value={flow.growth}
        min={-90}
        max={200}
        onChange={(growth) => {
          onChange({ growth });
        }}
      />
    </div>
  );
}
