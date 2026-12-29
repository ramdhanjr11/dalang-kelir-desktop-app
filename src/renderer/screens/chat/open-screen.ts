import { FitAddon } from '@xterm/addon-fit';
import { Terminal, type ITheme } from '@xterm/xterm';
import '@xterm/xterm/css/xterm.css';
import { mirrorStyles } from './mirror-styles';

/** The same colours as the rest of the app. */
function readTheme(style: CSSStyleDeclaration): ITheme {
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    background: '#00000000',
    foreground: read('--text'),
    cursor: read('--attention'),
    cursorAccent: read('--bg'),
    selectionBackground: read('--line-strong'),
    green: read('--go-solid'),
    brightGreen: read('--go-solid'),
    red: read('--danger-solid'),
    brightRed: read('--danger-solid'),
    yellow: read('--attention'),
    brightYellow: read('--attention'),
    magenta: read('--todo'),
    brightMagenta: read('--todo'),
    white: read('--text-soft'),
    brightWhite: read('--text'),
    black: read('--bg'),
    // Behind what the user wrote.
    brightBlack: read('--project-main'),
  };
}

/** Keys that always belong to the app: Search and the projects. The others go to Claude Code. */
const isForApp = ({ ctrlKey, altKey, shiftKey, key }: KeyboardEvent) =>
  ctrlKey && !altKey && !shiftKey && /^[k1-9]$/i.test(key);

/** Leaves pasting to the page, and copies only if something is selected. */
function handleKeys(terminal: Terminal): void {
  terminal.attachCustomKeyEventHandler((event) => {
    if (isForApp(event)) return false;
    if (!event.ctrlKey || event.altKey) return true;
    const key = event.key.toLowerCase();
    if (key === 'v') return false;
    if (key !== 'c' || !terminal.hasSelection()) return true;
    if (event.type === 'keydown') {
      void window.dalang.copyText({ text: terminal.getSelection() });
      terminal.clearSelection();
    }
    event.preventDefault();
    return false;
  });
}

/** Connects the terminal to what the app has of it. */
function follow(terminal: Terminal, projectId: string): () => void {
  let shown: number | undefined;
  const waiting: { text: string; end: number }[] = [];
  const add = (piece: { text: string; end: number }) => {
    if (shown === undefined) waiting.push(piece);
    else if (piece.end > shown) terminal.write(piece.text);
  };
  const stopListening = window.dalang.onTerminal(({ projectId: from, ...piece }) => {
    if (from === projectId) add(piece);
  });
  void window.dalang.readChatTerminal({ projectId }).then((result) => {
    const { text, end } = result.ok ? result.value : { text: '', end: 0 };
    // Old questions of the program to the terminal must not be answered a second time.
    terminal.write(text, () => {
      terminal.onData((typed) => void window.dalang.typeInChatTerminal({ projectId, text: typed }));
    });
    shown = end;
    waiting.splice(0).forEach(add);
  });
  return stopListening;
}

/** Shows Claude Code of a project inside an element. Returns what ends that. */
export function openScreen(place: HTMLElement, projectId: string, label: string): () => void {
  let isWanted = true;
  let end = () => {
    isWanted = false;
  };
  // The terminal measures one letter at the start, so its font must be there by then.
  const { fontSize, fontFamily } = getComputedStyle(place);
  const fonts = ['', 'bold '].map((weight) =>
    document.fonts.load(`${weight}${fontSize} ${fontFamily}`),
  );
  void Promise.allSettled(fonts).then(() => {
    if (isWanted) end = show(place, projectId, label);
  });
  return () => {
    end();
  };
}

function show(place: HTMLElement, projectId: string, label: string): () => void {
  const style = getComputedStyle(place);
  const terminal = new Terminal({
    allowTransparency: true,
    cursorBlink: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    fontFamily: style.fontFamily,
    fontSize: parseFloat(style.fontSize),
    linkHandler: { activate: (_event, url) => void window.dalang.openLink({ url }) },
    theme: readTheme(style),
  });
  const fit = new FitAddon();
  terminal.loadAddon(fit);
  const stopMirroring = mirrorStyles(place);
  terminal.open(place);
  terminal.textarea?.setAttribute('aria-label', label);
  handleKeys(terminal);
  terminal.onResize(({ cols, rows }) => {
    void window.dalang.resizeChatTerminal({ projectId, columns: cols, rows });
  });
  const stopFollowing = follow(terminal, projectId);
  const observer = new ResizeObserver(() => {
    fit.fit();
  });
  observer.observe(place);
  terminal.focus();
  return () => {
    observer.disconnect();
    stopFollowing();
    terminal.dispose();
    stopMirroring();
  };
}
