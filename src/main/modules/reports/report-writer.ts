import { tmpdir } from 'node:os';
import type { AgentFailure } from '../../../shared/agent';
import {
  reportPointsSchema,
  type ReportLanguage,
  type ReportPoints,
  type WriteResult,
} from '../../../shared/report-text';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import {
  defineAppTool,
  type AgentEvent,
  type AgentProvider,
  type AgentSession,
  type AppTool,
} from '../agents';
import type { Budget, RulesService } from '../rules';
import { findInventedNumbers, writeReportInstructions, type DayFacts } from './report-instructions';

const BUDGET_USD = 0.5;
const TIME_LIMIT_MS = 3 * 60_000;

interface WriterDependencies {
  bus: EventBus;
  provider: AgentProvider;
  rules: RulesService;
  budget: Budget;
  readFacts: (projectId: string, day: string) => DayFacts;
}

interface ReportRef {
  projectId: string;
  day: string;
  language: ReportLanguage;
}

type Outcome = { points: ReportPoints; costUsd: number } | { failure: AgentFailure };

const createReportTool = (facts: string, onWritten: (points: ReportPoints) => void): AppTool =>
  defineAppTool({
    name: 'write_report',
    description: 'Hand in the finished report.',
    input: reportPointsSchema.shape,
    run: (points) => {
      const invented = findInventedNumbers(JSON.stringify(points), facts);
      if (invented.length > 0) {
        const names = invented.map((number) => `#${number}`).join(', ');
        throw new Error(`Not in the saved data: ${names}. Leave them out.`);
      }
      onWritten(points);
      return 'Saved. You are done.';
    },
  });

/** Lets Claude write about what the app saved. It sees no files and can do nothing else. */
export class ReportWriter {
  readonly #dependencies: WriterDependencies;
  readonly #writing = new Map<string, Promise<WriteResult>>();

  constructor(dependencies: WriterDependencies) {
    this.#dependencies = dependencies;
  }

  /** Asking twice for the same report writes it once. */
  write(ref: ReportRef): Promise<WriteResult> {
    const key = `${ref.projectId} ${ref.day} ${ref.language}`;
    const writing =
      this.#writing.get(key) ??
      this.#write(ref).finally(() => {
        this.#writing.delete(key);
      });
    this.#writing.set(key, writing);
    return writing;
  }

  async #write({ projectId, day, language }: ReportRef): Promise<WriteResult> {
    const { bus, rules, budget, readFacts } = this.#dependencies;
    const { dalangModel: model } = rules.read(projectId);
    if (budget.isUsedUp(projectId)) throw new Refusal('daily_limit');
    const facts = readFacts(projectId, day);
    if (facts.tasks.length + facts.ownWork.length === 0) throw new Refusal('not_found');
    const holder = `report ${projectId} ${day} ${language}`;
    const budgetUsd =
      budget.hold(projectId, holder, { limitUsd: BUDGET_USD, parts: 1 }) ?? BUDGET_USD;
    try {
      const options = { language, model, budgetUsd };
      const outcome = await this.#ask(JSON.stringify(facts, null, 1), options);
      if ('failure' in outcome) return outcome;
      const payload = { day, language, ...outcome };
      bus.record({ type: 'report.written', version: 1, projectId, payload });
      return {};
    } finally {
      budget.release(holder);
    }
  }

  async #ask(
    facts: string,
    options: { language: ReportLanguage; model: string; budgetUsd: number },
  ): Promise<Outcome> {
    const { language, model, budgetUsd } = options;
    const { provider } = this.#dependencies;
    let points: ReportPoints | undefined;
    let session: AgentSession | undefined;
    let timer: NodeJS.Timeout | undefined;
    const outcome = await new Promise<Outcome>((resolve) => {
      const fail = (failure: AgentFailure) => {
        resolve({ failure });
      };
      const onEvent = (event: AgentEvent) => {
        if (event.type === 'failed') fail(event.reason);
        if (event.type !== 'turn_ended') return;
        if (points) resolve({ points, costUsd: event.costUsd });
        else fail('stopped_unexpectedly');
      };
      timer = setTimeout(fail, TIME_LIMIT_MS, 'overloaded');
      const tool = createReportTool(facts, (written) => {
        points = written;
      });
      session = provider.open({
        // It has no tool for files, so any folder does. The project may not even be here.
        folder: tmpdir(),
        instructions: writeReportInstructions(language),
        model,
        budgetUsd,
        builtInTools: [],
        appTools: [tool],
        checkTool: () => Promise.resolve({ allowed: false, message: 'Only write the report.' }),
        onEvent,
      });
      session.send(facts);
    });
    clearTimeout(timer);
    await session?.stop();
    return outcome;
  }
}
