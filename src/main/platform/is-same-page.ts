/** True for a reload of the current page, which live reload needs. */
export function isSamePage(target: string, current: string): boolean {
  if (!URL.canParse(target) || !URL.canParse(current)) return false;
  const next = new URL(target);
  const now = new URL(current);
  return next.protocol === now.protocol && next.host === now.host && next.pathname === now.pathname;
}
