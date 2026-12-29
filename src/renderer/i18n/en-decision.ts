/** What the user reads before an agent may do something. */
export const decision = {
  questions: {
    push: (agent: string) => `Let ${agent} push its work?`,
    command: (agent: string) => `Let ${agent} run this command?`,
    delete: (agent: string) => `Let ${agent} delete this file?`,
    read_issues: (agent: string) => `Let ${agent} read issues on GitHub?`,
    create_issue: (agent: string) => `Let ${agent} create this issue on GitHub?`,
    change_issue: (agent: string) => `Let ${agent} change this issue on GitHub?`,
    open_pull_request: (agent: string) => `Let ${agent} open this pull request?`,
  },
  approvals: {
    push: 'Approve push',
    command: 'Approve command',
    delete: 'Approve delete',
    read_issues: 'Approve reading',
    create_issue: 'Approve issue',
    change_issue: 'Approve change',
    open_pull_request: 'Approve pull request',
  },
  effects: {
    push: (target: string) => `Sends the work out of this computer, to ${target}.`,
    command: (target: string) =>
      `Runs once in ${target}. A command can reach everything you can, also outside this folder.`,
    delete: () => 'Removes the file from the copy of this task. Your own folder does not change.',
    read_issues: (target: string) => `Reads from ${target}. Nothing changes there.`,
    create_issue: (target: string) => `Everyone who can see ${target} can read it.`,
    change_issue: (target: string) => `Everyone who can see ${target} can read the comment.`,
    open_pull_request: (target: string) => `Asks to add the work to ${target}. Nothing is merged.`,
  },
};
