import { useState, type ReactNode } from 'react';
import { OptionList } from '../../components/OptionList';
import { TextArea } from '../../components/TextArea';
import { useOptions } from '../../components/use-options';
import { useTexts } from '../../i18n/language';
import { useLeaveSoftly } from '../../motion/leave-softly';
import styles from './MessageField.module.css';
import { findSlash, type SlashCommand } from './slash-commands';

interface MessageFieldProps {
  text: string;
  error: string | undefined;
  onChange: (text: string) => void;
  onAttach: (files: File[]) => void;
  onSend: () => void;
  onCommand: (command: SlashCommand) => void;
}

function SoftBox({ children }: { children: ReactNode }) {
  return (
    <section ref={useLeaveSoftly()} className={styles['list']}>
      {children}
    </section>
  );
}

/** The field for a message. A slash at its start opens a list of commands above it. */
export function MessageField(props: MessageFieldProps) {
  const { text, error, onChange, onAttach, onSend, onCommand } = props;
  const { chat } = useTexts();
  /** What was typed when Escape closed the list. */
  const [closedAt, setClosedAt] = useState<string>();
  const found = closedAt === text ? [] : findSlash(text);
  const isOpen = found.length > 0;
  const options = found.map((name) => ({ id: name, name: `/${name}`, detail: chat.slash[name] }));
  const { list, activeId, press, take, restart } = useOptions(options, ({ id }) => {
    onCommand({ name: id, title: '' });
  });

  return (
    <div className={styles['field']}>
      {isOpen && (
        <SoftBox>
          <OptionList label={chat.commands} list={list} />
        </SoftBox>
      )}
      <p className="visually-hidden" aria-live="polite">
        {isOpen && chat.commandCount(found.length)}
      </p>
      <TextArea
        isBare
        label={chat.message}
        hint={chat.keys}
        error={error}
        placeholder={chat.placeholder}
        value={text}
        maxLength={20_000}
        aria-autocomplete="list"
        aria-controls={isOpen ? list.listId : undefined}
        aria-activedescendant={activeId}
        onChange={(event) => {
          onChange(event.target.value);
          setClosedAt(undefined);
          restart();
        }}
        onPaste={(event) => {
          const { files, types } = event.clipboardData;
          // Word and Excel add a picture of what was copied. The text is what is meant.
          if (files.length === 0 || types.includes('text/plain')) return;
          event.preventDefault();
          onAttach([...files]);
        }}
        onKeyDown={(event) => {
          // Enter also confirms a word in some keyboards, such as Japanese ones.
          if (event.shiftKey || event.nativeEvent.isComposing) return;
          if (isOpen && event.key === 'Escape') setClosedAt(text);
          else if (isOpen && event.key === 'Tab') take();
          else if (isOpen ? !press(event) : event.key !== 'Enter') return;
          else if (!isOpen) onSend();
          event.preventDefault();
        }}
      />
    </div>
  );
}
