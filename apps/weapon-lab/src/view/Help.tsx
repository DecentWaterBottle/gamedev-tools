import { HelpDialog } from '@gamedev-tools/ui';
import { damageSteps, performance } from '../model/index.ts';
import { selectedWeapon, target, type Lab } from '../state/lab.ts';
import { metres, milliseconds, one, shots, two } from '../text.ts';

interface HelpProps {
  lab: Lab;
  /** Whether the last change was saved in the browser. */
  saved: boolean;
  open: boolean;
  onClose: () => void;
}

export function Help({ lab, saved, open, onClose }: HelpProps) {
  return (
    <HelpDialog
      tool="Weapon Lab"
      open={open}
      onClose={onClose}
      sections={{
        whatThisDoes: (
          <p>
            Weapon Lab calculates how quickly weapons kill at different ranges, so you can balance
            them before putting them in your game.
          </p>
        ),
        quickStart: (
          <ol>
            <li>Tick weapons to add them to the chart.</li>
            <li>Set the target&apos;s armour, body part and health.</li>
            <li>Move across the chart to change the range.</li>
            <li>Click a weapon&apos;s name to edit its stats.</li>
          </ol>
        ),
        readingTheResults: (
          <>
            <p>
              <strong>Chart:</strong> one line per weapon. In time to kill and shots to kill, each
              step up is one extra shot.
            </p>
            <p>
              <strong>Zoom:</strong> use the buttons, Ctrl/Cmd + scroll, or a trackpad pinch. Scroll
              or drag to pan. Fit zooms to the lines on the chart. Zoom out fully to start from zero
              again.
            </p>
            <p>
              <strong>Below the chart:</strong> the same measure at the selected range, best weapon
              first.
            </p>
            <p>
              <strong>Breakpoints:</strong> the ranges where the number of shots changes. A damage
              change that doesn&apos;t cross a breakpoint has no effect on time to kill.
            </p>
          </>
        ),
        howItIsWorkedOut: <Working lab={lab} />,
        wordsExplained: (
          <dl>
            <dt>Time to kill (TTK)</dt>
            <dd>Time from the first hit to the kill.</dd>
            <dt>Damage falloff</dt>
            <dd>Damage lost over distance. At 70%, a 100-damage shot does 70.</dd>
            <dt>Penetration and rating</dt>
            <dd>
              Weapon penetration minus armour rating decides how much of a shot gets through, using
              the penetration curve.
            </dd>
            <dt>Reduction</dt>
            <dd>Damage removed when armour fully stops a shot.</dd>
            <dt>Damage per second</dt>
            <dd>Average over a full magazine plus the reload.</dd>
          </dl>
        ),
        notIncluded: (
          <p>
            Missed shots, recoil, spread, bullet travel time, burst fire and armour wear. Every shot
            and pellet hits the selected body part.
          </p>
        ),
        yourData: (
          <p>
            {saved
              ? 'Your work is saved in this browser and is never sent anywhere. Clearing the browser’s data deletes it, so download a copy from Import / export.'
              : 'This browser is not letting the page save, so your work is lost when you close it. Download a copy from Import / export.'}
          </p>
        ),
      }}
    />
  );
}

/** The calculation for the selected weapon, with its real numbers. */
function Working({ lab }: { lab: Lab }) {
  const { damageModel } = lab.project;
  const { name, weapon } = selectedWeapon(lab);
  const aim = target(lab);
  const steps = damageSteps(damageModel, weapon, aim);
  const { shotsToKill, timeToKillMs } = performance(damageModel, weapon, aim);
  const health = damageModel.targetHealth;
  const gaps = shotsToKill - 1;

  const factors = [
    `${two(weapon.damage)} damage`,
    `${two(steps.falloff)} falloff`,
    `${two(steps.bodyPart)} ${aim.bodyPart.name.toLowerCase()}`,
    ...(aim.armour?.protects.includes(aim.bodyPart.id) ? [`${two(steps.armour)} armour`] : []),
    ...(steps.projectiles > 1 ? [`${String(steps.projectiles)} pellets`] : []),
  ];

  let time = `${String(gaps)} × (60 ÷ ${two(weapon.fireRateRpm)} rpm) = ${milliseconds(timeToKillMs)}`;
  if (shotsToKill === Infinity) time = 'No kill';
  else if (gaps === 0) time = `One shot kills, so time to kill is ${milliseconds(0)}`;
  else if (gaps >= weapon.magazineSize) {
    time = `${String(gaps)} gaps at ${two(weapon.fireRateRpm)} rpm, reloads included = ${milliseconds(timeToKillMs)}`;
  }

  return (
    <>
      <p>
        {name} at {metres(aim.metres)}:
      </p>
      <p className="ui-code">
        {factors.join(' × ')} = {one(steps.perShot)} per shot
      </p>
      <p className="ui-code">
        {steps.perShot > 0
          ? `${two(health)} health ÷ ${one(steps.perShot)} = ${two(health / steps.perShot)}, rounded up to ${shots(shotsToKill)}`
          : 'No damage gets through.'}
      </p>
      <p className="ui-code">{time}</p>
      <p>The first shot lands at 0 ms, so a 4-shot kill takes 3 firing intervals.</p>
    </>
  );
}
