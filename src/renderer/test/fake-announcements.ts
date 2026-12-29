import type { Draft } from '../../shared/chat';
import type { NoticeTarget } from '../../shared/notice';

/** What the main process sends by itself, and how a test makes it do so. */
export function createAnnouncements() {
  const listeners = new Set<() => void>();
  let tellClosing: () => void = () => undefined;
  let openNotice: (target: NoticeTarget) => void = () => undefined;
  let tellDraft: (draft: Draft) => void = () => undefined;
  const channels = {
    onChange: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onDraft: (listener: (draft: Draft) => void) => {
      tellDraft = listener;
      return () => undefined;
    },
    onTerminal: () => () => undefined,
    onOpen: (listener: (target: NoticeTarget) => void) => {
      openNotice = listener;
      return () => undefined;
    },
    onClosing: (listener: () => void) => {
      tellClosing = listener;
      return () => undefined;
    },
  };
  const announce = {
    announceDraft: (draft: Draft) => {
      tellDraft(draft);
    },
    clickNotice: (target: NoticeTarget) => {
      openNotice(target);
    },
    announceClosing: () => {
      tellClosing();
    },
    announceChange: () => {
      for (const listener of listeners) listener();
    },
  };
  return { channels, announce };
}
