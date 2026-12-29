# Dalang Kelir design system

Style: calm, dark glassmorphism. Components are custom, with no UI framework. See the [list of screens](screens.md) for finished examples.

Token values live only in [design/tokens.css](../../design/tokens.css). This document explains how to use them. If the two disagree, `tokens.css` is right.

## Principles

1. **Read, decide, move on.** Anything that needs the user is always at the top.
2. **Glass holds content, content stays clear.** Two layers of glass at most, and code sits on a nearly solid background.
3. **Colour has meaning.** Never use a status colour as decoration.
4. **Brief first.** Details appear when opened.

## Colour

| Meaning | Token | Example |
|---|---|---|
| Waiting for a decision | `--ask*`, `--attention` | Approve push, Ask permission |
| Start, allow, running | `--go*` | Start now, Auto permission |
| Delete, revoke, deny, stop | `--danger*` | Remove, Stop all, Deny permission |
| Main action | `--action` | Send, Connect an account |
| Ordinary action | `--fill` | Cancel, Pause |
| Main and supporting text | `--text`, `--text-soft` | Titles, descriptions |
| Column icons | `--issues`, `--todo`, `--go-solid` | Issues, Todo, In progress |
| Project background | `--project-main`, `--project-second` | Gunungan behind the screen |
| Agent mark | `--agent` | The initial on a running task |
| Bars in a chart | `--chart` | Cost per day |

- One area has only one white main button.
- Text contrast is at least 4.5:1.
- Each project has its own gunungan colour in the background, so you always know where you are. The pairs are in `design/tokens.css` and repeat after six projects.

## Logo

The logo is a gunungan with the tree of life. The trunk is Dalang, and the branches are the agents. The files are in `design/logo/`, and the app icon is in `build/`.

| Where | Drawing |
|---|---|
| App icon from 64 px | `build/icon.svg`, the full tree |
| App icon at 48 px | `icon-48.svg`, three branches |
| App icon at 32 px and smaller | `icon-small.svg`, the simple shape |
| Inside the app, up to 32 px | The `Logo` component, the simple shape without the square |
| With the name, on dark and on light | `mark.svg` with a white name, `mark-on-light.svg` with a dark name |
| One colour | `mark-black.svg` or `mark-white.svg` |

- The logo is yellow without anything waiting for the user. It is the only thing that may be.
- Do not turn it, stretch it or give it another colour.
- `build/icon.ico` has all sizes from 16 to 256 px. Make it again when a drawing changes.

## Layout

The workspace has three parts:

| Part | Holds |
|---|---|
| Left | Search, Inbox, Usage, Daily report, Vault, and the projects with their agents |
| Middle | The chat with Dalang, Claude Code in its place, or the open screen |
| Right | The work: Board, Agent and Changes |

- The right part can be hidden. The chat is always enough to go on.
- Each part scrolls by itself, and the message field stays in view. A part that scrolls has `position: relative`, or hidden labels inside it make the whole page longer.
- Text from outside, such as a title or a file name, can be one very long word. Let it break with `overflow-wrap: anywhere`.
- A chart uses one colour, `--chart`, shows its values on hover and with the arrow keys, and can also be read as a table.

## Type

Plus Jakarta Sans for all text and JetBrains Mono for code, commands and addresses. In the app, fonts are bundled locally.

| Used for | Size | Weight |
|---|---|---|
| Screen title | 24 px, `--font-title` | 700 |
| Dialog title | 18 px, `--font-heading` | 700 |
| Panel title | 15 px, `--font-panel` | 600 |
| Body | 14 px, `--font-body`, line height 1.5 | 400 |
| Supporting text | 13 px, `--font-support` | 400 |
| Smallest text | 12 px, `--font-small` | 400 |

## Components

