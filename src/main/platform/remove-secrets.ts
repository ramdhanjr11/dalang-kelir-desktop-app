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
];
const addressPassword = /(?<=:\/\/[^\s/:@]*:)[^\s/@]+(?=@)/g;

const dottedText = /(?<![\w-])[\w-]+(?:\.[\w-]+)+/g;
const LEAST = 10;

/**
 * A web token has three parts with dots between them, and the first one starts with `eyJ`. One
 * pattern for all of it would read the same text again and again when there are many `eyJ`.
 */
function removeWebTokens(dotted: string): string {
  const parts = dotted.split('.');
  const kept: string[] = [];
  let at = 0;
  while (at < parts.length) {
    const [first = '', second = '', third = ''] = parts.slice(at, at + 3);
    const start = first.search(/\beyJ[\w-]{10}/);
    const isToken = start !== -1 && second.length >= LEAST && third.length >= LEAST;
    kept.push(isToken ? first.slice(0, start) + REMOVED : first);
    at += isToken ? 3 : 1;
  }
  return kept.join('.');
}

/** The last safety net, for example when a key is pasted into the chat. */
export function removeSecrets(text: string): string {
  return secretPatterns
    .reduce((result, pattern) => result.replace(pattern, REMOVED), text)
    .replace(dottedText, removeWebTokens)
    .replace(addressPassword, REMOVED);
}

export function removeSecretsFrom(value: unknown): unknown {
  if (typeof value === 'string') return removeSecrets(value);
  if (Array.isArray(value)) return value.map(removeSecretsFrom);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [key, removeSecretsFrom(inner)]),
  );
}
