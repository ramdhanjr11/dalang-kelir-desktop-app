import type { AppEvent } from '../../../../shared/events';
import type { Work } from '../../../../shared/work';
import type { EventBus } from '../../../platform/event-bus';
import type { TaskRef } from '../../board';
import { writeFirstMessage } from '../instructions';
import type { WorkService } from './work.service';

const SHOWN_FILES = 100;

interface Notes {
  decisions: string[];
  lastWords: string;
}

const list = (lines: string[]): string => lines.map((line) => `- ${line}`).join('\n');

function describeSteps({ plan, task: { steps } }: Work): string {
  const done = steps?.done ?? 0;
  return list(plan.map((step, index) => `${index < done ? '[done]' : '[to do]'} ${step}`));
}

/**
 * Writes what a new session needs to go on with the work of an earlier one. It uses only what
 * the app has saved, so it also works when the earlier account can no longer be used.
 */
export class Handover {
  readonly #tasks = new Map<string, Notes>();
  readonly #commands = new Map<string, string>();
  readonly #work: WorkService;

  constructor(bus: EventBus, work: WorkService) {
    this.#work = work;
    bus.follow({
      apply: this.#apply,
      reset: () => {
        this.#tasks.clear();
        this.#commands.clear();
      },
    });
  }

  /** The first message for a new session. A task nobody worked on needs only its description. */
  async write(ref: TaskRef): Promise<string> {
    const work = this.#work.read(ref);
    const task = writeFirstMessage(work.task);
    const notes = this.#tasks.get(ref.taskId);
    if (!notes) return task;
    const files = (await this.#work.listChanges(ref)).map(({ path }) => path);
    const more = files.length - SHOWN_FILES;
    const parts: [title: string, text: string][] = [
      ['Decisions of the user', list(notes.decisions)],
      ['Changed files', list(files.slice(0, SHOWN_FILES))],
      ['', more > 0 ? `And ${String(more)} more files.` : ''],
      ['Steps', describeSteps(work)],
      ['The last thing the earlier agent said', notes.lastWords],
    ];
    return [
      task,
      'An earlier agent already worked on this. Its files are in your folder. Check their state, then go on with what is left.',
      ...parts
        .filter(([, text]) => text)
        .map(([title, text]) => (title ? `${title}:\n${text}` : text)),
    ].join('\n\n');
  }

  readonly #apply = ({ type, payload }: AppEvent): void => {
    switch (type) {
      case 'agent.assigned':
        this.#of(payload.taskId);
        break;
      case 'agent.told':
        this.#of(payload.taskId).decisions.push(payload.text);
        break;
      case 'agent.said':
        this.#of(payload.taskId).lastWords = payload.text;
        break;
      case 'action.requested':
        this.#commands.set(payload.action.id, payload.action.command);
        break;
      case 'action.decided': {
        const command = this.#commands.get(payload.actionId) ?? '';
        this.#commands.delete(payload.actionId);
        if (payload.by !== 'you') break;
        const wish = payload.message ? ` They said: ${payload.message}` : '';
        this.#of(payload.taskId).decisions.push(`${payload.decision}: ${command}.${wish}`);
        break;
      }
      default:
        break;
    }
  };

  #of(taskId: string): Notes {
    const found = this.#tasks.get(taskId) ?? { decisions: [], lastWords: '' };
    this.#tasks.set(taskId, found);
    return found;
  }
}
