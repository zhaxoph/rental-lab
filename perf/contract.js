// These expectations are independent of the pricing implementation.
export const order = { equipment: 'camera', quantity: 2, days: 3 };
export const budgets = { create: 250, confirm: 400, read: 250, inbox: 250 };

export function profileFor(name) {
  if (name === 'smoke') return { vus: 2, iterations: 10 };
  if (name === 'load') return { vus: 8, iterations: 25 };
  throw new Error('Choose smoke or load');
}

export function loopback(port) {
  if (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535) throw new Error('Invalid test port');
  return 'http://127.0.0.1:' + port;
}

export function isQuote(data, id, status) {
  return typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id) &&
    data?.id === id && data.status === status && data.equipment === 'camera' &&
    data.quantity === 2 && data.days === 3 && data.subtotalCents === 12000 &&
    data.discountCents === 1200 && data.totalCents === 10800;
}

export function oneReceipt(data, id) {
  if (!Array.isArray(data?.messages) || data.messages.length !== 1) return false;
  const receipt = data.messages[0];
  return receipt?.quoteId === id && receipt.totalCents === 10800 &&
    receipt.subject === 'Rental confirmed' &&
    receipt.body === `Your rental ${id} is confirmed for $108.00 USD.`;
}
