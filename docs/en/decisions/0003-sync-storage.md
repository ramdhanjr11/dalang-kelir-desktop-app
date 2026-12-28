# 0003: Sync storage

- **Status:** Proposed
- **Date:** 2026-12-28

## Problem

Data must match on several computers without exposing credentials.

## Options

| Option | Advantages | Disadvantages |
|---|---|---|
| The user's Google Drive | No server, data stays in their own account | Some delay, and no strong locking |
| Cloud database | Faster | One more service |
| Own server | Full control | Updates and backups are your own job |

## Recommendation

Start with Google Drive using the `drive.file` permission:

- Each computer writes only to its own log file. The SQLite file is never placed in Drive.
- Data is encrypted before upload, and the key that opens it is not stored in Drive.
- API keys are included only if the user turns that on. Claude sign-ins and SSH keys are never included.

## Consequences

Because Drive has no strong locking, a project may run on only one computer, and moving it follows the [flow for moving to another computer](../flows.md#6-moving-to-another-computer).
