import type { ComponentProps } from 'react';

interface ButtonProps extends Omit<ComponentProps<'button'>, 'className' | 'aria-pressed'> {
  /** The main action. At most one in a group. */
  primary?: boolean;
  /** For a button that stays on or off. */
  pressed?: boolean;
}

export function Button({ primary = false, pressed, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={primary ? 'ui-btn primary' : 'ui-btn'}
      aria-pressed={pressed}
    />
  );
}
