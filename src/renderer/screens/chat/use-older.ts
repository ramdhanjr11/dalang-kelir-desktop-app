import { useState, type RefObject } from 'react';

const PART = 100;
/** How close to the top the older messages are already fetched. */
const NEAR_TOP = 300;

/** How many messages of the chat are shown. More of them come when the user scrolls up. */
export function useOlder() {
  const [limit, setLimit] = useState(PART);
  return {
    limit,
    /** `shown` keeps one part from being asked for twice. */
    showOlder: (shown: number) => {
      setLimit(shown + PART);
    },
  };
}

/** The browser keeps the place of what is on screen, but not from the very top. */
export function leaveTop({ current }: RefObject<HTMLDivElement | null>): void {
  if (current?.scrollTop === 0) current.scrollTop = 1;
}

export const isNearTop = ({ scrollTop }: HTMLDivElement): boolean => scrollTop < NEAR_TOP;
