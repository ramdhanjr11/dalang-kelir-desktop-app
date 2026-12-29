# Decisions

A record of choices that shape the app, so they are not discussed again.

## Waiting for a decision

Nothing right now.

## Decided

| Decision | Date |
|---|---|
| App name: Dalang Kelir | 2026-12-28 |
| Glassmorphism with custom components | 2026-12-28 |
| English as the main UI language, with Indonesian as an option | 2026-12-28 |
| One Dalang per project, with separate account permissions | 2026-12-28 |
| Issues can come from GitHub, GitLab or locally | 2026-12-28 |
| Each agent's model can be set, and tasks can be scheduled | 2026-12-28 |
| Code follows DRY and KISS, with short files | 2026-12-28 |
| Documentation in English and Indonesian | 2026-12-28 |
| [0001](0001-stack.md): Electron, TypeScript, React, SQLite and Claude Agent SDK | 2026-12-28 |
| [0002](0002-event-log.md): an event log in SQLite from the first version | 2026-12-28 |
| [0003](0003-sync-storage.md): sync through the user's own Google Drive, encrypted | 2026-12-28 |
| Work goes to `development` first, and `main` holds only tagged releases | 2026-12-28 |
| No CI. Checks run on the computer before a pull request | 2026-12-28 |
| Workspace in three parts, with one Inbox for all projects. Replaces the layout with one column | 2026-12-29 |
| `react-markdown` and `remark-gfm` show the answers in the chat | 2026-12-29 |
| [0004](0004-master-password.md): stored keys are locked with a master password | 2026-12-29 |
| `electron-builder` makes the Windows installer. It is not part of the app itself | 2026-12-29 |
| [0005](0005-sync-sign-in.md): Google sign-in in the app, and a recovery key for new computers | 2026-12-29 |
| Finished work comes into the project only when the user presses Add to project | 2026-12-29 |
| [0006](0006-claude-code-in-the-chat.md): Claude Code in the place of the chat, with the tools of Dalang. Adds `node-pty`, `@xterm/xterm` and `@xterm/addon-fit` | 2026-12-29 |

## How decisions are made

1. Open a `Need decision` issue with the options, their effects and one recommendation.
2. The repository owner decides in that issue. Claude does not decide alone.
3. Small choices only need a row in the table above. Choices that are hard to undo get their own file from the [template](template.md).
4. A decision that changes is not deleted. Mark it "Replaced by 000X".
