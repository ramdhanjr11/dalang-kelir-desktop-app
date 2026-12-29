import type { Project } from '../../../../shared/board';
import type { AgentEvent, AgentSession } from '../agent-provider';
import { checkFileTool } from '../file-policy';
import { writeDalangInstructions } from '../instructions';
import type { DalangDependencies } from './dalang';
import { createDalangTools } from './dalang-tools';

const readingTools = ['Read', 'Glob', 'Grep'];

interface DalangSettings {
  project: Project;
  model: string;
  budgetUsd: number | undefined;
  /** The session to go on with. */
  resume: string | undefined;
  /** Dalang started an agent on this task. */
  onStarted: (taskId: string) => void;
  onEvent: (event: AgentEvent) => void;
}

/** Opens a session that reads the project, but leaves every change to agents. */
export function openDalang(
  dependencies: DalangDependencies,
  settings: DalangSettings,
): AgentSession {
  const { project, model, budgetUsd, resume, onStarted, onEvent } = settings;
  const { id: projectId, folder } = project;
  return dependencies.provider.open({
    folder,
    instructions: writeDalangInstructions(project),
    model,
    ...(resume && { resume }),
    ...(budgetUsd !== undefined && { budgetUsd }),
    isChat: true,
    builtInTools: readingTools,
    appTools: createDalangTools({ ...dependencies, projectId, onStarted }),
    checkTool: (request) =>
      Promise.resolve(
        readingTools.includes(request.tool)
          ? checkFileTool(folder, request)
          : { allowed: false, message: 'Let an agent do this.' },
      ),
    onEvent,
  });
}
