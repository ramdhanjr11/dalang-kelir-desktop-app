import { useRef, type SyntheticEvent } from 'react';

type Field = HTMLInputElement | HTMLTextAreaElement;

const isTextField = (target: EventTarget): target is Field =>
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLInputElement &&
    ['text', 'password', 'email', 'url', 'number'].includes(target.type) &&
    target.role !== 'combobox');

/** Notices text that the user typed and that would be lost. What is searched for does not count. */
export function useTypedText() {
  const fields = useRef(new Set<Field>());
  return {
    onInput: ({ target }: SyntheticEvent) => {
      if (isTextField(target)) fields.current.add(target);
    },
    hasText: () => [...fields.current].some(({ isConnected, value }) => isConnected && value),
  };
}
