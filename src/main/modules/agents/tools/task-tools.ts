import { z, type ZodRawShape } from 'zod';
import { REPORT_LINE } from '../../../../shared/report';
import { answerOptionSchema, type AnswerOption } from '../../../../shared/agent';
import type { AppTool } from '../agent-provider';

interface Definition<Shape extends ZodRawShape> {
  name: string;
  description: string;
  input: Shape;
  run: (input: z.infer<z.ZodObject<Shape>>) => string | Promise<string>;
}

/** Checks the content again, because an AI wrote it. */
export function defineAppTool<Shape extends ZodRawShape>(definition: Definition<Shape>): AppTool {
  const { run, ...rest } = definition;
  return { ...rest, run: async (input) => run(z.object(definition.input).parse(input)) };
}

export const reason = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .describe('Why you need this, in one sentence the user understands.');

export interface TaskReports {
  plan: (steps: string[]) => void;
  progress: (done: number, total: number) => void;
  problem: (title: string, description: string) => void;
  ask: (question: string, options: AnswerOption[]) => void;
  finish: (end: { summary: string; did: string; result: string }) => void;
}

const reportLine = z.string().trim().min(1).max(REPORT_LINE);

function createFinishTool({ finish }: TaskReports): AppTool {
  return defineAppTool({
    name: 'finish_task',
    description: 'Say that the whole task is done. Call it once, at the very end.',
    input: {
      summary: z.string().trim().min(1).max(5_000),
      did: reportLine.describe(
        'For the daily report: what you did, for someone who knows nothing about code.',
      ),
      result: reportLine.describe(
        'For the daily report: what works or is better now, and what was checked.',
      ),
    },
    run: (end) => {
      finish(end);
      return 'Saved. Stop now.';
    },
  });
}

function createAskTool({ ask }: TaskReports): AppTool {
  return defineAppTool({
    name: 'ask_user',
    description: 'Ask the user one question that you cannot answer yourself, then end your turn.',
    input: {
      question: z.string().trim().min(1).max(5_000).describe('With all they need to know.'),
      options: z
        .array(answerOptionSchema)
        .max(4)
        .describe('Answers to choose from, with their effect. Mark at most one as best.'),
    },
    run: ({ question, options }) => {
      ask(question, options);
      return 'Saved. End your turn now. The answer comes as the next message.';
    },
  });
}

/** What an agent can tell the app about its task. */
export function createTaskTools(reports: TaskReports): AppTool[] {
  return [
    defineAppTool({
      name: 'plan_steps',
      description: 'Tell the user the steps of your plan, in order. Call it again if they change.',
      input: { steps: z.array(z.string().trim().min(1).max(120)).min(1).max(50) },
      run: ({ steps }) => {
        reports.plan(steps);
        return 'Noted.';
      },
    }),
    defineAppTool({
      name: 'report_progress',
      description: 'Report how many steps of your plan are done. Call it after every step.',
      input: { done: z.int().min(0).max(50), total: z.int().min(1).max(50) },
      run: ({ done, total }) => {
        reports.progress(done, total);
        return 'Noted.';
      },
    }),
    defineAppTool({
      name: 'report_problem',
      description: 'Report a problem that is not part of your task. It becomes an issue.',
      input: { title: z.string().trim().min(1).max(200), description: z.string().max(5_000) },
      run: ({ title, description }) => {
        reports.problem(title, description);
        return 'Added to Issues. Go on with your own task.';
      },
    }),
    createAskTool(reports),
    createFinishTool(reports),
  ];
}
