type MotionToken = '--motion-fast' | '--motion' | '--motion-slow';

/** Milliseconds from design/tokens.css. It is 0 when the system asks for reduced motion. */
export function readDuration(token: MotionToken): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token)) || 0;
}

export function readEasing(): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--ease');
}
