import { DataTable, InfoTip, Pane, SubHeading } from '@gamedev-tools/ui';
import {
  damageNeeded,
  metricById,
  metricValue,
  performance,
  rangeBands,
  shotTimeMs,
} from '../model/index.ts';
import { selectedWeapon, target, type Lab } from '../state/lab.ts';
import { atLeast, metres, metricText, milliseconds, one, shots } from '../text.ts';
import { targetText } from './ComparePane.tsx';
import { weaponColor } from './WeaponsPane.tsx';

const TABLE_RANGES = [0.1, 0.25, 0.5, 0.75, 1];

export function DetailPane({ lab }: { lab: Lab }) {
  const { view, project } = lab;
  const { damageModel } = project;
  const { id, name, weapon } = selectedWeapon(lab);
  const aim = target(lab);
  const metric = metricById(view.metric);
  const now = performance(damageModel, weapon, aim).shotsToKill;

  const counts = now === Infinity ? [1, 2, 3] : [now - 1, now, now + 1].filter((n) => n > 0);
  const nothingGetsThrough = damageNeeded(damageModel, weapon, aim, 1) === Infinity;

  return (
    <Pane title={`${name} in detail`} color={weaponColor(lab, id)}>
      <div className="blocks">
        <div className="block-narrow stack tight">
          <SubHeading
            info={
              <InfoTip about="breakpoints">
                Ranges where the number of shots to kill changes. Based on the current target:{' '}
                {targetText(lab)}.
              </InfoTip>
            }
          >
            Breakpoints
          </SubHeading>
          <DataTable
            label="Breakpoints"
            columns={['Range', 'Shots to kill', 'Time to kill']}
            rows={rangeBands(damageModel, weapon, aim, view.maxMetres).map((band) => ({
              id: String(band.fromMetres),
              cells: [
                <strong key="range">
                  {band.fromMetres === band.toMetres
                    ? metres(band.fromMetres)
                    : `${String(band.fromMetres)} to ${metres(band.toMetres)}`}
                </strong>,
                shots(band.shotsToKill),
                milliseconds(band.timeToKillMs),
              ],
            }))}
          />
          <div className="gap-above" />
          <SubHeading
            info={
              <InfoTip about="damage needed">
                The lowest damage stat that kills in that many shots at {metres(view.metres)}.
                Anything between two rows gives the same result.
              </InfoTip>
            }
          >
            Damage needed at {metres(view.metres)}
          </SubHeading>
          {nothingGetsThrough ? (
            <p>No damage gets through at this range.</p>
          ) : (
            <DataTable
              label="Damage needed"
              columns={['Shots to kill', 'Minimum damage', 'Time to kill']}
              rows={counts.map((count) => ({
                id: String(count),
                cells: [
                  <strong key="shots">
                    {shots(count)}
                    {count === now && ' (now)'}
                  </strong>,
                  atLeast(damageNeeded(damageModel, weapon, aim, count)),
                  milliseconds(shotTimeMs(weapon, count)),
                ],
              }))}
            />
          )}
        </div>

        <div className="block-wide stack tight">
          <SubHeading>{metric.label} by range and armour</SubHeading>
          <DataTable
            label={`${metric.label} by range and armour`}
            columns={[
              'Armour',
              ...TABLE_RANGES.map((share) => metres(Math.round(share * view.maxMetres))),
            ]}
            rows={[null, ...damageModel.armourClasses].map((armour) => ({
              id: armour?.id ?? '',
              cells: [
                <strong key="armour">{armour?.name ?? 'None'}</strong>,
                ...TABLE_RANGES.map((share) => {
                  const result = performance(damageModel, weapon, {
                    ...aim,
                    armour,
                    metres: Math.round(share * view.maxMetres),
                  });
                  const showShots = metric.id === 'ttk' || metric.id === 'damage';
                  return (
                    <div key={share}>
                      <strong>
                        {metric.higherIsBetter
                          ? one(metricValue(result, metric.id))
                          : metricText(result, metric.id)}
                      </strong>
                      {result.shotsToKill !== Infinity && (
                        <div className="ui-note">
                          {showShots
                            ? shots(result.shotsToKill)
                            : milliseconds(result.timeToKillMs)}
                        </div>
                      )}
                    </div>
                  );
                }),
              ],
            }))}
          />
        </div>
      </div>
    </Pane>
  );
}
