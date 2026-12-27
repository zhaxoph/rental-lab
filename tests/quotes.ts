import { readFileSync } from 'node:fs';

// This worksheet uses unquoted, comma-free IDs and integers. Reject malformed rows
// instead of silently collecting fewer tests after a spreadsheet edit.
const rows = readFileSync(new URL('./data/quotes.csv', import.meta.url), 'utf8')
  .replace(/^\uFEFF/, '').trim().split(/\r?\n/);
if (rows.shift() !== 'case,equipment,quantity,days,subtotalCents,discountCents,totalCents' || !rows.length) {
  throw new Error('Expected the quotes.csv header and at least one example');
}
const ids = new Set<string>();
export const quotes = rows.map((row, i) => {
  const [id, equipment, ...fields] = row.split(',');
  if (!id || ids.has(id) || (equipment !== 'camera' && equipment !== 'light') ||
      fields.length !== 5 || fields.some(x => !/^\d+$/.test(x) || !Number.isSafeInteger(Number(x)))) {
    throw new Error(`Invalid quote or duplicate case ID on line ${i + 2}`);
  }
  ids.add(id);
  return {
    id,
    input: { equipment, quantity: Number(fields[0]), days: Number(fields[1]) },
    expected: { subtotalCents: Number(fields[2]), discountCents: Number(fields[3]), totalCents: Number(fields[4]) },
  };
});

export const money = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
