/** What the UI may ask the main process. Kept apart so the preload script stays tiny. */
export const requestNames = [
  'listProjects',
  'chooseFolder',
  'addProject',
  'pinProject',
  'getBoard',
  'addTask',
  'approveIssue',
  'setPriority',
  'reorderTask',
  'startTask',
  'pauseTask',
  'handOverTask',
  'handOverChat',
  'stopAll',
  'decideAction',
  'setPermission',
  'getReport',
  'addReportWork',
  'leaveOutOfReport',
  'restoreReport',
  'copyText',
  'getRules',
  'setRules',
  'getChat',
  'sendMessage',
  'getWork',
  'listChanges',
  'readChange',
] as const;
export type RequestName = (typeof requestNames)[number];

export const CHANGED_CHANNEL = 'changed';
