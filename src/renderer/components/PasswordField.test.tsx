import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { PasswordField } from './PasswordField';

it('shows what is typed on request, and hides it again when it is sent', async () => {
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <PasswordField label="Password" defaultValue="pretend" />
      <button type="submit">Send</button>
    </form>,
  );
  const field = screen.getByLabelText<HTMLInputElement>('Password');
  const eye = screen.getByRole('button', { name: 'Show what is typed' });
  expect(field.type).toBe('password');
  await userEvent.click(eye);
  expect(field.type).toBe('text');
  expect(eye.ariaPressed ?? eye.getAttribute('aria-pressed')).toBe('true');
  expect(field.value).toBe('pretend');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(field.type).toBe('password');
});
