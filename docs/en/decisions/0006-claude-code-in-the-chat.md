# 0006: Claude Code in the place of the chat

- **Status:** Accepted
- **Date:** 2026-12-29

## Problem

Some people prefer the terminal of Claude Code to the chat ([issue 130](https://github.com/ramdhanjr11/dalang-kelir-desktop-app/issues/130)). Permissions, limits and the history of the app do not apply there by themselves.

## Options

| Option | Advantages | Disadvantages |
|---|---|---|
| Read and talk only | Small, nothing new to protect | No cards and no agents from there |
| With the tools of Dalang | The same work as in the chat, with the same rules | The app must open a way in for another program |
| Everything Claude Code can do | Nothing to build | Permissions, the log and the daily limit do not apply |

| Option | Advantages | Disadvantages |
|---|---|---|
| Inside the window, in the place of the chat | One window, and the Board stays next to it | Three new packages |
| A window of its own | No new package | Two windows that belong together |

## Decision

- Claude Code runs inside the window, with the tools of Dalang.
- `node-pty` runs it, `@xterm/xterm` and `@xterm/addon-fit` show it. `node-pty` brings its own programs for Windows, so nothing is compiled, and its install script is turned off.
- The app answers Claude Code on this computer only (`127.0.0.1`), for one project, with a random key that is new each time. The key is only in the memory of the two programs. The way in is gone once the terminal closes.
- Claude Code asks the app before every message and every tool. Without an answer, nothing is allowed.
- It gets the same tools as Dalang in the chat: read files of the project, and work with the Board and agents. Settings of the computer or the project cannot add more.
- Only one of the two places writes at a time.

## Consequences

- It works on Windows only, like the installer.
- What you say and the answers appear in the chat. Text between two tools, and an answer that was cut off, do not.
- Claude Code tells its cost only to the app when the chat goes on. Until then, talking there does not count for the daily limit. Agents that were started there do.
- A command that the user types with `!` in Claude Code is their own. The app does not check it.
- The page allows no styles from scripts, so Claude Code uses the 16 colours of the app and not its own.
