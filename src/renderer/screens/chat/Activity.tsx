import type { ChatStep } from '../../../shared/chat';
import { useTexts } from '../../i18n/language';
import styles from './Activity.module.css';

/** What Dalang did to find an answer, folded into one line. */
export function Activity({ steps }: { steps: ChatStep[] }) {
  const texts = useTexts().chat;
  const nameOf = ({ tool }: ChatStep) => texts.tools[tool] ?? tool;
  const names = [...new Set(steps.map(nameOf))].join(', ');
  return (
    <details className={styles['activity']}>
      <summary>
        <svg aria-hidden="true" viewBox="0 0 16 16">
          <path d="M6 3.5 10.5 8 6 12.5" />
        </svg>
        <span>
          {texts.steps(steps.length)}: {names}
        </span>
      </summary>
      <ol>
        {steps.map((step, index) => (
          <li key={index}>
            {nameOf(step)}
            {step.detail && <code>{step.detail}</code>}
          </li>
        ))}
      </ol>
    </details>
  );
}
