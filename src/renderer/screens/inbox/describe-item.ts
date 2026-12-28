import type { InboxItem } from '../../../shared/inbox';
import type { Texts } from '../../i18n/en';

/** Who or what an item comes from, and what it is about. */
export function describeItem(item: InboxItem, texts: Texts): { title: string; from: string } {
  const { inbox } = texts;
  if (item.kind === 'schedule') {
    return { title: item.schedule.title, from: item.project.name };
  }
  const { title, agent, source, pendingAction } = item.task;
  if (item.kind === 'idea') {
    const by = source.kind === 'local' ? source.by : `#${String(source.number)}`;
    return { title, from: inbox.from(by === 'you' ? inbox.you : by, item.project.name) };
  }
  const from = agent ? inbox.from(agent, item.project.name) : item.project.name;
  if (!pendingAction) return { title, from };
  return { title: `${inbox.permissionTitle[pendingAction.kind]}: ${title}`, from };
}
