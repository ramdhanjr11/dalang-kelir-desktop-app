import { z } from 'zod';
import { isSecretName } from './secret-files';

export const FILES_PER_MESSAGE = 5;
/** In bytes. Claude refuses larger pictures, and a refused one would block the conversation. */
export const IMAGE_LIMIT = 3_500_000;
/** In bytes. More would fill what Dalang can remember. */
export const TEXT_LIMIT = 200_000;

export const imageTypeSchema = z.enum(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

const name = z
  .string()
  .min(1)
  .max(255)
  .refine((value) => !isSecretName(value));

/** A file that goes to Dalang with a message. Only its name is stored. */
export const messageFileSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('image'),
    name,
    type: imageTypeSchema,
    /** The picture in base64. */
    data: z.base64().max(Math.ceil(IMAGE_LIMIT / 3) * 4),
  }),
  z.object({ kind: z.literal('text'), name, text: z.string().max(TEXT_LIMIT) }),
]);
export type MessageFile = z.infer<typeof messageFileSchema>;
