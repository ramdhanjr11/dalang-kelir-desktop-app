# Dalang Kelir Desktop App

[Bahasa Indonesia](docs/id/README.md)

A personal desktop app for getting work done with many AI agents while talking to just one. You brief **Dalang**, the orchestrator. Dalang splits the work, hands it to other agents, and comes back when it needs your decision.

In Javanese shadow theatre, the *dalang* is the puppeteer who runs the whole show, and the *kelir* is the screen where it all becomes visible.

> **Status: early development.** The app opens an empty, secured window. The features below describe the plan and are built [stage by stage](https://github.com/ramdhanjr11/dalang-kelir-desktop-app/milestones).

![Board with issues, todos and work in progress](design/screens/board.png)

## Features

### One conversation per project
- Each project has its own Dalang, chat, board, memory and permissions.
- Write freely, for example "checkout error on mobile, add price filter", and Dalang turns it into cards.
- Change the account or model without losing the context of the work.
- Pin up to three projects as tabs and search the rest. Projects that need you come first.

### Board
- Issues, todos and work in progress, with anything waiting for you at the top.
- Issues come from GitHub, GitLab, you, or the agents themselves.
- A task can wait for another task to finish.

### Agent detail
- Steps, code changes, log, cost and allowed accounts for each agent.
- Pause one agent, or stop all of them at once.

![Agent detail with steps and code changes](design/screens/agent-detail.png)

### Vault
- Connect GitHub, GitLab, Bitbucket, Unity, Google, hosting, databases, SSH servers and other services.
- Set each action to Deny, Ask or Auto, separately for every project.
- Agents ask for an action and never see the key.
- For SSH, you see the exact command before approving it. Free-form commands, deleting and sudo can never run automatically.

![Vault with permissions per project](design/screens/vault.png)

### Rules and schedule
- Choose the model and spending limit for each agent.
- Limit how many agents run at once and decide what Dalang may do alone.
- Schedule tasks once, on repeat, or after another task.

![Rules for agents, limits and decisions](design/screens/rules-schedule.png)

### Daily report
- A short outline of the day across all projects: done, in progress, waiting and next.
- Leave lines out, add your own work, and copy the result as plain text.

![Daily report grouped by project](design/screens/daily-report.png)

### Several computers
- Sync through your own Google Drive. Data is encrypted before it leaves the computer.
- Each project runs on one computer at a time. You can follow and approve from the others.
- Export an encrypted backup. API keys are left out unless you include them.

![Computers, sync storage and backups](design/screens/computers.png)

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

## Try the UI prototypes

Clone this repository, then open [design/ui/Main.dc.html](design/ui/Main.dc.html) in your browser. The screens link to each other and use sample data. An internet connection is needed for React and the fonts.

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
