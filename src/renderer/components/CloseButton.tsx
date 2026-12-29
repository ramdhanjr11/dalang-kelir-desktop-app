import { createContext, use, type ReactNode } from 'react';
import { Button } from './Button';

export const CloseContext = createContext<() => void>(() => undefined);

interface CloseButtonProps {
  className?: string | undefined;
  children: ReactNode;
}

/** Closes the dialog it is in, but not before the user agreed to lose typed text. */
export function CloseButton({ className, children }: CloseButtonProps) {
  return (
    <Button className={className} onClick={use(CloseContext)}>
      {children}
    </Button>
  );
}
