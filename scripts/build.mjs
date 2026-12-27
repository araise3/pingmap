// Builds the release files into dist/:
//   ping-map-data.json  servers and readings in one file
//   observations.csv    one row per reading
//
//   node scripts/build.mjs [version]

import { mkdir, writeFile } from 'node:fs/promises';
import { readData } from './data.mjs';
import { buildDataset, canonicalObservations, canonicalServers, serialize, toCsv, validateObservations, validateServers } from './lib.mjs';

const { servers, observations, countries, states } = await readData();
if (validateServers(servers.value).length || validateObservations(observations.value, servers.value, { countries: countries.value, states: states.value }).length) {
  console.error('The data is invalid; run node scripts/check.mjs for details.');
  process.exit(1);
}
const serverList = canonicalServers(servers.value);
const readings = canonicalObservations(observations.value, serverList);
const version = process.argv[2] || null;
const dist = new URL('../dist/', import.meta.url);
await mkdir(dist, { recursive: true });
await writeFile(new URL('ping-map-data.json', dist), serialize(buildDataset(serverList, readings, { version })), 'utf8');
await writeFile(new URL('observations.csv', dist), toCsv(serverList, readings), 'utf8');
console.log(`Built dist/ for ${version || 'an unversioned build'}: ${readings.length} readings, ${serverList.length} servers.`);
