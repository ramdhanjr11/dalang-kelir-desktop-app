import { useEffect, useRef, useState } from 'react';
import { useTexts } from '../i18n/language';
import { TextField, type TextFieldProps } from './TextField';
import styles from './TextField.module.css';

/** For passwords and keys. What was typed is hidden, until the user wants to see it. */
export function PasswordField(props: Omit<TextFieldProps, 'type' | 'end'>) {
  const texts = useTexts().password;
  const [isShown, setIsShown] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const form = button.current?.form;
    const hide = () => {
      setIsShown(false);
    };
    form?.addEventListener('submit', hide);
    return () => form?.removeEventListener('submit', hide);
  }, []);
  return (
    <TextField
      {...props}
      type={isShown ? 'text' : 'password'}
      spellCheck={false}
      end={
        <button
          ref={button}
          type="button"
          className={styles['eye']}
          aria-label={texts.show}
          aria-pressed={isShown}
          title={isShown ? texts.hide : texts.show}
          onClick={() => {
            setIsShown(!isShown);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
            <circle cx="12" cy="12" r="2.8" />
            {!isShown && <path d="M4 20 20 4" />}
          </svg>
        </button>
      }
    />
  );
}
