# Rules for Claude

Dalang Kelir is a personal desktop app that runs many AI agents. Reply to the user in Indonesian. Write code, branch names, commits and rules in English.

## Always

1. **Simple first.** Choose the smallest solution that meets today's need.
2. **One source of truth.** Look for existing code, tokens or rules before creating new ones.
3. **Short files.** At most 200 lines per code file. Details are in `.claude/rules/code.md`.
4. **Credentials never leak.** Never put keys or tokens in code, logs, agent prompts, tests or this repository.
5. **Sensitive actions go through the broker.** Agents never push, use SSH, delete or deploy directly.
6. **Two languages.** Write UI text in English and Indonesian in the same change. Do the same for `docs/en/` and `docs/id/`.
7. **Honest results.** Report failing tests and checks you did not run.

## Read before you work

| Work | Read first |
|---|---|
| Changing structure or modules | `docs/en/architecture.md` |
| Changing task, permission or sync flows | `docs/en/flows.md` |
| Changing the UI | `docs/en/design.md` and the matching screen in `design/` |
| Writing tests | `docs/en/testing.md` |
| Creating a branch, pull request or issue | `docs/en/contributing.md` |

`docs/id/` is the Indonesian translation. There is no need to read both. Rules in `.claude/rules/` load automatically, some of them only when a matching file is opened.

## Stop and ask for a decision

Open a `Need decision` issue, or ask directly, before you:

- add a dependency, a paid service or another programming language;
- change the shape of data that is already stored;
- loosen permissions, encryption or a rule in this repository;
- remove a feature or data;
- pick a direction that is hard to undo and not yet in `docs/en/decisions/README.md`.

Include the options, their effects and one recommendation. Work that does not depend on the decision may continue.

## Done means

- The need in the issue is met, with no changes outside it.
- The checks in `docs/en/testing.md` pass.
- Documents whose content changed are updated in both languages.
