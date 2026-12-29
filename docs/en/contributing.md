# Working in this repository

## In short

1. Start from a clear issue.
2. Create a branch from `development`.
3. Work on one goal, then test it.
4. Open a pull request to `development` and review it yourself first.
5. The repository owner approves, then the pull request is squash-merged and its issue is closed.
6. When a stage is finished, `development` is released to `main` with a version tag.

| Branch | Holds | Changed by |
|---|---|---|
| `main` | Released versions only. Locked | A release or hotfix pull request |
| `development` | Finished work for the next release. Must always work | Pull requests from work branches |
| `feat/…`, `fix/…`, `docs/…` | One piece of work | Direct commits |

Run this once per clone, so Git rejects direct pushes to `main`:

```sh
git config core.hooksPath .githooks
```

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

## Releases and versions

Versions follow [Semantic Versioning](https://semver.org/). Each finished stage (milestone) is one minor version: stage 1 is `v0.1.0`, stage 2 is `v0.2.0`. Fixes in between raise the last number, for example `v0.1.1`. The repository owner decides when the app is ready for `v1.0.0`.

A release is ready when:

- every issue in its milestone is closed, and no `bug` issue is open for it
- all checks pass on `development`
- the repository owner has approved the release

Steps:

1. Raise the version in `package.json` through a pull request to `development`.
2. Open a pull request from `development` to `main`, titled `release: v0.1.0`.
3. Merge it with a **merge commit**, not squash, so both branches keep the same history.
4. Tag that commit on `main` with an annotated tag, then push the tag:

   ```sh
   git tag -a v0.1.0 -m "v0.1.0"
   git push origin v0.1.0
   ```

5. Create a GitHub release from the tag, with notes on what is new and what was fixed.

A published tag is never moved or reused. A mistake gets a new version.

**Urgent fix to a released version:** branch `hotfix/…` from `main`, open a pull request to `main`, tag the next patch version, then merge `main` back into `development`.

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
