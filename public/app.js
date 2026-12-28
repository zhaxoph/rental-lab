import { mode, createQuote, confirm, getInbox } from './transport.js';

const byId = id => document.getElementById(id);
byId('mode').textContent = mode;
const form = byId('rental');
const confirmButton = byId('confirm');
const inboxButton = byId('check');
const notice = byId('notice');
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
let quote = null;
let pending = false;

function setBusy(busy) {
  pending = busy;
  byId('fields').disabled = busy;
  confirmButton.disabled = busy || !quote;
  inboxButton.disabled = busy || !quote;
}

function displayQuote(next) {
  quote = next;
  byId('state').textContent = quote?.status ?? 'Empty';
  byId('reference').textContent = quote?.id ?? 'Create a quote to see the total.';
  for (const name of ['subtotal', 'discount', 'total']) {
    byId(name).textContent = quote ? usd.format(quote[name + 'Cents'] / 100) : '—';
  }
  confirmButton.textContent = quote?.status === 'confirmed' ? 'Retry confirmation' : 'Confirm rental';
}

function displayMessages(messages) {
  byId('count').textContent = messages.length;
  const inbox = byId('messages');
  inbox.replaceChildren();
  for (const message of messages) {
    const entry = document.createElement('article');
    const subject = document.createElement('h3');
    const body = document.createElement('p');
    subject.textContent = message.subject;
    body.textContent = message.body;
    entry.append(subject, body);
    inbox.append(entry);
  }
}

async function run(operation, onSuccess) {
  if (pending) return;
  setBusy(true);
  notice.classList.remove('error');
  notice.textContent = 'Working…';
  try {
    notice.textContent = onSuccess(await operation());
  } catch (error) {
    notice.classList.add('error');
    notice.textContent = error.message;
  } finally {
    setBusy(false);
  }
}

form.addEventListener('input', () => {
  displayQuote(null);
  displayMessages([]);
  notice.textContent = '';
  setBusy(false);
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const equipment = byId('equipment').value;
  const quantity = byId('quantity').valueAsNumber;
  const days = byId('days').valueAsNumber;
  console.info(`Requesting a quote. Quantity ${quantity}. Rental days ${days}.`);
  run(() => createQuote({ equipment, quantity, days }), result => {
    displayQuote(result);
    console.info(`Quote saved. Discount ${byId('discount').textContent}. Total ${byId('total').textContent}.`);
    displayMessages([]);
    return 'Quote ready. Review the total before confirming.';
  });
});

confirmButton.addEventListener('click', () => {
  const retry = quote?.status === 'confirmed';
  run(() => confirm(quote.id, 'desk-' + quote.id), result => {
    displayQuote(result);
    console.info(retry ? 'Confirmation retry accepted.' : 'Confirmation accepted.');
    return 'Rental confirmed. The local inbox may take a moment to update.';
  });
});

inboxButton.addEventListener('click', () => {
  run(() => getInbox(quote.id), ({ messages }) => {
    displayMessages(messages);
    console.info(`Inbox refreshed. Found ${messages.length} ${messages.length === 1 ? 'receipt' : 'receipts'} for this quote.`);
    return messages.length ? 'Inbox updated.' : 'No messages for this quote yet.';
  });
});
