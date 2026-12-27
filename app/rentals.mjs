import { randomUUID } from 'node:crypto';
import { setImmediate as nextTurn } from 'node:timers/promises';

const dailyRates = new Map([['camera', 2000], ['light', 1250]]);

export class RentalError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function inRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

export function createRentals() {
  const quotes = new Map();
  const keys = new Map();
  // Append every delivery. A mailbox keyed by quote ID would hide duplicates.
  const inbox = [];
  let deliveries = Promise.resolve();

  function createQuote(input) {
    const { equipment, quantity, days } = input ?? {};
    if (!dailyRates.has(equipment) || !inRange(quantity, 1, 10) ||
        !inRange(days, 1, 30) || Object.keys(input).length !== 3) {
      throw new RentalError(422, 'Provide only equipment (camera or light), quantity (1–10) and days (1–30).');
    }

    const subtotalCents = dailyRates.get(equipment) * quantity * days;
    const discountCents = days >= 3 ? Math.round(subtotalCents / 10) : 0;
    const quote = {
      id: randomUUID(), equipment, quantity, days,
      subtotalCents, discountCents, totalCents: subtotalCents - discountCents,
      status: 'draft',
    };
    quotes.set(quote.id, quote);
    return quote;
  }

  function getQuote(id) {
    const quote = quotes.get(id);
    if (!quote) throw new RentalError(404, 'Quote not found.');
    return quote;
  }

  function confirm(id, key) {
    if (!key) throw new RentalError(400, 'Idempotency-Key is required.');
    const quote = getQuote(id);
    if (keys.has(key) && keys.get(key) !== id) {
      throw new RentalError(409, 'This key has already been used for a different quote.');
    }

    // Record the key and transition synchronously within this single process.
    keys.set(key, id);
    if (quote.status === 'confirmed') return quote;
    quote.status = 'confirmed';

    deliveries = deliveries.then(async () => {
      await nextTurn();
      const amount = (quote.totalCents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
      inbox.push({
        quoteId: id,
        subject: 'Rental confirmed',
        body: `Your rental ${id} is confirmed for ${amount} USD.`,
        totalCents: quote.totalCents,
      });
    });
    return quote;
  }

  async function getInbox(id) {
    if (!id) throw new RentalError(400, 'quoteId is required.');
    getQuote(id);
    // A read waits for all deliveries queued before the request. No sleeps or early counts.
    await deliveries;
    return { messages: inbox.filter(message => message.quoteId === id) };
  }

  return { createQuote, getQuote, confirm, getInbox };
}
