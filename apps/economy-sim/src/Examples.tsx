import { Button, Dialog } from '@gamedev-tools/ui';
import { useState } from 'react';
import { EXAMPLES } from './examples.ts';
import { workOn, type Work } from './project.ts';
import { ItemIcon } from './Icon.tsx';

interface ExamplesProps {
  open: boolean;
  /** Whether choosing one would lose something. */
  changed: boolean;
  onPick: (work: Work) => void;
  onClose: () => void;
}

export function Examples({ open, changed, onPick, onClose }: ExamplesProps) {
  const [wanted, setWanted] = useState<(typeof EXAMPLES)[number] | null>(null);
  const close = () => {
    setWanted(null);
    onClose();
  };
  const pick = ({ economy, small }: (typeof EXAMPLES)[number]) => {
    onPick(workOn(economy, small));
    close();
  };
  return (
    <Dialog
      title={wanted ? 'Replace your changes?' : 'Which game would you like to start from?'}
      open={open}
      onClose={close}
    >
      {wanted ? (
        <>
          <p>
            Opening this example replaces everything you’ve set up here. If you change your mind,
            you can get it back with Undo.
          </p>
          <div className="add">
            <Button
              primary
              onClick={() => {
                pick(wanted);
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
                else pick(one);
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
