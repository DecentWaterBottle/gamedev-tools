import { useId, type ReactNode } from 'react';

interface PaneProps {
  title: string;
  /** A short instruction or the current settings. Leave it out if it repeats something. */
  note?: string;
  /** Set when the pane is about one thing, to match its colour elsewhere. */
  color?: string;
  children: ReactNode;
}

/** A labelled area of a tool. */
export function Pane({ title, note, color, children }: PaneProps) {
  const titleId = useId();
  return (
    <section className="ui-pane" aria-labelledby={titleId}>
      <div className="ui-pane-head">
        <h2 id={titleId} className="ui-section">
          {color !== undefined && <ColorKey color={color} />}
          <span>{title}</span>
        </h2>
        {note !== undefined && <p className="ui-note">{note}</p>}
      </div>
      <div className="ui-pane-body">{children}</div>
    </section>
  );
}

/** The small square that links a name to its line on a chart. Always show it beside the name. */
export function ColorKey({ color }: { color: string }) {
  return <span className="ui-key" aria-hidden="true" style={{ background: color }} />;
}

/** A heading inside a pane, with an optional `InfoTip`. */
export function SubHeading({ info, children }: { info?: ReactNode; children: ReactNode }) {
  return (
    <div className="ui-label">
      <h3 className="ui-sub">{children}</h3>
      {info}
    </div>
  );
}
