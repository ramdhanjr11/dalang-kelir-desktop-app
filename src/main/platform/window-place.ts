import { readFileSync, writeFileSync } from 'node:fs';
import type { BrowserWindow, Rectangle } from 'electron';
import { z } from 'zod';

export const SMALLEST = { width: 980, height: 700 };
const FIRST = { width: 1280, height: 860 };

const placeSchema = z.object({
  x: z.int(),
  y: z.int(),
  width: z.int().positive(),
  height: z.int().positive(),
  isMaximized: z.boolean(),
});
export type WindowPlace = z.infer<typeof placeSchema>;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

/** Keeps the whole window on the part of the screen that is free, also after a screen is gone. */
export function fitWindow(place: WindowPlace | undefined, area: Rectangle): Rectangle {
  const wanted = place ?? FIRST;
  const width = clamp(wanted.width, SMALLEST.width, Math.max(area.width, SMALLEST.width));
  const height = clamp(wanted.height, SMALLEST.height, Math.max(area.height, SMALLEST.height));
  const spareX = Math.max(0, area.width - width);
  const spareY = Math.max(0, area.height - height);
  return {
    width,
    height,
    x: place ? clamp(place.x, area.x, area.x + spareX) : area.x + Math.round(spareX / 2),
    y: place ? clamp(place.y, area.y, area.y + spareY) : area.y + Math.round(spareY / 2),
  };
}

/** Undefined at the first start, or if the file is of no use. */
export function readPlace(path: string): WindowPlace | undefined {
  try {
    return placeSchema.parse(JSON.parse(readFileSync(path, 'utf8')));
  } catch {
    return undefined;
  }
}

export function rememberPlace(window: BrowserWindow, path: string): void {
  window.on('close', () => {
    const place = { ...window.getNormalBounds(), isMaximized: window.isMaximized() };
    try {
      writeFileSync(path, JSON.stringify(place));
    } catch (error) {
      console.error('The place of the window was not saved.', error);
    }
  });
}
