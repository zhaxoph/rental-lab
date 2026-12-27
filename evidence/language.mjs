export function getLanguage(fallback = 'en') {
  const args = process.argv.slice(2);
  const value = args.length === 0 ? process.env.PLAYCAST_LANG ?? fallback
    : args.length === 2 && args[0] === '--lang' ? args[1]
    : args.length === 1 && args[0].startsWith('--lang=') ? args[0].slice(7) : '';
  if (value !== 'en' && value !== 'es' && !(value === null && fallback === null)) {
    throw new Error('Use --lang en or --lang es. / Usá --lang en o --lang es.');
  }
  return value;
}

// Only narrative and check labels change. Browser controls and service values stay literal.
export const copy = {
  en: {
    fields: {
      subtotal: 'Subtotal', discount: 'Discount', total: 'Total', confirmation: 'Confirmation',
      state: 'State', retry: 'Retry · same key', receipts: 'Receipts',
    },
    control: {
      title: 'One receipt after a retry', chapter: 'Two cameras, one receipt',
      panel: 'Confirmation and retry', tab: 'Control',
      note: 'Both attempts use the same key. The local inbox receives one $108.00 receipt.',
    },
    discount: {
      title: 'The missing discount', chapter: 'Did day three qualify for the discount?',
      panel: 'Injected pricing defect', tab: 'Discount',
      rule: 'Rentals qualify for 10% off starting on day three.',
      note: 'This copy applies the discount one day late. The test stops at the incorrect quote.',
    },
    duplicate: {
      title: 'Two receipts for one quote', chapter: 'Two 200 responses. How many receipts?',
      panel: 'Injected delivery defect', tab: 'Duplicate',
      rule: 'Retrying the same confirmation should result in just one receipt.',
      note: 'Both attempts return HTTP 200. The inbox reveals a second receipt.',
    },
    equipment: 'Equipment', quantity: 'Quantity', days: 'Rental days', quote: 'Create quote',
    confirm: 'Confirm rental', retry: 'Retry with the same key', inbox: 'Count receipts',
    retried: 'Retry', same: 'Same quote and key',
    overcharge: amount => 'The quote exceeds the expected price by ' + amount + ' USD.',
    mismatch: ' differs between the UI and the API', missing: 'Missing or invalid recording asset',
    error: 'Recording error', joinError: 'Missing combined MP4. Check FFmpeg.',
    success: 'Control passed. Both injected defects were detected.',
    open: 'Open test-results/evidence/index.html or run npm run evidence:open.',
    unavailable: 'Generate this report first', serve: 'Open in your browser',
    instructions: 'In Codespaces, open port 4174. Keep this terminal running. Press Ctrl+C to stop.',
    report: 'Playcast evidence', heading: 'Two cameras. Three days. One receipt.',
    intro: 'A $120 rental qualifies for a 10% discount. Confirming twice should produce one $108 receipt. We checked the original service and two deliberately broken copies.',
    watch: 'Watch all three', data: 'Run data',
    guide: 'Select a timestamp to replay a check. Times are approximate and relative to each clip.',
    webm: 'WebM video', screenshot: 'Final screenshot', fallback: 'Open the WebM link to watch this recording.',
    passed: 'Control passed', caught: 'Injected defect detected',
    headers: ['Jump to', 'Check', 'Expected', 'Observed'],
    jump: (field, time) => 'Jump to ' + field + ' at ' + time,
    checks: title => 'Checks for ' + title,
    credit: 'Recorded with Playcast by Arturo Martínez (@zhaxoph)', footer: 'Synthetic rentals · Local inbox · No payments',
  },
  es: {
    fields: {
      subtotal: 'Subtotal', discount: 'Descuento', total: 'Total', confirmation: 'Confirmación',
      state: 'Estado', retry: 'Reintento · misma clave', receipts: 'Recibos',
    },
    control: {
      title: 'Un solo recibo tras el reintento', chapter: 'Dos cámaras, un solo recibo',
      panel: 'Confirmación y reintento', tab: 'Control',
      note: 'Ambos intentos usan la misma clave. La bandeja local recibe un solo recibo de $108.00.',
    },
    discount: {
      title: 'El descuento omitido', chapter: '¿Se aplicó el descuento del tercer día?',
      panel: 'Fallo inducido en el descuento', tab: 'Descuento',
      rule: 'La tarifa baja un 10 % a partir del día 3, incluido.',
      note: 'Esta copia aplica el descuento un día tarde. La prueba se detiene al detectar el precio incorrecto.',
    },
    duplicate: {
      title: 'Dos recibos para una cotización', chapter: 'Dos respuestas 200, ¿cuántos recibos?',
      panel: 'Fallo inducido en la entrega', tab: 'Duplicado',
      rule: 'Repetir la confirmación debe generar un solo recibo.',
      note: 'Ambos intentos devuelven HTTP 200. Al revisar la bandeja aparece un segundo recibo.',
    },
    equipment: 'Equipo', quantity: 'Cámaras', days: 'Días', quote: 'Crear cotización',
    confirm: 'Confirmar alquiler', retry: 'Reintentar con la misma clave', inbox: 'Contar recibos',
    retried: 'Reintento', same: 'Misma cotización y misma clave',
    overcharge: amount => 'La cotización excede el precio esperado en ' + amount + ' USD.',
    mismatch: ' difiere entre la interfaz y la API', missing: 'Archivo de evidencia ausente o inválido',
    error: 'Error de grabación', joinError: 'Falta el MP4 completo. Revisá FFmpeg.',
    success: 'Pasó el caso de control y se detectaron los dos fallos inducidos.',
    open: 'Abrí test-results/evidence/index.html o ejecutá npm run evidence:open.',
    unavailable: 'Generá primero este informe', serve: 'Abrí en el navegador',
    instructions: 'En Codespaces, abrí el puerto 4174. Mantené esta terminal abierta. Para cerrar el servidor, presioná Ctrl+C.',
    report: 'Evidencia de Playcast', heading: 'Dos cámaras. Tres días. Un recibo.',
    intro: 'Un alquiler de $120 tiene un descuento del 10 %. Confirmarlo dos veces debería generar un solo recibo de $108. Probamos el servicio original y dos copias con fallos intencionales.',
    watch: 'Ver los tres escenarios', data: 'Datos de la prueba',
    guide: 'Elegí una marca de tiempo para ver la verificación. Los tiempos son aproximados y se cuentan desde el inicio de cada video.',
    webm: 'Video WebM', screenshot: 'Captura final', fallback: 'Abrí el enlace WebM para ver la grabación.',
    passed: 'Control aprobado', caught: 'Fallo inducido detectado',
    headers: ['Ir a', 'Verificación', 'Esperado', 'Observado'],
    jump: (field, time) => 'Ir a ' + field + ' en ' + time,
    checks: title => 'Verificaciones de ' + title,
    credit: 'Grabado con Playcast de Arturo Martínez (@zhaxoph)', footer: 'Alquileres ficticios · Bandeja local · Sin pagos',
  },
};
