import type { ComponentProps } from 'react';
import styles from './Button.module.css';
import { joinClasses } from './join-classes';

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'normal' | 'go' | 'ask' | 'danger';
}

export function Button({ variant = 'normal', className, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={joinClasses(styles['button'], styles[variant], className)}
      {...rest}
    />
  );
}
