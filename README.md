# Dalang Kelir Desktop App

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.png">
  <img src="docs/images/logo-light.png" alt="Dalang Kelir logo" width="430">
</picture>

[Bahasa Indonesia](docs/id/README.md)

A personal desktop app for getting work done with many AI agents while talking to just one. You brief **Dalang**, the orchestrator. Dalang splits the work, hands it to other agents, and comes back when it needs your decision.

In Javanese shadow theatre, the *dalang* is the puppeteer who runs the whole show, and the *kelir* is the screen where it all becomes visible.

> **Status: early development.** Projects, the chat, the Board, agents, approvals, rules, schedules, the daily report, encrypted backups, the workspace with Inbox and Usage, the Vault with GitHub, GitLab, servers over SSH and other services, issues from GitHub and GitLab, sync through Google Drive, and moving a project to another computer already work in the app. More is being built [stage by stage](https://github.com/ramdhanjr11/dalang-kelir-desktop-app/milestones). The images show the design, so the app can still look different.

![Workspace with projects on the left, the chat in the middle and the Board on the right](docs/images/workspace.png)

## Features

### Workspace
- Projects and agents on the left, the chat in the middle, and the work on the right. Hide the right panel for a calm screen.
- Answers appear as they are written, with tables and code, and can be stopped.
- See what Dalang did for an answer in one folded line.
- Approve, change or deny an action inside the chat, with the exact command in view.
- Prefer the terminal? Go on with the same conversation in Claude Code, in the place of the chat, and come back at any time.
- Search projects, screens and actions from one field with Ctrl+K.

### Inbox
- Every question, permission and idea from all projects in one list.
- Answer with one click or in your own words.

![Inbox with a question from an agent and ideas](docs/images/inbox.png)

### One conversation per project
- Each project has its own Dalang, chat, board, memory and permissions.
- Write freely, for example "checkout error on mobile, add price filter", and Dalang turns it into cards.
- Change the account or model without losing the context of the work.
- Projects that need you come first, and the rest can be searched.

### Board
- Issues, todos and work in progress, with anything waiting for you at the top.
- Issues come from GitHub, GitLab, you, or the agents themselves.
- A task can wait for another task to finish.

![Board with issues, todos and work in progress](docs/images/board.png)

### Agent detail
- Steps, code changes, log, cost and allowed accounts for each agent.
- Add finished work to your project with one button, after you looked at the changes.
- Pause one agent, or stop all of them at once.
- The computer stays awake while agents work, and goes back to normal when they are done. Choose it per project.
- Open the folder of a task in a terminal to take over yourself.

![Agent detail with steps, next to the chat](docs/images/agent.png)

### Vault
- Connect GitHub, GitLab, Bitbucket, Unity, Google, hosting, databases, SSH servers and other services.
- Set each action to Deny, Ask or Auto, separately for every project.
- Agents ask for an action and never see the key.
- For SSH, you see the exact command before approving it. Free-form commands, deleting and sudo can never run automatically.

![Permissions of one project](docs/images/permissions.png)

### Rules and schedule
- Choose the model and spending limit for each agent.
- Limit how many agents run at once and decide what Dalang may do alone.
- Schedule tasks once, on repeat, or after another task.

![Rules for agents, limits and decisions](docs/images/rules.png)

### Daily report
- A short outline of the day across all projects: done, in progress, waiting and next.
- Let Dalang write a complete text per project, only from what the app saved. Change it before you use it.
- Leave lines out, add your own work, and copy the result as plain text.

![Daily report grouped by project](docs/images/report.png)

### Usage
- Cost and finished tasks per day, next to your daily limit.
- Compare projects, or read every chart as a table.

![Usage with cost and finished tasks per day](docs/images/usage.png)

### Several computers
- Sync through your own Google Drive. Data is encrypted before it leaves the computer.
- The agents of a project run on one computer. Follow the chat and the Board from the others, and add, sort or approve tasks there.
- Move a project in two steps. Unfinished work of agents is pushed first, and they go on where they stopped.
- Work offline. Changes are combined later, and you see what was changed on two computers at once.
- Export an encrypted backup. API keys are left out unless you include them.

![Connecting a computer through Google Drive](docs/images/computers.png)

### Everywhere
- English first, with Indonesian one click away.
- One custom glass design system, described in [the design system](docs/en/design.md).

## Run the app

You need [Node.js](https://nodejs.org) 24 or newer.

```sh
npm install
npm run dev
```

The first start downloads Electron, so it takes longer. The app window runs directly on your computer. The checks run in [Docker](https://www.docker.com/products/docker-desktop/) with `npm run docker:check`. The other commands are in [How to test](docs/en/testing.md).

### Install it on Windows

```sh
npm run build:installer
```

Open `dist/Dalang-Kelir-Setup-<version>.exe`. It installs for your Windows account only, without administrator rights, and takes about a minute. Install a newer version the same way. Your data stays, also when you remove the app.

The installer is not signed, so Windows may warn about an unknown publisher. Only open one that you built yourself. The installed app and `npm run dev` use the same data and cannot be open at the same time.

## Try the UI prototypes

Clone this repository, then open [design/ui/Kerja.dc.html](design/ui/Kerja.dc.html) in your browser. The screens link to each other and use sample data. An internet connection is needed for React and the fonts.

## Documentation

| Topic | English | Indonesian |
|---|---|---|
| Design system and components | [design](docs/en/design.md) | [desain](docs/id/design.md) |
| All UI screens | [screens](docs/en/screens.md) | [layar](docs/id/screens.md) |
| Architecture | [architecture](docs/en/architecture.md) | [arsitektur](docs/id/architecture.md) |
| App flows | [flows](docs/en/flows.md) | [alur](docs/id/flows.md) |
| How to test | [testing](docs/en/testing.md) | [cara menguji](docs/id/testing.md) |
| Branches, pull requests and issues | [contributing](docs/en/contributing.md) | [cara bekerja](docs/id/contributing.md) |
| Decisions, made and open | [decisions](docs/en/decisions/README.md) | [keputusan](docs/id/decisions/README.md) |

Rules for Claude are in English only: [CLAUDE.md](CLAUDE.md), [code](.claude/rules/code.md), [design](.claude/rules/design.md), [security](.claude/rules/security.md) and [testing](.claude/rules/testing.md).

## Terms

| Term | Meaning |
|---|---|
| Dalang | The orchestrator, one per project |
| Wayang | A worker agent, shown as "Agent" in the English UI |

## Roadmap

1. One project: chat, board, two agents and approvals.
2. Many projects, rules per agent and the daily report.
3. Vault: GitHub first, then GitLab, SSH and other services.
4. Schedules, issues from GitHub and GitLab, and encrypted backups.
5. Sync between computers.
6. New workspace: chat, Inbox and usage.
