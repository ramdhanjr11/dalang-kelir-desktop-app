import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Button } from './Button';

it.each(['{Enter}', ' '])('runs its action with the key "%s"', async (key) => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Approve push</Button>);
  await userEvent.tab();
  await userEvent.keyboard(key);
  expect(onClick).toHaveBeenCalledOnce();
});

it('does nothing while disabled', async () => {
  const onClick = vi.fn();
  render(
    <Button onClick={onClick} disabled>
      Approve push
    </Button>,
  );
  await userEvent.click(screen.getByRole('button'));
  expect(onClick).not.toHaveBeenCalled();
});
