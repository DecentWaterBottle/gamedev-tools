import type { ReactNode } from 'react';
import { Dialog } from './Dialog.tsx';

/** Every tool's help has the same headings, in this order. */
const HEADINGS = {
  whatThisDoes: 'What this does',
  quickStart: 'Quick start',
  readingTheResults: 'Reading the results',
  howItIsWorkedOut: 'How it is worked out',
  wordsExplained: 'Words explained',
  notIncluded: 'Not included',
  yourData: 'Your data',
} as const;

type HelpSection = keyof typeof HEADINGS;
const SECTIONS = Object.keys(HEADINGS) as HelpSection[];

interface HelpDialogProps {
  tool: string;
  open: boolean;
  onClose: () => void;
  sections: Readonly<Record<HelpSection, ReactNode>>;
}

export function HelpDialog({ tool, open, onClose, sections }: HelpDialogProps) {
  return (
    <Dialog title={`${tool} help`} open={open} onClose={onClose}>
      {SECTIONS.map((section) => (
        <section key={section}>
          <h3 className="ui-section">{HEADINGS[section]}</h3>
          {sections[section]}
        </section>
      ))}
    </Dialog>
  );
}
