# 0001: Base technology

- **Status:** Proposed
- **Date:** 2026-12-28

## Problem

The app must run on the desktop, run several agent processes and show a consistent glass UI.

## Options

| Option | Advantages | Disadvantages |
|---|---|---|
| Electron + TypeScript | One language, the Agent SDK works directly, same look on every OS | Larger download and more memory |
| Tauri + Rust | Lighter | Two languages, and the SDK still needs a separate Node process |
| Local web app | Fastest to build | Notifications, key storage and schedules are more limited |

## Recommendation

Electron, TypeScript, React, SQLite and the Claude Agent SDK, with Windows as the first OS. A single language is easier for one person to maintain together with Claude.

## Consequences

Moving away from Electron later would be costly. That is why business rules are kept apart from Electron and the SDK through adapters.
