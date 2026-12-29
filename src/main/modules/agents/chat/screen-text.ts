import type { TerminalScreen } from '../../../../shared/terminal';

const KEPT = 400_000;

/** The newest output of a terminal, so a page that opens later can show it again. */
export class ScreenText {
  #text = '';
  #end = 0;

  /** Returns the position after the new text. */
  add(text: string): number {
    this.#end += text.length;
    this.#text = (this.#text + text).slice(-KEPT);
    return this.#end;
  }

  read(): TerminalScreen {
    return { text: this.#text, end: this.#end };
  }
}
