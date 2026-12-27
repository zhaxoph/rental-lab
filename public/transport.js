export const mode = 'Training sandbox';

async function request(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The request failed.');
  return result;
}

export function createQuote(input) {
  return request('/api/quotes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export function confirm(id, key) {
  return request('/api/quotes/' + encodeURIComponent(id) + '/confirm', {
    method: 'POST',
    headers: { 'x-role': 'agent', 'Idempotency-Key': key },
  });
}

export function getInbox(id) {
  return request('/api/inbox?quoteId=' + encodeURIComponent(id));
}
