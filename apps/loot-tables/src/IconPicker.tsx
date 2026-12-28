import { CONTAINERS, containerOf, ITEM_ICONS } from '@gamedev-tools/pixel';
import { Button, Dialog } from '@gamedev-tools/ui';
import { useState, type ReactNode } from 'react';
import { ContainerIcon, ItemIcon } from './Icon.tsx';

interface PickerProps {
  /** What the icon is for, or nothing while the picker is closed. */
  name: string | undefined;
  chosen: string | undefined;
  onPick: (id: string) => void;
  onClose: () => void;
}

interface ChoiceProps extends PickerProps {
  options: readonly { id: string; label: string }[];
  icon: (id: string) => ReactNode;
}

const Choices = ({ options, icon, chosen, onPick, onClose }: ChoiceProps) => (
  <div className="icons">
    {options.map(({ id, label }) => (
      <Button
        key={id}
        pressed={id === chosen}
        onClick={() => {
          onPick(id);
          onClose();
        }}
      >
        <i className="chip">{icon(id)}</i>
        <span>{label}</span>
      </Button>
    ))}
  </div>
);

function ItemChoices(props: PickerProps) {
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
          <Choices {...props} options={icons} icon={(id) => <ItemIcon icon={id} />} />
        </div>
      ))}
      {groups.length === 0 && <p>No icon matches that.</p>}
    </>
  );
}

// Both stay on the page while closed, so the browser can put the focus back where it was.

export const ItemIconPicker = (props: PickerProps) => (
  <Dialog
    title={`Icon for ${props.name ?? ''}`}
    open={props.name !== undefined}
    onClose={props.onClose}
  >
    {props.name !== undefined && <ItemChoices {...props} />}
  </Dialog>
);

export const ContainerPicker = (props: PickerProps) => (
  <Dialog
    title={`Container for ${props.name ?? ''}`}
    open={props.name !== undefined}
    onClose={props.onClose}
  >
    {props.name !== undefined && (
      <Choices
        {...props}
        chosen={containerOf(props.chosen).id}
        options={CONTAINERS}
        icon={(id) => <ContainerIcon id={id} />}
      />
    )}
  </Dialog>
);
