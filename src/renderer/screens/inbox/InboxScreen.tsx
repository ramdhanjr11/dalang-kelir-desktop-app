import { useState } from 'react';
import type { InboxItem } from '../../../shared/inbox';
import { useHeldAnswer } from '../../app/use-held-answer';
import { useLoaded } from '../../app/use-loaded';
import { Button } from '../../components/Button';
import { GlassPanel } from '../../components/GlassPanel';
import { LoadMessage } from '../../components/LoadMessage';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import { AnsweredList } from './AnsweredList';
import { HeldNote } from './HeldNote';
import { InboxDetail } from './InboxDetail';
import { InboxList } from './InboxList';
import { NoticesDialog } from './NoticesDialog';
import styles from './InboxScreen.module.css';

const filters = ['all', 'permission', 'question', 'idea'] as const;
type Filter = (typeof filters)[number];

const load = () => window.dalang.getInbox();

/** A schedule asks for something too, so it is with the questions. */
const isShown = (filter: Filter, kind: InboxItem['kind']) =>
  filter === 'all' || filter === (kind === 'schedule' ? 'question' : kind);

interface InboxScreenProps {
  onOpen: (projectId: string, taskId?: string) => void;
}

export function InboxScreen({ onOpen }: InboxScreenProps) {
  const texts = useTexts().inbox;
  const { hidden } = useHeldAnswer();
  const { state, refresh } = useLoaded(load);
  const [filter, setFilter] = useState<Filter>('all');
  const [isNoticesOpen, setIsNoticesOpen] = useState(false);
  const [chosen, setChosen] = useState<string>();
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;

  const waiting = state.value.waiting.filter(({ id }) => !hidden.includes(id));
  const items = waiting.filter(({ kind }) => isShown(filter, kind));
  const current = items.find(({ id }) => id === chosen) ?? items[0];
  // Stays with what is on screen, so something new never slips under the pointer.
  if (current && current.id !== chosen) setChosen(current.id);
  return (
    <div className={styles['screen']}>
      <div className={styles['heading']}>
        <div>
          <h1 className={styles['name']}>{texts.title}</h1>
          <p className={styles['help']}>{texts.help}</p>
        </div>
        <div className={styles['tools']}>
          <Segmented
            label={texts.filter}
            options={filters.map((value) => ({ value, text: texts.filters[value] }))}
            value={filter}
            onChange={setFilter}
          />
          <Button
            aria-haspopup="dialog"
            onClick={() => {
              setIsNoticesOpen(true);
            }}
          >
            {texts.notices.open}
          </Button>
        </div>
      </div>
      {isNoticesOpen && (
        <NoticesDialog
          onClose={() => {
            setIsNoticesOpen(false);
          }}
        />
      )}
      <HeldNote onUndone={setChosen} />
      <div className={styles['split']}>
        <GlassPanel className={styles['list']} aria-label={texts.waiting}>
          <InboxList items={items} current={current} onOpen={setChosen} />
          {items.length === 0 && (
            <p className={styles['help']}>{waiting.length ? texts.noneOfKind : texts.clear}</p>
          )}
          <AnsweredList answered={state.value.answered} />
        </GlassPanel>
        <GlassPanel className={styles['detail']} aria-label={texts.details}>
          {current ? (
            <InboxDetail key={current.id} item={current} onOpen={onOpen} />
          ) : (
            <div className={styles['clear']}>
              <h2>{texts.clear}</h2>
              <p className={styles['help']}>{texts.clearHelp}</p>
            </div>
          )}
        </GlassPanel>
      </div>
    </div>
  );
}
