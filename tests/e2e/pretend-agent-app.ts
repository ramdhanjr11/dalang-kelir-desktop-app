import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AgentProvider, SessionOptions } from '../../src/main/modules/agents';
import { startApp } from '../../src/main/start-app';

async function work({ folder, appTools, onEvent }: SessionOptions, message: string) {
  const useTool = (name: string, input: Record<string, unknown>) =>
    appTools.find((tool) => tool.name === name)?.run(input);

  await useTool('report_progress', { done: 1, total: 3 });
  if (message.includes('Slow')) return;
  if (message.includes('Question')) {
    onEvent({ type: 'said', text: 'Which colour do you want?' });
  } else if (message.includes('Command')) {
    const command = 'git rev-parse --is-inside-work-tree';
    const text = await useTool('run_command', { command, reason: 'To look at the folder.' });
    await useTool('finish_task', { summary: String(text) });
  } else {
    writeFileSync(join(folder, 'result.txt'), message);
    await useTool('finish_task', { summary: 'Done as asked.' });
  }
  onEvent({ type: 'turn_ended', costUsd: 0.01 });
}

/** Follows the words in a task: Slow never ends, Question asks,
 * Command runs a command, and anything else gets done. */
const pretendProvider: AgentProvider = {
  open: (options) => {
    let isStopped = false;
    const onEvent: SessionOptions['onEvent'] = (event) => {
      if (!isStopped) options.onEvent(event);
    };
    onEvent({ type: 'started', sessionId: options.resume ?? options.folder });
    return {
      send: (message) => setTimeout(() => void work({ ...options, onEvent }, message), 50),
      stop: () => {
        isStopped = true;
        return Promise.resolve();
      },
    };
  },
};

startApp(pretendProvider);
