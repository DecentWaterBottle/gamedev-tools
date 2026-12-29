import { Button, Dialog } from '@gamedev-tools/ui';
import { useState } from 'react';
import type { Economy } from './economy.ts';
import { EXAMPLES } from './examples.ts';
import { ItemIcon } from './Icon.tsx';

interface ExamplesProps {
  open: boolean;
  /** Whether choosing one would lose something. */
  changed: boolean;
  onPick: (economy: Economy) => void;
  onClose: () => void;
}

export function Examples({ open, changed, onPick, onClose }: ExamplesProps) {
  const [wanted, setWanted] = useState<(typeof EXAMPLES)[number] | null>(null);
  const close = () => {
    setWanted(null);
    onClose();
  };
  const pick = (economy: Economy) => {
    onPick(economy);
    close();
  };
  return (
    <Dialog title={wanted ? 'Replace your changes?' : 'Start from'} open={open} onClose={close}>
      {wanted ? (
        <>
          <p>Everything you’ve set up here will be lost.</p>
          <div className="add">
            <Button
              primary
              onClick={() => {
                pick(wanted.economy);
              }}
            >
              Replace
            </Button>
            <Button onClick={close}>Keep my changes</Button>
          </div>
        </>
      ) : (
        <div className="examples">
          {EXAMPLES.map((one) => (
            <Button
              key={one.label}
              onClick={() => {
                if (changed) setWanted(one);
                else pick(one.economy);
              }}
            >
              <i className="chip">
                <ItemIcon icon={one.icon} />
              </i>
              <span>
                <b>{one.label}</b>
                <br />
                {one.about}
              </span>
            </Button>
          ))}
        </div>
      )}
    </Dialog>
  );
}
