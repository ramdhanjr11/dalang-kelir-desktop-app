const names = [
  'Bima',
  'Arjuna',
  'Srikandi',
  'Gatotkaca',
  'Nakula',
  'Sadewa',
  'Yudistira',
  'Kresna',
  'Semar',
  'Gareng',
  'Petruk',
  'Bagong',
];

/** The first name nobody uses now. */
export function pickName(taken: ReadonlySet<string>): string {
  return names.find((name) => !taken.has(name)) ?? `Wayang ${String(taken.size + 1)}`;
}
