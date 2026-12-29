import { z } from 'zod';

/** Nothing here can start with a dash, because these become parts of a command. */
export const serverSchema = z.object({
  host: z
    .string()
    .trim()
    .toLowerCase()
    .max(253)
    .regex(/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/),
  port: z.int().min(1).max(65_535),
  user: z
    .string()
    .trim()
    .max(64)
    .regex(/^\w[\w.-]*$/),
});
export type Server = z.infer<typeof serverSchema>;

/**
 * How this computer reaches a server. The SSH key itself stays where it is: only the place of its
 * file is known, and without one the keys that the user already uses are tried.
 */
export const serverKeySchema = z.object({
  /** What the server showed and the user confirmed, such as `ssh-ed25519 AAAA…`. */
  hostKey: z.string().regex(/^(?:ssh-ed25519|ecdsa-sha2-nistp\d{3}|ssh-rsa) [\w+/=]{40,2000}$/),
  keyFile: z.string().min(1).max(1_000).optional(),
});
export type ServerKey = z.infer<typeof serverKeySchema>;

/** The one folder on a server that a project may use. Never all of the server. */
export const serverFolderSchema = z
  .string()
  .trim()
  .max(300)
  .regex(/^(?:\/[^/\p{Cc}\p{Cf}]+)+\/?$/u)
  .refine((path) => !path.split('/').some((name) => name === '.' || name === '..'))
  .transform((path) => path.replace(/\/$/, ''));

export const writeServerAddress = ({ user, host, port }: Server): string =>
  `ssh://${user}@${host}:${String(port)}`;

export function readServerAddress(address: string): Server {
  const { hostname, username, port } = new URL(address);
  return serverSchema.parse({ host: hostname, user: username, port: Number(port) });
}
