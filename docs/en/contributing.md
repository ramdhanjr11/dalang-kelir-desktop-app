# Working in this repository

## In short

1. Start from a clear issue.
2. Create a branch from `main`.
3. Work on one goal, then test it.
4. Open a pull request and review it yourself first.
5. The repository owner approves, then the pull request is squash-merged.

`main` must always work. After the initial content of this repository, every change goes through a pull request.

## Issues

| Kind | Use it when |
|---|---|
| **Bug** | Something does not work as it should |
| **Task** | There is a feature or piece of work to build |
| **Need decision** | Work is blocked until the repository owner chooses |

An issue is ready when its goal and definition of done are clear and it isn't waiting for a decision. Split work that needs more than one pull request into several issues.

Never write keys, tokens or personal data in an issue. Discuss unfixed security problems directly with the repository owner.

## Branches and commits

- Branches: `feat/daily-report`, `fix/duplicate-email`, `docs/testing-guide`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) in English, for example `feat(board): block tasks with open dependencies`.
- One commit holds one change that makes sense by itself.

## Pull requests

- One pull request, one goal. Aim for under 400 changed lines, not counting generated files.
- Keep refactoring separate from behaviour changes.
- Fill in the template: what, why, how to test and the risk.
- UI changes include images in English and Indonesian.
- State plainly which checks were not run.
- Claude may open a pull request, but does not merge it without approval.

## What a review checks

1. Does it meet the need in the issue?
2. Is there a simpler way?
3. Is any rule written twice?
4. Are permissions and credentials still safe?
5. Would the tests fail if the behaviour broke?

## Documentation

- Documents live in `docs/en/` and `docs/id/` with the same file names and structure. Change both in one pull request.
- If they disagree, the English version applies.
- `CLAUDE.md`, `.claude/rules/` and the GitHub templates are in English only, so no rule is written twice.

## Need a decision

When to stop is described in [CLAUDE.md](../../CLAUDE.md#stop-and-ask-for-a-decision). How to record the result is in [decisions/README.md](decisions/README.md#how-decisions-are-made).
