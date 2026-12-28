import { randomBytes } from 'node:crypto';

const MAX_COUNTER = 0xfff;

function format(time: number, counter: number): string {
  const timePart = time.toString(16).padStart(12, '0');
  const counterPart = counter.toString(16).padStart(3, '0');
  const random = randomBytes(8);
  random.writeUInt8((random.readUInt8(0) & 0x3f) | 0x80, 0);
  const randomPart = random.toString('hex');
  return [
    timePart.slice(0, 8),
    timePart.slice(8),
    `7${counterPart}`,
    randomPart.slice(0, 4),
    randomPart.slice(4),
  ].join('-');
}

/**
 * Creates UUIDs (version 7) that always sort after the previous one, also when several are
 * made in one millisecond or the computer clock is set back.
 */
export function createEventIds(lastId?: string): (now: number) => string {
  const digits = lastId?.replaceAll('-', '') ?? '';
  let time = digits ? parseInt(digits.slice(0, 12), 16) : 0;
  let counter = digits ? parseInt(digits.slice(13, 16), 16) : 0;

  return (now) => {
    if (now > time) {
      time = now;
      counter = 0;
    } else if (counter < MAX_COUNTER) {
      counter += 1;
    } else {
      time += 1;
      counter = 0;
    }
    return format(time, counter);
  };
}
