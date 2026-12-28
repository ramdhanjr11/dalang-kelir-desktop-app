import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { App } from '../app/App';
import { LanguageProvider } from './LanguageProvider';

function renderApp() {
  return render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
}

const findColumn = (name: string) => screen.queryByRole('region', { name });

it('starts in English', () => {
  renderApp();
  expect(findColumn('Issues')).not.toBeNull();
  expect(document.documentElement.lang).toBe('en');
});

it('changes the text and remembers the language', async () => {
  const { unmount } = renderApp();
  await userEvent.click(screen.getByRole('radio', { name: 'Bahasa Indonesia' }));
  expect(findColumn('Isu')).not.toBeNull();
  expect(findColumn('Issues')).toBeNull();
  expect(document.documentElement.lang).toBe('id');

  unmount();
  renderApp();
  expect(findColumn('Isu')).not.toBeNull();
});
