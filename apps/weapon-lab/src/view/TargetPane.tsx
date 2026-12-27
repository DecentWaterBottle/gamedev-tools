import type { ArmourClass } from '@gamedev-tools/format';
import { Button, InfoTip, NumberField, Pane, SubHeading, TextField } from '@gamedev-tools/ui';
import { curveAt, shareThrough } from '../model/index.ts';
import {
  addArmour,
  changeArmour,
  changeModel,
  deleteArmour,
  setBodyPartMultiplier,
  setProtects,
} from '../state/changes.ts';
import {
  selectedWeapon,
  targetArmour,
  targetBodyPart,
  type Lab,
  type Update,
} from '../state/lab.ts';
import { one, percent, two } from '../text.ts';
import { CurveEditor } from './CurveEditor.tsx';

const signed = (value: number) => (value > 0 ? `+${two(value)}` : two(value).replace('-', '−'));

export function TargetPane({ lab, update }: { lab: Lab; update: Update }) {
  const { damageModel } = lab.project;
  const span = lab.view.penetrationSpan;
  return (
    <Pane title="Target and armour" note="Applies to all weapons">
      <div className="blocks">
        <div className="block-small stack tight">
          <SubHeading
            info={
              <InfoTip about="hit multipliers">
                Damage is multiplied by this value when the body part is hit. 2 means double damage.
              </InfoTip>
            }
          >
            Hit multipliers
          </SubHeading>
          <div className="pair">
            {damageModel.bodyParts.map(({ id, name, multiplier }) => (
              <NumberField
                key={id}
                label={`${name} ×`}
                value={multiplier}
                step={0.05}
                onChange={(value) => {
                  update((l) => setBodyPartMultiplier(l, id, value));
                }}
              />
            ))}
          </div>
        </div>

        <div className="block-wide stack tight">
          <SubHeading
            info={
              <InfoTip about="armour classes">
                Armour only reduces damage to the body parts it protects. Rating decides how much of
                a shot is stopped. Reduction decides how much damage that removes.
              </InfoTip>
            }
          >
            Armour classes
          </SubHeading>
          {damageModel.armourClasses.map((armour) => (
            <ArmourCard key={armour.id} lab={lab} update={update} armour={armour} />
          ))}
          <div>
            <Button
              onClick={() => {
                update(addArmour);
              }}
            >
              Add armour class
            </Button>
          </div>
        </div>

        <div className="block-narrow tip-area">
          <SubHeading
            info={
              <InfoTip about="penetration curve" up>
                Take the weapon&apos;s penetration, subtract the armour&apos;s rating, and find the
                result along the bottom. The height of the line is how much of the shot gets
                through.
                <PenetrationExample lab={lab} />
              </InfoTip>
            }
          >
            Penetration curve
          </SubHeading>
          <p className="ui-note curve-note">
            How much of a shot gets through armour, by penetration minus rating. Drag points or use
            the arrow keys.
          </p>
          <CurveEditor
            curve={damageModel.penetrationCurve}
            area={{ minX: -span, maxX: span }}
            color="var(--ink)"
            label={signed}
            zeroLine
            onChange={(penetrationCurve) => {
              update((l) => changeModel(l, { penetrationCurve }));
            }}
          />
          <p className="curve-values">{penetrationText(lab)}</p>
        </div>
      </div>
    </Pane>
  );
}

function penetrationText(lab: Lab): string {
  const armour = targetArmour(lab);
  const part = targetBodyPart(lab);
  const { name, weapon } = selectedWeapon(lab);
  if (!armour) return 'No target armour selected.';
  if (!armour.protects.includes(part.id)) {
    return `${armour.name} armour doesn't protect the ${part.name.toLowerCase()}.`;
  }
  const through = percent(shareThrough(lab.project.damageModel, weapon, armour));
  return `${name} (${two(weapon.penetration)}) vs ${armour.name} (${two(armour.rating)}): ${through} gets through.`;
}

/** Works the penetration curve through with the current weapon and armour. */
function PenetrationExample({ lab }: { lab: Lab }) {
  const { damageModel } = lab.project;
  const armour = targetArmour(lab) ?? damageModel.armourClasses[0];
  if (!armour) return null;
  const { name, weapon } = selectedWeapon(lab);
  const through = shareThrough(damageModel, weapon, armour);
  const margin = one(weapon.penetration - armour.rating).replace('-', '−');
  return (
    <>
      {' '}
      {name} against {armour.name}: {two(weapon.penetration)} − {two(armour.rating)} = {margin}, so{' '}
      {percent(through)} gets through. {armour.name} removes {percent(armour.damageReduction)} from
      a fully stopped shot, so this one loses {percent(armour.damageReduction * (1 - through))}.
    </>
  );
}

interface ArmourCardProps {
  lab: Lab;
  update: Update;
  armour: ArmourClass;
}

function ArmourCard({ lab, update, armour }: ArmourCardProps) {
  const { bodyParts, penetrationCurve } = lab.project.damageModel;
  const { id, name, rating, damageReduction, protects } = armour;
  return (
    <div className="ui-card armour" role="group" aria-label={name}>
      <div className="armour-name">
        <TextField
          label="Name"
          value={name}
          onChange={(value) => {
            update((l) => changeArmour(l, id, { name: value }));
          }}
        />
      </div>
      <div className="armour-number">
        <NumberField
          label="Rating"
          value={rating}
          info={
            <InfoTip about="rating">
              Strength against penetration. If a weapon&apos;s penetration equals the rating,{' '}
              {percent(curveAt(penetrationCurve, 0))} of the shot gets through.
            </InfoTip>
          }
          onChange={(value) => {
            update((l) => changeArmour(l, id, { rating: value }));
          }}
        />
      </div>
      <div className="armour-number">
        <NumberField
          label="Reduction (%)"
          value={Number(two(damageReduction * 100))}
          max={100}
          info={
            <InfoTip about="reduction">
              Damage removed when a shot is fully stopped. If half the shot gets through, half as
              much is removed: {percent(damageReduction / 2)}.
            </InfoTip>
          }
          onChange={(value) => {
            update((l) => changeArmour(l, id, { damageReduction: value / 100 }));
          }}
        />
      </div>
      <div className="armour-parts" role="group" aria-label="Protects">
        <span className="ui-note">Protects</span>
        {bodyParts.map((part) => (
          <label key={part.id} className="tick-box">
            <input
              type="checkbox"
              checked={protects.includes(part.id)}
              onChange={(event) => {
                const on = event.target.checked;
                update((l) => setProtects(l, armour, part, on));
              }}
            />
            {part.name}
          </label>
        ))}
        <Button
          aria-label={`Remove ${name}`}
          onClick={() => {
            update((l) => deleteArmour(l, armour));
          }}
        >
          Remove
        </Button>
      </div>
    </div>
  );
}
