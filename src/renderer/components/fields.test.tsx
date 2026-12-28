import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Segmented } from './Segmented';
import { Select } from './Select';
import { TextField } from './TextField';

const options = [
  { value: 'work', text: 'Work' },
  { value: 'personal', text: 'Personal' },
] as const;

it('connects the text field to its label and error', () => {
  render(<TextField label="Project name" error="Give the project a name first." />);
  const field = screen.getByRole('textbox', { name: 'Project name' });
  expect(field.getAttribute('aria-invalid')).toBe('true');
  const errorId = field.getAttribute('aria-describedby') ?? '';
  expect(document.getElementById(errorId)?.textContent).toBe('Give the project a name first.');
});

it('reports the chosen select option', async () => {
  const onChange = vi.fn();
  render(<Select label="Account" options={options} value="work" onChange={onChange} />);
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Account' }), 'Personal');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('personal');
});

it('keeps the name of a select whose label is hidden', () => {
  render(
    <Select label="Account" options={options} value="work" onChange={vi.fn()} isLabelHidden />,
  );
  expect(screen.queryByRole('combobox', { name: 'Account' })).not.toBeNull();
});

it('moves between segments with the arrow keys', async () => {
  const onChange = vi.fn();
  render(<Segmented label="Account" options={options} value="work" onChange={onChange} />);
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Work' }));
  await userEvent.keyboard('{ArrowRight}');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('personal');
});
