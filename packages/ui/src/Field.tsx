import { useId, useState, type ReactNode } from 'react';

interface FieldProps {
  /** Includes the unit, such as "Reload (s)". */
  label: string;
  /** An `InfoTip` shown beside the label. */
  info?: ReactNode;
}

function FieldLabel({ id, label, info }: FieldProps & { id: string }) {
  return (
    <div className="ui-label">
      <label htmlFor={id}>{label}</label>
      {info}
    </div>
  );
}

interface TextFieldProps extends FieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function TextField({ label, info, value, onChange }: TextFieldProps) {
  const id = useId();
  return (
    <div className="ui-field">
      <FieldLabel id={id} label={label} info={info} />
      <input
        id={id}
        className="ui-input"
        type="text"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
    </div>
  );
}

interface NumberFieldProps extends FieldProps {
  value: number;
  /** Only called with numbers that are allowed. */
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Only allow whole numbers. */
  integer?: boolean;
}

/**
 * A number that updates as people type. A value that isn't allowed stays visible but isn't
 * applied, and leaving the field brings back the last one that was.
 */
export function NumberField({
  label,
  info,
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  integer = false,
}: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  const allowed = (text: string) => {
    const number = Number(text);
    return (
      text.trim() !== '' &&
      Number.isFinite(number) &&
      number >= min &&
      number <= max &&
      (!integer || Number.isInteger(number))
    );
  };

  return (
    <div className="ui-field">
      <FieldLabel id={id} label={label} info={info} />
      <input
        id={id}
        className="ui-input"
        type="number"
        min={Number.isFinite(min) ? min : undefined}
        max={Number.isFinite(max) ? max : undefined}
        step={step}
        value={draft ?? String(value)}
        aria-invalid={draft !== null && !allowed(draft)}
        onChange={(event) => {
          const text = event.target.value;
          setDraft(text);
          if (allowed(text)) onChange(Number(text));
        }}
        onBlur={() => {
          setDraft(null);
        }}
      />
    </div>
  );
}
