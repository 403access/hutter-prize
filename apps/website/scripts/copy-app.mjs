import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Copies the built interactive webapp into Docusaurus's static folder so it is
// served at `/app/`. Run from the `apps/website` directory.
const __dirname = dirname(fileURLToPath(import.meta.url));
const src = join(__dirname, '..', '..', 'webapp', 'dist');
const dest = join(__dirname, '..', 'static', 'app');

if (!existsSync(src)) {
  console.error(
    `webapp build not found at ${src}. Run "npm run build:webapp" from the repo root first.`,
  );
  process.exit(1);
}

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });
console.log(`Copied webapp build -> ${dest}`);
