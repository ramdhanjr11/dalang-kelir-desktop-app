# App flows

The modules are described in [architecture.md](architecture.md).

## 1. From chat to task

```mermaid
flowchart LR
  A["You write to Dalang"] --> B["Dalang sorts the content"]
  B -->|finding or bug| C["Issue"]
  B -->|already approved| D["Todo"]
  E["GitHub or GitLab"] --> C
  F["An agent finds a problem"] --> C
  C -->|you approve| D
  D --> G["Dalang picks an agent"]
```

An issue is not worked on until it becomes a todo. The user can let Dalang move issues itself in Rules, but only local ones.

### In Claude Code instead of the chat

1. The user chooses Open in Claude Code, or types `/terminal`. An answer that is still being written ends, and Claude Code opens in the place of the chat with the same conversation. Without one, it starts a new one.
2. The first time in a folder, Claude Code asks whether to trust it. Only the user answers that.
3. Dalang has the same tools, instructions and limits there. Every message and every tool goes through the app first. When an agent stops, Dalang hears it with the next message of the user.
4. Messages, steps and answers are saved in the chat at once. The chat itself cannot be used until the user goes back to it.
5. Back to the chat ends Claude Code, and the conversation goes on in the chat. Stop all does the same.

Below the terminal, each computer can choose that projects open in Claude Code right away. The cost of talking there is counted with the next answer in the chat. See [decision 0006](decisions/0006-claude-code-in-the-chat.md).

### Issues from other services

1. The user chooses Get issues on the Board. The app reads the 50 newest open issues with every account of the project that may read them.
2. Each issue becomes a card with its number and repository, only once, also when two computers get it. Changes at the service do not reach the card later.
3. Only the user can approve it, because anyone may have written it. Hidden characters and keys are taken out before the card is shown.
4. An agent gets the text as information, apart from what the app says. It cannot give permission.
5. Commenting on or closing the original issue is an action with its own permission. It starts with Ask, and with Deny in projects that were connected before it existed.

## 2. Task status

```mermaid
stateDiagram-v2
  [*] --> issue
  [*] --> todo
  issue --> todo: approved
  todo --> running: started
  running --> todo: paused
  running --> needs_you: needs permission, an answer, or failed
  needs_you --> running: decided, steps remain
  needs_you --> done: approved, all steps finished
  running --> done: finished without a decision
```

- Any other move is rejected. The rule lives only in the `board` module.
- A task waiting for another task cannot start.
- The number of agents running at once follows the limit in Rules.
- Each agent has its own model, role and spending limit in Rules. Dalang picks an agent by its role.
- When an agent reaches its limit, the task moves to Needs you. Only the user can let it go on.
- When the daily limit of a project is reached, nothing new starts there until the next day or until the user raises it.
- Everyone who works in a project at the same time shares what is left of the day. An agent gets its own limit at most, and every free place and Dalang keep a part. What was not needed is free again afterwards.
- Paused and stopped work counts too, as far as Claude Code says what it cost. A request that is already running can go a little over.
- Dalang starts todos, approves issues and retries failed work alone only where Rules says so.

### Changing and removing

- Title and description of an issue or todo can be changed, and it can be removed. While an agent works on it or waits for an answer, neither is possible.
- An agent that goes on with a changed task hears what it says now.
- Removing can be undone from the note that follows it. The task stays in the log, so earlier reports still show it, and an issue of another service is not added a second time.
- A task that waited for a removed one can start. A schedule of a removed task does nothing. A schedule that should start after a removed task asks the user.

### Bringing finished work into the project

1. A finished task keeps its work on its own branch. Its changes have one next step, Add to project.
2. Only the user can press it. Dalang and the agents cannot, but Dalang reminds the user.
3. The app first combines both inside Git, without touching a file. Then the work becomes one step on the branch that is open in the project folder. Nothing is pushed.
4. The copy of the task is removed. Its branch stays.

- Only the work that was on screen is added. If someone went on in the copy, that is saved first and has to be looked at.
- When the project changed the same places, the app names the files and changes nothing. The user asks for a new task, or combines both with the command that is shown.
- Files that the user has not committed are never written over. If they are in the way, nothing is changed.
- The copy stays when a program uses it, or when it has secret files, because Git does not save those.
- A task that waited for another one starts with the work of that one, even if it is not in the project yet. Its changes then show both.

### Projects

- The button next to the name of a project renames it, chooses another folder or archives it. A name can be changed on every computer, the rest only on the computer that runs the project, and only while nobody works in it.
- A new folder needs the same repository as long as unfinished tasks have work in the old one.
- An archived project leaves the left side, and nothing runs in it. Its files, tasks and reports stay. All projects lists it and can bring it back.

## 3. Actions that need permission

```mermaid
sequenceDiagram
  participant W as Agent
  participant B as Broker
  participant U as You
  participant S as Outside service
  W->>B: Ask for an action, such as push
  B->>B: Check the account's permission in this project
  alt deny
    B-->>W: Denied
  else ask
    B->>U: Show the action, target and effect
    U-->>B: Approve or deny
  end
  opt auto or approved
    B->>S: Run it with the key from Vault
    S-->>B: Result
    B-->>W: Result without the key
  end
  B->>B: Log the action and its result
```

