import { useLayoutEffect, useRef } from 'react';
import { readDuration, readEasing } from './motion';

const leaving: Keyframe[] = [{}, { opacity: 0, transform: 'translateY(-8px)' }];

function fadeAndRemove(copy: HTMLElement, keyframes: Keyframe[]): void {
  copy.inert = true;
  copy.ariaHidden = 'true';
  document.body.append(copy);
  const options = { duration: readDuration('--motion'), easing: readEasing() };
  copy.animate(keyframes, options).onfinish = () => {
    copy.remove();
  };
}

/**
 * Fades out a picture of an element that is about to be removed. The element itself goes away
 * at once, so the movement never delays an action or holds the keyboard focus.
 */
export function leaveSoftly(element: HTMLElement, scrimClass?: string): void {
  if (readDuration('--motion') === 0) return;
  const { top, left, width, height } = element.getBoundingClientRect();
  if (scrimClass) {
    const scrim = document.createElement('div');
    scrim.className = scrimClass;
    fadeAndRemove(scrim, [{}, { opacity: 0 }]);
  }
  const copy = document.createElement('div');
  copy.className = element.className;
  copy.append(...[...element.childNodes].map((node) => node.cloneNode(true)));
  Object.assign(copy.style, {
    position: 'fixed',
    top: `${String(top)}px`,
    left: `${String(left)}px`,
    width: `${String(width)}px`,
    height: `${String(height)}px`,
    margin: '0',
    animation: 'none',
  });
  fadeAndRemove(copy, leaving);
}

export function useLeaveSoftly() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    return () => {
      if (element) leaveSoftly(element);
    };
  }, []);
  return ref;
}
