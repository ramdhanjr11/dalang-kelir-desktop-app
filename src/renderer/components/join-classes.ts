export function joinClasses(...names: (string | undefined)[]): string {
  return names.filter(Boolean).join(' ');
}
