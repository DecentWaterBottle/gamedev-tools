import { ITEM_ICONS } from '@gamedev-tools/pixel';
import { Button, Dialog } from '@gamedev-tools/ui';
import { useState } from 'react';
import { ItemIcon } from './Icon.tsx';

interface PickerProps {
  /** What the icon is for, or nothing while the picker is closed. */
  name: string | undefined;
  chosen: string | undefined;
  onPick: (id: string) => void;
  onClose: () => void;
}

function Choices({ chosen, onPick, onClose }: PickerProps) {
  const [search, setSearch] = useState('');
  const wanted = search.trim().toLowerCase();
  const groups = ITEM_ICONS.map(({ label, icons }) => ({
    label,
    icons: label.toLowerCase().includes(wanted)
      ? icons
      : icons.filter((icon) => icon.label.toLowerCase().includes(wanted)),
  })).filter(({ icons }) => icons.length > 0);

  return (
    <>
      <input
        type="search"
        className="ui-input search"
        placeholder="Search icons"
        aria-label="Search icons"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
        }}
      />
      {groups.map(({ label, icons }) => (
        <div key={label} role="group" aria-label={label}>
          <h3 className="ui-section">{label}</h3>
          <div className="icons">
            {icons.map((icon) => (
              <Button
                key={icon.id}
                pressed={icon.id === chosen}
                onClick={() => {
                  onPick(icon.id);
                  onClose();
                }}
              >
                <i className="chip">
                  <ItemIcon icon={icon.id} />
                </i>
                <span>{icon.label}</span>
              </Button>
            ))}
          </div>
        </div>
      ))}
      {groups.length === 0 && <p>No icon matches that.</p>}
    </>
  );
}

/** Stays on the page while closed, so the browser can put the focus back where it was. */
export const IconPicker = (props: PickerProps) => (
  <Dialog
    title={`Icon for ${props.name ?? ''}`}
    open={props.name !== undefined}
    onClose={props.onClose}
  >
    {props.name !== undefined && <Choices {...props} />}
  </Dialog>
);
