import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { App } from '../app/App';
import { en } from './en';
import { id } from './id';
import { LanguageProvider } from './LanguageProvider';

function renderApp() {
  return render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
}

it('starts in English', () => {
  renderApp();
  expect(screen.queryByText(en.tagline)).not.toBeNull();
  expect(document.documentElement.lang).toBe('en');
});

it('changes the text and remembers the language', async () => {
  const { unmount } = renderApp();
  await userEvent.click(screen.getByRole('radio', { name: 'Bahasa Indonesia' }));
  expect(screen.queryByText(id.tagline)).not.toBeNull();
  expect(screen.queryByText(en.tagline)).toBeNull();
  expect(document.documentElement.lang).toBe('id');

  unmount();
  renderApp();
  expect(screen.queryByText(id.tagline)).not.toBeNull();
});
