import { useEffect, useLayoutEffect, useRef } from 'react';
import { readDuration, readEasing } from './motion';

interface Point {
  x: number;
  y: number;
}

interface Layout {
  container: Point;
  items: Map<string, Point>;
}

/** Item positions are relative to the container, so scrolling does not count as moving. */
function measure(container: HTMLElement): Layout {
  const box = container.getBoundingClientRect();
  const items = new Map<string, Point>();
  for (const item of container.querySelectorAll<HTMLElement>('[data-glide]')) {
    const { left, top } = item.getBoundingClientRect();
    items.set(item.dataset['glide'] ?? '', { x: left - box.left, y: top - box.top });
  }
  // Unlike the box, the offset stays the same while a part of the window scrolls.
  return { container: { x: container.offsetLeft, y: container.offsetTop }, items };
}

/** Without the hover and step movements that CSS runs itself. */
function findGlides(container: HTMLElement): Animation[] {
  return container
    .getAnimations({ subtree: true })
    .filter((item) => !(item instanceof CSSTransition || item instanceof CSSAnimation));
}

function glide(element: HTMLElement, from: Point, to: Point): void {
  const x = from.x - to.x;
  const y = from.y - to.y;
  if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
  element.dataset['gliding'] = '';
  const animation = element.animate(
    [{ transform: `translate(${String(x)}px, ${String(y)}px)` }, { transform: 'none' }],
    { duration: readDuration('--motion-slow'), easing: readEasing() },
  );
  animation.onfinish = () => {
    delete element.dataset['gliding'];
  };
}

function playChanges(container: HTMLElement, before: Layout, after: Layout): void {
  glide(container, before.container, after.container);
  for (const item of container.querySelectorAll<HTMLElement>('[data-glide]')) {
    const id = item.dataset['glide'] ?? '';
    const from = before.items.get(id);
    const to = after.items.get(id);
    if (from && to) glide(item, from, to);
    if (!from) {
      item.animate([{ opacity: 0, transform: 'translateY(8px)' }, {}], {
        duration: readDuration('--motion-slow'),
        easing: readEasing(),
      });
    }
  }
}

/** Lets every `data-glide` element in the container travel to its new place after a change. */
export function useGlide() {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<Layout>(null);

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container || readDuration('--motion-slow') === 0) return;
    // Positions must be the final ones, not those halfway through an earlier glide.
    findGlides(container).forEach((animation) => {
      animation.finish();
    });
    const now = measure(container);
    if (last.current) playChanges(container, last.current, now);
    last.current = now;
  });

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    const observer = new ResizeObserver(() => {
      if (findGlides(container).length === 0) last.current = measure(container);
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, []);

  return ref;
}
