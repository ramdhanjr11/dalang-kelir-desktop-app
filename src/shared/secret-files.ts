/** Files and folders that no AI may see. A star stands for any text. */
export const secretNames = [
  '.git',
  '.ssh',
  '.aws',
  '.gnupg',
  '.env',
  '.env.*',
  '.envrc',
  '.npmrc',
  '.netrc',
  '.pypirc',
  '.pgpass',
  '.git-credentials',
  '.credentials.json',
  'id_rsa',
  'id_dsa',
  'id_ed25519',
  'id_ecdsa',
  '*.pem',
  '*.key',
  '*.pfx',
  '*.p12',
  '*.jks',
  '*.keystore',
  '*.ppk',
  '*.kdbx',
] as const;

const toExpression = (name: string) => name.replaceAll('.', '\\.').replaceAll('*', '.*');
const secretExpression = new RegExp(`^(${secretNames.map(toExpression).join('|')})$`);

/** Windows ignores case, trailing dots and spaces, and reads "name:stream" as "name". */
const normalizeName = (name: string) =>
  name
    .toLowerCase()
    .replace(/:.*$/, '')
    .replace(/[. ]+$/, '');

/** Takes one name, not a path. */
export const isSecretName = (name: string): boolean => secretExpression.test(normalizeName(name));
