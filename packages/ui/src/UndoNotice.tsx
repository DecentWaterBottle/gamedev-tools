import { Button } from './Button.tsx';

interface UndoNoticeProps {
  /** What just happened, or null to show nothing. */
  message: string | null;
  onUndo: () => void;
  onDismiss: () => void;
}

/** Shown after something is deleted or replaced. */
export function UndoNotice({ message, onUndo, onDismiss }: UndoNoticeProps) {
  return (
    <div role="status">
      {message !== null && (
        <div className="ui-notice">
          <span>{message}</span>
          <Button onClick={onUndo}>Undo</Button>
          <Button onClick={onDismiss}>Dismiss</Button>
        </div>
      )}
    </div>
  );
}
