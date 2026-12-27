import { useEffect, useRef, useState, type ReactNode } from 'react';

interface InfoTipProps {
  /** What it explains, such as "penetration curve". */
  about: string;
  /** Opens above the button, so it doesn't cover a chart below. */
  up?: boolean;
  children: ReactNode;
}

/**
 * An "i" button that explains a term. Hovering shows it and clicking keeps it open.
 * The text is placed inside the nearest parent with `position: relative`.
 */
export function InfoTip({ about, up = false, children }: InfoTipProps) {
  const [state, setState] = useState<'closed' | 'hovered' | 'pinned'>('closed');
  const root = useRef<HTMLSpanElement>(null);
  const open = state !== 'closed';

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && root.current?.contains(event.target)) return;
      setState('closed');
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setState('closed');
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <span
      ref={root}
      className="ui-info"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setState((s) => (s === 'closed' ? 'hovered' : s));
      }}
      onPointerLeave={() => {
        setState((s) => (s === 'hovered' ? 'closed' : s));
      }}
    >
      <button
        type="button"
        aria-label={`About ${about}`}
        aria-expanded={open}
        onClick={() => {
          setState((s) => (s === 'pinned' ? 'closed' : 'pinned'));
        }}
        onBlur={() => {
          setState('closed');
        }}
      >
        i
      </button>
      <span role="status">
        {open && <span className={up ? 'ui-tip up' : 'ui-tip'}>{children}</span>}
      </span>
    </span>
  );
}
