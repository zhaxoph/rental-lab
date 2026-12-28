import assert from 'node:assert/strict';
import { lstat, mkdir, mkdtemp, open, readFile, rename, rm, unlink, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { grabar } from '@zhaxoph/playcast';
import { cases, scenes } from './scenarios.mjs';
import { copy, getLanguage } from './language.mjs';
import { renderReport } from './report.mjs';

const language = getLanguage();
const t = copy[language];
const root = 'test-results/evidence';
const output = join(root, language);
const other = language === 'en' ? 'es' : 'en';

async function verifyMedia(dir, name, magic, offset = 0) {
  const handle = await open(join(dir, name));
  try {
    const bytes = Buffer.alloc(8);
    await handle.read(bytes);
    assert.ok((await handle.stat()).size > 1024 && bytes.subarray(offset).toString('hex').startsWith(magic),
      t.missing + ' · ' + name);
  } finally {
    await handle.close();
  }
}

// Stable keys keep the test oracle independent from translated field names.
function normalize({ campo, esperado, encontrado, ok, atMs }, key) {
  const field = t.fields[key];
  if (key === 'confirmation' || key === 'retry') {
    const observed = campo.match(/HTTP \d{3}/)?.[0];
    assert.ok(ok && observed === 'HTTP 200' && esperado === undefined);
    assert.ok(campo.startsWith('✓  ' + (key === 'retry' ? t.retried : field) + '   ·'));
    return { key, atMs, ok, field, expected: 'HTTP 200', observed };
  }
  assert.equal(campo, field);
  return { key, atMs, ok, field, expected: esperado, observed: encontrado };
}

async function generate(dir) {
  const { resultados, recorrido } = await grabar({
    base: '', salida: dir, escenas: scenes(dir, language), solo: [], sesion: null, ignorarHttps: false,
    language, locale: 'en-US', pausa: 1350, rotuloMs: 1900, acciones: { duration: 480 },
    channel: process.env.PW_CHANNEL || undefined,
  });
  assert.equal(resultados.length, cases.length);
  const chapters = [];
  for (const [i, scene] of resultados.entries()) {
    const { id, scenario, keys, failures } = cases[i];
    assert.equal(scene.id, id);
    assert.equal(scene.error, null, id + ' · ' + t.error + ' · ' + scene.error);
    const { chequeos, duracionMs } = scene;
    assert.equal(chequeos.length, keys.length);
    assert.ok(chequeos.every(c => c.aLaVista !== false && c.atMs >= 0 && c.atMs < duracionMs));
    const checks = chequeos.map((c, j) => normalize(c, keys[j]));
    assert.deepEqual(checks.filter(c => !c.ok).map(c => [c.key, c.expected, c.observed]), failures);
    const video = id + '.webm', screenshot = id + '.png';
    await verifyMedia(dir, video, '1a45dfa3');
    await verifyMedia(dir, screenshot, '89504e470d0a1a0a');
    chapters.push({
      id, title: t[scenario].title, scenario, outcome: failures.length ? 'defect detected' : 'passed',
      video, screenshot, durationMs: duracionMs, checks,
    });
  }
  assert.equal(recorrido?.tramos, cases.length, recorrido?.error ?? t.joinError);
  const movie = basename(recorrido.ruta);
  const mp4 = Boolean(process.env.PLAYCAST_FFMPEG_PATH);
  assert.equal(movie, mp4 ? '00-recorrido-completo.mp4' : '00-recorrido-completo.webm');
  assert.equal(recorrido.ruta, join(dir, movie));
  if (mp4) await verifyMedia(dir, movie, '66747970', 4);
  else await verifyMedia(dir, movie, '1a45dfa3');
  const summary = { language, generatedAt: new Date().toISOString(), movie, chapters };
  // Keep relative paths so the whole report can be opened from an unpacked ZIP.
  await unlink(join(dir, 'resumen.json'));
  await writeFile(join(dir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
  await writeFile(join(dir, 'index.html'), renderReport(summary));
  return summary;
}

async function existingSummary(dir) {
  try {
    const file = join(dir, 'summary.json');
    if ((await lstat(dir)).isDirectory() && (await lstat(file)).isFile()) {
      return JSON.parse(await readFile(file, 'utf8'));
    }
  } catch (error) {
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
  }
}

// Version 2.0 wrote a flat report with mixed captions. Never classify that as English or Spanish.
async function retireLegacyReport() {
  const movie = '00-recorrido-completo.mp4';
  const flat = await existingSummary(root);
  if (!flat || flat.language || flat.movie !== movie || flat.chapters?.length !== cases.length) return;
  if (!cases.every(({ id, scenario }, i) => {
    const item = flat.chapters[i];
    return item?.id === id && item.scenario === scenario &&
      item.video === id + '.webm' && item.screenshot === id + '.png';
  })) return;
  const files = cases.flatMap(({ id }) => [id + '.webm', id + '.png']);
  for (const name of [...files, movie, 'summary.json']) {
    const path = join(root, name);
    if ((await lstat(path).catch(() => null))?.isFile()) await rm(path, { force: true });
  }
}

// Keep the last successful language as the default. Both copies work without a web server.
async function linkReports(summary) {
  const sibling = join(root, other);
  const previous = await existingSummary(sibling);
  if (previous?.language === other) {
    await writeFile(join(sibling, 'index.html'), renderReport(previous, language));
    await writeFile(join(output, 'index.html'), renderReport(summary, other));
  }
  const target = language + '/index.html';
  await writeFile(join(root, 'index.html'), `<!doctype html>
<html lang="${language}"><meta charset="utf-8"><title>Rental Lab · ${t.report}</title>
<meta http-equiv="refresh" content="0;url=${target}"><a href="${target}">${t.report}</a></html>\n`);
}

await mkdir(root, { recursive: true });
assert.ok((await lstat(root)).isDirectory());
const dir = await mkdtemp('test-results/.playcast-');
try {
  const summary = await generate(dir);
  // Only replace this language after verifying every file in the new recording.
  await rm(join(root, 'Playcast-EN-ES.html'), { force: true });
  await rm(output, { recursive: true, force: true });
  await rename(dir, output);
  await linkReports(summary);
  await retireLegacyReport();
  console.log(t.success);
  console.log(t.open);
} finally {
  await rm(dir, { recursive: true, force: true });
}
