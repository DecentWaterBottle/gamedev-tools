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
  /** Not called with an empty value, unless it's optional. */
  onChange: (value: string) => void;
  optional?: boolean;
}

/** Text that updates as people type. Leaving a required field empty brings back its last value. */
export function TextField({ label, info, value, onChange, optional = false }: TextFieldProps) {
  const id = useId();
  return (
    <div className="ui-field">
      <FieldLabel id={id} label={label} info={info} />
      <TextInput
        id={id}
        className="ui-input"
        value={value}
        onChange={onChange}
        optional={optional}
      />
    </div>
  );
}

interface TextInputProps {
  id?: string;
  className: string;
  /** Needed when there is no visible label. */
  label?: string;
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
}

/** The box inside a `TextField`, for places that have no room for a label. */
export function TextInput({
  id,
  className,
  label,
  value,
  onChange,
  optional = false,
}: TextInputProps) {
  const [cleared, setCleared] = useState(false);
  return (
    <input
      id={id}
      className={className}
      type="text"
      aria-label={label}
      maxLength={100}
      value={cleared ? '' : value}
      aria-invalid={cleared}
      onChange={(event) => {
        const text = event.target.value;
        const missing = !optional && text === '';
        setCleared(missing);
        if (!missing) onChange(text);
      }}
      onBlur={() => {
        setCleared(false);
      }}
    />
  );
}

interface NumberFieldProps extends FieldProps {
  value: number;
  /** Only called with numbers that are allowed. */
  onChange: (value: number) => void;
  /** 0 unless set. */
  min?: number;
  /** 1,000,000 unless set. */
  max?: number;
  step?: number;
  /** Only allow whole numbers. */
  integer?: boolean;
}

/** A number with a label above it. See `NumberInput` for how it behaves. */
export function NumberField({ label, info, ...input }: NumberFieldProps) {
  const id = useId();
  return (
    <div className="ui-field">
      <FieldLabel id={id} label={label} info={info} />
      <NumberInput id={id} {...input} />
    </div>
  );
}

interface NumberInputProps extends Omit<NumberFieldProps, 'label' | 'info'> {
  id?: string;
  /** Needed when there is no visible label. */
  label?: string;
}

/**
 * A number that updates as people type. A value that isn't allowed stays visible but isn't
 * applied, and leaving the field brings back the last one that was. This is the box inside a
 * `NumberField`, for places that have no room for a label.
 */
export function NumberInput({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = 1_000_000,
  step = 1,
  integer = false,
}: NumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const allowed = (text: string) => {
    const number = Number(text);
    return (
      text.trim() !== '' &&
      Number.isFinite(number) &&
      number >= min &&
      number <= max &&
      (!integer || Number.isSafeInteger(number))
    );
  };

  return (
    <input
      aria-label={label}
      id={id}
      className="ui-input"
      type="number"
      min={min}
      max={max}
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
  );
}
