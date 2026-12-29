/**
 * The page refuses styles that a script writes into it. The terminal needs them for its colours,
 * so they go through the one way that needs no looser Content Security Policy.
 */
export function mirrorStyles(root: HTMLElement): () => void {
  const sheets = new Map<HTMLStyleElement, CSSStyleSheet>();
  const others = () => {
    const mine = new Set(sheets.values());
    return document.adoptedStyleSheets.filter((sheet) => !mine.has(sheet));
  };
  const update = () => {
    const rest = others();
    root.querySelectorAll('style').forEach((element) => {
      const sheet = sheets.get(element) ?? new CSSStyleSheet();
      sheet.replaceSync(element.textContent);
      sheets.set(element, sheet);
    });
    document.adoptedStyleSheets = [...rest, ...sheets.values()];
  };
  const observer = new MutationObserver((changes) => {
    const isStyle = ({ target, addedNodes }: MutationRecord) =>
      target instanceof HTMLStyleElement ||
      [...addedNodes].some((node) => node instanceof HTMLStyleElement);
    if (changes.some(isStyle)) update();
  });
  observer.observe(root, { childList: true, subtree: true });
  update();
  return () => {
    observer.disconnect();
    document.adoptedStyleSheets = others();
  };
}
