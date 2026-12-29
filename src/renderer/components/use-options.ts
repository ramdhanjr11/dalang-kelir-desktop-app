import { useId, useState, type KeyboardEvent } from 'react';

const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

/** Lets the arrow keys choose in a list while the focus stays in the field above or below it. */
export function useOptions<Option>(options: Option[], onTake: (option: Option) => void) {
  const listId = useId();
  const [chosen, setChosen] = useState(0);
  const idOf = (index: number) => `${listId}-${String(index)}`;
  const index = Math.min(chosen, options.length - 1);
  return {
    list: { listId, idOf, chosen: index, onPoint: setChosen, options, onTake },
    activeId: options.length > 0 ? idOf(index) : undefined,
    take: () => {
      const option = options[index];
      if (option) onTake(option);
    },
    restart: () => {
      setChosen(0);
    },
    /** True if the key was meant for the list. */
    press: ({ key }: KeyboardEvent): boolean => {
      const option = options[index];
      const step = steps[key];
      if (key === 'Enter' && option) onTake(option);
      if (step && option) {
        const next = (index + step + options.length) % options.length;
        setChosen(next);
        document.getElementById(idOf(next))?.scrollIntoView({ block: 'nearest' });
      }
      return key === 'Enter' || step !== undefined;
    },
  };
}
