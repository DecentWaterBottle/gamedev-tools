import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from './Button.tsx';

interface DialogProps {
  title: string;
  open: boolean;
  /** Called for the Close button and for Escape. */
  onClose: () => void;
  children: ReactNode;
}

export function Dialog({ title, open, onClose, children }: DialogProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open === open) return;
    if (open) element.showModal();
    else element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="ui-dialog"
      aria-labelledby={titleId}
      onClose={() => {
        // Closing it from the outside also fires this, when another dialog may already be open.
        if (open) onClose();
      }}
    >
      <header>
        <h2 id={titleId} className="ui-title">
          {title}
        </h2>
        <Button onClick={onClose}>Close</Button>
      </header>
      <div>{children}</div>
    </dialog>
  );
}
