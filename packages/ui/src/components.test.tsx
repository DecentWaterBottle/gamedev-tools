// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DataTable,
  fileNameFor,
  InfoTip,
  NumberField,
  SegmentedControl,
  TextField,
} from './index.ts';

afterEach(cleanup);

describe('NumberField', () => {
  function setup(props: { min?: number; max?: number; integer?: boolean } = {}) {
    const onChange = vi.fn<(value: number) => void>();
    function Harness() {
      const [value, setValue] = useState(30);
      return (
        <NumberField
          label="Magazine"
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
          {...props}
        />
      );
    }
    render(<Harness />);
    const input = screen.getByLabelText<HTMLInputElement>('Magazine');
    const type = (value: string) => fireEvent.change(input, { target: { value } });
    return { input, onChange, type };
  }

  it('applies a value as it is typed', () => {
    const { input, onChange, type } = setup();
    type('45');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(45);
    expect(input.value).toBe('45');
  });

  it.each([
    ['empty', '', {}],
    ['below the minimum', '0', { min: 1 }],
    ['above the maximum', '101', { max: 100 }],
    ['not whole', '2.5', { integer: true }],
  ])('keeps a value that is %s visible without applying it', (_, text, limits) => {
    const { input, onChange, type } = setup(limits);
    type(text);
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe(text);
    expect(input.getAttribute('aria-invalid')).toBe('true');

    fireEvent.blur(input);
    expect(input.value).toBe('30');
    expect(input.getAttribute('aria-invalid')).toBe('false');
  });
});

it('TextField never applies an empty name', () => {
  const onChange = vi.fn();
  render(<TextField label="Name" value="Carbine" onChange={onChange} />);
  const input = screen.getByLabelText<HTMLInputElement>('Name');
  fireEvent.change(input, { target: { value: '' } });
  expect(input.value).toBe('');
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.blur(input);
  expect(input.value).toBe('Carbine');
});

describe('InfoTip', () => {
  function setup() {
    render(<InfoTip about="rating">Strength against penetration.</InfoTip>);
    const button = screen.getByRole('button', { name: 'About rating' });
    const isOpen = () => screen.queryByText('Strength against penetration.') !== null;
    return { button, isOpen };
  }

  it('shows on hover and hides after', () => {
    const { button, isOpen } = setup();
    fireEvent.pointerEnter(button, { pointerType: 'mouse' });
    expect(isOpen()).toBe(true);
    fireEvent.pointerLeave(button, { pointerType: 'mouse' });
    expect(isOpen()).toBe(false);
  });

  it('stays open after a click, until it is clicked again', () => {
    const { button, isOpen } = setup();
    fireEvent.click(button);
    fireEvent.pointerLeave(button, { pointerType: 'mouse' });
    expect(isOpen()).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(button);
    expect(isOpen()).toBe(false);
  });

  it('closes on Escape and on a press elsewhere, but not on its own text', () => {
    const { button, isOpen } = setup();
    fireEvent.click(button);
    fireEvent.pointerDown(screen.getByText('Strength against penetration.'));
    expect(isOpen()).toBe(true);
    fireEvent.pointerDown(document.body);
    expect(isOpen()).toBe(false);
    fireEvent.click(button);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(isOpen()).toBe(false);
  });
});

it('SegmentedControl marks the chosen option and reports a new one', () => {
  const onChange = vi.fn();
  const options = [
    { value: 'none', label: 'None' },
    { value: 'light', label: 'Light' },
  ] as const;
  render(<SegmentedControl label="Armour" options={options} value="none" onChange={onChange} />);
  expect(screen.getByRole('group', { name: 'Armour' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'None', pressed: true })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Light', pressed: false }));
  expect(onChange).toHaveBeenCalledExactlyOnceWith('light');
});

it('DataTable labels its rows and columns', () => {
  render(
    <DataTable
      label="Breakpoints"
      columns={['Range', 'Shots']}
      rows={[{ id: 'a', cells: ['0 to 69 m', 4] }]}
    />,
  );
  expect(screen.getByRole('columnheader', { name: 'Shots' })).toBeTruthy();
  expect(screen.getByRole('rowheader', { name: '0 to 69 m' })).toBeTruthy();
  expect(screen.getByRole('cell', { name: '4' })).toBeTruthy();
});

it.each([
  ['My Game: Alpha', 'my-game-alpha.json'],
  ['???', 'project.json'],
])('names the file for "%s"', (name, file) => {
  expect(fileNameFor(name)).toBe(file);
});
