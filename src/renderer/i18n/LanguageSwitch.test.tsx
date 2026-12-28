import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { App } from '../app/App';
import { installFakeDalang } from '../test/fake-dalang';
import { LanguageProvider } from './LanguageProvider';

function renderApp() {
  installFakeDalang();
  return render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
}

const findColumn = (name: string) => screen.findByRole('region', { name });

it('starts in English', async () => {
  renderApp();
  expect(await findColumn('Issues')).not.toBeNull();
  expect(document.documentElement.lang).toBe('en');
});

it('changes the text and remembers the language', async () => {
  const { unmount } = renderApp();
  await userEvent.click(screen.getByRole('radio', { name: 'Bahasa Indonesia' }));
  expect(await findColumn('Isu')).not.toBeNull();
  expect(screen.queryByRole('region', { name: 'Issues' })).toBeNull();
  expect(document.documentElement.lang).toBe('id');

  unmount();
  renderApp();
  expect(await findColumn('Isu')).not.toBeNull();
});
