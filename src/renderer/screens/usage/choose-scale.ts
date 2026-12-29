const LINES = 4;

/** Round values for the lines of a chart, from zero to just above the highest value. */
export function chooseScale(highest: number, smallestStep: number): number[] {
  const rough = Math.max(highest / LINES, smallestStep);
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((times) => times * size).find((value) => value >= rough) ?? rough;
  const count = Math.max(1, Math.ceil(highest / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}
