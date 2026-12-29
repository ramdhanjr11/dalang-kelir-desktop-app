const address =
  /^(?:https?:\/\/(?:[^@/]+@)?|git@|ssh:\/\/(?:git@)?)github\.com[:/]([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/i;

/** Gives `owner/name` for the address of a repository on GitHub. */
export function findRepository(remote: string): string | undefined {
  const [, owner, name] = address.exec(remote.trim()) ?? [];
  if (!owner || !name || /^\.+$/.test(name)) return undefined;
  return `${owner}/${name}`;
}