| Component | Rule |
|---|---|
| **GlassPanel** | `--glass`, `--blur`, `--line` border, `--r-panel` radius. The main container on a screen |
| **Card** | `--card`, `--r-card` radius, no extra blur |
| **Button** | Variants `primary`, `normal`, `go`, `ask`, `danger`. `--control` tall, 34 px |
| **Logo** | The simple shape of the logo, for small sizes. `Gunungan` is only for the background |
| **IconButton** | `--control-icon`, 32 x 32 px, the smallest click area, and always has an `aria-label` |
| **Segmented** | 2–4 options that replace each other. Use Select for more |
| **PermissionSwitch** | Deny, Ask, Auto. Risky actions only offer Deny and Ask |
| **Select** | The arrow sits 11 px from the right edge |
| **TextField** | The label is always visible. The error below it says how to fix the problem. Only the message field of the chat hides its label, because its placeholder says the same |
| **PasswordField** | For every password and key. Hidden at first and after sending, with an eye button that shows what is typed |
| **FinishedTasks** | Folded below the columns of the full Board. The newest first, each opens its work |
| **ClaudeSignIn** | Opens the official sign-in of Claude Code. Shown wherever a missing sign-in is the problem |
| **FolderField** | Shows the chosen folder. It can only be picked, never typed |
| **NewPasswordForm** | For a password that cannot be recovered. It is typed twice, and the text below says where to keep it |
| **Checkbox** | 22 px, and the whole row is clickable |
| **Dialog** | Solid `--sheet` over `--scrim`. Esc and a click beside it close it. With typed text, a click does nothing and Esc or Cancel ask first, focus moves in when it opens and returns when it closes |
| **CloseButton** | Closes the dialog it is in, with that same question. Use it for Cancel and Close |
| **ErrorBoundary** | Takes the place of a part that failed, with Try again. The rest of the app stays |
| **ConfirmDelete** | Dialog that says what is lost before something is deleted for good. The red button names the action |
| **DecisionBanner** | Amber, above the content. Shows the action, target, effect and exact command |
| **TaskCard** | Title, priority and source. While running, also the steps and the agent's name |
| **StepProgress** | Real steps, such as "3 of 5 steps". Never an estimated percentage |
| **SourceTag** | `GitHub #112`, `GitLab #42` or `Local` |
| **CountBadge** | An amber number, only for items waiting for the user |
| **ProjectList** | At most 3 pinned projects with their working agents, the rest in a searchable list |
| **AnswerFields** | Answers a question with a suggested answer or in your own words. Used on the Board, next to the chat and in the Inbox |
| **KindTag** | What an item in the Inbox is. Amber when an agent waits for it |
| **DayChart** | A bar for every day, with an optional limit line. One stop for Tab, then the arrow keys, Home and End |
| **SearchDialog** | Ctrl+K: every project, screen and action, found by name. Focus stays in the field while the arrow keys choose |
| **OptionList** | A list whose items are chosen with the arrow keys while the focus stays in the field. Used by Search and by the commands that `/` opens in the chat. `useOptions` handles the keys |
| **Keys** | A shortcut next to its action. All shortcuts are given out in `shortcuts.ts` |
| **StatusNote** | One message in the bottom right corner of the window, never over the chat, with an icon and colour for done, problem or needs you. Show it with `useReport` or `useNote`. Only done goes away by itself, after 6 seconds, or 12 if it has Undo. Something that can be undone does not ask first. At most three are stacked |
| **SidePanel** | The work next to the chat: Board, Agent, Changes. Keeps its width while it moves in or out, and has no focus while hidden |
| **Markdown** | Text of an AI with its formatting. HTML stays text, images are not loaded, and links show their address and open in the normal browser |

Need a new component? Make sure no combination of the above is enough, then add it to this table in the same pull request.

## Movement

Movement shows what changed. It is short, soft and never in the way.

| Token | Used for |
|---|---|
| `--motion-fast` | A reaction, such as hovering or pressing a button |
| `--motion` | Something small that appears, leaves or changes |
| `--motion-slow` | Something that travels, such as a card or step progress |

- Every movement uses these tokens and `--ease`. They become 0 with `prefers-reduced-motion`, which switches all movement off.
- The action, the text and the keyboard focus change at once. Movement only follows.
- Items that change place get `data-glide` with their ID inside a container with `useGlide`. Items that disappear use `useLeaveSoftly`.
- Move only `transform` and `opacity`, so it stays smooth. No loops, bounces or movement as decoration.
- The splash screen is the one exception. It welcomes the user for about a second when the app opens, never blocks a click or key, and does not come back after a crash. It is in `index.html` and `app/splash.css`, so it is seen before the app has loaded.

## Wording

- The UI is in English first, with a complete Indonesian translation. Both languages use the same text keys.
- Buttons use a clear verb: "Approve push", not "OK".
- Confirmations state the effect, such as which projects lose access.
- Empty screens explain the next step.

## Accessibility and size

- Every action works from the keyboard, and focus is clearly visible.
- Status is never shown by colour alone.
- Respect the system settings `prefers-reduced-motion` and `prefers-reduced-transparency`.
- The base design is 1280 x 940 px. The minimum window width is 980 px.
- A delete action that doesn't ask for confirmation must be undoable.
