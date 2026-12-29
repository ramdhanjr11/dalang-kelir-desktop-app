/** What the user reads before an agent may do something. */
export const decision = {
  questions: {
    push: (agent: string) => `Let ${agent} push its work?`,
    command: (agent: string) => `Let ${agent} run this command?`,
    delete: (agent: string) => `Let ${agent} delete this file?`,
    read_issues: (agent: string) => `Let ${agent} read issues?`,
    create_issue: (agent: string) => `Let ${agent} create this issue?`,
    change_issue: (agent: string) => `Let ${agent} change this issue?`,
    open_pull_request: (agent: string) => `Let ${agent} open this pull request?`,
    read_service: (agent: string) => `Let ${agent} read from this service?`,
    change_service: (agent: string) => `Let ${agent} send this to the service?`,
    read_server: (agent: string) => `Let ${agent} read from the server?`,
    run_on_server: (agent: string) => `Let ${agent} run this on the server?`,
  },
  approvals: {
    push: 'Approve push',
    command: 'Approve command',
    delete: 'Approve delete',
    read_issues: 'Approve reading',
    create_issue: 'Approve issue',
    change_issue: 'Approve change',
    open_pull_request: 'Approve pull request',
    read_service: 'Approve reading',
    change_service: 'Approve request',
    read_server: 'Approve reading',
    run_on_server: 'Approve command',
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
    read_service: (target: string) => `Reads from ${target}. Nothing should change there.`,
    change_service: (target: string) =>
      `Goes to ${target}. It can change or delete something there.`,
    read_server: (target: string) => `Reads from ${target}. Nothing changes there.`,
    run_on_server: (target: string) =>
      `Starts in ${target}. A command can reach everything that its account on the server can, also outside this folder.`,
  },
};
