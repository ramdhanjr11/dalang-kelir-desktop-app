const forms = [
  /^(?:https?|ssh):\/\/(?:[^@/]+@)?([^:/]+)(?::\d+)?\/(.+)$/i,
  /^[\w-]+@([^:/]+):(.+)$/,
];

/** Gives `owner/name` for the address of a repository, if it is at this service. */
export function findRepository(remote: string, address: string): string | undefined {
  const { hostname } = new URL(address);
  const [, host, path] = forms.map((form) => form.exec(remote.trim())).find(Boolean) ?? [];
  if (host?.toLowerCase() !== hostname || !path) return undefined;
  const parts = path
    .replace(/\/$/, '')
    .replace(/\.git$/i, '')
    .split('/');
  const isRight = parts.every((part) => /^[\w.-]+$/.test(part) && !/^\.+$/.test(part));
  // GitLab has groups inside groups.
  const hasLength = hostname === 'github.com' ? parts.length === 2 : parts.length >= 2;
  return isRight && hasLength ? parts.join('/') : undefined;
}
