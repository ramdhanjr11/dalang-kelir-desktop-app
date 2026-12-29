import type { Answered, InboxKind } from '../../shared/inbox';

const kinds: Record<InboxKind, string> = {
  permission: 'Permission',
  question: 'Question',
  idea: 'Idea',
  schedule: 'Schedule',
};

const answers: Record<Answered['answer'], string> = {
  approved: 'Approved',
  denied: 'Denied',
  told: 'Answered',
  moved: 'Moved to Todo',
  started: 'Started',
  skipped: 'Skipped',
};

/** Texts of everything that waits for the user. */
export const inbox = {
  open: 'Inbox',
  title: 'Inbox',
  help: 'Everything that waits for you, from every project.',
  filter: 'Show',
  filters: { all: 'All', permission: 'Permissions', question: 'Questions', idea: 'Ideas' },
  kinds,
  answers,
  waiting: 'Waiting for you',
  answered: 'Answered today',
  clear: 'Nothing is waiting for you',
  clearHelp: 'New questions, permissions and ideas appear here by themselves.',
  noneOfKind: 'Nothing of this kind. Choose All to see the rest.',
  from: (who: string, project: string) => `${who}, ${project}`,
  you: 'You',
  permissionTitle: {
    push: 'Push work',
    command: 'Run a command',
    delete: 'Delete a file',
    read_issues: 'Read issues',
    create_issue: 'Create an issue',
    change_issue: 'Change an issue',
    open_pull_request: 'Open a pull request',
    read_service: 'Read from a service',
    change_service: 'Send a change to a service',
    read_server: 'Read from a server',
    run_on_server: 'Run a command on a server',
  },
  details: 'Details',
  noDescription: 'There is no description.',
  ideaHelp: 'In Todo it can be started. Nothing starts by itself.',
  held: (title: string) => `Your answer for “${title}” is sent in a few seconds.`,
  undo: 'Undo',
  openProject: (name: string) => `Open in ${name}`,
  notices: {
    open: 'Notifications',
    title: 'Notifications of Windows',
    help: 'Only while Dalang Kelir is not in front. They show the name of the task, never a command or a key.',
    kinds: { waiting: 'An agent needs you', done: 'A task is done', failed: 'An agent failed' },
    on: 'On',
    off: 'Off',
    close: 'Close',
  },
};
