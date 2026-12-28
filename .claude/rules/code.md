---
paths:
  - "src/**/*.{ts,tsx,css}"
  - "tests/**/*.{ts,tsx}"
---

# Code rules

## Size limits

| Item | Maximum |
|---|---|
| Code file | 200 lines, not counting blank lines and comments |
| Ordinary function | 40 lines |
| React component | 100 lines |
| Function parameters | 3, use one object for more |
| Nested `if`/`for` levels | 3 |

Past a limit, split by responsibility. Never cut a file arbitrarily into something like `utils2.ts`. Generated files, migrations and the sample screens in `design/` do not count.

These limits go into ESLint together with the first code: `max-lines`, `max-lines-per-function`, `max-params` and `max-depth`.

## KISS

- Write for today's need. Do not add options, layers or patterns that nothing uses yet.
- Prefer a plain function to a class when there is no state.
- Return early instead of nesting `if`.
- Use what the platform offers before adding a package.

## DRY

- **Knowledge** lives in one place from the start: business rules, data schemas, constants, design tokens and UI text.
- **Similar-looking code** may appear twice. Combine it the third time, and only if all copies change for the same reason.
- The wrong abstraction costs more than a little repetition.

## TypeScript

- Use `strict` mode. No `any`; use `unknown`, then check it.
- Check outside data (IPC, API, files, database) against a schema where it enters.
- Derive types from schemas instead of writing them twice.
- Use a union for status, such as `'todo' | 'running'`, not several booleans.

## Structure and names

- Follow the dependency direction in `docs/en/architecture.md`. Import another module only through its `index.ts`.
- Files are `kebab-case.ts`, components are `PascalCase.tsx`, and functions start with a verb.
- Avoid empty names: `utils`, `helpers`, `data`, `manager`.
- Comments explain why, not what the code already says.

## Errors

- Never swallow an error. Handle it, or pass it on with context.
- Messages for the user say what happened and what they can do.
- Anything that can take long has a timeout and can be cancelled.
