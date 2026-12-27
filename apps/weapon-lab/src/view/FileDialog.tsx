import { copyText, saveFile } from '@gamedev-tools/platform';
import { Button, Dialog } from '@gamedev-tools/ui';
import { useId, useRef, useState } from 'react';
import { openProject } from '../state/changes.ts';
import { fileName, openText, toText } from '../state/files.ts';
import type { Lab, Update } from '../state/lab.ts';

interface FileDialogProps {
  lab: Lab;
  update: Update;
  open: boolean;
  onClose: () => void;
}

export function FileDialog(props: FileDialogProps) {
  return (
    <Dialog title="Import / export" open={props.open} onClose={props.onClose}>
      {/* Mounted each time it opens, so it always starts from the current project. */}
      {props.open && <FileContents {...props} />}
    </Dialog>
  );
}

function FileContents({ lab, update, onClose }: FileDialogProps) {
  const [text, setText] = useState(() => toText(lab.project));
  const [message, setMessage] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const textId = useId();

  const load = (source: string) => {
    const opened = openText(source);
    if (!opened.ok) {
      setMessage(opened.message);
      return;
    }
    update((l) => openProject(l, opened.project));
    onClose();
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      load(await file.text());
    } catch {
      setMessage('Could not read that file.');
    }
  };

  const download = async () => {
    const result = await saveFile(fileName(lab.project), text);
    setMessage(
      {
        saved: 'Downloaded.',
        declined: 'Download cancelled.',
        unavailable: 'Downloads are not available here. Use Copy JSON.',
      }[result],
    );
  };

  const copy = async () => {
    const copied = await copyText(text);
    setMessage(copied ? 'Copied.' : 'Could not copy. Select the text and copy it.');
  };

  return (
    <div
      className="stack"
      onDragOver={(event) => {
        event.preventDefault();
      }}
      onDrop={(event) => {
        event.preventDefault();
        void readFile(event.dataTransfer.files[0]);
      }}
    >
      <div className="row">
        <Button primary onClick={() => void download()}>
          Download
        </Button>
        <Button onClick={() => void copy()}>Copy JSON</Button>
        <Button onClick={() => picker.current?.click()}>Open file</Button>
        <input
          ref={picker}
          type="file"
          accept=".json,application/json"
          aria-label="Project file"
          hidden
          onChange={(event) => {
            void readFile(event.target.files?.[0]);
            event.target.value = ''; // So the same file can be picked again.
          }}
        />
      </div>
      <p className="file-message" role="status">
        {message}
      </p>
      <div>
        <label className="ui-label" htmlFor={textId}>
          Project JSON
        </label>
        <textarea
          id={textId}
          className="ui-input"
          spellCheck={false}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
      </div>
      <div className="row">
        <Button
          onClick={() => {
            load(text);
          }}
        >
          Load this JSON
        </Button>
        <span className="ui-note">Replaces the current project. You can undo it.</span>
      </div>
    </div>
  );
}
