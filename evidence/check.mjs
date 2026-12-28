import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

import {copy} from './language.mjs';
import {cases} from './scenarios.mjs';

const input = 'test-results/evidence';
const output = join(input, 'Playcast-EN-ES.html');
const ids = ['01-confirmacion', '02-descuento', '03-duplicado'];

function media(file, mime, magic) {
  const bytes = readFileSync(file);
  assert.ok(bytes.length > 1500 && bytes.subarray(0, 4).toString('hex') === magic, file);
  return 'data:' + mime + ';base64,' + bytes.toString('base64');
}

function pack(language) {
  const folder = join(input, language);
  const report = JSON.parse(readFileSync(join(folder, 'summary.json'), 'utf8').replace(/^\uFEFF/, ''));
  assert.equal(report.language, language, 'Expected matching summary.language in ' + folder);
  assert.equal(report.chapters.length, ids.length);
  const html = readFileSync(join(folder, 'index.html'), 'utf8');
  assert.match(report.movie, /^00-recorrido-completo\.(webm|mp4)$/);
  const webm = report.movie.endsWith('.webm');
  const movie = readFileSync(join(folder, report.movie));
  assert.ok(movie.length > 1500);
  assert.equal(webm ? movie.subarray(0, 4).toString('hex') : movie.subarray(4, 8).toString('ascii'),
    webm ? '1a45dfa3' : 'ftyp', 'Wrong walkthrough container in ' + folder);
  assert.ok(html.includes(`href="${report.movie}"`) && html.includes(`· ${webm ? 'WebM' : 'MP4'}</a>`),
    'The gallery must link to the recorded walkthrough and label its format');
  const other = language === 'en' ? 'es' : 'en';
  assert.ok(html.includes(`<html lang="${language}">`) && html.includes(copy[language].report));
  assert.ok(html.includes(`href="../${other}/index.html"`));
  return ids.map((id, i) => {
    const chapter = report.chapters.find(scene => scene.id === id);
    assert.ok(chapter && chapter.title && chapter.durationMs > 0, language + '/' + id);
    const {title, durationMs, checks} = chapter;
    const {scenario, keys, failures} = cases[i];
    assert.equal(chapter.scenario, scenario);
    assert.equal(title, copy[language][scenario].title);
    assert.deepEqual(checks.map(c => c.key), keys);
    for (const c of checks) assert.equal(c.field, copy[language].fields[c.key]);
    assert.deepEqual(checks.filter(c => !c.ok).map(c => [c.key, c.expected, c.observed]), failures);
    assert.equal(checks.length, [7,3,5][i]);
    assert.equal(checks.filter(c => c.ok === false).length, [0,2,1][i]);
    assert.ok(checks.every(c => typeof c.field === 'string' && typeof c.ok === 'boolean' &&
      Number.isFinite(c.atMs) && c.atMs >= 0 && c.atMs < durationMs &&
      c.expected != null && c.observed != null));
    // Keep the report self-contained, with no host paths or persisted session data.
    return {
      title, durationMs,
      checks: checks.map(({atMs,field,ok,expected,observed}) => ({atMs,field,ok,expected,observed})),
      poster: media(join(folder, id + '.png'), 'image/png', '89504e47'),
      video: media(join(folder, id + '.webm'), 'video/webm', '1a45dfa3')
    };
  });
}
const model = {en:pack('en'), es:pack('es')};
// Ignore translated captions and browser timing, but compare every result in order.
for (const [i, scene] of model.en.entries()) {
  const results = ({checks}) => checks.map(({ok,expected,observed}) => [ok,expected,observed]);
  assert.deepEqual(results(scene), results(model.es[i]), ids[i]);
  assert.notEqual(scene.title, model.es[i].title);
}
const template = readFileSync(new URL('player.html', import.meta.url), 'utf8');
const token = '<!--EMBED_PLAYCAST-->';
assert.equal(template.split(token).length, 2);
const html = template.replace(token, () => JSON.stringify(model).replaceAll('<','\\u003c'));
writeFileSync(output, html, 'utf8');
console.log('Embedded 6 recordings, 6 screenshots and 30 checks in ' + output);
