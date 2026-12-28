const secretNames = /^(\.git|\.ssh|\.env(\..*)?|\.npmrc|\.netrc|id_(rsa|ed25519|ecdsa)|.*\.pem)$/;

/** Windows ignores case, trailing dots and spaces, and reads "name:stream" as "name". */
const normalizeName = (name: string) =>
  name
    .toLowerCase()
    .replace(/:.*$/, '')
    .replace(/[. ]+$/, '');

/** Files and folders that no AI may see. Takes one name, not a path. */
export const isSecretName = (name: string): boolean => secretNames.test(normalizeName(name));