- An approval is bound to one request. A push is fixed to one commit and one address.
- Commands and deleting files are never automatic. A command runs with your rights, so read it before you approve.
- What an agent does with an account needs a permission of its own, per account and per project. At first, reading asks nothing, and creating asks every time.
- An account may only be used for the repository that the project had when you allowed it. Allow it again after the project moved.
- While the Vault is locked, everything that needs an account waits for you, also what is automatic. Unlock it, then approve.
- One question per task at a time. If its agent stops, the question is withdrawn.

### Everything that waits for you

- The Inbox lists permissions, questions, ideas and held schedules of every project.
- An agent can suggest answers to its question. You can always use your own words.
- An answer, an idea or a schedule is sent after 8 seconds, or as soon as you give the next answer. Until then you can undo it. If you close the app or stop all agents first, it was not given.
- A permission is decided at once and cannot be undone.

## 4. Changing the model or account

1. The user chooses the model. For another account, they first sign in. The app opens the official sign-in of the Claude Code that comes with it, and never sees the account or its token. A sign-in in the Claude desktop app does not count here.
2. The agent stops, as with a pause. Its files stay.
3. The app writes a handover summary from what it has saved: goal, decisions, changed files and remaining work. This needs no AI, so it works even when the old account has reached its limit.
4. A new session starts with the new account or model and that summary.
5. The task continues. The old history stays readable.

The account never changes by itself when a usage limit is reached.

## 5. Schedules

1. A schedule comes due while the app is open.
2. Dalang checks dependencies, the spending limit and the number of agents.
3. If everything passes, the task starts. If not, it waits and the reason is shown.
4. A schedule missed while the app was closed or the computer slept waits for approval.

Closing the window while agents work asks first: go on in the background, with an icon in the system tray, or stop and close. Schedules only start while the app is open or in the background.

While an agent works or Dalang answers in the chat, the screen stays on and the computer does not go to sleep. This ends a second after the last work of every project, and also when a task waits for the user, after Stop all, when the app closes and after a crash. The app only asks Windows for this and changes no setting. Closing the lid or choosing Sleep still works. Each project has a switch in Rules, on at first and kept per computer, and the bottom left shows for which projects the screen stays on.

While the window is not in front, Windows shows a notification when an agent waits, finishes or fails. What happens within a second becomes one notification. It has the name of the task and the project, never a command, a question or a key. A click opens the task, or the Inbox for several. The icon in the taskbar shows how much waits. Each kind can be switched off in the Inbox, per computer. What another computer did gives no notification here.

- A task can start once, after another task, or on repeat. A repeating schedule adds a new task every time, but only after the last one is done.
- A schedule that waits for a free place, a limit or another task starts by itself when it can. After Stop all it needs approval.

## 6. Moving to another computer

```mermaid
flowchart TD
  A{"Can the source computer be used?"}
  A -->|yes| B["Prepare to move: stop Dalang and the agents"]
  B --> C["Push the work of each task to its own branch"]
  C --> D["Release the project and sync"]
  A -->|no| E["Warn: code that was not pushed stays behind"]
  D --> F["Continue here: choose the folder on the target computer"]
  E --> F
  F --> G["Fetch the work"]
  G --> H["The target computer takes the project"]
```

- If the push fails, nothing has moved. The user's own changes are never committed or pushed. The app says that they stay behind.
- After the release, the project runs nowhere until a computer takes it.
- Before it is taken, the app shows whether Claude Code is signed in there and which accounts have no key there.
- A session of an agent is a file on the old computer. On the new one, agents and Dalang start with a handover summary.
- If work was left behind, it is kept on a `dalang-kept/` branch when the project comes back.

A project runs on one computer. Once another computer is connected, agents only start if the last sync was at most 10 minutes ago. A source computer that comes back online therefore reads the sync first, and ends its agents if the project was taken.

## 7. Daily report

1. Take the day's events from the log.
2. Group them into done, in progress, waiting and next.
3. Show that as a simple list. It needs no sign-in and costs nothing.
4. When the user chooses Write with Dalang, Claude writes the complete text of each project: done, in progress and next.
5. The user changes the text and copies it. It is never sent automatically.

- Own work can be added and lines can be left out, for one day at a time. Both are saved.
- A task that was worked on and then paused counts as in progress on that day.
- Every task is explained in at most two lines. An agent writes them when it finishes: what it did and what the result is. Unfinished work shows its steps, and waiting work shows what it waits for.
- For the complete text, Claude gets only what was saved about that project and day. It has no files and no other tool. A text with the number of an issue or pull request that is not in the saved data is refused.
- Writing uses the model of Dalang and counts towards the daily limit of the project. One text costs at most $0.50.
- The text is kept per day and language. Changes are saved when the user leaves the field. Writing again and going back to the simple list can be undone.

## 8. Encrypted backup

