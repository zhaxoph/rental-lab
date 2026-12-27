import assert from 'node:assert/strict';

// Apply one deliberate regression to a copy of rentals.mjs, never the checkout.
export function instrument(source, id) {
  if (id === 'control') return source;
  const faults = {
    discount: ['days >= 3', 'days > 3'],
    duplicate: ["if (quote.status === 'confirmed') return quote;", ''],
  };
  assert.ok(Object.hasOwn(faults, id), 'Unknown scenario: ' + id);
  const [change, replacement] = faults[id];
  assert.equal(source.split(change).length, 2, 'Expected one source match for ' + change);
  return source.replace(change, replacement);
}
