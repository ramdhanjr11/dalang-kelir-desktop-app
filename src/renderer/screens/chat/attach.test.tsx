import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { IMAGE_LIMIT, TEXT_LIMIT } from '../../../shared/message-file';
import { App } from '../../app/App';
import { installFakeDalang } from '../../test/fake-dalang';

const text = (name: string, content: BlobPart = 'Hello') => new File([content], name);
const picture = (size: BlobPart = 'abc') => new File([size], 'phone.png', { type: 'image/png' });

/** The pretend browser cannot open pictures. */
function pretendPicture(width: number) {
  const close = vi.fn();
  vi.stubGlobal('createImageBitmap', () => Promise.resolve({ width, height: 10, close }));
}
beforeEach(() => {
  pretendPicture(10);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

async function attach(...files: File[]) {
  const dalang = installFakeDalang();
  render(<App />);
  const field = await screen.findByRole('textbox', { name: 'Message to Dalang' });
  fireEvent.change(screen.getByTestId('files'), { target: { files } });
  return { dalang, field };
}
const findNames = async () => {
  const list = within(await screen.findByRole('list', { name: 'Attached files' }));
  return list.getAllByRole('listitem').map(({ title }) => title);
};

it('sends pictures and text, without a file that was removed', async () => {
  const { dalang, field } = await attach(picture(), text('log.txt'), text('old.txt'));
  expect(await findNames()).toEqual(['phone.png', 'log.txt', 'old.txt']);
  await userEvent.click(screen.getByRole('button', { name: 'Remove old.txt' }));
  await userEvent.type(field, 'Look{Enter}');
  expect(dalang.sendMessage).toHaveBeenCalledExactlyOnceWith({
    projectId: 'store',
    text: 'Look',
    files: [
      { kind: 'image', name: 'phone.png', type: 'image/png', data: 'YWJj' },
      { kind: 'text', name: 'log.txt', text: 'Hello' },
    ],
  });
  expect(screen.queryByRole('list', { name: 'Attached files' })).toBeNull();
});

it.each([
  ['.env', text('.env'), 'may hold keys or passwords'],
  ['a large text', text('a.txt', 'a'.repeat(TEXT_LIMIT + 1)), 'A text file may have 200 KB'],
  ['a large picture', picture('a'.repeat(IMAGE_LIMIT + 1)), 'A picture may have 3.5 MB'],
  ['a program', text('a.exe', new Uint8Array([77, 90, 0, 1])), 'cannot be read'],
  ['text in an old encoding', text('a.txt', new Uint8Array([233, 32])), 'cannot be read'],
])('refuses %s and says why', async (_, file, reason) => {
  await attach(file);
  expect(await screen.findByText(new RegExp(reason))).not.toBeNull();
  expect(screen.queryByRole('list', { name: 'Attached files' })).toBeNull();
});

it('makes a picture with many pixels smaller', async () => {
  pretendPicture(6_000);
  const sizes: number[] = [];
  class PretendCanvas {
    constructor(
      readonly width: number,
      readonly height: number,
    ) {
      sizes.push(width, height);
    }
    getContext = () => ({ drawImage: vi.fn() });
    convertToBlob = ({ type }: { type: string }) => Promise.resolve(new Blob(['small'], { type }));
  }
  vi.stubGlobal('OffscreenCanvas', PretendCanvas);
  await attach(picture());
  expect(await findNames()).toEqual(['phone.png']);
  expect(sizes).toEqual([3_000, 5]);
});

it('keeps five files and says that more do not fit', async () => {
  await attach(...[1, 2, 3, 4, 5, 6].map((number) => text(`${String(number)}.txt`)));
  expect(await screen.findByText('A message takes at most 5 files.')).not.toBeNull();
  expect(await findNames()).toHaveLength(5);
});

it('pastes a picture, but prefers text when both were copied', async () => {
  const { field } = await attach();
  const paste = (types: string[]) =>
    fireEvent.paste(field, { clipboardData: { files: [picture()], types } });
  expect(paste(['text/plain', 'Files'])).toBe(true);
  expect(screen.queryByRole('list', { name: 'Attached files' })).toBeNull();
  expect(paste(['Files'])).toBe(false);
  expect(await findNames()).toEqual(['phone.png']);
});

it('brings files back when the message did not arrive', async () => {
  const { dalang, field } = await attach(text('log.txt'));
  await findNames();
  dalang.sendMessage.mockResolvedValue({ ok: false, reason: 'daily_limit' });
  await userEvent.type(field, 'Look{Enter}');
  expect(await findNames()).toEqual(['log.txt']);
  expect(field).toHaveProperty('value', 'Look');
});
