import type { BrowserWindow } from 'electron';

/** A page that crashes again this soon would only crash forever. */
const TOO_SOON_MS = 30_000;

/** Opens the page again after it crashed. Agents are not in the page and just go on. */
export function recoverPage(window: BrowserWindow, load: () => Promise<void>): void {
  let lastCrash = -Infinity;
  window.webContents.on('render-process-gone', (_event, { reason }) => {
    if (reason === 'clean-exit') return;
    console.error(`The page stopped: ${reason}.`);
    const isTooSoon = performance.now() - lastCrash < TOO_SOON_MS;
    lastCrash = performance.now();
    // Loading right away, while the old page is still going, is ignored.
    const again = () => void load().catch(console.error);
    setTimeout(again, isTooSoon ? TOO_SOON_MS : 0);
  });
}
