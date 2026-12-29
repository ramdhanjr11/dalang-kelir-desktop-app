# Architecture

One desktop app with clearly separated modules. There are no microservices and no plugin system. It uses Electron, TypeScript, React, SQLite and the Claude Agent SDK, for the reasons in [decision 0001](decisions/0001-stack.md).

## Overview

```mermaid
flowchart LR
  UI["Renderer: React UI"] -->|typed IPC| Main["Main: app modules"]
  Main --> Log[("SQLite: event log")]
  Main --> Sup["Supervisor"]
  Sup --> W1["Agent process 1"]
  Sup --> W2["Agent process 2"]
  W1 -->|asks for an action| Broker["Action broker"]
  W2 -->|asks for an action| Broker
  Broker --> Vault["Vault: permissions and keys"]
  Broker --> Ext["GitHub, GitLab, SSH, others"]
```

- **Renderer** only shows data and sends commands. It never holds keys.
- **Main** holds the business rules, data and permissions.
- **Agent processes** are separate from each other. One failing does not stop the others.
- **Broker** is the only way to reach outside services.

## Folders

```text
src/
  main/
    index.ts          entry point, wires the modules together
    ipc/              receives commands from the UI
    platform/         SQLite, safeStorage, notifications
    modules/
      projects/       projects and their settings
      board/          cards, status, dependencies
      agents/         Dalang, agents, supervisor
        chat/         the conversation with Dalang
        runs/         working on a task, limits, handover
        tools/        what agents may ask for, and how it is checked
        git/          working copies, branches, changes
        claude/       the adapter for Claude, also in a terminal
      vault/          accounts, permissions, keys, broker
      rules/          models, spending limits
      schedules/      when tasks start
      issues/         issues from GitHub and GitLab
      reports/        daily report
      inbox/          what waits for you in every project
      notices/        notifications of Windows, from the events and the inbox
      awake/          keeps the computer awake while there is work
      backups/        encrypted export and import
      sync/           computers, sync
      moves/          moving a project to another computer, changing and archiving it
  preload/            narrow IPC bridge
  renderer/
    app/              shell and navigation
    screens/          one folder per screen
    components/       components from design.md
    i18n/             English and Indonesian text
    motion/           soft movement between changes
  shared/             schemas, types and IPC contracts
tests/
  integration/
  e2e/
tools/                build tools, such as the Content Security Policy
```

Create a folder when it is needed, not all of them up front.

## Inside a module

| File | Job |
|---|---|
| `index.ts` | The only door for other modules |
| `*.service.ts` | Business rules |
| `*.store.ts` | Reads and writes data |
| `*.adapter.ts` | Connection to an outside service, if any |
| `*.test.ts` | Tests next to the code |

## Dependency direction

1. `renderer` and `main` may use `shared`. `shared` uses neither.
2. `renderer` talks to `main` only through the IPC contracts in `shared`.
3. Modules use other modules through `index.ts`, with no cycles.
4. Business rules know nothing about Electron or an SDK. Both come in through adapters.

## Data

Every important change is written as an event in an append-only log. The board, reports, handovers and sync are all built from that same log.

| Column | Content |
|---|---|
| `id` | Unique ID, ordered by time |
| `project_id`, `device_id` | Where the event came from |
| `type`, `version` | For example `task.moved`, version 1 |
| `payload` | Data already checked against a schema |
| `created_at` | UTC time |

Old events are never edited. Keys, tokens and the contents of secret files never enter this log. As a last safety net, known key formats are removed before an event is saved.

Keys are in a file of their own, `keys` in the data folder. They are encrypted with the master password and then with the operating system. See [decision 0004](decisions/0004-master-password.md).

Events that come from another computer are added, never changed. When one belongs between earlier events, every view forgets what it knows and reads the whole log again. A view therefore needs `apply` and `reset`. At the start, the log is read once for all of them.

An event that is damaged or comes from a newer version is left out but stays saved, and other computers still get it. The app says so when it opens. Such an event may have taken something away, so the views of permissions, accounts, schedules and where a project runs also have `skip`: nothing it could be about is allowed or starts by itself until the user decides again.

SQLite is the one built into Electron (`node:sqlite`), so it needs no package. Of files attached to a message only the names are stored, never what is in them. Schemas for events are in `src/shared/events.ts`, and upgrades of the store are in `src/main/platform/migrations.ts`.

## How agents work

- Agents need Git, a repository with a commit and a name for commits. All three are checked before an agent starts. For a folder without a repository, the app asks first and can create one, without secret files and `node_modules`. If that is interrupted, it can simply be started again.
- Each task gets its own Git worktree and branch, `dalang/<task id>`. The worktrees are in a folder next to the data folder, because agents may never read the data folder. A worktree is marked until Git has put every file in it. One that was interrupted never counts and is made again, because its missing files would look like deleted ones.
- An agent reads and changes files inside its worktree only. Secret files and `.git` are closed, also for searches. Their names are in `src/shared/secret-files.ts`. Anything else goes through the broker.
- Finished work is committed to the branch of the task. Nothing is pushed. The user adds it to the project, as described in [flows.md](flows.md). This needs Git 2.38 or newer.
- Git hooks are off for commands of the app, because an agent could have written the hook.
- Pausing ends the process. The files and the session stay, so the agent can go on later.
- After a crash, running tasks go back to Todo. They start again only when someone starts them.

## Connecting to AI

Every AI is used through one interface, `AgentProvider`: start, resume, send a message, stop and receive events. Claude is the first adapter. Other adapters are only written when needed.

The [Agent SDK documentation](https://code.claude.com/docs/en/agent-sdk/overview) does not allow third-party apps to offer claude.ai login without approval. If this app is ever shared with other people, they must use an API key.
