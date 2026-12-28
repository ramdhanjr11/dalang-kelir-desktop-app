import { GlassPanel } from '../components/GlassPanel';
import { Gunungan } from '../components/Gunungan';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { useTexts } from '../i18n/language';
import styles from './TopBar.module.css';

export function TopBar() {
  const texts = useTexts();
  return (
    <header>
      <GlassPanel className={styles['bar']}>
        <Gunungan className={styles['logo']} />
        <span className={styles['name']}>
          Dalang
          <br />
          Kelir
        </span>
        <span className={styles['sample']}>{texts.sampleData}</span>
        <LanguageSwitch />
      </GlassPanel>
    </header>
  );
}
