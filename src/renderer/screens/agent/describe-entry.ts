import { modelNames } from '../../../shared/rules';
import type { LogEntry } from '../../../shared/work';
import type { Texts } from '../../i18n/en';

interface Description {
  title?: string;
  detail?: string;
  isCode?: boolean;
}

/** One line of the log in plain words. */
export function describeEntry({ type, payload }: LogEntry, texts: Texts): Description {
  switch (type) {
    case 'agent.assigned':
      return { title: texts.work.startedWork(payload.agent) };
    case 'agent.told':
      return { title: texts.work.told, detail: payload.text };
    case 'agent.handed_over':
      return {
        title: texts.work.handedOver(modelNames[payload.model] ?? payload.model),
        detail: payload.summary,
      };
    case 'agent.said':
      return { detail: payload.text };
    case 'agent.used_tool':
      return { title: payload.tool, detail: payload.detail, isCode: true };
    case 'agent.stopped': {
      const { reason, failure, detail } = payload.stop;
      const title = failure ? texts.board.failures[failure] : texts.board.stops[reason];
      return { title, detail };
    }
    case 'action.requested':
      return { title: texts.work.asked, detail: payload.action.command, isCode: true };
    case 'action.decided':
      return { title: texts.work.decisions[payload.decision], detail: payload.message ?? '' };
    case 'action.finished':
      return {
        title: payload.isOk ? texts.work.resultOk : texts.work.resultFailed,
        detail: payload.result,
        isCode: true,
      };
  }
}
