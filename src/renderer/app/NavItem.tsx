import type { ComponentProps } from 'react';
import type { SharedScreen } from './SharedNav';
import styles from './Sidebar.module.css';

const icons: Record<SharedScreen | 'backup', string> = {
  inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1.5 3h5l1.5-3h5',
  usage: 'M4 20h16M7 20v-7M12 20V5M17 20v-10',
  report: 'M6 3h9l4 4v14H6zM9.5 11h6M9.5 15h6',
  vault: 'M5 11h14v10H5zM8 11V7.5a4 4 0 0 1 8 0V11',
  computers: 'M3 5h18v11H3zM9 20h6M12 16v4',
  backup: 'M4 5h16v5H4zM5.5 10v10h13V10M10 14h4',
};

interface NavItemProps extends Omit<ComponentProps<'button'>, 'name' | 'className'> {
  icon: keyof typeof icons;
  text: string;
}

/** An item on the left that is about all projects. */
export function NavItem({ icon, text, children, ...rest }: NavItemProps) {
  return (
    <button type="button" className={styles['item']} {...rest}>
      <svg viewBox="0 0 24 24" className={styles['icon']} aria-hidden="true">
        <path d={icons[icon]} />
      </svg>
      <span className={styles['text']}>{text}</span>
      {children}
    </button>
  );
}
