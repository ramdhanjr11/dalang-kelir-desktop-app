# 0004: Master password for stored keys

- **Status:** Accepted
- **Date:** 2026-12-29

## Problem

On Windows, encryption by the operating system does not protect against other programs of the same user. A command that the user approves, such as `npm test`, runs code written by an agent with the rights of the user. That code could read a stored key.

## Options

| Option | Advantages | Disadvantages |
|---|---|---|
| Master password | Works for every project, no extra program | Typed each time the app starts. If it is lost, accounts must be connected again |
| Commands run in Docker | Protects keys and all other files | Docker must be running, and it does not suit Unity |
| Accept the risk | Most convenient | Keys can be read, and the security rules must be loosened |

## Decision

Use a master password:

- Keys are encrypted with a key made from the password, and then with the operating system. The password is never saved.
- The user unlocks the keys once each time the app starts, and can lock them at any moment.
- The password has at least 12 characters, because a copied file can be guessed at without limit.
- Running commands in Docker can be added later as a choice per project.

## Consequences

- Work that needs an account waits until the keys are unlocked, also when it is scheduled.
- Without the password, the only way on is to delete the stored keys and connect the accounts again.
- While the keys are unlocked, a program that can read the memory of other programs could still take one.