1. The user chooses a password of at least 12 characters and where to save the file.
2. The file holds the name, folder, rules, permissions and repeating schedules of every project. It never holds Boards, chats, servers, SSH keys or Claude sign-ins.
3. Accounts with their API keys are left out, unless the user includes them. The Vault has to be unlocked for that.
4. On import, the app shows what would change before anything does, also for each account.
5. An import adds new projects. If the user chooses so, it also replaces the settings of projects that are already here. It never removes a project.
6. Keys are imported only if the user chooses so. New accounts are added, and accounts without a key here get theirs. A key that is already here is only replaced together with the settings. No project may use a new account until the user allows it.

- The key comes from the password with scrypt. The content is encrypted with AES-256-GCM, so a changed file is refused.
- A project whose folder is not on this computer is left out until the user chooses another folder.

## 9. Keys in the Vault

1. The user chooses a master password of at least 12 characters. It is never saved.
2. After each start of the app, the Vault is locked. The user unlocks it once.
3. Only the app opens a key, right before it is used. Neither an agent nor the window ever gets it.
4. The user can lock the Vault at any moment. It also locks when the app closes.

- Without the password, the only way on is to start over. This deletes all stored keys. The accounts and their permissions stay, and each needs its key again.
- A file that cannot be read is kept until the user chooses to start over.

### Connecting an account

1. The user pastes a token. The app asks the service whose it is, and then stores it in the Vault. The token never enters the event log.
2. No project may use a new account. The user allows it per project.
3. A key can be replaced, but only with one of the same account. Permissions stay.
4. Before an account is disconnected, the app shows which projects lose access. Its key is deleted from this computer. The token itself stays valid until the user deletes it at the service.

| Service | What agents can ask for |
| --- | --- |
| GitHub, and GitLab also at an own address | Read, create and change issues, open a pull request or merge request |
| Another service, such as Unity, Bitbucket or hosting | One request at a time to its address, for reading or for changing |

- Another service gets a name, an `https` address and a token, or an ID with a secret. The app cannot check such a key by itself, so a wrong one is only noticed when it is used.
- The user sees the method, the whole address and the content of a request before it is sent. The key is never shown.
- Requests that can change something are never automatic. Reading can be, if the user chooses so.
- A key is only sent to the address of its own account, and never follows to another one.

### Connecting a server

1. The user gives the address, port and username of a server, and chooses a key file or the keys that already work on this computer.
2. The app reads the fingerprint of the server without signing in. The user compares it and confirms it. Only then does the app sign in.
3. The user allows the server per project, for one folder. It can never be the whole server.
4. An agent asks to read a file or folder there, or to run one command. The user sees the exact command.

- Reading stays inside the folder, also when a link in it leads elsewhere. The user can set it to Auto.
- Every other command can never be Auto, so deleting and `sudo` always ask. It starts in the folder, but reaches everything that the account on the server can. A limited account on the server is therefore the real border.
- If the server shows another fingerprint later, nothing is sent and the agent is told so.
- The SSH key stays where it is. The Vault only knows the confirmed server and the place of the key file. Neither is synced, so each computer confirms a server itself.
- The app uses the `ssh` of the computer without the user's own settings for it. A key with a password only works through the SSH agent of the computer.

To make a limited account on the server, for example with Linux:

1. Create a user without administrator rights: `sudo adduser dalang`.
2. Give it only the folder of the project: `sudo chown -R dalang /srv/store`.
3. Add your public key to `/home/dalang/.ssh/authorized_keys`.
4. Read the fingerprint on the server: `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.

## 10. Connecting computers

1. On the first computer, the user pastes the client secret of the Google app and signs in to Google in the browser. The app makes a random key for the data.
2. The user copies the recovery key into a password manager.
3. On another computer, the user pastes the recovery key and signs in to the same Google account.
4. Nothing is saved on a computer until the sign-in and the key are both right.

- Google Drive holds one file to check the key, one encrypted file per computer and the encrypted logs. Google sees how many computers and events there are, but not what is in them.
- When a computer is removed, everything is encrypted with a new key. The others show that they need the new recovery key.
- Removing a computer cannot delete what it already has. If it was stolen, the user also ends its access in the Google account.
- Disconnecting deletes the key from this computer only. The data in Drive stays.

## 11. Syncing data

1. Every 30 seconds, and when the Computers screen opens, the app reads what is new from the other computers. The Vault must be unlocked.
2. It adds those events to its own log and builds every view again in the order in which things happened.
3. Then it uploads its own new events. A computer only writes its own log. The one exception is a new key, for which one computer encrypts all logs again.

- Projects, chats, Boards, rules, permissions, schedules, reports and the names of accounts are synced. Code and sign-ins are not.
- API keys of accounts stay on the computer where they were added, until the user switches on sharing on both computers. A key is only added where it is missing, so a replaced key must be replaced on every computer.
- Disconnecting an account deletes its key on every connected computer.
- The agents of a project run on only one computer, see [Moving to another computer](#6-moving-to-another-computer). The others follow it, and can add, sort and approve tasks. Talking to Dalang, starting agents and answering their questions happens on that computer.
- When the same priority, rules or permission was changed on two computers before they knew of each other, the later change counts. The user sees a note until it is checked.
- A task that has moved on is not moved back by an older change.
- If another computer has a newer app, its unknown events wait until this one is updated.
