import { useState } from 'react';
import {
  AppBar,
  BRAND_NAME,
  SITE_URL,
  Button,
  ColorKey,
  DataTable,
  Dialog,
  EntityRow,
  HelpDialog,
  InfoTip,
  NumberField,
  Pane,
  SegmentedControl,
  SERIES_SLOTS,
  seriesColor,
  SubHeading,
  TextField,
  useTheme,
  type SeriesSlot,
} from '../src/index.ts';
import './gallery.css';

const WEAPONS: readonly { id: string; type: string; slot: SeriesSlot }[] = [
  { id: 'Carbine', type: 'Assault rifle', slot: 1 },
  { id: 'Compact SMG', type: 'SMG', slot: 2 },
  { id: 'Marksman Rifle', type: 'DMR', slot: 3 },
];

const ARMOUR = [
  { value: 'none', label: 'None' },
  { value: 'light', label: 'Light' },
  { value: 'heavy', label: 'Heavy' },
] as const;
type Armour = (typeof ARMOUR)[number]['value'];

/** Every shared component on one page. Run `pnpm --filter @gamedev-tools/ui dev` to see it. */
export function Gallery() {
  const [theme, setTheme] = useTheme();
  const [dialog, setDialog] = useState<'help' | 'plain' | null>(null);
  const [project, setProject] = useState(BRAND_NAME);
  const [name, setName] = useState('Carbine');
  const [damage, setDamage] = useState(34);
  const [penetration, setPenetration] = useState(35);
  const [armour, setArmour] = useState<Armour>('light');
  const [shown, setShown] = useState<readonly string[]>(['Carbine', 'Compact SMG']);
  const [selected, setSelected] = useState('Carbine');

  const closeDialog = () => {
    setDialog(null);
  };

  return (
    <div className="ui">
      <AppBar
        tool="Components"
        home={SITE_URL}
        project={project}
        onProjectChange={setProject}
        theme={theme}
        onThemeChange={setTheme}
        onHelp={() => {
          setDialog('help');
        }}
      >
        <Button
          onClick={() => {
            setDialog('plain');
          }}
        >
          Open dialog
        </Button>
      </AppBar>

      <main className="gallery">
        <Pane title="Lists" note="Tick to compare">
          {WEAPONS.map(({ id, type, slot }) => (
            <EntityRow
              key={id}
              name={id}
              type={type}
              color={seriesColor(slot)}
              shown={shown.includes(id)}
              onShownChange={(on) => {
                setShown(on ? [...shown, id] : shown.filter((other) => other !== id));
              }}
              selected={selected === id}
              onSelect={() => {
                setSelected(id);
              }}
            />
          ))}
        </Pane>

        <Pane title="Edit Carbine" color={seriesColor(1)}>
          <div className="stack">
            <TextField label="Name" value={name} onChange={setName} />
            <div className="pair">
              <NumberField label="Damage" value={damage} onChange={setDamage} min={0} />
              <NumberField
                label="Penetration"
                value={penetration}
                onChange={setPenetration}
                min={0}
                info={
                  <InfoTip about="penetration">
                    Strength against armour. The higher it is above the armour&apos;s rating, the
                    more of each shot gets through.
                  </InfoTip>
                }
              />
            </div>
            <SegmentedControl
              label="Target armour"
              options={ARMOUR}
              value={armour}
              onChange={setArmour}
            />
          </div>
        </Pane>

        <Pane title="Buttons and colours">
          <div className="stack">
            <div className="row">
              <Button primary>Copy JSON</Button>
              <Button>Duplicate</Button>
              <Button disabled>Zoom out</Button>
            </div>
            <div className="row">
              {SERIES_SLOTS.map((slot) => (
                <span key={slot} className="row">
                  <ColorKey color={seriesColor(slot)} />
                  {slot}
                </span>
              ))}
            </div>
          </div>
        </Pane>

        <Pane title="Results" note="Light armour, torso, 100 health">
          <div className="stack">
            <p className="ui-finding">Carbine kills fastest at 50&nbsp;m: 257&nbsp;ms</p>
            <SubHeading
              info={
                <InfoTip about="breakpoints">
                  Ranges where the number of shots to kill changes.
                </InfoTip>
              }
            >
              Breakpoints
            </SubHeading>
            <DataTable
              label="Breakpoints"
              columns={['Range', 'Shots to kill', 'Time to kill']}
              rows={[
                { id: 'near', cells: [<strong key="range">0 to 69 m</strong>, 4, '257 ms'] },
                { id: 'far', cells: [<strong key="range">70 to 100 m</strong>, 5, '343 ms'] },
              ]}
            />
          </div>
        </Pane>
      </main>

      <Dialog title="Dialog" open={dialog === 'plain'} onClose={closeDialog}>
        <p>Escape or Close shuts it.</p>
      </Dialog>
      <HelpDialog
        tool="Components"
        open={dialog === 'help'}
        onClose={closeDialog}
        sections={{
          whatThisDoes: <p>Shows every shared component.</p>,
          quickStart: <p>Change the theme and try the controls.</p>,
          readingTheResults: <p>The figures are examples.</p>,
          howItIsWorkedOut: <p>Nothing is calculated here.</p>,
          wordsExplained: <p>Pane: a labelled area of a tool.</p>,
          notIncluded: <p>Charts.</p>,
          yourData: <p>Nothing is saved.</p>,
        }}
      />
    </div>
  );
}
