export const REMOVED = '[secret removed]';

const secretPatterns = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\bgh[a-z]_[A-Za-z0-9]{20,}/g,
  /\bgithub_pat_\w{20,}/g,
  /\bgl[a-z]{2,6}-[\w-]{20,}/g,
  /\bsk-[\w-]{20,}/g,
  /\bxox[a-z]-[\w-]{10,}/g,
  /\bAKIA[A-Z0-9]{16}\b/g,
  /\bAIza[\w-]{30,}/g,
  /\beyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}/g,
  /(?<=:\/\/[^\s/:@]*:)[^\s/@]+(?=@)/g,
];

/** The last safety net, for example when a key is pasted into the chat. */
export function removeSecrets(text: string): string {
  return secretPatterns.reduce((result, pattern) => result.replace(pattern, REMOVED), text);
}

export function removeSecretsFrom(value: unknown): unknown {
  if (typeof value === 'string') return removeSecrets(value);
  if (Array.isArray(value)) return value.map(removeSecretsFrom);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [key, removeSecretsFrom(inner)]),
  );
}
