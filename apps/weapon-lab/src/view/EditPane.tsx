import { InfoTip, NumberField, Pane, SubHeading, TextField } from '@gamedev-tools/ui';
import { changeStats, renameWeapon, setArchetype, setMultiplier } from '../state/changes.ts';
import { selectedWeapon, type Lab, type Update } from '../state/lab.ts';
import { metres } from '../text.ts';
import { CurveEditor } from './CurveEditor.tsx';
import { IconPicker } from './IconPicker.tsx';
import { weaponColor } from './WeaponsPane.tsx';

export function EditPane({ lab, update }: { lab: Lab; update: Update }) {
  const { id, name, weapon } = selectedWeapon(lab);
  const [firstPart] = lab.project.damageModel.bodyParts;
  const override = weapon.bodyPartOverrides?.find((o) => o.bodyPartId === firstPart?.id);
  const pellets = weapon.projectilesPerShot ?? 1;
  const color = weaponColor(lab, id);

  return (
    <div className="side right">
      <Pane title={`Edit ${name}`} color={color}>
        {/* The key clears half-typed values when another weapon is chosen. */}
        <div key={id} className="stack">
          <TextField
            label="Name"
            value={name}
            onChange={(value) => {
              update((l) => renameWeapon(l, value));
            }}
          />
          <IconPicker lab={lab} update={update} />
          <div className="pair">
            <TextField
              label="Type"
              optional
              value={weapon.archetype ?? ''}
              onChange={(value) => {
                update((l) => setArchetype(l, value));
              }}
            />
            <NumberField
              label={pellets > 1 ? 'Damage per pellet' : 'Damage'}
              value={weapon.damage}
              onChange={(damage) => {
                update((l) => changeStats(l, { damage }));
              }}
            />
            <NumberField
              label="Pellets per shot"
              value={pellets}
              min={1}
              max={1000}
              integer
              onChange={(projectilesPerShot) => {
                update((l) => changeStats(l, { projectilesPerShot }));
              }}
            />
            <NumberField
              label="Fire rate (rpm)"
              value={weapon.fireRateRpm}
              min={1}
              step={10}
              onChange={(fireRateRpm) => {
                update((l) => changeStats(l, { fireRateRpm }));
              }}
            />
            <NumberField
              label="Magazine"
              value={weapon.magazineSize}
              min={1}
              integer
              onChange={(magazineSize) => {
                update((l) => changeStats(l, { magazineSize }));
              }}
            />
            <NumberField
              label="Reload (s)"
              value={weapon.reloadSeconds}
              step={0.1}
              onChange={(reloadSeconds) => {
                update((l) => changeStats(l, { reloadSeconds }));
              }}
            />
            <NumberField
              label="Penetration"
              value={weapon.penetration}
              info={
                <InfoTip about="penetration">
                  Strength against armour. The higher it is above the armour&apos;s rating, the more
                  of each shot gets through.
                </InfoTip>
              }
              onChange={(penetration) => {
                update((l) => changeStats(l, { penetration }));
              }}
            />
            {firstPart && (
              <NumberField
                label={`${firstPart.name} multiplier`}
                value={override?.multiplier ?? firstPart.multiplier}
                step={0.05}
                info={
                  <InfoTip about={`${firstPart.name.toLowerCase()} multiplier`}>
                    Damage multiplier for {firstPart.name.toLowerCase()} hits with this weapon. Once
                    changed, it replaces the one under Hit multipliers.
                  </InfoTip>
                }
                onChange={(multiplier) => {
                  update((l) => setMultiplier(l, firstPart, multiplier));
                }}
              />
            )}
          </div>

          <div className="tip-area">
            <SubHeading
              info={
                <InfoTip about="damage falloff" up>
                  Share of the weapon&apos;s damage left at each range. Damage stays level before
                  the first point and after the last.
                </InfoTip>
              }
            >
              Damage falloff
            </SubHeading>
            <p className="ui-note curve-note">Drag points or use the arrow keys.</p>
            <CurveEditor
              curve={weapon.falloff}
              area={{ minX: 0, maxX: lab.view.maxMetres }}
              color={color}
              label={metres}
              onChange={(falloff) => {
                update((l) => changeStats(l, { falloff }));
              }}
            />
          </div>
        </div>
      </Pane>
    </div>
  );
}
