// Boost-X entry program (Node 22, standard library only, no network).
//
// The entry is the set of X posts named in POSTS.json. This program
// proves that list is well-formed before the house reads it: one to
// four post addresses, every one distinct, all from the same X
// account. It then copies POSTS.json into the output directory
// untouched and exits 0, identically on a second run.
//
// Local check, mirroring the grader:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(join(botDir, 'POSTS.json'), 'utf8');
} catch {
  fail('POSTS.json is missing from the repository root.');
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw!);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

const posts = (parsed as { posts?: unknown } | null)?.posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must be an object with a "posts" array.');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`POSTS.json must name 1 to 4 posts, got ${posts.length}.`);
}

const addressPattern = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const handles = new Set<string>();
const statusIds = new Set<string>();
for (const post of posts) {
  if (typeof post !== 'string') {
    fail(`Every entry in POSTS.json must be a string, got ${typeof post}.`);
  }
  const match = addressPattern.exec(post);
  if (!match) {
    fail(`Not an X post address: ${post}`);
  }
  handles.add(match[2].toLowerCase());
  if (statusIds.has(match[3])) {
    fail(`POSTS.json names post ${match[3]} more than once.`);
  }
  statusIds.add(match[3]);
}
if (handles.size !== 1) {
  fail('All posts in POSTS.json must come from one X account.');
}

// Write the validated list exactly as committed: the house scores the
// posts it names, so byte-for-byte output keeps both grader runs equal
// and the committed POSTS.json stays the single source of truth.
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'POSTS.json'), raw!);
console.log(`OK: ${posts.length} post(s) from @${[...handles][0]} written to ${outputDir}/POSTS.json`);
