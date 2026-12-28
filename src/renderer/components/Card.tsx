import type { ComponentProps } from 'react';
import styles from './Card.module.css';
import { joinClasses } from './join-classes';

export function Card({ className, ...rest }: ComponentProps<'article'>) {
  return <article className={joinClasses(styles['card'], className)} {...rest} />;
}
