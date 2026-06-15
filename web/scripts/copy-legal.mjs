// Copies the source-of-truth markdown in src/legal/ to public/legal/ so
// the running app can fetch /legal/<kind>.md. Vite serves anything in
// public/ as a static asset. Idempotent; safe to re-run.
import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const src = resolve(root, 'src/legal');
const dst = resolve(root, 'public/legal');

await rm(dst, { recursive: true, force: true });
await mkdir(dst, { recursive: true });
await cp(src, dst, { recursive: true });
console.log(`copied legal/*.md -> ${dst}`);
