# How to test

## Commands

| Command | Checks |
|---|---|
| `npm run docker:check` | Format, lint, types, and unit and integration tests, in Docker |
| `npm run docker:build` | That the app builds in a clean environment. The result is not kept |
| `npm run check` | The same as `docker:check`, directly on your computer |
| `npm run test` | Unit and integration tests |
| `npm run test:e2e` | Main flows in the running app |
| `npm run build:installer` | That the Windows installer can be made. It is placed in `dist/` |
| `npm run format` | Nothing. It fixes the format |

`npm run docker:check` must pass before a pull request is opened. This repository has no CI, so run it on your computer, with Docker Desktop open, and write the result in the pull request. `test:e2e` opens real windows, so it runs on Windows and not in Docker. Run it when you change the window, its protections or a main flow.

## Kinds of tests

| Kind | Tool | Used for |
|---|---|---|
| Unit | Vitest | Business rules: task status, permissions, schedules, reports |
| Integration | Vitest | Data with a temporary SQLite database, the broker and IPC |
| Component | Testing Library | Component behaviour, keyboard and both languages |
| E2E | Playwright | Very few, only the flows below |

Test at the lowest level that can catch the problem. Outside services are replaced by fake adapters, so tests use no keys and cost nothing.

## Flows that must have an E2E test

1. Write a message, a card appears, and the task runs until it is done.
2. An `ask` action waits, and nothing happens before it is approved.
3. A `deny` action is refused and logged.
4. Project A cannot use an account that is only allowed in project B.
5. The app is force-closed and reopened, and no task is lost or run twice.
6. "Stop all" stops every agent.

## UI checks

- [ ] English and Indonesian text is not cut off
- [ ] Sizes 1280 x 940 and 980 x 700
- [ ] Works with the keyboard alone, with visible focus
- [ ] Empty, loading and error states exist
- [ ] Matches [design.md](design.md) and the [UI screens](screens.md)

## When a test fails

Find the cause before running it again. A test that fails now and then is a bug: open an issue and fix it instead of just rerunning.
