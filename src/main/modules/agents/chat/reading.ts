import type { ToolAnswer, ToolRequest } from '../agent-provider';
import { checkFileTool } from '../file-policy';

/** Dalang reads the project, but leaves every change to agents. */
export const readingTools = ['Read', 'Glob', 'Grep'];

export const checkReading = (folder: string, request: ToolRequest): ToolAnswer =>
  readingTools.includes(request.tool)
    ? checkFileTool(folder, request)
    : { allowed: false, message: 'Let an agent do this.' };
