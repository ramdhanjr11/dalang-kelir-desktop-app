import { expect, test, type Page } from '@playwright/test';
import {
  addProject,
  createDataFolder,
  createRepository,
  launchApp,
  PRETEND_AGENT_APP,
  removeDataFolder,
  type RunningApp,
} from './launch-app';

let running: RunningApp;
let page: Page;
let dataFolder: string;

test.beforeEach(async () => {
  dataFolder = await createDataFolder();
  running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  page = running.page;
  await addProject(running, await createRepository(dataFolder));
});

test.afterEach(async () => {
  await running.close();
  await removeDataFolder(dataFolder);
});

const cardsIn = (column: string) =>
  page.getByRole('region', { name: column }).getByRole('heading', { level: 3 });

async function say(text: string) {
  await page.getByLabel('Message to Dalang').fill(text);
  await page.keyboard.press('Enter');
}

test('turns a message into cards, starts the work and reports back', async () => {
  await say('checkout error on mobile, add price filter');
  await expect(page.getByRole('log').getByText('I made the cards.')).toBeVisible();
  await expect(page.getByRole('log').getByText('An agent is done.')).toBeVisible();
  await expect(cardsIn('Issues')).toHaveText(['checkout error on mobile']);
  await expect(page.getByText('1 done, 1 to go, nothing waiting for you')).toBeVisible();
});

test('keeps the chat after a restart', async () => {
  await say('Slow work');
  await expect(page.getByRole('log').getByText('I made the cards.')).toBeVisible();
  await running.close();
  running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  page = running.page;
  await expect(page.getByRole('log').getByText('Slow work')).toBeVisible();
  await expect(page.getByRole('log').getByText('I made the cards.')).toBeVisible();
});

test('shows a formatted answer and opens links in the normal browser', async () => {
  await running.app.evaluate(({ shell }) => {
    shell.openExternal = (url) => {
      process.env['OPENED_LINK'] = url;
      return Promise.resolve();
    };
  });
  await say('Table');
  const log = page.getByRole('log');
  await expect(log.getByRole('row')).toHaveCount(3);
  await log.getByText('1 step: Read the board').click();
  await expect(log.getByRole('listitem')).toBeVisible();
  await log.getByRole('link', { name: 'the guide' }).click();
  await expect
    .poll(() => running.app.evaluate(() => process.env['OPENED_LINK']))
    .toBe('https://example.com/guide');
  expect(running.app.windows()).toHaveLength(1);
});

