import {
  IMAGE_LIMIT,
  imageTypeSchema,
  TEXT_LIMIT,
  type MessageFile,
} from '../../../shared/message-file';
import { isSecretName } from '../../../shared/secret-files';

/** Why a file cannot be sent. */
export type FileProblem = 'secret' | 'imageTooLarge' | 'textTooLarge' | 'otherKind';

/**
 * In pixels. With many pictures in one conversation, Claude refuses larger ones. It makes them
 * smaller itself anyway, so nothing is lost.
 */
const LONGEST_SIDE = 3_000;

/** Undefined when it is not a picture. A broken one would block the whole conversation. */
async function shrink(file: File): Promise<Blob | undefined> {
  const picture = await createImageBitmap(file).catch(() => undefined);
  if (!picture) return undefined;
  const { width, height } = picture;
  const scale = LONGEST_SIDE / Math.max(width, height);
  if (scale >= 1) {
    picture.close();
    return file;
  }
  const size = (side: number) => Math.max(1, Math.floor(side * scale));
  const canvas = new OffscreenCanvas(size(width), size(height));
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return canvas.convertToBlob({ type: file.type === 'image/jpeg' ? file.type : 'image/png' });
}

function encode(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const address = reader.result as string;
      resolve(address.slice(address.indexOf(',') + 1));
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error('The file could not be read.'));
    };
    reader.readAsDataURL(blob);
  });
}

async function readImage(file: File): Promise<MessageFile | FileProblem> {
  const picture = await shrink(file);
  if (!picture) return 'otherKind';
  if (picture.size > IMAGE_LIMIT) return 'imageTooLarge';
  const type = imageTypeSchema.parse(picture.type);
  return { kind: 'image', name: file.name, type, data: await encode(picture) };
}

/** Anything that is readable text counts, whatever its name ends with. */
async function readText(file: File): Promise<MessageFile | FileProblem> {
  // The start is enough to tell a large text from a film.
  const start = new Uint8Array(await file.slice(0, TEXT_LIMIT).arrayBuffer());
  if (start.includes(0)) return 'otherKind';
  if (file.size > TEXT_LIMIT) return 'textTooLarge';
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(start);
    return { kind: 'text', name: file.name, text };
  } catch {
    return 'otherKind';
  }
}

export async function readFile(file: File): Promise<MessageFile | FileProblem> {
  if (isSecretName(file.name)) return 'secret';
  try {
    const isImage = imageTypeSchema.safeParse(file.type).success;
    return await (isImage ? readImage(file) : readText(file));
  } catch {
    // Folders look like files, but cannot be read.
    return 'otherKind';
  }
}
