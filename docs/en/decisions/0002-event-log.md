# 0002: An event log as the source of data

- **Status:** Proposed
- **Date:** 2026-12-28

## Problem

Account handovers, recovery after a crash, daily reports and sync all need a history that can be trusted.

## Options

| Option | Advantages | Disadvantages |
|---|---|---|
| Event log in SQLite | Complete history, and the basis for sync is already there | Views have to be built from the log |
| Ordinary tables only | Simpler at first | History and sync are hard to add later |

## Recommendation

An event log for what matters: messages, tasks, permissions and costs. Simple settings may still use ordinary tables, with their changes logged too.

## Consequences

Events need a version number, because old events must stay readable.