test('shows an answer while it is written and stops it', async () => {
  await say('Long');
  const log = page.getByRole('log');
  await expect(log.getByText('Word 5.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await expect(log.getByText('You stopped this answer.')).toBeVisible();
  await expect(page.getByText('48% context used')).toBeVisible();
  // The suggestions come back below the list and must not cover its end.
  await expect(page.getByRole('button', { name: 'Summarise today' })).toBeVisible();
  await expect(log.getByText('You stopped this answer.')).toBeInViewport({ ratio: 1 });
  await expect(log.getByText('Word 5.', { exact: false })).toBeVisible();
  await say('Table');
  await expect(log.getByRole('row')).toHaveCount(3);
});

test('shows the work next to the chat, and hides it', async () => {
  await say('Slow work');
  await page.getByRole('button', { name: /^Bima/ }).click();
  const panel = page.getByRole('complementary', { name: 'Work' });
  await expect(panel.getByRole('heading', { name: 'Slow work' })).toBeVisible();
  const chat = page.getByRole('log', { name: 'Chat' });
  const widthOf = async () => (await chat.boundingBox())?.width ?? 0;
  const before = await widthOf();
  await page.getByRole('button', { name: 'Hide the side panel' }).click();
  await expect(panel).toBeHidden();
  await expect.poll(widthOf).toBeGreaterThan(before);

  await running.close();
  running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  page = running.page;
  await expect(page.getByLabel('Message to Dalang')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('complementary', { name: 'Work' })).toBeHidden();
  await page.getByRole('button', { name: 'Show the side panel' }).click();
  await expect(cardsIn('Todo')).toHaveText(['Slow work']);
});

test('answers a decision from the chat', async () => {
  await page.getByRole('button', { name: 'Permissions' }).click();
  await page.getByLabel('Run commands').selectOption('Ask me every time');
  await page.getByRole('button', { name: 'Close' }).click();
  await say('Command please');
  await page.getByRole('button', { name: 'Approve command' }).click();
  await expect(page.getByRole('log').getByText('An agent is done.')).toBeVisible();
});

test('finds an action with the keyboard and keeps what was typed', async () => {
  await page.getByLabel('Message to Dalang').fill('Half a sentence');
  await page.keyboard.press('Control+k');
  await page.keyboard.type('usage');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Usage' })).toBeVisible();
  await page.keyboard.press('Control+d');
  await expect(page.getByRole('radio', { name: 'Changes' })).toBeChecked();
  await expect(page.getByLabel('Message to Dalang')).toHaveValue('Half a sentence');
});

test('attaches files, refuses secret ones and shows the names after a restart', async () => {
  const png =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  await page.getByTestId('files').setInputFiles([
    { name: 'phone.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') },
    { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') },
    { name: 'log.txt', mimeType: 'text/plain', buffer: Buffer.from('Line 7 failed') },
    { name: '.env', mimeType: '', buffer: Buffer.from('NAME=value') },
  ]);
  const files = page.getByRole('list', { name: 'Attached files' }).getByRole('listitem');
  await expect(files).toHaveText([/phone\.png/, /log\.txt/]);
  await expect(page.getByText(/^broken\.png cannot be read.*\.env may hold keys/)).toBeVisible();
  await page.getByRole('button', { name: 'Remove log.txt' }).click();
  await say('Slow work');
  await expect(page.getByRole('log').getByText('phone.png')).toBeVisible();
  await expect(files).toHaveCount(0);
  await running.close();
  running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  page = running.page;
  await expect(page.getByRole('log').getByText('phone.png')).toBeVisible();
});

test('offers the sign-in of Claude when it is missing', async () => {
  await say('Signed out');
  await page.getByRole('log').getByRole('button', { name: 'Sign in to Claude' }).click();
  await expect(page.getByText('Claude is signed in. You can go on.')).toBeVisible();
});

test('loads earlier messages above without moving what is being read', async () => {
  const log = page.getByRole('log', { name: 'Chat' });
  await page.getByLabel('Message to Dalang').fill('Many');
  await page.keyboard.press('Enter');
  await expect(log.getByText('Line 250', { exact: true })).toBeVisible();
  await expect(log.getByText('Line 149', { exact: true })).toHaveCount(0);
  await log.evaluate((element) => {
    element.scrollTop = 0;
  });
  await expect(log.getByText('Line 60', { exact: true })).toBeAttached();
  await expect(log.getByText('Line 152', { exact: true })).toBeInViewport();
  await expect(log.getByText('Line 60', { exact: true })).not.toBeInViewport();
});

test('runs a command that starts with a slash', async () => {
  const field = page.getByLabel('Message to Dalang');
  await field.fill('/');
  await expect(page.getByRole('listbox', { name: 'Commands' })).toBeInViewport({ ratio: 1 });
  await field.pressSequentially('mo');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Model of Dalang')).toBeFocused();
  await page.keyboard.press('Escape');
  await field.fill('/task Price filter');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog').getByLabel('Title')).toHaveValue('Price filter');
});

test('shows notes in the corner, never over the chat', async () => {
  const field = page.getByLabel('Message to Dalang');
  await field.fill('Slow one');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Stop all agents' }).click();
  const note = page
    .getByText('All agents are paused. Their progress is kept.')
    .locator('xpath=ancestor::section');
  // It stays as long as the mouse is on it.
  await note.hover();
  const measure = async () => {
    const [box, chat] = [await note.boundingBox(), await page.getByRole('log').boundingBox()];
    const form = await field.locator('xpath=ancestor::form').boundingBox();
    const [width, height] = await page.evaluate(() => [innerWidth, innerHeight] as const);
    if (!box || !chat || !form) throw new Error('Something is not in sight.');
    const [right, bottom] = [width - box.x - box.width, height - box.y - box.height];
    return {
      right,
      bottom,
      overChat: chat.x + chat.width - box.x,
      aboveForm: form.y - box.y - box.height,
    };
  };
  await expect(async () => {
    const { right, bottom, overChat } = await measure();
    expect(right).toBeLessThan(40);
    expect(bottom).toBeLessThan(40);
    expect(overChat).toBeLessThanOrEqual(0);
  }).toPass({ timeout: 3_000 });
  // Without the panel, the message field is in the corner. The note may not cover its buttons.
  await page.getByRole('button', { name: 'Hide the side panel' }).press('Enter');
  await expect(async () => {
    const { right, aboveForm } = await measure();
    expect(right).toBeLessThan(40);
    expect(aboveForm).toBeGreaterThan(0);
  }).toPass({ timeout: 3_000 });
});
