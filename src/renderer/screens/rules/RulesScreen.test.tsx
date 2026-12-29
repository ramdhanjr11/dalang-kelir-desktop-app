import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { defaultRules } from '../../../shared/rules';
import { App } from '../../app/App';
import { installFakeDalang } from '../../test/fake-dalang';

async function openRules() {
  const dalang = installFakeDalang();
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Rules' }));
  await screen.findByRole('heading', { level: 1, name: 'Rules' });
  const lastRules = () => dalang.setRules.mock.lastCall?.[0];
  return { dalang, lastRules };
}
/** Every agent is one line until it is opened. */
const openRow = (name: string) => userEvent.click(screen.getByRole('heading', { level: 3, name }));

const choose = (label: string, option: string) =>
  userEvent.selectOptions(screen.getByRole('combobox', { name: label }), option);

it('sets the model and limit of one agent only', async () => {
  const { lastRules } = await openRules();
  await openRow('Arjuna');
  await openRow('Bima');
  await choose('Model of Arjuna', 'Haiku 5.5');
  const [bima, arjuna] = lastRules()?.rules.agents ?? [];
  expect(bima).toEqual(defaultRules.agents[0]);
  expect(arjuna).toMatchObject({ name: 'Arjuna', model: 'claude-haiku-5-5' });
  await choose('Limit of Bima', 'No limit');
  expect(lastRules()?.rules.agents[0]?.limitUsd).toBeNull();
});

it('saves what an agent works on when the field is left', async () => {
  const { dalang, lastRules } = await openRules();
  await openRow('Bima');
  await userEvent.type(screen.getByRole('textbox', { name: 'What Bima works on' }), 'Design');
  expect(dalang.setRules).not.toHaveBeenCalled();
  await userEvent.tab();
  expect(lastRules()?.rules.agents[0]?.role).toBe('Design');
});

it('adds the next free name and removes an agent', async () => {
  const { lastRules } = await openRules();
  await userEvent.click(screen.getByRole('button', { name: 'Add an agent' }));
  expect(lastRules()?.rules.agents.at(-1)?.name).toBe('Nakula');
  await openRow('Srikandi');
  await userEvent.click(screen.getByRole('button', { name: 'Remove Srikandi' }));
  const names = lastRules()?.rules.agents.map(({ name }) => name);
  expect(names).toEqual(['Bima', 'Arjuna', 'Gatotkaca']);
});

it('sets the limits of the project and shows what was spent', async () => {
  const { lastRules } = await openRules();
  expect(screen.queryByText('$1.20 spent today.')).not.toBeNull();
  await choose('Agents working at once', '5');
  expect(lastRules()?.rules.agentLimit).toBe(5);
  await choose('Daily limit', '$2');
  expect(lastRules()?.rules.dailyLimitUsd).toBe(2);
});

it('switches what Dalang may do alone', async () => {
  const { lastRules } = await openRules();
  const group = screen.getByRole('radiogroup', { name: 'Turn issues into todos' });
  await userEvent.click(group.querySelectorAll('input')[1] as HTMLElement);
  expect(lastRules()?.rules.alone).toEqual({ ...defaultRules.alone, approveIssues: true });
});

it('lets Dalang go on in a new session', async () => {
  const { dalang } = await openRules();
  await userEvent.click(screen.getByRole('button', { name: 'Start a new session' }));
  expect(dalang.handOverChat).toHaveBeenCalledOnce();
  expect(await screen.findByText(/^Your next message starts a new session/)).not.toBeNull();
});
