import { createClaudeProvider } from './modules/agents';
import { startApp } from './start-app';

startApp(createClaudeProvider());
