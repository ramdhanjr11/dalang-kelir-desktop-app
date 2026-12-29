import { app } from 'electron';
import { createClaudeProvider, findEngine } from './modules/agents';
import { startApp } from './start-app';

const { resourcesPath } = process;
startApp(
  createClaudeProvider({ engine: findEngine({ isPackaged: app.isPackaged, resourcesPath }) }),
);
