import { Button, Pane } from '@gamedev-tools/ui';
import { useId } from 'react';
import {
  checkTarget,
  dayOf,
  finishDate,
  hoursLeft,
  hoursOf,
  keptOf,
  MOST_HOURS_A_WEEK,
  type Plan,
} from './plan.ts';
import { Ship } from './Ship.tsx';
import { daysText, featuresText, hoursText, longDate, weeksText } from './text.ts';

interface ShipDateProps {
  plan: Plan;
  today: Date;
  onHoursPerWeek: (hours: number) => void;
  /** Called with a day, or an empty text to remove it. */
  onTarget: (day: string) => void;
  /** Moves the cut line. */
  onFit: (kept: number) => void;
}

export function ShipDate(props: ShipDateProps) {
  const { plan, today, onHoursPerWeek } = props;
  const { features, kept, hoursPerWeek } = plan;
  const cut = features.slice(kept);
  const shipping = keptOf(plan);
  const hours = hoursLeft(shipping);
  const total = hoursOf(shipping);
  const ready = kept > 0 && shipping.every(({ done }) => done);
  const musts = cut.filter(({ importance }) => importance === 'must').length;

  return (
    <Pane title="Ship date">
      <div className="result">
        <Ship plan={plan} />
        <div role="status">
          <p className="ui-finding">
            {kept === 0
              ? 'Nothing to ship'
              : ready
                ? 'Ready to ship'
                : `Ships ${longDate(finishDate(hours, hoursPerWeek, today))}`}
          </p>
          {kept > 0 && !ready && (
            <p>
              {hoursText(hours)} {hours < total ? 'left' : 'of work'},{' '}
              {weeksText(hours / hoursPerWeek)} from today
            </p>
          )}
          {hours < total && (
            <>
              <progress max={total} value={total - hours} aria-hidden="true" />
              <p>
                {total - hours} of {hoursText(total)} done
              </p>
            </>
          )}
        </div>
        <Target {...props} />
        <label className="pace">
          <span>
            Time to work on it: <strong>{hoursText(hoursPerWeek)} a week</strong>
          </span>
          <input
            type="range"
            min={1}
            max={MOST_HOURS_A_WEEK}
            value={hoursPerWeek}
            aria-label="Hours a week"
            onChange={(event) => {
              onHoursPerWeek(event.target.valueAsNumber);
            }}
          />
        </label>
        {hoursLeft(cut) > 0 && (
          <p>
            Cutting {featuresText(cut.filter(({ done }) => !done).length)} saves{' '}
            <strong>{weeksText(hoursLeft(cut) / hoursPerWeek)}</strong>.
          </p>
        )}
        {musts > 0 && (
          <p className="warning">
            {musts === 1 ? 'A must-have is' : `${String(musts)} must-haves are`} below the line.
          </p>
        )}
      </div>
    </Pane>
  );
}

function Target({ plan, today, onTarget, onFit }: ShipDateProps) {
  const id = useId();
  const check = checkTarget(plan, today);
  const late = check !== null && check.spareDays < 0;

  return (
    <div className="target">
      <div className="ui-field">
        <label className="ui-label" htmlFor={id}>
          Target date (optional)
        </label>
        <input
          id={id}
          className="ui-input"
          type="date"
          min={dayOf(today)}
          max="9999-12-31"
          value={plan.targetDate ?? ''}
          onChange={(event) => {
            onTarget(event.target.value);
          }}
        />
      </div>
      {plan.targetDate !== undefined && !check && <p>Pick a date after today.</p>}
      {check && !late && (
        <p className="verdict">
          {check.spareDays === 0 ? 'Just in time' : `${daysText(check.spareDays)} to spare`}
        </p>
      )}
      {check && late && (
        <div>
          <p className="verdict late">{daysText(-check.spareDays)} late</p>
          <p>
            Cut {hoursText(check.hoursOver)}
            {check.paceNeeded !== null && `, or work ${hoursText(check.paceNeeded)} a week`}.
          </p>
        </div>
      )}
      {check && (late || check.fits > plan.kept) && (
        <Button
          onClick={() => {
            onFit(check.fits);
          }}
        >
          {late ? 'Cut to fit' : 'Fit more in'}
        </Button>
      )}
    </div>
  );
}
