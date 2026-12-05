// Prints a Markdown summary of what changed between two versions of the data.
// Each argument is a built ping-map-data.json or a folder holding
// servers.json and observations.json (such as a checkout of this repository).
//
//   node scripts/diff.mjs <before> <after>

import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { diffMarkdown } from './lib.mjs';

const load = async path => {
  if ((await stat(path)).isDirectory()) {
    const [servers, observations] = await Promise.all(['servers.json', 'observations.json']
      .map(name => readFile(join(path, name), 'utf8').then(JSON.parse)));
    return { servers, observations };
  }
  const { servers, observations } = JSON.parse(await readFile(path, 'utf8'));
  return { servers, observations };
};
const [beforePath, afterPath] = process.argv.slice(2);
if (!beforePath || !afterPath) {
  console.error('Usage: node scripts/diff.mjs <before> <after>');
  process.exit(2);
}
console.log(diffMarkdown(await load(beforePath), await load(afterPath)));
