/** The button that unfolds a row's extra settings. */
export function MoreButton({
  name,
  open,
  onClick,
}: {
  name: string;
  open: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="remove more"
      aria-label={`More settings for ${name}`}
      aria-expanded={open}
      onClick={onClick}
    >
      <svg viewBox="0 0 12 12" aria-hidden="true">
        <path d={open ? 'M2 8l4-4 4 4' : 'M2 4l4 4 4-4'} />
      </svg>
    </button>
  );
}

export function RemoveButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button type="button" className="remove" aria-label={`Delete ${name}`} onClick={onClick}>
      ×
    </button>
  );
}
