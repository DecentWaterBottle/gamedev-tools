import { NumberField, Pane, SegmentedControl } from '@gamedev-tools/ui';
import { useState } from 'react';
import { metricById, METRICS, performance, type Zoom } from '../model/index.ts';
import { changeModel, changeView, setMaxMetres } from '../state/changes.ts';
import {
  target,
  targetArmour,
  targetBodyPart,
  weaponsOf,
  type Lab,
  type Update,
} from '../state/lab.ts';
import { LONGEST_RANGE, SHORTEST_RANGE } from '../state/view.ts';
import { headline } from '../text.ts';
import { Comparison } from './Comparison.tsx';
import { FiringRange } from './FiringRange.tsx';
import { RangeChart } from './RangeChart.tsx';

const NO_ARMOUR = '';

/** The current target in a few words, such as "Light armour, torso, 100 health". */
export function targetText(lab: Lab): string {
  const armour = targetArmour(lab);
  return [
    armour ? `${armour.name} armour` : 'No armour',
    targetBodyPart(lab).name.toLowerCase(),
    `${String(lab.project.damageModel.targetHealth)} health`,
  ].join(', ');
}

export function ComparePane({ lab, update }: { lab: Lab; update: Update }) {
  const { view, project } = lab;
  const { damageModel } = project;
  const metric = metricById(view.metric);

  // A zoom chosen by hand only makes sense for the lines it was chosen for.
  const zoomedOn = [view.metric, view.armourId, view.bodyPartId, damageModel.targetHealth].join();
  const [zoom, setZoom] = useState<{ value: Zoom; on: string }>({ value: 'whole', on: '' });
  const currentZoom = zoom.value === 'fit' || zoom.on === zoomedOn ? zoom.value : 'whole';

  const entries = weaponsOf(project)
    .filter((weapon) => view.shown.includes(weapon.id))
    .map((weapon) => ({
      id: weapon.id,
      name: weapon.name,
      weapon: weapon.weapon,
      result: performance(damageModel, weapon.weapon, target(lab)),
    }));

  return (
    <div className="centre">
      <Pane title="Compare weapons" note={targetText(lab)}>
        <div className="stack wide-gap">
          <div className="filters">
            <SegmentedControl
              label="Measure"
              options={METRICS.map(({ id, label }) => ({ value: id, label }))}
              value={view.metric}
              onChange={(id) => {
                update((l) => changeView(l, { metric: id }));
              }}
            />
            <SegmentedControl
              label="Target armour"
              options={[
                { value: NO_ARMOUR, label: 'None' },
                ...damageModel.armourClasses.map(({ id, name }) => ({
                  value: id,
                  label: name,
                })),
              ]}
              value={view.armourId ?? NO_ARMOUR}
              onChange={(id) => {
                update((l) => changeView(l, { armourId: id === NO_ARMOUR ? null : id }));
              }}
            />
            <SegmentedControl
              label="Body part hit"
              options={damageModel.bodyParts.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              value={view.bodyPartId}
              onChange={(id) => {
                update((l) => changeView(l, { bodyPartId: id }));
              }}
            />
            <div className="short-field">
              <NumberField
                label="Target health"
                value={damageModel.targetHealth}
                min={1}
                onChange={(targetHealth) => {
                  update((l) => changeModel(l, { targetHealth }));
                }}
              />
            </div>
            <div className="short-field">
              <NumberField
                label="Longest range (m)"
                value={view.maxMetres}
                min={SHORTEST_RANGE}
                max={LONGEST_RANGE}
                step={10}
                integer
                onChange={(maxMetres) => {
                  update((l) => setMaxMetres(l, maxMetres));
                }}
              />
            </div>
          </div>

          <p className="ui-finding">{headline(entries, metric, view.metres)}</p>

          <RangeChart
            lab={lab}
            entries={entries}
            metric={metric}
            zoom={currentZoom}
            onZoom={(value) => {
              setZoom({ value, on: zoomedOn });
            }}
            onRange={(metres) => {
              update((l) => (l.view.metres === metres ? l : changeView(l, { metres })));
            }}
          />
          {entries.length > 0 && <FiringRange lab={lab} entries={entries} />}
          <Comparison lab={lab} entries={entries} metric={metric} />
        </div>
      </Pane>
    </div>
  );
}
