import { RECOVERED } from '../../shared/request-names';
import { readDuration, readEasing } from '../motion/motion';

/** Lets the splash finish its movement and then shows the app, which already works below it. */
export async function leaveSplash(): Promise<void> {
  const splash = document.getElementById('splash');
  if (!splash) return;
  // After a crash the user wants to go on, not to be welcomed again.
  if (location.hash !== `#${RECOVERED}`) {
    await Promise.allSettled(
      splash.getAnimations({ subtree: true }).map(({ finished }) => finished),
    );
    const options = { duration: readDuration('--motion-slow'), easing: readEasing() };
    await splash.animate([{}, { opacity: 0, transform: 'scale(1.04)' }], options).finished;
  }
  splash.remove();
}
