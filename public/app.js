'use strict';

const byId = id => document.getElementById(id);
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

async function request(url, options, onSuccess) {
  if (pending) return;
  setBusy(true);
  notice.classList.remove('error');
  notice.textContent = 'Working…';
  try {
    const response = await fetch(url, options);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'The request failed.');
    notice.textContent = onSuccess(result);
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
  request('/api/quotes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ equipment, quantity, days })
  }, result => {
    displayQuote(result);
    displayMessages([]);
    return 'Quote ready. Review the total before confirming.';
  });
});

confirmButton.addEventListener('click', () => {
  request('/api/quotes/' + encodeURIComponent(quote.id) + '/confirm', {
    method: 'POST',
    headers: { 'x-role': 'agent', 'Idempotency-Key': 'desk-' + quote.id }
  }, result => {
    displayQuote(result);
    return 'Rental confirmed. The local inbox may take a moment to update.';
  });
});

inboxButton.addEventListener('click', () => {
  request('/api/inbox?quoteId=' + encodeURIComponent(quote.id), {}, ({ messages }) => {
    displayMessages(messages);
    return messages.length ? 'Inbox updated.' : 'No messages for this quote yet.';
  });
});
