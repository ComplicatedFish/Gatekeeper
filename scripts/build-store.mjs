// Builds the Chrome Web Store version of Gatekeeper into dist/store/.
//
// The store version is the same extension without vigilant enforcement, which sends page
// content at random times and is unlikely to pass store review. Source files mark that code:
//
//   // vigilant:start  ...  // vigilant:end        lines removed in JS (markers included)
//   <!-- vigilant:start -->  ...  <!-- vigilant:end -->   the same in HTML
//   some code; // vigilant-only                     this one line is removed
//
// The extension/ folder itself stays the full version, for loading unpacked.
// Usage: node scripts/build-store.mjs   (Node 18 or newer, no dependencies)

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'extension');
const out = path.join(root, 'dist', 'store');

const START = /^\s*(\/\/|<!--)\s*vigilant:start\b/;
const END = /^\s*(\/\/|<!--)\s*vigilant:end\b/;
const ONLY = /\/\/\s*vigilant-only\s*$/;

function strip(text, file) {
  const kept = [];
  let depth = 0;
  text.split('\n').forEach((line, i) => {
    if (START.test(line)) {
      if (depth) throw new Error(`${file}:${i + 1}: vigilant:start inside another block`);
      depth = 1;
    } else if (END.test(line)) {
      if (!depth) throw new Error(`${file}:${i + 1}: vigilant:end without a start`);
      depth = 0;
    } else if (!depth && !ONLY.test(line)) {
      kept.push(line);
    }
  });
  if (depth) throw new Error(`${file}: vigilant:start is never closed`);
  return kept.join('\n');
}

function copy(dir) {
  for (const entry of fs.readdirSync(path.join(src, dir), { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    const to = path.join(out, rel);
    if (entry.isDirectory()) {
      fs.mkdirSync(to, { recursive: true });
      copy(rel);
    } else if (/\.(js|html)$/.test(entry.name)) {
      const text = strip(fs.readFileSync(path.join(src, rel), 'utf8'), rel);
      // Nothing about vigilant mode may survive, not even a stray mention.
      if (/vigil|checkDue/i.test(text)) throw new Error(`${rel}: vigilant code left after stripping`);
      fs.writeFileSync(to, text);
      if (rel.endsWith('.js')) {
        const check = spawnSync(process.execPath, ['--check', to], { encoding: 'utf8' });
        if (check.status !== 0) throw new Error(`${rel}: not valid JavaScript after stripping\n${check.stderr}`);
      }
    } else {
      fs.copyFileSync(path.join(src, rel), to);
    }
  }
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
copy('');
console.log(`Store build written to ${path.relative(root, out)}/. Zip its contents for upload.`);
