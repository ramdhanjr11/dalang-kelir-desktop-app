import type { AgentStop } from '../../../../shared/agent';
import type { Project } from '../../../../shared/board';
import type { TerminalOutput, TerminalScreen, TerminalSize } from '../../../../shared/terminal';
import { Refusal } from '../../../refusal';
import type { AgentEvent, AgentTerminal, TerminalOptions } from '../agent-provider';
import { writeStopReport, writeTerminalInstructions } from '../instructions';
import type { ChatHistory } from './chat-history';
import type { ChatRecord, DalangDependencies } from './dalang';
import { checkReading, readingTools } from './reading';
import { createDalangTools } from './dalang-tools';
import { ScreenText } from './screen-text';

interface TerminalDependencies extends DalangDependencies {
  history: ChatHistory;
  /** A terminal was opened or closed. */
  onChange: () => void;
  onOutput: (output: TerminalOutput) => void;
}

interface Place {
  /** Tasks that Dalang started from this terminal. */
  started: Set<string>;
  /** What Dalang hears with the next message, because nobody can speak in between. */
  news: string[];
  screen: ScreenText;
  size?: TerminalSize;
  /** Missing while it opens. */
  terminal?: AgentTerminal;
}

/** The user reads this in the terminal, and only the window of the app knows their language. */
const usedUp =
  'The daily limit of this project is used up. Raise it in Rules in Dalang Kelir, or wait. / Batas harian proyek ini sudah habis. Naikkan di Aturan di Dalang Kelir, atau tunggu dulu.';

/** Conversations with Dalang that go on in a terminal of Claude Code, at most one per project. */
export class ChatTerminals {
  readonly #places = new Map<string, Place>();
  readonly #dependencies: TerminalDependencies;

  constructor(dependencies: TerminalDependencies) {
    this.#dependencies = dependencies;
  }

  isOpen(projectId: string): boolean {
    return this.#places.has(projectId);
  }

  get projectIds(): string[] {
    return [...this.#places.keys()];
  }

  /** Waits until the session in the app has ended, then resolves once Claude Code runs. */
  async open(project: Project, ended: Promise<void>): Promise<void> {
    if (this.isOpen(project.id)) return;
    const place: Place = { started: new Set(), news: [], screen: new ScreenText() };
    this.#places.set(project.id, place);
    this.#dependencies.onChange();
    try {
      await ended;
      const options = await this.#prepare(project, place);
      const terminal = await this.#dependencies.provider.openTerminal(options);
      place.terminal = terminal;
      if (place.size) terminal.resize(place.size);
      void terminal.closed.then(() => {
        this.#forget(project.id, place);
      });
      // Someone may have taken the conversation back in the meantime.
      if (this.#places.get(project.id) !== place) terminal.close();
    } catch (error) {
      this.#forget(project.id, place);
      throw error;
    }
  }

  /** What is on the screen now. Empty if no terminal is open. */
  read(projectId: string): TerminalScreen {
    return this.#places.get(projectId)?.screen.read() ?? { text: '', end: 0 };
  }

  type(projectId: string, text: string): void {
    this.#places.get(projectId)?.terminal?.write(text);
  }

  resize(projectId: string, size: TerminalSize): void {
    const place = this.#places.get(projectId);
    if (place) place.size = size;
    place?.terminal?.resize(size);
  }

  /** Ends Claude Code there. Everything that was said until now is kept. */
  async close(projectId: string): Promise<void> {
    const place = this.#places.get(projectId);
    if (!place) return;
    place.terminal?.close();
    await place.terminal?.closed;
    this.#forget(projectId, place);
  }

  /** At once, because the app closes. */
  closeAll(): void {
    this.#places.forEach(({ terminal }) => terminal?.close());
  }

  reportStop(projectId: string, taskId: string, stop: AgentStop): void {
    const place = this.#places.get(projectId);
    if (stop.reason === 'paused' || !place?.started.delete(taskId)) return;
    const { title } = this.#dependencies.board.get({ projectId, taskId });
    place.news.push(writeStopReport(`"${title}" (${taskId})`, stop));
  }

  #forget(projectId: string, place: Place): void {
    if (this.#places.get(projectId) !== place) return;
    this.#places.delete(projectId);
    this.#dependencies.onChange();
  }

  async #prepare(project: Project, place: Place): Promise<TerminalOptions> {
    const { provider, rules, history } = this.#dependencies;
    const { id: projectId, folder } = project;
    if ((await provider.isSignedIn()) === false) throw new Refusal('signed_out');
    const known = history.findSession(projectId);
    if (known && !(await provider.hasSession(known, folder))) {
      this.#record(projectId, {
        type: 'chat.failed',
        payload: { failure: 'history_missing', detail: '' },
      });
    }
    const resume = history.findSession(projectId);
    const model = rules.read(projectId).dalangModel;
    this.#record(projectId, { type: 'chat.model_chosen', payload: { model } });
    return {
      folder,
      instructions: writeTerminalInstructions(project, resume ? '' : history.summarize(projectId)),
      model,
      ...(resume && { resume }),
      builtInTools: readingTools,
      appTools: createDalangTools({
        ...this.#dependencies,
        projectId,
        onStarted: (taskId) => place.started.add(taskId),
      }),
      checkTool: (request) => Promise.resolve(checkReading(folder, request)),
      onAsked: (asked) => this.#hear(projectId, place, asked),
      onOutput: (text) => {
        this.#dependencies.onOutput({ projectId, text, end: place.screen.add(text) });
      },
      onEvent: (event) => {
        this.#follow(projectId, event);
      },
    };
  }

  #hear(
    projectId: string,
    place: Place,
    { sessionId, text }: Parameters<TerminalOptions['onAsked']>[0],
  ): ReturnType<TerminalOptions['onAsked']> {
    if (this.#dependencies.budget.isUsedUp(projectId)) return { refusal: usedUp };
    if (this.#dependencies.history.findSession(projectId) !== sessionId) {
      this.#record(projectId, { type: 'chat.session_started', payload: { sessionId } });
    }
    if (text) this.#record(projectId, { type: 'chat.you_said', payload: { text } });
    return { news: place.news.splice(0).join('\n\n') };
  }

  #follow(projectId: string, event: AgentEvent): void {
    if (event.type === 'said') {
      this.#record(projectId, { type: 'chat.dalang_said', payload: { text: event.text } });
    } else if (event.type === 'used_tool') {
      const { tool, detail } = event;
      this.#record(projectId, { type: 'chat.dalang_did', payload: { tool, detail } });
    }
  }

  #record(projectId: string, event: ChatRecord): void {
    this.#dependencies.bus.record({ ...event, version: 1, projectId });
  }
}
