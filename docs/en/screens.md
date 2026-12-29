# UI screens

Interactive prototypes with sample data. They are a reference for look and behaviour, not code to copy into the app.

| Screen | Open | Image |
|---|---|---|
| Workspace: chat, Board and agents | [Kerja](../../design/ui/Kerja.dc.html) | [workspace.png](../../design/screens/workspace.png) |
| Inbox | [Inbox](../../design/ui/Inbox.dc.html) | [inbox.png](../../design/screens/inbox.png) |
| Usage | [Pemakaian](../../design/ui/Pemakaian.dc.html) | [usage.png](../../design/screens/usage.png) |
| Chat and Board, before the workspace | [Main](../../design/ui/Main.dc.html) | [board.png](../../design/screens/board.png) |
| Agent detail | [Wayang](../../design/ui/Wayang.dc.html) | [agent-detail.png](../../design/screens/agent-detail.png) |
| Vault | [Kotak](../../design/ui/Kotak.dc.html) | [vault.png](../../design/screens/vault.png) |
| Rules and schedule | [Aturan](../../design/ui/Aturan.dc.html) | [rules-schedule.png](../../design/screens/rules-schedule.png) |
| Computers and sync | [Komputer](../../design/ui/Komputer.dc.html) | [computers.png](../../design/screens/computers.png) |
| Daily report | [Laporan](../../design/ui/Laporan.dc.html) | [daily-report.png](../../design/screens/daily-report.png) |

## How to open them

Clone this repository, then open `design/ui/Kerja.dc.html` in a browser. An internet connection is needed to load React and the fonts. `support.js` only displays the prototypes locally and is not used in the app.

## Limits of the prototypes

- Each screen keeps its own data and resets when reloaded.
- No account, agent or server is really connected.
- Shortcuts such as Ctrl+K are only shown, not connected.
- The older screens still have the tabs at the top. They move to the new frame when the workspace is built.
- There is no phone design.

## Changing the design

Change the screen in `design/ui/`, update its image in `design/screens/`, and adjust [design.md](design.md) if a component rule changes. Do all of it in one pull request.
