import { powerSaveBlocker } from 'electron';

/**
 * Asks Windows to keep the screen on and the computer awake. No setting is changed, and Windows
 * forgets the request by itself when the app is gone.
 */
export function createStayAwake(): (isNeeded: boolean) => void {
  let request: number | undefined;
  return (isNeeded) => {
    if (isNeeded) {
      request ??= powerSaveBlocker.start('prevent-display-sleep');
    } else if (request !== undefined) {
      powerSaveBlocker.stop(request);
      request = undefined;
    }
  };
}
