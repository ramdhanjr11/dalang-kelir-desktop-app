# Decisions

A record of choices that shape the app, so they are not discussed again.

## Waiting for a decision

| No | Decision | Recommendation |
|---|---|---|
| [0001](0001-stack.md) | Base technology | Electron, TypeScript, React, SQLite, Claude Agent SDK |
| [0002](0002-event-log.md) | How data is stored | An event log from the first version |
| [0003](0003-sync-storage.md) | Sync storage | The user's own Google Drive, encrypted |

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

## How decisions are made

1. Open a `Need decision` issue with the options, their effects and one recommendation.
2. The repository owner decides in that issue. Claude does not decide alone.
3. Small choices only need a row in the table above. Choices that are hard to undo get their own file from the [template](template.md).
4. A decision that changes is not deleted. Mark it "Replaced by 000X".
