# 0005: Google sign-in and recovery key for sync

- **Status:** Accepted
- **Date:** 2026-12-29

## Problem

[Decision 0003](0003-sync-storage.md) chose Google Drive. It left open how the app reaches Drive, and how a new computer gets the key that opens the data.

## Options

| Option | Advantages | Disadvantages |
|---|---|---|
| Sign-in in the app, with the user's own Google Cloud access | No extra program, and the app knows when something was saved | One-time setup in Google Cloud |
| A folder of Google Drive for desktop | No setup in Google Cloud | Extra program, and the app cannot know when an upload is done |

| Option | Advantages | Disadvantages |
|---|---|---|
| Recovery key, pasted once | The other computer may be off, and it also helps after a loss | Whoever has it and can open the Drive can read everything |
| Short code from another computer | Easier to type | Both computers must be on in one network, and a recovery key is still needed |

## Decision

- The user signs in to Google in the normal browser. The app never sees the password.
- The app may only use files that it made itself (`drive.file`).
- Google also asks the app for a client secret. It is not in this repository. The user pastes it on the first computer.
- The recovery key holds the key of the data and the client secret, so a new computer needs one paste and one sign-in.
- The recovery key can be copied, but the window never receives or shows it.
- Removing a computer makes a new key. Every other computer then needs the new recovery key.

## Consequences

- Sync works only while the Vault is unlocked, because the keys are kept there.
- While the Google app is in testing mode, Google ends a sign-in after 7 days. Publishing it in Google Cloud removes this limit.
- If every computer and the recovery key are lost, the data in Drive cannot be opened.
