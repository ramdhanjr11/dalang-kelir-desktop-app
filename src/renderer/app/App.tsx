import { GlassPanel } from '../components/GlassPanel';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { useTexts } from '../i18n/language';
import styles from './App.module.css';

export function App() {
  const texts = useTexts();
  return (
    <main className={styles['page']}>
      <GlassPanel className={styles['welcome']}>
        <h1>Dalang Kelir</h1>
        <p>{texts.tagline}</p>
        <LanguageSwitch />
      </GlassPanel>
    </main>
  );
}
