import { GlassPanel } from '../components/GlassPanel';
import { Gunungan } from '../components/Gunungan';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import styles from './TopBar.module.css';

export function TopBar() {
  return (
    <header>
      <GlassPanel className={styles['bar']}>
        <Gunungan className={styles['logo']} />
        <span className={styles['name']}>
          Dalang
          <br />
          Kelir
        </span>
        <div className={styles['controls']}>
          <LanguageSwitch />
        </div>
      </GlassPanel>
    </header>
  );
}
