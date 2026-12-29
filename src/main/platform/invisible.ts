/** Characters that could make a text look different from what it is. */
export const invisible =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/;

/** Keeps the line breaks. */
export const showAll = (text: string): string =>
  text
    .replaceAll('\r\n', '\n')
    .split(/([\n\t])/)
    .map((part) => (/^[\n\t]$/.test(part) ? part : part.replace(new RegExp(invisible, 'g'), '')))
    .join('');
