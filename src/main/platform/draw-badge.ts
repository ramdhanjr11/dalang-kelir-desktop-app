export const BADGE_SIZE = 32;
const CENTRE = (BADGE_SIZE - 1) / 2;
const PIXEL = 4;
const GLYPH_HEIGHT = 5;

/** Rows from top to bottom. Each has three pixels. */
const glyphs: Record<string, string> = {
  '1': '010110010010111',
  '2': '111001111100111',
  '3': '111001111001111',
  '4': '101101111001001',
  '5': '111100111001111',
  '6': '111100111101111',
  '7': '111001010010010',
  '8': '111101111101111',
  '9': '111101111001111',
  '+': '000010111010000',
};

// Blue, green, red and how solid it is. The same as --attention in design/tokens.css.
const amber = [0x75, 0xc7, 0xfa, 0xff];
const ink = [0x02, 0x24, 0x41, 0xff];
const nothing = [0, 0, 0, 0];

function isInText(text: string, x: number, y: number): boolean {
  const scale = text.length > 1 ? PIXEL - 1 : PIXEL;
  const width = (text.length * 4 - 1) * scale;
  const column = Math.floor((x - (BADGE_SIZE - width) / 2) / scale);
  const row = Math.floor((y - (BADGE_SIZE - GLYPH_HEIGHT * scale) / 2) / scale);
  const glyph = glyphs[text[Math.floor(column / 4)] ?? ''];
  if (!glyph || column % 4 === 3 || row < 0 || row >= GLYPH_HEIGHT) return false;
  return glyph[row * 3 + (column % 4)] === '1';
}

/** A round badge with a number for the taskbar, as raw pixels. */
export function drawBadge(count: number): Buffer {
  const text = count > 9 ? '9+' : String(count);
  const pixels = Array.from({ length: BADGE_SIZE ** 2 }, (_, index) => {
    const x = index % BADGE_SIZE;
    const y = Math.floor(index / BADGE_SIZE);
    if (isInText(text, x, y)) return ink;
    return Math.hypot(x - CENTRE, y - CENTRE) <= CENTRE ? amber : nothing;
  });
  return Buffer.from(pixels.flat());
}
