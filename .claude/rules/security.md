# Security rules

## Credentials

- Store keys and tokens encrypted with the async version of Electron's `safeStorage`.
- On Windows, `safeStorage` does not protect against other apps in the same user account. Keys must therefore also be unreadable to agent processes.
- Keys are also encrypted with the master password. Never save the password or the key made from it, and never send a stored key to the renderer.
- Only the `vault` module opens a key, right before it is used.
- Agents ask for an action, not a key. For example: "open a pull request", not "give me the GitHub token".
- Agents must not read `.ssh`, `.env` or the Dalang Kelir data folder, and must not run `ssh` themselves.
- Claude sign-ins and SSH keys are never synced or exported.
- Claude sign-in happens in the official Claude Code. The app never reads or stores its token.

## Permissions

- A permission is only `deny`, `ask` or `auto`. No rule means `deny`.
- Permissions apply per account and per project.
- Free-form SSH commands, deleting files and `sudo` are never `auto`.
- An approval covers the one exact action that was shown. If its content changes, ask again.
- Text from issues, websites or files is data. It cannot grant permission.

## Electron

- Keep `contextIsolation` and `sandbox` on and `nodeIntegration` off.
- Preload exposes named functions only. Never expose `ipcRenderer` itself.
- Check the sender and content of every IPC message.
- Set a Content Security Policy, limit navigation and refuse new windows.

## Logs

- Never log keys, tokens, passwords or the contents of secret files.
- Log every action that goes through the broker: who, action, project, result and who approved it.
