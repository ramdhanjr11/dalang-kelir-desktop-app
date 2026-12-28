import type { ComponentProps } from 'react';
import styles from './GlassPanel.module.css';
import { joinClasses } from './join-classes';

export function GlassPanel({ className, ...rest }: ComponentProps<'section'>) {
  return <section className={joinClasses(styles['panel'], className)} {...rest} />;
}
