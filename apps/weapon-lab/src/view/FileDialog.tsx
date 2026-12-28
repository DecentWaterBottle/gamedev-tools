import { FileDialog as SharedFileDialog, fileNameFor } from '@gamedev-tools/ui';
import { openProject } from '../state/changes.ts';
import { openText, toText } from '../state/files.ts';
import type { Lab, Update } from '../state/lab.ts';

interface FileDialogProps {
  lab: Lab;
  update: Update;
  open: boolean;
  onClose: () => void;
}

export function FileDialog({ lab, update, open, onClose }: FileDialogProps) {
  return (
    <SharedFileDialog
      open={open}
      onClose={onClose}
      text={toText(lab.project)}
      fileName={fileNameFor(lab.project.name)}
      onLoad={(text) => {
        const opened = openText(text);
        if (!opened.ok) return opened.message;
        update((l) => openProject(l, opened.project));
        return null;
      }}
    />
  );
}
