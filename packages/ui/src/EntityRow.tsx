import type { ReactNode } from 'react';
import { ColorKey } from './Pane.tsx';

interface EntityRowProps {
  name: string;
  /** What kind of thing it is, such as "SMG". */
  type?: string;
  /** Its colour on the chart. Not needed with an `icon`. */
  color?: string;
  /** A small drawing in its chart colour, shown instead of the colour square. */
  icon?: ReactNode;
  /** Whether it is on the chart. */
  shown: boolean;
  onShownChange: (shown: boolean) => void;
  /** Set when no more can be shown. */
  showDisabled?: boolean;
  /** Whether it is the one being edited. */
  selected: boolean;
  onSelect: () => void;
}

/** A row in the list of things a tool works on: tick to show it, click the name to edit it. */
export function EntityRow({
  name,
  type,
  color,
  icon,
  shown,
  onShownChange,
  showDisabled = false,
  selected,
  onSelect,
}: EntityRowProps) {
  return (
    <div className={selected ? 'ui-row on' : 'ui-row'}>
      <input
        type="checkbox"
        aria-label={`Compare ${name}`}
        checked={shown}
        disabled={showDisabled}
        onChange={(event) => {
          onShownChange(event.target.checked);
        }}
      />
      {icon ?? (color !== undefined && <ColorKey color={color} />)}
      <button type="button" aria-pressed={selected} onClick={onSelect}>
        <strong>{name}</strong>
        {type !== undefined && <span className="ui-note">{type}</span>}
      </button>
    </div>
  );
}
