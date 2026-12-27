import assert from 'node:assert/strict';
import { join } from 'node:path';
import { withDesk } from './desk.mjs';
import { copy } from './language.mjs';

const prices = ['subtotal', 'discount', 'total'];
const delivery = ['confirmation', 'state', 'retry', 'receipts'];
export const cases = [
  { scenario: 'control', id: '01-confirmacion', keys: [...prices, ...delivery], failures: [] },
  { scenario: 'discount', id: '02-descuento', keys: prices,
    failures: [['discount', '$12.00', '$0.00'], ['total', '$108.00', '$120.00']] },
  { scenario: 'duplicate', id: '03-duplicado', keys: ['total', ...delivery],
    failures: [['receipts', '1', '2']] },
];

const usd = cents => '$' + (cents / 100).toFixed(2);

// Listen before the click so even a fast loopback response is captured.
async function hit(pc, name, caption, method, path, status) {
  const [response] = await Promise.all([
    pc.page.waitForResponse(r => r.url() === pc.base + path && r.request().method() === method),
    pc.clic(pc.page.getByRole('button', { name, exact: true }), caption),
  ]);
  assert.equal(response.status(), status);
  return { status: response.status(), data: await response.json(), req: response.request() };
}

// A known defect can violate the business rule. The UI must still agree with the API.
async function mark(pc, loc, label, expected, fromApi, pausa) {
  const found = (await loc.textContent()).trim();
  assert.equal(found, String(fromApi), label + copy[pc.language].mismatch);
  await pc.verificar(loc, label, { esperado: String(expected), encontrado: found, pausa });
}

async function exercise(pc, scenario, file) {
  const { page } = pc;
  const t = copy[pc.language];
  page.setDefaultTimeout(12_000);
  await pc.ir('/?scenario=' + scenario);
  const box = page.getByTestId('inbox').getByRole('article');
  const field = name => page.getByLabel(name, { exact: true });
  const info = (text, tipo = 'info', pausa = 980) => pc.dato(text, {
    tipo, pausa, titulo: 'Playcast   /   Rental Lab     ·     ' + t[scenario].panel,
  });

  if (scenario === 'control') {
    await pc.elegir(field('Equipment'), t.equipment, 'Camera · $20.00/day');
    await pc.escribir(field('Quantity'), t.quantity, '2');
    await pc.escribir(field('Rental days'), t.days, '3');
  } else {
    await info(t[scenario].rule, 'info', 1700);
  }

  const quote = await hit(pc, 'Create quote', t.quote, 'POST', '/api/quotes', 201);
  const q = quote.data;
  assert.deepEqual(quote.req.postDataJSON(), { equipment: 'camera', quantity: 2, days: 3 });
  assert.equal(q.status, 'draft');
  assert.match(q.id, /^[a-f0-9-]{36}$/);
  assert.equal(await page.getByTestId('quote-id').textContent(), q.id);
  assert.deepEqual([q.equipment, q.quantity, q.days], ['camera', 2, 3]);
  assert.deepEqual([q.subtotalCents, q.discountCents, q.totalCents],
    scenario === 'discount' ? [12000, 0, 12000] : [12000, 1200, 10800]);
  if (scenario !== 'duplicate') {
    await mark(pc, page.locator('#subtotal'), t.fields.subtotal, '$120.00', usd(q.subtotalCents), 1050);
    await mark(pc, page.getByTestId('discount'), t.fields.discount, '$12.00', usd(q.discountCents),
      scenario === 'discount' ? 2450 : 1050);
  }
  await mark(pc, page.getByTestId('total'), t.fields.total, '$108.00', usd(q.totalCents), 1600);

  if (scenario === 'discount') {
    await info(t.overcharge(usd(q.totalCents - 10800)), 'info', 1100);
    assert.equal(await box.count(), 0);
  } else {
    if (scenario === 'duplicate') await pc.limpiar();
    const path = '/api/quotes/' + q.id + '/confirm';
    const first = await hit(pc, 'Confirm rental', t.confirm, 'POST', path, 200);
    assert.deepEqual(first.data, { ...q, status: 'confirmed' });
    const key = await first.req.headerValue('idempotency-key');
    assert.ok(key);
    await info('✓  ' + t.fields.confirmation + '   ·   HTTP ' + first.status + '   ·   ' + usd(first.data.totalCents) + ' USD', 'ok');
    await mark(pc, page.locator('#state'), t.fields.state, 'confirmed', first.data.status, 1050);

    const retry = await hit(pc, 'Retry confirmation', t.retry, 'POST', path, 200);
    assert.deepEqual(retry.data, first.data);
    assert.equal(await retry.req.headerValue('idempotency-key'), key);
    await info('✓  ' + t.retried + '   ·   HTTP ' + retry.status + '   ·   ' + t.same, 'ok', 1420);

    const inbox = await hit(pc, 'Check inbox', t.inbox, 'GET', '/api/inbox?quoteId=' + q.id, 200);
    const messages = inbox.data.messages;
    assert.equal(messages.length, scenario === 'duplicate' ? 2 : 1);
    assert.equal(await box.count(), messages.length);
    for (const [i, m] of messages.entries()) {
      assert.deepEqual(m, {
        quoteId: q.id, subject: 'Rental confirmed', totalCents: 10800,
        body: 'Your rental ' + q.id + ' is confirmed for $108.00 USD.',
      });
      assert.equal(await box.nth(i).locator('h3').textContent(), m.subject);
      assert.equal(await box.nth(i).locator('p').textContent(), m.body);
      assert.ok(await box.nth(i).isVisible());
    }
    await mark(pc, page.getByTestId('message-count'), t.fields.receipts, 1, messages.length, 1450);
  }
  await pc.espera(750);
  const marks = await page.evaluate(() => window.__playcast.textos());
  assert.equal(marks.length, { control: 7, discount: 5, duplicate: 4 }[scenario]);
  assert.ok(marks.every(m => !m.temporal && m.top >= 0 && m.left >= 0 && m.right <= 1640 && m.bottom <= 960));
  await page.screenshot({ path: file });
  await pc.espera(1000);
}

export function scenes(dir, language) {
  return cases.map(({ scenario, id }, i) => ({
    id, titulo: '0' + (i + 1) + '   ·   ' + copy[language][scenario].chapter,
    tamano: { width: 1640, height: 960 }, ruta: '/?scenario=' + scenario,
    correr: pc => withDesk(scenario, async origin => {
      assert.equal(pc.language, language);
      pc.base = origin;
      const local = route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort();
      await pc.page.route('**/*', local);
      try {
        await exercise(pc, scenario, join(dir, id + '.png'));
      } finally {
        await pc.page.unroute('**/*', local);
      }
    }),
  }));
}
