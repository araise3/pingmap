// Checks servers.json and observations.json. With --fix, also rewrites them in
// canonical key order and format.
//
//   node scripts/check.mjs          (what CI runs)
//   node scripts/check.mjs --fix

import { writeFile } from 'node:fs/promises';
import { dataFile, readData } from './data.mjs';
import { canonicalObservations, canonicalServers, serialize, validateObservations, validateServers } from './lib.mjs';

const fix = process.argv.includes('--fix');
let data;
try {
  data = await readData();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
const { servers, observations, countries, states } = data;
const errors = [
  ...validateServers(servers.value),
  ...(Array.isArray(servers.value) ? validateObservations(observations.value, servers.value, { countries: countries.value, states: states.value }) : []),
];
if (errors.length) {
  console.error(`The data has ${errors.length} problem${errors.length === 1 ? '' : 's'}:`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const files = [
  ['servers.json', servers.text, serialize(canonicalServers(servers.value))],
  ['observations.json', observations.text, serialize(canonicalObservations(observations.value, servers.value))],
];
const unformatted = files.filter(([, text, canonical]) => text.replace(/\r\n/g, '\n') !== canonical);
if (unformatted.length) {
  if (!fix) {
    console.error(`${unformatted.map(([name]) => name).join(' and ')} ${unformatted.length === 1 ? 'is' : 'are'} valid but not formatted. Run: node scripts/check.mjs --fix`);
    process.exit(1);
  }
  for (const [name, , canonical] of unformatted) await writeFile(dataFile(name), canonical, 'utf8');
  console.log(`Formatted ${unformatted.map(([name]) => name).join(' and ')}.`);
}
console.log(`The data is valid: ${servers.value.length} servers, ${observations.value.length} readings.`);
