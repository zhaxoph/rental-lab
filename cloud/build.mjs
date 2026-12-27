import { copyFile, mkdir, rm } from 'node:fs/promises';

// Start clean so stale files can never become part of a Pages artifact.
const dist = new URL('../dist/', import.meta.url);
await rm(dist, { recursive: true, force: true });
await mkdir(dist);

for (const file of ['index.html', 'styles.css', 'app.js']) {
  await copyFile(new URL('../public/' + file, import.meta.url), new URL(file, dist));
}
await copyFile(new URL('./transport.js', import.meta.url), new URL('transport.js', dist));
await copyFile(new URL('../app/rentals.mjs', import.meta.url), new URL('rentals.js', dist));
