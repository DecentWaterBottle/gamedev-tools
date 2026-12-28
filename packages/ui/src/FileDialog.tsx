import { copyText, saveFile } from '@gamedev-tools/platform';
import { useId, useRef, useState } from 'react';
import { Button } from './Button.tsx';
import { Dialog } from './Dialog.tsx';

interface FileDialogProps {
  open: boolean;
  onClose: () => void;
  /** The work as JSON. */
  text: string;
  fileName: string;
  /** Opens some JSON. Returns what is wrong with it, or null if it was opened. */
  onLoad: (text: string) => string | null;
}

/** Import and export, the same in every tool. */
export function FileDialog(props: FileDialogProps) {
  return (
    <Dialog title="Import / export" open={props.open} onClose={props.onClose}>
      {/* Mounted each time it opens, so it always starts from the current work. */}
      {props.open && <FileContents {...props} />}
    </Dialog>
  );
}

function FileContents({ text: current, fileName, onLoad, onClose }: FileDialogProps) {
  const [text, setText] = useState(current);
  const [message, setMessage] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const textId = useId();

  const load = (source: string) => {
    const problem = onLoad(source);
    if (problem === null) onClose();
    else setMessage(problem);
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
    const result = await saveFile(fileName, text);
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
      className="ui-file"
      onDragOver={(event) => {
        event.preventDefault();
      }}
      onDrop={(event) => {
        event.preventDefault();
        void readFile(event.dataTransfer.files[0]);
      }}
    >
      <div className="ui-file-row">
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
      <p className="ui-file-message" role="status">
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
      <div className="ui-file-row">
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

/** A file name for some work, such as "my-game.json". */
export function fileNameFor(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');
  return `${slug === '' ? 'project' : slug}.json`;
}
